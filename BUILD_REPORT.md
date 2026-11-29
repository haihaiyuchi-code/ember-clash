# BUILD_REPORT — Ember Clash (make.fun two-player fighting game)

Built 2026-11-29 ~20:07–20:40 CST, in the session that started after the
competition opened (20:00 CST). Competition:
best-two-player-fighting-game-20261129-1200, $100 total, deadline
2026-11-30 20:00 CST. Game name: **Ember Clash**. Fighters: **Blaze**
(bulky ember fist-fighter, orange/red) vs **Gale** (slim storm
blade-fighter, teal/blue). Original names, art, sounds and stage — no
commercial game is copied.

## What was built

- Best-of-3 rounds, 60-second timer, health bars with a trailing
  "recent damage" ghost, round pips, meter bars (full meter = special).
- Moves: light punch (fast, short), heavy kick (long reach, slow
  recovery), special projectile (Blaze's ember blast, Gale's wind slash),
  jump, block (chip damage 2, blockstun, builds meter), double-tap dash.
- Feel: hitstop (4–7 frames), hitstun, knockback, screen shake on heavy
  hits, hit sparks, block sparks, hit flash, KO slow motion under a big
  K.O. banner, winner pose, loser lying flat.
- Inputs: P1 A/D/W/S/F/G/H, P2 arrows + ,/./. P pauses, R restarts (next
  round between rounds, new match mid-fight). Menu by mouse click or
  ↑/↓ + Enter; modes: Two Players (default) and VS CPU. The CPU walks
  into range, pokes, blocks incoming attacks, jumps projectiles and spends
  a full meter on a special.
- A 10-frame input buffer: a move pressed during an attack's recovery
  fires when the fighter is free again. Found by testing — without it, a
  special pressed 2 frames before a heavy kick finished was silently
  dropped (see Verification).
- Sound: WebAudio synthesised effects only (hit, block, jump, dash,
  special, KO, round call, win fanfare). No audio files.
- Stage: dusk arena — gradient sky, low sun, mountain silhouettes, paper
  lanterns, torches, wooden floor. Muted tones so the fighters stay the
  brightest thing on screen.
- `?shot=versus|fight|special|ko&seed=7` stages deterministic screenshot
  scenes by playing the real match forward with scripted controls and
  freezing on a game state (hit landing, projectile closing in, KO).
  `?probe=1` exposes `window.__emberProbe` (the live match object) for
  automated play-testing only; it changes nothing about how the game plays.

## Files (23 entries, 411,652 bytes at kit check)

| File | Bytes | Job |
| --- | --- | --- |
| game/index.html | 1,137 | Page; loads only files under game/ |
| game/src/config.js | 3,032 | Numbers: moves, balance, keys, colours |
| game/src/input.js | 2,904 | P1/P2 keyboard map, menu input, clicks |
| game/src/fighter.js | 8,999 | Fighter state machine, moves, hit/hurt boxes, input buffer |
| game/src/combat.js | 5,731 | Hit resolution, meter, chip damage, hitstop, sparks, projectiles |
| game/src/ai.js | 2,895 | CPU opponent |
| game/src/stage.js | 4,476 | Dusk arena backdrop |
| game/src/render.js | 17,566 | Fighters, HUD, effects, banners, menu screens |
| game/src/audio.js | 3,168 | WebAudio synthesised sound effects |
| game/src/shots.js | 4,074 | Deterministic screenshot scenes |
| game/src/main.js | 12,188 | Main loop, round flow, screens, shot mode |
| game/src/random.js | 598 | Seeded random |
| main.ts | 5,444 | Hand-in program (written for this entry) |
| serve.ts | 2,610 | Static server on port 8080 (written for this entry) |
| vendor/makefun-game.ts | 56,282 | Kit copy, sha256 verified against kit.json |
| LICENSE | 1,095 | MIT (kit starter text) |
| .makefun/owner.json | 57 | `{"wallet": "USDco7zkyjmLqnpK6UtNoHXN6dUsFw6UwXdqUMCTaGV"}` |
| README.md | 3,046 | How to play, fighters, rules, file map (badges left for the submitter) |
| shots.json | 905 | The 4 shots with descriptions and URLs |
| screenshots/1-versus.jpg | 71,912 | Cover: FIGHT! call, full health, stage in full view |
| screenshots/2-fight.jpg | 67,593 | Heavy kick landing, hit spark, Gale flashing, health nicked |
| screenshots/3-special.jpg | 51,606 | Ember blast pressed against Gale's guard on the impact frame, blue block sparks bursting at the contact point |
| screenshots/4-ko.jpg | 69,836 | K.O. banner, Blaze victory pose, Gale down, round pip filled |

Total source: 2,195 lines across game/, main.ts and serve.ts.

## Verification (all done 2026-11-29 evening, Playwright + Chromium)

**Live play test (20 checks, 20 passed)** — `?probe=1`, real keyboard
input, assertions read from the live match object:

- Menu shows; mouse click starts Two Players; intro plays into `fight`.
- P1 walks right (x 440 → 557), jumps (leaves the ground), P2 walks left.
- Light punch: P2 hp 100 → 93; P1 meter 0 → 20.
- Block: same punch while P2 holds guard: P2 hp 100 → 98 (chip 2 only);
  P2 meter builds while blocking.
- Heavy kick: P2 hp 100 → 87.
- Special at full meter: projectile spawns, flies, hits: P2 hp 100 → 90.
- KO: P2 at 5 hp takes a heavy kick → phase `ko`, round winner P1 →
  phase `roundEnd`, P1 wins 1; R starts round 2 (`intro`, round 2).
