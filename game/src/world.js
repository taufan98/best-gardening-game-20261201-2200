// Sprout Hollow — the garden state and its rules: plant, water, grow, harvest,
// sell, buy seeds, end the day, change the season. No drawing here, only state.

import {
  CAN_CAPACITY, COLS, CROP_ORDER, CROPS, DAYS_PER_SEASON, DAY_SECONDS, ROWS,
  SEASONS, START_COINS, START_SEEDS, TOTAL_DAYS, growthStage, seasonMultiplier,
} from './config.js';

export const TOOL_SEED = 'seed';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOL_SHOVEL = 'shovel';

/** A fresh garden: 24 empty beds, starter seeds and coins, Spring day 1. */
export function createWorld(random) {
  const plots = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      plots.push({ col, row, crop: null, progress: 0, watered: false, sparkle: random() });
    }
  }
  return {
    random,
    plots,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: { carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0, frostberry: 0 },
    can: CAN_CAPACITY,
    day: 1,
    seasonIndex: 0,
    dayTimer: 0,
    rainedToday: false,
    tool: { kind: TOOL_SEED, crop: 'carrot' },
    selectedCrop: 'carrot',
    score: 0,
    harvestedCount: 0,
    earned: 0,
    plantedCount: 0,
    wateredCount: 0,
    message: '',
    messageTimer: 0,
    over: false,
    muted: false,
    waterFx: [],
    events: 0,
  };
}

export const EVENT_NONE = 0;
export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_ERROR = 16;
export const EVENT_DAY = 32;
export const EVENT_SEASON = 64;
export const EVENT_OVER = 128;

export function seasonOf(state) {
  // Once the year is over the index runs past winter: the summary screen keeps
  // showing winter, the last season played.
  return SEASONS[Math.min(state.seasonIndex, SEASONS.length - 1)];
}

export function plotOf(state, col, row) {
  return state.plots[row * COLS + col];
}

function say(state, message) {
  state.message = message;
  state.messageTimer = 3;
}

/** Plant the selected seed in an empty bed. */
export function plantAt(state, col, row) {
  const plot = plotOf(state, col, row);
  const crop = CROPS[state.selectedCrop];
  if (plot.crop) { say(state, 'That bed is already planted.'); return EVENT_ERROR; }
  if (state.seeds[crop.id] <= 0) { say(state, `No ${crop.name} seeds — buy some in the seed shop.`); return EVENT_ERROR; }
  if (seasonMultiplier(crop, seasonOf(state).id) === 0) {
    say(state, `${crop.name} will not grow in ${seasonOf(state).name}.`);
    return EVENT_ERROR;
  }
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.progress = 0;
  plot.watered = false;
  state.plantedCount += 1;
  say(state, `Planted ${crop.name}. Water it to help it grow.`);
  return EVENT_PLANT;
}

/** Water a planted bed; the can holds CAN_CAPACITY splashes. */
export function waterAt(state, col, row) {
  const plot = plotOf(state, col, row);
  if (!plot.crop) { say(state, 'Nothing planted in that bed yet.'); return EVENT_ERROR; }
  if (plot.watered) { say(state, 'That bed is already watered today.'); return EVENT_ERROR; }
  if (state.can <= 0) { say(state, 'The can is empty — refill it at the well.'); return EVENT_ERROR; }
  state.can -= 1;
  plot.watered = true;
  state.wateredCount += 1;
  state.waterFx.push({ col, row, t: 0 });
  say(state, 'Splish! Watered.');
  return EVENT_WATER;
}

/** Harvest a ripe crop into the basket. */
export function harvestAt(state, col, row) {
  const plot = plotOf(state, col, row);
  if (!plot.crop) { say(state, 'Nothing to harvest in that bed.'); return EVENT_ERROR; }
  if (plot.progress < 1) {
    const crop = CROPS[plot.crop];
    say(state, `${crop.name} is not ripe yet — ${growthStage(plot.progress) === 0 ? 'just a seed' : 'still growing'}.`);
    return EVENT_ERROR;
  }
  const crop = CROPS[plot.crop];
  state.harvest[crop.id] += 1;
  state.harvestedCount += 1;
  state.score += 5;
  plot.crop = null;
  plot.progress = 0;
  plot.watered = false;
  say(state, `Harvested a ${crop.name}! Sell it from the basket.`);
  return EVENT_HARVEST;
}

