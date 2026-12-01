// Sprout Hollow — configuration: canvas, layout, crops, seasons, rules.
// Every number the game balances on lives here so the other modules stay small.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const STEP = 1 / 60;
export const BEST_KEY = 'sprout-hollow-best';
export const CAN_CAPACITY = 10;
export const DAY_SECONDS = 24;
export const DAYS_PER_SEASON = 6;
export const COLS = 6;
export const ROWS = 4;

// Layout: top bar, left seed panel, garden grid, right well panel, bottom hint strip.
export const TOPBAR_H = 64;
export const LEFT_W = 252;
export const RIGHT_W = 252;
export const BOTTOM_H = 44;
export const GARDEN = { x: LEFT_W + 14, y: TOPBAR_H + 18, w: 1280 - LEFT_W - RIGHT_W - 28 };
export const PLOT_W = 118;
export const PLOT_H = 108;
export const PLOT_GAP_X = 12;
export const PLOT_GAP_Y = 14;

/** Pixel rect of one garden bed. */
export function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (PLOT_W + PLOT_GAP_X),
    y: GARDEN.y + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

/** Which bed, if any, holds this canvas point. */
export function plotAt(x, y) {
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { col, row };
    }
  }
  return null;
}

// Crops: days = watered days to ripen, cost = seed price, sell = harvest price,
// best = seasons where it grows 1.5x, poor = seasons where it grows 0.5x,
// winterOnly crops do not grow at all outside winter.
export const CROPS = {
  carrot: {
    id: 'carrot', name: 'Sunny Carrot', days: 2, cost: 2, sell: 6,
    best: ['spring', 'summer'], poor: ['autumn'], color: '#ff8c2e', leaf: '#3f9e4d',
  },
  tomato: {
    id: 'tomato', name: 'Ruby Tomato', days: 3, cost: 4, sell: 12,
    best: ['summer', 'autumn'], poor: ['spring'], color: '#e23b3b', leaf: '#2f7d32',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Moon Pumpkin', days: 4, cost: 6, sell: 20,
    best: ['autumn'], poor: ['spring', 'summer'], color: '#ff7a1a', leaf: '#4a7c2f',
  },
  sunflower: {
    id: 'sunflower', name: 'Dawn Sunflower', days: 3, cost: 5, sell: 15,
    best: ['summer'], poor: ['autumn', 'spring'], color: '#ffc93c', leaf: '#3f8f3a',
  },
  frostberry: {
    id: 'frostberry', name: 'Frostberry', days: 3, cost: 5, sell: 16,
    best: ['winter'], poor: [], winterOnly: true, color: '#7ec8ff', leaf: '#2e6b8a',
  },
};
export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin', 'sunflower', 'frostberry'];

export const SEASONS = [
  { id: 'spring', name: 'Spring', sky: '#bfe8c9', grass: '#7cc46a', accent: '#ff8fb3' },
  { id: 'summer', name: 'Summer', sky: '#ffe9a8', grass: '#5fb84e', accent: '#ffcf3d' },
  { id: 'autumn', name: 'Autumn', sky: '#ffd9a0', grass: '#b98a3e', accent: '#ff7a2e' },
  { id: 'winter', name: 'Winter', sky: '#dfe9f5', grass: '#a8b8a0', accent: '#7ec8ff' },
];

/** Growth multiplier for a crop in a season: 0 means it will not grow. */
export function seasonMultiplier(crop, seasonId) {
  if (crop.winterOnly) return seasonId === 'winter' ? 1.5 : 0;
  if (seasonId === 'winter') return 0;
  if (crop.best.includes(seasonId)) return 1.5;
  if (crop.poor.includes(seasonId)) return 0.5;
  return 1;
}

/** Stage 0..3 from growth progress 0..1. */
export function growthStage(progress) {
  if (progress >= 1) return 3;
  if (progress >= 0.66) return 2;
  if (progress >= 0.3) return 1;
  return 0;
}

export const START_COINS = 30;
export const START_SEEDS = { carrot: 5, tomato: 3, pumpkin: 1, sunflower: 1, frostberry: 0 };
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON;
