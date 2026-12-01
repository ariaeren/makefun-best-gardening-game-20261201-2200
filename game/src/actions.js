// actions.js — everything a hand can do in the garden: choose a packet, plant, water, cut a ripe
// crop, fill the can and close the day. One clear job: the rules of the four chores, with their cost.

import { CROP_BY_ID, CROPS, REFILL_COST, WATER_CAP, bedRect } from './config.js';
import { endDay } from './growth.js';
import { addFx, addToast, rememberCrop } from './state.js';

export function water(state, bed) {
  if (state.actionsLeft <= 0) {
    addToast(state, 'No chores left today. Close the day to rest.', 'warn');
    return { ok: false, sound: 'sad' };
  }
  if (state.water <= 0) {
    addToast(state, 'The can is dry. Fill it at the barrel (R).', 'warn');
    return { ok: false, sound: 'sad' };
  }
  if (bed.moisture >= 99) {
    addToast(state, 'That bed is already soaked.', 'plain');
    return { ok: false, sound: 'sad' };
  }
  state.water -= 1;
  bed.moisture = Math.min(100, bed.moisture + 46);
  bed.wateredToday = true;
  spend(state, 1);
  state.dayLog.watered += 1;
  const rect = bedRect(bed.id);
  addFx(state, {
    kind: 'drops',
    x: rect.x + rect.w / 2 + 18,
    y: rect.y + rect.h / 2 - 10,
    color: '#8fd0dd',
    count: 12,
  });
  return { ok: true, sound: 'water' };
}

export function plant(state, bed, cropId) {
  cropId = cropId ?? state.selected;
  const crop = CROP_BY_ID[cropId];
  if (!crop) return { ok: false };
  if (bed.cropId) return { ok: false, sound: 'sad' };
  if (state.actionsLeft <= 0) {
    addToast(state, 'No chores left today. Close the day to rest.', 'warn');
    return { ok: false, sound: 'sad' };
  }
  if (state.seeds[cropId] <= 0) {
    if (state.coins < crop.seedCost) {
      addToast(state, `No ${crop.pack} seeds and no coin for a packet.`, 'warn');
      return { ok: false, sound: 'sad' };
    }
    state.coins -= crop.seedCost;
    state.seeds[cropId] += 1;
    addToast(state, `Bought a packet of ${crop.name} (${crop.seedCost}).`, 'coin');
  }
  state.seeds[cropId] -= 1;
  bed.cropId = cropId;
  bed.age = 0;
  bed.ripe = false;
  bed.plantedDay = state.day;
  bed.moisture = Math.max(bed.moisture, 42);
  spend(state, 1);
  state.dayLog.planted += 1;
  rememberCrop(state, cropId);
  const rect = bedRect(bed.id);
  addFx(state, { kind: 'dust', x: rect.x + rect.w / 2, y: rect.y + rect.h - 26, color: '#c9a271', count: 8 });
  addToast(state, `Planted ${crop.name} in bed ${bed.id + 1}.`, 'plant');
  return { ok: true, sound: 'plant' };
}

function spend(state, cost) {
  state.actionsLeft = Math.max(0, state.actionsLeft - cost);
}

export function selectSeed(state, cropId) {
  if (!CROP_BY_ID[cropId]) return { ok: false };
  state.selected = cropId;
  return { ok: true, sound: 'click' };
}

/** A click on the seed bar: select it, or restock one packet for its price when the bag is empty. */
export function choosePacket(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return { ok: false };
  state.selected = cropId;
  if (state.seeds[cropId] > 0) return { ok: true, sound: 'click' };
  if (state.coins < crop.seedCost) {
    addToast(state, `A packet of ${crop.name} costs ${crop.seedCost} coins.`, 'warn');
    return { ok: false, sound: 'sad' };
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  addToast(state, `Bought a packet of ${crop.name} (${crop.seedCost}).`, 'coin');
  return { ok: true, sound: 'coin' };
}

export function harvest(state, bed) {
  const crop = CROPS.find((entry) => entry.id === bed.cropId);
  if (!crop) return { ok: false, sound: 'sad' };
  if (!bed.ripe) {
    addToast(state, `${crop.name}: ${crop.days - bed.age} more day${crop.days - bed.age === 1 ? '' : 's'} of growth.`, 'plain');
    return { ok: false, sound: 'sad' };
  }
  if (state.actionsLeft <= 0) {
    addToast(state, 'No chores left today. Close the day to rest.', 'warn');
    return { ok: false, sound: 'sad' };
  }
  const value = Math.round(state.prices[crop.id] * (1 + 0.15 * (bed.richness - 1)));
  state.coins += value;
  state.coinsToday += value;
  state.crate[crop.id] += 1;
  state.totalHarvest += 1;
  state.harvestToday += 1;
  state.dayLog.harvested += 1;
  state.dayLog.earned += value;
  rememberCrop(state, crop.id);
  bed.harvests += 1;
  if (crop.perennial) {
    bed.age = Math.max(0, crop.days - crop.regrow);
    bed.ripe = false;
  } else {
    bed.cropId = null;
    bed.age = 0;
    bed.ripe = false;
  }
  spend(state, 1);
  const rect = bedRect(bed.id);
  addFx(state, {
    kind: 'sparkle',
    x: rect.x + rect.w / 2,
    y: rect.y + rect.h / 2,
    color: crop.art.fruitLight,
    count: 14,
  });
  addFx(state, { kind: 'float', x: rect.x + rect.w / 2, y: rect.y + 44, text: `+${value}`, color: '#f7d98a', life: 1.4 });
  state.shake = { bed: bed.id, time: 0.32 };
  addToast(state, `Cut ${crop.name} for ${value} coins.`, 'coin');
  return { ok: true, sound: 'harvest', value };
}

export function refill(state) {
  if (state.water >= WATER_CAP) {
    addToast(state, 'The can is already full.', 'plain');
    return { ok: false, sound: 'sad' };
  }
  if (state.actionsLeft < REFILL_COST) {
    addToast(state, `Filling the can takes ${REFILL_COST} chores; too late in the day.`, 'warn');
    return { ok: false, sound: 'sad' };
  }
  spend(state, REFILL_COST);
  state.water = WATER_CAP;
  addFx(state, { kind: 'drops', x: 1024, y: 640, color: '#8fd0dd', count: 10 });
  return { ok: true, sound: 'water' };
}

/** The obvious action for a bed under the hand: sow a bare bed, cut a ripe crop, else water it. */
export function tendBed(state, bed) {
  if (!bed.cropId) return plant(state, bed);
  if (bed.ripe) return harvest(state, bed);
  return water(state, bed);
}

export function sleep(state) {
  if (state.phase !== 'play') return { ok: false };
  const report = endDay(state);
  return { ok: true, sound: 'night', report };
}


