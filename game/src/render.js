// Everything the eye sees: the fighters (drawn as vector figures so the two
// silhouettes read at a glance), the HUD, the projectiles and sparks, the
// banners, and the menu and match-end screens. No images anywhere.
import { FLOOR_Y, MAX_HP, MAX_METER, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { drawStage } from './stage.js';

export const SCREEN_MENU = 'menu';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_MATCH_END = 'matchEnd';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/**
 * Draw one fighter at its feet (f.x, f.y), facing f.facing. All poses are
 * drawn facing right inside a mirrored frame, so the two fighters are one
 * drawing routine with different builds and colours.
 */
export function drawFighter(ctx, f) {
  const def = f.def;
  const H = def.height;
  const bulky = def.id === 'blaze';
  const bob = f.state === 'idle' ? Math.sin(f.frame * 0.09) * 2 : 0;
  const lean = f.state === 'hit' ? -0.22 : f.state === 'block' ? 0.1 : 0;

  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.state === 'ko') {
    // Lying flat, head away from the winner.
    ctx.translate(0, -16);
    ctx.rotate(-f.facing * Math.PI * 0.48);
    ctx.translate(0, 0);
  }
  ctx.scale(f.facing, 1);
  ctx.rotate(lean);

  const hipY = -H * 0.42 + bob;
  const shoulderY = -H * 0.78 + bob;
  const headY = -H * 0.92 + bob;
  const torsoW = bulky ? 46 : 34;
  const legW = bulky ? 13 : 9;
  const armW = bulky ? 12 : 8;

  // Legs: walk cycle swings them; jump tucks them; block crouches.
  const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 16 : 0;
  const crouch = f.state === 'block' ? 10 : 0;
  const legSpread = f.state === 'jump' ? 12 : 20;
  limb(ctx, 0, hipY, -legSpread + swing * 0.4, -crouch, legW, def.bodyDark);
  limb(ctx, 0, hipY, legSpread - swing * 0.4, -crouch, legW, def.body);
  // Feet.
  ctx.fillStyle = '#241a20';
  ctx.beginPath();
  ctx.ellipse(-legSpread + swing * 0.4, -crouch, 10, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(legSpread - swing * 0.4, -crouch, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Torso: a broad chest plate for Blaze, a slim gi for Gale.
  ctx.fillStyle = def.body;
  rr(ctx, -torsoW / 2, shoulderY, torsoW, hipY - shoulderY + 6, 10);
  ctx.fill();
  ctx.fillStyle = def.bodyDark;
  rr(ctx, -torsoW / 2, shoulderY, torsoW, 12, 8);
  ctx.fill();
  // Belt / trim.
  ctx.fillStyle = def.trim;
  ctx.fillRect(-torsoW / 2, hipY - 2, torsoW, 6);

  // Back arm (guard).
  limb(ctx, -6, shoulderY + 8, -26, shoulderY + 34, armW, def.bodyDark);
  // Front arm: the pose depends on the state.
  const attack = f.attack;
  if (attack) {
    const total = attack.startup + attack.active + attack.recovery;
    const progress = attack.frame / total;
    const extending = attack.frame >= attack.startup && attack.frame < attack.startup + attack.active;
    const reach = extending ? 1 : progress < 0.4 ? progress / 0.4 : 1 - (progress - 0.4) / 0.6;
    const ext = 14 + reach * (attack.id === 'heavy' ? 58 : 46);
    if (attack.id === 'heavy') {
      // A wide roundhouse: the whole leg swings out instead of the arm.
      limb(ctx, 0, hipY, ext + 16, hipY - 26, legW + 2, def.body);
      ctx.fillStyle = '#241a20';
      ctx.beginPath();
      ctx.ellipse(ext + 16, hipY - 26, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      limb(ctx, 6, shoulderY + 8, 30, shoulderY + 30, armW, def.body);
    } else if (attack.id === 'special') {
      // Both palms forward, a glow gathering between them.
      limb(ctx, 6, shoulderY + 8, ext, shoulderY + 6, armW, def.body);
      limb(ctx, -6, shoulderY + 8, ext - 6, shoulderY + 22, armW, def.bodyDark);
      const glow = ctx.createRadialGradient(ext + 8, shoulderY + 12, 2, ext + 8, shoulderY + 12, 22);
      glow.addColorStop(0, 'rgba(255,255,255,0.95)');
      glow.addColorStop(0.4, def.specialColor);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(ext + 8, shoulderY + 12, 22, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // A straight punch, fist first.
      limb(ctx, 6, shoulderY + 8, ext, shoulderY + 14, armW, def.body);
      ctx.fillStyle = def.skin;
      ctx.beginPath();
      ctx.arc(ext + 4, shoulderY + 14, bulky ? 11 : 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.state === 'block') {
    // Forearms crossed in front of the chest.
    limb(ctx, 6, shoulderY + 8, 30, shoulderY + 22, armW, def.body);
    limb(ctx, -6, shoulderY + 8, 26, shoulderY + 34, armW, def.bodyDark);
  } else if (f.state === 'win') {
    // Victory: one fist in the air.
    limb(ctx, 6, shoulderY + 8, 26, shoulderY - 34, armW, def.body);
    limb(ctx, -6, shoulderY + 8, -24, shoulderY + 30, armW, def.bodyDark);
  } else if (f.state === 'hit') {
    // Arms thrown back by the blow.
    limb(ctx, 6, shoulderY + 8, -14, shoulderY + 4, armW, def.body);
    limb(ctx, -6, shoulderY + 8, -28, shoulderY + 26, armW, def.bodyDark);
  } else {
    // Guard: both fists up in front of the chin.
    limb(ctx, 6, shoulderY + 8, 26, shoulderY - 2, armW, def.body);
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(27, shoulderY - 3, bulky ? 10 : 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head with hair: Blaze wears a flame crest, Gale a tied-back topknot.
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(4, headY, bulky ? 17 : 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.hair;
  if (bulky) {
    ctx.beginPath();
    ctx.moveTo(-12, headY - 8);
    ctx.quadraticCurveTo(-18, headY - 30, -6, headY - 22);
    ctx.quadraticCurveTo(-2, headY - 36, 6, headY - 24);
    ctx.quadraticCurveTo(14, headY - 32, 16, headY - 14);
    ctx.quadraticCurveTo(10, headY - 18, 2, headY - 14);
    ctx.quadraticCurveTo(-6, headY - 12, -12, headY - 8);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(2, headY - 8, 13, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2, headY - 20, 6, 0, Math.PI * 2);
    ctx.fill();
    // Headband tails streaming behind.
    ctx.strokeStyle = def.trim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, headY - 10);
    ctx.quadraticCurveTo(-26, headY - 6, -34, headY + 2);
    ctx.stroke();
  }
  // Eye, always looking toward the foe.
  ctx.fillStyle = '#1d1426';
  ctx.beginPath();
  ctx.arc(12, headY - 2, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Hit flash: a white wash over the whole figure for a few frames.
  if (f.flash > 0) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffffff';
    rr(ctx, -torsoW / 2 - 14, -H - 8, torsoW + 28, H + 8, 14);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawProjectile(ctx, p) {
  const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 34);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.35, p.color);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const t = 1 - p.life / p.maxLife;
    if (p.kind === 'spark') {
      ctx.globalAlpha = t;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      ctx.stroke();
    } else if (p.kind === 'ring') {
      ctx.globalAlpha = t * 0.8;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.globalAlpha = t * 0.5;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * t, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, hp, displayHp, alignRight, color) {
  ctx.fillStyle = 'rgba(10, 8, 16, 0.85)';
  rr(ctx, x - 3, y - 3, w + 6, 26, 8);
  ctx.fill();
  const frac = Math.max(0, hp / MAX_HP);
  const dispFrac = Math.max(0, displayHp / MAX_HP);
  const bx = alignRight ? x + w * (1 - dispFrac) : x;
  ctx.fillStyle = '#ffe9e9';
  ctx.fillRect(bx, y, w * dispFrac, 20);
  const fx = alignRight ? x + w * (1 - frac) : x;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd23d');
  ctx.fillStyle = grad;
  ctx.fillRect(fx, y, w * frac, 20);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, 20);
}

function meterBar(ctx, x, y, w, meter, alignRight) {
  ctx.fillStyle = 'rgba(10, 8, 16, 0.85)';
  rr(ctx, x - 2, y - 2, w + 4, 12, 6);
  ctx.fill();
  const frac = meter / MAX_METER;
  const full = frac >= 1;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, full ? '#ffe066' : '#3fa9ff');
  grad.addColorStop(1, full ? '#ff9a2a' : '#7fe3d8');
  ctx.fillStyle = grad;
  const fx = alignRight ? x + w * (1 - frac) : x;
  ctx.fillRect(fx, y, w * frac, 8);
  if (full) {
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = alignRight ? 'right' : 'left';
    ctx.fillText('MAX — SPECIAL READY', alignRight ? x + w : x, y + 26);
  }
}

function drawPips(ctx, cx, wins, color) {
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    ctx.arc(cx + (i - 0.5) * 26, 108, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? color : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawHud(ctx, match) {
  const { p1, p2 } = match;
  ctx.textBaseline = 'alphabetic';
  // Names.
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText(p1.def.name, 40, 34);
  ctx.fillStyle = '#ffc23d';
  ctx.font = '15px sans-serif';
  ctx.fillText(p1.def.title, 40, 54);
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.fillText(p2.def.name, 1240, 34);
  ctx.fillStyle = '#aef2e8';
  ctx.font = '15px sans-serif';
  ctx.fillText(p2.def.title, 1240, 54);

  healthBar(ctx, 40, 62, 500, p1.hp, match.displayHp1, false, '#ff5a3c');
  healthBar(ctx, 740, 62, 500, p2.hp, match.displayHp2, true, '#2fa8a0');
  drawPips(ctx, 600, p1.wins, '#ffc23d');
  drawPips(ctx, 680, p2.wins, '#aef2e8');

  // Timer.
  ctx.fillStyle = 'rgba(10, 8, 16, 0.85)';
  ctx.beginPath();
  ctx.arc(640, 74, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffc23d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  const seconds = Math.max(0, Math.ceil(match.timerFrames / 60));
  ctx.fillText(String(seconds), 640, 85);

  // Meters.
  meterBar(ctx, 40, 96, 300, p1.meter, false);
  meterBar(ctx, 940, 96, 300, p2.meter, true);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText('P1  A/D move · W jump · F punch · G kick · H special', 40, 700);
  ctx.textAlign = 'right';
  ctx.fillText('P2  ←/→ move · ↑ jump · , punch · . kick · / special  ·  P pause', 1240, 700);
}

function drawBanner(ctx, banner) {
  if (!banner) return;
  const progress = 1 - banner.frames / banner.maxFrames;
  const scale = progress < 0.15 ? 0.6 + (progress / 0.15) * 0.4 : 1;
  const alpha = banner.frames < 12 ? banner.frames / 12 : 1;
  ctx.save();
  ctx.translate(VIEW_WIDTH / 2, 300);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(20, 8, 8, 0.9)';
  ctx.strokeText(banner.text, 0, 0);
  ctx.fillStyle = banner.color || '#ffd23d';
  ctx.fillText(banner.text, 0, 0);
  if (banner.sub) {
    ctx.font = 'bold 30px sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeText(banner.sub, 0, 52);
    ctx.fillStyle = '#fff';
    ctx.fillText(banner.sub, 0, 52);
  }
  ctx.restore();
}

function drawMatch(ctx, game) {
  const match = game.match;
  ctx.save();
  if (match.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, game.time);
  drawHud(ctx, match);
  // Draw the loser first so the winner overlaps.
  const order = match.p2.state === 'ko' ? [match.p2, match.p1] : [match.p1, match.p2];
  for (const f of order) drawFighter(ctx, f);
  for (const p of match.projectiles) drawProjectile(ctx, p);
  drawParticles(ctx, match.particles);
  ctx.restore();
  drawBanner(ctx, match.banner);
  if (match.phase === 'roundEnd' || match.phase === 'matchEnd') {
    ctx.fillStyle = 'rgba(10, 8, 16, 0.45)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 54px sans-serif';
    const winner = match.roundWinner;
    ctx.fillText(
      winner ? `${winner.def.name} TAKES THE ROUND` : 'DRAW',
      VIEW_WIDTH / 2, 300,
    );
    ctx.font = '24px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('Press R or click to play the next round', VIEW_WIDTH / 2, 350);
  }
}

function drawMenu(ctx, game) {
  drawStage(ctx, game.time);
  // The two fighters idle on the stage behind the title.
  const ghost1 = { ...game.menuFighter1, x: 380, y: FLOOR_Y, state: 'idle', frame: Math.floor(game.time * 60) };
  const ghost2 = { ...game.menuFighter2, x: 900, y: FLOOR_Y, state: 'idle', frame: Math.floor(game.time * 60) };
  drawFighter(ctx, ghost1);
  drawFighter(ctx, ghost2);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 8, 16, 0.45)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 96px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20, 8, 8, 0.9)';
  ctx.strokeText('EMBER CLASH', VIEW_WIDTH / 2, 190);
  ctx.fillText('EMBER CLASH', VIEW_WIDTH / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = '28px sans-serif';
  ctx.fillText('A two-player fighting game — best of three rounds', VIEW_WIDTH / 2, 240);

  const buttons = game.menuButtons;
  for (let i = 0; i < buttons.length; i += 1) {
    const b = buttons[i];
    const selected = game.menuIndex === i;
    ctx.fillStyle = selected ? '#ffc23d' : 'rgba(20, 14, 26, 0.85)';
    rr(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? '#fff' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = selected ? 4 : 2;
    ctx.stroke();
    ctx.fillStyle = selected ? '#241a20' : '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(b.label, VIEW_WIDTH / 2, b.y + 42);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = selected ? '#5a3c10' : 'rgba(255,255,255,0.75)';
    ctx.fillText(b.hint, VIEW_WIDTH / 2, b.y + 68);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '18px sans-serif';
  ctx.fillText('P1  A/D move · W jump · S block · F punch · G kick · H special (full meter)', VIEW_WIDTH / 2, 590);
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special (full meter)', VIEW_WIDTH / 2, 620);
  ctx.fillText('Double-tap a direction to dash · First to two rounds wins · P pauses', VIEW_WIDTH / 2, 650);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 8, 16, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('PAUSED', VIEW_WIDTH / 2, 320);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Press P to resume · R to restart the match', VIEW_WIDTH / 2, 370);
}

function drawMatchEnd(ctx, game) {
  const match = game.match;
  drawStage(ctx, game.time);
  const winner = match.matchWinner;
  if (winner) drawFighter(ctx, { ...winner, state: 'win', frame: Math.floor(game.time * 60), x: VIEW_WIDTH / 2, y: FLOOR_Y });
  ctx.fillStyle = 'rgba(10, 8, 16, 0.45)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 80px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20, 8, 8, 0.9)';
  const title = winner ? `${winner.def.name} WINS THE MATCH` : 'DRAW';
  ctx.strokeText(title, VIEW_WIDTH / 2, 220);
  ctx.fillText(title, VIEW_WIDTH / 2, 220);
  ctx.fillStyle = '#fff';
  ctx.font = '28px sans-serif';
  ctx.fillText(`${match.p1.wins} — ${match.p2.wins}  ·  ${match.p1.def.name} vs ${match.p2.def.name}`, VIEW_WIDTH / 2, 280);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('Press R or click to play again · Esc for the menu', VIEW_WIDTH / 2, 340);
}

/** Paint the whole game for the current screen. */
export function drawGame(ctx, game) {
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  if (game.screen === SCREEN_MENU) drawMenu(ctx, game);
  else if (game.screen === SCREEN_FIGHT) drawMatch(ctx, game);
  else if (game.screen === SCREEN_PAUSED) {
    drawMatch(ctx, game);
    drawPaused(ctx);
  } else if (game.screen === SCREEN_MATCH_END) drawMatchEnd(ctx, game);
}
