// config.js — the fixed numbers of Mosslight Hollow: the bed grid, the six crops, the season,
// the drying rule and the palette every other module draws with. One clear job: data, no logic.

export const SEASON = {
  name: 'Emberfall',
  subtitle: 'the season of long shadows',
  days: 21,
  weeks: 3,
  festivalDay: 21,
  startCoins: 6,
};

export const VIEW = { width: 1280, height: 720 };

export const PALETTE = {
  ink: '#2b2117',
  inkSoft: '#5b4a38',
  paper: '#f8eed9',
  paperDeep: '#eddfc0',
  cream: '#fff9ec',
  moss: '#4c6b45',
  mossDeep: '#31492f',
  mossLight: '#82a166',
  grass: '#5a7549',
  grassDeep: '#49623c',
  grassLight: '#6d8a58',
  soil: '#6f4c31',
  soilDark: '#4a2f1f',
  soilWet: '#3d2517',
  wood: '#a9794c',
  woodDark: '#755031',
  woodLight: '#c79a6b',
  terracotta: '#bd6641',
  gold: '#e9b357',
  goldDeep: '#c58f36',
  coral: '#e05f4c',
  sky: '#d9e7cf',
  water: '#7cbccd',
  waterDeep: '#4c93a8',
  night: '#20302f',
  shadow: 'rgba(36, 27, 18, 0.22)',
  highlight: 'rgba(255, 248, 228, 0.55)',
};

export const DAY_ACTIONS = 9;
export const WATER_CAP = 6;
export const DRY_PER_DAY = 26;
export const REFILL_COST = 2;
export const FESTIVAL_VARIETY_BONUS = 30;
export const FESTIVAL_CROP_BONUS = 8;

// The garden's twelve beds: four across, three down, each one crop and its own soil.
export const BED = {
  cols: 4,
  rows: 3,
  x: 34,
  y: 130,
  w: 212,
  h: 138,
  gapX: 20,
  gapY: 20,
};

export function bedRect(index) {
  const col = index % BED.cols;
  const row = Math.floor(index / BED.cols);
  return {
    x: BED.x + col * (BED.w + BED.gapX),
    y: BED.y + row * (BED.h + BED.gapY),
    w: BED.w,
    h: BED.h,
  };
}

export const LAYOUT = {
  header: { x: 20, y: 8, w: 1240, h: 48 },
  calendar: { x: 20, y: 62, w: 1240, h: 50 },
  garden: { x: 20, y: 120, w: 928, h: 466 },
  almanac: { x: 958, y: 120, w: 302, h: 466 },
  hotbar: { x: 20, y: 594, w: 1240, h: 118 },
  seedCard: { x: 36, y: 612, w: 128, h: 84, step: 140 },
  crate: { x: 886, y: 604, w: 356, h: 100 },
};

// Six crops, each with its own clock, thirst and price. Root crops hide their harvest under the
// soil; moonmint and beans come back after cutting, which is the slow gardener's friend.
export const CROPS = [
  {
    id: 'radish',
    name: 'Ember Radish',
    pack: 'RAD',
    days: 2,
    seedCost: 1,
    price: 5,
    waterNeed: 25,
    perennial: false,
    regrow: 0,
    blurb: 'Two days from seed to a peppery red bulb. The quick coin of early Emberfall.',
    art: { leaf: 'brassica', fruit: 'root', leafColor: '#6f9a4e', leafDark: '#4d7438', fruitColor: '#d8544a', fruitLight: '#f28b73', scale: 0.72 },
  },
  {
    id: 'mint',
    name: 'Moonmint',
    pack: 'MNT',
    days: 3,
    seedCost: 2,
    price: 8,
    waterNeed: 20,
    perennial: true,
    regrow: 2,
    blurb: 'A pale herb that regrows after every cutting. Thrifty, and the festival loves it.',
    art: { leaf: 'sprig', fruit: 'sprig', leafColor: '#8fc3a0', leafDark: '#5f9678', fruitColor: '#d9f0dd', fruitLight: '#f4fbf0', scale: 0.78 },
  },
  {
    id: 'carrot',
    name: 'Sunspire Carrot',
    pack: 'CAR',
    days: 4,
    seedCost: 2,
    price: 10,
    waterNeed: 30,
    perennial: false,
    regrow: 0,
    blurb: 'A dependable orange root. Thirsty on the third day, generous on the fourth.',
    art: { leaf: 'fern', fruit: 'root', leafColor: '#7fa556', leafDark: '#557a3c', fruitColor: '#e78a3c', fruitLight: '#f6b36b', scale: 0.9 },
  },
  {
    id: 'bean',
    name: 'Skyclimber Bean',
    pack: 'BEN',
    days: 5,
    seedCost: 3,
    price: 14,
    waterNeed: 35,
    perennial: true,
    regrow: 3,
    blurb: 'Climbs its pole and keeps bearing pods. Leave it standing and it pays again.',
    art: { leaf: 'pod', fruit: 'pod', leafColor: '#7ea85c', leafDark: '#577c40', fruitColor: '#9cc46a', fruitLight: '#cbe29b', scale: 1.0 },
  },
  {
    id: 'tomato',
    name: 'Honeyglass Tomato',
    pack: 'TOM',
    days: 6,
    seedCost: 4,
    price: 21,
    waterNeed: 45,
    perennial: false,
    regrow: 0,
    blurb: 'Slow, thirsty, and worth it: the sweetest fruit in the hollow when it ripens.',
    art: { leaf: 'broad', fruit: 'sphere', leafColor: '#69874b', leafDark: '#47653a', fruitColor: '#dd5f3f', fruitLight: '#f39a63', scale: 1.05 },
  },
  {
    id: 'pumpkin',
    name: 'Lantern Pumpkin',
    pack: 'PMK',
    days: 9,
    seedCost: 7,
    price: 46,
    waterNeed: 55,
    perennial: false,
    regrow: 0,
    blurb: 'Nine days of patience for the heaviest purse in the season. Plant it by day twelve.',
    art: { leaf: 'gourd', fruit: 'gourd', leafColor: '#5d8551', leafDark: '#3f6639', fruitColor: '#e8963f', fruitLight: '#f7bf6b', scale: 1.15 },
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((crop) => [crop.id, crop]));
export const CROP_IDS = CROPS.map((crop) => crop.id);

export const STAGE_NAMES = ['seed', 'sprout', 'leaf', 'flower', 'ripe'];

// The four tools the day is spent on; the hotbar shows the two that hold charges.
export const TOOL = {
  plant: { label: 'Plant', cost: 1 },
  water: { label: 'Water', cost: 1 },
  harvest: { label: 'Harvest', cost: 1 },
  refill: { label: 'Fill can', cost: REFILL_COST },
};
