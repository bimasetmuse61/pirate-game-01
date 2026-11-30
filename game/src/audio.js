// audio.js — every sound is synthesized with the Web Audio API: no audio
// files ship with the game, and nothing loads over the network. The context
// is created on the first player gesture, so browsers never complain.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlockAudio() {
  const c = ensureCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function noiseBuffer(c, seconds) {
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function playNoise(seconds, filterFreq, gainPeak, decay) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  try {
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, seconds);
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = c.createGain();
    const t = c.currentTime;
    gain.gain.setValueAtTime(gainPeak, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + decay);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t);
    src.stop(t + seconds);
  } catch { /* sound is decoration; never break the game */ }
}

function playTone(freq, seconds, type, gainPeak, slideTo) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  try {
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + seconds);
    const gain = c.createGain();
    const t = c.currentTime;
    gain.gain.setValueAtTime(gainPeak, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + seconds);
  } catch { /* sound is decoration; never break the game */ }
}

export const sfx = {
  cannon() { playNoise(0.5, 320, 0.9, 0.45); playTone(70, 0.4, 'sine', 0.7, 38); },
  enemyCannon() { playNoise(0.4, 260, 0.5, 0.35); playTone(60, 0.3, 'sine', 0.4, 34); },
  splash() { playNoise(0.35, 900, 0.35, 0.3); },
  coin() { playTone(880, 0.12, 'triangle', 0.25); setTimeout(() => playTone(1318, 0.18, 'triangle', 0.22), 70); },
  creak() { playTone(140, 0.5, 'sawtooth', 0.05, 90); },
  hit() { playNoise(0.25, 500, 0.6, 0.2); playTone(110, 0.2, 'square', 0.18, 70); },
  sink() { playNoise(0.9, 400, 0.5, 0.85); playTone(90, 0.8, 'sine', 0.4, 40); },
  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) =>
      setTimeout(() => playTone(f, 0.35, 'triangle', 0.25), i * 120));
  },
  defeat() {
    [392, 330, 262, 196].forEach((f, i) =>
      setTimeout(() => playTone(f, 0.4, 'triangle', 0.22), i * 150));
  },
};
