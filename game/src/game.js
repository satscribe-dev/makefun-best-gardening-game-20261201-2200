// GOLDENROW GARDEN — game state + rules. One job: the simulation.
// Rendering lives in render.js; input in input.js; audio in audio.js.
import {
  VIEW, SEASONS, DAYS_PER_SEASON, CROPS, CROP_BY_ID, TOOLS,
  SHOP_ITEMS, START_COINS, CAN_CAPACITY, CAN_CAPACITY_BIG, WATER_AMOUNT,
  MOISTURE_DECAY, MOISTURE_DECAY_HEAT, WEED_CHANCE, PEST_CHANCE, LAYOUT,
} from './config.js';
import { makeRng, range, pick, chance } from './random.js';
import { Sfx } from './audio.js';
import { Input } from './input.js';
import { Renderer } from './render.js';

const OBJECTIVES = [
  { type: 'harvest', target: 2, reward: 25 },
  { type: 'harvest', target: 3, reward: 40 },
  { type: 'earn', target: 80, reward: 30 },
  { type: 'earn', target: 120, reward: 45 },
  { type: 'plant', target: 3, reward: 20 },
  { type: 'water', target: 4, reward: 20 },
];

function emptyBed() {
  return { tilled: false, crop: null, growth: 0, moisture: 0, fert: false, weed: false, pest: false, sprinkler: false };
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.renderer = new Renderer(this.ctx);
    this.input = new Input(canvas);
    this.sfx = new Sfx();
    this.shotMode = false;
    this.time = 0;
    this.best = 0;
    this.reset();
  }

  reset(seed) {
    this.rng = makeRng(seed ?? (Math.random() * 1e9) | 0);
    this.state = 'title'; // title | playing | paused | shop | dayend | seasonend
    this.day = 1;
    this.seasonIdx = 0;
    this.seasonDay = 1;
    this.coins = START_COINS;
    this.seeds = { radish: 3, lettuce: 2 };
    this.harvest = {};
    this.beds = Array.from({ length: 6 }, emptyBed);
    this.tool = 'hoe';
    this.selectedSeed = 'radish';
    this.can = CAN_CAPACITY;
    this.canCap = CAN_CAPACITY;
    this.fertStock = 0;
    this.sprinklersOwned = 0;
    this.bigCanOwned = false;
    this.weather = 'Sunny';
    this.forecast = 'Sunny';
    this.market = {};
    for (const c of CROPS) this.market[c.id] = 1;
    this.objective = null;
    this.objProgress = 0;
    this.stats = { earned: 0, harvested: 0, planted: 0, watered: 0, sold: 0 };
    this.seasonStats = { earned: 0, harvested: 0 };
    this.daySummary = null;
    this.seasonSummary = null;
    this.particles = [];
    this.floaters = [];
    this.coinPopT = 0;
    this.rollWeather();
    this.rollMarket();
    this.rollObjective();
  }

  season() { return SEASONS[this.seasonIdx]; }
  seasonDayLabel() { return `Day ${this.day} · ${this.season()} ${this.seasonDay}/${DAYS_PER_SEASON}`; }

  rollWeather() {
    const r = this.rng();
    this.weather = r < 0.45 ? 'Sunny' : r < 0.7 ? 'Cloudy' : r < 0.9 ? 'Rain' : 'Heatwave';
    const f = this.rng();
    this.forecast = f < 0.45 ? 'Sunny' : f < 0.7 ? 'Cloudy' : f < 0.9 ? 'Rain' : 'Heatwave';
    if (this.weather === 'Rain') for (const b of this.beds) b.moisture = 100;
  }
  rollMarket() {
    for (const c of CROPS) this.market[c.id] = Math.round(range(this.rng, 0.7, 1.4) * 100) / 100;
  }
  rollObjective() {
    const o = pick(this.rng, OBJECTIVES);
    this.objective = { ...o };
    this.objProgress = 0;
  }
  objectiveText() {
    const o = this.objective;
    if (!o) return '';
    const verb = o.type === 'harvest' ? 'Harvest' : o.type === 'earn' ? 'Earn' : o.type === 'plant' ? 'Plant' : 'Water';
    const unit = o.type === 'earn' ? 'coins' : o.type === 'harvest' ? 'crops' : o.type === 'plant' ? 'seeds' : 'beds';
    return `${verb} ${o.target} ${unit} · +${o.reward} coins`;
  }
  bumpObjective(type, n = 1) {
    if (!this.objective || this.objective.done || this.objective.type !== type) return;
    this.objProgress += n;
    if (this.objProgress >= this.objective.target) {
      this.objective.done = true;
      this.coins += this.objective.reward;
      this.stats.earned += this.objective.reward;
      this.floaters.push({ x: VIEW.w / 2, y: 200, text: `QUEST DONE +${this.objective.reward} COINS!`, color: '#f5b81e', life: 1.6, size: 22 });
      this.sfx.coin();
    }
  }

  // --- geometry ------------------------------------------------------------
  bedRect(i) {
    const L = LAYOUT.beds;
    const col = i % L.cols, row = Math.floor(i / L.cols);
    return { x: L.x0 + col * (L.w + L.gapX), y: L.y0 + row * (L.h + L.gapY), w: L.w, h: L.h };
  }
  bedAt(x, y) {
    for (let i = 0; i < 6; i++) {
      const r = this.bedRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  }
  bedCenter(i) {
    const r = this.bedRect(i);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }

  // --- particles / floaters --------------------------------------------------
  burst(x, y, color, n, speed = 120, life = 0.6, size = 3) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, maxLife: life, size: size * (0.6 + Math.random() * 0.8), color });
    }
  }
  floater(x, y, text, color, size = 16) {
    this.floaters.push({ x, y, text, color, life: 1.2, size });
  }

  // --- tools -----------------------------------------------------------------
  applyToolOnBed(i) {
    const b = this.beds[i];
    const c = this.bedCenter(i);
    switch (this.tool) {
      case 'hoe':
        if (b.tilled || b.crop) { this.sfx.error(); return; }
        b.tilled = true; b.moisture = 30;
        this.sfx.till();
        this.burst(c.x, c.y + 40, '#8a5f3c', 8, 100, 0.5, 3);
        break;
      case 'seed': this.plantSeed(i); break;
      case 'can': this.waterBed(i); break;
      case 'trowel':
        if (!b.weed) { this.sfx.error(); return; }
        b.weed = false; this.sfx.weed();
        this.burst(c.x, c.y, '#7cc24f', 8, 100, 0.5, 3);
        this.floater(c.x, c.y - 30, 'WEED CLEARED', '#7cc24f');
        break;
      case 'net':
        if (!b.pest) { this.sfx.error(); return; }
        b.pest = false; this.sfx.weed();
        this.burst(c.x, c.y, '#e2546a', 8, 100, 0.5, 3);
        this.floater(c.x, c.y - 30, 'PEST CLEARED', '#e2546a');
        break;
      case 'basket': this.harvestBed(i); break;
    }
  }
  plantSeed(i) {
    const b = this.beds[i];
    const c = this.bedCenter(i);
    if (!b.tilled || b.crop) { this.sfx.error(); return; }
    const id = this.selectedSeed;
    if ((this.seeds[id] ?? 0) <= 0) {
      this.floater(c.x, c.y - 30, 'NO SEEDS — BUY MORE (B)', '#d94f3d');
      this.sfx.error();
      return;
    }
    this.seeds[id] -= 1;
    b.crop = id; b.growth = 0;
    if (this.fertStock > 0) { this.fertStock -= 1; b.fert = true; }
    this.stats.planted += 1;
    this.bumpObjective('plant');
    this.sfx.plant();
    this.burst(c.x, c.y, '#7cc24f', 10, 110, 0.5, 3);
  }
  waterBed(i) {
    const b = this.beds[i];
    const c = this.bedCenter(i);
    if (!b.tilled) { this.sfx.error(); return; }
    if (this.can <= 0) {
      this.floater(c.x, c.y - 30, 'CAN EMPTY — REFILL AT THE WELL', '#4a90d9');
      this.sfx.error();
      return;
    }
    this.can -= 1;
    b.moisture = Math.min(100, b.moisture + WATER_AMOUNT);
    this.stats.watered += 1;
    this.bumpObjective('water');
    this.sfx.water();
    this.burst(c.x, c.y - 10, '#4a90d9', 12, 130, 0.6, 3);
  }
  harvestBed(i) {
    const b = this.beds[i];
    const c = this.bedCenter(i);
    if (!b.crop) { this.sfx.error(); return; }
    const crop = CROP_BY_ID[b.crop];
    if (b.growth < crop.days) {
      this.floater(c.x, c.y - 30, 'NOT RIPE YET', '#d94f3d');
      this.sfx.error();
      return;
    }
    // Yield: favored season = 2 units, otherwise 1 (out-of-season planting
    // pays less because it never earns the bonus).
    const favored = crop.season === this.seasonIdx;
    const units = favored ? 2 : 1;
    this.harvest[b.crop] = (this.harvest[b.crop] ?? 0) + units;
    this.stats.harvested += units;
    this.seasonStats.harvested += units;
    this.bumpObjective('harvest', units);
    this.sfx.harvest();
    this.burst(c.x, c.y, crop.fruit, 16, 160, 0.7, 4);
    this.burst(c.x, c.y, '#ffd76a', 8, 120, 0.5, 3);
    this.floater(c.x, c.y - 40, `+${units} ${crop.name.toUpperCase()}`, crop.fruit, 18);
    b.crop = null; b.growth = 0; b.fert = false; b.moisture = Math.max(0, b.moisture - 20);
  }

  // --- economy ---------------------------------------------------------------
  sellPrice(id) {
    const crop = CROP_BY_ID[id];
    return Math.max(1, Math.round(crop.sell * this.market[id]));
  }
  sellCrop(id) {
    const n = this.harvest[id] ?? 0;
    if (n <= 0) { this.sfx.error(); return; }
    const total = n * this.sellPrice(id);
    this.harvest[id] = 0;
    this.coins += total;
    this.stats.earned += total;
    this.stats.sold += n;
    this.seasonStats.earned += total;
    this.bumpObjective('earn', total);
    this.coinPopT = 0.25;
    this.sfx.coin();
    this.floater(VIEW.w - 140, 40, `+${total} COINS`, '#f5b81e', 20);
  }
  sellAll() {
    let total = 0, count = 0;
    for (const id of Object.keys(this.harvest)) {
      const n = this.harvest[id];
      if (n > 0) { total += n * this.sellPrice(id); count += n; this.harvest[id] = 0; }
    }
    if (count === 0) { this.sfx.error(); return; }
    this.coins += total;
    this.stats.earned += total;
    this.stats.sold += count;
    this.seasonStats.earned += total;
    this.bumpObjective('earn', total);
    this.coinPopT = 0.25;
    this.sfx.coin();
    this.floater(VIEW.w - 140, 40, `SOLD ${count} FOR +${total}`, '#f5b81e', 20);
  }
  buySeed(id) {
    const crop = CROP_BY_ID[id];
    if (this.coins < crop.seed) { this.sfx.error(); return false; }
    this.coins -= crop.seed;
    this.seeds[id] = (this.seeds[id] ?? 0) + 1;
    this.sfx.coin();
    return true;
  }
  buyItem(id) {
    const item = SHOP_ITEMS.find((s) => s.id === id);
    if (!item) return false;
    if (id === 'bigcan' && this.bigCanOwned) { this.sfx.error(); return false; }
    if (this.coins < item.price) { this.sfx.error(); return false; }
    this.coins -= item.price;
    if (id === 'fert3') this.fertStock += 3;
    if (id === 'bigcan') { this.bigCanOwned = true; this.canCap = CAN_CAPACITY_BIG; this.can = CAN_CAPACITY_BIG; }
    if (id === 'sprinkler') {
      const bed = this.beds.find((b) => !b.sprinkler);
      if (!bed) { this.coins += item.price; this.sfx.error(); return false; }
      bed.sprinkler = true;
      this.sprinklersOwned += 1;
    }
    this.sfx.coin();
    return true;
  }
  refillCan() {
    if (this.can >= this.canCap) return;
    this.can = this.canCap;
    this.sfx.water();
  }

  // --- day cycle ---------------------------------------------------------------
  endDay() {
    const events = [];
    let grown = 0;
    for (const b of this.beds) {
      if (!b.crop) continue;
      const crop = CROP_BY_ID[b.crop];
      if (b.weed) { events.push('Weeds choked a crop'); continue; }
      let gain = 0;
      if (b.moisture >= 30) gain = 1;
      if (b.fert) gain += 1;
      if (this.seasonIdx === 3) gain *= 0.5; // winter: slow growth
      if (b.pest) gain = Math.max(0, gain - 1);
      if (gain > 0) { b.growth = Math.min(crop.days, b.growth + gain); grown += 1; }
      // moisture decay uses TODAY's weather
      const decay = this.weather === 'Heatwave' ? MOISTURE_DECAY_HEAT : MOISTURE_DECAY;
      b.moisture = Math.max(0, b.moisture - decay);
      if (b.sprinkler) b.moisture = 100;
    }
    // overnight weeds & pests
    for (let i = 0; i < 6; i++) {
      const b = this.beds[i];
      if ((b.tilled || b.crop) && !b.weed && chance(this.rng, WEED_CHANCE)) { b.weed = true; events.push(`Weeds sprouted in Bed ${i + 1}`); }
      if (b.crop && !b.pest && chance(this.rng, PEST_CHANCE)) { b.pest = true; events.push(`Aphids on Bed ${i + 1}!`); }
    }
    const prevWeather = this.weather;
    this.day += 1;
    this.seasonDay += 1;
    const seasonEnded = this.seasonDay > DAYS_PER_SEASON;
    if (seasonEnded) { this.seasonDay = 1; this.seasonIdx = (this.seasonIdx + 1) % 4; }
    this.rollWeather();
    this.rollMarket();
    const objDone = this.objective?.done;
    this.rollObjective();
    this.can = this.canCap;
    this.daySummary = {
      day: this.day - 1, season: SEASONS[(this.seasonIdx + (seasonEnded ? 3 : 0)) % 4],
      weather: prevWeather, grown, events: events.slice(0, 4),
      earned: this.stats.earned, harvested: this.stats.harvested,
      planted: this.stats.planted, sold: this.stats.sold, objDone,
    };
    if (seasonEnded) {
      this.seasonSummary = {
        season: this.daySummary.season, earned: this.seasonStats.earned,
        harvested: this.seasonStats.harvested, next: this.season(),
      };
      this.seasonStats = { earned: 0, harvested: 0 };
      this.state = 'seasonend';
    } else {
      this.state = 'dayend';
    }
    this.stats = { earned: 0, harvested: 0, planted: 0, watered: 0, sold: 0 };
    this.best = Math.max(this.best, this.coins);
    this.sfx.dayEnd();
  }

  // --- input -------------------------------------------------------------------
  handleKeys() {
    const p = this.input.pressed;
    if (p['m'] || p['M']) { this.sfx.muted = !this.sfx.muted; }
    if (this.state === 'title') {
      if (p['Enter'] || p[' ']) { this.sfx.ensure(); this.state = 'playing'; this.sfx.click(); }
      return;
    }
    if (this.state === 'dayend' || this.state === 'seasonend') {
      if (p['Enter'] || p[' ']) { this.state = 'playing'; this.sfx.click(); }
      return;
    }
    if (p['Escape'] || p['p'] || p['P']) {
      if (this.state === 'playing') { this.state = 'paused'; this.sfx.click(); }
      else if (this.state === 'paused') { this.state = 'playing'; this.sfx.click(); }
      else if (this.state === 'shop') { this.state = 'playing'; this.sfx.click(); }
      return;
    }
    if (this.state === 'paused') {
      if (p['r'] || p['R']) { this.reset(); }
      return;
    }
    if (this.state === 'shop') {
      if (p['b'] || p['B']) { this.state = 'playing'; this.sfx.click(); }
      return;
    }
    if (this.state !== 'playing') return;
    // tool hotkeys
    for (const t of TOOLS) {
      if (p[t.key]) { this.tool = t.id; this.sfx.ensure(); this.sfx.click(); }
    }
    if (p['q'] || p['Q']) {
      const i = CROPS.findIndex((c) => c.id === this.selectedSeed);
      this.selectedSeed = CROPS[(i + 1) % CROPS.length].id;
      this.sfx.click();
    }
    if (p['b'] || p['B']) { this.state = 'shop'; this.sfx.click(); }
    if (p['Enter']) { this.endDay(); }
  }

  handleClick() {
    const inp = this.input;
    if (!inp.clicked) return;
    this.sfx.ensure();
    const { clickX: x, clickY: y } = inp;
    if (this.state === 'title') { this.state = 'playing'; this.sfx.click(); return; }
    if (this.state === 'dayend' || this.state === 'seasonend') {
      if (inp.hit(VIEW.w / 2 - 110, 560, 220, 54)) { this.state = 'playing'; this.sfx.click(); }
      return;
    }
    if (this.state === 'paused') {
      if (inp.hit(490, 330, 300, 48)) { this.state = 'playing'; this.sfx.click(); }
      else if (inp.hit(490, 390, 300, 48)) { this.reset(); }
      return;
    }
    if (this.state === 'shop') {
      this.handleShopClick(x, y);
      return;
    }
    if (this.state !== 'playing') return;
    // tool belt
    for (let i = 0; i < TOOLS.length; i++) {
      const tx = 208 + i * 106;
      if (inp.hit(tx, 648, 96, 64)) { this.tool = TOOLS[i].id; this.sfx.click(); return; }
    }
    // seed panel: click a seed row to select it (rows drawn at y=144+i*62)
    for (let i = 0; i < CROPS.length; i++) {
      const ry = 144 + i * 62;
      if (inp.hit(14, ry, 172, 56) && (this.seeds[CROPS[i].id] ?? 0) > 0) {
        this.selectedSeed = CROPS[i].id;
        this.tool = 'seed';
        this.sfx.click();
        return;
      }
    }
    // harvest panel: click a row to sell that crop (rows drawn at y=144+row*44)
    let row = 0;
    for (const id of Object.keys(this.harvest)) {
      if ((this.harvest[id] ?? 0) <= 0) continue;
      const ry = 144 + row * 44;
      if (inp.hit(1094, ry, 172, 38)) { this.sellCrop(id); return; }
      row += 1;
    }
    if (inp.hit(1094, 576, 172, 40)) { this.sellAll(); return; }
    // well = refill can
    if (inp.hit(LAYOUT.well.x, LAYOUT.well.y, LAYOUT.well.w, LAYOUT.well.h)) { this.refillCan(); return; }
    if (inp.hit(LAYOUT.endDayBtn.x, LAYOUT.endDayBtn.y, LAYOUT.endDayBtn.w, LAYOUT.endDayBtn.h)) { this.endDay(); return; }
    if (inp.hit(LAYOUT.shopBtn.x, LAYOUT.shopBtn.y, LAYOUT.shopBtn.w, LAYOUT.shopBtn.h)) { this.state = 'shop'; this.sfx.click(); return; }
    // beds
    const bi = this.bedAt(x, y);
    if (bi >= 0) { this.applyToolOnBed(bi); }
  }

  handleShopClick(x, y) {
    const inp = this.input;
    if (inp.hit(1050, 96, 120, 44)) { this.state = 'playing'; this.sfx.click(); return; }
    // seed rows (drawn x 700-1120)
    for (let i = 0; i < CROPS.length; i++) {
      const ry = 190 + i * 52;
      if (inp.hit(700, ry, 420, 44)) { this.buySeed(CROPS[i].id); return; }
    }
    // upgrade items
    for (let i = 0; i < SHOP_ITEMS.length; i++) {
      const ry = 190 + i * 52;
      if (inp.hit(180, ry, 260, 44)) { this.buyItem(SHOP_ITEMS[i].id); return; }
    }
  }

  // --- frame -------------------------------------------------------------------
  update(dt) {
    this.time += dt;
    for (const pt of this.particles) {
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.vx *= 0.98; pt.vy *= 0.98;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const f of this.floaters) { f.y -= 34 * dt; f.life -= dt; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    if (this.coinPopT > 0) this.coinPopT = Math.max(0, this.coinPopT - dt);
  }

  render() {
    this.renderer.draw(this, this.time);
  }
}
