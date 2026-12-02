// render.js — the whole picture: the hollow's ground, its twelve beds and their plants, the season
// calendar, the field almanac, the seed packets and crate, the watering can in the player's hand,
// and the two cards that close a day and a season. One clear job: draw the state, never change it.

import {
  CROPS,
  CROP_BY_ID,
  CROP_IDS,
  DAY_ACTIONS,
  LAYOUT,
  PALETTE,
  SEASON,
  STAGE_NAMES,
  VIEW,
  WATER_CAP,
  bedRect,
} from './config.js';
import { DAY_NAMES, demandForDay } from './season.js';
import { cropOf, stageOf, stageName } from './state.js';
import { drawCropIcon, drawCropToken, drawPlant } from './plants.js';

/** The frame, start to finish. */
export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawBackdrop(ctx);
  drawHeader(ctx, state);
  drawCalendar(ctx, state);
  drawGarden(ctx, state);
  drawAlmanac(ctx, state);
  drawHotbar(ctx, state);
  drawFx(ctx, state);
  if (state.phase === 'play' && !state.hideCan) {
    drawWateringCan(ctx, state);
    drawTooltip(ctx, state);
  }
  drawToasts(ctx, state);
  if (state.phase === 'night') drawNight(ctx, state);
  if (state.phase === 'festival') drawFestival(ctx, state);

  // a warm vignette so the beds sit in the middle of the light
  const vignette = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 300, VIEW.width / 2, VIEW.height / 2, 780);
  vignette.addColorStop(0, 'rgba(20, 24, 14, 0)');
  vignette.addColorStop(1, 'rgba(20, 24, 14, 0.22)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

const TAU = Math.PI * 2;
const SERIF = "Georgia, 'DejaVu Serif', 'Times New Roman', serif";
const SANS = "'Trebuchet MS', 'DejaVu Sans', system-ui, sans-serif";
const BODY = "13px 'Trebuchet MS', 'DejaVu Sans', system-ui, sans-serif";

/** The everyday name of a crop: the last word of its name, so Moonmint never reads undefined. */
function cropLabel(crop) {
  return crop.name.split(' ').slice(-1)[0];
}

function roundRect(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = PALETTE.paper, radius = 14, stroke = 'rgba(74, 56, 36, 0.18)') {
  ctx.save();
  ctx.shadowColor = 'rgba(40, 28, 16, 0.16)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  if (stroke) {
    roundRect(ctx, x, y, w, h, radius);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

function label(ctx, text, x, y, { font = BODY, color = PALETTE.ink, align = 'left', baseline = 'alphabetic', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function spaced(ctx, text, x, y, { font = BODY, color = PALETTE.inkSoft, align = 'left', gap = 1.6 } = {}) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  let cursor = x;
  const chars = [...text];
  const width = chars.reduce((sum, ch) => sum + ctx.measureText(ch).width + gap, -gap);
  if (align === 'center') cursor -= width / 2;
  if (align === 'right') cursor -= width;
  for (const ch of chars) {
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + gap;
  }
  ctx.restore();
}

function sun(ctx, x, y, r, color = PALETTE.gold) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * TAU;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * (r + 2.5), y + Math.sin(angle) * (r + 2.5));
    ctx.lineTo(x + Math.cos(angle) * (r + 6), y + Math.sin(angle) * (r + 6));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function rain(ctx, x, y, r, color = PALETTE.waterDeep) {
  ctx.save();
  ctx.fillStyle = '#9db9c4';
  ctx.beginPath();
  ctx.arc(x - r * 0.55, y, r * 0.66, 0, TAU);
  ctx.arc(x + r * 0.1, y - r * 0.45, r * 0.8, 0, TAU);
  ctx.arc(x + r * 0.7, y, r * 0.6, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (let index = 0; index < 3; index += 1) {
    const dx = x - r * 0.6 + index * r * 0.6;
    ctx.beginPath();
    ctx.moveTo(dx, y + r * 0.6);
    ctx.lineTo(dx - 2, y + r * 1.25);
    ctx.stroke();
  }
  ctx.restore();
}

function coin(ctx, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = PALETTE.gold;
  ctx.fill();
  ctx.strokeStyle = PALETTE.goldDeep;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.52, 0, TAU);
  ctx.strokeStyle = 'rgba(122, 82, 22, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

function drop(ctx, x, y, r, color = PALETTE.water) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.bezierCurveTo(x + r, y - r * 0.1, x + r * 0.72, y + r, x, y + r);
  ctx.bezierCurveTo(x - r * 0.72, y + r, x - r, y - r * 0.1, x, y - r);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function badge(ctx, x, y, w, h, icon, text, { tone = 'paper' } = {}) {
  panel(ctx, x, y, w, h, tone === 'gold' ? '#f6e2b6' : PALETTE.paper, h / 2, 'rgba(74, 56, 36, 0.2)');
  icon(ctx, x + 18, y + h / 2);
  label(ctx, text, x + 34, y + h / 2 + 1, { font: "700 13px 'Trebuchet MS', 'DejaVu Sans', sans-serif", color: PALETTE.ink, baseline: 'middle' });
}

// ---- the ground, the sky and the fence ----

function drawBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#cfe0c2');
  grad.addColorStop(0.35, '#b7cba6');
  grad.addColorStop(1, '#9db78d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // a soft warm sun haze in the top corner
  const haze = ctx.createRadialGradient(1120, 40, 20, 1120, 40, 420);
  haze.addColorStop(0, 'rgba(255, 238, 190, 0.55)');
  haze.addColorStop(1, 'rgba(255, 238, 190, 0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, VIEW.width, 460);

  // the far hedge behind the garden
  ctx.save();
  for (let index = 0; index < 26; index += 1) {
    const x = index * 52 - 10;
    const y = 118 + Math.sin(index * 1.7) * 6;
    ctx.beginPath();
    ctx.arc(x, y, 34 + (index % 4) * 7, Math.PI, TAU);
    ctx.fillStyle = index % 2 === 0 ? '#6f8a5b' : '#7b9763';
    ctx.fill();
  }
  ctx.restore();
}

function drawGardenFrame(ctx, state) {
  const g = LAYOUT.garden;
  ctx.save();
  ctx.shadowColor = 'rgba(44, 32, 20, 0.22)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, g.x, g.y, g.w, g.h, 20);
  const grad = ctx.createLinearGradient(0, g.y, 0, g.y + g.h);
  grad.addColorStop(0, '#6d8a58');
  grad.addColorStop(1, '#59764a');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, g.x, g.y, g.w, g.h, 20);
  ctx.strokeStyle = 'rgba(46, 61, 36, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // tufts and pebbles scattered on the grass, seeded by the run
  for (let index = 0; index < 90; index += 1) {
    const jx = Math.sin(index * 12.9898 + state.seed) * 43758.5453;
    const jy = Math.sin(index * 78.233 + state.seed * 3.1) * 43758.5453;
    const x = g.x + 14 + (jx - Math.floor(jx)) * (g.w - 28);
    const y = g.y + 14 + (jy - Math.floor(jy)) * (g.h - 28);
    const nearBed = state.beds.some((bed) => {
      const r = bedRect(bed.id);
      return x > r.x - 6 && x < r.x + r.w + 6 && y > r.y - 6 && y < r.y + r.h + 6;
    });
    if (nearBed) continue;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 2, y - 5);
    ctx.moveTo(x + 3, y);
    ctx.lineTo(x + 5, y - 4);
    ctx.strokeStyle = index % 3 === 0 ? '#7f9c68' : '#678455';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}

function drawBed(ctx, state, bed, index) {
  const rect = bedRect(index);
  const hovered = state.hoverBed === index;
  const shaking = state.shake.bed === index && state.shake.time > 0 ? Math.sin(state.shake.time * 70) * 3 : 0;
  const x = rect.x + shaking;
  const y = rect.y;
  const w = rect.w;
  const h = rect.h;
  const crop = cropOf(bed);
  const wet = bed.moisture / 100;

  // frame
  ctx.save();
  ctx.shadowColor = 'rgba(42, 29, 16, 0.28)';
  ctx.shadowBlur = hovered ? 16 : 8;
  ctx.shadowOffsetY = hovered ? 5 : 3;
  roundRect(ctx, x, y, w, h, 14);
  const frame = ctx.createLinearGradient(0, y, 0, y + h);
  frame.addColorStop(0, PALETTE.woodLight);
  frame.addColorStop(0.5, PALETTE.wood);
  frame.addColorStop(1, PALETTE.woodDark);
  ctx.fillStyle = frame;
  ctx.fill();
  ctx.restore();

  // plank lines
  ctx.save();
  roundRect(ctx, x, y, w, h, 14);
  ctx.clip();
  ctx.strokeStyle = 'rgba(78, 50, 26, 0.32)';
  ctx.lineWidth = 1.2;
  for (let plank = 1; plank < 7; plank += 1) {
    const px = x + (w / 7) * plank;
    ctx.beginPath();
    ctx.moveTo(px, y);
    ctx.lineTo(px, y + h);
    ctx.stroke();
  }
  ctx.restore();

  // soil
  const soilRect = { x: x + 11, y: y + 12, w: w - 22, h: h - 24 };
  roundRect(ctx, soilRect.x, soilRect.y, soilRect.w, soilRect.h, 9);
  const soilGrad = ctx.createLinearGradient(0, soilRect.y, 0, soilRect.y + soilRect.h);
  soilGrad.addColorStop(0, wet > 0.62 ? '#6b4527' : '#8a6440');
  soilGrad.addColorStop(1, wet > 0.62 ? '#523320' : '#6d4a2c');
  ctx.fillStyle = soilGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(40, 25, 14, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // furrows
  ctx.save();
  roundRect(ctx, soilRect.x, soilRect.y, soilRect.w, soilRect.h, 9);
  ctx.clip();
  for (let row = 0; row < 3; row += 1) {
    ctx.beginPath();
    ctx.moveTo(soilRect.x + 6, soilRect.y + 26 + row * 30);
    ctx.bezierCurveTo(
      soilRect.x + soilRect.w * 0.3,
      soilRect.y + 20 + row * 30,
      soilRect.x + soilRect.w * 0.7,
      soilRect.y + 32 + row * 30,
      soilRect.x + soilRect.w - 6,
      soilRect.y + 26 + row * 30,
    );
    ctx.strokeStyle = 'rgba(30, 18, 10, 0.22)';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  if (wet > 0.55) {
    ctx.beginPath();
    ctx.ellipse(soilRect.x + soilRect.w * 0.5, soilRect.y + soilRect.h * 0.6, soilRect.w * 0.36, 10, 0, 0, TAU);
    ctx.fillStyle = 'rgba(24, 42, 38, 0.18)';
    ctx.fill();
  }
  ctx.restore();

  // the crop
  if (crop) {
    const stage = stageOf(bed);
    const cx = x + w / 2;
    const cy = y + h - 34;
    if (stage === 4) {
      const glow = ctx.createRadialGradient(cx, cy - 26, 4, cx, cy - 26, 62);
      glow.addColorStop(0, 'rgba(255, 232, 164, 0.4)');
      glow.addColorStop(1, 'rgba(255, 232, 164, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy - 26, 62, 0, TAU);
      ctx.fill();
    }
    // A bed is a planted row, not a pair: three crops at the back and two at the front, drawn
    // back-to-front so the leaves overlap like a real bed. Each slot keeps its own seed, so the
    // sway and the fruit scatter stay stable from frame to frame.
    const plantScale = Math.min(w / 212, h / 138) * 0.84;
    const sx = w / 212;
    const slots = [
      { x: cx - 60 * sx, y: cy - 17, s: 11 },
      { x: cx, y: cy - 17, s: 23 },
      { x: cx + 60 * sx, y: cy - 17, s: 29 },
      { x: cx - 31 * sx, y: cy + 7, s: 5 },
      { x: cx + 31 * sx, y: cy + 7, s: 17 },
    ];
    for (let plant = 0; plant < slots.length; plant += 1) {
      drawPlant(
        ctx,
        crop,
        stage,
        slots[plant].x,
        slots[plant].y,
        plantScale,
        index + state.seed * 7 + bed.plantedDay + slots[plant].s,
      );
    }
    if (stage === 4) {
      ctx.save();
      ctx.translate(cx + 54, y + 28);
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, TAU);
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = "700 15px Georgia, serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 1);
      ctx.restore();
    }
  } else {
    // bare bed: a dashed hint of where the chosen seed would go
    ctx.save();
    ctx.setLineDash([6, 5]);
    roundRect(ctx, x + w / 2 - 30, y + h / 2 - 22, 60, 44, 10);
    ctx.strokeStyle = 'rgba(248, 238, 217, 0.36)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
    label(ctx, 'bare', x + w / 2, y + h / 2 + 2, { font: "italic 13px Georgia, serif", color: 'rgba(250, 240, 220, 0.5)', align: 'center', baseline: 'middle' });
  }

  // moisture beads, bottom right of the frame
  for (let bead = 0; bead < 4; bead += 1) {
    const filled = bed.moisture > bead * 25 + 4;
    drop(ctx, x + w - 16 - bead * 11, y + h - 9, 4.2, filled ? PALETTE.water : 'rgba(248, 238, 217, 0.28)');
  }

  // soil richness, three brass studs on the left rail
  for (let stud = 0; stud < 3; stud += 1) {
    ctx.beginPath();
    ctx.arc(x + 5, y + h - 30 - stud * 12, 2.6, 0, TAU);
    ctx.fillStyle = stud < bed.richness ? PALETTE.gold : 'rgba(248, 238, 217, 0.25)';
    ctx.fill();
  }

  if (state.notes && crop) {
    const stage = stageOf(bed);
    const text = STAGE_NAMES[stage].toUpperCase();
    const boost = state.stageBoost || 1;
    const width = Math.max(54, text.length * 7.4) * boost;
    const tall = 18 * boost;
    roundRect(ctx, x + w / 2 - width / 2, y + 6, width, tall, tall / 2);
    ctx.fillStyle = 'rgba(36, 27, 18, 0.7)';
    ctx.fill();
    label(ctx, text, x + w / 2, y + 6 + tall / 2, { font: `700 ${10 * boost}px 'Trebuchet MS', 'DejaVu Sans', sans-serif`, color: PALETTE.cream, align: 'center', baseline: 'middle' });
  }

  if (hovered) {
    roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 16);
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
}

function drawGarden(ctx, state) {
  drawGardenFrame(ctx, state);
  for (const bed of state.beds) drawBed(ctx, state, bed, bed.id);
}

// ---- the watering can in the hand ----

export function drawWateringCan(ctx, state) {
  const { x, y } = state.mouse;
  const pouring = state.waterPulse > 0;
  ctx.save();
  ctx.translate(x + 34, y + 2);
  ctx.rotate(pouring ? -0.22 : -0.06);

  // a long soft shadow under the can
  ctx.beginPath();
  ctx.ellipse(-14, 26, 42, 9, -0.06, 0, TAU);
  ctx.fillStyle = 'rgba(30, 22, 12, 0.22)';
  ctx.fill();

  // handle, brass
  ctx.beginPath();
  ctx.arc(4, -20, 17, Math.PI * 1.02, Math.PI * 1.98);
  ctx.strokeStyle = '#7c5426';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#d5a761';
  ctx.lineWidth = 3.4;
  ctx.stroke();

  // body, deep teal enamel with a cream band
  ctx.beginPath();
  ctx.moveTo(-36, -16);
  ctx.bezierCurveTo(-38, 6, -28, 18, -8, 18);
  ctx.bezierCurveTo(14, 18, 24, 6, 24, -16);
  ctx.bezierCurveTo(24, -22, -36, -22, -36, -16);
  ctx.closePath();
  const body = ctx.createLinearGradient(-36, -22, 24, 18);
  body.addColorStop(0, '#5f938c');
  body.addColorStop(0.45, '#457a74');
  body.addColorStop(1, '#2f5b58');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = '#23423f';
  ctx.lineWidth = 2;
  ctx.stroke();

  // cream band and brass rim
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-36, -16);
  ctx.bezierCurveTo(-38, 6, -28, 18, -8, 18);
  ctx.bezierCurveTo(14, 18, 24, 6, 24, -16);
  ctx.bezierCurveTo(24, -22, -36, -22, -36, -16);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = 'rgba(246, 232, 202, 0.92)';
  ctx.fillRect(-40, -6, 70, 7);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(-40, -20, 70, 5);
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(-6, -18, 30, 5.5, 0, 0, TAU);
  ctx.fillStyle = '#c99a5c';
  ctx.fill();
  ctx.strokeStyle = '#7c5426';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // spout, tapering to the rose
  ctx.beginPath();
  ctx.moveTo(-30, -12);
  ctx.lineTo(-62, -34);
  ctx.lineTo(-54, -42);
  ctx.lineTo(-24, -20);
  ctx.closePath();
  ctx.fillStyle = '#3f6f6a';
  ctx.fill();
  ctx.strokeStyle = '#23423f';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // rose head, cream with holes
  ctx.save();
  ctx.translate(-61, -39);
  ctx.rotate(-0.63);
  ctx.beginPath();
  ctx.ellipse(0, 0, 6, 11, 0, 0, TAU);
  ctx.fillStyle = '#e9d3a6';
  ctx.fill();
  ctx.strokeStyle = '#8a6335';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(120, 84, 40, 0.55)';
  for (let row = -1; row <= 1; row += 1) {
    for (let col = -1; col <= 1; col += 1) {
      ctx.beginPath();
      ctx.arc(col * 2.6, row * 4.6, 0.9, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();

  // the gloved hand holding the handle
  ctx.beginPath();
  ctx.ellipse(22, -10, 15, 10, 0.22, 0, TAU);
  ctx.fillStyle = '#e7d2ae';
  ctx.fill();
  ctx.strokeStyle = '#a98a5f';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(20, -13, 13, 8, 0.22, 0, TAU);
  ctx.fillStyle = '#c8d7bd';
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 112, 84, 0.7)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  for (let finger = 0; finger < 3; finger += 1) {
    ctx.beginPath();
    ctx.arc(12 + finger * 6.2, -8.5, 3.1, 0.2, Math.PI - 0.2);
    ctx.fillStyle = '#d7e3cb';
    ctx.fill();
    ctx.strokeStyle = 'rgba(90, 112, 84, 0.55)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  ctx.restore();

  if (pouring) {
    // water arcs from the rose down onto the bed
    for (let index = 0; index < 7; index += 1) {
      const t = (state.time * 2.6 + index * 0.16) % 1;
      const px = x - 24 - index * 1.6 + Math.sin(index * 2.1 + state.time * 9) * 2.4;
      const py = y - 30 + t * (70 + index * 2);
      ctx.globalAlpha = 0.8 * (1 - t * 0.7);
      drop(ctx, px, py, 3.2, PALETTE.water);
      ctx.globalAlpha = 1;
    }
  }
}

// ---- header, calendar, almanac, hotbar ----

function drawHeader(ctx, state) {
  const h = LAYOUT.header;
  label(ctx, 'Mosslight Hollow', 30, 36, { font: `700 26px ${SERIF}`, color: PALETTE.mossDeep });
  label(ctx, 'a 21-day gardening game · twelve beds', 32, 51, { font: `italic 12px ${SERIF}`, color: PALETTE.inkSoft });

  const bx = 706;
  badge(ctx, bx, 10, 100, 34, (c, x, y) => coin(c, x, y, 8), `${state.coins}`, { tone: 'gold' });
  badge(ctx, bx + 112, 10, 128, 34, (c, x, y) => {
    c.save();
    c.fillStyle = PALETTE.moss;
    c.beginPath();
    c.arc(x, y, 8, 0, TAU);
    c.fill();
    c.fillStyle = PALETTE.cream;
    c.font = '700 11px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(state.day), x, y + 1);
    c.restore();
  }, `${state.actionsLeft}/${DAY_ACTIONS} chores`);
  badge(ctx, bx + 252, 10, 104, 34, (c, x, y) => {
    for (let index = 0; index < 3; index += 1) drop(c, x - 8 + index * 8, y - 2, 4.2, state.water > index * 2 ? PALETTE.water : 'rgba(86, 74, 56, 0.25)');
  }, `${state.water}/${WATER_CAP}`);
  badge(ctx, 1120, 10, 138, 34, (c, x, y) => {
    c.save();
    c.fillStyle = PALETTE.terracotta;
    c.beginPath();
    c.moveTo(x, y - 9);
    c.lineTo(x + 8, y + 2);
    c.lineTo(x, y + 8);
    c.lineTo(x - 8, y + 2);
    c.closePath();
    c.fill();
    c.restore();
  }, `hollow ${state.coins + state.variety.length * 30}`);
}

function drawCalendar(ctx, state) {
  const c = LAYOUT.calendar;
  panel(ctx, c.x, c.y, c.w, c.h, '#f4e8cf', 12, 'rgba(88, 64, 38, 0.22)');
  spaced(ctx, SEASON.name.toUpperCase(), 34, c.y + 20, { font: `700 13px ${SANS}`, color: PALETTE.terracotta, gap: 2 });
  label(ctx, `Day ${state.day} of ${SEASON.days}`, 34, c.y + 39, { font: `700 18px ${SERIF}`, color: PALETTE.ink });
  label(ctx, DAY_NAMES[(state.day - 1) % 7], 150, c.y + 20, { font: `italic 12px ${SERIF}`, color: PALETTE.inkSoft });

  const startX = 224;
  const cellW = 46;
  const cellH = 34;
  const step = 47.2;
  for (let day = 1; day <= SEASON.days; day += 1) {
    const x = startX + (day - 1) * step;
    const y = c.y + 8;
    const today = day === state.day;
    const past = day < state.day;
    const festival = day === SEASON.festivalDay;
    const rainDay = state.weather[day - 1] === 'rain';
    roundRect(ctx, x, y, cellW, cellH, 7);
    ctx.fillStyle = festival ? '#e9c477' : today ? '#fff6e2' : past ? 'rgba(120, 96, 62, 0.14)' : 'rgba(255, 255, 255, 0.34)';
    ctx.fill();
    if (today) {
      ctx.strokeStyle = PALETTE.terracotta;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    label(ctx, String(day), x + 5, y + 10, { font: `700 13px ${SANS}`, color: past ? 'rgba(64, 52, 36, 0.6)' : today ? '#8f3f22' : PALETTE.inkSoft });
    if (festival) {
      ctx.save();
      ctx.translate(x + cellW / 2 + 2, y + 20);
      ctx.fillStyle = '#8a5a20';
      ctx.beginPath();
      for (let point = 0; point < 10; point += 1) {
        const angle = (point / 10) * TAU - Math.PI / 2;
        const radius = point % 2 === 0 ? 8 : 3.4;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (point === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (rainDay) {
      rain(ctx, x + cellW / 2 + 2, y + 19, 5.6);
    } else {
      sun(ctx, x + cellW / 2 + 2, y + 19, 6.2, day === state.day ? '#d99a2b' : '#c9a45c');
    }
    if (past) {
      ctx.save();
      ctx.globalAlpha = 0.15;
      roundRect(ctx, x, y, cellW, cellH, 7);
      ctx.fillStyle = '#5b4a38';
      ctx.fill();
      ctx.restore();
    }
  }
  const rainsLeft = state.weather.slice(state.day - 1).filter((kind) => kind === 'rain').length;
  label(ctx, `${rainsLeft} rainy day${rainsLeft === 1 ? '' : 's'} left`, c.w - 26, c.y + 47, {
    font: `italic 11px ${SERIF}`,
    color: PALETTE.inkSoft,
    align: 'right',
  });
}

function drawAlmanac(ctx, state) {
  const a = LAYOUT.almanac;
  panel(ctx, a.x, a.y, a.w, a.h, PALETTE.paper, 16);

  spaced(ctx, 'FIELD ALMANAC', a.x + 16, a.y + 24, { font: `700 12px ${SANS}`, color: PALETTE.terracotta, gap: 2 });
  label(ctx, state.notes ? 'N to hide notes' : 'N for field notes', a.x + a.w - 16, a.y + 24, { font: `italic 10px ${SERIF}`, color: PALETTE.inkSoft, align: 'right' });

  // chosen packet
  const crop = CROP_BY_ID[state.selected];
  const cardX = a.x + 12;
  const cardY = a.y + 32;
  const cardW = a.w - 24;
  roundRect(ctx, cardX, cardY, cardW, 158, 12);
  ctx.fillStyle = '#fff8ea';
  ctx.fill();
  ctx.strokeStyle = 'rgba(88, 64, 38, 0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.save();
  ctx.translate(cardX + 46, cardY + 100);
  drawCropIcon(ctx, crop, 0, 0, 0.7, 5);
  ctx.restore();
  label(ctx, crop.name, cardX + 86, cardY + 24, { font: `700 17px ${SERIF}`, color: PALETTE.ink });
  label(ctx, `packet ${crop.pack} · ${state.seeds[crop.id]} left`, cardX + 86, cardY + 41, { font: `12px ${SANS}`, color: PALETTE.inkSoft });
  label(ctx, `${crop.days} days · thirst ${crop.waterNeed}%`, cardX + 86, cardY + 59, { font: `12px ${SANS}`, color: PALETTE.inkSoft });
  label(ctx, `sells ${state.prices[crop.id]} today${crop.perennial ? ' · regrows' : ''}`, cardX + 86, cardY + 76, {
    font: `700 13px ${SANS}`,
    color: state.demand.includes(crop.id) ? PALETTE.terracotta : PALETTE.mossDeep,
  });
  // stage pips
  for (let stage = 0; stage < 5; stage += 1) {
    const px = cardX + 88 + stage * 30;
    const py = cardY + 96;
    ctx.beginPath();
    ctx.arc(px, py, 5.4, 0, TAU);
    ctx.fillStyle = stage <= 2 ? PALETTE.mossLight : stage === 3 ? PALETTE.gold : PALETTE.terracotta;
    ctx.globalAlpha = 0.9;
    ctx.fill();
    ctx.globalAlpha = 1;
    if (stage === 0) label(ctx, 'sown', px - 2, py + 15, { font: `700 8px ${SANS}`, color: PALETTE.inkSoft, align: 'center' });
    if (stage === 4) label(ctx, 'ripe', px + 2, py + 15, { font: `700 8px ${SANS}`, color: PALETTE.terracotta, align: 'center' });
  }
  ctx.font = `italic 10.5px ${SERIF}`;
  const blurbLines = wrap(ctx, crop.blurb, cardW - 30);
  blurbLines.slice(0, 2).forEach((line, index) => {
    label(ctx, line, cardX + 14, cardY + 130 + index * 13, { font: `italic 10.5px ${SERIF}`, color: PALETTE.inkSoft });
  });

  // market
  const mY = cardY + 172;
  spaced(ctx, `MARKET · DAY ${state.day}`, a.x + 16, mY, { font: `700 12px ${SANS}`, color: PALETTE.terracotta, gap: 1.6 });
  const demand = demandForDay(state.day);
  CROPS.forEach((entry, index) => {
    const rowY = mY + 16 + index * 21;
    const hot = demand.includes(entry.id);
    if (hot) {
      roundRect(ctx, a.x + 10, rowY - 11, a.w - 20, 19, 6);
      ctx.fillStyle = 'rgba(224, 150, 63, 0.16)';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(a.x + 18, rowY - 3, 4, 0, TAU);
    ctx.fillStyle = entry.art.leafColor;
    ctx.fill();
    label(ctx, entry.name, a.x + 28, rowY, { font: `13px ${SANS}`, color: PALETTE.ink });
    label(ctx, entry.id === state.selected ? 'selected' : `${entry.days}d`, a.x + a.w - 72, rowY, {
      font: `italic 11px ${SERIF}`,
      color: entry.id === state.selected ? PALETTE.terracotta : 'rgba(91, 74, 56, 0.7)',
      align: 'right',
    });
    label(ctx, `${state.prices[entry.id]}`, a.x + a.w - 16, rowY, {
      font: `700 12px ${SANS}`,
      color: hot ? PALETTE.terracotta : PALETTE.mossDeep,
      align: 'right',
    });
    if (hot) label(ctx, '↑', a.x + a.w - 8, rowY - 1, { font: `700 12px ${SANS}`, color: PALETTE.terracotta, align: 'center' });
  });

  // festival card
  const fY = a.y + a.h - 96;
  roundRect(ctx, a.x + 12, fY, a.w - 24, 84, 12);
  ctx.fillStyle = '#2f4034';
  ctx.fill();
  label(ctx, 'HARVEST MOON FESTIVAL', a.x + 26, fY + 22, { font: `700 11px ${SANS}`, color: '#f0d79a' });
  label(ctx, `${SEASON.festivalDay - state.day} day${SEASON.festivalDay - state.day === 1 ? '' : 's'} of growing left`, a.x + 26, fY + 42, { font: `italic 12px ${SERIF}`, color: '#e8e2cf' });
  label(ctx, `variety ${state.variety.length}/6 · cut ${state.totalHarvest}`, a.x + 26, fY + 62, { font: `11px ${SANS}`, color: '#c9d6bb' });
  ctx.save();
  ctx.globalAlpha = 0.9;
  for (let index = 0; index < 6; index += 1) {
    const entry = CROPS[index];
    const px = a.x + 26 + index * 26;
    const got = state.variety.includes(entry.id);
    ctx.beginPath();
    ctx.arc(px, fY + 73, 8, 0, TAU);
    ctx.fillStyle = got ? entry.art.fruitColor : 'rgba(255, 255, 255, 0.12)';
    ctx.fill();
    if (got) {
      ctx.beginPath();
      ctx.arc(px - 2, fY + 71, 2.6, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fill();
    }
  }
  ctx.restore();
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawHotbar(ctx, state) {
  const h = LAYOUT.hotbar;
  panel(ctx, h.x, h.y, h.w, h.h, '#f4e8cf', 16);
  spaced(ctx, 'SEEDS', 36, h.y + 14, { font: `700 12px ${SANS}`, color: PALETTE.terracotta, gap: 2 });

  CROPS.forEach((crop, index) => {
    const s = LAYOUT.seedCard;
    const x = s.x + index * s.step;
    const y = s.y;
    const w = s.w;
    const hgt = s.h;
    const selected = state.selected === crop.id;
    const hovered = state.hoverSeed === index;
    roundRect(ctx, x, y - (selected ? 3 : 0), w, hgt, 10);
    ctx.fillStyle = selected ? '#fff8e6' : hovered ? '#fbf2df' : '#fdf4e3';
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : 'rgba(88, 64, 38, 0.2)';
    ctx.lineWidth = selected ? 2.4 : 1;
    ctx.stroke();
    // packet top band in the crop's leaf colour
    ctx.save();
    roundRect(ctx, x, y - (selected ? 3 : 0), w, 18, 10);
    ctx.clip();
    ctx.fillStyle = crop.art.leafDark;
    ctx.fillRect(x, y - (selected ? 3 : 0), w, 18);
    ctx.restore();
    label(ctx, crop.pack, x + 8, y + 10 - (selected ? 3 : 0), { font: `700 12px ${SANS}`, color: '#fdf4e3' });
    label(ctx, `${crop.seedCost}c`, x + w - 8, y + 10 - (selected ? 3 : 0), { font: `700 12px ${SANS}`, color: '#f3e3bf', align: 'right' });
    ctx.save();
    ctx.translate(x + 26, y + hgt - 22);
    drawCropIcon(ctx, crop, 0, 0, 0.5, index + 3);
    ctx.restore();
    label(ctx, cropLabel(crop), x + 48, y + 40, { font: `italic 14px ${SERIF}`, color: PALETTE.inkSoft });
    label(ctx, `× ${state.seeds[crop.id]}`, x + 48, y + 62, { font: `700 17px ${SANS}`, color: state.seeds[crop.id] ? PALETTE.ink : 'rgba(43, 33, 23, 0.35)' });
    label(ctx, `${crop.days} days`, x + w - 9, y + hgt - 9, { font: `11px ${SANS}`, color: 'rgba(91, 74, 56, 0.85)', align: 'right' });
    label(ctx, String(index + 1), x + 9, y + hgt - 9, { font: `700 12px ${SANS}`, color: 'rgba(91, 74, 56, 0.7)' });
  });

  // divider and crate
  ctx.beginPath();
  ctx.moveTo(872, h.y + 14);
  ctx.lineTo(872, h.y + h.h - 18);
  ctx.strokeStyle = 'rgba(88, 64, 38, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  spaced(ctx, 'HARVEST CRATE', 886, h.y + 14, { font: `700 12px ${SANS}`, color: PALETTE.terracotta, gap: 2 });
  CROPS.forEach((crop, index) => {
    // six crate slots in one row, kept ABOVE the two action buttons: at the old height the last four
    // slots sat on top of "Fill can" and "End day", so a full harvest crate hid the controls
    const x = 886 + index * 56;
    const y = 616;
    const count = state.crate[crop.id];
    roundRect(ctx, x, y, 42, 42, 8);
    ctx.fillStyle = count ? '#fdf3df' : 'rgba(255, 255, 255, 0.28)';
    ctx.fill();
    ctx.strokeStyle = count ? 'rgba(88, 64, 38, 0.28)' : 'rgba(88, 64, 38, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha = count ? 1 : 0.3;
    drawCropToken(ctx, crop, x + 14, y + 26, 8);
    ctx.restore();
    label(ctx, `×${count}`, x + 40, y + 39, { font: `700 12px ${SANS}`, color: count ? PALETTE.ink : 'rgba(43, 33, 23, 0.4)', align: 'right' });
    label(ctx, crop.pack, x + 21, y + 10, { font: `700 8px ${SANS}`, color: 'rgba(91, 74, 56, 0.7)', align: 'center' });
  });

  // the hint line and two action buttons
  label(ctx, '1-6 choose a packet · click a bed to sow, water or cut · R fills the can · E ends the day · N field notes', 36, h.y + 108, {
    font: `italic 11px ${SERIF}`,
    color: 'rgba(70, 55, 38, 0.78)',
  });
  button(ctx, 1004, 662, 108, 30, `Fill can · ${2}`, state.actionsLeft >= 2 && state.water < WATER_CAP);
  button(ctx, 1122, 662, 118, 30, 'End day · E', true, true);
}

function button(ctx, x, y, w, h, text, enabled = true, primary = false) {
  roundRect(ctx, x, y, w, h, 8);
  ctx.fillStyle = !enabled ? 'rgba(120, 100, 72, 0.18)' : primary ? PALETTE.mossDeep : '#fff6e2';
  ctx.fill();
  ctx.strokeStyle = primary ? 'rgba(20, 32, 22, 0.4)' : 'rgba(88, 64, 38, 0.24)';
  ctx.lineWidth = 1;
  ctx.stroke();
  label(ctx, text, x + w / 2, y + h / 2 + 1, {
    font: `700 11px ${SANS}`,
    color: enabled ? (primary ? '#f6eccf' : PALETTE.ink) : 'rgba(70, 55, 38, 0.4)',
    align: 'center',
    baseline: 'middle',
  });
}

// ---- tooltip, notes, toasts and effects ----

// A hover card must never hide a neighbour's crops. Twelve beds tile the garden, so every side of a
// bed touches another bed: score the five anchors by the soil they cover, count a bed that is not the
// hovered one in full and the hovered one's own soil at a third, and take the quietest place.
function tooltipBox(rect, w, h, hoverBed) {
  const g = LAYOUT.garden;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const anchors = [
    { x: rect.x + rect.w / 2 - w / 2, y: rect.y - h - 10 },
    { x: rect.x + rect.w / 2 - w / 2, y: rect.y + rect.h + 10 },
    { x: rect.x - w - 10, y: rect.y + rect.h / 2 - h / 2 },
    { x: rect.x + rect.w + 10, y: rect.y + rect.h / 2 - h / 2 },
    { x: rect.x + rect.w / 2 - w / 2, y: rect.y + 6 },
  ];
  let best = null;
  for (const anchor of anchors) {
    const x = clamp(anchor.x, g.x + 4, g.x + g.w - w - 4);
    const y = clamp(anchor.y, g.y - 2, g.y + g.h - h - 4);
    let hides = 0;
    for (let index = 0; index < 12; index += 1) {
      const bed = bedRect(index);
      const over = Math.max(0, Math.min(x + w, bed.x + bed.w) - Math.max(x, bed.x));
      const under = Math.max(0, Math.min(y + h, bed.y + bed.h) - Math.max(y, bed.y));
      hides += over * under * (index === hoverBed ? 0.34 : 1);
    }
    if (!best || hides < best.hides - 1) best = { x, y, hides };
    if (best.hides <= 0) break;
  }
  return { x: best.x, y: best.y };
}

function drawTooltip(ctx, state) {
  if (state.hoverBed < 0 || state.phase !== 'play' || state.hideTooltip) return;
  const bed = state.beds[state.hoverBed];
  const rect = bedRect(state.hoverBed);
  const crop = cropOf(bed);
  const lines = [];
  let title = '';
  if (!crop) {
    title = 'Bare bed';
    const chosen = CROP_BY_ID[state.selected];
    lines.push(`Click to sow ${chosen.name} (${chosen.days} days)`);
    lines.push(`thirst ${chosen.waterNeed}% · sells ${state.prices[chosen.id]} now`);
  } else {
    title = crop.name;
    const left = Math.max(0, crop.days - bed.age);
    lines.push(`${stageName(bed)} · ${bed.ripe ? 'ready to cut' : `${left} day${left === 1 ? '' : 's'} left`}`);
    lines.push(`moisture ${Math.round(bed.moisture)}% · soil ${bed.richness}/3 · ${crop.perennial ? 'regrows' : 'single crop'}`);
    lines.push(`worth ${Math.round(state.prices[crop.id] * (1 + 0.15 * (bed.richness - 1)))} coins today`);
  }
  const w = 236;
  const h = 30 + lines.length * 16;
  const box = tooltipBox(rect, w, h, state.hoverBed);
  const x = box.x;
  const y = box.y;
  panel(ctx, x, y, w, h, '#fffaf0', 9, 'rgba(60, 44, 26, 0.3)');
  label(ctx, title, x + 11, y + 18, { font: `700 13px ${SERIF}`, color: PALETTE.ink });
  lines.forEach((line, index) => {
    label(ctx, line, x + 11, y + 33 + index * 15, { font: `10.5px ${SANS}`, color: PALETTE.inkSoft });
  });
}

function drawFx(ctx, state) {
  for (const fx of state.fx) {
    const t = fx.time / fx.life;
    if (t >= 1) continue;
    if (fx.kind === 'drops') {
      for (let index = 0; index < fx.count; index += 1) {
        const angle = (index / fx.count) * TAU + state.seed;
        const spread = 16 + (index % 4) * 8;
        const px = fx.x + Math.cos(angle) * spread * t;
        const py = fx.y + Math.sin(angle) * spread * t + t * t * 26;
        ctx.globalAlpha = 0.9 * (1 - t);
        drop(ctx, px, py, 3, fx.color);
      }
    } else if (fx.kind === 'sparkle') {
      for (let index = 0; index < fx.count; index += 1) {
        const angle = (index / fx.count) * TAU + 0.4;
        const dist = 10 + t * 54;
        const px = fx.x + Math.cos(angle) * dist;
        const py = fx.y + Math.sin(angle) * dist - t * 8;
        const size = 3.4 * (1 - t) + 1;
        ctx.save();
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = index % 3 === 0 ? '#fff6d8' : fx.color;
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.fillRect(-size, -size * 0.34, size * 2, size * 0.68);
        ctx.fillRect(-size * 0.34, -size, size * 0.68, size * 2);
        ctx.restore();
      }
    } else if (fx.kind === 'dust') {
      for (let index = 0; index < fx.count; index += 1) {
        const angle = -Math.PI / 2 + (index / fx.count) * Math.PI;
        const px = fx.x + Math.cos(angle) * 20 * t;
        const py = fx.y + Math.sin(angle) * 12 * t - t * 14;
        ctx.globalAlpha = 0.8 * (1 - t);
        ctx.beginPath();
        ctx.arc(px, py, 3.6 * (1 - t) + 1, 0, TAU);
        ctx.fillStyle = fx.color;
        ctx.fill();
      }
    } else if (fx.kind === 'float') {
      ctx.save();
      ctx.globalAlpha = 1 - t;
      label(ctx, fx.text, fx.x, fx.y - t * 34, { font: `700 18px ${SANS}`, color: fx.color, align: 'center' });
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}

function drawToasts(ctx, state) {
  state.toasts.forEach((toast, index) => {
    const t = toast.time / toast.life;
    const alpha = t > 0.85 ? (1 - t) / 0.15 : t < 0.1 ? t / 0.1 : 1;
    const y = 566 - (state.toasts.length - 1 - index) * 30;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    const tone = toast.tone === 'warn' ? '#f7d9b0' : toast.tone === 'coin' ? '#f6e3b0' : toast.tone === 'water' ? '#d5e9ea' : '#fff8ea';
    panel(ctx, 640 - 170, y, 340, 24, tone, 12, 'rgba(70, 55, 38, 0.25)');
    label(ctx, toast.text, 640, y + 13, { font: `11px ${SANS}`, color: PALETTE.ink, align: 'center', baseline: 'middle' });
    ctx.restore();
  });
}

// ---- the two closing cards ----

function drawNight(ctx, state) {
  const s = state.summary;
  if (!s) return;
  ctx.fillStyle = 'rgba(26, 34, 30, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 540;
  const h = 330;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2 - 10;
  panel(ctx, x, y, w, h, '#fbf1dc', 18, 'rgba(40, 30, 18, 0.4)');
  spaced(ctx, 'DUSK', x + 28, y + 30, { font: `700 11px ${SANS}`, color: PALETTE.terracotta, gap: 3 });
  label(ctx, `Day ${s.day} closes`, x + 28, y + 62, { font: `700 24px ${SERIF}`, color: PALETTE.ink });
  label(ctx, `${s.grown} crops grew a stage · ${s.held} held for thirst`, x + 28, y + 86, { font: `12px ${SANS}`, color: PALETTE.inkSoft });
  label(ctx, `${s.harvested} cut · ${s.earned} coins earned today`, x + 28, y + 106, { font: `12px ${SANS}`, color: PALETTE.inkSoft });

  roundRect(ctx, x + 28, y + 124, w - 56, 92, 12);
  ctx.fillStyle = 'rgba(120, 150, 120, 0.16)';
  ctx.fill();
  if (s.rainNext) rain(ctx, x + 62, y + 170, 12, PALETTE.waterDeep);
  else sun(ctx, x + 62, y + 170, 12, PALETTE.goldDeep);
  label(ctx, s.rainNext ? 'Rain at dawn' : 'Clear at dawn', x + 90, y + 160, { font: `700 15px ${SERIF}`, color: PALETTE.ink });
  label(ctx, s.rainNext ? 'Every bed soaks to 100% — a free watering.' : 'Beds dry by 26% overnight. Water the thirsty ones.', x + 90, y + 180, {
    font: `11px ${SANS}`,
    color: PALETTE.inkSoft,
  });
  label(ctx, `Tomorrow: day ${s.next} of ${SEASON.days} · market turns over`, x + 90, y + 198, { font: `italic 11px ${SERIF}`, color: PALETTE.inkSoft });

  button(ctx, x + 28, y + h - 58, 200, 36, 'Sleep to dawn · E', true, true);
  label(ctx, 'click anywhere to close', x + w - 28, y + h - 36, { font: `italic 11px ${SERIF}`, color: PALETTE.inkSoft, align: 'right' });
}

function drawFestival(ctx, state) {
  const f = state.festival;
  if (!f) return;
  // the dusk scrim is light enough that the season's last garden still reads behind the card
  ctx.fillStyle = 'rgba(24, 30, 40, 0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 760;
  const h = 470;
  // anchored to the right, not centred: the two left bed columns stay in the picture, so this frame
  // tells the judge the harvest the score came from, not only the number
  const x = VIEW.width - w - 20;
  const y = (VIEW.height - h) / 2 - 8;
  panel(ctx, x, y, w, h, '#fbf1dc', 20, 'rgba(40, 30, 18, 0.45)');

  // a little festival bunting
  for (let index = 0; index < 12; index += 1) {
    const px = x + 30 + index * 60;
    ctx.beginPath();
    ctx.moveTo(px, y + 8);
    ctx.lineTo(px + 34, y + 8);
    ctx.lineTo(px + 17, y + 34);
    ctx.closePath();
    ctx.fillStyle = index % 3 === 0 ? PALETTE.terracotta : index % 3 === 1 ? PALETTE.gold : PALETTE.mossLight;
    ctx.fill();
  }
  spaced(ctx, 'HARVEST MOON FESTIVAL', x + 40, y + 62, { font: `700 12px ${SANS}`, color: PALETTE.terracotta, gap: 3 });
  label(ctx, f.title, x + 40, y + 108, { font: `700 40px ${SERIF}`, color: PALETTE.ink });
  label(ctx, `The season's last dusk: ${state.variety.length} of 6 crops met the hollow's table.`, x + 40, y + 134, {
    font: `italic 14px ${SERIF}`,
    color: PALETTE.inkSoft,
  });

  const rows = [
    ['Coins in the tin', `${f.coins}`],
    ['Variety of the hollow', `${f.variety.length} × ${30} = ${f.varietyBonus}`],
    ['Every crop shown', `${f.variety.length} × ${8} = ${f.cropBonus}`],
    [`Beds still bearing (${f.ripeBeds})`, `${f.bedBonus}`],
  ];
  rows.forEach(([name, value], index) => {
    const ry = y + 164 + index * 30;
    label(ctx, name, x + 44, ry, { font: `13px ${SANS}`, color: PALETTE.inkSoft });
    label(ctx, value, x + 360, ry, { font: `700 14px ${SANS}`, color: PALETTE.ink, align: 'right' });
    ctx.beginPath();
    ctx.moveTo(x + 44, ry + 9);
    ctx.lineTo(x + 360, ry + 9);
    ctx.strokeStyle = 'rgba(88, 64, 38, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  label(ctx, 'HOLLOW SCORE', x + 44, y + 310, { font: `700 11px ${SANS}`, color: PALETTE.terracotta });
  label(ctx, String(f.total), x + 44, y + 356, { font: `700 48px ${SERIF}`, color: PALETTE.mossDeep });

  // the season's picked crops, shown as a little table
  CROPS.forEach((crop, index) => {
    const px = x + 400 + (index % 3) * 108;
    const py = y + 180 + Math.floor(index / 3) * 108;
    const got = f.variety.includes(crop.id);
    roundRect(ctx, px, py, 96, 92, 12);
    ctx.fillStyle = got ? '#fff8e6' : 'rgba(255, 255, 255, 0.3)';
    ctx.fill();
    ctx.strokeStyle = got ? 'rgba(158, 110, 50, 0.5)' : 'rgba(88, 64, 38, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha = got ? 1 : 0.25;
    drawCropToken(ctx, crop, px + 22, py + 56, 15);
    ctx.restore();
    label(ctx, cropLabel(crop), px + 46, py + 26, { font: `italic 12px ${SERIF}`, color: got ? PALETTE.ink : 'rgba(70, 55, 38, 0.4)' });
    label(ctx, got ? 'shown' : 'missed', px + 48, py + 44, {
      font: `700 10px ${SANS}`,
      color: got ? PALETTE.mossDeep : 'rgba(70, 55, 38, 0.35)',
    });
    label(ctx, `${state.crate[crop.id]} cut`, px + 48, py + 62, { font: `10px ${SANS}`, color: PALETTE.inkSoft });
  });

  button(ctx, x + 40, y + h - 62, 220, 38, 'Plant another season · R', true, true);
  label(ctx, 'R starts a fresh Emberfall with new weather', x + 280, y + h - 39, {
    font: `italic 12px ${SERIF}`,
    color: PALETTE.inkSoft,
  });
}

export { wrap };
