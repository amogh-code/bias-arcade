// Shared bits: motion, canvases, sound switches and small helpers.
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const mix = (a, b, t) => a + (b - a) * t;

export function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

// One clock for everything that draws. Anything added is called every frame until removed.
const jobs = new Set();
let last = 0;
function tick(now) {
  const dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now;
  for (const j of [...jobs]) j(dt, now / 1000);
  if (jobs.size) requestAnimationFrame(tick);
}
export function each(job) {
  if (!jobs.size) { last = performance.now(); requestAnimationFrame(tick); }
  jobs.add(job);
  return () => jobs.delete(job);
}

// A weight on a spring. Heavier things answer more slowly and swing for longer.
export class Weight {
  constructor(x = 0, { pull = 170, drag = 12 } = {}) { this.x = x; this.v = 0; this.to = x; this.pull = pull; this.drag = drag; }
  step(dt) {
    if (calm.matches) { this.x = this.to; this.v = 0; return this.x; }
    for (let i = 0; i < 2; i++) { this.v += ((this.to - this.x) * this.pull - this.v * this.drag) * dt / 2; this.x += this.v * dt / 2; }
    return this.x;
  }
  jump(x) { this.x = this.to = x; this.v = 0; }
}

export class Stop extends Error {}
export function wait(ms, signal) {
  return new Promise((ok, no) => {
    if (signal?.aborted) return no(new Stop());
    const t = setTimeout(() => { signal?.removeEventListener('abort', quit); ok(); }, ms);
    const quit = () => { clearTimeout(t); no(new Stop()); };
    signal?.addEventListener('abort', quit, { once: true });
  });
}

// A canvas that always matches its box, drawn in CSS pixels.
export function surface(parent, cls) {
  const c = el('canvas', cls), g = c.getContext('2d');
  parent.append(c);
  const s = { c, g, w: 1, h: 1, fresh: true };
  const fit = () => {
    const w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio || 1);
    if (!w || !h) return;
    s.w = w; s.h = h; s.fresh = true;
    c.width = Math.round(w * d); c.height = Math.round(h * d); g.setTransform(d, 0, 0, d, 0, 0);
    s.onfit?.();
  };
  s.watch = new ResizeObserver(fit); s.watch.observe(c); fit();
  return s;
}

// Lets a view wait for a person or a bot to choose.
export class Asker {
  constructor() { this.done = null; }
  wait(signal) {
    return new Promise((ok, no) => {
      if (signal?.aborted) return no(new Stop());
      const quit = () => { this.done = null; no(new Stop()); };
      signal?.addEventListener('abort', quit, { once: true });
      this.done = v => { signal?.removeEventListener('abort', quit); this.done = null; ok(v); };
    });
  }
  give(v) { this.done?.(v); }
}

// A big physical button. It sinks, and springs back.
export function button(label, cls) {
  const b = el('button', `key ${cls ?? ''}`); b.type = 'button';
  b.append(el('span', 'cap', label));
  b.setAttribute('data-touch', '');
  b.sink = () => { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 160); };
  return b;
}

// Marks two controls when a round is shown again.
export function tag(target, text, cls) {
  const t = el('i', `tag ${cls}`, text); target.append(t);
  return () => t.remove();
}
