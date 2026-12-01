// ui.js — where the pointer is, in the language of the screen: which bed, which packet, which button.
// One clear job: hit-testing the drawn layout, never drawing and never mutating the run.

import { CROPS, LAYOUT, bedRect } from './config.js';

export function hitBed(x, y) {
  for (let index = 0; index < 12; index += 1) {
    const rect = bedRect(index);
    if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) return index;
  }
  return -1;
}

export function hitSeedCard(state, x, y) {
  const s = LAYOUT.seedCard;
  for (let index = 0; index < CROPS.length; index += 1) {
    const cardX = s.x + index * s.step;
    if (x >= cardX && x <= cardX + s.w && y >= s.y - 4 && y <= s.y + s.h) return index;
  }
  return -1;
}

/** The two buttons at the hotbar's right end. */
export function hitButton(x, y) {
  if (y < 662 || y > 692) return null;
  if (x >= 1004 && x <= 1112) return 'refill';
  if (x >= 1122 && x <= 1240) return 'sleep';
  return null;
}

/** The market rows in the almanac: a click chooses that crop's packet. */
export function hitMarketRow(x, y) {
  if (x < LAYOUT.almanac.x + 10 || x > LAYOUT.almanac.x + LAYOUT.almanac.w - 10) return -1;
  const mY = LAYOUT.almanac.y + 32 + 172;
  for (let index = 0; index < CROPS.length; index += 1) {
    const rowY = mY + 16 + index * 21;
    if (y >= rowY - 12 && y <= rowY + 5) return index;
  }
  return -1;
}
