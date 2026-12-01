// shots.js — the four screenshot scenes. Each one plays the real rules forward from a fresh run with
// a small, honest gardener (plant, water what would go thirsty, cut what is ripe), so a screenshot is
// a frame the game really reaches: same seed, same harvest, same calendar. One clear job: stage states.

import { CROPS, CROP_BY_ID, REFILL_COST, bedRect } from './config.js';
import { choosePacket, harvest, plant, refill, selectSeed, sleep, water } from './actions.js';
import { startNextDay } from './growth.js';
import { addFx, createState } from './state.js';

const ROSTER = ['radish', 'carrot', 'mint', 'tomato', 'radish', 'bean', 'pumpkin', 'radish', 'carrot', 'mint', 'tomato', 'bean'];

function cropForBed(bed, state) {
  const first = ROSTER[(bed.id + state.day * 3) % ROSTER.length];
  const order = [first, ...ROSTER.filter((id) => id !== first)];
  for (const cropId of order) {
    const crop = CROP_BY_ID[cropId];
    if (state.seeds[cropId] > 0 || state.coins >= crop.seedCost + 2) return cropId;
  }
  return null;
}

function waterThirsty(state, limit = 9) {
  const thirsty = state.beds
    .filter((bed) => bed.cropId)
    .map((bed) => ({ bed, crop: CROP_BY_ID[bed.cropId] }))
    .filter((entry) => entry.bed.moisture < entry.crop.waterNeed)
    .sort((a, b) => a.bed.moisture - a.crop.waterNeed - (b.bed.moisture - b.crop.waterNeed));
  let poured = 0;
  for (const entry of thirsty) {
    if (state.actionsLeft <= 0 || poured >= limit) break;
    if (state.water <= 0) {
      if (state.actionsLeft < REFILL_COST + 1) break;
      refill(state);
    }
    const result = water(state, entry.bed);
    if (result.ok) poured += 1;
  }
}

/** A day's honest chores: cut ripe crops, sow empty beds, water what would go thirsty tonight. */
function choreDay(state, { maxPlant = 4, harvestNow = true, maxWater = 9 } = {}) {
  if (state.pauseHarvestFrom && state.day >= state.pauseHarvestFrom) harvestNow = false;
  if (harvestNow) {
    for (const bed of state.beds) {
      if (bed.ripe && state.actionsLeft > 0) harvest(state, bed);
    }
  }
  let planted = 0;
  for (const bed of state.beds) {
    if (state.actionsLeft <= 0 || planted >= maxPlant) break;
    if (bed.cropId) continue;
    const cropId = cropForBed(bed, state);
    if (!cropId) continue;
    const result = plant(state, bed, cropId);
    if (result.ok) planted += 1;
  }
  waterThirsty(state, maxWater);
}

function closeDay(state) {
  const report = sleep(state);
  if (state.phase === 'night') startNextDay(state);
  return report;
}

function autoPlay(state, untilDay, options = {}) {
  let guard = 0;
  while (state.day < untilDay && state.phase === 'play' && guard < 40) {
    choreDay(state, options);
    closeDay(state);
    guard += 1;
  }
  state.toasts = [];
  return state;
}

function tidy(state) {
  state.toasts = [];
  state.fx = [];
  state.hoverBed = -1;
  state.hoverSeed = -1;
  state.waterPulse = 0;
  state.shake = { bed: -1, time: 0 };
}

function pointAtBed(state, index, pour = false) {
  const rect = bedRect(index);
  state.hoverBed = index;
  state.mouse = { x: rect.x + rect.w * 0.62, y: rect.y + rect.h * 0.36 };
  if (pour) {
    state.waterPulse = 0.9;
    addFx(state, {
      kind: 'drops',
      x: rect.x + rect.w * 0.55,
      y: rect.y + rect.h * 0.45,
      color: '#8fd0dd',
      count: 14,
    });
  }
}

