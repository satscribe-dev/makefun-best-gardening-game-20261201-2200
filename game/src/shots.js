// Screenshot staging for ?shot=cover|action|harvest|summary. Each scene builds
// a real game state through the public rules (no hand-drawn mockups), so the
// frame is what a short game really looks like. Deterministic: same seed,
// same frame.
import { CROP_BY_ID } from './config.js';

function tillPlantWater(game, bedIdx, cropId, growth, moisture = 90) {
  const b = game.beds[bedIdx];
  b.tilled = true;
  b.crop = cropId;
  b.growth = growth;
  b.moisture = moisture;
}

export function setupShot(game, name) {
  game.state = 'playing';
  if (name === 'cover') {
    game.state = 'title';
    game.render();
    document.title = 'SHOT-READY';
    return;
  }
  if (name === 'action') {
    // Day 3 Summer, mid-day play: all six beds planted at different stages,
    // watering can equipped, seed + harvest inventory stocked, calendar visible.
    game.day = 3; game.seasonIdx = 1; game.seasonDay = 3;
    game.weather = 'Sunny'; game.forecast = 'Rain';
    game.coins = 245;
    game.seeds = { radish: 4, lettuce: 2, carrot: 3, tomato: 2, corn: 1, strawberry: 1, pumpkin: 0 };
    game.harvest = { radish: 3, tomato: 2 };
    game.tool = 'can';
    game.selectedSeed = 'tomato';
    tillPlantWater(game, 0, 'radish', 0.2, 85);          // sprout
    tillPlantWater(game, 1, 'carrot', 1.1, 60);          // growing
    tillPlantWater(game, 2, 'tomato', 1.6, 45);          // mature
    tillPlantWater(game, 3, 'pumpkin', 4, 70);           // ready (glows)
    tillPlantWater(game, 4, 'corn', 2.4, 25);            // mature, thirsty
    tillPlantWater(game, 5, 'strawberry', 2, 60);        // mature — no empty bed
    game.beds[4].weed = true;
    game.beds[2].fert = true;
    game.beds[3].pest = true;
    game.objective = { type: 'harvest', target: 3, reward: 40, done: false };
    game.objProgress = 1;
    game.can = 6;
    // Can cursor sits in clear soil (y 200): the old y 300 parked the can icon
    // + "N left" text on top of the Bed 2 moisture label and bar.
    game.input.mouse.x = 560; game.input.mouse.y = 200;
  } else if (name === 'harvest') {
    // Harvest moment: several ripe crops glowing, basket equipped.
    game.day = 5; game.seasonIdx = 1; game.seasonDay = 5;
    game.weather = 'Cloudy'; game.forecast = 'Sunny';
    game.coins = 412;
    game.seeds = { radish: 2, lettuce: 1, carrot: 2, tomato: 3, corn: 2, strawberry: 1, pumpkin: 1 };
    game.harvest = { radish: 5, carrot: 2, strawberry: 1 };
    game.tool = 'basket';
    game.selectedSeed = 'strawberry';
    tillPlantWater(game, 0, 'radish', 1, 80);
    tillPlantWater(game, 1, 'tomato', 2, 75);
    tillPlantWater(game, 2, 'strawberry', 3, 65);
    tillPlantWater(game, 3, 'pumpkin', 4, 70);
    tillPlantWater(game, 4, 'lettuce', 1, 55);
    tillPlantWater(game, 5, 'corn', 3, 60);
    game.beds[1].fert = true;
    game.objective = { type: 'earn', target: 120, reward: 45, done: false };
    game.objProgress = 86;
    // Harvest feedback floats in the clear gap between the growth pips and the
    // plants (y ~205): the old y 300 sat on top of the Bed 2 tomato plants.
    game.floaters.push({ x: 632, y: 205, text: '+2 TOMATO', color: '#e23b2e', life: 1.2, size: 20 });
    game.particles.push(
      { x: 600, y: 215, vx: 20, vy: -30, life: 0.5, maxLife: 0.6, size: 3, color: '#e23b2e' },
      { x: 664, y: 195, vx: -15, vy: -25, life: 0.5, maxLife: 0.6, size: 3, color: '#ffd76a' },
    );
  } else if (name === 'summary') {
    // Day-end summary with real numbers.
    game.day = 4; game.seasonIdx = 0; game.seasonDay = 4;
    game.weather = 'Rain'; game.forecast = 'Sunny';
    game.coins = 318;
    game.seeds = { radish: 2, lettuce: 2, carrot: 1 };
    game.harvest = { radish: 2 };
    game.daySummary = {
      day: 3, season: 'Spring', weather: 'Rain', grown: 5,
      events: ['Weeds sprouted in Bed 2', 'Aphids on Bed 4!'],
      earned: 86, harvested: 4, planted: 3, sold: 2, objDone: true,
    };
    game.state = 'dayend';
  } else {
    game.state = 'title';
  }
  game.render();
  document.title = 'SHOT-READY';
}
