// render.js — every pixel of Saltwind Corsair: the charted sea, its islands
// and reefs, the ships under sail, the cannon arcs drawn on the water, and
// the crew-and-cargo panel. All art is drawn in code; no image ever loads.
import { CONFIG } from './config.js';
import { clamp } from './random.js';

const SEA_TOP = '#1d6f7e';
const SEA_DEEP = '#0f4a63';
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

export function drawSea(ctx, cam, time, world) {
  const { viewWidth: VW, viewHeight: VH } = CONFIG;
  const grad = ctx.createLinearGradient(0, 0, 0, VH);
  grad.addColorStop(0, SEA_TOP);
  grad.addColorStop(1, SEA_DEEP);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VW, VH);

  // Swell: long slow rollers that never take the helm away.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const yBase = ((i * 173 + time * 12) % (VH + 240)) - 120;
    ctx.beginPath();
    for (let x = -20; x <= VW + 20; x += 24) {
      const y = yBase + Math.sin((x + cam.x * 0.4 + i * 90) * 0.012 + time * 0.7) * 9;
      if (x === -20) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Chart work: rhumb lines fanning from compass roses pinned to the sea.
  ctx.save();
  ctx.strokeStyle = 'rgba(233,214,164,0.10)';
  ctx.lineWidth = 1;
  for (const rose of world.chartRoses) {
    const rx = rose.x - cam.x;
    const ry = rose.y - cam.y;
    if (rx < -500 || rx > VW + 500 || ry < -500 || ry > VH + 500) continue;
    for (let a = 0; a < 16; a++) {
      const ang = (a * Math.PI) / 8;
      ctx.beginPath();
      ctx.moveTo(rx - Math.cos(ang) * 900, ry - Math.sin(ang) * 900);
      ctx.lineTo(rx + Math.cos(ang) * 900, ry + Math.sin(ang) * 900);
      ctx.stroke();
    }
    drawCompassRose(ctx, rx, ry, 34, time);
  }
  ctx.restore();

  // Depth soundings, in the chart's own hand.
  ctx.save();
  ctx.fillStyle = 'rgba(233,214,164,0.35)';
  ctx.font = 'italic 11px Georgia, serif';
  ctx.textAlign = 'center';
  for (const s of world.soundings) {
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    if (sx < 0 || sx > VW || sy < 0 || sy > VH) continue;
    ctx.fillText(String(s.depth), sx, sy);
  }
  ctx.restore();
}