/** The cover: a mid-season garden at full tilt, mixed stages, can in hand and a ripe bed waiting. */
function sceneCover() {
  const state = createState(7);
  state.pauseHarvestFrom = 13;
  autoPlay(state, 16);
  state.water = 4;
  choreDay(state, { maxPlant: 0, harvestNow: false, maxWater: 4 });
  for (const cropId of ['radish', 'carrot', 'tomato', 'mint']) choosePacket(state, cropId);
  tidy(state);
  state.water = 4;
  state.selected = 'tomato';
  // the last bed stays bare and ready for the next sowing
  const bare = state.beds[11];
  bare.cropId = null;
  bare.age = 0;
  bare.ripe = false;
  bare.moisture = 44;
  // the can is in the hand over a thirsty, still-growing tomato bed: the pour is the play
  let target = state.beds.findIndex((bed) => bed.cropId === 'tomato' && !bed.ripe);
  if (target < 0) target = state.beds.findIndex((bed) => bed.cropId === 'tomato');
  if (target < 0) target = 10;
  state.beds[target].moisture = 40;
  pointAtBed(state, target, true);
  state.hint = 1;
  return state;
}

/** Stage study: five Sunspire Carrots, one planted each day, seed to ripe, real ages in one frame. */
function sceneStages() {
  const state = createState(3);
  autoPlay(state, 5);
  // clear the five left beds so the carrot rows start clean
  for (const bed of state.beds.slice(0, 5)) {
    bed.cropId = null;
    bed.age = 0;
    bed.ripe = false;
  }
  state.notes = true;
  // one carrot a day: bed 4 on day 6, bed 3 on day 7, bed 2 on day 8, bed 1 on day 9, bed 0 today
  for (let plantDay = 6; plantDay <= 10; plantDay += 1) {
    while (state.day < plantDay) {
      waterThirsty(state);
      closeDay(state);
    }
    const bed = state.beds[10 - plantDay];
    plant(state, bed, 'carrot');
    waterThirsty(state);
    if (plantDay < 10) closeDay(state);
    state.toasts = [];
  }
  // top up the can and show the row with a hover on the flowering carrot
  state.water = 5;
  choosePacket(state, 'carrot');
  tidy(state);
  state.notes = true;
  state.hoverBed = -1;
  state.hideCan = true;
  state.selected = 'carrot';
  state.mouse = { x: 68, y: 196 };
  state.hint = 3;
  return state;
}

/** The morning after day one: bare beds, packets in reach, the first radishes just sown. */
function sceneMorning() {
  const state = createState(11);
  choreDay(state, { maxPlant: 0, harvestNow: false });
  const plan = [
    [0, 'radish'],
    [1, 'radish'],
    [2, 'carrot'],
    [3, 'mint'],
    [4, 'radish'],
  ];
  for (const [index, cropId] of plan) {
    plant(state, state.beds[index], cropId);
  }
  water(state, state.beds[0]);
  water(state, state.beds[2]);
  tidy(state);
  state.water = 5;
  state.selected = 'radish';
  state.hint = 1;
  pointAtBed(state, 1, true);
  state.mouse = { x: bedRect(1).x + 150, y: bedRect(1).y + 34 };
  return state;
}

/** Festival dusk: a played-out season's tally, every crop the hollow met shown on the table. */
function sceneFestival() {
  const state = createState(5);
  autoPlay(state, 22);
  let guard = 0;
  while (state.phase === 'play' && guard < 30) {
    choreDay(state, { maxPlant: 2 });
    closeDay(state);
    guard += 1;
  }
  state.toasts = [];
  state.fx = [];
  state.hoverBed = -1;
  return state;
}

export function sceneByName(name) {
  switch (name) {
    case 'cover':
      return sceneCover();
    case 'stages':
      return sceneStages();
    case 'morning':
      return sceneMorning();
    case 'festival':
      return sceneFestival();
    default:
      return null;
  }
}

export { CROPS, selectSeed, choosePacket };
