// Sprout Hollow — synthesized sounds: every effect is a small WebAudio patch,
// no audio files and no network. Audio starts on the first user gesture.

let context = null;
let muted = false;

function audioContext() {
  if (context) return context;
  try {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  } catch {
    return null;
  }
  return context;
}

/** Call from the first click/keypress so the browser lets sound play. */
export function unlockAudio() {
  const ctx = audioContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function setMuted(value) {
  muted = value;
}

function tone(freq, duration, type, volume, when = 0, slideTo = null) {
  if (muted) return;
  const ctx = audioContext();
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  } catch {
    // Sound is garnish: a failed note never breaks the game.
  }
}

function noiseBurst(duration, volume, filterFreq) {
  if (muted) return;
  const ctx = audioContext();
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(t0);
  } catch {
    // Sound is garnish.
  }
}

/** A soft thump when a seed goes into the soil. */
export function playPlant() {
  tone(320, 0.12, 'sine', 0.22, 0, 180);
  noiseBurst(0.08, 0.08, 900);
}

/** Splashy water: filtered noise plus a falling droplet. */
export function playWater() {
  noiseBurst(0.35, 0.16, 1600);
  tone(720, 0.18, 'sine', 0.1, 0.05, 420);
}

/** A happy pop when a crop comes out of the ground. */
export function playHarvest() {
  tone(520, 0.1, 'triangle', 0.22, 0, 780);
  tone(780, 0.14, 'triangle', 0.2, 0.07, 1040);
}

/** Two-note coin chime when the basket sells. */
export function playCoin() {
  tone(988, 0.12, 'sine', 0.2);
  tone(1319, 0.2, 'sine', 0.2, 0.09);
}

/** A low buzz for a move the game refuses. */
export function playError() {
  tone(160, 0.16, 'square', 0.08, 0, 110);
}

/** A short rising jingle when the season changes. */
export function playSeason() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => tone(freq, 0.18, 'triangle', 0.16, i * 0.11));
}

/** A soft chime when a new day begins. */
export function playDay() {
  tone(440, 0.15, 'sine', 0.12, 0, 660);
}
