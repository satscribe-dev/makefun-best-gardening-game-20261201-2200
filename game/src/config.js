// GOLDENROW GARDEN — config. One job: every tunable number in one place.
// Warm palette, 7 crops on different payoff schedules, 4 seasons.
export const VIEW = { w: 1280, h: 720 };

// Canvas renders at 2x and is scaled down (supersampling, like arcade iter-3).
export const SCALE = 2;

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 7;
export const WEATHERS = ['Sunny', 'Cloudy', 'Rain', 'Heatwave'];

// Crop: days to mature, seed price, base sell value, favored season, colors.
// Payoff ladder: radish 1 day / 14 coins vs pumpkin 4 days / 80 coins.
export const CROPS = [
  { id: 'radish', name: 'Radish', days: 1, seed: 6, sell: 14, season: 0, leaf: '#5da24a', fruit: '#e2546a', shape: 'round' },
  { id: 'lettuce', name: 'Lettuce', days: 1, seed: 8, sell: 18, season: 0, leaf: '#7cc24f', fruit: '#a8d94e', shape: 'leafy' },
  { id: 'carrot', name: 'Carrot', days: 2, seed: 10, sell: 26, season: 2, leaf: '#4c9a44', fruit: '#f28c2e', shape: 'root' },
  { id: 'tomato', name: 'Tomato', days: 2, seed: 14, sell: 34, season: 1, leaf: '#3f8f3a', fruit: '#e23b2e', shape: 'round' },
  { id: 'corn', name: 'Corn', days: 3, seed: 18, sell: 48, season: 1, leaf: '#6fb53f', fruit: '#f5d020', shape: 'tall' },
  { id: 'strawberry', name: 'Strawberry', days: 3, seed: 22, sell: 60, season: 1, leaf: '#4c9a44', fruit: '#ef2d5e', shape: 'berry' },
  { id: 'pumpkin', name: 'Pumpkin', days: 4, seed: 26, sell: 80, season: 2, leaf: '#5da24a', fruit: '#f08c1e', shape: 'round' },
];
export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Tools: keys 1-6. Watering can has a capacity; the rest are unlimited.
export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', desc: 'Till a bed' },
  { id: 'seed', name: 'Seeds', key: '2', desc: 'Plant selected seed' },
  { id: 'can', name: 'Watering Can', key: '3', desc: 'Water a bed (+40 moisture)' },
  { id: 'trowel', name: 'Trowel', key: '4', desc: 'Pull weeds' },
  { id: 'net', name: 'Bug Net', key: '5', desc: 'Clear pests' },
  { id: 'basket', name: 'Basket', key: '6', desc: 'Harvest ripe crops' },
];

// Shop: seeds are priced from CROPS; these are the tool/upgrade items.
export const SHOP_ITEMS = [
  { id: 'fert3', name: 'Fertilizer x3', price: 45, desc: 'Next 3 plantings grow +1/day' },
  { id: 'bigcan', name: 'Big Watering Can', price: 120, desc: 'Can capacity 8 -> 14' },
  { id: 'sprinkler', name: 'Sprinkler', price: 160, desc: 'One bed auto-watered each morning' },
];

export const START_COINS = 60;
export const CAN_CAPACITY = 8;
export const CAN_CAPACITY_BIG = 14;
export const WATER_AMOUNT = 40;
export const MOISTURE_DECAY = 35;
export const MOISTURE_DECAY_HEAT = 60;
export const WEED_CHANCE = 0.25;
export const PEST_CHANCE = 0.15;

// Layout (1280x720 logical).
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 52 },
  calendar: { x: 0, y: 52, w: 1280, h: 26 },
  leftPanel: { x: 8, y: 88, w: 184, h: 540 },
  rightPanel: { x: 1088, y: 88, w: 184, h: 540 },
  beds: { x0: 208, y0: 100, cols: 3, rows: 2, w: 272, h: 236, gapX: 16, gapY: 16 },
  toolBelt: { x: 0, y: 640, w: 1280, h: 80 },
  well: { x: 1150, y: 648, w: 110, h: 64 }, // refill spot (click to refill can)
  endDayBtn: { x: 1010, y: 648, w: 128, h: 64 },
  shopBtn: { x: 880, y: 648, w: 118, h: 64 },
};

export const COLORS = {
  bg: '#1d2b1a',
  grass: '#6da34a',
  grassDark: '#5d8a3a',
  dirt: '#7a5230',
  soil: '#5a3d24',
  soilLight: '#6b4a2f',
  panel: '#fff8e7',
  panelDark: '#f3e5c3',
  ink: '#3a2a18',
  inkSoft: '#6b5636',
  green: '#4c8a3f',
  greenDark: '#2f5c28',
  gold: '#f5b81e',
  goldSoft: '#ffd76a',
  red: '#d94f3d',
  blue: '#4a90d9',
  white: '#ffffff',
  dim: 'rgba(255,248,231,0.55)',
};
