// One fighter: the state machine (idle / walk / dash / jump / attack / block /
// hit / ko / win), its move data and its hit and hurt boxes. It knows nothing
// about the other fighter except which way to face; combat.js decides hits.
import {
  ARENA_LEFT, ARENA_RIGHT, CHIP_DAMAGE, DASH_FRAMES, DASH_SPEED, FLOOR_Y, GRAVITY,
  JUMP_SPEED, MAX_HP, MAX_METER, MOVES,
} from './config.js';

const DASH_TAP_WINDOW = 16; // frames between two taps of one direction to dash

export function createFighter(def, x, facing) {
  return {
    def,
    x, y: FLOOR_Y,
    vx: 0, vy: 0,
    facing,
    hp: MAX_HP,
    meter: 0,
    state: 'idle',
    stateFrame: 0,
    attack: null,
    onGround: true,
    blocking: false,
    blockstun: 0,
    flash: 0,
    walkPhase: 0,
    lastTapDir: 0,
    lastTapFrame: -999,
    frame: 0,
    wins: 0,
    // A move pressed while the fighter is still busy: held for a few frames
    // and fired the moment the fighter is free, so inputs never feel dropped.
    buffer: null,
  };
}

export function resetFighter(f, x, facing) {
  f.x = x;
  f.y = FLOOR_Y;
  f.vx = 0;
  f.vy = 0;
  f.facing = facing;
  f.hp = MAX_HP;
  f.meter = 0;
  f.state = 'idle';
  f.stateFrame = 0;
  f.attack = null;
  f.onGround = true;
  f.blocking = false;
  f.blockstun = 0;
  f.flash = 0;
  f.buffer = null;
}

/** The body box other attacks test against: x is the centre. */
export function fighterHurtbox(f) {
  const h = f.state === 'ko' ? 46 : f.def.height;
  const w = f.def.width;
  return { x: f.x - w / 2, y: f.y - h, w, h };
}

/** This fighter's move data with its own numbers folded in. */
export function moveData(f, moveId) {
  const base = MOVES[moveId];
  const move = { ...base };
  if (moveId === 'light') {
    move.damage = f.def.lightDamage;
    move.startup = f.def.lightStartup;
  } else if (moveId === 'heavy') {
    move.damage = f.def.heavyDamage;
    move.reach = f.def.heavyReach;
  } else if (moveId === 'special') {
    move.projectileSpeed = f.def.specialSpeed;
  }
  return move;
}

export function startAttack(f, moveId) {
  const move = moveData(f, moveId);
  f.attack = { ...move, frame: 0, hasHit: false, spawned: false };
  f.state = 'attack';
  f.stateFrame = 0;
  f.vx = 0;
}

/** The live hitbox of the current attack, or null outside its active frames. */
export function fighterAttackBox(f) {
  const attack = f.attack;
  if (!attack || f.state !== 'attack') return null;
  if (attack.frame < attack.startup || attack.frame >= attack.startup + attack.active) return null;
  const front = f.x + (f.facing * f.def.width) / 2;
  const reach = attack.reach;
  return {
    x: f.facing > 0 ? front : front - reach,
    y: f.y - f.def.height + 18,
    w: reach,
    h: attack.height,
  };
}

function enterState(f, state) {
  f.state = state;
  f.stateFrame = 0;
}

function tryDash(f, control) {
  const dir = control.leftEdge ? -1 : control.rightEdge ? 1 : 0;
  if (dir === 0) return false;
  if (f.lastTapDir === dir && f.frame - f.lastTapFrame <= DASH_TAP_WINDOW) {
    f.vx = dir * DASH_SPEED;
    enterState(f, 'dash');
    f.lastTapDir = 0;
    return true;
  }
  f.lastTapDir = dir;
  f.lastTapFrame = f.frame;
  return false;
}

function tryStartMove(f, moveId, events) {
  if (moveId === 'special') {
    if (f.meter < MAX_METER) return false;
    f.meter = 0;
    startAttack(f, 'special');
    events.push('special');
    return true;
  }
  startAttack(f, moveId);
  events.push('attacked');
  return true;
}

/**
 * Advance one fighter one fixed step. `control` is this fighter's snapshot
 * (held directions, edge attacks); `opponent` is only used to face it.
 * Returns event names the loop turns into sound: jumped, dashed, attacked.
 */
