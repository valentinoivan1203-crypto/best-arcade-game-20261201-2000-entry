// NOVA DASH — sound: tiny WebAudio bleeps, generated, no audio files.
// Everything is guarded: no context exists until the first user gesture, and a
// missing AudioContext just means silence.
export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (ctx !== null) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = null) {
    if (!enabled) return;
    const ac = ensure();
    if (!ac) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  const sounds = {
    shard() { tone(880, 0.09, 'sine', 0.12); tone(1318, 0.12, 'sine', 0.1, 0.06); },
    pulse() { tone(220, 0.28, 'sawtooth', 0.14, 0, 60); },
    hit() { tone(160, 0.25, 'square', 0.18, 0, 50); },
    wave() { tone(523, 0.1, 'triangle', 0.12); tone(659, 0.1, 'triangle', 0.12, 0.09); tone(784, 0.16, 'triangle', 0.12, 0.18); },
    over() { tone(392, 0.2, 'triangle', 0.14); tone(311, 0.2, 'triangle', 0.14, 0.18); tone(233, 0.4, 'triangle', 0.14, 0.36); },
    start() { tone(440, 0.1, 'triangle', 0.12); tone(660, 0.14, 'triangle', 0.12, 0.08); },
  };

  return {
    resume() { ensure(); },
    play(name) { if (sounds[name]) sounds[name](); },
    setEnabled(value) { enabled = value; },
  };
}
