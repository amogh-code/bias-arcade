// DOUBLE OR DUST: flip a coin for the big number, or keep the small sure one.
// Best play: flip whenever the average beats the sure thing. The trap: losses loom larger than gains.
//
// Two rounds in three can lose points. The rest hold the same kind of gamble with no
// loss in it, so plain caution is not mistaken for loss aversion.
import { logistic } from '../engine/tilt.js';

const LAPSE = 0.03;
const five = x => Math.max(5, Math.round(x / 5) * 5);

export default {
  id: 'dust',
  rounds: 36,
  start: () => ({ n: 0 }),

  deal(table, rng) {
    const lossy = table.n++ % 3 !== 2;
    const loss = rng.whole(4, 12) * 5, ratio = Math.exp(lossy ? rng.between(Math.log(1.05), Math.log(2.6)) : rng.between(Math.log(0.8), Math.log(2)));
    if (lossy) return { lossy, hi: five(loss * ratio), lo: -loss, sure: 0 };
    return { lossy, hi: five(loss * ratio) + loss, lo: 0, sure: loss };
  },

  settle(table, trial, choice, rng) {
    const heads = rng.chance(0.5);
    return { heads, points: choice ? (heads ? trial.hi : trial.lo) : trial.sure };
  },

  worth: (t, choice) => (choice ? (t.hi + t.lo) / 2 : t.sure),
  best: t => ((t.hi + t.lo) / 2 === t.sure ? null : (t.hi + t.lo) / 2 > t.sure ? 1 : 0),

  model: {
    // bias = ln(lambda), where lambda is how many points of gain one point of loss weighs.
    axes: [
      { values: [-0.7, -0.35, 0, 0.18, 0.35, 0.5, 0.65, 0.85, 1.05, 1.3, 1.7], weights: [0.4, 0.6, 0, 1, 2, 3, 3, 3, 2, 1, 1] },
      { values: [0, 1.5, 3, 6, 11, 20] },
      { values: [-0.3, -0.1, 0, 0.1, 0.25, 0.4, 0.6], weights: [1, 2, 3, 3, 3, 2, 1] },
    ],
    options: () => [0, 1],
    ll(t, choice, [bias, sharp, caution]) {
      const half = (t.hi - t.lo) / 2, loss = t.lossy ? -t.lo : 0;
      const pull = ((t.hi + t.lo) / 2 - t.sure - (Math.exp(bias) - 1) * loss / 2) / half - caution;
      const p = LAPSE / 2 + (1 - LAPSE) * logistic(sharp * pull);
      return Math.log(choice ? p : 1 - p);
    },
  },
  act(t, at, rng) { return rng.chance(Math.exp(this.model.ll(t, 1, at))) ? 1 : 0; },
};
