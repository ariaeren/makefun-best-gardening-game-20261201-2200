// state.js — the run's whole world in one plain object: the beds' soil, the seed packets, the crate,
// the chore count, the hand's cursor and the little effects list. One clear job: shape a fresh run.

import { CROPS, CROP_IDS, DAY_ACTIONS, SEASON, WATER_CAP } from './config.js';
import { buildWeather, refreshMarket } from './season.js';
import { makeRandom } from './season.js';

export function createBeds() {
  return Array.from({ length: 12 }, (_, index) => ({
    id: index,
    cropId: null,
    age: 0,
    moisture: 58,
    richness: 2,
    ripe: false,
    harvests: 0,
    plantedDay: 0,
    wateredToday: false,
  }));
}

export function createSeedBag() {
  return { radish: 4, mint: 1, carrot: 2, bean: 1, tomato: 1, pumpkin: 0 };
}

export function createHarvestCrate() {
  return Object.fromEntries(CROP_IDS.map((id) => [id, 0]));
}

export function createState(seed = 1) {
  const state = {
    seed,
    random: makeRandom(seed * 7919 + 13),
    day: 1,
    coins: SEASON.startCoins,
    water: WATER_CAP,
    actionsLeft: DAY_ACTIONS,
    phase: 'play',
    selected: 'radish',
    notes: false,
    beds: createBeds(),
    seeds: createSeedBag(),
    crate: createHarvestCrate(),
    variety: [],
    totalHarvest: 0,
    coinsToday: 0,
    harvestToday: 0,
    weather: buildWeather(seed),
    demand: [],
    prices: {},
    dayLog: { planted: 0, watered: 0, harvested: 0, earned: 0, grown: 0, wilted: 0 },
    summary: null,
    festival: null,
    log: [],
    toasts: [],
    fx: [],
    mouse: { x: 640, y: 360 },
    hoverBed: -1,
    hoverSeed: -1,
    hoverMarket: -1,
    waterPulse: 0,
    shake: { bed: -1, time: 0 },
    time: 0,
    hint: 0,
    cursorMode: 'can',
  };
  refreshMarket(state);
  return state;
}

/** A fresh run for "plant again": a new seed, so the weather and the market differ. */
export function restartState(state) {
  const next = createState((state.seed % 97) + 3);
  next.hint = 0;
  return next;
}

export function cropOf(bed) {
  return bed.cropId ? CROPS.find((crop) => crop.id === bed.cropId) : null;
}

/** The visible stage of a bed's crop, 0 seed to 4 ripe: the growth rule the artwork reads. */
export function stageOf(bed) {
  const crop = cropOf(bed);
  if (!crop) return -1;
  if (bed.ripe) return 4;
  const ratio = bed.age / Math.max(1, crop.days);
  if (ratio < 0.14) return 0;
  if (ratio < 0.42) return 1;
  if (ratio < 0.7) return 2;
  return 3;
}

export function stageName(bed) {
  const stage = stageOf(bed);
  return stage < 0 ? 'bare soil' : ['seed', 'sprout', 'leaf', 'flower', 'ripe'][stage];
}

export function addToast(state, text, tone = 'plain') {
  state.toasts.push({ text, tone, time: 0, life: 3.4 });
}

export function addFx(state, fx) {
  state.fx.push({ time: 0, life: 1, ...fx });
}

export function rememberCrop(state, cropId) {
  if (!state.variety.includes(cropId)) state.variety.push(cropId);
}
