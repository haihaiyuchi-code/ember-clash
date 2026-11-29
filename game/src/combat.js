// Hit resolution: attack boxes against hurtboxes, projectiles, meter, chip
// damage, hitstop and the spark / flash effects a hit leaves behind. The match
// owns the shared state (hitstop frames, projectiles, particles); this file
// only decides what a hit does to the two fighters.
import { MAX_METER, METER_ON_BLOCK, METER_ON_DEAL_HIT, METER_ON_TAKE_HIT } from './config.js';
import { applyBlock, applyHit, fighterAttackBox, fighterHurtbox } from './fighter.js';

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function addMeter(f, amount) {
  f.meter = Math.min(MAX_METER, f.meter + amount);
}

/** Spawn a hit spark (and a smaller ring) at the contact point. */
export function spawnHitSpark(match, x, y, color, big) {
  const count = big ? 14 : 9;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + match.random.next() * 0.6;
    const speed = 120 + match.random.next() * (big ? 340 : 220);
    match.particles.push({
      kind: 'spark', x, y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60,
      life: 0, maxLife: big ? 22 : 15, size: big ? 5 : 3.5, color,
    });
  }
  match.particles.push({
    kind: 'ring', x, y, life: 0, maxLife: 12, size: 6, color,
  });
}

export function spawnBlockSpark(match, x, y) {
  for (let i = 0; i < 7; i += 1) {
    const angle = -Math.PI / 2 + (match.random.next() - 0.5) * 1.8;
    const speed = 140 + match.random.next() * 160;
    match.particles.push({
      kind: 'spark', x, y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 0, maxLife: 12, size: 3, color: '#8fd8ff',
    });
  }
}

/**
 * Resolve one attacker's live hitbox against the defender this step.
 * Returns 'hit' | 'block' | 'ko' | null.
 */
export function resolveAttackHit(match, attacker, defender) {
  const attack = attacker.attack;
  if (!attack || attack.hasHit) return null;
  const box = fighterAttackBox(attacker);
  if (!box) return null;
  if (!boxesOverlap(box, fighterHurtbox(defender))) return null;
  attack.hasHit = true;

  const direction = attacker.facing;
  const contactX = defender.x - direction * (defender.def.width / 2);
  const contactY = defender.y - defender.def.height * 0.55;
  const facingAttacker = defender.facing === -direction;

  if (defender.blocking && facingAttacker && defender.onGround) {
    applyBlock(defender, attack, direction);
    addMeter(defender, METER_ON_BLOCK);
    spawnBlockSpark(match, contactX, contactY);
    match.hitstop = Math.max(match.hitstop, 3);
    return 'block';
  }

  const ko = applyHit(defender, attack, direction);
  addMeter(attacker, METER_ON_DEAL_HIT);
  addMeter(defender, METER_ON_TAKE_HIT);
  spawnHitSpark(match, contactX, contactY, '#ffd23d', attack.id === 'heavy');
  match.hitstop = Math.max(match.hitstop, attack.hitstop);
  match.shake = attack.id === 'heavy' ? 6 : 3;
  return ko ? 'ko' : 'hit';
}

/** A projectile (fireball / wind slash) travelling across the stage. */
export function spawnProjectile(match, owner, move) {
  const speed = move.projectileSpeed * owner.facing;
  match.projectiles.push({
    owner,
    x: owner.x + owner.facing * (owner.def.width / 2 + 24),
    y: owner.y - owner.def.height * 0.55,
    vx: speed,
    damage: move.projectileDamage,
    pushback: 240,
    hitstun: 15,
    hitstop: 5,
    color: owner.def.specialColor,
    life: 0,
  });
}

export function updateProjectiles(match, dt) {
  const defenderOf = (p) => (p.owner === match.p1 ? match.p2 : match.p1);
  for (const p of match.projectiles) {
    p.x += p.vx * dt;
    p.life += 1;
    if (p.life % 2 === 0) {
      match.particles.push({
        kind: 'trail', x: p.x, y: p.y, vx: 0, vy: 0,
        life: 0, maxLife: 10, size: 7, color: p.color,
      });
    }
    const defender = defenderOf(p);
    // A guard held against an incoming projectile shimmers: the defender is
    // visibly bracing before the impact lands.
    if (defender.blocking && defender.onGround && Math.abs(p.x - defender.x) < 150 && p.life % 3 === 0) {
      const guardX = defender.x - Math.sign(p.vx) * (defender.def.width / 2);
      const guardY = defender.y - defender.def.height * 0.55;
      spawnBlockSpark(match, guardX, guardY);
    }
    const box = { x: p.x - 16, y: p.y - 14, w: 32, h: 28 };
    if (boxesOverlap(box, fighterHurtbox(defender))) {
      const direction = Math.sign(p.vx);
      const contactX = defender.x - direction * (defender.def.width / 2);
      const contactY = p.y;
      if (defender.blocking && defender.facing === -direction && defender.onGround) {
        applyBlock(defender, p, direction);
        addMeter(defender, METER_ON_BLOCK);
        spawnBlockSpark(match, contactX, contactY);
        match.hitstop = Math.max(match.hitstop, 3);
      } else {
        const ko = applyHit(defender, p, direction);
        addMeter(p.owner, METER_ON_DEAL_HIT);
        addMeter(defender, METER_ON_TAKE_HIT);
        spawnHitSpark(match, contactX, contactY, p.color, true);
        match.hitstop = Math.max(match.hitstop, p.hitstop);
        match.shake = 5;
        if (ko) match.koBy = p.owner;
      }
      p.dead = true;
    }
    if (p.x < 20 || p.x > 1260 || p.life > 240) p.dead = true;
  }
  match.projectiles = match.projectiles.filter((p) => !p.dead);
}

/** Sparks and trails age and drift; dead ones drop out. */
export function updateParticles(match, dt) {
  for (const p of match.particles) {
    p.life += 1;
    if (p.kind === 'spark') {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 900 * dt;
    } else if (p.kind === 'ring') {
      p.size += 260 * dt;
    }
  }
  match.particles = match.particles.filter((p) => p.life < p.maxLife);
}
