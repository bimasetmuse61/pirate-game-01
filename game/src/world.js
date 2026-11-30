// world.js — builds the charted sea: islands, reefs, floating treasure,
// hidden coves, the wind that drives every sail, and the enemy sloops that
// hunt across it. Everything is placed from one seed, so a seed rebuilds
// the same chart every time.
import { CONFIG } from './config.js';
import { clamp, makeRng, pick, range } from './random.js';

const ENEMY_NAMES = [
  'Black Gull', 'Widow’s Wake', 'Crimson Eel', 'Salt Hag', 'Gallows Bird',
  'Red Herring', 'Storm Crow', 'Drowned Bell', 'Cutlass Kate',
];

const ISLE_NAMES = [
  'Gullrock', 'Turtle Back', 'Dead Man’s Cay', 'Rum Barrel Isle',
  'Widow Point', 'Crabclaw', 'Last Light',
];

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const W = CONFIG.worldWidth;
  const H = CONFIG.worldHeight;

  const islands = [];
  for (let i = 0; i < CONFIG.islandCount; i++) {
    const x = range(rng, 320, W - 320);
    const y = range(rng, 320, H - 320);
    if (islands.some((o) => Math.hypot(o.x - x, o.y - y) < 520)) continue;
    if (Math.hypot(x - W / 2, y - H / 2) < 420) continue; // keep the middle clear
    const blobs = [];
    const n = 3 + Math.floor(rng() * 3);
    for (let b = 0; b < n; b++) {
      blobs.push({
        dx: range(rng, -70, 70),
        dy: range(rng, -55, 55),
        r: range(rng, 42, 95),
      });
    }
    islands.push({
      x, y, blobs,
      radius: 150,
      name: ISLE_NAMES[i % ISLE_NAMES.length],
      palms: Math.floor(range(rng, 3, 7)),
      palmSeed: Math.floor(rng() * 1e9),
    });
  }

  const reefs = [];
  for (let i = 0; i < CONFIG.reefCount; i++) {
    const x = range(rng, 200, W - 200);
    const y = range(rng, 200, H - 200);
    if (islands.some((o) => Math.hypot(o.x - x, o.y - y) < 260)) continue;
    reefs.push({ x, y, r: range(rng, 34, 70), seed: Math.floor(rng() * 1e9) });
  }

  const chests = [];
  for (let i = 0; i < CONFIG.chestCount; i++) {
    chests.push({
      x: range(rng, 240, W - 240),
      y: range(rng, 240, H - 240),
      taken: false,
      bob: rng() * Math.PI * 2,
    });
  }

  const barrels = [];
  for (let i = 0; i < CONFIG.barrelCount; i++) {
    barrels.push({
      x: range(rng, 240, W - 240),
      y: range(rng, 240, H - 240),
      taken: false,
      bob: rng() * Math.PI * 2,
    });
  }

  const coves = [];
  for (let i = 0; i < CONFIG.coveCount && islands.length > 0; i++) {
    const isle = islands[(i * 3 + 1) % islands.length];
    coves.push({
      x: isle.x + range(rng, -190, 190),
      y: isle.y + range(rng, -150, 150),
      taken: false,
      bob: rng() * Math.PI * 2,
    });
  }

  return {
    seed,
    islands,
    reefs,
    chests,
    barrels,
    coves,
    wind: {
      angle: range(rng, 0, Math.PI * 2),
      strength: range(rng, 0.8, 1.2),
      timer: CONFIG.windShiftEverySec,
      targetAngle: 0,
      targetStrength: 1,
    },
    enemyNames: [...ENEMY_NAMES],
    nextEnemyName: 0,
  };
}

// Ease the wind toward a new heading and strength, then snap to it.
export function updateWind(world, dt, rng) {
  const wind = world.wind;
  wind.timer -= dt;
  if (wind.timer <= 0) {
    wind.timer = CONFIG.windShiftEverySec;
    wind.targetAngle = wind.angle + range(rng, -1.1, 1.1);
    wind.targetStrength = range(rng, CONFIG.windMin, CONFIG.windMax);
  }
  const k = Math.min(1, dt * 0.12);
  let d = wind.targetAngle - wind.angle;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  wind.angle += d * k;
  wind.strength += (wind.targetStrength - wind.strength) * k;
}

// How well the wind fills the sails on a heading: 1.0 running before it,
// 1.15 on a beam reach, 0.35 close-hauled, 0.1 dead in irons.
export function sailEfficiency(heading, windAngle) {
  let a = Math.abs(heading - windAngle);
  while (a > Math.PI) a = Math.PI * 2 - a;
  const deg = (a * 180) / Math.PI;
  if (deg < 20) return 0.1;
  if (deg < 45) return 0.35;
  if (deg < 75) return 0.8;
  if (deg < 115) return 1.15;
  if (deg < 150) return 1.0;
  return 0.95;
}

export function nextEnemyName(world) {
  const name = world.enemyNames[world.nextEnemyName % world.enemyNames.length];
  world.nextEnemyName += 1;
  return name;
}

// Pick a spawn point on the chart edge far from the player ship.
export function spawnPoint(world, px, py, rng) {
  for (let tries = 0; tries < 12; tries++) {
    const edge = Math.floor(rng() * 4);
    let x;
    let y;
    if (edge === 0) { x = range(rng, 150, CONFIG.worldWidth - 150); y = 150; }
    else if (edge === 1) { x = range(rng, 150, CONFIG.worldWidth - 150); y = CONFIG.worldHeight - 150; }
    else if (edge === 2) { x = 150; y = range(rng, 150, CONFIG.worldHeight - 150); }
    else { x = CONFIG.worldWidth - 150; y = range(rng, 150, CONFIG.worldHeight - 150); }
    if (Math.hypot(x - px, y - py) > 900) return { x, y };
  }
  return { x: 200, y: 200 };
}

export function makeEnemy(world, x, y) {
  return {
    kind: 'enemy',
    name: nextEnemyName(world),
    x, y,
    angle: Math.atan2(CONFIG.worldHeight / 2 - y, CONFIG.worldWidth / 2 - x),
    speed: 0,
    hull: CONFIG.enemyHull,
    crew: CONFIG.enemyCrew,
    sails: 3,
    reload: 2,
    fireFlash: 0,
    sinkT: 0, // >0 while sinking
    smokeT: 0,
    hitFlash: 0,
  };
}

export function isOnIsland(world, x, y, margin) {
  for (const isle of world.islands) {
    for (const b of isle.blobs) {
      if (Math.hypot(x - (isle.x + b.dx), y - (isle.y + b.dy)) < b.r + margin) return isle;
    }
  }
  return null;
}

export function reefAt(world, x, y) {
  for (const reef of world.reefs) {
    if (Math.hypot(x - reef.x, y - reef.y) < reef.r) return reef;
  }
  return null;
}

export function clampToWorld(x, y, margin) {
  return {
    x: clamp(x, margin, CONFIG.worldWidth - margin),
    y: clamp(y, margin, CONFIG.worldHeight - margin),
  };
}
