// Tiny WebAudio synth: no audio files, everything is oscillators.
// The context is created lazily on the first user gesture.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type, gainPeak, slideTo) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function soundFind(streak) {
  const base = 620 + Math.min(streak, 8) * 55;
  tone(base, 0, 0.16, 'sine', 0.22);
  tone(base * 1.5, 0.07, 0.22, 'sine', 0.2);
  tone(base * 2, 0.14, 0.3, 'triangle', 0.14);
}

export function soundWrong() {
  tone(190, 0, 0.22, 'sawtooth', 0.1, 130);
  tone(140, 0.05, 0.24, 'square', 0.05, 95);
}

export function soundHint() {
  tone(880, 0, 0.14, 'sine', 0.14);
  tone(1174, 0.1, 0.2, 'sine', 0.12);
}

export function soundTick() {
  tone(1050, 0, 0.06, 'square', 0.05);
}

export function soundWin() {
  [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.34, 'triangle', 0.2));
  tone(1318, 0.82, 0.55, 'sine', 0.18);
}

export function soundLose() {
  [392, 349, 311, 261].forEach((f, i) => tone(f, i * 0.17, 0.3, 'triangle', 0.16));
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
