# Ember Clash — a two-player fighting game

[![make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/haihaiyuchi-code/ember-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/haihaiyuchi-code/ember-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

Ember Clash — a two-player fighting game for the make.fun "best two-player fighting game" bounty.

A complete 2D fighting game that runs offline in a desktop browser from its
own static files. Two original fighters square off in a dusk arena: **Blaze**,
a bulky ember fist-fighter in orange and red, and **Gale**, a slim storm
blade-fighter in teal. Best of three rounds, 60 seconds a round.

## How to play

Open `game/index.html` (or run `node serve.ts` and open
http://localhost:8080). No network, no installs, no files besides the ones
in `game/`.

| | Player 1 — Blaze | Player 2 — Gale |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Light punch | F | , |
| Heavy kick | G | . |
| Special | H (full meter) | / (full meter) |

Double-tap a direction to dash. **P** pauses, **R** restarts the match.
Click the menu buttons (or use ↑/↓ + Enter) to choose **Two Players** or
**VS CPU**.

## The fighters

- **Blaze** — slower on his feet, harder hitting, longer heavy kick, a
  slower ember blast. Wins the close game.
- **Gale** — quicker walk and light punch, a faster wind slash, slightly
  less damage. Wins by poking and punishing.

## The rules

- **Best of 3**, 60-second rounds. Win a round by KO or by having more
  health when time runs out; first to two rounds takes the match.
- **Meter** builds when you land hits, take hits, or block. A full meter
  fires your special: Blaze's ember blast, Gale's wind slash — a projectile
  that crosses the stage.
- **Blocking** cuts a hit to small chip damage and builds meter, but you
  cannot block forever: chip damage adds up, and a blocked hit still pushes
  you back.
- Hits land with **hitstop** (the action freezes for a few frames),
  knockback, hitstun and a screen shake on heavy hits; a KO plays in slow
  motion under a big **K.O.** banner.
- The CPU opponent walks into range, pokes, blocks incoming attacks, jumps
  projectiles and spends a full meter on a special.

## Sound

All sound effects are synthesised live with the Web Audio API (hits, blocks,
jumps, specials, KO, round calls). No audio files are shipped.

## Files

- `game/index.html` — the page; loads only files under `game/`
- `game/src/config.js` — numbers: moves, balance, keys, colours
- `game/src/input.js` — P1/P2 keyboard map, menu input, mouse clicks
- `game/src/fighter.js` — fighter state machine, move data, hit/hurt boxes
- `game/src/combat.js` — hit resolution, meter, chip damage, hitstop, sparks
- `game/src/ai.js` — the CPU opponent
- `game/src/stage.js` — the dusk arena backdrop
- `game/src/render.js` — fighters, HUD, effects, banners, menu screens
- `game/src/audio.js` — WebAudio synthesised sound effects
- `game/src/shots.js` — the deterministic screenshot scenes (`?shot=…`)
- `game/src/main.js` — the main loop, round flow, screens
- `game/src/random.js` — seeded random for deterministic scenes
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json`; `serve.ts` serves `game/` on port 8080 for local play.
