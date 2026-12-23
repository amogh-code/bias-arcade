// A small seeded random source, so every game can be replayed exactly.
export function makeRng(seed = 1) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rng = {
    next,
    chance: p => next() < p,
    between: (lo, hi) => lo + (hi - lo) * next(),
    whole: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: list => list[Math.floor(next() * list.length)],
    normal: () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()),
    poisson: mean => {
      const stop = Math.exp(-mean);
      let k = 0, p = next();
      while (p > stop) { k++; p *= next(); }
      return k;
    },
    shuffle: list => {
      const a = [...list];
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    },
    // Picks an index with the given weights.
    weighted: w => {
      let r = next() * w.reduce((s, x) => s + x, 0);
      for (let i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return i;
      return w.length - 1;
    },
  };
  return rng;
}
