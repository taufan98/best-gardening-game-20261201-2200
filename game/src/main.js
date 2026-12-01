// Sprout Hollow — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there. The
// game moves between four screens: title, play, paused and year summary.
//
// ?seed=N fixes the garden's random rain. ?shot=title|spring|summer|autumn|over
// (with &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP, plotAt } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_DAY, EVENT_ERROR, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT, EVENT_SEASON,
  EVENT_SELL, EVENT_WATER, TOOL_HARVEST, TOOL_SEED, TOOL_SHOVEL, TOOL_WATER,
  applyTool, buySeed, createWorld, endDay, refillCan, sellAll, stepWorld,
} from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import {
  playCoin, playDay, playError, playHarvest, playPlant, playSeason, playWater,
  setMuted, unlockAudio,
} from './audio.js';

const MAX_FRAME = 0.25;
const TOOL_ORDER = [TOOL_WATER, TOOL_HARVEST, TOOL_SHOVEL];

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function playEventSound(events) {
  if (events & EVENT_ERROR) playError();
  else if (events & EVENT_SELL) playCoin();
  else if (events & EVENT_HARVEST) playHarvest();
  else if (events & EVENT_WATER) playWater();
  else if (events & EVENT_PLANT) playPlant();
  if (events & EVENT_SEASON) playSeason();
  else if (events & EVENT_DAY) playDay();
}

function runShot(name) {
  const scene = stageShot(name, state);
  // Splash effects from staging are frozen mid-air in a still frame: clear them.
  state.waterFx = [];
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best, scene.mouse, 1.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  const input = createInput(canvas, {
    screen: () => screen,
    refill: () => { if (screen === SCREEN_PLAY) playEventSound(refillCan(state)); },
    sell: () => { if (screen === SCREEN_PLAY) playEventSound(sellAll(state)); },
    buy: (cropId) => { if (screen === SCREEN_PLAY) playEventSound(buySeed(state, cropId)); },
    selectSeed: (cropId) => {
      if (screen !== SCREEN_PLAY) return;
      state.selectedCrop = cropId;
      state.tool = { kind: TOOL_SEED, crop: cropId };
      state.message = `Planting ${cropId} — click an empty bed.`;
      state.messageTimer = 2;
    },
    selectTool: (index) => {
      if (screen !== SCREEN_PLAY) return;
      state.tool = { kind: TOOL_ORDER[index] };
    },
    useTool: (col, row) => {
      if (screen !== SCREEN_PLAY) return;
      unlockAudio();
      playEventSound(applyTool(state, col, row));
    },
    nudge: (dx, dy) => {
      input.state.mouseX = Math.max(0, Math.min(1280, input.state.mouseX + dx * 130));
      input.state.mouseY = Math.max(0, Math.min(720, input.state.mouseY + dy * 122));
      input.state.hoverPlot = plotAt(input.state.mouseX, input.state.mouseY);
    },
  });

  function startGame() {
    const fresh = createWorld(createRandom(Math.floor(Math.random() * 4294967296)));
    Object.assign(state, fresh);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant a seed, water it, harvest when ripe.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (state.score > best) {
      best = state.score;
      saveBest(best);
    }
    announce(`The year is done. Score ${state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      state.muted = !state.muted;
      setMuted(state.muted);
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) {
      const events = endDay(state);
      playEventSound(events);
      if (events & EVENT_OVER) endGame();
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const events = stepWorld(state, STEP);
    playEventSound(events);
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(state, screen, best, input.state, now / 1000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });
  canvas.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', unlockAudio, { once: true });

  announce('Sprout Hollow. Press Space or click to start gardening.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
