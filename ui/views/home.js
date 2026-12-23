// HOMECOMING is drawn by a pen plotter: one plane from above, with every hole that came home.
import { Asker, Weight, each, el, surface, tag, wait, clamp } from '../kit.js';
import { ZONES } from '../../games/home.js';

// Each zone is a shape in a 200 by 180 drawing, sized to match its share of the hits.
const R = (x, y, w, h, r = 4) => ({ x, y, w, h, r });
const SHAPE = {
  nose: R(87, 4, 26, 38, 13), body: R(87, 44, 26, 69, 4), tail: R(62, 134, 76, 18, 7),
  left: R(4, 62, 81, 23, 8), right: R(115, 62, 81, 23, 8), engineL: R(44, 34, 19, 52, 9), engineR: R(137, 34, 19, 52, 9),
};
const LIST = ZONES.map(z => ({ ...SHAPE[z.id], id: z.id }));
// Hits on a wing never land where an engine covers it.
const spot = (zone, u, v) => {
  const z = LIST[zone]; let x = z.x + 3 + u * (z.w - 6);
  if (z.id === 'left') { x = 7 + u * 54; if (x > 41) x += 24; } else if (z.id === 'right') { x = 193 - u * 54; if (x < 159) x -= 24; }
  return [x, z.y + 3 + v * (z.h - 6)];
};
const NAMES = { nose: 'Nose', left: 'Left wing', right: 'Right wing', engineL: 'Left engine', engineR: 'Right engine', body: 'Body', tail: 'Tail' };
const ORDER = [1, 2, 5, 0, 6, 3, 4]; // engines sit on top of the wings

