// NOVA DASH — screenshot scenes. Each one plays the real rules forward from a
// fresh world for a fixed number of steps, steered by a simple autopilot, so the
// frame is what a short game really looks like and the same seed always gives the
// same frame. ?shot=start|play|late|end (with &seed=N) stages the scene.
import { FIELD, PULSE, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 16;
const LATE_SECONDS = 32;
const END_BUILD_SECONDS = 14;
const END_LIMIT_SECONDS = 150;
const SAMPLE = STEP;

/** The pilot's move and whether it fires the pulse on this step. */
function autopilot(state, mode) {
  const p = state.player;
  let nearestEnemy = null;
  let nearestEnemyDist = Infinity;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < nearestEnemyDist) { nearestEnemyDist = d; nearestEnemy = e; }
  }
  let nearestShard = null;
  let nearestShardDist = Infinity;
  for (const s of state.shards) {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < nearestShardDist) { nearestShardDist = d; nearestShard = s; }
  }

  // Suicide mode (the end scene after its build-up): fly straight at the nearest
  // mote and never pulse, so the game ends with a real score behind it.
  if (mode === 'suicide') {
    if (nearestEnemy === null) return { x: 0, y: 0, pulse: false };
    const dx = nearestEnemy.x - p.x;
    const dy = nearestEnemy.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len, pulse: false };
  }

  // Play mode: flee a mote that gets too close, otherwise chase the lowest shard;
  // pulse only when two or more motes are inside the blast, so the arena stays
  // busy for the screenshot and the pulse is spent on multi-kills.
  let dx = 0;
  let dy = 0;
  if (nearestEnemy !== null && nearestEnemyDist < 100) {
    dx = p.x - nearestEnemy.x;
    dy = p.y - nearestEnemy.y;
  } else if (nearestShard !== null) {
    dx = nearestShard.x - p.x;
    dy = nearestShard.y - p.y;
  } else {
    dx = FIELD.width / 2 - p.x;
    dy = FIELD.height / 2 - p.y;
  }
  const len = Math.hypot(dx, dy) || 1;
  let inBlast = 0;
  for (const e of state.enemies) {
    if (Math.hypot(e.x - p.x, e.y - p.y) < PULSE.radius + e.radius - 6) inBlast += 1;
  }
  const pulse = inBlast >= 2 && state.pulseCooldown <= 0;
  return { x: dx / len, y: dy / len, pulse };
}

function runPilot(world, seconds, mode) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const move = autopilot(world.state, mode);
    const events = world.step(SAMPLE, { x: move.x, y: move.y }, move.pulse, false);
    if (events & EVENT_OVER) return true;
  }
  return world.state.lives <= 0;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play' || name === 'late') {
    const seconds = name === 'late' ? LATE_SECONDS : PLAY_SECONDS;
    const over = runPilot(world, seconds, 'play');
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    runPilot(world, END_BUILD_SECONDS, 'play');
    const over = runPilot(world, END_LIMIT_SECONDS, 'suicide');
    // If the suicide run somehow survived the limit, keep stepping it until it ends.
    let guard = 0;
    while (!over && world.state.lives > 0 && guard < 6000) {
      const move = autopilot(world.state, 'suicide');
      const events = world.step(SAMPLE, { x: move.x, y: move.y }, false, false);
      guard += 1;
      if (events & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // Any other name is the title scene: a few seconds of attract mode.
  for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, false, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
