// GOLDENROW GARDEN — renderer. One job: draw everything from game state.
// Logical space is 1280x720; the canvas is 2560x1440 (SCALE 2) and CSS shows
// it at 1280x720, so text and shapes stay crisp.
import { VIEW, SCALE, SEASONS, CROPS, CROP_BY_ID, TOOLS, SHOP_ITEMS, COLORS, LAYOUT } from './config.js';

const TAU = Math.PI * 2;
const FO = (s) => `900 ${s}px Orbitron, sans-serif`;
const FR = (s) => `700 ${s}px Rajdhani, sans-serif`;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const WEATHER_COLOR = { Sunny: '#f5b81e', Cloudy: '#b8c4cc', Rain: '#4a90d9', Heatwave: '#e2603a' };

export class Renderer {
  constructor(ctx) { this.ctx = ctx; }

  draw(game, time) {
    const ctx = this.ctx;
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.clearRect(0, 0, VIEW.w, VIEW.h);
    this.drawBackground(ctx, game, time);
    if (game.state === 'title') { this.drawTitle(ctx, game, time); return; }
    this.drawBeds(ctx, game, time);
    this.drawParticles(ctx, game);
    this.drawFloaters(ctx, game);
    this.drawHud(ctx, game, time);
    this.drawLeftPanel(ctx, game);
    this.drawRightPanel(ctx, game);
    this.drawToolBelt(ctx, game);
    if (game.tool === 'can' && game.state === 'playing') this.drawCanCursor(ctx, game);
    if (game.state === 'paused') this.drawPause(ctx, game);
    if (game.state === 'shop') this.drawShop(ctx, game);
    if (game.state === 'dayend') this.drawDayEnd(ctx, game);
    if (game.state === 'seasonend') this.drawSeasonEnd(ctx, game);
  }

  // --- background ------------------------------------------------------------
  drawBackground(ctx, game, time) {
    ctx.fillStyle = COLORS.grass;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    // mow stripes
    ctx.fillStyle = COLORS.grassDark;
    for (let i = 0; i < 6; i++) {
      if (i % 2 === 0) ctx.fillRect(0, 90 + i * 105, VIEW.w, 52);
    }
    // dirt path across the garden
    ctx.fillStyle = '#a9805a';
    ctx.fillRect(196, 88, 880, 540);
    ctx.fillStyle = '#96703f';
    for (let y = 100; y < 620; y += 46) ctx.fillRect(200, y, 872, 3);
    // decorative flowers / grass tufts (deterministic positions)
    for (let i = 0; i < 14; i++) {
      const x = 30 + ((i * 97) % 1240);
      const y = 96 + ((i * 173) % 520);
      if (x > 196 && x < 1080 && y > 88 && y < 628) continue;
      ctx.fillStyle = i % 3 === 0 ? '#f5d020' : i % 3 === 1 ? '#e2546a' : '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4c8a3f';
      ctx.fillRect(x - 1, y + 3, 2, 6);
    }
    // sun glow top-right
    const g = ctx.createRadialGradient(1180, 40, 10, 1180, 40, 120);
    g.addColorStop(0, 'rgba(255,220,120,0.5)');
    g.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(1060, 0, 220, 160);
  }

  // --- beds & plants -----------------------------------------------------------
  stageOf(bed) {
    if (!bed.crop) return -1;
    const crop = CROP_BY_ID[bed.crop];
    if (bed.growth >= crop.days) return 3;
    return Math.min(2, Math.floor((bed.growth / crop.days) * 3));
  }

