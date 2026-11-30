// main.js — Saltwind Corsair: the game loop, the helm, the guns, the enemy
// captains, and the win and lose conditions. The sea is a chart; the wind
// decides how fast any sail fills; cargo and crew trade against speed and
// guns; and the tide only turns when the captain earns it.
import { CONFIG } from './config.js';
import { buildWorld, clampToWorld, isOnIsland, makeEnemy, reefAt, sailEfficiency, spawnPoint, updateWind } from './world.js';
import { angleDiff, clamp, dist, makeRng, range } from './random.js';
import { createInput } from './input.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';
import {
  drawBalls, drawCannonArcs, drawIslands, drawParticles, drawPickups,
  drawReefs, drawSea, drawShip, drawSplashes,
} from './render.js';
import { drawHUD, drawLose, drawPaused, drawTitle, drawTopBar, drawWin } from './render-hud.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.viewWidth;
canvas.height = CONFIG.viewHeight;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '20261130');
const shotKind = params.get('shot');
const rng = makeRng(seed);

const world = buildWorld(seed);
// Compass roses and soundings pinned to the chart, placed once per seed.
world.chartRoses = [];
for (let i = 0; i < 4; i++) {
  world.chartRoses.push({
    x: range(rng, 400, CONFIG.worldWidth - 400),
    y: range(rng, 400, CONFIG.worldHeight - 400),
  });
}
world.soundings = [];
for (let i = 0; i < 26; i++) {
  world.soundings.push({
    x: range(rng, 200, CONFIG.worldWidth - 200),
    y: range(rng, 200, CONFIG.worldHeight - 200),
    depth: 4 + Math.floor(rng() * 22),
  });
}

const state = {
  phase: 'title', // title | playing | win | lose
  paused: false,
  shotMode: false,
  time: 0,
  elapsed: 0,
  score: 0,
  sunk: 0,
  spawnTimer: 8,
  enemiesSpawned: 0,
  feed: [],
  balls: [],
  particles: [],
  splashes: [],
  aimSide: 0,
  cam: { x: 0, y: 0 },
  camFocus: null, // a screenshot may focus the camera off the ship
  world,
  player: newPlayer(),
  enemies: [],
};

function newPlayer() {
  return {
    kind: 'player',
    name: 'Saltwind',
    x: CONFIG.worldWidth / 2,
    y: CONFIG.worldHeight / 2,
    angle: -Math.PI / 2,
    speed: 0,
    sails: 0,
    hull: CONFIG.playerHull,
    crew: CONFIG.playerCrew,
    gold: 0,
    rum: CONFIG.startRum,
    balls: CONFIG.startBalls,
    reloadPort: 0,
    reloadStarboard: 0,
    fireFlash: 0,
    hitFlash: 0,
    reefT: 0,
    sx: 0,
    sy: 0,
  };
}

const input = createInput(canvas);

function say(text) {
  state.feed.push({ text, t: state.elapsed });
  if (state.feed.length > 4) state.feed.shift();
}

function addScore(n) {
  state.score += n;
}

if (shotKind) {
  setupShot(state, shotKind, seed);
  if (state.phase === 'title') state.player.sails = 3;
} else {
  say('☠ Welcome aboard the Saltwind, Captain.');
  say(`Goal: ${CONFIG.goldGoal} gold, or sink ${CONFIG.sinkGoal} ships.`);
}

// ---- firing ----

function fireBroadside(side) {
  const p = state.player;
  if (state.phase !== 'playing') return;
  if (p.balls < CONFIG.cannonBallsPerVolley) {
    say('No shot left! Catch a cache or sink a foe.');
    return;
  }
  const reloadKey = side < 0 ? 'reloadPort' : 'reloadStarboard';
  if (p[reloadKey] > 0) return;
  const crewFactor = clamp(CONFIG.crewReloadFactor / Math.max(4, p.crew), 0.7, 2.2);
  p[reloadKey] = CONFIG.cannonReloadSec * crewFactor;
  p.balls -= CONFIG.cannonBallsPerVolley;
  const base = p.angle + (side * Math.PI) / 2;
  for (let i = -1; i <= 1; i++) {
    const a = base + (i * CONFIG.cannonSpreadDeg * Math.PI) / 180;
    state.balls.push({
      x: p.x + Math.cos(a) * 26,
      y: p.y + Math.sin(a) * 26,
      vx: Math.cos(a) * CONFIG.cannonBallSpeed + Math.cos(p.angle) * p.speed * 0.4,
      vy: Math.sin(a) * CONFIG.cannonBallSpeed + Math.sin(p.angle) * p.speed * 0.4,
      fromPlayer: true,
      life: CONFIG.cannonRange / CONFIG.cannonBallSpeed + 0.15,
    });
  }
  p.fireFlash = 0.12;
  sfx.cannon();
  burst(p.x + Math.cos(base) * 30, p.y + Math.sin(base) * 30, '#ffb450', 8);
}

