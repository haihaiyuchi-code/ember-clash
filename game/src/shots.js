// The screenshot scenes behind ?shot=versus|fight|special|ko. Each one plays
// the real rules forward from a fresh match for a fixed number of steps,
// steered by scripted controls, and freezes on a game state (a hit landing,
// a projectile closing in, a KO) rather than on a clock — so the same seed
// always gives the same frame, and the frame is what a real game looks like.
// Nothing here is staged by hand in the renderer.
import { STEP } from './config.js';

function emptyControls() {
  return {
    left: false, right: false, leftEdge: false, rightEdge: false,
    jump: false, block: false, light: false, heavy: false, special: false,
  };
}

function pair(p1, p2) {
  return { p1, p2 };
}

function runSteps(match, step, frames, controlFn) {
  for (let i = 0; i < frames; i += 1) {
    step(match, controlFn ? controlFn(i, match) : pair(emptyControls(), emptyControls()));
  }
}

/** Step until `done(match)` is true or `maxSeconds` elapse, whichever first. */
function runUntil(match, step, maxSeconds, done, controlFn) {
  const limit = Math.round(maxSeconds / STEP);
  for (let i = 0; i < limit; i += 1) {
    step(match, controlFn ? controlFn(i, match) : pair(emptyControls(), emptyControls()));
    if (done(match)) break;
  }
}

function freshFight(match) {
  match.phase = 'fight';
  match.phaseFrame = 0;
  match.banner = null;
  match.timerFrames = 60 * 60;
  match.hitstop = 0;
  match.projectiles = [];
  match.particles = [];
}

/** The cover: both fighters facing off at full health under the FIGHT! call. */
function stageVersus(match, step) {
  runUntil(match, step, 3, (m) => m.phase === 'fight' && m.banner && m.banner.text === 'FIGHT!');
}

/** Mid-fight: Blaze walks in and lands a heavy kick — freeze on the hit. */
function stageFight(match, step) {
  freshFight(match);
  match.p1.hp = 100;
  match.p2.hp = 82;
  match.p1.meter = 34;
  match.p2.meter = 22;
  let attacked = false;
  runUntil(match, step, 6, (m) => m.hitstop > 0, (i, m) => {
    const p1 = emptyControls();
    const p2 = emptyControls();
    const distance = Math.abs(m.p2.x - m.p1.x);
    if (!attacked && distance > 118) p1.right = true;
    else if (!attacked) {
      p1.heavy = true;
      attacked = true;
    }
    return pair(p1, p2);
  });
}

/** The special: Blaze fires his ember blast at a blocking Gale — freeze on
 * the impact frame: the fireball's leading edge just touching Gale's guard,
 * blue block sparks already bursting at the contact point. The projectile
 * itself is removed by the very step that resolves the hit (see
 * updateProjectiles in combat.js), so the scene stops *before* that step:
 * the last frame the fireball is still drawn, pressed against the guard.
 * The guard shimmer has been sparking since the fireball came within 150px,
 * so fresh blue sparks are already flying at the contact point. */
function stageSpecial(match, step) {
  freshFight(match);
  match.p1.x = 420;
  match.p1.meter = 100;
  match.p2.x = 880;
  match.p2.hp = 91;
  let fired = false;
  const controls = () => {
    const p1 = emptyControls();
    const p2 = emptyControls();
    p2.block = true;
    if (!fired) {
      p1.special = true;
      fired = true;
    }
    return pair(p1, p2);
  };
  const limit = Math.round(6 / STEP);
  for (let i = 0; i < limit; i += 1) {
    // Stop before the step whose projectile update would land the hit:
    // advance the projectile one step in our heads and test the same box
    // overlap combat.js tests (hitbox 32x28 around the projectile centre
    // against the defender's hurtbox). Breaking here leaves the fireball
    // one step short of the guard — its leading edge on the hurtbox edge.
    const p = match.projectiles[0];
    if (p) {
      const defender = p.owner === match.p1 ? match.p2 : match.p1;
      const nextX = p.x + p.vx * STEP;
      const box = { x: nextX - 16, y: p.y - 14, w: 32, h: 28 };
      const hurt = {
        x: defender.x - defender.def.width / 2,
        y: defender.y - defender.def.height,
        w: defender.def.width,
        h: defender.def.height,
      };
      const overlaps = box.x < hurt.x + hurt.w && box.x + box.w > hurt.x
        && box.y < hurt.y + hurt.h && box.y + box.h > hurt.y;
      if (overlaps) break;
    }
    step(match, controls());
  }
}

/** The finish: Gale at 10 health takes a heavy kick — freeze on the K.O.
 * banner with the winner posing and the loser on the floor. */
function stageKo(match, step) {
  freshFight(match);
  match.p1.x = 700;
  match.p2.x = 840;
  match.p2.hp = 10;
  match.p1.wins = 1;
  let attacked = false;
  runUntil(match, step, 6, (m) => m.phase === 'ko', (i, m) => {
    const p1 = emptyControls();
    const p2 = emptyControls();
    const distance = Math.abs(m.p2.x - m.p1.x);
    if (!attacked && distance > 118) p1.right = true;
    else if (!attacked) {
      p1.heavy = true;
      attacked = true;
    }
    return pair(p1, p2);
  });
  // Let the slow-motion KO play out: the loser lands and lies flat while the
  // winner holds the victory pose under the banner.
  runSteps(match, step, 60);
}

/**
 * Set `match` to the named scene (versus, fight, special or ko; any other
 * name is versus) by playing the real match forward with scripted controls.
 */
export function stageShot(name, match, step) {
  if (name === 'fight') stageFight(match, step);
  else if (name === 'special') stageSpecial(match, step);
  else if (name === 'ko') stageKo(match, step);
  else stageVersus(match, step);
}
