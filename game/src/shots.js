// shots.js: deterministic posed states for the screenshots.
// One job only: put the game into a fixed, readable pose for each ?shot= name,
// so the screenshots are real renders of the game's own code, taken in a browser.
// The poses never use Math.random; every number below is fixed.

import { STATE } from './fighter.js';

function sparkBurst(game, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2;
    const speed = 3 + (i % 3);
    game.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 22, maxLife: 22,
      size: 6 + (i % 3) * 3,
      color,
    });
  }
}

export function applyShot(game, name) {
  const { p1, p2 } = game;
  game.projectiles.length = 0;
  game.particles.length = 0;
  game.shake = 0;
  game.banner = '';

  if (name === 'start') {
    game.phase = 'title';
    p1.reset(440, 1);
    p2.reset(840, -1);
    p1.setState(STATE.IDLE);
    p2.setState(STATE.IDLE);
    return;
  }

  if (name === 'play') {
    game.phase = 'fight';
    game.round = 1;
    game.timer = 47;
    p1.reset(560, 1);
    p2.reset(700, -1);
    p1.health = 68;
    p2.health = 81;
    p1.meter = 55;
    p2.meter = 40;
    p1.setState(STATE.KICK);
    p1.stateTime = 9;
    p2.setState(STATE.HIT);
    p2.stateTime = 1; // odd frame: the white hit-flash shows
    sparkBurst(game, 700, 500, '#ffd166', 14);
    return;
  }

  if (name === 'special') {
    game.phase = 'fight';
    game.round = 2;
    game.timer = 32;
    p1.roundsWon = 1;
    p1.reset(430, 1);
    p2.reset(860, -1);
    p1.health = 54;
    p2.health = 47;
    p1.meter = 20;
    p2.meter = 75;
    p1.setState(STATE.SPECIAL);
    p1.stateTime = 10;
    p2.setState(STATE.SPECIAL);
    p2.stateTime = 10;
    game.projectiles.push({
      x: 560, y: 516, vx: 9, vy: 0, dir: 1,
      def: p1.def.special, owner: p1, color: p1.def.special.color, size: p1.def.special.size,
    });
    game.projectiles.push({
      x: 730, y: 516, vx: -8, vy: 0, dir: -1,
      def: p2.def.special, owner: p2, color: p2.def.special.color, size: p2.def.special.size,
    });
    sparkBurst(game, 640, 516, '#ffffff', 10);
    return;
  }

  if (name === 'end') {
    game.phase = 'roundEnd';
    game.round = 2;
    game.timer = 0;
    p1.roundsWon = 1;
    p1.reset(600, 1);
    p2.reset(820, -1);
    p1.health = 41;
    p2.health = 0;
    p1.meter = 62;
    p2.meter = 18;
    p1.setState(STATE.WIN);
    p2.setState(STATE.DOWN);
    game.roundWinner = p1;
    sparkBurst(game, 820, 520, '#ff5a4e', 16);
    return;
  }

  // Unknown ?shot= falls back to the title screen.
  game.phase = 'title';
  p1.reset(440, 1);
  p2.reset(840, -1);
}