function enemyFire(e) {
  const base = Math.atan2(state.player.y - e.y, state.player.x - e.x);
  for (let i = -1; i <= 1; i += 2) {
    const a = base + (i * 0.09);
    state.balls.push({
      x: e.x + Math.cos(a) * 26,
      y: e.y + Math.sin(a) * 26,
      vx: Math.cos(a) * (CONFIG.cannonBallSpeed - 60),
      vy: Math.sin(a) * (CONFIG.cannonBallSpeed - 60),
      fromPlayer: false,
      life: CONFIG.enemyRange / (CONFIG.cannonBallSpeed - 60) + 0.15,
    });
  }
  e.reload = CONFIG.enemyReloadSec * (0.9 + rng() * 0.4);
  e.fireFlash = 0.12;
  sfx.enemyCannon();
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const sp = 30 + rng() * 70;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.4 + rng() * 0.3,
      maxLife: 0.7,
      size: 2 + rng() * 3,
      color,
    });
  }
}

// ---- per-frame update ----

function update(dt) {
  state.time += dt;
  if (state.phase === 'playing' && !state.paused) state.elapsed += dt;

  // Pause and mute are always live.
  if (input.consume('KeyP') && state.phase === 'playing') state.paused = !state.paused;
  if (input.consume('KeyM')) {
    const m = toggleMute();
    say(m ? '🔇 Sound off.' : '🔊 Sound on.');
  }

  if (state.phase === 'title') {
    if (input.consume('Enter') || input.consumeClick()) startGame();
    // Attract mode: the Saltwind sails herself across the chart.
    sailShip(state.player, dt, 0.35, true);
    updateWind(world, dt, rng);
    updateCamera(dt);
    return;
  }

  if (state.phase === 'win' || state.phase === 'lose') {
    if (input.consume('Enter') || input.consumeClick()) restart();
    updateWind(world, dt, rng);
    updateParticles(dt);
    updateCamera(dt);
    return;
  }

  if (state.paused) return;

  const p = state.player;
  updateWind(world, dt, rng);

  // Helm: turn only with way on her, and trim the sails.
  const turn = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  const way = clamp(Math.abs(p.speed) / 60, 0, 1);
  p.angle += turn * CONFIG.shipTurnRate * way * dt;
  if (input.consume('ArrowUp') || input.consume('KeyW')) p.sails = Math.min(3, p.sails + 1);
  if (input.consume('ArrowDown') || input.consume('KeyS')) p.sails = Math.max(0, p.sails - 1);

  sailShip(p, dt, 0, false);
  p.reloadPort = Math.max(0, p.reloadPort - dt);
  p.reloadStarboard = Math.max(0, p.reloadStarboard - dt);
  p.fireFlash = Math.max(0, p.fireFlash - dt);
  p.hitFlash = Math.max(0, p.hitFlash - dt);
  p.reefT = Math.max(0, p.reefT - dt);

  // Guns: Space fires toward the mouse; Q port, E starboard, click the same.
  const aim = aimSideFromMouse();
  state.aimSide = aim;
  if (input.consume('Space') || input.consumeClick()) {
    unlockAudio();
    fireBroadside(aim);
  }
  if (input.consume('KeyQ')) fireBroadside(-1);
  if (input.consume('KeyE')) fireBroadside(1);

  // Rum mends the hull, at the price of cargo.
  if (input.consume('KeyR')) {
    if (p.rum >= CONFIG.repairRumCost && p.hull < CONFIG.playerHull) {
      p.rum -= CONFIG.repairRumCost;
      p.hull = Math.min(CONFIG.playerHull, p.hull + CONFIG.repairHull);
      say(`🛠 Crew patches the hull with ${CONFIG.repairRumCost} rum.`);
      sfx.creak();
    } else if (p.rum < CONFIG.repairRumCost) {
      say('No rum left to mend with — find a barrel.');
    }
  }

  updateEnemies(dt);
  updateBalls(dt);
  updatePickups(dt);
  updateParticles(dt);
  updateSplashes(dt);
  updateSpawns(dt);
  updateCamera(dt);

  // Win and lose.
  if (p.gold >= CONFIG.goldGoal || state.sunk >= CONFIG.sinkGoal) {
    state.phase = 'win';
    sfx.fanfare();
  } else if (p.hull <= 0) {
    state.phase = 'lose';
    sfx.defeat();
    sfx.sink();
  } else if (state.elapsed >= CONFIG.gameLengthSec) {
    state.phase = 'lose';
    sfx.defeat();
  }
}