function drawCompassRose(ctx, x, y, r, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(233,214,164,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  for (let a = 0; a < 8; a++) {
    const ang = (a * Math.PI) / 4;
    const len = a % 2 === 0 ? r : r * 0.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
    ctx.stroke();
  }
  // North point, gold.
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(0, -r - 6);
  ctx.lineTo(4, -4);
  ctx.lineTo(-4, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawIslands(ctx, cam, world, time) {
  for (const isle of world.islands) {
    const ix = isle.x - cam.x;
    const iy = isle.y - cam.y;
    if (ix < -260 || ix > CONFIG.viewWidth + 260 || iy < -260 || iy > CONFIG.viewHeight + 260) continue;
    ctx.save();
    // Sand ring, then green heart.
    for (const b of isle.blobs) {
      ctx.fillStyle = '#d9c07a';
      ctx.beginPath();
      ctx.arc(ix + b.dx, iy + b.dy, b.r + 7, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const b of isle.blobs) {
      ctx.fillStyle = '#5d7d43';
      ctx.beginPath();
      ctx.arc(ix + b.dx, iy + b.dy, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Palm trees.
    const prng = mulberry(isle.palmSeed);
    for (let p = 0; p < isle.palms; p++) {
      const px = ix + (prng() - 0.5) * 150;
      const py = iy + (prng() - 0.5) * 110;
      drawPalm(ctx, px, py, 0.8 + prng() * 0.4, time + p);
    }
    // Chart label.
    ctx.fillStyle = 'rgba(46,33,19,0.75)';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(isle.name, ix, iy + 118);
    ctx.restore();
  }
}

function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawPalm(ctx, x, y, s, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#4a3419';
  ctx.lineWidth = 2.5 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(2 * s, -8 * s, 5 * s, -13 * s);
  ctx.stroke();
  ctx.strokeStyle = '#3f6b2f';
  ctx.lineWidth = 2 * s;
  const sway = Math.sin(time * 0.8) * 0.12;
  for (let f = 0; f < 5; f++) {
    const a = -Math.PI / 2 + (f - 2) * 0.55 + sway;
    ctx.beginPath();
    ctx.moveTo(5 * s, -13 * s);
    ctx.quadraticCurveTo(
      5 * s + Math.cos(a) * 9 * s, -13 * s + Math.sin(a) * 9 * s,
      5 * s + Math.cos(a) * 14 * s, -13 * s + Math.sin(a) * 14 * s + 4 * s,
    );
    ctx.stroke();
  }
  ctx.restore();
}

export function drawReefs(ctx, cam, world, time) {
  for (const reef of world.reefs) {
    const rx = reef.x - cam.x;
    const ry = reef.y - cam.y;
    if (rx < -120 || rx > CONFIG.viewWidth + 120 || ry < -120 || ry > CONFIG.viewHeight + 120) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(20,40,52,0.55)';
    ctx.beginPath();
    const prng = mulberry(reef.seed);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const rr = reef.r * (0.55 + prng() * 0.5);
      const px = rx + Math.cos(a) * rr;
      const py = ry + Math.sin(a) * rr * 0.8;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(233,214,164,0.6)';
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ reef', rx, ry - reef.r - 6);
    ctx.restore();
  }
}

export function drawPickups(ctx, cam, world, time) {
  for (const chest of world.chests) {
    if (chest.taken) continue;
    const x = chest.x - cam.x;
    const y = chest.y - cam.y + Math.sin(time * 2 + chest.bob) * 3;
    if (x < -40 || x > CONFIG.viewWidth + 40 || y < -40 || y > CONFIG.viewHeight + 40) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255,220,120,0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 20 + Math.sin(time * 3) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4423';
    roundRect(ctx, -13, -8, 26, 16, 3);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.fillRect(-13, -2, 26, 4);
    ctx.fillRect(-2, -8, 4, 16);
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const barrel of world.barrels) {
    if (barrel.taken) continue;
    const x = barrel.x - cam.x;
    const y = barrel.y - cam.y + Math.sin(time * 2 + barrel.bob) * 3;
    if (x < -40 || x > CONFIG.viewWidth + 40 || y < -40 || y > CONFIG.viewHeight + 40) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3d2712';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -5, 8, 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 5, 8, 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e9d6a4';
    ctx.font = 'bold 9px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('RUM', 0, 3);
    ctx.restore();
  }
  for (const cove of world.coves) {
    if (cove.taken) continue;
    const x = cove.x - cam.x;
    const y = cove.y - cam.y + Math.sin(time * 1.5 + cove.bob) * 2;
    if (x < -60 || x > CONFIG.viewWidth + 60 || y < -60 || y > CONFIG.viewHeight + 60) continue;
    ctx.save();
    ctx.translate(x, y);
    const pulse = 26 + Math.sin(time * 2.5) * 4;
    ctx.fillStyle = 'rgba(255,215,110,0.30)';
    ctx.beginPath();
    ctx.arc(0, 0, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦ HIDDEN COVE ✦', 0, -18);
    ctx.fillStyle = '#6b4423';
    roundRect(ctx, -16, -10, 32, 20, 4);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.fillRect(-16, -2, 32, 4);
    ctx.restore();
  }
}

// The cannon arc: a fan drawn on the water showing where a broadside falls.
export function drawCannonArcs(ctx, ship, aimSide) {
  const spread = (CONFIG.cannonSpreadDeg * 2 * Math.PI) / 180;
  const range = CONFIG.cannonRange;
  for (const side of [-1, 1]) {
    const base = ship.angle + (side * Math.PI) / 2;
    const bright = aimSide === side;
    ctx.save();
    ctx.translate(ship.sx, ship.sy);
    ctx.rotate(base);
    ctx.fillStyle = bright ? 'rgba(217,164,65,0.30)' : 'rgba(217,164,65,0.10)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, range, -spread, spread);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = bright ? 'rgba(217,164,65,0.85)' : 'rgba(217,164,65,0.4)';
    ctx.lineWidth = bright ? 2 : 1;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, range, -spread, spread);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(217,164,65,0.5)';
    ctx.beginPath();
    ctx.moveTo(Math.cos(-spread) * 30, Math.sin(-spread) * 30);
    ctx.lineTo(Math.cos(-spread) * range, Math.sin(-spread) * range);
    ctx.moveTo(Math.cos(spread) * 30, Math.sin(spread) * 30);
    ctx.lineTo(Math.cos(spread) * range, Math.sin(spread) * range);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawShip(ctx, ship, time, isPlayer, distToPlayer) {
  const x = ship.sx;
  const y = ship.sy;
  const sinking = ship.sinkT > 0;
  const tilt = sinking ? ship.sinkT * 0.5 : 0;
  const alpha = !isPlayer && distToPlayer > 700
    ? clamp(1 - (distToPlayer - 700) / 900, 0.45, 1)
    : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(ship.angle + tilt);
  ctx.scale(1.35, 1.35);

  // Wake: foam trailing the stern.
  if (!sinking && ship.speed > 12) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    const wakeLen = 26 + ship.speed * 0.22;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-26, side * 8);
      ctx.quadraticCurveTo(-26 - wakeLen * 0.5, side * (10 + wakeLen * 0.14), -26 - wakeLen, side * (13 + wakeLen * 0.18));
      ctx.stroke();
    }
  }

  // Hull: a long sloop hull, bow to starboard (+x).
  const hullGrad = ctx.createLinearGradient(0, -13, 0, 13);
  if (isPlayer) {
    hullGrad.addColorStop(0, '#7a5a33');
    hullGrad.addColorStop(0.5, '#4a3018');
    hullGrad.addColorStop(1, '#2e1c0c');
  } else {
    hullGrad.addColorStop(0, '#55555e');
    hullGrad.addColorStop(0.5, '#38383f');
    hullGrad.addColorStop(1, '#232328');
  }
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(38, 0);
  ctx.quadraticCurveTo(30, -11, 8, -13);
  ctx.lineTo(-26, -12);
  ctx.quadraticCurveTo(-36, -8, -36, 0);
  ctx.quadraticCurveTo(-36, 8, -26, 12);
  ctx.lineTo(8, 13);
  ctx.quadraticCurveTo(30, 11, 38, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = isPlayer ? GOLD : CRIMSON;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Deck planks.
  ctx.strokeStyle = 'rgba(233,214,164,0.35)';
  ctx.lineWidth = 1;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-24, i * 4.4);
    ctx.lineTo(30, i * 4.4);
    ctx.stroke();
  }

  // Stern castle.
  ctx.fillStyle = isPlayer ? '#5d4023' : '#2c2c31';
  roundRect(ctx, -36, -10, 12, 20, 3);
  ctx.fill();

  const billow = Math.sin(time * 2.2 + (isPlayer ? 0 : 2)) * 3;
  drawSail(ctx, -14, 0, 26, isPlayer, billow, 'fore');
  drawSail(ctx, 12, 0, 34, isPlayer, -billow, 'main');

  // Flag at the stern.
  const wave = Math.sin(time * 5 + (isPlayer ? 0 : 1.5)) * 2;
  ctx.fillStyle = isPlayer ? '#2f7d6b' : '#1a1a1a';
  ctx.beginPath();
  ctx.moveTo(-36, -14);
  ctx.quadraticCurveTo(-46, -14 + wave, -52, -12 + wave);
  ctx.lineTo(-52, -4 + wave);
  ctx.quadraticCurveTo(-46, -6 + wave, -36, -6);
  ctx.closePath();
  ctx.fill();
  if (!isPlayer) {
    ctx.fillStyle = CRIMSON;
    ctx.beginPath();
    ctx.arc(-45, -9 + wave, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(-45, -9 + wave, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hit flash: a brief red bloom, never big enough to hide the ship.
  if (ship.hitFlash > 0) {
    ctx.globalAlpha = alpha * Math.min(0.55, ship.hitFlash * 1.2);
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
  }
  ctx.restore();

  // Sinking smoke and name tag, drawn unrotated.
  if (sinking) {
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = 'rgba(60,60,66,0.5)';
    for (let i = 0; i < 3; i++) {
      const px = x + Math.sin(time * 2 + i * 2.1) * 12;
      const py = y - 18 - ((time * 22 + i * 17) % 40);
      ctx.beginPath();
      ctx.arc(px, py, 7 + i * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (!isPlayer && !sinking) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(20,12,6,0.65)';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    const label = ship.name || 'Enemy';
    const w = ctx.measureText(label).width + 12;
    roundRect(ctx, x - w / 2, y - 52, w, 16, 7);
    ctx.fill();
    ctx.fillStyle = '#f3d9a0';
    ctx.fillText(label, x, y - 40);
    // Hull pips.
    const pips = Math.ceil((ship.hull / CONFIG.enemyHull) * 5);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < pips ? CRIMSON : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(x - 20 + i * 10, y - 58, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawSail(ctx, mastX, mastY, size, isPlayer, billow, which) {
  const w = size * 0.62;
  const h = size;
  ctx.save();
  ctx.translate(mastX, mastY);
  // Mast.
  ctx.strokeStyle = '#3a2712';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.5);
  ctx.lineTo(0, h * 0.5);
  ctx.stroke();
  // Sail cloth, billowing to leeward.
  const sailGrad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  if (isPlayer) {
    sailGrad.addColorStop(0, '#f7efdc');
    sailGrad.addColorStop(1, '#d9c79a');
  } else {
    sailGrad.addColorStop(0, '#b23a28');
    sailGrad.addColorStop(1, '#7c2418');
  }
  ctx.fillStyle = sailGrad;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.52);
  ctx.quadraticCurveTo(billow + w * 0.9, -h * 0.18, billow * 0.4, h * 0.42);
  ctx.quadraticCurveTo(-w * 0.55, h * 0.28, -w * 0.5, -h * 0.3);
  ctx.quadraticCurveTo(-w * 0.2, -h * 0.48, 0, -h * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(46,33,19,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Seams.
  ctx.strokeStyle = isPlayer ? 'rgba(120,90,40,0.45)' : 'rgba(0,0,0,0.4)';
  for (let s = -1; s <= 1; s++) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, s * h * 0.2);
    ctx.quadraticCurveTo(billow * 0.5, s * h * 0.2 + 2, w * 0.45, s * h * 0.2);
    ctx.stroke();
  }
  // Skull-and-crossbones on the player's mainsail, a red slash on the foe's.
  if (which === 'main') {
    ctx.fillStyle = isPlayer ? 'rgba(46,33,19,0.8)' : 'rgba(20,8,6,0.85)';
    ctx.beginPath();
    ctx.arc(billow * 0.25, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(billow * 0.25 - 6, 3, 12, 1.6);
    ctx.fillRect(billow * 0.25 - 6, 5, 12, 1.6);
  }
  ctx.restore();
}

export function drawBalls(ctx, balls, cam) {
  for (const b of balls) {
    const x = b.x - cam.x;
    const y = b.y - cam.y;
    ctx.save();
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,180,80,0.8)';
    ctx.beginPath();
    ctx.arc(x - 1, y - 1, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawParticles(ctx, particles, cam) {
  for (const p of particles) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    ctx.save();
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(x, y, p.size * (0.5 + p.life / p.maxLife), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawSplashes(ctx, splashes, cam, time) {
  for (const s of splashes) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    const t = 1 - s.life / s.maxLife;
    ctx.save();
    ctx.globalAlpha = 0.7 * (1 - t);
    ctx.strokeStyle = '#dff3f5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 4 + t * 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
