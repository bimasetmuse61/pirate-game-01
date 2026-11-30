// shots.js — deterministic scenes for the screenshots, driven by
// ?shot=start|play|end&seed=N. Each scene stages the same chart the game
// builds, then poses the ships, the wind and the fight so one still frame
// shows the whole game: ship under sail, crew-and-cargo panel, an enemy
// sail on the horizon, a cannon arc on the water.
import { CONFIG } from './config.js';

function placeForShot(state, px, py, heading, windAngle) {
  const p = state.player;
  p.x = px;
  p.y = py;
  p.angle = heading;
  p.speed = 120;
  p.sails = 3;
  state.world.wind.angle = windAngle;
  state.world.wind.strength = 1.1;
  state.world.wind.targetAngle = windAngle;
  state.world.wind.targetStrength = 1.1;
}

export function setupShot(state, kind, seed) {
  state.shotMode = true;
  state.phase = kind === 'start' ? 'title' : kind === 'end' ? 'win' : 'playing';
  const W = CONFIG.worldWidth;
  const H = CONFIG.worldHeight;

  if (kind === 'start') {
    // Title over a fair wind: the Saltwind running before it, sails full.
    // The camera sits off her so she shows beside the title card, and a
    // distant red sail waits on the horizon.
    placeForShot(state, W / 2, H / 2, -0.5, -0.5);
    state.camFocus = { x: W / 2 + 208, y: H / 2 + 200 };
    state.player.gold = 0;
    state.player.crew = 18;
    state.player.balls = 42;
    state.player.rum = 12;
    state.player.hull = 100;
    state.enemies = [{
      kind: 'enemy',
      name: 'Black Gull',
      x: W / 2 + 600,
      y: H / 2 + 450,
      angle: Math.PI * 0.6,
      speed: 90,
      hull: 34,
      crew: 10,
      sails: 3,
      reload: 3,
      fireFlash: 0,
      sinkT: 0,
      smokeT: 0,
      hitFlash: 0,
    }];
    state.balls = [];
    state.time = 6;
    return;
  }

  if (kind === 'play') {
    // Mid-battle: an enemy on the horizon, a broadside already in the air,
    // the arc drawn bright on the water, treasure close aboard.
    placeForShot(state, W / 2, H / 2, -0.35, 1.2);
    const p = state.player;
    p.gold = 340;
    p.crew = 16;
    p.balls = 28;
    p.rum = 9;
    p.hull = 82;
    state.score = 1240;
    state.sunk = 2;
    state.elapsed = 96;
    state.feed = [
      { text: '⚓ Sank the Black Gull! +60 gold', t: 90 },
      { text: '◉ Fished up a chest! +45 gold', t: 93 },
      { text: '☠ The Crimson Eel is closing…', t: 95 },
    ];
    const enemy = {
      kind: 'enemy',
      name: 'Crimson Eel',
      x: p.x + 380,
      y: p.y - 280,
      angle: Math.PI * 0.78,
      speed: 95,
      hull: 22,
      crew: 10,
      sails: 3,
      reload: 1.2,
      fireFlash: 0,
      sinkT: 0,
      smokeT: 0,
      hitFlash: 0,
    };
    state.enemies = [enemy];
    // A volley already flying from our starboard guns, inside the arc.
    const base = p.angle + Math.PI / 2;
    state.balls = [-1, 0, 1].map((k) => ({
      x: p.x + Math.cos(base + k * 0.14) * 150,
      y: p.y + Math.sin(base + k * 0.14) * 150,
      vx: Math.cos(base + k * 0.14) * CONFIG.cannonBallSpeed,
      vy: Math.sin(base + k * 0.14) * CONFIG.cannonBallSpeed,
      fromPlayer: true,
      life: 0.55,
    }));
    // A chest and a rum barrel close by, and an island off the port bow.
    state.world.chests[0].x = p.x - 260;
    state.world.chests[0].y = p.y + 180;
    state.world.chests[0].taken = false;
    state.world.barrels[0].x = p.x + 190;
    state.world.barrels[0].y = p.y + 260;
    state.world.barrels[0].taken = false;
    state.aimSide = 1;
    state.time = 6;
    return;
  }

  // end: the victory frame — treasure aboard, a foe going down astern.
  // The camera sits off the Saltwind so she shows beside the legend card.
  placeForShot(state, W / 2, H / 2, -0.2, 0.6);
  state.camFocus = { x: W / 2 + 208, y: H / 2 + 200 };
  const p = state.player;
  p.gold = 640;
  p.crew = 15;
  p.balls = 31;
  p.rum = 14;
  p.hull = 88;
  state.score = 3120;
  state.sunk = 5;
  state.elapsed = 212;
  state.feed = [
    { text: '★ 600 gold aboard — PIRATE LEGEND!', t: 210 },
    { text: '⚓ Sank the Storm Crow! +60 gold', t: 208 },
    { text: '◉ Hidden cove plundered! +120 gold', t: 205 },
  ];
  const doomed = {
    kind: 'enemy',
    name: 'Storm Crow',
    x: p.x + 420,
    y: p.y - 80,
    angle: Math.PI * 0.9,
    speed: 20,
    hull: 0,
    crew: 4,
    sails: 3,
    reload: 9,
    fireFlash: 0,
    sinkT: 0.55,
    smokeT: 0,
    hitFlash: 0,
  };
  state.enemies = [doomed];
  state.particles = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    state.particles.push({
      x: p.x + Math.cos(a) * (60 + (i % 5) * 22),
      y: p.y + Math.sin(a) * (60 + (i % 5) * 22),
      vx: Math.cos(a) * 12,
      vy: Math.sin(a) * 12 - 8,
      life: 2.4,
      maxLife: 2.4,
      size: 4,
      color: i % 3 === 0 ? '#d9a441' : i % 3 === 1 ? '#f3d9a0' : '#e07a4f',
    });
  }
  state.balls = [];
  state.aimSide = 0;
  state.time = 6;
}
