// main.js: the game itself — loop, phases, rounds, projectiles, particles.
// One job only: run Ember & Tide. It owns the state machine (title, intro,
// fight, round end, match end) and wires input, fighters, render and sound.

import {
  VIEW_W, VIEW_H, ROUND_TIME, ROUNDS_TO_WIN, MAX_METER,
  FIGHTERS, CONTROLS, HITSTOP_LIGHT, HITSTOP_HEAVY,
} from './config.js';
import { Fighter, STATE } from './fighter.js';
import { Input } from './input.js';
import { render } from './render.js';
import { Sound } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

export class Game {
  constructor() {
    this.input = new Input();
    this.input.attach(canvas);
    this.sound = new Sound();
    this.p1 = new Fighter(FIGHTERS.ember, 440, 1);
    this.p2 = new Fighter(FIGHTERS.tide, 840, -1);
    this.projectiles = [];
    this.particles = [];
    this.phase = 'title';
    this.phaseTime = 0;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.frame = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.banner = '';
    this.bannerTime = 0;
    this.roundWinner = null;
    this.matchWinner = null;
    this.blink = true;
    this.t = 0;
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(440, 1);
    this.p2.reset(840, -1);
    this.projectiles.length = 0;
    this.particles.length = 0;
    this.timer = ROUND_TIME;
    this.roundWinner = null;
    this.banner = '';
    this.setPhase('intro');
  }

  setPhase(phase) {
    this.phase = phase;
    this.phaseTime = 0;
  }

