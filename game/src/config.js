// NOVA DASH — configuration. One place for every number the game tunes by.
export const FIELD = { width: 960, height: 640 };
/** Fixed simulation step, seconds. */
export const STEP = 1 / 60;
export const LIVES = 3;
export const BEST_KEY = 'novadash-best';

export const PLAYER = {
  radius: 14,
  accel: 2600,
  maxSpeed: 340,
  drag: 3.2,
};

export const PULSE = {
  radius: 125,
  cooldown: 2.2,
  killScore: 25,
};

export const SHARD = {
  radius: 11,
  score: 50,
  /** Seconds a shard stays on the field before it fades. */
  ttl: 11,
  /** Seconds between shard spawns (shorter as waves rise). */
  spawnEvery: 1.8,
};

export const ENEMY = {
  drifter: { radius: 16, speed: 70, score: 25 },
  chaser: { radius: 15, speed: 105, score: 40 },
  splitter: { radius: 19, speed: 60, score: 40 },
  mini: { radius: 9, speed: 150, score: 15 },
};

/** Wave n spawns this many enemies, over this long between spawns. */
export function waveSize(wave) {
  return 6 + wave * 3;
}
export function spawnInterval(wave) {
  return Math.max(0.45, 1.35 - wave * 0.09);
}
/** Enemy speed grows with the wave, capped so the game stays fair. */
export function waveSpeed(wave) {
  return 1 + Math.min(0.9, (wave - 1) * 0.09);
}

export const COLORS = {
  bg: '#070a18',
  grid: 'rgba(90, 120, 255, 0.08)',
  player: '#4dffff',
  playerCore: '#ffffff',
  drifter: '#ff4dd2',
  chaser: '#ff5a3c',
  splitter: '#b46bff',
  mini: '#ff8ad8',
  shard: '#ffd94d',
  shardCore: '#fff6c9',
  pulse: '#7dffce',
  text: '#eaf6ff',
  dim: '#8fa8c8',
  danger: '#ff5a5a',
};
