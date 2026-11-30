// fighter.js: one fighter's body, state machine and combat.
// One job only: how a fighter moves, attacks, blocks, takes hits and falls.
// It knows nothing about drawing or sound; it reports events instead.

import {
  GROUND_Y, GRAVITY, MAX_HEALTH, MAX_METER, SPECIAL_COST,
} from './config.js';

export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  CROUCH: 'crouch',
  BLOCK: 'block',
  PUNCH: 'punch',
  KICK: 'kick',
  SPECIAL: 'special',
  HIT: 'hit',
  BLOCKSTUN: 'blockstun',
  DOWN: 'down',
  WIN: 'win',
};

let nextId = 1;

export class Fighter {
  constructor(def, x, facing) {
    this.id = nextId++;
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.state = STATE.IDLE;
    this.stateTime = 0;
    this.health = MAX_HEALTH;
    this.meter = 30;
    this.roundsWon = 0;
    this.onGround = true;
    this.attackHasHit = false;
    this.blocking = false;
    this.walkCycle = 0;
    // Events the game loop consumes each frame: { type, ... }.
    this.events = [];
  }

  get width() {
    return 54;
  }

  get height() {
    return this.state === STATE.CROUCH || this.state === STATE.BLOCK ? 96 : 132;
  }

  get busy() {
    return [
      STATE.PUNCH, STATE.KICK, STATE.SPECIAL,
      STATE.HIT, STATE.BLOCKSTUN, STATE.DOWN, STATE.WIN,
    ].includes(this.state);
  }

  get attack() {
    if (this.state === STATE.PUNCH) return this.def.punch;
    if (this.state === STATE.KICK) return this.def.kick;
    return null;
  }

  get attackBox() {
    const atk = this.attack;
    if (!atk) return null;
    // The striking limb only exists during the active frames.
    if (this.stateTime < atk.startup || this.stateTime >= atk.startup + atk.active) return null;
    const reach = this.facing === 1
      ? { x: this.x + this.width / 2, w: atk.range }
      : { x: this.x - this.width / 2 - atk.range, w: atk.range };
    const top = this.state === STATE.KICK ? this.y - 96 : this.y - 108;
    return { x: reach.x, y: top, w: reach.w, h: 52 };
  }

  get hurtBox() {
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height,
      w: this.width,
      h: this.height,
    };
  }

  setState(state) {
    this.state = state;
    this.stateTime = 0;
    if (state === STATE.PUNCH || state === STATE.KICK) this.attackHasHit = false;
  }

  startPunch() {
    if (this.busy || !this.onGround) return false;
    this.setState(STATE.PUNCH);
    this.events.push({ type: 'swing', heavy: false });
    return true;
  }

  startKick() {
    if (this.busy || !this.onGround) return false;
    this.setState(STATE.KICK);
    this.events.push({ type: 'swing', heavy: true });
    return true;
  }

  startSpecial() {
    if (this.busy || !this.onGround) return false;
    if (this.meter < SPECIAL_COST) {
      this.events.push({ type: 'denied' });
      return false;
    }
    this.meter -= SPECIAL_COST;
    this.setState(STATE.SPECIAL);
    return true;
  }

  takeHit(atk, fromX) {
    if (this.state === STATE.DOWN || this.state === STATE.WIN) return null;
    // A block only works against an attacker standing on the side you face.
    const blocked = this.blocking && this.onGround && Math.sign(fromX - this.x) === this.facing;
    if (blocked) {
      const chip = Math.max(1, Math.round(atk.damage * 0.15));
      this.health = Math.max(0, this.health - chip);
      this.meter = Math.min(MAX_METER, this.meter + 6);
      this.setState(STATE.BLOCKSTUN);
      this.vx = Math.sign(this.x - fromX) * atk.push * 0.4;
      this.events.push({ type: 'block', damage: chip });
      return { blocked: true, damage: chip, stun: atk.stun };
    }
    this.health = Math.max(0, this.health - atk.damage);
    this.meter = Math.min(MAX_METER, this.meter + 8);
    this.setState(this.health <= 0 ? STATE.DOWN : STATE.HIT);
    this.vx = Math.sign(this.x - fromX) * atk.push;
    this.events.push({ type: 'hit', damage: atk.damage, ko: this.health <= 0 });
    return { blocked: false, damage: atk.damage, stun: atk.stun };
  }

  gainMeter(amount) {
    this.meter = Math.min(MAX_METER, this.meter + amount);
  }

  update(intent, foe) {
    this.events.length = 0;
    this.stateTime += 1;

    // Timed states end on their own schedule.
    if (this.state === STATE.PUNCH || this.state === STATE.KICK) {
      const atk = this.attack;
      if (this.stateTime >= atk.startup + atk.active + atk.recover) this.setState(STATE.IDLE);
    } else if (this.state === STATE.SPECIAL) {
      if (this.stateTime === 10) {
        this.events.push({ type: 'projectile', def: this.def.special, x: this.x, y: this.y - 96, dir: this.facing });
      }
      if (this.stateTime >= 22) this.setState(STATE.IDLE);
    } else if (this.state === STATE.HIT) {
      if (this.stateTime >= 14) this.setState(STATE.IDLE);
    } else if (this.state === STATE.BLOCKSTUN) {
      if (this.stateTime >= 10) this.setState(STATE.IDLE);
    }

    if (!this.busy) {
      // Face the foe, always.
      this.facing = foe.x >= this.x ? 1 : -1;
      if (intent.punch) this.startPunch();
      else if (intent.kick) this.startKick();
      else if (intent.special) this.startSpecial();
      else if (intent.block && this.onGround) {
        this.setState(intent.move !== 0 ? STATE.CROUCH : STATE.BLOCK);
        this.blocking = true;
      } else if (intent.jump && this.onGround) {
        this.vy = this.def.jumpSpeed;
        this.onGround = false;
        this.setState(STATE.JUMP);
        this.events.push({ type: 'jump' });
      } else if (intent.move !== 0 && this.onGround) {
        this.setState(STATE.WALK);
        this.walkCycle += 0.25;
        this.vx = intent.move * this.def.walkSpeed;
      } else if (this.onGround) {
        this.setState(STATE.IDLE);
        this.vx = 0;
      }
    }
    if (this.state !== STATE.BLOCK && this.state !== STATE.CROUCH) this.blocking = false;

    // Gravity and floor.
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === STATE.JUMP) this.setState(STATE.IDLE);
      }
    }

    // Walk velocity only applies while walking; knockback decays.
    if (this.state === STATE.WALK) {
      this.x += this.vx;
    } else if (this.state === STATE.HIT || this.state === STATE.BLOCKSTUN || this.state === STATE.DOWN) {
      this.x += this.vx;
      this.vx *= 0.82;
      if (Math.abs(this.vx) < 0.3) this.vx = 0;
    }

    // Stay on the stage and never overlap the foe's body.
    this.x = Math.max(70, Math.min(1210, this.x));
    const minGap = 62;
    if (foe && Math.abs(this.x - foe.x) < minGap && Math.abs(this.y - foe.y) < 120) {
      const push = (minGap - Math.abs(this.x - foe.x)) / 2;
      this.x += this.x < foe.x ? -push : push;
      this.x = Math.max(70, Math.min(1210, this.x));
    }
    return this.events;
  }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = MAX_HEALTH;
    this.meter = 30;
    this.onGround = true;
    this.blocking = false;
    this.setState(STATE.IDLE);
  }
}