/** Dig a bed up, clearing whatever is planted there. */
export function clearAt(state, col, row) {
  const plot = plotOf(state, col, row);
  if (!plot.crop) { say(state, 'That bed is already empty.'); return EVENT_ERROR; }
  plot.crop = null;
  plot.progress = 0;
  plot.watered = false;
  say(state, 'Bed cleared.');
  return EVENT_PLANT;
}

/** Buy one seed of a crop with coins. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.cost) { say(state, `Not enough coins for ${crop.name} seeds (${crop.cost}c).`); return EVENT_ERROR; }
  state.coins -= crop.cost;
  state.seeds[cropId] += 1;
  state.selectedCrop = cropId;
  state.tool = { kind: TOOL_SEED, crop: cropId };
  say(state, `Bought 1 ${crop.name} seed for ${crop.cost} coins.`);
  return EVENT_PLANT;
}

/** Sell the whole harvest basket for coins. */
export function sellAll(state) {
  let total = 0;
  let count = 0;
  for (const id of CROP_ORDER) {
    total += state.harvest[id] * CROPS[id].sell;
    count += state.harvest[id];
    state.harvest[id] = 0;
  }
  if (count === 0) { say(state, 'The basket is empty — harvest something first.'); return EVENT_ERROR; }
  state.coins += total;
  state.earned += total;
  state.score += total;
  say(state, `Sold ${count} crop${count === 1 ? '' : 's'} for ${total} coins!`);
  return EVENT_SELL;
}

/** Refill the watering can at the well. */
export function refillCan(state) {
  if (state.can >= CAN_CAPACITY) { say(state, 'The can is already full.'); return EVENT_ERROR; }
  state.can = CAN_CAPACITY;
  say(state, 'Can refilled at the well.');
  return EVENT_WATER;
}

/** Apply one tool click to a bed. */
export function applyTool(state, col, row) {
  if (state.tool.kind === TOOL_SEED) return plantAt(state, col, row);
  if (state.tool.kind === TOOL_WATER) return waterAt(state, col, row);
  if (state.tool.kind === TOOL_HARVEST) return harvestAt(state, col, row);
  return clearAt(state, col, row);
}

/**
 * Grow every watered crop by one day. Rain (Spring/Autumn, 25%) waters all beds.
 * Returns the events that happened: day, season change, or game over.
 */
export function endDay(state) {
  if (state.over) return EVENT_NONE;
  const season = seasonOf(state);
  const rain = (season.id === 'spring' || season.id === 'autumn') && state.random() < 0.25;
  state.rainedToday = rain;
  let events = EVENT_DAY;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    const crop = CROPS[plot.crop];
    const mult = seasonMultiplier(crop, season.id);
    const watered = plot.watered || rain;
    if (watered && mult > 0) plot.progress = Math.min(1, plot.progress + mult / crop.days);
    plot.watered = false;
  }
  state.day += 1;
  state.dayTimer = 0;
  if (rain) say(state, 'Rain overnight — every bed got watered!');
  if (state.day > DAYS_PER_SEASON) {
    state.day = 1;
    state.seasonIndex += 1;
    events |= EVENT_SEASON;
    if (state.seasonIndex >= SEASONS.length) {
      state.over = true;
      return events | EVENT_OVER;
    }
    say(state, `${seasonOf(state).name} has arrived — check what grows best now.`);
  }
  return events;
}

/** Advance the world clock; the day ends on its own when the timer runs out. */
export function stepWorld(state, dt) {
  if (state.over) return EVENT_NONE;
  state.dayTimer += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  for (const fx of state.waterFx) fx.t += dt;
  state.waterFx = state.waterFx.filter((fx) => fx.t < 0.9);
  if (state.dayTimer >= DAY_SECONDS) return endDay(state);
  return EVENT_NONE;
}

export function totalDaysLeft(state) {
  return TOTAL_DAYS - ((state.seasonIndex * DAYS_PER_SEASON) + (state.day - 1));
}

export function harvestTotal(state) {
  return CROP_ORDER.reduce((sum, id) => sum + state.harvest[id], 0);
}
