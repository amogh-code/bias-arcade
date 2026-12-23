// DUE: a fair coin sends every train to platform 1 or 2. Fares differ.
// Best play: always take the bigger fare. The trap: believing a platform is "due".
import { logistic } from '../engine/tilt.js';

const LAPSE = 0.03;
const clip = (x, m) => Math.max(-m, Math.min(m, x));

export default {
  id: 'due',
  rounds: 30,
  start: () => ({ past: [] }),

  deal(table, rng) {
    // Trains run by themselves. The booth opens more often once a run has built up.
    // Only the past decides when, so the next train is still a fair coin.
    const ran = [];
    for (;;) {
      const side = rng.chance(0.5) ? 1 : 0;
      table.past.push(side); ran.push(side);
      const run = runOf(table.past);
      if (table.past.length > 3 && rng.chance([0, 0.05, 0.35, 0.7, 0.95][Math.min(run, 4)])) break;
    }
    const run = runOf(table.past), last = table.past.at(-1);
    const low = rng.whole(8, 12), gap = rng.pick([0, 1, 1, 2, 2, 3, 4]);
    const fares = rng.chance(0.5) ? [low, low + gap] : [low + gap, low];
    return { ran, run, last, fares, past: table.past.slice(-9) };
  },

  settle(table, trial, choice, rng) {
    const train = rng.chance(0.5) ? 1 : 0;
    table.past.push(train);
    return { train, points: train === choice ? trial.fares[choice] : 0 };
  },

  worth: (trial, choice) => trial.fares[choice] / 2,
  best: trial => (trial.fares[0] === trial.fares[1] ? null : trial.fares[0] > trial.fares[1] ? 0 : 1),

  model: {
    // bias < 0: bets against the run (gambler's fallacy). bias > 0: bets with it (hot hand).
    axes: [
      { values: [-1.3, -0.95, -0.7, -0.5, -0.36, -0.24, -0.14, 0, 0.14, 0.24, 0.36, 0.5, 0.7, 0.95, 1.3], weights: [1, 1.5, 2, 3, 3, 2, 1, 0, 0.7, 1.4, 2, 2, 1.4, 1, 0.7] },
      { values: [0, 0.12, 0.25, 0.5, 1, 2, 4] },
      { values: [-1.4, -0.6, -0.2, 0.2, 0.6, 1.4], weights: [1, 2, 4, 4, 2, 1] },
    ],
    options: () => [0, 1],
    ll(t, choice, [bias, money, side]) {
      const run = clip(t.last === 1 ? t.run : -t.run, 6);
      const p = LAPSE / 2 + (1 - LAPSE) * logistic(money * (t.fares[1] - t.fares[0]) + bias * run + side);
      return Math.log(choice === 1 ? p : 1 - p);
    },
  },
  act(t, at, rng) { return rng.chance(Math.exp(this.model.ll(t, 1, at))) ? 1 : 0; },
};

export function runOf(past) {
  let n = 0;
  while (n < past.length && past[past.length - 1 - n] === past.at(-1)) n++;
  return n;
}
