// The CPU opponent: a small decision maker that walks into range, pokes,
// blocks an incoming attack, jumps over a projectile now and then, and spends
// a full meter on a special. It reads the same control shape as a keyboard
// player, so the match never knows the difference.
export function createAi(random) {
  return {
    random,
    // How many frames until the next decision is reconsidered.
    thinkIn: 0,
    // The held plan between decisions: 'approach' | 'retreat' | 'hold' | 'block'.
    plan: 'approach',
    planFrames: 0,
  };
}

const EMPTY = {
  left: false, right: false, leftEdge: false, rightEdge: false,
  jump: false, block: false, light: false, heavy: false, special: false,
};

/**
 * Decide this frame's controls for `me` against `foe`. Decisions are remade
 * every few frames so the CPU reacts but never reads the player's input the
 * same frame it is pressed.
 */
export function aiControls(ai, me, foe) {
  const distance = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 1 : -1;
  const controls = { ...EMPTY };
  const rand = ai.random;

  ai.thinkIn -= 1;
  ai.planFrames += 1;
  if (ai.thinkIn <= 0) {
    ai.thinkIn = 6 + Math.floor(rand.next() * 10);
    if (foe.state === 'attack' && distance < 190 && rand.next() < 0.55) {
      ai.plan = 'block';
    } else if (distance > 150) {
      ai.plan = rand.next() < 0.82 ? 'approach' : 'hold';
    } else if (distance < 60) {
      ai.plan = rand.next() < 0.25 ? 'retreat' : 'hold';
    } else {
      ai.plan = 'hold';
    }
    ai.planFrames = 0;
  }

  // A projectile on the way in: jump it, or stand and block it.
  const incoming = foe.projectileNear;
  if (incoming && me.onGround && rand.next() < 0.5) {
    controls.jump = true;
    return controls;
  }

  switch (ai.plan) {
    case 'approach':
      if (toward > 0) controls.right = true;
      else controls.left = true;
      break;
    case 'retreat':
      if (toward > 0) controls.left = true;
      else controls.right = true;
      break;
    case 'block':
      controls.block = true;
      break;
    default:
      break;
  }

  // In range: poke. Light is quick and safe, heavy reaches further, and a
  // full meter is spent on a special when the foe is not already point blank.
  if (me.onGround && me.state !== 'attack' && me.state !== 'hit') {
    if (me.meter >= 100 && distance > 130 && distance < 520 && rand.next() < 0.3) {
      controls.special = true;
    } else if (distance <= 80 && rand.next() < 0.16) {
      controls.light = true;
    } else if (distance > 80 && distance <= 125 && rand.next() < 0.12) {
      controls.heavy = true;
    } else if (distance <= 125 && rand.next() < 0.04) {
      controls.heavy = true;
    }
    // A short hop over a crouching guard now and then, to keep it honest.
    if (distance > 90 && distance < 220 && rand.next() < 0.02) controls.jump = true;
  }
  return controls;
}