export function updateFighter(f, control, opponent) {
  const events = [];
  f.frame += 1;
  f.stateFrame += 1;
  if (f.flash > 0) f.flash -= 1;
  if (f.blockstun > 0) f.blockstun -= 1;

  // A move pressed while the fighter is busy is buffered for a few frames and
  // fires when the fighter is free again; a guard held down keeps the buffer
  // waiting instead of dropping it. Buffering is what makes inputs feel
  // responsive when they land a frame or two before a recovery ends.
  const requested = control.light ? 'light' : control.heavy ? 'heavy' : control.special ? 'special' : null;
  if (requested && (f.state === 'attack' || f.state === 'hit' || f.state === 'dash' || f.state === 'jump')) {
    f.buffer = { move: requested, ttl: 10 };
  } else if (f.buffer) {
    f.buffer.ttl -= 1;
    if (f.buffer.ttl <= 0) f.buffer = null;
  }

  // Face the opponent whenever standing free on the ground.
  if (f.onGround && (f.state === 'idle' || f.state === 'walk' || f.state === 'block')) {
    f.facing = opponent.x >= f.x ? 1 : -1;
  }

  switch (f.state) {
    case 'ko':
      // The loser flies back, lands, and stays down; friction stops the slide.
      if (f.onGround) f.vx *= 0.9;
      break;

    case 'win':
      f.vx = 0;
      break;

    case 'hit': {
      // Hitstun ends by frame count; knockback decays on the ground.
      if (f.stateFrame >= f.stunFrames) enterState(f, 'idle');
      if (f.onGround) f.vx *= 0.86;
      break;
    }

    case 'attack': {
      const attack = f.attack;
      attack.frame += 1;
      if (attack.frame >= attack.startup + attack.active + attack.recovery) {
        f.attack = null;
        enterState(f, 'idle');
      }
      break;
    }

    case 'dash': {
      if (f.stateFrame >= DASH_FRAMES) {
        f.vx = 0;
        enterState(f, 'idle');
      }
      break;
    }

    case 'jump': {
      // Air control is weaker than ground control; attacks wait for landing.
      const dir = (control.right ? 1 : 0) - (control.left ? 1 : 0);
      f.vx = dir * f.def.walkSpeed * 0.55;
      break;
    }

    default: {
      // Idle, walk or block: free to move, jump, guard or start a move.
      if (f.blockstun > 0) {
        f.blocking = true;
        f.vx = 0;
        break;
      }
      // A buffered move fires the moment the fighter is free and not
      // guarding; a fresh press this frame wins over the buffer.
      const queued = f.buffer ? f.buffer.move : null;
      const wanted = control.light ? 'light' : control.heavy ? 'heavy' : control.special ? 'special' : queued;
      if (wanted && !control.block) {
        f.buffer = null;
        if (tryStartMove(f, wanted, events)) break;
        // A special without a full meter is dropped, not retried.
        if (wanted !== 'special') break;
      }
      if (control.block) {
        enterState(f, 'block');
        f.blocking = true;
        f.vx = 0;
        break;
      }
      f.blocking = false;
      if (control.jump && f.onGround) {
        f.vy = -JUMP_SPEED;
        f.onGround = false;
        enterState(f, 'jump');
        events.push('jumped');
        break;
      }
      if (tryDash(f, control)) {
        events.push('dashed');
        break;
      }
      const dir = (control.right ? 1 : 0) - (control.left ? 1 : 0);
      if (dir !== 0) {
        f.vx = dir * f.def.walkSpeed;
        if (f.state !== 'walk') enterState(f, 'walk');
        f.walkPhase += 0.22;
      } else {
        f.vx = 0;
        if (f.state !== 'idle') enterState(f, 'idle');
      }
      break;
    }
  }

  // Leaving block: the guard drops the moment the key is released.
  if (f.state === 'block' && !control.block && f.blockstun <= 0) {
    f.blocking = false;
    enterState(f, 'idle');
  }

  // Gravity and the floor.
  if (!f.onGround || f.vy !== 0) {
    f.vy += GRAVITY * (1 / 60);
    f.y += f.vy * (1 / 60);
    if (f.y >= FLOOR_Y) {
      f.y = FLOOR_Y;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') enterState(f, 'idle');
    }
  }
  f.x += f.vx * (1 / 60);
  f.x = Math.max(ARENA_LEFT + f.def.width / 2, Math.min(ARENA_RIGHT - f.def.width / 2, f.x));

  // Fighters cannot walk through each other: push apart on overlap.
  const push = (f.def.width + opponent.def.width) / 2 - 6;
  const gap = f.x - opponent.x;
  if (Math.abs(gap) < push && f.y > FLOOR_Y - f.def.height && opponent.y > FLOOR_Y - opponent.def.height) {
    const side = gap >= 0 ? 1 : -1;
    f.x = opponent.x + side * push;
  }

  return events;
}

/** Put a fighter into hitstun with knockback; returns true when it was a KO. */
export function applyHit(f, move, direction) {
  f.hp = Math.max(0, f.hp - move.damage);
  f.flash = 6;
  if (f.hp <= 0) {
    f.state = 'ko';
    f.stateFrame = 0;
    f.attack = null;
    f.vx = direction * move.pushback * 1.4;
    f.vy = -260;
    f.onGround = false;
    return true;
  }
  f.state = 'hit';
  f.stateFrame = 0;
  f.stunFrames = move.hitstun;
  f.attack = null;
  f.vx = direction * move.pushback;
  return false;
}

/** A blocked hit: small chip damage, blockstun, a short pushback. */
export function applyBlock(f, move, direction) {
  f.hp = Math.max(1, f.hp - CHIP_DAMAGE);
  f.blockstun = 10;
  f.state = 'block';
  f.stateFrame = 0;
  f.blocking = true;
  f.attack = null;
  f.vx = direction * 90;
}
