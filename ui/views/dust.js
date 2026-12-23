// DOUBLE OR DUST is a wall of light bulbs, 76 across and 34 down.
import { Asker, Weight, button, calm, each, el, surface, tag, wait } from '../kit.js';

const W = 76, H = 34;
const FONT = { 0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e', 4: '02060a121f0202', 5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c', '+': '0004041f040400', '-': '0000001f000000', ' ': '00000000000000' };
const rows = ch => FONT[ch].match(/../g).map(h => parseInt(h, 16));

export function mount(root, { sound }) {
  const m = el('div', 'machine dust'), frame = el('div', 'marquee'), keys = el('div', 'keys'), ask = new Asker();
  m.append(frame, keys); root.append(m);
  const s = surface(frame, 'bulbs'), small = document.createElement('canvas'); small.width = W; small.height = H;
  const p = small.getContext('2d', { willReadFrequently: true });
  const flip = button('Flip', 'flip'), keep = button('Keep', 'keep'), sure = el('span', 'sure', '0'); keep.firstChild.append(sure); keys.append(flip, keep);
  flip.addEventListener('click', () => ask.give(1)); keep.addEventListener('click', () => ask.give(0));
  const lock = on => { flip.disabled = keep.disabled = on; }; lock(true);

  const heat = new Float32Array(W * H), goal = new Float32Array(W * H), turn = new Weight(0, { pull: 30, drag: 5 });
  let shown = null, trial = null, mode = 'idle', since = 0, grains = [], face = 1, dull = null;
  const write = (text, x, y, size, v = 1) => { for (const ch of text) { rows(ch).forEach((bits, r) => { for (let c = 0; c < 5; c++) if (bits >> (4 - c) & 1) { p.fillStyle = `rgba(255,255,255,${v})`; p.fillRect(x + c * size, y + r * size, size, size); } }); x += 6 * size; } };
  const wide = (text, size) => text.length * 6 * size - size;
  function coin(cx, cy, r, spin, v = 1) {
    const k = Math.abs(Math.cos(spin)), front = Math.cos(spin) > 0;
    p.fillStyle = `rgba(255,255,255,${v})`; p.beginPath(); p.ellipse(cx, cy, Math.max(1, r * k), r, 0, 0, 7); p.fill();
    p.globalCompositeOperation = 'destination-out';
    if (k > 0.3) { p.fillStyle = '#000'; if (front) star(cx, cy, r * 0.62, k); else { p.beginPath(); p.ellipse(cx, cy, r * 0.62 * k, r * 0.62, 0, 0, 7); p.fill(); } }
    p.globalCompositeOperation = 'source-over';
  }
  function star(cx, cy, r, k) { p.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.42 : r; p.lineTo(cx + Math.cos(a) * q * k, cy + Math.sin(a) * q); } p.fill(); }

  function compose(t) {
    p.clearRect(0, 0, W, H);
    if (!trial) { coin(W / 2, H / 2, 13, t * 2); return; }
    const big = trial.hi > 99, cx = big ? 13 : 17, r = big ? 11 : 13, x = big ? 29 : 38;
    const hi = `+${trial.hi}`, lo = trial.lossy ? String(trial.lo) : '0';
    if (mode === 'ask') {
      write(hi, x, 2, 2); write(lo, x, 18, 2, 0.95); coin(cx, 17, r, Math.sin(t * 1.4) * 0.5);
    } else if (mode === 'spin') {
      coin(cx, 17, r, turn.x); write(hi, x, 2, 2, 0.25); write(lo, x, 18, 2, 0.25);
    } else if (mode === 'win') {
      const on = Math.floor((t - since) * 9) % 2 === 0, size = trial.hi > 99 ? 3 : 4; if (on || t - since > 0.6) write(hi, Math.round((W - wide(hi, size)) / 2), size === 4 ? 3 : 6, size);
      p.globalAlpha = 0.5; for (let i = 0; i < W; i += 3) { const y = (i * 7 + Math.floor(t * 30)) % (H * 2); if (y < H) p.fillRect(i, y, 1, 1); } p.globalAlpha = 1;
    } else if (mode === 'dust') {
      for (const q of grains) { p.fillStyle = `rgba(255,255,255,${q.a})`; p.fillRect(q.x, q.y, 1, 1); }
    } else if (mode === 'keep') { const k = `+${trial.sure}`; write(trial.sure ? k : '0', Math.round((W - wide(trial.sure ? k : '0', 3)) / 2), 7, 3, 0.8); }
  }
  // Knocks the losing number off the wall, bulb by bulb.
  function crumble() {
    const text = trial.lossy ? String(trial.lo) : '0', size = text.length > 3 ? 3 : 4;
    p.clearRect(0, 0, W, H); write(text, Math.round((W - wide(text, size)) / 2), size === 4 ? 3 : 6, size);
    const d = p.getImageData(0, 0, W, H).data; grains = [];
    for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] > 100) grains.push({ x: i % W, y: Math.floor(i / W), vx: (Math.random() - 0.5) * 9, vy: 0, wait: 0.28 + Math.random() * 0.25, a: 1 });
  }
  const spread = () => { // unlit bulbs, drawn once
    dull = document.createElement('canvas'); dull.width = s.c.width; dull.height = s.c.height; const g = dull.getContext('2d'), k = s.c.width / s.w; g.scale(k, k);
    const q = Math.min(s.w / W, s.h / H), ox = (s.w - q * W) / 2, oy = (s.h - q * H) / 2; g.fillStyle = '#4d0a24';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { g.beginPath(); g.arc(ox + (x + 0.5) * q, oy + (y + 0.5) * q, q * 0.34, 0, 7); g.fill(); }
    Object.assign(s, { q, ox, oy });
  };
  s.onfit = spread; spread();
  // On show in the hall, next to four other machines, the wall refreshes every second frame.
  const calmly = !!root.closest('.tile'); let skip = false, owed = 0;
  const stop = each((dt, t) => {
    if (calmly) { skip = !skip; owed += dt; if (skip) return; dt = Math.min(0.04, owed); owed = 0; }
    turn.step(dt);
    if (mode === 'dust') for (const q of grains) { if ((q.wait -= dt) > 0) continue; q.vy += 60 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > H - 1) { q.y = H - 1; q.vy *= -0.3; q.vx *= 0.8; q.a = Math.max(0, q.a - dt * 1.3); } }
    compose(t);
    const d = p.getImageData(0, 0, W, H).data, g = s.g, { q, ox, oy } = s;
    // Bulbs warm quickly and cool slowly.
    const levels = [[], [], [], []]; let mark = 0;
    for (let i = 0; i < W * H; i++) { goal[i] = d[i * 4 + 3] / 255; heat[i] += (goal[i] - heat[i]) * Math.min(1, dt * (goal[i] > heat[i] ? 30 : 11)); if (heat[i] > 0.06) { const l = Math.min(3, Math.floor(heat[i] * 4)); levels[l].push(i); mark = (Math.imul(mark, 31) + i * 4 + l) | 0; } }
    if (mark === shown && !s.fresh) return; // nothing changed on the wall
    shown = mark; s.fresh = false; g.clearRect(0, 0, s.w, s.h); g.drawImage(dull, 0, 0, s.w, s.h);
    const paint = (list, r, color) => { g.fillStyle = color; g.beginPath(); for (const i of list) { const x = ox + (i % W + 0.5) * q, y = oy + (Math.floor(i / W) + 0.5) * q; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fill(); };
    paint(levels[3], q * 0.78, 'rgba(255,214,60,.2)');
    paint(levels[0], q * 0.36, '#8f3a22'); paint(levels[1], q * 0.38, '#d98a2b'); paint(levels[2], q * 0.41, '#ffd040'); paint(levels[3], q * 0.44, '#fff4b8');
  });
  const go = (t, n) => { mode = n; since = performance.now() / 1000; };
  return {
    el: m,
    async deal(t) { trial = t; sure.textContent = t.sure; keep.setAttribute('aria-label', `Keep ${t.sure}`); flip.setAttribute('aria-label', `Flip for ${t.hi} or ${t.lo}`); go(t, 'ask'); sound.play('clack'); lock(false); },
    ask: signal => ask.wait(signal),
    press(choice) { (choice ? flip : keep).sink(); ask.give(choice); },
    async settle(t, choice, o, signal) {
      lock(true); sound.play('press');
      if (!choice) { go(t, 'keep'); await wait(520, signal); return; }
      turn.x = 0; turn.v = 0; face = o.heads ? 0 : Math.PI; turn.to = Math.PI * 8 + face; go(t, 'spin'); sound.play('spin');
      await wait(calm.matches ? 200 : 780, signal);
      if (o.heads) { go(t, 'win'); sound.play('win'); await wait(620, signal); } else { crumble(); go(t, 'dust'); sound.play('dust'); await wait(900, signal); }
    },
    recall(t, choice, best) {
      trial = t; sure.textContent = t.sure; go(t, 'ask'); lock(true); const k = [keep, flip];
      const off = [tag(k[choice], 'you', 'you')]; if (best !== null && best !== choice) off.push(tag(k[best], 'better', 'better')); return () => off.forEach(f => f());
    },
    twin(choice) { return tag([keep, flip][choice], 'twin', 'twin'); },
    destroy() { stop(); s.watch.disconnect(); m.remove(); },
  };
}
