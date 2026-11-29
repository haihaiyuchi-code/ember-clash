// Boot and the one loop: input is read every frame, the match advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: menu, fight, paused and match end.
//
// ?shot=versus|fight|special|ko (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a
// screenshot. ?seed=N fixes the random stream for a shot.
import { FIGHTER_DEFS, MAX_HP, ROUNDS_TO_WIN, ROUND_TIME_SECONDS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createFighter, resetFighter, updateFighter } from './fighter.js';
import { resolveAttackHit, spawnProjectile, updateParticles, updateProjectiles } from './combat.js';
import { aiControls, createAi } from './ai.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawGame, SCREEN_FIGHT, SCREEN_MATCH_END, SCREEN_MENU, SCREEN_PAUSED } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const INTRO_FRAMES = 70;
const FIGHT_BANNER_AT = 40;
const KO_FRAMES = 110;
const ROUND_END_AUTO_FRAMES = 300;

const EMPTY_CONTROLS = {
  left: false, right: false, leftEdge: false, rightEdge: false,
  jump: false, block: false, light: false, heavy: false, special: false,
};
const NO_CONTROLS = { p1: EMPTY_CONTROLS, p2: EMPTY_CONTROLS };

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();

/** A fresh match: both fighters at full health, round 1 about to be announced. */
export function createMatch(mode, random) {
  return {
    mode,
    random,
    p1: createFighter(FIGHTER_DEFS.blaze, 440, 1),
    p2: createFighter(FIGHTER_DEFS.gale, 840, -1),
    round: 1,
    phase: 'intro',
    phaseFrame: 0,
    timerFrames: ROUND_TIME_SECONDS * 60,
    hitstop: 0,
    shake: 0,
    projectiles: [],
    particles: [],
    banner: { text: 'ROUND 1', sub: '', color: '#ffd23d', frames: INTRO_FRAMES, maxFrames: INTRO_FRAMES },
    roundWinner: null,
    matchWinner: null,
    displayHp1: MAX_HP,
    displayHp2: MAX_HP,
    koBy: null,
    ai: createAi(random),
  };
}

function setBanner(match, text, color, frames) {
  match.banner = { text, sub: '', color, frames, maxFrames: frames };
}

function startRound(match) {
  resetFighter(match.p1, 440, 1);
  resetFighter(match.p2, 840, -1);
  match.projectiles = [];
  match.particles = [];
  match.timerFrames = ROUND_TIME_SECONDS * 60;
  match.hitstop = 0;
  match.shake = 0;
  match.phase = 'intro';
  match.phaseFrame = 0;
  match.roundWinner = null;
  match.koBy = null;
  match.displayHp1 = MAX_HP;
  match.displayHp2 = MAX_HP;
  setBanner(match, `ROUND ${match.round}`, '#ffd23d', INTRO_FRAMES);
}

function enterKo(match, winner, bannerText, sound) {
  match.roundWinner = winner;
  match.phase = 'ko';
  match.phaseFrame = 0;
  winner.state = 'win';
  winner.stateFrame = 0;
  winner.attack = null;
  winner.vx = 0;
  setBanner(match, bannerText, '#ff4a3c', KO_FRAMES);
  match.shake = 8;
  if (sound) sound.ko();
}

function endRound(match, sound) {
  const winner = match.roundWinner;
  if (winner) winner.wins += 1;
  if (winner && winner.wins >= ROUNDS_TO_WIN) {
    match.matchWinner = winner;
    match.phase = 'matchEnd';
    match.phaseFrame = 0;
    if (sound) sound.win();
  } else {
    match.phase = 'roundEnd';
    match.phaseFrame = 0;
  }
}

function nextRound(match) {
  match.round += 1;
  startRound(match);
}

function fireSpecials(match, sound) {
  for (const f of [match.p1, match.p2]) {
    if (f.attack && f.attack.id === 'special' && f.attack.frame === f.attack.startup && !f.attack.spawned) {
      f.attack.spawned = true;
      spawnProjectile(match, f, f.attack);
      sound.special();
    }
  }
}

function soundForEvents(events, sound) {
  for (const event of events) {
    if (event === 'jumped') sound.jump();
    else if (event === 'dashed') sound.dash();
  }
}

