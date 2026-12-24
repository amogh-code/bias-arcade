// Small running pictures shared by the pages around the arcade.
import { drawBob } from './bob.js';
import { makeCard } from './card.js';
import { calm, each, surface } from './kit.js';

export const whileSeen = (node, on, off) => new IntersectionObserver(list => { if (list.at(-1).isIntersecting) on(); else off(); }, { threshold: 0.15 }).observe(node);

// Swaps a plain canvas for one that keeps the size of its box.
export function paint(id, cls) { const old = document.getElementById(id), s = surface(old.parentNode, cls ?? id); old.replaceWith(s.c); for (const a of old.attributes) if (a.name !== 'class') s.c.setAttribute(a.name, a.value); return s; }

// The bob swings wider with every lean until it hits the ring. `tell` hears each hit begin and end.
export function swing(s, { tell, size = 0.36, tall = 0.24, at = 0.55 } = {}) {
  let stop = null, t = 0;
  const draw = dt => {
    t += dt; const turn = calm.matches ? 4 : t % 5.2, a = turn < 3.6 ? Math.sin(turn * 5.2) * (0.12 + 0.2 * turn) * (turn > 3 ? 1.2 : 1) : 0, hit = turn >= 3.45 && turn < 4.7;
    const ax = hit ? 1.05 : turn >= 4.7 ? 1.05 * (5.2 - turn) * 2 * Math.cos((turn - 4.7) * 9) : a; tell?.(hit);
    s.g.clearRect(0, 0, s.w, s.h); drawBob(s.g, { x: s.w / 2, y: s.h * at, size: Math.min(s.w * size, s.h * tall), ax, ay: 0, high: 12, hot: hit && turn < 3.9 ? 1 : 0 });
  };
  s.onfit = () => draw(0); draw(0); whileSeen(s.c, () => { stop ??= each(draw); }, () => { stop?.(); stop = null; });
}

// An example card, made by the same code that makes yours.
export function exampleCard(box) {
  document.fonts.load('60px Shrikhand').then(() => document.fonts.load('700 40px "Barlow Condensed"')).finally(() => {
    const lean = (side, tripped = true, l = 1) => ({ blind: { side, tripped, lean: l } });
    box.append(makeCard({ due: lean(-1), dust: lean(1), ping: lean(1, false, 0.3), mimic: lean(1), home: lean(1, false, 0.1) }));
  });
}
