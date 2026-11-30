// Ember & Tide — Duel at Sunset Dojo.
// config.js: every tunable number, the two fighters, the controls and the stage.
// One job only: constants. No logic lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 612;
export const GRAVITY = 0.9;
export const WALK_SPEED = 4.6;
export const JUMP_SPEED = -15.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 25;
export const HITSTOP_LIGHT = 4;
export const HITSTOP_HEAVY = 8;

export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'the Flame Dancer',
    skin: '#e2483a',
    dark: '#8f1d16',
    light: '#ffb347',
    glow: '#ff7a3c',
    trim: '#ffd166',
    // Short, fast fists. Punch is quick and cheap; kick reaches a little farther.
    punch: { damage: 6, range: 78, startup: 4, active: 3, recover: 7, push: 3, stun: 11 },
    kick: { damage: 10, range: 104, startup: 8, active: 4, recover: 12, push: 6, stun: 16 },
    special: { damage: 12, speed: 9, size: 18, color: '#ff8c2e', name: 'Fireball', push: 7, stun: 18 },
    walkSpeed: 5.0,
    jumpSpeed: -16.0,
  },
  tide: {
    id: 'tide',
    name: 'TIDE',
    title: 'the Still Water',
    skin: '#2e86c1',
    dark: '#14456e',
    light: '#7fd4ff',
    glow: '#3fb7ff',
    trim: '#bfe9ff',
    // Longer legs, heavier hits. Slower to start, harder to stop.
    punch: { damage: 7, range: 84, startup: 6, active: 3, recover: 9, push: 4, stun: 13 },
    kick: { damage: 12, range: 118, startup: 10, active: 4, recover: 14, push: 8, stun: 19 },
    special: { damage: 12, speed: 8, size: 20, color: '#59c2ff', name: 'Ice Shard', push: 8, stun: 18 },
    walkSpeed: 4.3,
    jumpSpeed: -15.0,
  },
};

// Keyboard map. Player 1 on the left hand, Player 2 on the arrows.
export const CONTROLS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    punch: 'Comma', kick: 'Period', special: 'Slash',
  },
};

export const STAGE = {
  name: 'Sunset Dojo',
  skyTop: '#2b1a4e',
  skyMid: '#c94b6d',
  skyLow: '#ff9a5c',
  sun: '#ffd166',
  mountainFar: '#5b2a52',
  mountainNear: '#3a1c40',
  floor: '#6b4226',
  floorDark: '#4a2c17',
  floorLine: '#8a5a33',
  lantern: '#ff5a4e',
};