  drawBeds(ctx, game, time) {
    for (let i = 0; i < 6; i++) {
      const b = game.beds[i];
      const r = game.bedRect(i);
      // soil
      ctx.fillStyle = b.tilled ? COLORS.soil : COLORS.soilLight;
      rr(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2; ctx.stroke();
      if (!b.tilled) {
        ctx.fillStyle = 'rgba(255,248,231,0.75)';
        ctx.font = FR(20); ctx.textAlign = 'center';
        ctx.fillText('UNTILLED — USE THE HOE (1)', r.x + r.w / 2, r.y + r.h / 2);
        ctx.font = FR(15); ctx.fillStyle = 'rgba(255,248,231,0.5)';
        ctx.fillText(`Bed ${i + 1}`, r.x + r.w / 2, r.y + r.h / 2 + 24);
      } else {
        // furrows
        ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 3;
        for (let f = 1; f <= 3; f++) {
          const y = r.y + (r.h / 4) * f;
          ctx.beginPath(); ctx.moveTo(r.x + 14, y); ctx.lineTo(r.x + r.w - 14, y); ctx.stroke();
        }
        if (b.crop) this.drawPlant(ctx, game, b, r, time);
        // moisture bar
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        rr(ctx, r.x + 14, r.y + r.h - 26, r.w - 28, 12, 6); ctx.fill();
        ctx.fillStyle = b.moisture >= 30 ? '#4a90d9' : '#d94f3d';
        const mw = (r.w - 28) * (b.moisture / 100);
        if (mw > 2) { rr(ctx, r.x + 14, r.y + r.h - 26, mw, 12, 6); ctx.fill(); }
        ctx.fillStyle = '#fff8e7'; ctx.font = FR(12); ctx.textAlign = 'left';
        ctx.fillText(b.moisture >= 30 ? 'moist' : 'DRY — water me!', r.x + 16, r.y + r.h - 30);
        if (b.fert) { ctx.fillStyle = COLORS.gold; ctx.font = FR(13); ctx.textAlign = 'right'; ctx.fillText('✦ FERT', r.x + r.w - 14, r.y + r.h - 30); }
        if (b.sprinkler) { ctx.fillStyle = '#7cc7ff'; ctx.font = FR(13); ctx.textAlign = 'right'; ctx.fillText('SPRINKLER', r.x + r.w - 14, r.y + 20); }
      }
      // weed / pest badges — top-right, stacked (never over the Bed label)
      const badgeX = r.x + r.w - 88;
      if (b.weed) {
        ctx.fillStyle = '#2f5c28';
        rr(ctx, badgeX, r.y + 8, 80, 24, 8); ctx.fill();
        ctx.fillStyle = '#b8e986'; ctx.font = FR(14); ctx.textAlign = 'center';
        ctx.fillText('WEEDS!', badgeX + 40, r.y + 25);
      }
      if (b.pest) {
        const py = b.weed ? r.y + 36 : r.y + 8;
        ctx.fillStyle = '#5c1a12';
        rr(ctx, badgeX, py, 80, 24, 8); ctx.fill();
        ctx.fillStyle = '#ff9d8a'; ctx.font = FR(14); ctx.textAlign = 'center';
        ctx.fillText('PESTS!', badgeX + 40, py + 17);
      }
      // bed label + ready glow
      const st = this.stageOf(b);
      if (st === 3) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 4);
        ctx.strokeStyle = `rgba(245,184,30,${0.5 + pulse * 0.5})`;
        ctx.lineWidth = 4;
        rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 16); ctx.stroke();
        ctx.fillStyle = COLORS.gold;
        rr(ctx, r.x + r.w / 2 - 48, r.y + 8, 96, 24, 8); ctx.fill();
        ctx.fillStyle = '#3a2a18'; ctx.font = FO(13); ctx.textAlign = 'center';
        ctx.fillText('★ READY ★', r.x + r.w / 2, r.y + 25);
      }
      ctx.fillStyle = 'rgba(255,248,231,0.6)'; ctx.font = FR(12); ctx.textAlign = 'left';
      ctx.fillText(`Bed ${i + 1}`, r.x + 10, r.y + 18);
    }
  }

  drawPlant(ctx, game, bed, r, time) {
    const crop = CROP_BY_ID[bed.crop];
    const st = this.stageOf(bed);
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 44;
    // three plants per bed, swaying gently
    for (let k = -1; k <= 1; k++) {
      const px = cx + k * 78;
      const sway = Math.sin(time * 1.6 + k * 1.7 + r.x) * (st === 0 ? 1 : 2);
      this.drawCropPlant(ctx, crop, st, px + sway, baseY, time + k);
    }
    // crop name + growth pips
    ctx.fillStyle = '#fff8e7'; ctx.font = FR(15); ctx.textAlign = 'center';
    const label = st === 3 ? `${crop.name} — RIPE!` : `${crop.name} · ${Math.floor(bed.growth)}/${crop.days}d`;
    ctx.fillText(label, cx, r.y + 44);
    ctx.fillStyle = 'rgba(255,248,231,0.35)';
    for (let d = 0; d < crop.days; d++) {
      ctx.beginPath();
      ctx.arc(cx - ((crop.days - 1) * 9) + d * 18, r.y + 58, 4, 0, TAU);
      ctx.fillStyle = d < Math.floor(bed.growth) ? COLORS.gold : 'rgba(255,248,231,0.35)';
      ctx.fill();
    }
    if (bed.growth < crop.days && bed.moisture < 30) {
      ctx.fillStyle = '#ffb347'; ctx.font = FR(13);
      ctx.fillText('thirsty…', cx, r.y + 78);
    }
  }

  drawCropPlant(ctx, crop, st, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    if (st === 0) {
      // sprout: two tiny leaves
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(-5, -6, 6, 3, -0.6, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5, -6, 6, 3, 0.6, 0, TAU); ctx.fill();
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.stroke();
    } else if (st === 1) {
      // growing: stem + leaves
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -22); ctx.stroke();
      ctx.fillStyle = crop.leaf;
      for (const [lx, ly, a] of [[-10, -12, -0.7], [10, -16, 0.7], [-6, -22, -0.4], [7, -24, 0.4]]) {
        ctx.beginPath(); ctx.ellipse(lx, ly, 9, 4.5, a, 0, TAU); ctx.fill();
      }
    } else if (st === 2) {
      // mature: full plant, fruit forming
      this.drawMature(ctx, crop, 1);
    } else {
      // ready: full plant + visible fruit + sparkle
      this.drawMature(ctx, crop, 1.25);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      const sx = Math.sin(t * 3) * 14;
      ctx.beginPath(); ctx.arc(sx, -34, 2.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(-sx, -20, 2, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  drawMature(ctx, crop, s) {
    ctx.scale(s, s);
    if (crop.shape === 'tall') {
      // corn: tall stalk, long leaves, yellow cob
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -52); ctx.stroke();
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(-12, -26, 14, 5, -0.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(12, -32, 14, 5, 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = crop.fruit;
      rr(ctx, -6, -44, 12, 22, 5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-4, -42, 3, 18);
    } else if (crop.shape === 'leafy') {
      // lettuce: layered leafy ball
      ctx.fillStyle = crop.leaf;
      for (const [dx, dy, rr2] of [[-12, -8, 13], [12, -8, 13], [0, -16, 16], [-6, -4, 12], [7, -4, 12]]) {
        ctx.beginPath(); ctx.arc(dx, dy, rr2, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(-4, -18, 7, 0, TAU); ctx.fill();
    } else if (crop.shape === 'root') {
      // carrot: green top + orange root tip poking out
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(-6, -18, 5, 12, -0.4, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(6, -18, 5, 12, 0.4, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -22, 5, 12, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(8, -4); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();
    } else if (crop.shape === 'berry') {
      // strawberry: low bush + red berries
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.arc(-10, -8, 12, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(10, -8, 12, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -14, 14, 0, TAU); ctx.fill();
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy] of [[-10, -4], [8, -8], [0, -2], [-2, -14]]) {
        ctx.beginPath(); ctx.arc(dx, dy, 4.5, 0, TAU); ctx.fill();
      }
    } else {
      // round: leafy top + round fruit (radish / tomato / pumpkin)
      const fruitR = crop.id === 'pumpkin' ? 16 : crop.id === 'tomato' ? 11 : 9;
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -20); ctx.stroke();
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(-9, -20, 9, 4.5, -0.6, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(9, -20, 9, 4.5, 0.6, 0, TAU); ctx.fill();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(0, -8, fruitR, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(-fruitR * 0.35, -fruitR * 0.4 - 8, fruitR * 0.3, 0, TAU); ctx.fill();
      if (crop.id === 'pumpkin') {
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(0, 6); ctx.stroke();
      }
    }
  }

  drawParticles(ctx, game) {
    ctx.globalCompositeOperation = 'lighter';
    for (const pt of game.particles) {
      const t = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = t;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(0.5, pt.size * t), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  drawFloaters(ctx, game) {
    ctx.textAlign = 'center';
    for (const f of game.floaters) {
      ctx.globalAlpha = Math.min(1, f.life * 1.4);
      ctx.font = FO(f.size);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  // --- HUD ---------------------------------------------------------------------
  drawHud(ctx, game, time) {
    // top bar
    ctx.fillStyle = '#243b22';
    ctx.fillRect(0, 0, VIEW.w, 52);
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(0, 52, VIEW.w, 2);
    // day / season / date
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fff8e7'; ctx.font = FO(20);
    ctx.fillText(`DAY ${game.day}`, 16, 34);
    ctx.fillStyle = COLORS.goldSoft; ctx.font = FR(17);
    ctx.fillText(`${game.season()} · ${game.seasonDay}/${7}`, 130, 33);
    // weather
    const w = game.weather;
    ctx.font = FR(17); ctx.fillStyle = WEATHER_COLOR[w];
    ctx.fillText(`${w}`, 330, 33);
    ctx.fillStyle = COLORS.dim; ctx.font = FR(15);
    ctx.fillText(`tomorrow: ${game.forecast}`, 440, 33);
    // coins (pops on sale)
    const pop = game.coinPopT > 0 ? 1 + 0.4 * (game.coinPopT / 0.25) : 1;
    ctx.save();
    ctx.translate(980, 32); ctx.scale(pop, pop);
    ctx.fillStyle = COLORS.gold; ctx.font = FO(22); ctx.textAlign = 'center';
    ctx.fillText(`◆ ${game.coins}`, 0, 0);
    ctx.restore();
    ctx.fillStyle = COLORS.dim; ctx.font = FR(14); ctx.textAlign = 'left';
    ctx.fillText('COINS', 1030, 33);
    // market trend (avg multiplier)
    const avg = CROPS.reduce((s, c) => s + game.market[c.id], 0) / CROPS.length;
    ctx.fillStyle = avg >= 1 ? '#8ae08a' : '#ff9d8a';
    ctx.font = FR(15);
    ctx.fillText(`Market ${avg >= 1 ? '▲' : '▼'} x${avg.toFixed(2)}`, 1130, 33);
    // calendar strip
    ctx.fillStyle = '#2f5c28';
    ctx.fillRect(0, 54, VIEW.w, 24);
    ctx.fillStyle = '#fff8e7'; ctx.font = FR(14);
    ctx.fillText(`${game.season()} —`, 16, 71);
    for (let d = 1; d <= 7; d++) {
      const x = 120 + (d - 1) * 34;
      const today = d === game.seasonDay;
      ctx.fillStyle = today ? COLORS.gold : 'rgba(255,248,231,0.25)';
      rr(ctx, x, 58, 28, 16, 5); ctx.fill();
      ctx.fillStyle = today ? '#3a2a18' : '#fff8e7';
      ctx.font = FO(11); ctx.textAlign = 'center';
      ctx.fillText(String(d), x + 14, 70);
    }
    // season dots
    ctx.textAlign = 'left'; ctx.font = FR(14); ctx.fillStyle = '#fff8e7';
    ctx.fillText('Seasons:', 380, 71);
    SEASONS.forEach((s, i) => {
      const x = 448 + i * 92;
      ctx.fillStyle = i === game.seasonIdx ? COLORS.gold : 'rgba(255,248,231,0.3)';
      ctx.beginPath(); ctx.arc(x, 66, 6, 0, TAU); ctx.fill();
      ctx.fillStyle = i === game.seasonIdx ? '#fff8e7' : COLORS.dim;
      ctx.fillText(s, x + 10, 71);
    });
    // objective chip
    const obj = game.objective;
    if (obj) {
      const label = game.objectiveText();
      const done = obj.done;
      ctx.fillStyle = done ? '#2f5c28' : '#5c4a1a';
      rr(ctx, 830, 58, 220, 16, 5); ctx.fill();
      ctx.fillStyle = done ? '#8ae08a' : COLORS.goldSoft;
      ctx.font = FR(12); ctx.textAlign = 'center';
      ctx.fillText(`${done ? '✓ ' : '★ QUEST: '}${label} (${Math.min(game.objProgress, obj.target)}/${obj.target})`, 940, 70);
    }
  }

  drawLeftPanel(ctx, game) {
    const P = LAYOUT.leftPanel;
    ctx.fillStyle = COLORS.panel;
    rr(ctx, P.x, P.y, P.w, P.h, 12); ctx.fill();
    ctx.fillStyle = COLORS.ink; ctx.font = FO(15); ctx.textAlign = 'left';
    ctx.fillText('SEEDS', P.x + 12, P.y + 24);
    ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(12);
    ctx.fillText('click to select · Q cycles', P.x + 12, P.y + 42);
    for (let i = 0; i < CROPS.length; i++) {
      const c = CROPS[i];
      const y = P.y + 56 + i * 62;
      const n = game.seeds[c.id] ?? 0;
      const sel = game.selectedSeed === c.id;
      if (sel) {
        ctx.fillStyle = '#ffe9a8';
        rr(ctx, P.x + 6, y - 6, P.w - 12, 56, 8); ctx.fill();
        ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2;
        rr(ctx, P.x + 6, y - 6, P.w - 12, 56, 8); ctx.stroke();
      }
      // crop dot
      ctx.fillStyle = c.fruit;
      ctx.beginPath(); ctx.arc(P.x + 22, y + 14, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = c.leaf;
      ctx.beginPath(); ctx.ellipse(P.x + 22, y + 2, 5, 3, -0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = COLORS.ink; ctx.font = FR(16); ctx.textAlign = 'left';
      ctx.fillText(c.name, P.x + 38, y + 12);
      ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(12);
      const bonus = c.season === game.seasonIdx ? ' ★ in season!' : '';
      ctx.fillText(`${c.days}d · ◆${c.seed}${bonus}`, P.x + 38, y + 30);
      ctx.fillStyle = n > 0 ? COLORS.green : COLORS.red;
      ctx.font = FO(18); ctx.textAlign = 'right';
      ctx.fillText(`x${n}`, P.x + P.w - 12, y + 20);
    }
    // fertilizer stock
    ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(13); ctx.textAlign = 'left';
    ctx.fillText(`✦ Fertilizer in stock: ${game.fertStock}`, P.x + 12, P.y + P.h - 34);
    ctx.fillText('Fertilizer auto-applies on plant', P.x + 12, P.y + P.h - 16);
  }

  drawRightPanel(ctx, game) {
    const P = LAYOUT.rightPanel;
    ctx.fillStyle = COLORS.panel;
    rr(ctx, P.x, P.y, P.w, P.h, 12); ctx.fill();
    ctx.fillStyle = COLORS.ink; ctx.font = FO(15); ctx.textAlign = 'left';
    ctx.fillText('HARVEST', P.x + 12, P.y + 24);
    ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(12);
    ctx.fillText('click a row to sell it', P.x + 12, P.y + 42);
    let row = 0;
    for (const id of Object.keys(game.harvest)) {
      const n = game.harvest[id];
      if (n <= 0) continue;
      const c = CROP_BY_ID[id];
      const y = P.y + 56 + row * 44;
      ctx.fillStyle = c.fruit;
      ctx.beginPath(); ctx.arc(P.x + 20, y + 8, 8, 0, TAU); ctx.fill();
      ctx.fillStyle = COLORS.ink; ctx.font = FR(15); ctx.textAlign = 'left';
      ctx.fillText(c.name, P.x + 34, y + 13);
      ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(12);
      ctx.fillText(`◆${game.sellPrice(id)} each`, P.x + 34, y + 30);
      ctx.fillStyle = COLORS.green; ctx.font = FO(16); ctx.textAlign = 'right';
      ctx.fillText(`x${n}`, P.x + P.w - 12, y + 20);
      row += 1;
    }
    if (row === 0) {
      ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(14); ctx.textAlign = 'center';
      ctx.fillText('Nothing harvested yet.', P.x + P.w / 2, P.y + 90);
      ctx.fillText('Ripe crops glow gold —', P.x + P.w / 2, P.y + 112);
      ctx.fillText('harvest with the Basket (6).', P.x + P.w / 2, P.y + 132);
    }
    // market board
    const my = P.y + 56 + Math.max(row, 1) * 44 + 16;
    ctx.fillStyle = COLORS.panelDark;
    rr(ctx, P.x + 8, my, P.w - 16, 190, 8); ctx.fill();
    ctx.fillStyle = COLORS.ink; ctx.font = FO(12); ctx.textAlign = 'left';
    ctx.fillText('TODAY\'S MARKET', P.x + 18, my + 20);
    for (let i = 0; i < CROPS.length; i++) {
      const c = CROPS[i];
      const m = game.market[c.id];
      ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(13);
      ctx.fillText(c.name, P.x + 18, my + 42 + i * 21);
      ctx.fillStyle = m >= 1 ? COLORS.green : COLORS.red;
      ctx.textAlign = 'right';
      ctx.fillText(`◆${game.sellPrice(c.id)}  x${m.toFixed(2)}`, P.x + P.w - 18, my + 42 + i * 21);
      ctx.textAlign = 'left';
    }
    // sell all
    ctx.fillStyle = COLORS.green;
    rr(ctx, P.x + 6, P.y + P.h - 52, P.w - 12, 40, 8); ctx.fill();
    ctx.fillStyle = '#fff8e7'; ctx.font = FO(15); ctx.textAlign = 'center';
    ctx.fillText('SELL ALL', P.x + P.w / 2, P.y + P.h - 26);
  }

  drawToolBelt(ctx, game) {
    const B = LAYOUT.toolBelt;
    ctx.fillStyle = '#243b22';
    ctx.fillRect(B.x, B.y, B.w, B.h);
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(B.x, B.y, B.w, 2);
    // selected seed chip (left)
    ctx.fillStyle = COLORS.panel;
    rr(ctx, 8, 648, 190, 64, 10); ctx.fill();
    const sc = CROP_BY_ID[game.selectedSeed];
    ctx.fillStyle = sc.fruit;
    ctx.beginPath(); ctx.arc(30, 672, 10, 0, TAU); ctx.fill();
    ctx.fillStyle = COLORS.ink; ctx.font = FR(14); ctx.textAlign = 'left';
    ctx.fillText('SEED:', 48, 666);
    ctx.font = FO(14);
    ctx.fillText(sc.name.toUpperCase(), 48, 688);
    ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(12);
    ctx.fillText(`x${game.seeds[game.selectedSeed] ?? 0} · Q cycles`, 48, 704);
    // tools
    for (let i = 0; i < TOOLS.length; i++) {
      const t = TOOLS[i];
      const x = 208 + i * 106;
      const sel = game.tool === t.id;
      ctx.fillStyle = sel ? '#ffe9a8' : COLORS.panelDark;
      rr(ctx, x, 648, 96, 64, 10); ctx.fill();
      if (sel) { ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3; rr(ctx, x, 648, 96, 64, 10); ctx.stroke(); }
      ctx.fillStyle = COLORS.ink; ctx.font = FO(13); ctx.textAlign = 'center';
      ctx.fillText(t.name.toUpperCase(), x + 48, 672);
      ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(11);
      const extra = t.id === 'can' ? `${game.can}/${game.canCap}` : `key ${t.key}`;
      ctx.fillText(extra, x + 48, 690);
      ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(10);
      ctx.fillText(t.desc, x + 48, 704);
    }
    // shop button
    ctx.fillStyle = '#5c4a1a';
    rr(ctx, LAYOUT.shopBtn.x, LAYOUT.shopBtn.y, LAYOUT.shopBtn.w, LAYOUT.shopBtn.h, 10); ctx.fill();
    ctx.fillStyle = COLORS.goldSoft; ctx.font = FO(14); ctx.textAlign = 'center';
    ctx.fillText('SHOP', LAYOUT.shopBtn.x + 59, 676);
    ctx.fillStyle = COLORS.dim; ctx.font = FR(11);
    ctx.fillText('seeds & upgrades · B', LAYOUT.shopBtn.x + 59, 694);
    // end day button
    ctx.fillStyle = COLORS.green;
    rr(ctx, LAYOUT.endDayBtn.x, LAYOUT.endDayBtn.y, LAYOUT.endDayBtn.w, LAYOUT.endDayBtn.h, 10); ctx.fill();
    ctx.fillStyle = '#fff8e7'; ctx.font = FO(15); ctx.textAlign = 'center';
    ctx.fillText('END DAY', LAYOUT.endDayBtn.x + 64, 676);
    ctx.fillStyle = 'rgba(255,248,231,0.7)'; ctx.font = FR(11);
    ctx.fillText('grow · weather · market', LAYOUT.endDayBtn.x + 64, 694);
    // well
    ctx.fillStyle = '#2b5c7a';
    rr(ctx, LAYOUT.well.x, LAYOUT.well.y, LAYOUT.well.w, LAYOUT.well.h, 10); ctx.fill();
    ctx.fillStyle = '#bfe3ff'; ctx.font = FO(13); ctx.textAlign = 'center';
    ctx.fillText('WELL', LAYOUT.well.x + 55, 676);
    ctx.fillStyle = 'rgba(255,248,231,0.8)'; ctx.font = FR(11);
    ctx.fillText('click: refill can', LAYOUT.well.x + 55, 694);
  }

  drawCanCursor(ctx, game) {
    // watering can "in hand": follows the mouse so the player always sees
    // which tool is equipped and where it will land.
    const x = game.input.mouse.x, y = game.input.mouse.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#4a90d9';
    rr(ctx, -16, -12, 26, 18, 5); ctx.fill();
    ctx.strokeStyle = '#4a90d9'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(10, -4); ctx.lineTo(24, -14); ctx.stroke();
    ctx.fillStyle = '#7cc7ff';
    ctx.beginPath(); ctx.arc(26, -15, 4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff8e7'; ctx.font = FR(11); ctx.textAlign = 'center';
    ctx.fillText(`${game.can} left`, 0, 24);
    ctx.restore();
  }

  // --- screens (each one a different layout, on purpose) ----------------------
  drawTitle(ctx, game, time) {
    // warm sunrise gradient + decorative garden strip at the bottom
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
    g.addColorStop(0, '#f7c873');
    g.addColorStop(0.55, '#f2e3b8');
    g.addColorStop(1, '#8fae5f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#5d8a3a';
    ctx.fillRect(0, 560, VIEW.w, 160);
    // decorative crop row
    for (let i = 0; i < 9; i++) {
      const x = 70 + i * 140;
      const crop = CROPS[i % CROPS.length];
      this.drawCropPlant(ctx, crop, 3, x, 640, time + i);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3a2a18';
    ctx.font = FO(76);
    ctx.fillText('GOLDENROW', VIEW.w / 2, 190);
    ctx.fillStyle = COLORS.greenDark;
    ctx.font = FO(44);
    ctx.fillText('G A R D E N', VIEW.w / 2, 244);
    ctx.fillStyle = '#6b5636'; ctx.font = FR(22);
    ctx.fillText('Till · Plant · Water · Tend · Harvest · Sell — through four seasons.', VIEW.w / 2, 292);
    ctx.fillStyle = '#3a2a18'; ctx.font = FR(18);
    ctx.fillText('7 crops on different schedules   ·   soil & rain matter   ·   prices shift daily   ·   ★ season bonuses', VIEW.w / 2, 330);
    const pulse = 0.6 + 0.4 * Math.sin(time * 3);
    ctx.fillStyle = `rgba(47,92,40,${pulse})`;
    ctx.font = FO(26);
    ctx.fillText('— PRESS ENTER TO PLAY —', VIEW.w / 2, 420);
    ctx.fillStyle = '#6b5636'; ctx.font = FR(16);
    ctx.fillText('Mouse: use tools on beds · Keys 1-6: tools · Q: cycle seed · B: shop · Enter: end day · P: pause · M: mute', VIEW.w / 2, 470);
    if (game.best > 0) {
      ctx.fillStyle = COLORS.gold; ctx.font = FO(18);
      ctx.fillText(`★ BEST FORTUNE: ◆ ${game.best}`, VIEW.w / 2, 520);
    }
  }

  drawPause(ctx, game) {
    ctx.fillStyle = 'rgba(20,30,16,0.72)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = COLORS.panel;
    rr(ctx, 440, 220, 400, 260, 16); ctx.fill();
    ctx.fillStyle = COLORS.ink; ctx.font = FO(30); ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.w / 2, 280);
    ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(16);
    ctx.fillText(`${game.seasonDayLabel()}  ·  ◆ ${game.coins} coins`, VIEW.w / 2, 312);
    // resume button
    ctx.fillStyle = COLORS.green;
    rr(ctx, 490, 330, 300, 48, 10); ctx.fill();
    ctx.fillStyle = '#fff8e7'; ctx.font = FO(17);
    ctx.fillText('RESUME  (Esc)', VIEW.w / 2, 361);
    // restart button
    ctx.fillStyle = '#8a5f3c';
    rr(ctx, 490, 390, 300, 48, 10); ctx.fill();
    ctx.fillStyle = '#fff8e7'; ctx.font = FO(17);
    ctx.fillText('RESTART GARDEN  (R)', VIEW.w / 2, 421);
    ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(13);
    ctx.fillText('Tools 1-6 · Q seed · B shop · Enter end day · M mute', VIEW.w / 2, 458);
  }

  drawShop(ctx, game) {
    ctx.fillStyle = 'rgba(20,30,16,0.72)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = COLORS.panel;
    rr(ctx, 120, 80, 1040, 560, 16); ctx.fill();
    ctx.fillStyle = COLORS.ink; ctx.font = FO(28); ctx.textAlign = 'left';
    ctx.fillText('GARDEN SHOP', 150, 130);
    ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(15);
    ctx.fillText('Seeds grow into money. Upgrades make the work lighter.', 150, 154);
    ctx.fillStyle = COLORS.gold; ctx.font = FO(22); ctx.textAlign = 'right';
    ctx.fillText(`◆ ${game.coins}`, 1130, 130);
    // close
    ctx.fillStyle = '#8a5f3c';
    rr(ctx, 1050, 96, 120, 44, 8); ctx.fill();
    ctx.fillStyle = '#fff8e7'; ctx.font = FO(14); ctx.textAlign = 'center';
    ctx.fillText('CLOSE (B)', 1110, 124);
    // upgrades (left)
    ctx.fillStyle = COLORS.ink; ctx.font = FO(16); ctx.textAlign = 'left';
    ctx.fillText('UPGRADES', 180, 180);
    for (let i = 0; i < SHOP_ITEMS.length; i++) {
      const it = SHOP_ITEMS[i];
      const y = 190 + i * 52;
      const owned = (it.id === 'bigcan' && game.bigCanOwned) || (it.id === 'sprinkler' && game.sprinklersOwned >= 6);
      const afford = game.coins >= it.price && !owned;
      ctx.fillStyle = afford ? '#e8f5d8' : COLORS.panelDark;
      rr(ctx, 180, y, 260, 44, 8); ctx.fill();
      ctx.fillStyle = COLORS.ink; ctx.font = FR(15);
      ctx.fillText(it.name, 192, y + 18);
      ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(12);
      ctx.fillText(it.desc, 192, y + 35);
      ctx.fillStyle = owned ? COLORS.inkSoft : afford ? COLORS.green : COLORS.red;
      ctx.font = FO(14); ctx.textAlign = 'right';
      ctx.fillText(owned ? 'OWNED' : `◆${it.price}`, 428, y + 27);
    }
    ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(13); ctx.textAlign = 'left';
    ctx.fillText(`Fertilizer in stock: ${game.fertStock} · Sprinklers: ${game.sprinklersOwned}`, 180, 370);
    ctx.fillText('Click a seed to buy one. Click an upgrade to buy it.', 180, 392);
    // seeds (right)
    ctx.fillStyle = COLORS.ink; ctx.font = FO(16);
    ctx.fillText('SEEDS', 700, 180);
    for (let i = 0; i < CROPS.length; i++) {
      const c = CROPS[i];
      const y = 190 + i * 52;
      const afford = game.coins >= c.seed;
      ctx.fillStyle = afford ? '#fff3d6' : COLORS.panelDark;
      rr(ctx, 700, y, 420, 44, 8); ctx.fill();
      ctx.fillStyle = c.fruit;
      ctx.beginPath(); ctx.arc(722, y + 22, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = COLORS.ink; ctx.font = FR(15); ctx.textAlign = 'left';
      const bonus = c.season === game.seasonIdx ? ' ★ in season' : '';
      ctx.fillText(`${c.name} — ${c.days}d, sells ◆${game.sellPrice(c.id)}${bonus}`, 738, y + 18);
      ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(12);
      ctx.fillText(`You own x${game.seeds[c.id] ?? 0}`, 738, y + 35);
      ctx.fillStyle = afford ? COLORS.green : COLORS.red;
      ctx.font = FO(14); ctx.textAlign = 'right';
      ctx.fillText(`◆${c.seed}  BUY`, 1108, y + 27);
    }
    // NOTE: shop click zones (game.js handleShopClick) match these rows:
    // upgrades x 180-440, seeds x 700-1120, close x 1050-1170.
  }

  drawDayEnd(ctx, game) {
    const s = game.daySummary;
    // Solid opaque backdrop: even a 0.92 dim left background bed labels
    // faintly readable ("UNTILLED — U…", "THE HOE (1)") and clipped at the
    // modal edges. The garden must not show through at all.
    ctx.fillStyle = '#141e10';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    // Card is 40px taller than the old 500: the START DAY button (y 560..614)
    // used to poke 24px past the card bottom (y 590). Button now sits fully
    // inside with a 16px bottom margin.
    ctx.fillStyle = COLORS.panel;
    rr(ctx, 340, 90, 600, 540, 16); ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.ink; ctx.font = FO(30);
    ctx.fillText(`DAY ${s.day} — ${s.season.toUpperCase()}`, VIEW.w / 2, 150);
    ctx.fillStyle = WEATHER_COLOR[s.weather]; ctx.font = FR(18);
    ctx.fillText(`Weather was ${s.weather}`, VIEW.w / 2, 182);
    // stat table
    const rows = [
      ['Crops grew', String(s.grown)],
      ['Crops harvested', String(s.harvested)],
      ['Seeds planted', String(s.planted)],
      ['Crops sold', String(s.sold)],
      ['Coins earned', `◆ ${s.earned}`],
    ];
    ctx.font = FR(19); ctx.textAlign = 'left';
    rows.forEach(([k, v], i) => {
      const y = 230 + i * 36;
      ctx.fillStyle = COLORS.inkSoft; ctx.fillText(k, 400, y);
      ctx.fillStyle = COLORS.ink; ctx.font = FO(19); ctx.textAlign = 'right';
      ctx.fillText(v, 880, y);
      ctx.textAlign = 'left'; ctx.font = FR(19);
    });
    if (s.objDone) {
      ctx.fillStyle = COLORS.green; ctx.font = FO(16); ctx.textAlign = 'center';
      ctx.fillText('★ Daily quest complete!', VIEW.w / 2, 420);
    }
    if (s.events.length > 0) {
      ctx.fillStyle = COLORS.ink; ctx.font = FO(15); ctx.textAlign = 'center';
      ctx.fillText('Overnight', VIEW.w / 2, 452);
      ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(15);
      s.events.forEach((e, i) => ctx.fillText(`• ${e}`, VIEW.w / 2, 476 + i * 22));
    }
    ctx.fillStyle = COLORS.inkSoft; ctx.font = FR(14);
    ctx.fillText(`Tomorrow: ${game.forecast} · ${game.season()} ${game.seasonDay}/7`, VIEW.w / 2, 540);
    ctx.fillStyle = COLORS.green;
    rr(ctx, VIEW.w / 2 - 110, 560, 220, 54, 10); ctx.fill();
    ctx.fillStyle = '#fff8e7'; ctx.font = FO(17);
    ctx.fillText('START DAY ' + game.day + '  (Enter)', VIEW.w / 2, 594);
  }

  drawSeasonEnd(ctx, game) {
    const s = game.seasonSummary;
    // Same solid opaque backdrop as day-end (see above): no background text
    // may stay readable/clipped at the card edges.
    ctx.fillStyle = '#141e10';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    // gold-framed season card — deliberately different from day-end
    // Card 540 -> 560 tall: same fix as day-end — the BEGIN button
    // (y 560..614) used to poke 4px past the old card bottom (y 610).
    // Button now sits fully inside with a 16px bottom margin.
    ctx.fillStyle = '#2f5c28';
    rr(ctx, 300, 70, 680, 560, 20); ctx.fill();
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 4;
    rr(ctx, 300, 70, 680, 560, 20); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.goldSoft; ctx.font = FO(22);
    ctx.fillText('— SEASON COMPLETE —', VIEW.w / 2, 130);
    ctx.fillStyle = '#fff8e7'; ctx.font = FO(44);
    ctx.fillText(s.season.toUpperCase(), VIEW.w / 2, 190);
    ctx.fillStyle = COLORS.dim; ctx.font = FR(18);
    ctx.fillText(`The garden rests. ${s.next} begins tomorrow.`, VIEW.w / 2, 226);
    ctx.fillStyle = '#fff8e7'; ctx.font = FR(22);
    ctx.fillText(`Coins earned this season:  ◆ ${s.earned}`, VIEW.w / 2, 300);
    ctx.fillText(`Crops harvested:  ${s.harvested}`, VIEW.w / 2, 340);
    ctx.fillStyle = COLORS.goldSoft; ctx.font = FR(17);
    ctx.fillText('Season bonus crops pay double — plant with the calendar in mind.', VIEW.w / 2, 400);
    ctx.fillText(`Your fortune now:  ◆ ${game.coins}`, VIEW.w / 2, 432);
    ctx.fillStyle = COLORS.gold;
    rr(ctx, VIEW.w / 2 - 110, 560, 220, 54, 10); ctx.fill();
    ctx.fillStyle = '#3a2a18'; ctx.font = FO(17);
    ctx.fillText('BEGIN ' + s.next.toUpperCase() + '  (Enter)', VIEW.w / 2, 594);
  }
}