export function mount(root, { sound }) {
  const m = el('div', 'machine home'), sky = el('div', 'squad'), paper = el('div', 'paper'), ask = new Asker(); m.append(sky, paper); root.append(m);
  const planes = Array.from({ length: 40 }, () => { const i = el('i'); sky.append(i); return i; }), s = surface(paper, 'plot');
  const pads = ZONES.map((z, i) => { const b = el('button', 'pad'); b.type = 'button'; b.setAttribute('aria-label', NAMES[z.id]); b.addEventListener('click', () => ask.give(i)); b.addEventListener('pointerenter', () => { over = i; }); b.addEventListener('pointerleave', () => { over = -1; }); paper.append(b); return b; });
  let over = -1, trial = null, drawn = 1, holes = 1, plates = new Map(), flash = null, marks = [], key = '', shake = new Weight(0, { pull: 400, drag: 14 });
  const place = () => { const k = Math.min(s.w / 204, s.h / 160), ox = (s.w - 200 * k) / 2, oy = (s.h - 156 * k) / 2; Object.assign(s, { k, ox, oy }); LIST.forEach((z, i) => Object.assign(pads[i].style, { left: `${ox + z.x * k}px`, top: `${oy + z.y * k}px`, width: `${z.w * k}px`, height: `${z.h * k}px`, zIndex: z.id.startsWith('engine') ? 2 : 1 })); };
  s.onfit = place; place();
  const lock = on => pads.forEach((b, i) => { b.disabled = on || plates.has(i); }); lock(true);
  const count = (n, cls) => planes.forEach((b, i) => { b.className = i < n ? cls : 'gone'; b.style.transitionDelay = `${i * 12}ms`; });
  const outline = (g, z) => { g.beginPath(); g.roundRect(z.x, z.y, z.w, z.h, z.r); };
  function pen(g, part) { // draws the outline up to `part` of its length, like a pen on paper
    g.strokeStyle = '#1b2fd0'; g.lineWidth = 1.5; g.lineJoin = 'round'; const each = 1 / ORDER.length;
    ORDER.forEach((zi, n) => { const z = LIST[zi], f = clamp((part - n * each) / each, 0, 1); if (!f) return; const len = 2 * (z.w + z.h); g.setLineDash(f < 1 ? [len * f, len] : []); g.fillStyle = '#fff'; outline(g, z); if (f === 1) g.fill(); g.stroke(); g.setLineDash([]); });
    if (part >= 1) { g.lineWidth = 1; g.strokeStyle = '#1b2fd0'; for (const cx of [53.5, 146.5]) { g.beginPath(); g.ellipse(cx, 33, 15, 2.2, 0, 0, 7); g.stroke(); } g.beginPath(); g.ellipse(100, 30, 6, 9, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(93, 113); g.lineTo(97, 134); g.moveTo(107, 113); g.lineTo(103, 134); g.stroke(); for (const x of [18, 32, 168, 182]) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x, 83); g.stroke(); } }
  }
  const stop = each((dt, t) => {
    const g = s.g; shake.step(dt); drawn = Math.min(1, drawn + dt * 1.9); if (drawn >= 1) holes = Math.min(1, holes + dt * 1.7); for (const q of plates.values()) q.w.step(dt);
    g.clearRect(0, 0, s.w, s.h); g.save(); g.translate(s.ox, s.oy + shake.x); g.scale(s.k, s.k); pen(g, drawn);
    if (!trial) { g.restore(); return; }
    if (over >= 0 && !pads[over].disabled) { g.fillStyle = 'rgba(255,213,0,.75)'; outline(g, LIST[over]); g.fill(); g.strokeStyle = '#1b2fd0'; g.lineWidth = 1.5; g.stroke(); }
    if (flash) for (const [i, d] of flash.entries()) if (d > 0.5) { g.fillStyle = `rgba(228,0,63,${0.5 + 0.3 * Math.sin(t * 9)})`; outline(g, LIST[i]); g.fill(); }
    const n = Math.floor(trial.spots.length * holes);
    for (let i = 0; i < n; i++) { const q = trial.spots[i], [x, y] = spot(q.zone, q.u, q.v); g.fillStyle = '#e4003f'; g.beginPath(); g.arc(x, y, 1.9, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 0.4, y - 0.4, 0.7, 0, 7); g.fill(); }
    for (const [i, q] of plates) { const z = LIST[i], k = q.w.x, a = 1 + (k - 1) * 1; g.save(); g.translate(z.x + z.w / 2, z.y + z.h / 2); g.scale(a, a); g.globalAlpha = q.ghost ? 0.5 : 1; g.fillStyle = q.color ?? '#10204f'; g.beginPath(); g.roundRect(-z.w / 2 - 1.5, -z.h / 2 - 1.5, z.w + 3, z.h + 3, z.r); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.roundRect(-z.w / 2 + 1, -z.h / 2 + 1, z.w - 2, Math.min(5, z.h / 3), 2); g.fill(); g.fillStyle = '#c4d0ee'; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.arc(sx * (z.w / 2 - 3.5), sy * (z.h / 2 - 3.5), 1.1, 0, 7); g.fill(); } g.restore(); }
    g.restore();
  });
  const load = t => { trial = t; flash = null; };
  return {
    el: m,
    async deal(t, signal) {
      load(t); const k = `${t.squad}:${t.spots.length}`;
      if (k !== key) {
        key = k; plates.clear(); drawn = 0; holes = 0; planes.forEach(b => { b.className = 'away'; }); sound.play('fly'); await wait(650, signal);
        for (let i = 0; i < 5; i++) { sound.play('clack'); await wait(90, signal); } count(t.back, 'back'); await wait(420, signal);
      }
      for (const i of [...plates.keys()]) if (!t.plates.includes(i)) plates.delete(i);
      for (const i of t.plates) if (!plates.has(i)) plates.set(i, { w: new Weight(1) });
      lock(false);
    },
    ask: signal => ask.wait(signal),
    press(choice) { over = choice; setTimeout(() => { over = -1; ask.give(choice); }, 260); },
    async settle(t, choice, o, signal) {
      lock(true); over = -1; const w = new Weight(2.1, { pull: 420, drag: 17 }); w.to = 1; plates.set(choice, { w }); await wait(110, signal); shake.v = 160; sound.play('stamp');
      await wait(170, signal);
      if (o.again !== undefined) { planes.forEach(b => { b.className = 'away'; }); sound.play('fly'); await wait(800, signal); count(o.again, 'back'); flash = o.deadly; sound.play(o.points > 20 ? 'win' : 'lose'); await wait(1150, signal); flash = null; }
    },
    recall(t, choice, best) {
      load(t); key = ''; drawn = holes = 1; plates.clear(); count(t.back, 'back'); lock(true);
      for (const i of t.plates) plates.set(i, { w: new Weight(1) });
      plates.set(choice, { w: new Weight(1), ghost: true }); const off = [tag(pads[choice], 'you', 'you')]; if (best !== choice) { plates.set(best, { w: new Weight(1), ghost: true, color: '#0a7a4a' }); off.push(tag(pads[best], 'better', 'better')); }
      return () => { off.forEach(f => f()); plates.clear(); };
    },
    twin(choice) { return tag(pads[choice], 'twin', 'twin'); },
    destroy() { stop(); s.watch.disconnect(); m.remove(); },
  };
}
