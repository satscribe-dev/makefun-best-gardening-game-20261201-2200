// GOLDENROW GARDEN — boot + frame loop. One job: start the game and keep it ticking.
// Normal play: title screen, rAF loop with a fixed-step accumulator.
// ?shot=cover|action|harvest|summary: stage a deterministic moment, render it
// once, freeze, and announce readiness in the document title.
import { Game } from './game.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__game = game; // debug handle: lets a play-test read state/coins/day

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = params.get('seed');

window.addEventListener('error', (e) => {
  document.title = `ERR: ${e.message}`;
});

if (shot) {
  game.shotMode = true;
  const boot = async () => {
    try {
      await Promise.all([
        document.fonts.load('900 76px Orbitron'),
        document.fonts.load('700 16px Rajdhani'),
      ]);
      await document.fonts.ready;
    } catch { /* fallback fonts still render */ }
    try {
      if (seed) game.reset(Number(seed));
      setupShot(game, shot);
    } catch (err) {
      document.title = `ERR: ${err.message}`;
    }
  };
  boot();
} else {
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      game.handleKeys();
      if (game.state === 'playing' || game.state === 'shop') game.update(STEP);
      else if (game.state === 'title' || game.state === 'dayend' || game.state === 'seasonend') game.update(STEP);
      game.handleClick();
      game.input.endFrame();
      acc -= STEP;
    }
    game.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