/**
 * Advance the match one fixed step. `controls` holds this frame's P1/P2
 * snapshots; the CPU replaces P2's when the mode is cpu. `sound` may be null
 * (screenshot staging) and then nothing plays.
 */
export function stepMatch(match, controls, sound) {
  const { p1, p2 } = match;
  match.phaseFrame += 1;
  if (match.banner) {
    match.banner.frames -= 1;
    if (match.banner.frames <= 0) match.banner = null;
  }
  if (match.shake > 0) match.shake -= 1;
  // The white "recent damage" trail on the health bars chases the real value.
  for (const [key, f] of [['displayHp1', p1], ['displayHp2', p2]]) {
    match[key] += (f.hp - match[key]) * 0.12;
    if (Math.abs(f.hp - match[key]) < 0.5) match[key] = f.hp;
  }

  // Hitstop freezes the fighters (and the timer) for a few frames; the
  // sparks keep flying so the hit still reads.
  if (match.hitstop > 0) {
    match.hitstop -= 1;
    updateParticles(match, STEP);
    return;
  }

  switch (match.phase) {
    case 'intro': {
      updateFighter(p1, EMPTY_CONTROLS, p2);
      updateFighter(p2, EMPTY_CONTROLS, p1);
      updateParticles(match, STEP);
      if (match.phaseFrame === FIGHT_BANNER_AT) {
        setBanner(match, 'FIGHT!', '#ffd23d', 45);
        if (sound) sound.roundStart();
      }
      if (match.phaseFrame >= INTRO_FRAMES) {
        match.phase = 'fight';
        match.phaseFrame = 0;
      }
      break;
    }

    case 'fight': {
      match.timerFrames -= 1;
      let p2Controls = controls.p2;
      if (match.mode === 'cpu') {
        p2.projectileNear = match.projectiles.some(
          (pr) => pr.owner === p1 && Math.abs(pr.x - p2.x) < 300 && Math.sign(pr.vx) === Math.sign(p2.x - pr.x),
        );
        p2Controls = aiControls(match.ai, p2, p1);
      }
      const events1 = updateFighter(p1, controls.p1, p2);
      const events2 = updateFighter(p2, p2Controls, p1);
      if (sound) {
        soundForEvents(events1, sound);
        soundForEvents(events2, sound);
      }
      fireSpecials(match, sound ?? { special() {} });
      const result1 = resolveAttackHit(match, p1, p2);
      const result2 = resolveAttackHit(match, p2, p1);
      if (sound) {
        for (const result of [result1, result2]) {
          if (result === 'hit' || result === 'ko') sound.hit(result === 'ko');
          else if (result === 'block') sound.block();
        }
      }
      updateProjectiles(match, STEP);
      updateParticles(match, STEP);
      if (p1.hp <= 0 || p2.hp <= 0) {
        enterKo(match, p1.hp <= 0 ? p2 : p1, 'K.O.!', sound);
      } else if (match.timerFrames <= 0) {
        const winner = p1.hp === p2.hp ? null : p1.hp > p2.hp ? p1 : p2;
        if (winner) enterKo(match, winner, 'TIME UP', sound);
        else {
          match.roundWinner = null;
          match.phase = 'ko';
          match.phaseFrame = 0;
          setBanner(match, 'TIME UP — DRAW', '#ffd23d', KO_FRAMES);
        }
      }
      break;
    }

    case 'ko': {
      // Slow motion: the fighters and projectiles only move every third step
      // while the K.O. banner is up.
      if (match.phaseFrame % 3 === 0) {
        updateFighter(p1, EMPTY_CONTROLS, p2);
        updateFighter(p2, EMPTY_CONTROLS, p1);
        updateProjectiles(match, STEP);
      }
      updateParticles(match, STEP);
      if (match.phaseFrame >= KO_FRAMES) endRound(match, sound);
      break;
    }

    case 'roundEnd': {
      updateFighter(p1, EMPTY_CONTROLS, p2);
      updateFighter(p2, EMPTY_CONTROLS, p1);
      updateParticles(match, STEP);
      if (match.phaseFrame >= ROUND_END_AUTO_FRAMES) nextRound(match);
      break;
    }

    default:
      break;
  }
}

