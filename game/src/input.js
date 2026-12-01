// Sprout Hollow — mouse and keyboard: turns canvas clicks and key presses into
// game actions (bits the main loop reads each frame). No game rules here.

import { CROP_ORDER, VIEW_HEIGHT, VIEW_WIDTH, plotAt } from './config.js';
import { centreButtonRect, endDayRect, inside, muteRect, seedBuyRect, seedRowAt, sellRect, toolAt, wellRect } from './layout.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;

/**
 * Tracks the pointer in canvas coordinates (the canvas is scaled to the window,
 * so client pixels are mapped back to the 1280x720 view) and the keys pressed.
 */
export function createInput(canvas, handlers) {
  const state = {
    mouseX: VIEW_WIDTH / 2,
    mouseY: VIEW_HEIGHT / 2,
    mouseDown: false,
    actions: 0,
    hoverPlot: null,
  };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT,
    };
  }

  function clickAt(x, y) {
    // Title / summary screens: the big centred button.
    if (handlers.screen() === 'title' || handlers.screen() === 'over') {
      const btn = centreButtonRect(handlers.screen() === 'title' ? 470 : 500);
      if (inside(btn, x, y)) state.actions |= ACTION_CONFIRM;
      return;
    }
    if (handlers.screen() === 'paused') {
      state.actions |= ACTION_PAUSE;
      return;
    }
    if (handlers.screen() !== 'play') return;
    if (inside(muteRect(), x, y)) { state.actions |= ACTION_MUTE; return; }
    if (inside(endDayRect(), x, y)) { state.actions |= ACTION_END_DAY; return; }
    if (inside(wellRect(), x, y)) { handlers.refill(); return; }
    if (inside(sellRect(), x, y)) { handlers.sell(); return; }
    const tool = toolAt(x, y);
    if (tool >= 0) { handlers.selectTool(tool); return; }
    const row = seedRowAt(x, y);
    if (row >= 0) {
      if (inside(seedBuyRect(row), x, y)) handlers.buy(CROP_ORDER[row]);
      else handlers.selectSeed(CROP_ORDER[row]);
      return;
    }
    const plot = plotAt(x, y);
    if (plot) handlers.useTool(plot.col, plot.row);
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.hoverPlot = plotAt(p.x, p.y);
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toCanvas(event);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseDown = true;
    clickAt(p.x, p.y);
  });
  window.addEventListener('mouseup', () => { state.mouseDown = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') { state.actions |= ACTION_CONFIRM; event.preventDefault(); }
    else if (key === 'p' || key === 'escape') state.actions |= ACTION_PAUSE;
    else if (key === 'n') state.actions |= ACTION_END_DAY;
    else if (key === 'm') state.actions |= ACTION_MUTE;
    else if (key >= '1' && key <= '5') handlers.selectSeed(CROP_ORDER[Number(key) - 1]);
    else if (key === 'w') handlers.selectTool(0);
    else if (key === 'h') handlers.selectTool(1);
    else if (key === 'x') handlers.selectTool(2);
    else if (key === 'f') handlers.refill();
    else if (key === 's') handlers.sell();
    else if (key === 'arrowleft' || key === 'a') handlers.nudge(-1, 0);
    else if (key === 'arrowright' || key === 'd') handlers.nudge(1, 0);
    else if (key === 'arrowup') handlers.nudge(0, -1);
    else if (key === 'arrowdown') handlers.nudge(0, 1);
  });

  return {
    state,
    /** Take and clear the actions queued since the last read. */
    takeActions() {
      const actions = state.actions;
      state.actions = 0;
      return actions;
    },
  };
}
