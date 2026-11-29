// The dusk arena: a flat gradient sky, a low sun, mountain and rooftop
// silhouettes, paper lanterns and torches, and the wooden floor the fighters
// stand on. Everything is drawn in muted tones so the fighters stay the
// brightest thing on screen.
import { FLOOR_Y, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

const LANTERNS = [
  { x: 120, y: 150, r: 26 },
  { x: 300, y: 110, r: 20 },
  { x: 980, y: 110, r: 20 },
  { x: 1160, y: 150, r: 26 },
];

function drawSun(ctx, time) {
  const pulse = 1 + Math.sin(time * 0.8) * 0.02;
  const grad = ctx.createRadialGradient(640, 300, 10, 640, 300, 150 * pulse);
  grad.addColorStop(0, 'rgba(255, 196, 110, 0.95)');
  grad.addColorStop(0.35, 'rgba(255, 150, 80, 0.55)');
  grad.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(460, 120, 360, 360);
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(640, 300, 52 * pulse, 0, Math.PI * 2);
  ctx.fill();
}

function drawMountains(ctx) {
  ctx.fillStyle = '#3a2b4d';
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.lineTo(180, 300);
  ctx.lineTo(330, 400);
  ctx.lineTo(470, 320);
  ctx.lineTo(640, 420);
  ctx.lineTo(820, 310);
  ctx.lineTo(980, 410);
  ctx.lineTo(1140, 330);
  ctx.lineTo(1280, 400);
  ctx.lineTo(1280, 560);
  ctx.lineTo(0, 560);
  ctx.closePath();
  ctx.fill();
}

function drawLantern(ctx, x, y, r, time, phase) {
  const sway = Math.sin(time * 1.2 + phase) * 3;
  ctx.strokeStyle = '#1d1426';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - r - 26);
  ctx.lineTo(x + sway, y - r);
  ctx.stroke();
  const glow = ctx.createRadialGradient(x + sway, y, 4, x + sway, y, r * 2.4);
  glow.addColorStop(0, 'rgba(255, 170, 80, 0.5)');
  glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x + sway - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.ellipse(x + sway, y, r * 0.72, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23d';
  ctx.fillRect(x + sway - r * 0.72, y - 4, r * 1.44, 8);
  ctx.fillStyle = '#1d1426';
  ctx.fillRect(x + sway - 5, y - r - 6, 10, 6);
  ctx.fillRect(x + sway - 5, y + r, 10, 6);
}

function drawTorch(ctx, x, time, phase) {
  const flicker = Math.sin(time * 9 + phase) * 4 + Math.sin(time * 13 + phase * 2) * 2;
  ctx.fillStyle = '#241a30';
  ctx.fillRect(x - 4, FLOOR_Y - 64, 8, 64);
  const grad = ctx.createRadialGradient(x, FLOOR_Y - 78, 2, x, FLOOR_Y - 78, 34);
  grad.addColorStop(0, 'rgba(255, 220, 120, 0.85)');
  grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x - 34, FLOOR_Y - 112, 68, 68);
  ctx.fillStyle = '#ff9a2a';
  ctx.beginPath();
  ctx.moveTo(x, FLOOR_Y - 96 + flicker * 0.4);
  ctx.quadraticCurveTo(x + 10, FLOOR_Y - 78, x, FLOOR_Y - 62);
  ctx.quadraticCurveTo(x - 10, FLOOR_Y - 78, x, FLOOR_Y - 96 + flicker * 0.4);
  ctx.fill();
}

export function drawStage(ctx, time) {
  // Sky: deep violet at the top warming to ember orange at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#241a3d');
  sky.addColorStop(0.45, '#5c2f55');
  sky.addColorStop(0.8, '#b34a3a');
  sky.addColorStop(1, '#e07a3e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, FLOOR_Y + 2);

  // A few early stars up high.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  for (let i = 0; i < 14; i += 1) {
    const sx = (i * 173 + 60) % VIEW_WIDTH;
    const sy = (i * 47 + 30) % 150;
    ctx.globalAlpha = 0.35 + ((i * 37) % 10) / 22;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  drawSun(ctx, time);
  drawMountains(ctx);
  for (let i = 0; i < LANTERNS.length; i += 1) {
    drawLantern(ctx, LANTERNS[i].x, LANTERNS[i].y, LANTERNS[i].r, time, i * 1.7);
  }

  // Wooden floor: warm planks with a darker edge at the front.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_HEIGHT);
  floor.addColorStop(0, '#6b4a2f');
  floor.addColorStop(0.12, '#5a3c24');
  floor.addColorStop(1, '#33200f');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, VIEW_HEIGHT - FLOOR_Y);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 40; x < VIEW_WIDTH; x += 118) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + 4);
    ctx.lineTo(x - 26, VIEW_HEIGHT);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 190, 110, 0.25)';
  ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, 3);

  drawTorch(ctx, 56, time, 0);
  drawTorch(ctx, VIEW_WIDTH - 56, time, 2.4);
}