function runShot(name) {
  const game = {
    screen: SCREEN_FIGHT,
    match: createMatch('versus', createRandom(seed)),
    time: 1.2,
  };
  stageShot(name, game.match, (m, c) => stepMatch(m, c, null));
  const ctx = canvas.getContext('2d');
  let painted = 0;
  function paint() {
    drawGame(ctx, game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const game = {
    screen: SCREEN_MENU,
    mode: 'versus',
    menuIndex: 0,
    menuFighter1: createFighter(FIGHTER_DEFS.blaze, 380, 1),
    menuFighter2: createFighter(FIGHTER_DEFS.gale, 900, -1),
    menuButtons: [
      { x: 440, y: 300, w: 400, h: 76, label: 'TWO PLAYERS', hint: 'P1 vs P2 on one keyboard' },
      { x: 440, y: 400, w: 400, h: 76, label: 'VS CPU', hint: 'Fight the computer opponent' },
    ],
    match: createMatch('versus', createRandom(seed)),
    time: 0,
  };
  const ctx = canvas.getContext('2d');
  let accumulator = 0;
  let last = performance.now();

  // A test hook, only with ?probe=1: lets an automated play-test read the
  // match (positions, health, phase) without changing how the game plays.
  if (params.get('probe')) window.__emberProbe = game;

  function announce(message) {
    status.textContent = message;
  }

  function startMatch(mode) {
    game.mode = mode;
    game.match = createMatch(mode, createRandom(Math.floor(Math.random() * 4294967296)));
    game.screen = SCREEN_FIGHT;
    input.flush();
    announce(mode === 'cpu' ? 'Versus CPU. Fight!' : 'Two players. Fight!');
  }

  function handleMenu(actions) {
    if (actions.up) game.menuIndex = (game.menuIndex + 1) % 2;
    if (actions.down) game.menuIndex = (game.menuIndex + 1) % 2;
    for (const click of actions.clicks) {
      for (let i = 0; i < game.menuButtons.length; i += 1) {
        const b = game.menuButtons[i];
        if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
          audio.unlock();
          startMatch(i === 0 ? 'versus' : 'cpu');
          return;
        }
      }
    }
    if (actions.confirm) {
      audio.unlock();
      startMatch(game.menuIndex === 0 ? 'versus' : 'cpu');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    game.time += dt;
    const controls = input.controls();
    const actions = input.takeActions();

    if (game.screen === SCREEN_MENU) {
      handleMenu(actions);
    } else if (game.screen === SCREEN_FIGHT) {
      if (actions.pause) {
        game.screen = SCREEN_PAUSED;
        announce('Paused.');
      } else {
        accumulator += dt;
        while (accumulator >= STEP && game.screen === SCREEN_FIGHT) {
          if (game.match.phase === 'matchEnd') {
            game.screen = SCREEN_MATCH_END;
            announce(`${game.match.matchWinner ? game.match.matchWinner.def.name : 'Nobody'} wins the match.`);
            break;
          }
          stepMatch(game.match, controls, audio);
          accumulator -= STEP;
        }
        if (game.match.phase === 'matchEnd') game.screen = SCREEN_MATCH_END;
        if (game.match.phase === 'roundEnd' && (actions.restart || actions.clicks.length > 0)) {
          // Between rounds R (or a click) starts the next round, not a new match.
          nextRound(game.match);
        } else if (actions.restart) {
          startMatch(game.mode);
        }
      }
    } else if (game.screen === SCREEN_PAUSED) {
      if (actions.pause || actions.confirm) {
        game.screen = SCREEN_FIGHT;
        announce('Playing.');
      } else if (actions.restart) startMatch(game.mode);
    } else if (game.screen === SCREEN_MATCH_END) {
      if (actions.restart || actions.clicks.length > 0) startMatch(game.mode);
      else if (actions.pause) game.screen = SCREEN_MENU;
    }

    drawGame(ctx, game);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === SCREEN_FIGHT) {
      game.screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Clash. Choose two players or versus CPU, then fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
