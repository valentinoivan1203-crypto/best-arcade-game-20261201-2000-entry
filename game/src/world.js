// NOVA DASH — the world: player, enemies, shards, waves, collisions and score.
// The world advances in fixed steps; it knows nothing about the keyboard, the canvas
// or sound, so the screenshot scenes can drive it with a scripted pilot instead.
import { FIELD, PLAYER, PULSE, SHARD, ENEMY, LIVES, STEP, waveSize, spawnInterval, waveSpeed } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;
export const EVENT_SHARD = 8;
export const EVENT_PULSE = 16;

export const KIND_DRIFTER = 'drifter';
export const KIND_CHASER = 'chaser';
export const KIND_SPLITTER = 'splitter';
export const KIND_MINI = 'mini';

function multOf(combo) {
  return Math.min(5, 1 + Math.floor(combo / 4));
}

export function createWorld(random) {
  const state = {
    player: { x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 0, radius: PLAYER.radius },
    enemies: [],
    shards: [],
    particles: [],
    popups: [],
    pulses: [],
    score: 0,
    lives: LIVES,
    wave: 1,
    combo: 0,
    mult: 1,
    pulseCooldown: 0,
    spawnQueue: 0,
    spawnTimer: 0,
    shardTimer: 1.2,
    waveBanner: 0,
    shake: 0,
    time: 0,
  };

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = random.next() * Math.PI * 2;
      const v = random.range(speed * 0.4, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: random.range(0.35, 0.8), maxLife: 0.8,
        color, size: random.range(2, 5),
      });
    }
  }

  function popup(x, y, text, color) {
    state.popups.push({ x, y, text, life: 1.1, color });
  }

  function spawnEnemy() {
    const wave = state.wave;
    const roll = random.next();
    let type = KIND_DRIFTER;
    if (wave >= 3 && roll < 0.2) type = KIND_SPLITTER;
    else if (wave >= 2 && roll < 0.45) type = KIND_CHASER;
    const def = ENEMY[type];
    // Pick an edge and a point just outside it.
    const edge = random.int(0, 3);
    let x = 0;
    let y = 0;
    if (edge === 0) { x = random.range(0, FIELD.width); y = -30; }
    if (edge === 1) { x = FIELD.width + 30; y = random.range(0, FIELD.height); }
    if (edge === 2) { x = random.range(0, FIELD.width); y = FIELD.height + 30; }
    if (edge === 3) { x = -30; y = random.range(0, FIELD.height); }
    const speed = def.speed * waveSpeed(wave) * random.range(0.85, 1.15);
    // Drifters aim at a random point inside the arena; chasers and splitters head for the player.
    const tx = type === KIND_DRIFTER ? random.range(80, FIELD.width - 80) : state.player.x;
    const ty = type === KIND_DRIFTER ? random.range(80, FIELD.height - 80) : state.player.y;
    const dx = tx - x;
    const dy = ty - y;
    const len = Math.hypot(dx, dy) || 1;
    state.enemies.push({
      type, x, y,
      vx: (dx / len) * speed, vy: (dy / len) * speed,
      radius: def.radius, speed,
      wobble: random.next() * Math.PI * 2,
      wobbleSpeed: random.range(1.5, 3.5),
    });
  }

  function spawnShard() {
    state.shards.push({
      x: random.range(50, FIELD.width - 50),
      y: random.range(60, FIELD.height - 60),
      vx: random.range(-12, 12), vy: random.range(-12, 12),
      radius: SHARD.radius, ttl: SHARD.ttl,
    });
  }

  function startWave() {
    state.spawnQueue = waveSize(state.wave);
    state.spawnTimer = 0.6;
    state.waveBanner = 2.2;
  }

  function reset() {
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height / 2;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.angle = -Math.PI / 2;
    state.player.invuln = 0;
    state.enemies.length = 0;
    state.shards.length = 0;
    state.particles.length = 0;
    state.popups.length = 0;
    state.pulses.length = 0;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.combo = 0;
    state.mult = 1;
    state.pulseCooldown = 0;
    state.shardTimer = 1.2;
    state.shake = 0;
    state.time = 0;
    startWave();
  }

  function firePulse() {
    if (state.pulseCooldown > 0) return 0;
    state.pulseCooldown = PULSE.cooldown;
    const p = state.player;
    state.pulses.push({ x: p.x, y: p.y, r: 10, life: 0.45, maxLife: 0.45 });
    let events = EVENT_PULSE;
    let kills = 0;
    const survivors = [];
    for (const e of state.enemies) {
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < PULSE.radius + e.radius) {
        kills += 1;
        state.combo += 1;
        state.mult = multOf(state.combo);
        const gain = ENEMY[e.type].score * state.mult;
        state.score += gain;
        popup(e.x, e.y, `+${gain}`, '#7dffce');
        burst(e.x, e.y, e.type === KIND_CHASER ? '#ff5a3c' : e.type === KIND_SPLITTER ? '#b46bff' : '#ff4dd2', 14, 260);
        // A splitter bursts into two fast minis that keep flying.
        if (e.type === KIND_SPLITTER) {
          for (let i = 0; i < 2; i += 1) {
            const a = random.next() * Math.PI * 2;
            survivors.push({
              type: KIND_MINI, x: e.x, y: e.y,
              vx: Math.cos(a) * ENEMY.mini.speed, vy: Math.sin(a) * ENEMY.mini.speed,
              radius: ENEMY.mini.radius, speed: ENEMY.mini.speed,
              wobble: 0, wobbleSpeed: 0,
            });
          }
        }
      } else {
        survivors.push(e);
      }
    }
    state.enemies = survivors;
    if (kills > 0) state.shake = Math.max(state.shake, 4);
    return events;
  }

  /**
   * Advance the world one fixed step.
   * `move` is {x, y} in -1..1 (keyboard); `pulse` fires the blast on this step.
   * `demo` runs the title-screen attract mode: enemies drift, nothing can hurt the player.
   */
  function step(dt, move, pulse, demo) {
    let events = 0;
    state.time += dt;
    const p = state.player;
    if (p.invuln > 0) p.invuln -= dt;
    if (state.pulseCooldown > 0) state.pulseCooldown -= dt;
    if (state.waveBanner > 0) state.waveBanner -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 22);

    // --- player ---
    if (demo) {
      // Attract mode: the ship cruises a slow loop while motes drift past.
      const t = state.time * 0.45;
      p.x = FIELD.width / 2 + Math.cos(t) * 220;
      p.y = FIELD.height / 2 + Math.sin(t * 1.3) * 130;
      p.angle = Math.atan2(Math.cos(t * 1.3) * 1.3, -Math.sin(t));
      p.vx = 0;
      p.vy = 0;
    } else {
      const len = Math.hypot(move.x, move.y);
      if (len > 0.01) {
        p.vx += (move.x / Math.max(1, len)) * PLAYER.accel * dt;
        p.vy += (move.y / Math.max(1, len)) * PLAYER.accel * dt;
        p.angle = Math.atan2(move.y, move.x);
      }
      const drag = Math.max(0, 1 - PLAYER.drag * dt);
      p.vx *= drag;
      p.vy *= drag;
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > PLAYER.maxSpeed) {
        p.vx = (p.vx / speed) * PLAYER.maxSpeed;
        p.vy = (p.vy / speed) * PLAYER.maxSpeed;
      }
      p.x = Math.min(FIELD.width - p.radius, Math.max(p.radius, p.x + p.vx * dt));
      p.y = Math.min(FIELD.height - p.radius, Math.max(p.radius, p.y + p.vy * dt));
      if (pulse) events |= firePulse();
    }

    // --- spawning ---
    if (state.spawnQueue > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnEnemy();
        state.spawnQueue -= 1;
        state.spawnTimer = spawnInterval(state.wave);
      }
    } else if (state.enemies.length === 0 && !demo) {
      // Wave cleared: bonus, then the next wave starts.
      const bonus = 100 * state.wave;
      state.score += bonus;
      popup(p.x, p.y - 40, `WAVE ${state.wave} CLEAR +${bonus}`, '#ffd94d');
      state.wave += 1;
      events |= EVENT_WAVE;
      startWave();
    }
    state.shardTimer -= dt;
    if (state.shardTimer <= 0) {
      spawnShard();
      state.shardTimer = Math.max(1.4, SHARD.spawnEvery - state.wave * 0.12);
    }

    // --- enemies ---
    for (const e of state.enemies) {
      if (e.type === KIND_CHASER && !demo) {
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const len = Math.hypot(dx, dy) || 1;
        const steer = 2.4 * dt;
        e.vx += (dx / len) * e.speed * steer;
        e.vy += (dy / len) * e.speed * steer;
        const sp = Math.hypot(e.vx, e.vy) || 1;
        const cap = e.speed * 1.15;
        if (sp > cap) { e.vx = (e.vx / sp) * cap; e.vy = (e.vy / sp) * cap; }
      } else if (e.type === KIND_DRIFTER || e.type === KIND_SPLITTER) {
        e.wobble += e.wobbleSpeed * dt;
        e.x += Math.cos(e.wobble) * 14 * dt;
        e.y += Math.sin(e.wobble) * 14 * dt;
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
    }
    // Drifters and splitters that sail off the far side are gone for good.
    state.enemies = state.enemies.filter((e) => e.x > -80 && e.x < FIELD.width + 80 && e.y > -80 && e.y < FIELD.height + 80);

    // --- shards ---
    for (const s of state.shards) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.ttl -= dt;
      if (s.x < 20 || s.x > FIELD.width - 20) s.vx *= -1;
      if (s.y < 20 || s.y > FIELD.height - 20) s.vy *= -1;
    }
    state.shards = state.shards.filter((s) => s.ttl > 0);

    // --- collisions ---
    if (!demo) {
      for (let i = state.shards.length - 1; i >= 0; i -= 1) {
        const s = state.shards[i];
        if (Math.hypot(s.x - p.x, s.y - p.y) < s.radius + p.radius + 4) {
          state.shards.splice(i, 1);
          state.combo += 1;
          state.mult = multOf(state.combo);
          const gain = SHARD.score * state.mult;
          state.score += gain;
          popup(s.x, s.y - 14, `+${gain}`, '#ffd94d');
          burst(s.x, s.y, '#ffd94d', 10, 180);
          events |= EVENT_SHARD;
        }
      }
      if (p.invuln <= 0) {
        for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
          const e = state.enemies[i];
          if (Math.hypot(e.x - p.x, e.y - p.y) < e.radius + p.radius - 2) {
            state.enemies.splice(i, 1);
            state.lives -= 1;
            state.combo = 0;
            state.mult = 1;
            p.invuln = 2;
            state.shake = 10;
            burst(p.x, p.y, '#ff5a5a', 22, 320);
            events |= EVENT_HIT;
            if (state.lives <= 0) events |= EVENT_OVER;
            break;
          }
        }
      }
    }

    // --- effects ---
    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.98;
      pt.vy *= 0.98;
      pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const pp of state.popups) {
      pp.y -= 34 * dt;
      pp.life -= dt;
    }
    state.popups = state.popups.filter((pp) => pp.life > 0);
    for (const ring of state.pulses) {
      ring.r += 520 * dt;
      ring.life -= dt;
    }
    state.pulses = state.pulses.filter((ring) => ring.life > 0);

    return events;
  }

  reset();
  return { state, reset, step };
}
