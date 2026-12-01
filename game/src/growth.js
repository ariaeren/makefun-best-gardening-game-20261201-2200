// growth.js — one day's turn: the crops that drank grow a stage, the rest hold, the soil dries,
// an empty bed recovers, rain soaks everything at dawn, and the season's last dusk opens the festival.
// One clear job: the clock and its consequences.

import { CROPS, DRY_PER_DAY, SEASON } from './config.js';
import { refreshMarket, scoreFestival } from './season.js';
import { addToast } from './state.js';

export function weatherFor(state, day) {
  return state.weather[Math.min(Math.max(day, 1), SEASON.days) - 1] || 'sun';
}

/** End the day and move to the next dawn. Returns the night's little report. */
export function endDay(state) {
  const grown = [];
  const held = [];
  const rainNext = weatherFor(state, state.day + 1) === 'rain';

  for (const bed of state.beds) {
    const crop = CROPS.find((entry) => entry.id === bed.cropId);
    if (crop) {
      if (bed.moisture >= crop.waterNeed) {
        if (!bed.ripe) {
          bed.age += 1;
          if (bed.age >= crop.days) {
            bed.age = crop.days;
            bed.ripe = true;
            grown.push(crop.id);
          }
        }
      } else {
        held.push(crop.id);
      }
      bed.wateredToday = false;
    } else if (bed.richness < 3) {
      bed.richness += 1;
    }
  }

  for (const bed of state.beds) {
    if (rainNext) {
      bed.moisture = 100;
    } else {
      bed.moisture = Math.max(0, bed.moisture - DRY_PER_DAY);
    }
  }

  const summary = {
    day: state.day,
    next: state.day + 1,
    grown: grown.length,
    held: held.length,
    earned: state.coinsToday,
    harvested: state.harvestToday,
    rainNext,
    done: state.day >= SEASON.days,
  };
  state.summary = summary;
  state.phase = summary.done ? 'festival' : 'night';
  state.dayLog = { planted: 0, watered: 0, harvested: 0, earned: 0, grown: grown.length, wilted: held.length };

  if (summary.done) {
    state.festival = scoreFestival(state);
    return { grown, held, summary, festival: state.festival };
  }

  state.day += 1;
  state.actionsLeft = 9;
  state.coinsToday = 0;
  state.harvestToday = 0;
  refreshMarket(state);
  if (rainNext) addToast(state, 'Rain soaked every bed at dawn.', 'water');
  return { grown, held, summary, festival: null };
}

/** Dawn after the night card: the day's chores are back and the market has moved. */
export function startNextDay(state) {
  if (state.phase !== 'night') return;
  state.phase = 'play';
  state.summary = null;
}
