// plants.js — the garden's living artwork. Every crop has its own leaf and fruit shape, and every one
// of the five stages changes silhouette: a mound of soil, two cotyledons, a young crown, a flowering
// adult, then fruit. One clear job: plants, no UI and no rules.

const TAU = Math.PI * 2;

function jitter(seed, index) {
  const value = Math.sin(seed * 12.9898 + index * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function shadow(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = 'rgba(34, 23, 13, 0.3)';
  ctx.fill();
}

function leaf(ctx, x, y, angle, length, width, color, dark, vein = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(width, -length * 0.3, width * 0.66, -length * 0.9, 0, -length);
  ctx.bezierCurveTo(-width * 0.66, -length * 0.9, -width, -length * 0.3, 0, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  if (vein) {
    ctx.beginPath();
    ctx.moveTo(0, -1.5);
    ctx.lineTo(0, -length * 0.8);
    ctx.strokeStyle = dark;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // a narrow highlight down one side so the leaf catches the light
  ctx.beginPath();
  ctx.moveTo(0, -length * 0.12);
  ctx.quadraticCurveTo(width * 0.34, -length * 0.5, width * 0.1, -length * 0.78);
  ctx.strokeStyle = 'rgba(255, 255, 235, 0.24)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function stem(ctx, x, y, height, bend, color, width = 3) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + bend * 0.5, y - height * 0.55, x + bend, y - height);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function mound(ctx, x, y, seed) {
  shadow(ctx, x, y + 1, 27, 7);
  ctx.beginPath();
  ctx.ellipse(x, y - 3, 23, 8.5, 0, 0, TAU);
  ctx.fillStyle = '#7d5739';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 6, 15, 5, 0, 0, TAU);
  ctx.fillStyle = '#916a44';
  ctx.fill();
  ctx.strokeStyle = 'rgba(52, 34, 20, 0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  for (let index = 0; index < 3; index += 1) {
    const ox = (jitter(seed, index) - 0.5) * 20;
    ctx.beginPath();
    ctx.ellipse(x + ox, y - 8 + jitter(seed, index + 5) * 3, 2.8, 1.9, 0.3, 0, TAU);
    ctx.fillStyle = '#dcc094';
    ctx.fill();
  }
}

function cotyledons(ctx, x, y, scale, color, dark) {
  shadow(ctx, x, y + 1, 12 * scale, 4 * scale);
  stem(ctx, x, y, 6 * scale, 0, dark, 2 * scale);
  leaf(ctx, x, y - 6 * scale, -0.95, 11 * scale, 5.5 * scale, color, dark);
  leaf(ctx, x, y - 6 * scale, 0.95, 11 * scale, 5.5 * scale, color, dark);
}

function bulb(ctx, x, y, color, light, size) {
  shadow(ctx, x, y + 1, size * 1.05, size * 0.3);
  ctx.beginPath();
  ctx.ellipse(x, y - size * 0.42, size, size * 0.84, 0, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(60, 32, 18, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x - size * 0.32, y - size * 0.58, size * 0.3, size * 0.4, -0.4, 0, TAU);
  ctx.fillStyle = light;
  ctx.globalAlpha = 0.78;
  ctx.fill();
  ctx.globalAlpha = 1;
  for (let ring = 0; ring < 3; ring += 1) {
    ctx.beginPath();
    ctx.arc(x, y - size * 0.42, size * (0.9 - ring * 0.22), -2.4, -0.6);
    ctx.strokeStyle = 'rgba(96, 40, 24, 0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x, y - size * 1.1);
  ctx.lineTo(x, y - size * 1.8);
  ctx.strokeStyle = '#557a3c';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y - size * 1.3);
    ctx.quadraticCurveTo(x + side * 8, y - size * 1.55, x + side * 11, y - size * 2);
    ctx.strokeStyle = '#6f9a4e';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function brassicaRosette(ctx, crop, stage, x, y, scale) {
  const art = crop.art;
  const count = stage <= 2 ? 5 : stage === 3 ? 7 : 8;
  shadow(ctx, x, y + 1, 32 * scale, 8 * scale);
  for (let index = 0; index < count; index += 1) {
    const angle = -Math.PI / 2 + (index - (count - 1) / 2) * (1.15 / count);
    const length = (30 + (index % 3) * 7) * scale;
    leaf(ctx, x, y - 4 * scale, angle, length, 15 * scale, index % 2 === 0 ? art.leafColor : '#7fa858', art.leafDark);
  }
  if (stage >= 3) {
    leaf(ctx, x, y - 22 * scale, -Math.PI / 2, 18 * scale, 8 * scale, art.leafDark, art.leafDark, false);
  }
}

function fernFronds(ctx, crop, stage, x, y, scale) {
  const art = crop.art;
  const count = stage <= 2 ? 5 : 8;
  shadow(ctx, x, y + 1, 30 * scale, 8 * scale);
  for (let index = 0; index < count; index += 1) {
    const spread = (index - (count - 1) / 2) * 0.48;
    const tipX = x + Math.sin(spread) * 26 * scale;
    const tipY = y - (36 + (index % 3) * 10) * scale;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.sin(spread) * 9 * scale, tipY + 20 * scale, tipX, tipY);
    ctx.strokeStyle = art.leafDark;
    ctx.lineWidth = 2.1 * scale;
    ctx.stroke();
    for (let feather = 1; feather <= 4; feather += 1) {
      const t = feather / 5;
      const px = x + (tipX - x) * t;
      const py = y + (tipY - y) * t;
      leaf(ctx, px, py, spread - 0.72, 11 * scale, 4.2 * scale, art.leafColor, art.leafDark, false);
      leaf(ctx, px, py, spread + 0.72, 11 * scale, 4.2 * scale, '#88ad5e', art.leafDark, false);
    }
  }
}

function broadStem(ctx, crop, stage, x, y, scale) {
  const art = crop.art;
  const height = (stage === 2 ? 30 : stage === 3 ? 46 : 54) * scale;
  shadow(ctx, x, y + 1, 28 * scale, 8 * scale);
  stem(ctx, x, y, height + 6 * scale, 3 * scale, art.leafDark, 3.6 * scale);
  const pairs = stage === 2 ? 2 : stage === 3 ? 3 : 4;
  for (let index = 0; index < pairs; index += 1) {
    const side = index % 2 === 0 ? -1 : 1;
    const level = height - index * 10 * scale;
    leaf(ctx, x + side * 2, y - level, side * (0.95 + index * 0.03), (17 + index * 2) * scale, (8 + index) * scale, index % 2 === 0 ? art.leafColor : '#73904f', art.leafDark);
  }
  if (stage >= 3) {
    const ripe = stage === 4;
    for (let index = 0; index < 3; index += 1) {
      const bx = x + (index - 1) * 15 * scale;
      const by = y - height + (index === 1 ? -2 : 4) * scale;
      const size = (ripe ? 8 : 4.2) * scale;
      ctx.beginPath();
      ctx.arc(bx, by, size, 0, TAU);
      ctx.fillStyle = ripe ? art.fruitColor : '#a3b46d';
      ctx.fill();
      ctx.strokeStyle = 'rgba(70, 40, 24, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (ripe) {
        ctx.beginPath();
        ctx.arc(bx - size * 0.32, by - size * 0.34, size * 0.28, 0, TAU);
        ctx.fillStyle = art.fruitLight;
        ctx.globalAlpha = 0.9;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.moveTo(bx - 1.5, by - size);
        ctx.lineTo(bx + 1, by - size * 1.45);
        ctx.strokeStyle = '#4f7340';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
  }
}

function beanVine(ctx, crop, stage, x, y, scale) {
  const art = crop.art;
  const height = (stage === 2 ? 38 : stage === 3 ? 54 : 60) * scale;
  shadow(ctx, x, y + 1, 30 * scale, 8 * scale);
  // the pole
  ctx.beginPath();
  ctx.moveTo(x + 12 * scale, y + 2);
  ctx.lineTo(x + 13 * scale, y - height - 10 * scale);
  ctx.strokeStyle = '#8a6a45';
  ctx.lineWidth = 3.2 * scale;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 15 * scale, y - height - 8 * scale);
  ctx.lineTo(x + 30 * scale, y - height - 14 * scale);
  ctx.strokeStyle = '#8a6a45';
  ctx.lineWidth = 2.2 * scale;
  ctx.stroke();
  // the climbing stem
  ctx.beginPath();
  ctx.moveTo(x - 2, y);
  ctx.bezierCurveTo(x - 20 * scale, y - 18 * scale, x + 22 * scale, y - 34 * scale, x + 10 * scale, y - height);
  ctx.strokeStyle = art.leafDark;
  ctx.lineWidth = 2.4 * scale;
  ctx.stroke();
  const leaves = stage === 2 ? 4 : 6;
  for (let index = 0; index < leaves; index += 1) {
    const t = (index + 1) / (leaves + 1);
    const px = x - 2 + 12 * scale * t + Math.sin(t * 6) * 6 * scale;
    const py = y - height * t;
    leaf(ctx, px, py, (index % 2 === 0 ? -0.85 : 0.85) + 0.2, 14 * scale, 7 * scale, index % 2 === 0 ? art.leafColor : '#8db56a', art.leafDark);
  }
  if (stage >= 3) {
    for (let index = 0; index < 3; index += 1) {
      const px = x + (index - 1) * 15 * scale;
      const py = y - height * (0.34 + index * 0.14);
      const length = (stage === 4 ? 19 : 12) * scale;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(0.3 + index * 0.12);
      ctx.beginPath();
      ctx.ellipse(0, 0, length * 0.34, length, 0, 0, TAU);
      ctx.fillStyle = stage === 4 ? art.fruitColor : '#a9c77e';
      ctx.fill();
      ctx.strokeStyle = art.leafDark;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      for (let bump = -1; bump <= 1; bump += 1) {
        ctx.beginPath();
        ctx.arc(bump * 4.5 * scale, 0, 2.5 * scale, 0, TAU);
        ctx.fillStyle = stage === 4 ? art.fruitLight : '#c3d79c';
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

function gourdPatch(ctx, crop, stage, x, y, scale) {
  const art = crop.art;
  shadow(ctx, x, y + 2, 44 * scale, 10 * scale);
  const leaves = stage === 2 ? 4 : 6;
  for (let index = 0; index < leaves; index += 1) {
    const angle = (index / leaves) * TAU - Math.PI / 2;
    const px = x + Math.cos(angle) * (16 + (index % 3) * 9) * scale;
    const py = y + Math.sin(angle) * 8 * scale;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(22 * scale, -18 * scale, 32 * scale, 4 * scale, 20 * scale, 13 * scale);
    ctx.bezierCurveTo(8 * scale, 19 * scale, -13 * scale, 11 * scale, 0, 0);
    ctx.fillStyle = index % 2 === 0 ? art.leafColor : '#4f7346';
    ctx.fill();
    ctx.strokeStyle = art.leafDark;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2 * scale, 2 * scale);
    ctx.quadraticCurveTo(12 * scale, 0, 17 * scale, 8 * scale);
    ctx.strokeStyle = 'rgba(240, 250, 220, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
  if (stage >= 3) {
    const ripe = stage === 4;
    const size = (ripe ? 26 : 14) * scale;
    const py = y - 7 * scale;
    ctx.beginPath();
    ctx.ellipse(x, py, size * 1.14, size, 0, 0, TAU);
    ctx.fillStyle = ripe ? art.fruitColor : '#c2b06b';
    ctx.fill();
    ctx.strokeStyle = 'rgba(80, 50, 24, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    for (let rib = -1; rib <= 1; rib += 1) {
      ctx.beginPath();
      ctx.ellipse(x + rib * size * 0.46, py, size * 0.15, size * 0.95, 0, 0, TAU);
      ctx.strokeStyle = 'rgba(90, 50, 20, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.rect(x - 2.2 * scale, py - size * 1.06, 4.4 * scale, 8 * scale);
    ctx.fillStyle = '#6d5230';
    ctx.fill();
    if (ripe) {
      ctx.beginPath();
      ctx.ellipse(x - size * 0.36, py - size * 0.36, size * 0.3, size * 0.19, -0.5, 0, TAU);
      ctx.fillStyle = art.fruitLight;
      ctx.globalAlpha = 0.72;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

function mintClump(ctx, crop, stage, x, y, scale) {
  const art = crop.art;
  const sprigs = stage === 2 ? 5 : 7;
  shadow(ctx, x, y + 1, 28 * scale, 7 * scale);
  for (let index = 0; index < sprigs; index += 1) {
    const angle = -Math.PI / 2 + (index - (sprigs - 1) / 2) * 0.32;
    const height = (24 + (index % 3) * 9) * scale;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.sin(angle) * 10 * scale, y - height * 0.6, x + Math.sin(angle) * 17 * scale, y - height);
    ctx.strokeStyle = art.leafDark;
    ctx.lineWidth = 1.8 * scale;
    ctx.stroke();
    for (let pair = 0; pair < 2; pair += 1) {
      const t = 0.42 + pair * 0.3;
      const px = x + Math.sin(angle) * 17 * scale * t;
      const py = y - height * t;
      leaf(ctx, px, py, angle - 0.95, 12 * scale, 6.4 * scale, pair === 0 ? art.leafColor : '#b3d8ba', art.leafDark, false);
      leaf(ctx, px, py, angle + 0.95, 12 * scale, 6.4 * scale, pair === 0 ? art.leafColor : '#b3d8ba', art.leafDark, false);
    }
  }
  if (stage >= 3) {
    for (let index = 0; index < 6; index += 1) {
      const px = x + (jitter(index, 3) - 0.5) * 36 * scale;
      const py = y - (34 + jitter(index, 8) * 18) * scale;
      ctx.beginPath();
      ctx.arc(px, py, (stage === 4 ? 3.6 : 2.6) * scale, 0, TAU);
      ctx.fillStyle = stage === 4 ? art.fruitColor : '#c9e6cd';
      ctx.fill();
      ctx.strokeStyle = 'rgba(70, 110, 80, 0.35)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }
  if (stage === 4) {
    // a few pale mint flowers, the part the festival table wants
    for (let index = 0; index < 4; index += 1) {
      const px = x + (jitter(index, 21) - 0.5) * 30 * scale;
      const py = y - (46 + jitter(index, 31) * 12) * scale;
      ctx.beginPath();
      ctx.arc(px, py, 2.2 * scale, 0, TAU);
      ctx.fillStyle = '#f7fbef';
      ctx.fill();
    }
  }
}

const STAGE_SCALE = [0.3, 0.52, 0.76, 0.92, 1.08];

/**
 * Draw one crop at its stage. `x, y` is the soil point under the plant; `scale` dresses a whole bed,
 * and `seed` keeps each planting's wiggle stable. Stage 0 is a sown mound, 1 two cotyledons, 2 the
 * young crown, 3 an adult in bud, 4 the ripe plant with its fruit.
 */
export function drawPlant(ctx, crop, stage, x, y, scale = 1, seed = 1) {
  if (!crop) return;
  const art = crop.art;
  const s = scale * (STAGE_SCALE[stage] || 1);
  ctx.save();
  const sway = Math.sin(seed * 2.1) * 0.05;
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.translate(-x, -y);

  if (stage === 0) {
    mound(ctx, x, y, seed);
    leaf(ctx, x, y - 7 * scale, -0.5, 5 * scale, 2.6 * scale, art.leafColor, art.leafDark, false);
    leaf(ctx, x, y - 7 * scale, 0.5, 5 * scale, 2.6 * scale, art.leafColor, art.leafDark, false);
  } else if (stage === 1) {
    cotyledons(ctx, x, y, scale, art.leafColor, art.leafDark);
  } else if (stage === 4) {
    const style = art.leaf;
    if (style === 'brassica') brassicaRosette(ctx, crop, stage, x, y, s);
    else if (style === 'fern') fernFronds(ctx, crop, stage, x, y, s);
    else if (style === 'broad') broadStem(ctx, crop, stage, x, y, s);
    else if (style === 'pod') beanVine(ctx, crop, stage, x, y, s);
    else if (style === 'gourd') gourdPatch(ctx, crop, stage, x, y, s);
    else mintClump(ctx, crop, stage, x, y, s);
    if (art.fruit === 'root') bulb(ctx, x, y - 2, art.fruitColor, art.fruitLight, 13 * s);
  } else {
    const style = art.leaf;
    if (style === 'brassica') brassicaRosette(ctx, crop, stage, x, y, s);
    else if (style === 'fern') fernFronds(ctx, crop, stage, x, y, s);
    else if (style === 'broad') broadStem(ctx, crop, stage, x, y, s);
    else if (style === 'pod') beanVine(ctx, crop, stage, x, y, s);
    else if (style === 'gourd') gourdPatch(ctx, crop, stage, x, y, s);
    else mintClump(ctx, crop, stage, x, y, s);
    if (art.fruit === 'root' && stage === 3) bulb(ctx, x, y - 2, art.fruitColor, art.fruitLight, 6 * s);
  }
  ctx.restore();
}

/** The crop's fruit, drawn small: a packet stamp and a crate token. */
export function drawCropToken(ctx, crop, x, y, radius) {
  const art = crop.art;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fillStyle = art.fruit === 'root' ? '#f4ecd8' : art.fruitColor;
  ctx.fill();
  ctx.strokeStyle = 'rgba(70, 45, 24, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (art.fruit === 'root') {
    ctx.beginPath();
    ctx.ellipse(x, y + radius * 0.16, radius * 0.5, radius * 0.62, 0, 0, TAU);
    ctx.fillStyle = art.fruitColor;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - radius * 0.16, y, radius * 0.16, radius * 0.26, -0.4, 0, TAU);
    ctx.fillStyle = art.fruitLight;
    ctx.fill();
  } else if (art.fruit === 'gourd') {
    for (let rib = -1; rib <= 1; rib += 1) {
      ctx.beginPath();
      ctx.ellipse(x + rib * radius * 0.42, y, radius * 0.13, radius * 0.72, 0, 0, TAU);
      ctx.strokeStyle = 'rgba(90, 50, 20, 0.4)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  } else if (art.fruit === 'sphere') {
    ctx.beginPath();
    ctx.arc(x - radius * 0.28, y - radius * 0.3, radius * 0.26, 0, TAU);
    ctx.fillStyle = art.fruitLight;
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (art.fruit === 'pod') {
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 0.36, radius * 0.72, 0.4, 0, TAU);
    ctx.strokeStyle = 'rgba(60, 90, 45, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    for (let dot = 0; dot < 3; dot += 1) {
      ctx.beginPath();
      ctx.arc(x + Math.cos(dot * 2.1) * radius * 0.4, y + Math.sin(dot * 2.1) * radius * 0.4, radius * 0.16, 0, TAU);
      ctx.fillStyle = art.fruitLight;
      ctx.fill();
    }
  }
  // a leaf on top for every token
  ctx.beginPath();
  ctx.moveTo(x + radius * 0.1, y - radius * 0.82);
  ctx.quadraticCurveTo(x + radius * 0.8, y - radius * 1.4, x + radius * 1.05, y - radius * 0.85);
  ctx.quadraticCurveTo(x + radius * 0.6, y - radius * 0.72, x + radius * 0.1, y - radius * 0.82);
  ctx.fillStyle = art.leafColor;
  ctx.fill();
  ctx.strokeStyle = art.leafDark;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();
}

/** A leaf badge for the almanac: the crop at its young stage. */
export function drawCropIcon(ctx, crop, x, y, scale = 0.8, seed = 2) {
  drawPlant(ctx, crop, 2, x, y, scale, seed);
}

export function drawCropStage(ctx, crop, stage, x, y, scale = 1, seed = 3) {
  drawPlant(ctx, crop, stage, x, y, scale, seed);
}