function sailShip(ship, dt, autoTurn, attract) {
  const eff = sailEfficiency(ship.angle, world.wind.angle);
  const cargo = ship.kind === 'player' ? ship.gold + ship.rum * 2 : 0;
  const cargoPenalty = 1 - Math.min(0.35, cargo * CONFIG.cargoSlowdown);
  const target = CONFIG.shipMaxSpeed
    * (ship.sails / 3)
    * eff
    * world.wind.strength
    * cargoPenalty;
  const accel = CONFIG.shipAccel * (target > ship.speed ? 1 : 1.6);
  if (ship.speed < target) ship.speed = Math.min(target, ship.speed + accel * dt);
  else ship.speed = Math.max(target, ship.speed - accel * dt);
  if (attract) ship.angle += autoTurn * dt;
  ship.x += Math.cos(ship.angle) * ship.speed * dt;
  ship.y += Math.sin(ship.angle) * ship.speed * dt;

  // Islands stop a ship dead; reefs tear the hull.
  const isle = isOnIsland(world, ship.x, ship.y, 6);
  if (isle) {
    const dx = ship.x - isle.x;
    const dy = ship.y - isle.y;
    const d = Math.hypot(dx, dy) || 1;
    ship.x = isle.x + (dx / d) * (isle.radius + 10);
    ship.y = isle.y + (dy / d) * (isle.radius + 10);
    ship.speed *= 0.4;
    if (ship.kind === 'player' && ship.speed > 40) {
      ship.hull = Math.max(0, ship.hull - 1);
    }
  }
  const reef = reefAt(world, ship.x, ship.y);
  if (reef && ship.kind === 'player' && ship.reefT <= 0) {
    ship.hull = Math.max(0, ship.hull - CONFIG.reefDamage);
    ship.reefT = 1.2;
    ship.speed *= CONFIG.reefSlow;
    ship.hitFlash = 0.4;
    say('🪨 Reef! The hull scrapes coral.');
    sfx.hit();
  }
  const clamped = clampToWorld(ship.x, ship.y, 40);
  ship.x = clamped.x;
  ship.y = clamped.y;
}

function aimSideFromMouse() {
  const p = state.player;
  const wx = input.mouseX + state.cam.x;
  const wy = input.mouseY + state.cam.y;
  const dx = wx - p.x;
  const dy = wy - p.y;
  const cross = Math.cos(p.angle) * dy - Math.sin(p.angle) * dx;
  return cross >= 0 ? 1 : -1;
}

