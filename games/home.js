// HOMECOMING: planes come back full of holes. Put armour where it saves the most.
// Best play: armour the clean spots, since planes hit there never came back. The trap: armouring the holes.
import { softmax } from '../engine/tilt.js';

const SENT = 40, HITS = 3.2, PLATE = 0.12; // a plate lets through 12% of the damage
// Share of the plane's surface in each zone. Drawn to match in ui/views/home.js.
export const ZONES = [
  { id: 'nose', area: 0.11 }, { id: 'left', area: 0.16 }, { id: 'right', area: 0.16 },
  { id: 'engineL', area: 0.11 }, { id: 'engineR', area: 0.11 }, { id: 'body', area: 0.20 }, { id: 'tail', area: 0.15 },
];
const GRID = Array.from({ length: 20 }, (_, i) => (i + 0.5) / 20);
const PRIOR = GRID.map(l => (l < 0.15 ? 0.6 / 3 : l > 0.5 ? 0.4 / 10 : 0));

export default {
  id: 'home',
  rounds: 18,
  start: () => ({ n: 0 }),

  deal(table, rng) {
    const pick = table.n++ % 3;
    if (pick === 0) {
      const weak = rng.shuffle(ZONES.map((_, i) => i)).slice(0, rng.pick([2, 2, 3]));
      table.deadly = ZONES.map((_, i) => (weak.includes(i) ? rng.between(0.6, 0.92) : rng.between(0.01, 0.08)));
      Object.assign(table, fly(table.deadly, [], rng), { plates: [], squad: (table.squad ?? 0) + 1 });
    }
    return { pick, squad: table.squad, holes: table.holes, back: table.back, sent: SENT, spots: table.spots, plates: [...table.plates], saves: saves(table.holes, table.back) };
  },

  // choice is a zone number. Planes fly again once the third plate is on.
  settle(table, trial, choice, rng) {
    table.plates.push(choice);
    if (trial.pick < 2) return { points: 0 };
    const again = fly(table.deadly, table.plates, rng);
    return { again: again.back, deadly: table.deadly, points: Math.max(0, again.back - trial.back) * 3 };
  },

  worth: (t, choice) => t.saves[choice] * 3,
  best(t) { return this.model.options(t).reduce((a, b) => (t.saves[b] > t.saves[a] ? b : a)); },

  model: {
    // bias = pull of the visible holes, over and above what they really say.
    axes: [
      { values: [0, 0.8, 1.6, 2.6, 4, 6], weights: [0, 1, 2, 2, 2, 1] },
      { values: [0, 1, 2, 3.5, 6, 10] },
      { values: [0, 1.5, 3], weights: [3, 2, 1] }, // a liking for big zones
    ],
    options: t => ZONES.map((_, i) => i).filter(i => !t.plates.includes(i)),
    ll(t, choice, [bias, sense, big]) {
      const open = this.options(t), top = Math.max(...open.map(i => t.saves[i])), most = Math.max(1, ...open.map(i => t.holes[i]));
      const p = softmax(open.map(i => sense * t.saves[i] / top + bias * t.holes[i] / most + big * ZONES[i].area / 0.2));
      return Math.log(0.04 / open.length + 0.96 * p[open.indexOf(choice)]);
    },
  },
  act(t, at, rng) { const open = this.model.options(t); return open[rng.weighted(open.map(i => Math.exp(this.model.ll(t, i, at))))]; },
};

// Sends a squadron out. Flak lands evenly by area, and each hit can bring the plane down.
function fly(deadly, plates, rng) {
  const holes = ZONES.map(() => 0), spots = [];
  let back = 0;
  for (let p = 0; p < SENT; p++) {
    const hits = ZONES.map(z => rng.poisson(HITS * z.area));
    const lives = hits.every((h, i) => { for (let k = 0; k < h; k++) if (rng.chance(deadly[i] * (plates.includes(i) ? PLATE : 1))) return false; return true; });
    if (!lives) continue;
    back++;
    hits.forEach((h, i) => { holes[i] += h; for (let k = 0; k < h; k++) spots.push({ zone: i, u: rng.next(), v: rng.next() }); });
  }
  return { holes, spots, back };
}

// Planes a plate on each zone should save, judged only from what came home.
function saves(holes, back) {
  return ZONES.map((z, i) => {
    let sum = 0, mean = 0;
    GRID.forEach((l, k) => {
      const m = Math.max(0.5, back) * HITS * z.area * (1 - l), w = PRIOR[k] * Math.exp(holes[i] * Math.log(m) - m);
      sum += w; mean += w * l;
    });
    return back * (1 - Math.exp(-HITS * z.area * (mean / sum) * (1 - PLATE)));
  });
}
