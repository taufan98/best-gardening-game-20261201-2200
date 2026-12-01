// Sprout Hollow — the screenshot scenes behind ?shot=title|spring|summer|autumn.
// Each scene plays the real rules forward from a fresh world with a fixed seed,
// using the same plant / water / harvest / end-day functions the player uses,
// so every frame is what a real game looks like and the same seed always gives
// the same frame. The mouse is parked over a bed with the watering can in hand.

import { COLS, ROWS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import {
  TOOL_HARVEST, TOOL_WATER, buySeed, endDay, harvestAt, plantAt, refillCan, waterAt,
} from './world.js';
import { plotRect } from './config.js';

/** Plant one crop in a bed, then optionally water it. */
function plant(state, col, row, cropId, water) {
  state.selectedCrop = cropId;
  state.tool = { kind: 'seed', crop: cropId };
  plantAt(state, col, row);
  if (water) waterAt(state, col, row);
}

/** Water every planted bed, then end the day. The can is refilled at the well first. */
function waterAllAndEndDay(state) {
  refillCan(state);
  for (const plot of state.plots) {
    if (plot.crop && !plot.watered) waterAt(state, plot.col, plot.row);
  }
  endDay(state);
}

/** Park the watering can over one bed, as a player about to water it. */
function canOver(state, col, row) {
  const r = plotRect(col, row);
  state.tool = { kind: TOOL_WATER };
  return { mouseX: r.x + r.w / 2, mouseY: r.y + r.h / 2, hoverPlot: { col, row } };
}

/** Spring, day 2: beds at seed, sprout and growing stages, can in hand. */
function stageSpring(state) {
  plant(state, 0, 0, 'carrot', true);
  plant(state, 1, 0, 'carrot', true);
  plant(state, 2, 0, 'carrot', false);
  plant(state, 3, 0, 'pumpkin', true);
  plant(state, 4, 0, 'sunflower', true);
  plant(state, 0, 1, 'tomato', true);
  plant(state, 1, 1, 'tomato', true);
  plant(state, 2, 1, 'tomato', false);
  plant(state, 0, 2, 'carrot', true);
  plant(state, 3, 2, 'sunflower', true);
  endDay(state);
  plant(state, 2, 2, 'tomato', true);
  plant(state, 4, 2, 'carrot', false);
  return { screen: SCREEN_PLAY, best: 0, mouse: canOver(state, 1, 0) };
}

/** Summer, day 2: ripe carrots in the beds and the basket, tomatoes growing. */
function stageSummer(state) {
  stageSpring(state);
  waterAllAndEndDay(state);
  waterAllAndEndDay(state);
  waterAllAndEndDay(state);
  waterAllAndEndDay(state);
  // Spring is over: summer day 1. Fresh summer planting, then two more days.
  plant(state, 0, 3, 'tomato', true);
  plant(state, 1, 3, 'sunflower', true);
  plant(state, 2, 3, 'tomato', true);
  plant(state, 5, 0, 'carrot', true);
  waterAllAndEndDay(state);
  waterAllAndEndDay(state);
  // Harvest the ripe crops, but leave two ripe carrots standing to show them off.
  for (const plot of state.plots) {
    if (plot.crop && plot.progress >= 1 && !(plot.col === 0 && plot.row === 0) && !(plot.col === 1 && plot.row === 0)) {
      harvestAt(state, plot.col, plot.row);
    }
  }
  buySeed(state, 'pumpkin');
  buySeed(state, 'sunflower');
  return { screen: SCREEN_PLAY, best: state.score, mouse: canOver(state, 0, 1) };
}

/** Autumn, day 4: pumpkins ripe in the beds, a full harvest basket. */
function stageAutumn(state) {
  stageSummer(state);
  waterAllAndEndDay(state);
  waterAllAndEndDay(state);
  waterAllAndEndDay(state);
  waterAllAndEndDay(state);
  waterAllAndEndDay(state);
  // Autumn day 1. Stock up, then plant the autumn beds: pumpkins love autumn.
  buySeed(state, 'pumpkin');
  buySeed(state, 'pumpkin');
  buySeed(state, 'tomato');
  plant(state, 2, 0, 'pumpkin', true);
  plant(state, 3, 0, 'pumpkin', true);
  plant(state, 0, 1, 'pumpkin', true);
  plant(state, 4, 0, 'tomato', true);
  plant(state, 5, 0, 'sunflower', true);
  waterAllAndEndDay(state);
  waterAllAndEndDay(state);
  waterAllAndEndDay(state);
  // Harvest the ripe crops on even columns; leave the odd ones standing, ripe.
  for (const plot of state.plots) {
    if (plot.crop && plot.progress >= 1 && plot.col % 2 === 0) harvestAt(state, plot.col, plot.row);
  }
  return { screen: SCREEN_PLAY, best: state.score, mouse: canOver(state, 1, 0) };
}

/**
 * Set `state` to the named scene and return the screen to draw, the best score
 * to show and the mouse position (the watering can) to paint with it.
 */
export function stageShot(name, state) {
  if (name === 'spring') return stageSpring(state);
  if (name === 'summer') return stageSummer(state);
  if (name === 'autumn') return stageAutumn(state);
  if (name === 'over') {
    // A finished year: play a whole year out, then show the summary screen.
    stageAutumn(state);
    while (!state.over) waterAllAndEndDay(state);
    return { screen: SCREEN_OVER, best: state.score, mouse: { mouseX: 640, mouseY: 360, hoverPlot: null } };
  }
  return { screen: SCREEN_TITLE, best: 0, mouse: { mouseX: 640, mouseY: 360, hoverPlot: null } };
}