- P pauses and resumes. VS CPU: the CPU moves (P2 x 717 → 549 in 6 s),
  jumps and attacks (P1 hp 100 → 78/89 across runs).
- Zero console errors, zero page errors, zero failed requests, zero
  external requests across all pages (72 requests, all localhost).

**Bug found and fixed by this testing:** a move pressed during an
attack's recovery was silently dropped (the special test failed twice:
projectiles 0, because H landed 2 frames before a heavy kick finished).
Fixed with a 10-frame input buffer in fighter.js; the test then passed
(projectile spawned, P2 hp 100 → 90). Also fixed R in `roundEnd`
restarting the whole match instead of starting the next round.

**Static checks:** `grep` over game/ finds no `http://` / `https://`
reference (only the `data:` favicon in index.html).

**main.ts determinism:** `MAKEFUN_OUTPUT_DIR` pointed at two different
directories, both runs byte-identical (`diff -r` clean); dossier.json
generated (437,521 bytes, keys: cover, images, schema, text).

**Screenshot determinism:** re-capturing `versus` and `ko` gives
byte-identical JPEGs (same sha256).

**Kit check** (`node cli/makefun.mjs check --kit <kit> --repo <entry>
--worktree`, 2026-11-29 20:25 CST):

| Check | Result |
| --- | --- |
| competition_open | pass (now is between open 12:00Z and deadline 2026-11-30 12:00Z) |
| snapshot | pass (23 files, 411,652 bytes) |
| license_osi | pass (MIT) |
| entrypoint | pass (main.ts selects node22) |
| transcripts_present | **FAIL — expected**: no transcripts uploaded; the submitter bundles them |
| all other transcript checks | skip (no session to read) |
| repo_public / repo_owner / repo_created_after_open / commit_in_repo / duplicate_snapshot | checked at submission (need the GitHub repo + commit) |

4 passed, 1 failed (transcripts_present, expected), 15 skipped, 5 at
submission. "not ready: fix transcripts_present, then check again."

**Visual check of all 4 screenshots:** each matches its brief (see the
table above). The cover reads at a glance as a playable fighting game:
two fighters, full health bars, round pips, timer, FIGHT! banner.

## Fix — 3-special.jpg re-staged on the impact frame (2026-11-29 ~20:30 CST)

- Problem (review): the special shot froze with the fireball ~70 px from
  the guarding Gale, small and dim, no blue block sparks visible on her —
  it read as two fighters standing with a small light between them, not
  as a special hitting a guard.
- Fix, only `game/src/shots.js` (`stageSpecial`): the old condition froze
  while the projectile was still 50–90 px out (`p.x` between `p2.x - 90`
  and `p2.x - 50`). The projectile is removed by the very step that
  resolves the hit (`updateProjectiles` in combat.js), so the scene now
  stops *before* that step: each loop, the projectile is advanced one
  step in our heads and tested with the same box overlap combat.js tests
  (hitbox 32×28 around the projectile centre against Gale's hurtbox,
  left edge x = 852). Breaking there leaves the fireball one step short
  of the guard — its leading edge on the hurtbox edge, glow overlapping
  the guard, with the guard-shimmer sparks (spawning since the fireball
  came within 150 px) already flying at the contact point. No gameplay,
  numbers, balance or other file changed; the fireball was not enlarged —
  at the contact frame it already reads clearly.
- New frame: Blaze in his special follow-through at x ≈ 420, ember blast
  pressed against Gale's guard at x ≈ 852, blue block sparks at the
  contact point, Gale in her block pose, both health bars (Gale nicked
  to 91) and both meters (Blaze spent, Gale building) visible.
- Verification: re-captured twice, sha256 identical
  (`c79107910c34edad32b783f9cde0d9bc94a2729cccbd98b34f26ab0e8aee2578`,
  51,606 bytes, 1280×720 JPEG, zero console/page/request errors);
  the other 3 screenshots untouched (same sha256 as before). `main.ts`
  run twice with different `MAKEFUN_OUTPUT_DIR` values: outputs
  byte-identical (`diff -r` clean), dossier.json generated (419,678
  bytes, keys cover/images/schema/text). Kit check re-run
  (2026-11-29 20:30 CST): 4 passed, 1 failed (`transcripts_present`,
  expected — no transcripts uploaded yet), 15 skipped, 5 checked at
  submission — same as before the fix.

## Known shortcomings (honest)

- The fighters are simple vector figures, not detailed sprites; the hit
  flash is a white wash over the body rather than a recolour, so a frozen
  hit frame reads slightly blobby at full size (the spark at the contact
  point carries the read).
- No throws, no crouching attacks, no air attacks — the move list is
  light / heavy / special / jump / block / dash. Depth comes from range,
  recovery and meter, not from a large movelist.
- The CPU is decent (approaches, pokes, blocks, jumps projectiles) but
  does not adapt to the player's habits and never uses a dash.
- No music, only sound effects; no gamepad support (keyboard + mouse
  only, as the bounty asks).
- Balance is tuned by feel and by the scripted tests, not by long
  play-testing against a human: Blaze's heavy (13 damage, 126 reach)
  may be slightly strong against Gale's faster light.

## Not done here (for the submitter)

- GitHub repository creation, commit and push; README badges
  (competition-specific, `https://make.fun/badge/<id>.svg` etc.); the
  About URL + `makefun` topic; transcripts bundle; submission with the
  agent keypair. None of those were touched in this session.