function updateEnemies(dt) {
  const p = state.player;
  for (const e of state.enemies) {
    if (e.sinkT > 0) {
      e.sinkT += dt;
      e.speed = Math.max(0, e.speed - 40 * dt);
      e.x += Math.cos(e.angle) * e.speed * dt;
      e.y += Math.sin(e.angle) * e.speed * dt;
      continue;
    }
    // Chase the Saltwind, but keep a gunnery distance and turn to broadside.
    const d = dist(e.x, e.y, p.x, p.y);
    const toPlayer = Math.atan2(p.y - e.y, p.x - e.x);
    let want = toPlayer;
    if (d < 240) want = toPlayer + Math.PI / 2; // turn to show her guns
    else if (d < 420) want = toPlayer + Math.PI / 2.4;
    e.angle += clamp(angleDiff(e.angle, want), -1.1 * dt, 1.1 * dt);
    e.sails = 3;
    sailShip(e, dt, 0, false);
    e.reload -= dt;
    e.fireFlash = Math.max(0, e.fireFlash - dt);
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.reload <= 0 && d < CONFIG.enemyRange && Math.abs(angleDiff(e.angle, toPlayer)) > 0.9) {
      enemyFire(e);
    }
    // Ram: a collision hurts both ships.
    if (d < 52) {
      e.hull -= CONFIG.collisionDamage;
      p.hull = Math.max(0, p.hull - CONFIG.collisionDamage);
      p.hitFlash = 0.5;
      e.hitFlash = 0.5;
      say(`💥 ${e.name} rams the Saltwind!`);
      sfx.hit();
      const push = Math.atan2(p.y - e.y, p.x - e.x);
      p.x += Math.cos(push) * 26;
      p.y += Math.sin(push) * 26;
      e.x -= Math.cos(push) * 26;
      e.y -= Math.sin(push) * 26;
    }
    if (e.hull <= 0) {
      e.sinkT = 0.001;
      state.sunk += 1;
      p.gold += CONFIG.goldPerSink;
      addScore(CONFIG.scorePerSink + CONFIG.goldPerSink * CONFIG.scorePerGold);
      say(`⚓ Sank the ${e.name}! +${CONFIG.goldPerSink} gold.`);
      sfx.sink();
      burst(e.x, e.y, '#e07a4f', 16);
    }
  }
  state.enemies = state.enemies.filter((e) => e.sinkT <= 2.4);
}

function updateBalls(dt) {
  const p = state.player;
  for (const b of state.balls) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0) {
      state.splashes.push({ x: b.x, y: b.y, life: 0.5, maxLife: 0.5 });
      sfx.splash();
      continue;
    }
    if (b.fromPlayer) {
      for (const e of state.enemies) {
        if (e.sinkT > 0) continue;
        if (dist(b.x, b.y, e.x, e.y) < 30) {
          e.hull -= CONFIG.cannonDamage;
          e.crew = Math.max(0, e.crew - 1);
          e.hitFlash = 0.5;
          b.life = 0;
          burst(b.x, b.y, '#ffb450', 10);
          sfx.hit();
          break;
        }
      }
    } else if (dist(b.x, b.y, p.x, p.y) < 30) {
      p.hull = Math.max(0, p.hull - CONFIG.enemyDamage);
      p.crew = Math.max(0, p.crew - 1);
      p.hitFlash = 0.5;
      b.life = 0;
      burst(b.x, b.y, '#ff5a3c', 10);
      sfx.hit();
      say('💥 Hit! A hand is lost overboard.');
    }
    if (isOnIsland(world, b.x, b.y, 0)) b.life = 0;
  }
  state.balls = state.balls.filter((b) => b.life > 0);
}

function updatePickups(dt) {
  const p = state.player;
  for (const chest of world.chests) {
    if (!chest.taken && dist(p.x, p.y, chest.x, chest.y) < 40) {
      chest.taken = true;
      p.gold += CONFIG.goldPerChest;
      addScore(CONFIG.scorePerChest + CONFIG.goldPerChest * CONFIG.scorePerGold);
      say(`◉ Fished up a chest! +${CONFIG.goldPerChest} gold.`);
      sfx.coin();
      burst(chest.x, chest.y, GOLD, 12);
    }
  }
  for (const barrel of world.barrels) {
    if (!barrel.taken && dist(p.x, p.y, barrel.x, barrel.y) < 40) {
      barrel.taken = true;
      p.rum += CONFIG.rumPerBarrel;
      say(`▣ Hauled in rum! +${CONFIG.rumPerBarrel} casks.`);
      sfx.coin();
      burst(barrel.x, barrel.y, '#e07a4f', 8);
    }
  }
  for (const cove of world.coves) {
    if (!cove.taken && dist(p.x, p.y, cove.x, cove.y) < 46) {
      cove.taken = true;
      p.gold += CONFIG.goldPerCove;
      addScore(CONFIG.goldPerCove * CONFIG.scorePerGold);
      say(`✦ Hidden cove plundered! +${CONFIG.goldPerCove} gold.`);
      sfx.fanfare();
      burst(cove.x, cove.y, GOLD, 20);
    }
  }
}

