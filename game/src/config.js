// Ember Clash: every number that tunes the fight lives here, so balance changes
// touch one file. All times are in frames at 60 frames a second.
export const STEP = 1 / 60;
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const FLOOR_Y = 566;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = VIEW_WIDTH - 70;
export const GRAVITY = 2100;
export const JUMP_SPEED = 760;
export const WALK_SPEED_BLAZE = 235;
export const WALK_SPEED_GALE = 295;
export const DASH_SPEED = 620;
export const DASH_FRAMES = 9;
export const ROUND_TIME_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const METER_ON_DEAL_HIT = 20;
export const METER_ON_TAKE_HIT = 14;
export const METER_ON_BLOCK = 10;
export const CHIP_DAMAGE = 2;

// One move entry: startup frames before the hitbox is live, active frames the
// hitbox stays out, recovery frames before the fighter can act again, plus the
// reach, damage, knockback, hitstun and hitstop it deals.
export const MOVES = {
  light: {
    id: 'light', startup: 4, active: 3, recovery: 9,
    reach: 78, height: 26, damage: 6, pushback: 150, hitstun: 13, hitstop: 4,
  },
  heavy: {
    id: 'heavy', startup: 9, active: 4, recovery: 17,
    reach: 118, height: 30, damage: 12, pushback: 320, hitstun: 19, hitstop: 7,
  },
  special: {
    id: 'special', startup: 12, active: 2, recovery: 22,
    reach: 60, height: 26, damage: 8, pushback: 260, hitstun: 16, hitstop: 6,
    projectileSpeed: 470, projectileDamage: 10,
  },
};

// Per-fighter tuning: Blaze hits harder and reaches further but walks slower;
// Gale is quicker, recovers faster, and her wind slash flies faster.
export const FIGHTER_DEFS = {
  blaze: {
    id: 'blaze',
    name: 'BLAZE',
    title: 'Ember Fist',
    height: 158,
    width: 66,
    walkSpeed: WALK_SPEED_BLAZE,
    body: '#e8542f',
    bodyDark: '#a83218',
    trim: '#ffc23d',
    skin: '#f2b183',
    hair: '#ff7a1a',
    lightDamage: 7,
    heavyDamage: 13,
    heavyReach: 126,
    lightStartup: 4,
    specialSpeed: 430,
    specialColor: '#ff6a1f',
  },
  gale: {
    id: 'gale',
    name: 'GALE',
    title: 'Storm Blade',
    height: 146,
    width: 56,
    walkSpeed: WALK_SPEED_GALE,
    body: '#2fa8a0',
    bodyDark: '#17655f',
    trim: '#aef2e8',
    skin: '#e8c39a',
    hair: '#7fe3d8',
    lightDamage: 5,
    heavyDamage: 11,
    heavyReach: 112,
    lightStartup: 3,
    specialSpeed: 560,
    specialColor: '#5fe8d8',
  },
};

// Keyboard map. P1 on the left hand, P2 on the right hand; e.code is used so
// the layout never depends on the keyboard language.
export const KEYS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    light: 'KeyF', heavy: 'KeyG', special: 'KeyH',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    light: 'Comma', heavy: 'Period', special: 'Slash',
  },
};
export const KEY_PAUSE = 'KeyP';
export const KEY_RESTART = 'KeyR';
export const KEY_CONFIRM = 'Enter';