  addSparks(x, y, color, n, heavy) {
    for (let i = 0; i < n; i++) {
      const angle = (i / n) * Math.PI * 2 + (this.frame % 7) * 0.1;
      const speed = heavy ? 4 + (i % 4) : 2.5 + (i % 3);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        life: heavy ? 26 : 18, maxLife: heavy ? 26 : 18,
        size: heavy ? 7 + (i % 3) * 3 : 5 + (i % 3) * 2,
        color,
      });
    }
  }

  handleEvents(fighter, foe) {
    for (const ev of fighter.events) {
      if (ev.type === 'swing') this.sound.swing(ev.heavy);
      else if (ev.type === 'jump') this.sound.jump();
      else if (ev.type === 'denied') this.sound.denied();
      else if (ev.type === 'block') {
        this.sound.block();
        this.addSparks(foe.x + foe.facing * 40, foe.y - 90, '#bfe9ff', 6, false);
      } else if (ev.type === 'hit') {
        this.sound.hit(ev.damage >= 10);
        this.hitstop = ev.damage >= 10 ? HITSTOP_HEAVY : HITSTOP_LIGHT;
        this.shake = ev.damage >= 10 ? 7 : 3;
        this.addSparks(foe.x, foe.y - 90, '#ffd166', ev.damage >= 10 ? 14 : 9, ev.damage >= 10);
        if (ev.ko) this.onKnockout(fighter);
      } else if (ev.type === 'projectile') {
        this.sound.special();
        this.projectiles.push({
          x: ev.x + ev.dir * 46, y: ev.y, vx: ev.def.speed * ev.dir, vy: 0,
          dir: ev.dir, def: ev.def, owner: fighter,
          color: ev.def.color, size: ev.def.size,
        });
      }
    }
  }

  onKnockout(loser) {
    this.sound.ko();
    this.shake = 10;
    const winner = loser === this.p1 ? this.p2 : this.p1;
    this.roundWinner = winner;
    winner.roundsWon += 1;
    winner.setState(STATE.WIN);
    this.setPhase('roundEnd');
  }

  endRoundByTime() {
    const { p1, p2 } = this;
    this.roundWinner = p1.health === p2.health ? null : (p1.health > p2.health ? p1 : p2);
    if (this.roundWinner) {
      this.roundWinner.roundsWon += 1;
      this.roundWinner.setState(STATE.WIN);
      const loser = this.roundWinner === p1 ? p2 : p1;
      if (loser.state !== STATE.DOWN) loser.setState(STATE.IDLE);
    }
    this.setPhase('roundEnd');
  }

  resolveMelee(attacker, defender) {
    const box = attacker.attackBox;
    if (!box || attacker.attackHasHit) return;
    const hurt = defender.hurtBox;
    const overlap = box.x < hurt.x + hurt.w && box.x + box.w > hurt.x
      && box.y < hurt.y + hurt.h && box.y + box.h > hurt.y;
    if (!overlap) return;
    attacker.attackHasHit = true;
    const result = defender.takeHit(attacker.attack, attacker.x);
    if (result) {
      attacker.gainMeter(10);
      if (!result.blocked) this.handleEvents(defender, attacker);
      else this.handleEvents(defender, attacker);
    }
  }

  updateProjectiles() {
    for (const p of this.projectiles) {
      p.x += p.vx;
      if (this.frame % 2 === 0) {
        this.particles.push({
          x: p.x, y: p.y + (this.frame % 5) - 2,
          vx: -p.dir * 0.6, vy: 0, life: 12, maxLife: 12,
          size: 5, color: p.color,
        });
      }
    }
    for (const p of this.projectiles) {
      const foe = p.owner === this.p1 ? this.p2 : this.p1;
      if (p.x < -40 || p.x > VIEW_W + 40) continue;
      const hurt = foe.hurtBox;
      if (p.x > hurt.x - 10 && p.x < hurt.x + hurt.w + 10 && p.y > hurt.y && p.y < hurt.y + hurt.h) {
        const result = foe.takeHit(p.def, p.owner.x);
        if (result) {
          this.addSparks(p.x, p.y, p.color, 12, true);
          this.sound.hit(true);
          this.hitstop = HITSTOP_HEAVY;
          if (!result.blocked) this.handleEvents(foe, p.owner);
          p.x = -9999;
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.x >= -40 && p.x <= VIEW_W + 40);
  }

  updateParticles() {
    for (const pt of this.particles) {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.15;
      pt.life -= 1;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  update() {
    this.frame += 1;
    this.t += 1;
    if (this.frame % 30 === 0) this.blink = !this.blink;
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return;
    }
    if (this.shake > 0) this.shake *= 0.85;
    if (this.shake < 0.4) this.shake = 0;
    if (this.bannerTime > 0) {
      this.bannerTime -= 1;
      if (this.bannerTime === 0) this.banner = '';
    }
    this.updateParticles();

    if (this.phase === 'title') {
      this.p1.update({ move: 0, jump: false, block: false, punch: false, kick: false, special: false }, this.p2);
      this.p2.update({ move: 0, jump: false, block: false, punch: false, kick: false, special: false }, this.p1);
      if (this.input.justPressed('Enter') || this.input.mouse.clicked) {
        this.sound.ensure();
        this.sound.round();
        this.startMatch();
      }
      return;
    }

    if (this.phase === 'intro') {
      this.phaseTime += 1;
      if (this.phaseTime === 1) {
        this.banner = 'FIGHT!';
        this.bannerTime = 50;
        this.sound.round();
      }
      if (this.phaseTime >= 55) this.setPhase('fight');
      return;
    }

    if (this.phase === 'fight') {
      this.timer -= 1 / 60;
      const i1 = this.input.readPlayer(CONTROLS.p1);
      const i2 = this.input.readPlayer(CONTROLS.p2);
      this.p1.update(i1, this.p2);
      this.p2.update(i2, this.p1);
      this.handleEvents(this.p1, this.p2);
      this.handleEvents(this.p2, this.p1);
      this.resolveMelee(this.p1, this.p2);
      this.resolveMelee(this.p2, this.p1);
      this.updateProjectiles();
      if (this.input.justPressed('KeyM')) this.sound.toggleMute();
      if (this.timer <= 0) {
        this.timer = 0;
        this.endRoundByTime();
      }
      return;
    }

    if (this.phase === 'roundEnd') {
      this.phaseTime += 1;
      this.p1.update({ move: 0, jump: false, block: false, punch: false, kick: false, special: false }, this.p2);
      this.p2.update({ move: 0, jump: false, block: false, punch: false, kick: false, special: false }, this.p1);
      if (this.phaseTime >= 150) {
        if (this.roundWinner && this.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
          this.matchWinner = this.roundWinner;
          this.sound.win();
          this.setPhase('matchEnd');
        } else {
          this.round += 1;
          this.startRound();
        }
      }
      return;
    }

    if (this.phase === 'matchEnd') {
      this.phaseTime += 1;
      if (this.input.justPressed('KeyR') || this.input.mouse.clicked) {
        this.startMatch();
      }
    }
  }

  loop() {
    this.update();
    render(ctx, this, this.t);
    this.input.endFrame();
    requestAnimationFrame(() => this.loop());
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const game = new Game();
window.__game = game;
if (shot) {
  applyShot(game, shot);
  // Screenshot mode: hold the pose. Re-applying every 15 frames keeps the
  // fighters in their posed state and the hit sparks fresh, however long the
  // browser runs before the capture, so the shot is the same every time.
  const posed = game;
  const holdPose = () => {
    if (posed.frame % 15 === 0) applyShot(posed, shot);
  };
  const origUpdate = posed.update.bind(posed);
  posed.update = () => {
    holdPose();
    origUpdate();
  };
  game.loop();
} else {
  game.loop();
}
