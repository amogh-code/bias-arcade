// MIMIC: some of the crew are monsters. A scanner that is usually right beeps, or does not.
// Best play: weigh the beep against how many monsters are aboard. The trap: trusting the beep alone.
import { logistic, logit } from '../engine/tilt.js';

const LAPSE = 0.03;

export default {
  id: 'mimic',
  rounds: 36,
  start: rng => ({ n: 0, ships: rng.shuffle([1, 1, 19, 1, 10, 19, 1, 19, 2, 18, 1, 19]) }),

  deal(table, rng) {
    const i = table.n++, ship = Math.floor(i / 3);
    if (i % 3 === 0) table.right = rng.pick([7, 8]);
    const crew = table.ships[ship % table.ships.length], right = table.right;
    const monster = rng.chance(crew / 20);
    return { ship, seat: i % 3, crew, right, monster, beep: rng.chance(right / 10) === monster, face: rng.whole(1, 1e9) };
  },

  // choice 1 throws the passenger out, 0 lets them in.
  settle: (table, trial, choice) => ({ monster: trial.monster, points: (choice === 1) === trial.monster ? 10 : -10 }),

  chance(t) { return logistic(logit(t.crew / 20) + (t.beep ? 1 : -1) * logit(t.right / 10)); },
  worth(t, choice) { const p = this.chance(t); return 10 * (choice ? 2 * p - 1 : 1 - 2 * p); },
  best(t) { const p = this.chance(t); return Math.abs(p - 0.5) < 0.02 ? null : p > 0.5 ? 1 : 0; },

  model: {
    // bias = how much of the crew count is ignored: 0 none, 1 all of it. Below 0, the scanner is what gets ignored.
    axes: [
      { values: [-2, -1.2, -0.6, 0, 0.3, 0.5, 0.7, 0.85, 1], weights: [0.6, 0.8, 0.6, 0, 1, 2, 2.5, 3, 3] },
      { values: [0.15, 0.35, 0.6, 1, 1.7, 3] },
      { values: [-1.2, -0.6, -0.2, 0.2, 0.6, 1.2], weights: [1, 2, 4, 4, 2, 1] },
    ],
    options: () => [0, 1],
    ll(t, choice, [bias, sharp, side]) {
      const u = sharp * ((1 - bias) * logit(t.crew / 20) + (t.beep ? 1 : -1) * logit(t.right / 10)) + side;
      const p = LAPSE / 2 + (1 - LAPSE) * logistic(u);
      return Math.log(choice ? p : 1 - p);
    },
  },
  act(t, at, rng) { return rng.chance(Math.exp(this.model.ll(t, 1, at))) ? 1 : 0; },
};
