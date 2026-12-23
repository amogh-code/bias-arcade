// PING: count the dots in one flash, just after a random number has been shown.
// Best play: ignore the number. The trap: estimates get dragged towards it.

const LOG_LO = Math.log(8), LOG_HI = Math.log(400);
const bell = (x, s) => Math.exp(-(x * x) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
const STEP = (LOG_HI - LOG_LO) / 60;

export default {
  id: 'ping',
  rounds: 14,
  start: rng => ({ n: 0, high: rng.shuffle([0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1]) }),

  deal(table, rng) {
    const dots = Math.round(Math.exp(rng.between(Math.log(24), Math.log(140))));
    const far = Math.exp(rng.between(0.5, 0.95)), high = table.high[table.n++ % 14];
    return { dots, drum: Math.round(high ? dots * far : dots / far), seed: rng.whole(1, 1e9) };
  },

  // choice is the estimate, a number of dots.
  settle(table, trial, choice) {
    return { points: Math.round(this.worth(trial, choice)) };
  },
  worth: (t, choice) => 50 * Math.max(0, 1 - Math.abs(Math.log(choice / t.dots)) / 0.7),
  best: t => t.dots,

  model: {
    // bias = the share of the gap to the random number that the estimate gives up.
    axes: [
      { values: [0, 0.06, 0.12, 0.18, 0.25, 0.33, 0.42, 0.55, 0.75, 1], weights: [0, 1, 2, 3, 3, 3, 2, 1.5, 1, 0.5] },
      { values: [0.07, 0.1, 0.14, 0.19, 0.26, 0.36, 0.5], weights: [1, 2, 3, 3, 3, 2, 1] },
      { values: [-0.65, -0.5, -0.38, -0.28, -0.2, -0.12, -0.05, 0.02, 0.1, 0.2, 0.35], weights: [1, 1, 2, 2, 3, 3, 3, 3, 2, 1, 1] },
      { values: [0.6, 0.7, 0.8, 0.9, 1, 1.1], weights: [1, 2, 3, 3, 3, 1] },
    ],
    options: () => Array.from({ length: 61 }, (_, i) => Math.exp(LOG_LO + i * STEP)),
    ll(t, choice, [bias, blur, shift, squeeze]) {
      const x = Math.log(t.dots / 58);
      const mid = Math.log(58) + shift + squeeze * x + bias * Math.log(t.drum / t.dots);
      // One guess in twenty may be a slip that says nothing.
      return Math.log(0.95 * bell(Math.log(choice) - mid, blur) + 0.05 / (LOG_HI - LOG_LO)) + Math.log(STEP);
    },
  },
  act(t, [bias, blur, shift, squeeze], rng) {
    if (rng.chance(0.03)) return Math.round(Math.exp(rng.between(LOG_LO, LOG_HI)));
    const mid = Math.log(58) + shift + squeeze * Math.log(t.dots / 58) + bias * Math.log(t.drum / t.dots);
    return Math.round(Math.max(8, Math.min(400, Math.exp(mid + blur * rng.normal()))));
  },
};
