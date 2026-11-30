// config.js — every tuning number for Saltwind Corsair lives here, so the
// rest of the game reads plain words (SAIL_MAX_SPEED, CANNON_RANGE) instead
// of magic numbers.
export const CONFIG = {
  // Canvas and world.
  viewWidth: 1280,
  viewHeight: 800,
  worldWidth: 3400,
  worldHeight: 2600,
  hudWidth: 264,

  // Sailing.
  shipTurnRate: 1.9, // radians per second at full way
  shipMaxSpeed: 165, // px per second, full sails, beam reach
  shipAccel: 90, // px per second squared toward target speed
  sailSteps: 4, // 0 = bare poles .. 3 = full sail
  cargoSlowdown: 0.00045, // max-speed lost per gold+rum carried
  windMin: 0.55,
  windMax: 1.45,
  windShiftEverySec: 26,

  // Cannons.
  cannonRange: 300,
  cannonBallSpeed: 430,
  cannonSpreadDeg: 9,
  cannonBallsPerVolley: 3,
  cannonReloadSec: 1.7,
  cannonDamage: 13,
  cannonBallCost: 1,
  enemyReloadSec: 2.6,
  enemyDamage: 8,
  enemyRange: 260,

  // Hull, crew and cargo.
  playerHull: 100,
  enemyHull: 34,
  playerCrew: 18,
  enemyCrew: 10,
  startBalls: 42,
  startRum: 12,
  repairRumCost: 5,
  repairHull: 18,
  crewReloadFactor: 18, // reload scales with (crew / this)
  goldPerSink: 60,
  goldPerChest: 45,
  goldPerCove: 120,
  rumPerBarrel: 6,
  ballsPerCache: 10,

  // Goals and time.
  goldGoal: 600,
  sinkGoal: 5,
  gameLengthSec: 300,
  enemySpawnEverySec: 13,
  maxEnemies: 3,
  maxEnemyTotal: 9,

  // Pickups and hazards.
  chestCount: 9,
  barrelCount: 8,
  coveCount: 2,
  islandCount: 7,
  reefCount: 11,
  reefDamage: 9,
  reefSlow: 0.45,
  collisionDamage: 7,

  // Scoring.
  scorePerGold: 2,
  scorePerSink: 150,
  scorePerChest: 40,
};
