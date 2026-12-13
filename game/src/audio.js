// Ashen Banner — sound: tiny synthesised effects, no audio files.
// One job: short WebAudio blips for moves, hits, misses, heals and victories.

let audioCtx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

function ctx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') void audioCtx.resume();
  return audioCtx;
}

/** A short tone: frequency slide from `from` to `to` over `dur` seconds. */
function tone(from, to, dur, type = 'sine', gain = 0.12, delay = 0) {
  if (muted) return;
  const ac = ctx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  select() {
    tone(520, 640, 0.07, 'sine', 0.06);
  },
  move() {
    tone(300, 420, 0.09, 'triangle', 0.08);
  },
  hit() {
    tone(180, 60, 0.16, 'square', 0.12);
    tone(90, 50, 0.2, 'sawtooth', 0.08, 0.02);
  },
  miss() {
    tone(600, 240, 0.14, 'sine', 0.07);
  },
  heal() {
    tone(440, 660, 0.12, 'sine', 0.08);
    tone(660, 880, 0.14, 'sine', 0.08, 0.1);
  },
  ability() {
    tone(220, 880, 0.25, 'sawtooth', 0.07);
  },
  turn() {
    tone(392, 392, 0.08, 'triangle', 0.07);
    tone(523, 523, 0.1, 'triangle', 0.07, 0.09);
  },
  victory() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.1, i * 0.13));
  },
  defeat() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.94, 0.26, 'sawtooth', 0.07, i * 0.16));
  },
};
