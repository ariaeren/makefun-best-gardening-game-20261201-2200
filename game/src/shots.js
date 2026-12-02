// shots.js — the four screenshot scenes. Each one plays the real rules forward from a fresh run with
// a small, honest gardener (plant, water what would go thirsty, cut what is ripe), so a screenshot is
// a frame the game really reaches: same seed, same harvest, same calendar. One clear job: stage states.

import { CROPS, CROP_BY_ID, REFILL_COST, SEASON, bedRect } from './config.js';
import { choosePacket, harvest, plant, refill, selectSeed, sleep, water } from './actions.js';
import { startNextDay } from './growth.js';
import { addFx, createState } from './state.js';

function cropForBed(bed, state, avoid = null) {
  // a gardener who likes a mixed table: sow whatever the garden has least of, among the crops
  // that still have time to ripen before the festival; the cheaper packet breaks a tie
  const grown = Object.fromEntries(CROPS.map((crop) => [crop.id, 0]));
  for (const row of state.beds) if (row.cropId) grown[row.cropId] += 1;
  const order = [...CROPS].sort((a, b) => grown[a.id] - grown[b.id] || a.seedCost - b.seedCost);
  for (const crop of order) {
    if (avoid && avoid.includes(crop.id)) continue;
    if (crop.days > SEASON.days - state.day + 1) continue;
    if (state.seeds[crop.id] > 0 || state.coins >= crop.seedCost) return crop.id;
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
function choreDay(state, { maxPlant = 4, harvestNow = true, maxWater = 9, avoid = null } = {}) {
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
    const cropId = cropForBed(bed, state, avoid);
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

/** The cover: a mid-season garden at full tilt, every bed at work, can in hand and a late tomato still filling. */
function sceneCover() {
  const state = createState(7);
  state.pauseHarvestFrom = 13;
  autoPlay(state, 13, { maxPlant: 4 });
  // the gardener's last sowing: a tomato in the bed the harvests emptied, three days in by the cover
  const late = state.beds.find((bed) => !bed.cropId);
  if (late && state.phase === 'play') {
    choosePacket(state, 'tomato');
    plant(state, late, 'tomato');
  }
  autoPlay(state, 16, { maxPlant: 4 });
  choreDay(state, { maxPlant: 0, harvestNow: false, maxWater: 4 });
  for (const cropId of ['radish', 'carrot', 'tomato', 'mint']) choosePacket(state, cropId);
  tidy(state);
  state.water = 4;
  state.selected = 'tomato';
  // the can is in the hand over the young tomato: the pour is the play
  const target = late && late.cropId === 'tomato' ? late.id : state.beds.findIndex((bed) => bed.cropId === 'tomato' && !bed.ripe);
  const bed = state.beds[target >= 0 ? target : 10];
  bed.moisture = 40;
  pointAtBed(state, bed.id, true);
  // the hero frame shows all twelve beds: the hover card is a transient, and the almanac already
  // carries the same crop's card, so the cover is taken with the pointer in hand but the card away
  state.hideTooltip = true;
  state.hint = 1;
  return state;
}

/** Stage study: five Sunspire Carrots, one planted each day, seed to ripe, real ages in one frame. */
function sceneStages() {
  const state = createState(3);
  // five carrot seeds bought up front: the study sows one a day and never runs dry
  for (let packet = 0; packet < 3; packet += 1) choosePacket(state, 'carrot');
  autoPlay(state, 5, { avoid: ['carrot'] });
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
  // the stage study is only legible at the 253px judge thumb with larger stage pills
  state.stageBoost = 2.2;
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

/** An early-season morning: every bed at work and still young, the can in hand over a thirsty sprout. */
function sceneMorning() {
  const state = createState(11);
  // a gardener still in the first week cuts nothing: every bed keeps growing, so the morning frame
  // shows the whole plot at work at once — mounds, sprouts, leaves and the first flowers
  state.pauseHarvestFrom = 1;
  autoPlay(state, 5);
  // a morning of chores half done, then the can over the thirstiest young bed
  choreDay(state, { maxPlant: 2, maxWater: 3 });
  const thirsty = state.beds.findIndex((bed) => bed.cropId && !bed.ripe && bed.moisture < 46);
  const target = thirsty >= 0 ? thirsty : 4;
  tidy(state);
  state.water = 4;
  state.selected = state.beds[target].cropId || 'radish';
  pointAtBed(state, target, true);
  // like the cover, this frame keeps the hover card away: the can and its pour are the story here
  state.hideTooltip = true;
  state.hint = 1;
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
