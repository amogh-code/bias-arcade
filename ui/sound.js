// Every sound is made here, from oscillators and noise. No recordings.
let ctx = null, out = null, noise = null;
let on = false; // quiet until someone asks for sound
try { on = localStorage.getItem('bias-arcade:sound') === 'on'; } catch { /* private mode */ }

function ready() {
  if (!on) return false;
  if (!ctx) {
    const A = window.AudioContext ?? window.webkitAudioContext;
    if (!A || !navigator.userActivation?.hasBeenActive) return false;
    ctx = new A(); out = ctx.createGain(); out.gain.value = 0.5;
    const squash = ctx.createDynamicsCompressor(); out.connect(squash); squash.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return true;
}
function tone(f, { to = f, t = 0.12, v = 0.3, type = 'sine', at = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + t);
  g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + 0.004); g.gain.exponentialRampToValueAtTime(0.0006, s + t);
  o.connect(g); g.connect(out); o.start(s); o.stop(s + t + 0.02);
}
function hiss(f, { t = 0.05, v = 0.4, q = 1.5, at = 0, type = 'bandpass', to = f } = {}) {
  const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), s = ctx.currentTime + at;
  n.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, s); b.frequency.exponentialRampToValueAtTime(Math.max(30, to), s + t);
  g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(0.0006, s + t);
  n.connect(b); b.connect(g); g.connect(out); n.start(s, Math.random() * 0.8); n.stop(s + t + 0.02);
}

const kit = {
  clack: () => { hiss(1500 + Math.random() * 900, { t: 0.035, v: 0.35, q: 3 }); tone(210, { to: 120, t: 0.03, v: 0.12, type: 'square' }); },
  press: () => { hiss(500, { t: 0.05, v: 0.4, q: 1 }); tone(130, { to: 70, t: 0.08, v: 0.35 }); },
  win: () => { [784, 1047, 1319].forEach((f, i) => tone(f, { t: 0.35, v: 0.16, type: 'triangle', at: i * 0.055 })); },
  lose: () => { tone(180, { to: 70, t: 0.28, v: 0.3, type: 'triangle' }); hiss(300, { t: 0.2, v: 0.2, q: 0.7, to: 90 }); },
  spin: () => { for (let i = 0; i < 7; i++) tone(2300 + i * 60, { t: 0.06, v: 0.06, type: 'triangle', at: i * 0.07 }); },
  dust: () => hiss(3000, { t: 0.55, v: 0.3, q: 0.6, to: 200 }),
  ping: () => { tone(1240, { to: 1180, t: 1.1, v: 0.16 }); tone(1236, { to: 1176, t: 0.8, v: 0.07, at: 0.24 }); },
  drum: () => { for (let i = 0; i < 8; i++) hiss(900, { t: 0.02, v: 0.22, q: 4, at: i * 0.06 }); },
  beep: () => { tone(988, { t: 0.09, v: 0.12, type: 'square' }); tone(988, { t: 0.09, v: 0.12, type: 'square', at: 0.13 }); },
  clear: () => tone(523, { to: 659, t: 0.12, v: 0.08, type: 'square' }),
  drop: () => tone(700, { to: 60, t: 0.4, v: 0.16, type: 'square' }),
  stamp: () => { hiss(180, { t: 0.14, v: 0.9, q: 0.7, type: 'lowpass' }); tone(95, { to: 45, t: 0.16, v: 0.5 }); },
  fly: () => hiss(220, { t: 0.9, v: 0.25, q: 0.9, to: 700 }),
  tilt: () => { tone(320, { to: 34, t: 1.3, v: 0.34, type: 'sawtooth' }); hiss(140, { t: 0.3, v: 1, q: 0.6, type: 'lowpass' }); [660, 622].forEach((f, i) => tone(f, { t: 0.5, v: 0.12, type: 'square', at: i * 0.12 })); },
  ring: () => { [1760, 2637, 3951].forEach((f, i) => tone(f, { t: 0.9 - i * 0.2, v: 0.09 })); },
};
export const sound = {
  play(name) { if (ready()) kit[name](); },
  get on() { return on; },
  set on(v) { on = v; try { localStorage.setItem('bias-arcade:sound', v ? 'on' : 'off'); } catch { /* private mode */ } },
};
// Views in the hall play silently.
export const hush = { play() {} };
