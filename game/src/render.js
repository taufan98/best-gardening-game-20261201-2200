// Sprout Hollow — everything the player sees, drawn on one canvas: the season
// calendar, the seed shop and harvest basket, the garden beds with crops at
// four growth stages, the well, and the watering can held at the cursor.

import {
  BOTTOM_H, CAN_CAPACITY, COLS, CROP_ORDER, CROPS, DAYS_PER_SEASON, DAY_SECONDS,
  LEFT_W, RIGHT_W, ROWS, SEASONS, TOPBAR_H, VIEW_HEIGHT, VIEW_WIDTH,
  growthStage, plotRect,
} from './config.js';
import { TOOL_HARVEST, TOOL_SEED, TOOL_SHOVEL, TOOL_WATER, harvestTotal, seasonOf } from './world.js';
import { centreButtonRect, endDayRect, muteRect, seedBuyRect, seedRowRect, sellRect, toolRect, wellRect } from './layout.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TOOL_LABELS = [
  { kind: TOOL_WATER, label: 'Water', key: 'W' },
  { kind: TOOL_HARVEST, label: 'Harvest', key: 'H' },
  { kind: TOOL_SHOVEL, label: 'Dig up', key: 'X' },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size * 0.32, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop plant at one growth stage, drawn inside a bed rect. */
