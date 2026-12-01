// Sprout Hollow — one source of truth for where every clickable panel, row and
// button sits, shared by the renderer (which draws them) and input (which tests
// clicks against them), so a button never drifts from its own hit area.

import { BOTTOM_H, CROP_ORDER, LEFT_W, RIGHT_W, TOPBAR_H } from './config.js';

/** The five seed-shop rows in the left panel. */
export function seedRowRect(index) {
  return { x: 14, y: TOPBAR_H + 118 + index * 50, w: LEFT_W - 28, h: 44 };
}

/** The buy button inside a seed row. */
export function seedBuyRect(index) {
  const r = seedRowRect(index);
  return { x: r.x + r.w - 52, y: r.y + 8, w: 44, h: 30 };
}

/** The three tool buttons in the left panel: water, harvest, shovel. */
export function toolRect(index) {
  return { x: 14 + index * ((LEFT_W - 28 - 12) / 3) + (index > 0 ? 6 * index : 0), y: TOPBAR_H + 382, w: (LEFT_W - 28 - 12) / 3, h: 44 };
}

/** The "Sell all" button under the harvest basket. */
export function sellRect() {
  return { x: 14, y: TOPBAR_H + 436, w: LEFT_W - 28, h: 38 };
}

/** The well in the right panel: click it to refill the watering can. */
export function wellRect() {
  return { x: 1280 - RIGHT_W + 16, y: TOPBAR_H + 84, w: RIGHT_W - 32, h: 150 };
}

/** The "End Day" button in the right panel. */
export function endDayRect() {
  return { x: 1280 - RIGHT_W + 16, y: TOPBAR_H + 352, w: RIGHT_W - 32, h: 44 };
}

/** The mute toggle in the bottom strip. */
export function muteRect() {
  return { x: 1280 - 116, y: 720 - BOTTOM_H + 8, w: 104, h: 28 };
}

/** Title-screen and summary-screen buttons (centred on the canvas). */
export function centreButtonRect(y, w = 260) {
  return { x: (1280 - w) / 2, y, w, h: 52 };
}

/** Does the point sit inside the rect? */
export function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

/** Seed row index at a point, or -1. */
export function seedRowAt(x, y) {
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inside(seedRowRect(i), x, y)) return i;
  }
  return -1;
}

/** Tool button index at a point, or -1. */
export function toolAt(x, y) {
  for (let i = 0; i < 3; i += 1) {
    if (inside(toolRect(i), x, y)) return i;
  }
  return -1;
}
