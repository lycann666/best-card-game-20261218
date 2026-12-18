// Fully synthesized WebAudio: card snaps, clash thuds, heal chimes and a
// victory fanfare. No audio files, nothing loaded, starts on first gesture.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.16, when = 0, slideTo = null) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.2, when = 0, freq = 900) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t);
}

export const sound = {
  unlock() { ensure(); },
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  draw() { noise(0.09, 0.1, 0, 2400); },
  select() { tone(660, 0.07, 'triangle', 0.1); },
  play() { noise(0.12, 0.22, 0, 1400); tone(196, 0.16, 'triangle', 0.18, 0.02); },
  spell() { tone(880, 0.28, 'sine', 0.14, 0, 1760); noise(0.2, 0.08, 0, 3200); },
  clash() { noise(0.22, 0.32, 0, 500); tone(82, 0.3, 'sine', 0.3, 0, 48); },
  hurt() { tone(220, 0.18, 'sawtooth', 0.1, 0, 130); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.12, i * 0.09)); },
  death() { tone(392, 0.4, 'triangle', 0.16, 0, 98); noise(0.3, 0.14, 0, 700); },
  banner() { tone(392, 0.18, 'triangle', 0.14); tone(587, 0.24, 'triangle', 0.14, 0.1); },
  victory() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.18, i * 0.14)); },
  defeat() { [392, 370, 349, 262].forEach((f, i) => tone(f, 0.42, 'triangle', 0.16, i * 0.2)); },
};