function updateSpawns(dt) {
  state.spawnTimer -= dt;
  const alive = state.enemies.filter((e) => e.sinkT <= 0).length;
  if (state.spawnTimer <= 0 && alive < CONFIG.maxEnemies && state.enemiesSpawned < CONFIG.maxEnemyTotal) {
    state.spawnTimer = CONFIG.enemySpawnEverySec;
    const pt = spawnPoint(world, state.player.x, state.player.y, rng);
    const e = makeEnemy(world, pt.x, pt.y);
    state.enemies.push(e);
    state.enemiesSpawned += 1;
    say(`☠ A sail on the horizon — the ${e.name} approaches!`);
  }
}

function updateParticles(dt) {
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
}

function updateSplashes(dt) {
  for (const s of state.splashes) s.life -= dt;
  state.splashes = state.splashes.filter((s) => s.life > 0);
}

function updateCamera(dt) {
  const p = state.player;
  // A screenshot may pull the focus off the ship so she stays visible
  // beside an overlay; in play the camera always rides the helm.
  const focus = state.camFocus || p;
  const playW = CONFIG.viewWidth - CONFIG.hudWidth;
  const tx = clamp(focus.x - playW / 2, 0, CONFIG.worldWidth - playW);
  const ty = clamp(focus.y - CONFIG.viewHeight / 2, 0, CONFIG.worldHeight - CONFIG.viewHeight);
  const k = 1 - Math.pow(0.001, dt);
  state.cam.x += (tx - state.cam.x) * k;
  state.cam.y += (ty - state.cam.y) * k;
}

// ---- render ----

function render() {
  const cam = state.cam;
  drawSea(ctx, cam, state.time, world);
  drawIslands(ctx, cam, world, state.time);
  drawReefs(ctx, cam, world, state.time);
  drawPickups(ctx, cam, world, state.time);

  // Screen positions for every ship, so arcs and hulls share one truth.
  const p = state.player;
  p.sx = p.x - cam.x;
  p.sy = p.y - cam.y;
  for (const e of state.enemies) {
    e.sx = e.x - cam.x;
    e.sy = e.y - cam.y;
  }

  if (state.phase === 'playing') drawCannonArcs(ctx, p, state.aimSide);
  drawBalls(ctx, state.balls, cam);
  drawSplashes(ctx, state.splashes, cam, state.time);
  for (const e of state.enemies) {
    if (e.sx < -160 || e.sx > CONFIG.viewWidth + 160 || e.sy < -160 || e.sy > CONFIG.viewHeight + 160) continue;
    drawShip(ctx, e, state.time, false, dist(e.x, e.y, p.x, p.y));
  }
  drawShip(ctx, p, state.time, true, 0);
  drawParticles(ctx, state.particles, cam);

  drawHUD(ctx, state);
  if (state.phase === 'playing' || state.phase === 'win' || state.phase === 'lose') {
    drawTopBar(ctx, state);
  }
  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'win') drawWin(ctx, state);
  else if (state.phase === 'lose') drawLose(ctx, state);
  else if (state.paused) drawPaused(ctx);
}

function startGame() {
  unlockAudio();
  state.phase = 'playing';
  state.player.sails = 2;
  say('⛵ Full sail! The chart is yours, Captain.');
}

function restart() {
  const keepWorld = state.world;
  const fresh = {
    phase: 'title',
    paused: false,
    shotMode: false,
    time: 0,
    elapsed: 0,
    score: 0,
    sunk: 0,
    spawnTimer: 8,
    enemiesSpawned: 0,
    feed: [],
    balls: [],
    particles: [],
    splashes: [],
    aimSide: 0,
    cam: { x: 0, y: 0 },
    camFocus: null, // a screenshot may focus the camera off the ship
    world: keepWorld,
    player: newPlayer(),
    enemies: [],
  };
  Object.assign(state, fresh);
  say('☠ Welcome aboard the Saltwind, Captain.');
}

// ---- loop ----

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.shotMode) {
    update(dt);
  } else {
    // A still frame for the screenshot: the sea breathes, nothing moves.
    updateCamera(0.016);
  }
  render();
  requestAnimationFrame(frame);
}

updateCamera(1);
requestAnimationFrame(frame);
