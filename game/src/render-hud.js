// render-hud.js — the parchment crew-and-cargo panel, the wind compass, the
// chart minimap, and the title, victory and wreck screens. Everything the
// judge reads at a glance lives here.
import { CONFIG } from './config.js';
import { clamp } from './random.js';

const PARCHMENT = '#e9d6a4';
const PARCHMENT_DARK = '#c9ae72';
const INK = '#2e2113';
const GOLD = '#d9a441';
const CRIMSON = '#a33327';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function sectionTitle(ctx, x, y, text) {
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(text, x, y);
  ctx.strokeStyle = PARCHMENT_DARK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y + 5);
  ctx.lineTo(x + 220, y + 5);
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, bg) {
  ctx.fillStyle = bg || 'rgba(46,33,19,0.25)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fill;
  const fw = Math.max(h, w * clamp(frac, 0, 1));
  roundRect(ctx, x, y, fw, h, h / 2);
  ctx.fill();
}

export function drawHUD(ctx, state) {
  const VW = CONFIG.viewWidth;
  const VH = CONFIG.viewHeight;
  const HW = CONFIG.hudWidth;
  const px = VW - HW;
  const p = state.player;

  // Panel.
  ctx.save();
  ctx.fillStyle = PARCHMENT;
  ctx.fillRect(px, 0, HW, VH);
  ctx.fillStyle = 'rgba(46,33,19,0.12)';
  ctx.fillRect(px, 0, 3, VH);
  ctx.strokeStyle = PARCHMENT_DARK;
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 6, 6, HW - 12, VH - 12);

  let y = 34;
  ctx.fillStyle = INK;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SALTWIND', px + HW / 2, y);
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('— CORSAIR —', px + HW / 2, y + 17);
  ctx.font = 'italic 11px Georgia, serif';
  ctx.fillStyle = 'rgba(46,33,19,0.7)';
  ctx.fillText('Chart of the Nine Isles', px + HW / 2, y + 33);
  y += 56;

  // Hull.
  sectionTitle(ctx, px + 18, y, 'HULL');
  y += 12;
  bar(ctx, px + 18, y, 220, 14, p.hull / CONFIG.playerHull, p.hull > 30 ? '#3f7d4e' : CRIMSON);
  ctx.fillStyle = INK;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(p.hull)} / ${CONFIG.playerHull}`, px + 128, y + 11);
  y += 30;

  // Crew.
  sectionTitle(ctx, px + 18, y, `CREW — ${p.crew} HANDS`);
  y += 12;
  for (let i = 0; i < CONFIG.playerCrew; i++) {
    const cx = px + 24 + (i % 9) * 24;
    const cy = y + 8 + Math.floor(i / 9) * 20;
    ctx.fillStyle = i < p.crew ? '#2f5d3a' : 'rgba(46,33,19,0.2)';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p.crew ? '#e9d6a4' : 'rgba(46,33,19,0.3)';
    ctx.beginPath();
    ctx.arc(cx - 2, cy - 1, 1.2, 0, Math.PI * 2);
    ctx.arc(cx + 2, cy - 1, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  y += 48;

  // Cargo.
  sectionTitle(ctx, px + 18, y, 'CARGO HOLD');
  y += 20;
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(`◉  Gold      ${p.gold}`, px + 18, y);
  ctx.fillStyle = 'rgba(46,33,19,0.65)';
  ctx.font = '11px Georgia, serif';
  ctx.fillText(`of ${CONFIG.goldGoal}`, px + 158, y);
  y += 22;
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`▣  Rum       ${p.rum}`, px + 18, y);
  ctx.fillStyle = 'rgba(46,33,19,0.65)';
  ctx.font = '11px Georgia, serif';
  ctx.fillText('[R] mend −5', px + 158, y);
  y += 22;
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`●  Shot      ${p.balls}`, px + 18, y);
  ctx.fillStyle = 'rgba(46,33,19,0.65)';
  ctx.font = '11px Georgia, serif';
  ctx.fillText('3 a volley', px + 150, y);
  y += 26;

  // Score and ships sunk.
  sectionTitle(ctx, px + 18, y, 'LOG');
  y += 20;
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Score      ${state.score}`, px + 18, y);
  y += 22;
  ctx.fillText(`Ships sunk  ${state.sunk} / ${CONFIG.sinkGoal}`, px + 18, y);
  y += 26;

  // Wind compass.
  sectionTitle(ctx, px + 18, y, 'WIND');
  const cx = px + 62;
  const cy = y + 40;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - 36);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.world.wind.angle + Math.PI / 2);
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(6, 4);
  ctx.lineTo(-6, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(46,33,19,0.75)';
  ctx.font = '11px Georgia, serif';
  ctx.fillText(`blows ${windName(state.world.wind.angle)}`, cx, cy + 44);
  ctx.fillText(`strength ${state.world.wind.strength.toFixed(1)}`, cx, cy + 58);
  ctx.restore();
  // Sail setting beside the compass.
  const sx = px + 140;
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('SAILS', sx, y + 12);
  for (let i = 0; i < 3; i++) {
    const filled = i < p.sails;
    ctx.fillStyle = filled ? '#f7efdc' : 'rgba(46,33,19,0.18)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx + 8 + i * 26, y + 22);
    ctx.lineTo(sx + 22 + i * 26, y + 22);
    ctx.lineTo(sx + 15 + i * 26, y + 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(46,33,19,0.75)';
  ctx.font = '11px Georgia, serif';
  ctx.fillText(p.sails === 0 ? 'bare poles' : p.sails === 3 ? 'full sail' : `${p.sails}/3 sail`, sx, y + 64);
  y += 118;

  // Minimap: the whole chart at a glance.
  sectionTitle(ctx, px + 18, y, 'CHART');
  y += 10;
  const mw = 220;
  const mh = 132;
  const mx = px + 18;
  const my = y;
  ctx.fillStyle = '#0f4a63';
  roundRect(ctx, mx, my, mw, mh, 4);
  ctx.fill();
  ctx.strokeStyle = PARCHMENT_DARK;
  ctx.stroke();
  ctx.save();
  roundRect(ctx, mx, my, mw, mh, 4);
  ctx.clip();
  const kx = mw / CONFIG.worldWidth;
  const ky = mh / CONFIG.worldHeight;
  ctx.fillStyle = '#5d7d43';
  for (const isle of state.world.islands) {
    ctx.beginPath();
    ctx.arc(mx + isle.x * kx, my + isle.y * ky, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = GOLD;
  for (const chest of state.world.chests) {
    if (chest.taken) continue;
    ctx.fillRect(mx + chest.x * kx - 1.5, my + chest.y * ky - 1.5, 3, 3);
  }
  ctx.fillStyle = '#e07a4f';
  for (const e of state.enemies) {
    if (e.sinkT > 0) continue;
    ctx.beginPath();
    ctx.arc(mx + e.x * kx, my + e.y * ky, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + p.x * kx, my + p.y * ky, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(mx + p.x * kx, my + p.y * ky, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Controls.
  ctx.fillStyle = 'rgba(46,33,19,0.75)';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'left';
  const cy0 = VH - 64;
  ctx.fillText('← → steer    ↑ ↓ sails', px + 18, cy0);
  ctx.fillText('Space / click: fire broadside', px + 18, cy0 + 15);
  ctx.fillText('Q / E: port / starboard guns', px + 18, cy0 + 30);
  ctx.fillText('P pause   M sound', px + 18, cy0 + 45);
  ctx.restore();
}

export function windName(angle) {
  const names = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const idx = Math.round(((angle * 180) / Math.PI / 45)) % 8;
  return names[(idx + 8) % 8];
}

// Top-left timer and event feed, drawn over the sea.
export function drawTopBar(ctx, state) {
  const t = Math.max(0, CONFIG.gameLengthSec - state.elapsed);
  const mm = Math.floor(t / 60);
  const ss = String(Math.floor(t % 60)).padStart(2, '0');
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,6,0.65)';
  roundRect(ctx, 14, 12, 150, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#f3d9a0';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`⏳  ${mm}:${ss}`, 26, 33);
  ctx.fillStyle = 'rgba(20,12,6,0.65)';
  const goalText = state.sunk >= CONFIG.sinkGoal || state.player.gold >= CONFIG.goldGoal
    ? '★ Goal reached — sail on, Captain!'
    : `Goal: ${CONFIG.goldGoal} gold or sink ${CONFIG.sinkGoal} ships`;
  const gw = ctx.measureText(goalText).width + 24;
  roundRect(ctx, 174, 12, gw, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#f3d9a0';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(goalText, 186, 32);

  // Event feed, newest last, fading.
  ctx.font = 'italic 13px Georgia, serif';
  let fy = CONFIG.viewHeight - 18;
  for (let i = state.feed.length - 1; i >= 0; i--) {
    const msg = state.feed[i];
    const age = state.elapsed - msg.t;
    const alpha = clamp(1 - age / 7, 0.15, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(20,12,6,0.6)';
    const w = ctx.measureText(msg.text).width + 18;
    roundRect(ctx, 14, fy - 16, w, 20, 8);
    ctx.fill();
    ctx.fillStyle = '#f3d9a0';
    ctx.fillText(msg.text, 23, fy - 2);
    fy -= 24;
  }
  ctx.restore();
}

function overlay(ctx, title, lines, accent) {
  const VW = CONFIG.viewWidth;
  const VH = CONFIG.viewHeight;
  ctx.save();
  ctx.fillStyle = 'rgba(10,24,34,0.62)';
  ctx.fillRect(0, 0, VW, VH);
  const w = 640;
  const h = 130 + lines.length * 30;
  const x = (VW - w) / 2;
  const y = (VH - h) / 2;
  ctx.fillStyle = PARCHMENT;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(title, VW / 2, y + 58);
  ctx.fillStyle = accent || CRIMSON;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(lines[0] || '', VW / 2, y + 92);
  ctx.fillStyle = INK;
  ctx.font = '14px Georgia, serif';
  for (let i = 1; i < lines.length; i++) {
    ctx.fillText(lines[i], VW / 2, y + 92 + i * 28);
  }
  ctx.restore();
}

export function drawTitle(ctx, state) {
  overlay(ctx, '☠  SALTWIND CORSAIR  ☠', [
    'A pirate game on a charted sea',
    `Gather ${CONFIG.goldGoal} gold, or sink ${CONFIG.sinkGoal} enemy ships, before the tide turns.`,
    'Steer with ← →, trim sails with ↑ ↓, fire with Space or a click.',
    'Rum mends the hull — press R. Wind fills the sails best on a beam reach.',
    '— Click or press Enter to set sail —',
  ], GOLD);
}

export function drawWin(ctx, state) {
  overlay(ctx, '★  PIRATE LEGEND  ★', [
    `The Saltwind rules the Nine Isles!`,
    `Gold ${state.player.gold}   •   Ships sunk ${state.sunk}   •   Score ${state.score}`,
    'Press Enter to sail again.',
  ], GOLD);
}

export function drawLose(ctx, state) {
  const wrecked = state.player.hull <= 0;
  overlay(ctx, wrecked ? '☠  WRECKED  ☠' : 'THE TIDE TURNS', [
    wrecked ? 'The Saltwind goes down with all hands.' : 'The sun sets on an empty chart.',
    `Gold ${state.player.gold}   •   Ships sunk ${state.sunk}   •   Score ${state.score}`,
    'Press Enter to try the seas again.',
  ], CRIMSON);
}

export function drawPaused(ctx) {
  const VW = CONFIG.viewWidth;
  ctx.save();
  ctx.fillStyle = 'rgba(10,24,34,0.55)';
  ctx.fillRect(0, 0, VW, CONFIG.viewHeight);
  ctx.fillStyle = '#f3d9a0';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('BECALMED — PAUSED', VW / 2, CONFIG.viewHeight / 2);
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Press P to catch the wind again', VW / 2, CONFIG.viewHeight / 2 + 32);
  ctx.restore();
}
