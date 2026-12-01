// season.js — Emberfall's weather, its day-to-day market and the festival tally. One clear job:
// the calendar's rules, computed from the run's seed so every scene and every screenshot repeats.

import { CROPS, CROP_BY_ID, CROP_IDS, SEASON, FESTIVAL_VARIETY_BONUS, FESTIVAL_CROP_BONUS } from './config.js';

/** The festival's tally: coins, the crops the hollow saw, and the beds still bearing at dusk. */
export function scoreFestival(state) {
  const variety = state.variety.slice();
  const ripeBeds = state.beds.filter((bed) => bed.cropId && bed.ripe).length;
  const varietyBonus = variety.length * FESTIVAL_VARIETY_BONUS;
  const cropBonus = variety.length * FESTIVAL_CROP_BONUS;
  const bedBonus = ripeBeds * 6;
  const total = state.coins + varietyBonus + cropBonus + bedBonus;
  const title =
    total >= 1000 ? 'Keeper of the Hollow' : total >= 700 ? 'Seasoned Gardener' : total >= 400 ? 'Steady Hand' : 'First-Year Tender';
  return {
    coins: state.coins,
    variety,
    varietyBonus,
    cropBonus,
    ripeBeds,
    bedBonus,
    total,
    title,
  };
}

/** A small deterministic generator, so a seed always gives the same season. */
export function makeRandom(seed) {
  let a = (seed >>> 0) || 1;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One forecast per day: rain on about a quarter of them, never on festival day, never twice running. */
export function buildWeather(seed) {
  const random = makeRandom(seed);
  const days = [];
  let lastRain = 0;
  for (let day = 1; day <= SEASON.days; day += 1) {
    const festival = day === SEASON.festivalDay;
    const wantRain = day > 3 && day - lastRain >= 3 && random() < 0.26 && !festival;
    const kind = wantRain ? 'rain' : 'sun';
    if (kind === 'rain') lastRain = day;
    days.push(kind);
  }
  return days;
}

/** The two crops the hollow's market wants today; they pay double while the mood lasts. */
export function demandForDay(day) {
  const first = CROPS[(day * 2 + 1) % CROPS.length].id;
  let second = CROPS[(day * 2 + 4) % CROPS.length].id;
  if (second === first) second = CROPS[(CROPS.indexOf(CROP_BY_ID[first]) + 2) % CROPS.length].id;
  return [first, second];
}

/** Today's price for one crop: its base, doubled when in demand, nudged a little by the market. */
export function priceOf(day, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return 0;
  const demand = demandForDay(day);
  const wobble = 1 + ((((day * 7 + CROP_IDS.indexOf(crop.id) * 13) % 5) - 2) * 0.04);
  const mood = demand.includes(crop.id) ? 2 : 1;
  return Math.max(1, Math.round(crop.price * wobble * mood));
}

export function refreshMarket(state) {
  state.demand = demandForDay(state.day);
  state.prices = Object.fromEntries(CROP_IDS.map((id) => [id, priceOf(state.day, id)]));
}

/** The seven-day strip's labels: the day's name in the hollow's own week. */
export const DAY_NAMES = ['Mossday', 'Ferniday', 'Stoneday', 'Reedday', 'Emberday', 'Moonday', 'Festival'];