function drawCrop(ctx, crop, stage, cx, cy, scale, sparkle) {
  const s = scale;
  if (stage === 0) {
    // Seeds: three pale little mounds in the soil.
    ctx.fillStyle = '#e8d9a0';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy + 16 * s, 7 * s, 4 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    // Sprouts: two small green shoots.
    ctx.strokeStyle = '#3f9e4d';
    ctx.lineWidth = 3 * s;
    ctx.lineCap = 'round';
    for (const dx of [-8, 8]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * s, cy + 18 * s);
      ctx.quadraticCurveTo(cx + dx * s, cy, cx + (dx + 6) * s, cy - 10 * s);
      ctx.stroke();
    }
    drawLeaf(ctx, cx - 10 * s, cy - 8 * s, 12 * s, -0.7, '#58b368');
    drawLeaf(ctx, cx + 12 * s, cy - 8 * s, 12 * s, 0.7, '#58b368');
    return;
  }
  if (stage === 2) {
    // Growing: a bushy plant, crop-coloured buds starting to show.
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.5;
      drawLeaf(ctx, cx + Math.cos(a) * 10 * s, cy + 14 * s + Math.sin(a) * 8 * s, 22 * s, a + 1.2, crop.leaf);
    }
    ctx.fillStyle = crop.color;
    ctx.globalAlpha = 0.55;
    for (const [dx, dy] of [[-8, -2], [8, -6], [0, 6]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return;
  }
  // Ripe: the crop itself, recognisable and ready to pick.
  if (crop.id === 'carrot') {
    for (let i = 0; i < 4; i += 1) drawLeaf(ctx, cx + (i - 1.5) * 8 * s, cy - 6 * s, 24 * s, (i - 1.5) * 0.45, '#3f9e4d');
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath();
    ctx.moveTo(cx - 12 * s, cy + 2 * s);
    ctx.lineTo(cx + 12 * s, cy + 2 * s);
    ctx.lineTo(cx, cy + 26 * s);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'tomato') {
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.55;
      drawLeaf(ctx, cx + Math.cos(a) * 12 * s, cy + 12 * s + Math.sin(a) * 10 * s, 24 * s, a + 1.2, '#2f7d32');
    }
    ctx.fillStyle = '#e23b3b';
    for (const [dx, dy, r] of [[-12, -2, 9], [10, -6, 10], [0, 8, 9]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff7a6e';
      ctx.beginPath();
      ctx.arc(cx + (dx - 3) * s, cy + (dy - 3) * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e23b3b';
    }
  } else if (crop.id === 'pumpkin') {
    for (let i = 0; i < 3; i += 1) drawLeaf(ctx, cx + (i - 1) * 14 * s, cy - 12 * s, 20 * s, (i - 1) * 0.5, '#4a7c2f');
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8 * s, 24 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d95f00';
    ctx.lineWidth = 2 * s;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy + 8 * s, 5 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3f7d2e';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8 * s);
    ctx.quadraticCurveTo(cx + 4 * s, cy - 18 * s, cx + 10 * s, cy - 16 * s);
    ctx.stroke();
  } else if (crop.id === 'sunflower') {
    ctx.strokeStyle = '#3f8f3a';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 20 * s);
    ctx.lineTo(cx, cy - 14 * s);
    ctx.stroke();
    drawLeaf(ctx, cx - 8 * s, cy + 4 * s, 18 * s, -0.9, '#3f8f3a');
    drawLeaf(ctx, cx + 8 * s, cy + 10 * s, 18 * s, 0.9, '#3f8f3a');
    ctx.fillStyle = '#ffc93c';
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 15 * s, cy - 16 * s + Math.sin(a) * 15 * s, 8 * s, 4 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4a1f';
    ctx.beginPath();
    ctx.arc(cx, cy - 16 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6a35';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(cx + (i - 2) * 4 * s, cy - 18 * s + (i % 2) * 4 * s, 1.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Frostberry: frosty blue berries on a dark bush.
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.5;
      drawLeaf(ctx, cx + Math.cos(a) * 11 * s, cy + 12 * s + Math.sin(a) * 9 * s, 22 * s, a + 1.2, '#2e6b8a');
    }
    ctx.fillStyle = '#7ec8ff';
    for (const [dx, dy] of [[-12, -2], [10, -6], [0, 8], [-2, -10]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8f6ff';
      ctx.beginPath();
      ctx.arc(cx + (dx - 2) * s, cy + (dy - 2) * s, 2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7ec8ff';
    }
  }
  // Ripe sparkle so a ready bed reads at a glance.
  if (sparkle > 0.5) {
    ctx.strokeStyle = '#fff8c0';
    ctx.lineWidth = 2;
    const px = cx + 22 * s;
    const py = cy - 22 * s;
    ctx.beginPath();
    ctx.moveTo(px - 6, py);
    ctx.lineTo(px + 6, py);
    ctx.moveTo(px, py - 6);
    ctx.lineTo(px, py + 6);
    ctx.stroke();
  }
}

/** A watering can, drawn at the cursor when the water tool is in hand. */
function drawWateringCan(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Spout.
  ctx.strokeStyle = '#5a7d9e';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.lineTo(-30, -14);
  ctx.stroke();
  ctx.fillStyle = '#7ea8c9';
  ctx.beginPath();
  ctx.arc(-32, -15, 5, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = '#4f8fbf';
  roundRect(ctx, -18, -16, 38, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#6fb0dd';
  roundRect(ctx, -14, -12, 30, 10, 5);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#3a6b8f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(8, -2, 12, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.restore();
}

/** Season particles: petals in spring, leaves in autumn, snow in winter. */
function drawParticles(ctx, seasonId, time) {
  const count = seasonId === 'summer' ? 0 : 26;
  for (let i = 0; i < count; i += 1) {
    const speed = seasonId === 'winter' ? 22 : 34;
    const drift = ((i * 137.5 + time * speed) % (VIEW_HEIGHT + 40)) - 20;
    const x = (i * 197.3 + Math.sin(time * 0.7 + i) * 24 + VIEW_WIDTH) % VIEW_WIDTH;
    const y = drift;
    if (seasonId === 'spring') {
      ctx.fillStyle = 'rgba(255, 143, 179, 0.75)';
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 4, Math.sin(time + i) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (seasonId === 'autumn') {
      ctx.fillStyle = i % 2 ? 'rgba(230, 126, 34, 0.8)' : 'rgba(200, 90, 20, 0.8)';
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 4, Math.sin(time * 0.8 + i) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (seasonId === 'winter') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (seasonId === 'summer') {
    ctx.fillStyle = '#ffdf4d';
    ctx.beginPath();
    ctx.arc(VIEW_WIDTH - 90, 110, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 223, 77, 0.7)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(VIEW_WIDTH - 90 + Math.cos(a) * 38, 110 + Math.sin(a) * 38);
      ctx.lineTo(VIEW_WIDTH - 90 + Math.cos(a) * 50, 110 + Math.sin(a) * 50);
      ctx.stroke();
    }
  }
}

/** The top bar: title, the season calendar, coins and score. */
function drawTopBar(ctx, state) {
  ctx.fillStyle = '#2e4a2f';
  ctx.fillRect(0, 0, VIEW_WIDTH, TOPBAR_H);
  text(ctx, '🌱 Sprout Hollow', 18, TOPBAR_H / 2 + 1, 26, '#f5eeda', 'left', '800');
  // Season calendar: four season boxes, the current one lit, with day dots.
  const calX = 300;
  const calW = 560;
  const boxW = calW / 4;
  SEASONS.forEach((season, i) => {
    const x = calX + i * boxW;
    const current = i === Math.min(state.seasonIndex, SEASONS.length - 1);
    ctx.fillStyle = current ? season.accent : 'rgba(255,255,255,0.14)';
    roundRect(ctx, x + 3, 8, boxW - 6, TOPBAR_H - 16, 8);
    ctx.fill();
    if (current) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      roundRect(ctx, x + 3, 8, boxW - 6, TOPBAR_H - 16, 8);
      ctx.stroke();
    }
    text(ctx, season.name, x + boxW / 2, 22, 14, current ? '#24301f' : '#e8e2c8', 'center', '700');
    // Day dots for this season.
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const done = i < state.seasonIndex || (i === state.seasonIndex && d < state.day - 1);
      ctx.fillStyle = done ? '#ffffff' : 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(x + boxW / 2 - 22 + d * 9, 42, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  text(ctx, `Day ${state.day} / ${DAYS_PER_SEASON}`, calX + calW + 16, 24, 15, '#f5eeda', 'left', '700');
  text(ctx, `Season ${Math.min(state.seasonIndex + 1, SEASONS.length)} of 4`, calX + calW + 16, 44, 12, '#cfd8b8', 'left');
  text(ctx, `🪙 ${state.coins}`, VIEW_WIDTH - 210, 24, 20, '#ffd94d', 'right', '800');
  text(ctx, `Score ${state.score}`, VIEW_WIDTH - 210, 46, 14, '#e8e2c8', 'right');
}

/** The left panel: seed shop rows, tool buttons, harvest basket, sell button. */
function drawLeftPanel(ctx, state) {
  ctx.fillStyle = '#f2e8d5';
  ctx.fillRect(0, TOPBAR_H, LEFT_W, VIEW_HEIGHT - TOPBAR_H - BOTTOM_H);
  text(ctx, 'SEED SHOP', 14, TOPBAR_H + 22, 15, '#5a4632', 'left', '800');
  text(ctx, 'Click a row to plant it · + to buy', 14, TOPBAR_H + 42, 11, '#8a7a5f');
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const r = seedRowRect(i);
    const selected = state.tool.kind === TOOL_SEED && state.selectedCrop === id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#ffffff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#c98f1b';
      ctx.lineWidth = 2;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
    }
    drawCrop(ctx, crop, 3, r.x + 26, r.y + 12, 0.62, 0);
    const star = !state.over && crop.best.includes(seasonOf(state).id) ? ' ★' : '';
    text(ctx, crop.name + star, r.x + 52, r.y + 14, 13, '#33302a', 'left', '700');
    const winterNote = crop.winterOnly && seasonOf(state).id !== 'winter' ? ' · winter only' : '';
    text(ctx, `× ${state.seeds[id]}${winterNote}`, r.x + 52, r.y + 33, 11, '#7a6a4f');
    const buy = seedBuyRect(i);
    ctx.fillStyle = state.coins >= crop.cost ? '#4a9e4d' : '#b9b2a2';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6);
    ctx.fill();
    text(ctx, `+ ${crop.cost}c`, buy.x + buy.w / 2, buy.y + buy.h / 2 + 1, 11, '#ffffff', 'center', '700');
  });
  text(ctx, 'TOOLS', 14, TOPBAR_H + 374, 15, '#5a4632', 'left', '800');
  TOOL_LABELS.forEach((tool, i) => {
    const r = toolRect(i);
    const active = state.tool.kind === tool.kind;
    ctx.fillStyle = active ? '#4f8fbf' : '#ffffff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#2e5d80';
      ctx.lineWidth = 2;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
    }
    text(ctx, tool.label, r.x + r.w / 2, r.y + 15, 13, active ? '#ffffff' : '#33302a', 'center', '700');
    text(ctx, `[${tool.key}]`, r.x + r.w / 2, r.y + 32, 10, active ? '#d8ecfa' : '#8a7a5f', 'center');
  });
  text(ctx, 'HARVEST BASKET', 14, TOPBAR_H + 492, 15, '#5a4632', 'left', '800');
  const total = harvestTotal(state);
  if (total === 0) {
    text(ctx, 'Empty — harvest a ripe crop.', 14, TOPBAR_H + 516, 12, '#8a7a5f');
  } else {
    let y = TOPBAR_H + 512;
    CROP_ORDER.forEach((id) => {
      if (state.harvest[id] <= 0) return;
      const crop = CROPS[id];
      drawCrop(ctx, crop, 3, 26, y - 6, 0.5, 0);
      text(ctx, `${crop.name} × ${state.harvest[id]}`, 46, y, 13, '#33302a', 'left', '700');
      text(ctx, `${state.harvest[id] * crop.sell}c`, LEFT_W - 16, y, 13, '#4a7d2e', 'right', '700');
      y += 20;
    });
  }
  const sell = sellRect();
  ctx.fillStyle = total > 0 ? '#d98a1f' : '#b9b2a2';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 8);
  ctx.fill();
  text(ctx, total > 0 ? `Sell all [S] — ${CROP_ORDER.reduce((s, id) => s + state.harvest[id] * CROPS[id].sell, 0)} coins` : 'Sell all [S]', sell.x + sell.w / 2, sell.y + sell.h / 2 + 1, 13, '#ffffff', 'center', '700');
}

/** The garden beds, crops, hover highlight and watering splashes. */
function drawGarden(ctx, state, mouse, time) {
  const season = seasonOf(state);
  ctx.fillStyle = season.grass;
  ctx.fillRect(LEFT_W, TOPBAR_H, VIEW_WIDTH - LEFT_W - RIGHT_W, VIEW_HEIGHT - TOPBAR_H - BOTTOM_H);
  // Fence along the top of the garden.
  ctx.fillStyle = '#8a6a42';
  for (let x = LEFT_W + 8; x < VIEW_WIDTH - RIGHT_W - 8; x += 34) ctx.fillRect(x, TOPBAR_H + 2, 6, 12);
  ctx.fillRect(LEFT_W + 4, TOPBAR_H + 8, VIEW_WIDTH - LEFT_W - RIGHT_W - 8, 4);
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const plot = state.plots[row * COLS + col];
      const r = plotRect(col, row);
      const hovered = mouse.hoverPlot && mouse.hoverPlot.col === col && mouse.hoverPlot.row === row;
      ctx.fillStyle = plot.watered ? '#5d3a1a' : '#7a5230';
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.fillStyle = plot.watered ? '#4a2d14' : '#6b4526';
      roundRect(ctx, r.x + 5, r.y + 5, r.w - 10, r.h - 10, 8);
      ctx.fill();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let f = 1; f <= 3; f += 1) {
        ctx.beginPath();
        ctx.moveTo(r.x + 10, r.y + (r.h / 4) * f);
        ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * f);
        ctx.stroke();
      }
      if (plot.crop) {
        const crop = CROPS[plot.crop];
        const stage = growthStage(plot.progress);
        const pulse = stage === 3 ? 1 + Math.sin(time * 3 + plot.sparkle * 6) * 0.04 : 1;
        drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h / 2 - 6, pulse, plot.sparkle);
        if (stage === 3) {
          ctx.strokeStyle = 'rgba(255, 248, 192, 0.9)';
          ctx.lineWidth = 2;
          roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
          ctx.stroke();
        }
        if (plot.watered) {
          ctx.fillStyle = 'rgba(120, 180, 255, 0.35)';
          roundRect(ctx, r.x + 8, r.y + r.h - 16, r.w - 16, 6, 3);
          ctx.fill();
        }
        // Growth bar for a growing crop.
        if (plot.progress < 1) {
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          roundRect(ctx, r.x + 12, r.y + r.h - 12, r.w - 24, 5, 2);
          ctx.fill();
          ctx.fillStyle = '#8fd14f';
          roundRect(ctx, r.x + 12, r.y + r.h - 12, (r.w - 24) * plot.progress, 5, 2);
          ctx.fill();
        }
      }
      if (hovered) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 9);
        ctx.stroke();
      }
    }
  }
  // Watering splashes.
  for (const fx of state.waterFx) {
    const r = plotRect(fx.col, fx.row);
    const alpha = 1 - fx.t / 0.9;
    ctx.fillStyle = `rgba(140, 200, 255, ${alpha})`;
    for (let i = 0; i < 6; i += 1) {
      const dx = ((i * 37) % 60) - 30;
      ctx.beginPath();
      ctx.arc(r.x + r.w / 2 + dx, r.y + 20 + fx.t * 60 + (i % 3) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The right panel: the well, the can's water level, the day clock, season tips. */
function drawRightPanel(ctx, state) {
  ctx.fillStyle = '#eef3f7';
  ctx.fillRect(VIEW_WIDTH - RIGHT_W, TOPBAR_H, RIGHT_W, VIEW_HEIGHT - TOPBAR_H - BOTTOM_H);
  text(ctx, 'THE WELL', VIEW_WIDTH - RIGHT_W + 16, TOPBAR_H + 22, 15, '#3a4a5a', 'left', '800');
  const well = wellRect();
  ctx.fillStyle = '#cfe3ef';
  roundRect(ctx, well.x, well.y, well.w, well.h, 10);
  ctx.fill();
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(well.x + 14, well.y + 18, well.w - 28, 10);
  ctx.fillRect(well.x + 14, well.y + 18, 10, 52);
  ctx.fillRect(well.x + well.w - 24, well.y + 18, 10, 52);
  ctx.fillStyle = '#3d6b8f';
  ctx.beginPath();
  ctx.ellipse(well.x + well.w / 2, well.y + 96, 62, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7ec8ff';
  ctx.beginPath();
  ctx.ellipse(well.x + well.w / 2, well.y + 92, 50, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'Click the well to refill [F]', well.x + well.w / 2, well.y + well.h - 14, 12, '#3a4a5a', 'center', '700');
  // Watering can level.
  const barY = TOPBAR_H + 258;
  text(ctx, 'WATERING CAN', VIEW_WIDTH - RIGHT_W + 16, barY, 13, '#3a4a5a', 'left', '800');
  drawWateringCan(ctx, VIEW_WIDTH - 52, barY + 24, 0.9);
  ctx.fillStyle = '#d5dde3';
  roundRect(ctx, VIEW_WIDTH - RIGHT_W + 16, barY + 16, 150, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#4f8fbf';
  roundRect(ctx, VIEW_WIDTH - RIGHT_W + 16, barY + 16, 150 * (state.can / CAN_CAPACITY), 14, 7);
  ctx.fill();
  text(ctx, `${state.can} / ${CAN_CAPACITY}`, VIEW_WIDTH - RIGHT_W + 16, barY + 42, 12, '#3a4a5a', 'left');
  // Day clock.
  const clockY = TOPBAR_H + 318;
  text(ctx, `DAY ${state.day} — ${seasonOf(state).name.toUpperCase()}`, VIEW_WIDTH - RIGHT_W + 16, clockY, 13, '#3a4a5a', 'left', '800');
  const frac = state.over ? 1 : state.dayTimer / DAY_SECONDS;
  ctx.fillStyle = '#d5dde3';
  roundRect(ctx, VIEW_WIDTH - RIGHT_W + 16, clockY + 12, RIGHT_W - 32, 10, 5);
  ctx.fill();
  ctx.fillStyle = seasonOf(state).accent;
  roundRect(ctx, VIEW_WIDTH - RIGHT_W + 16, clockY + 12, (RIGHT_W - 32) * frac, 10, 5);
  ctx.fill();
  const end = endDayRect();
  ctx.fillStyle = '#4a9e4d';
  roundRect(ctx, end.x, end.y, end.w, end.h, 8);
  ctx.fill();
  text(ctx, 'End Day [N]', end.x + end.w / 2, end.y + end.h / 2 + 1, 15, '#ffffff', 'center', '700');
  // Season tips.
  const tipY = TOPBAR_H + 472;
  text(ctx, 'SEASON NOTES', VIEW_WIDTH - RIGHT_W + 16, tipY, 13, '#3a4a5a', 'left', '800');
  const tips = {
    spring: 'Spring: carrots & rain love you. Rain waters beds for free.',
    summer: 'Summer: tomatoes & sunflowers grow fast. Water often!',
    autumn: 'Autumn: pumpkins shine. Last chance before winter.',
    winter: 'Winter: only Frostberry grows. Sell, restock, plan.',
  };
  const words = tips[seasonOf(state).id].split(' ');
  let line = '';
  let ly = tipY + 20;
  for (const word of words) {
    if ((line + word).length > 26) {
      text(ctx, line, VIEW_WIDTH - RIGHT_W + 16, ly, 12, '#5a6a7a');
      line = '';
      ly += 17;
    }
    line += `${word} `;
  }
  text(ctx, line, VIEW_WIDTH - RIGHT_W + 16, ly, 12, '#5a6a7a');
  text(ctx, `Days left: ${state.over ? 0 : 24 - ((state.seasonIndex * DAYS_PER_SEASON) + (state.day - 1))}`, VIEW_WIDTH - RIGHT_W + 16, tipY + 96, 12, '#5a6a7a', 'left', '700');
}

/** The bottom strip: the latest message, controls, mute. */
function drawBottomStrip(ctx, state) {
  ctx.fillStyle = '#2e4a2f';
  ctx.fillRect(0, VIEW_HEIGHT - BOTTOM_H, VIEW_WIDTH, BOTTOM_H);
  const msg = state.messageTimer > 0 ? state.message : 'Plant a seed, water it, harvest when ripe, sell the basket.';
  text(ctx, msg, 16, VIEW_HEIGHT - BOTTOM_H / 2 + 1, 14, '#f5eeda');
  const mute = muteRect();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, mute.x, mute.y, mute.w, mute.h, 6);
  ctx.fill();
  text(ctx, state.muted ? '🔇 Muted [M]' : '🔊 Sound [M]', mute.x + mute.w / 2, mute.y + mute.h / 2 + 1, 12, '#f5eeda', 'center', '700');
}

function drawOverlay(ctx, alpha) {
  ctx.fillStyle = `rgba(20, 32, 20, ${alpha})`;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

function drawTitle(ctx, state, best, time) {
  drawTopBar(ctx, state);
  drawLeftPanel(ctx, state);
  drawGarden(ctx, state, { hoverPlot: null }, time);
  drawRightPanel(ctx, state);
  drawBottomStrip(ctx, state);
  drawOverlay(ctx, 0.55);
  ctx.fillStyle = '#f5eeda';
  text(ctx, '🌱 Sprout Hollow', VIEW_WIDTH / 2, 170, 64, '#f5eeda', 'center', '800');
  text(ctx, 'A little garden, four seasons, one watering can.', VIEW_WIDTH / 2, 226, 20, '#ffe9a8', 'center');
  text(ctx, 'Plant seeds · Water them · Harvest when ripe · Sell the basket · Survive all four seasons', VIEW_WIDTH / 2, 258, 16, '#e8e2c8', 'center');
  text(ctx, 'Carrots love spring · Tomatoes & sunflowers love summer · Pumpkins love autumn · Frostberry alone loves winter', VIEW_WIDTH / 2, 288, 14, '#cfd8b8', 'center');
  const btn = centreButtonRect(470);
  ctx.fillStyle = '#4a9e4d';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  text(ctx, 'Start Gardening', btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, 20, '#ffffff', 'center', '800');
  text(ctx, 'Click or press Space · 1–5 pick seeds · W water · H harvest · N end day · P pause', VIEW_WIDTH / 2, 556, 13, '#e8e2c8', 'center');
  if (best > 0) text(ctx, `Best score: ${best}`, VIEW_WIDTH / 2, 588, 14, '#ffd94d', 'center', '700');
}

function drawPaused(ctx) {
  drawOverlay(ctx, 0.5);
  text(ctx, 'Paused', VIEW_WIDTH / 2, 320, 48, '#f5eeda', 'center', '800');
  text(ctx, 'Press P or click to keep gardening', VIEW_WIDTH / 2, 372, 16, '#e8e2c8', 'center');
}

function drawOver(ctx, state, best) {
  drawOverlay(ctx, 0.72);
  text(ctx, '🌻 The Year Is Done', VIEW_WIDTH / 2, 150, 48, '#f5eeda', 'center', '800');
  text(ctx, 'Four seasons of Sprout Hollow, from first seed to last frost.', VIEW_WIDTH / 2, 200, 17, '#e8e2c8', 'center');
  const rows = [
    ['Final score', String(state.score)],
    ['Best score', String(Math.max(best, state.score))],
    ['Coins earned', `${state.earned} 🪙`],
    ['Crops harvested', String(state.harvestedCount)],
    ['Seeds planted', String(state.plantedCount)],
    ['Beds watered', String(state.wateredCount)],
  ];
  let y = 258;
  for (const [label, value] of rows) {
    text(ctx, label, VIEW_WIDTH / 2 - 150, y, 18, '#e8e2c8', 'left');
    text(ctx, value, VIEW_WIDTH / 2 + 150, y, 18, '#ffd94d', 'right', '800');
    y += 36;
  }
  const btn = centreButtonRect(500);
  ctx.fillStyle = '#4a9e4d';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  text(ctx, 'Garden Again', btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, 20, '#ffffff', 'center', '800');
  text(ctx, 'Click or press Space to start a new year', VIEW_WIDTH / 2, 580, 13, '#e8e2c8', 'center');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, best, mouse, time) {
      ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      const season = seasonOf(state);
      // Sky wash behind everything.
      ctx.fillStyle = season.sky;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      if (screen === SCREEN_TITLE) {
        drawTitle(ctx, state, best, time);
      } else if (screen === SCREEN_OVER) {
        drawTopBar(ctx, state);
        drawLeftPanel(ctx, state);
        drawGarden(ctx, state, mouse, time);
        drawRightPanel(ctx, state);
        drawBottomStrip(ctx, state);
        drawOver(ctx, state, best);
      } else {
        drawTopBar(ctx, state);
        drawLeftPanel(ctx, state);
        drawGarden(ctx, state, mouse, time);
        drawRightPanel(ctx, state);
        drawBottomStrip(ctx, state);
        drawParticles(ctx, season.id, time);
        if (screen === SCREEN_PAUSED) drawPaused(ctx);
        // The watering can in hand: held above the bed, spout tipped at it.
        if (state.tool.kind === TOOL_WATER && mouse.hoverPlot) {
          drawWateringCan(ctx, mouse.mouseX - 2, mouse.mouseY - 34, 1.05);
          ctx.fillStyle = 'rgba(140, 200, 255, 0.85)';
          for (let i = 0; i < 4; i += 1) {
            ctx.beginPath();
            ctx.arc(mouse.mouseX - 34 + i * 5, mouse.mouseY - 16 + ((time * 40 + i * 13) % 30), 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (state.tool.kind === TOOL_WATER) {
          drawWateringCan(ctx, mouse.mouseX - 2, mouse.mouseY - 34, 1.05);
        }
      }
    },
  };
}
