// main.js — the loop and the hands: it wires a canvas to the run, turns pointer and keys into chores,
// and draws a frame every tick. One clear job: input, timing and the requestAnimationFrame.

import { CROPS, VIEW, CROP_BY_ID } from './config.js';
import { choosePacket, harvest, plant, refill, selectSeed, sleep, tendBed, water } from './actions.js';
import { startNextDay } from './growth.js';
import { createState } from './state.js';
import { drawGame } from './render.js';
import { hitBed, hitButton, hitMarketRow, hitSeedCard } from './ui.js';
import { playSound, unlockAudio } from './audio.js';
import { sceneByName } from './shots.js';

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  update(dt);
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);

let state = sceneByName(params.get('shot'));
if (!state) {
  const seed = Number(params.get('seed'));
  state = createState(Number.isFinite(seed) && seed > 0 ? seed : 1 + Math.floor(Math.random() * 89));
}

canvas.width = VIEW.width;
canvas.height = VIEW.height;
ctx.imageSmoothingEnabled = true;

function pointer(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

function restart() {
  state = createState(1 + Math.floor(Math.random() * 89));
  playSound('night');
}

function applyResult(result) {
  if (result && result.sound) playSound(result.sound);
  if (result && result.sound === 'water') state.waterPulse = 0.65;
}

function endDay() {
  const result = sleep(state);
  if (result.ok) {
    playSound('night');
    state.nightLock = 0.45;
    state.toasts = [];
    state.fx = [];
  }
  return result;
}

function onPointerMove(event) {
  state.mouse = pointer(event);
  const p = state.mouse;
  state.hoverBed = state.phase === 'play' ? hitBed(p.x, p.y) : -1;
  state.hoverSeed = hitSeedCard(state, p.x, p.y);
  state.hoverMarket = hitMarketRow(p.x, p.y);
}

function onPointerDown(event) {
  event.preventDefault();
  unlockAudio();
  const p = pointer(event);
  state.mouse = p;

  if (state.phase === 'night') {
    if ((state.nightLock || 0) <= 0) {
      startNextDay(state);
      playSound('click');
    }
    return;
  }

  if (state.phase === 'festival') {
    const fx = (VIEW.width - 760) / 2;
    const fy = (VIEW.height - 470) / 2 - 8;
    if (p.x > fx + 40 && p.x < fx + 260 && p.y > fy + 408 && p.y < fy + 446) restart();
    return;
  }

  const button = hitButton(p.x, p.y);
  if (button === 'sleep') {
    endDay();
    return;
  }
  if (button === 'refill') {
    applyResult(refill(state));
    return;
  }

  const seedIndex = hitSeedCard(state, p.x, p.y);
  if (seedIndex >= 0) {
    applyResult(choosePacket(state, CROPS[seedIndex].id));
    return;
  }
  const marketRow = hitMarketRow(p.x, p.y);
  if (marketRow >= 0) {
    applyResult(choosePacket(state, CROPS[marketRow].id));
    return;
  }

  const bedIndex = hitBed(p.x, p.y);
  if (bedIndex >= 0) {
    const bed = state.beds[bedIndex];
    if (event.button === 2) {
      applyResult(water(state, bed));
    } else {
      applyResult(tendBed(state, bed));
    }
    state.hoverBed = bedIndex;
  }
}

function onKeyDown(event) {
  unlockAudio();
  if (event.key >= '1' && event.key <= '6') {
    const crop = CROPS[Number(event.key) - 1];
    if (crop) applyResult(choosePacket(state, crop.id));
    return;
  }
  const key = event.key.toLowerCase();
  if (key === 'n') {
    state.notes = !state.notes;
    playSound('click');
    return;
  }
  if (state.phase === 'night') {
    if (key === 'e' || key === ' ') {
      event.preventDefault();
      if ((state.nightLock || 0) <= 0) startNextDay(state);
    }
    return;
  }
  if (state.phase === 'festival') {
    if (key === 'r') restart();
    return;
  }
  if (key === 'e' || key === ' ') {
    event.preventDefault();
    endDay();
    return;
  }
  if (key === 'r') {
    applyResult(refill(state));
    return;
  }
  if (state.hoverBed < 0) return;
  const bed = state.beds[state.hoverBed];
  if (key === 'w') applyResult(water(state, bed));
  else if (key === 'h') applyResult(harvest(state, bed));
  else if (key === 'p') applyResult(plant(state, bed));
}

function update(dt) {
  state.time += dt;
  state.waterPulse = Math.max(0, (state.waterPulse || 0) - dt);
  state.nightLock = Math.max(0, (state.nightLock || 0) - dt);
  if (state.shake && state.shake.time > 0) state.shake.time = Math.max(0, state.shake.time - dt);
  for (const fx of state.fx) fx.time += dt;
  state.fx = state.fx.filter((fx) => fx.time < fx.life);
  for (const toast of state.toasts) toast.time += dt;
  state.toasts = state.toasts.filter((toast) => toast.time < toast.life);
}

let last = performance.now();
let clock = 0;
requestAnimationFrame(frame);

canvas.addEventListener('pointermove', onPointerMove);
canvas.addEventListener('pointerdown', onPointerDown);
canvas.addEventListener('contextmenu', (event) => event.preventDefault());
window.addEventListener('keydown', onKeyDown);
window.addEventListener('blur', () => {
  state.hoverBed = -1;
});

// A quiet hook for the screenshot harness: the scene itself, and a promise that one frame has drawn.
window.mosslight = {
  get state() {
    return state;
  },
  ready: true,
  restart,
  selectedCrop: () => CROP_BY_ID[state.selected],
};
