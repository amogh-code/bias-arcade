// The tilt sensor.
//
// Every game describes a player with a few numbers: one for the bias (0 means
// none) and the rest for harmless habits, such as being noisy, preferring one
// button or ignoring small differences. After each move the sensor asks how
// well two families of player explain everything seen so far:
//
//   fair:   bias = 0, any mixture of habits
//   biased: bias != 0, any mixture of habits
//
// The ratio of the two is a Bayes factor. It trips at 20 to 1. Averaged over
// the fair players the ratio is a martingale, so looking after every single
// move does not add false alarms. research/calibrate.js measures how often it
// really trips for each style of fair player.

export const TRIP = Math.log(20);

export const logistic = x => 1 / (1 + Math.exp(-x));
export const logit = p => Math.log(p / (1 - p));

export function logSum(values) {
  let top = -Infinity;
  for (const v of values) if (v > top) top = v;
  if (top === -Infinity) return top;
  let s = 0;
  for (const v of values) s += Math.exp(v - top);
  return top + Math.log(s);
}

export function softmax(u) {
  const top = Math.max(...u), e = u.map(x => Math.exp(x - top)), s = e.reduce((a, b) => a + b, 0);
  return e.map(x => x / s);
}

// Spreads a model's axes into a flat list of cells. The first axis is the bias.
function spread(axes) {
  let cells = [{ at: [], w: 1 }];
  for (const [i, axis] of axes.entries()) {
    const weights = axis.weights ?? axis.values.map(() => 1);
    // The bias prior is normalised over the biased values only; zero is the fair family.
    const total = weights.reduce((s, w, k) => s + (i === 0 && axis.values[k] === 0 ? 0 : w), 0);
    cells = cells.flatMap(c => axis.values.map((v, k) => ({
      at: [...c.at, v],
      w: c.w * (i === 0 && v === 0 ? 1 : weights[k] / total),
    })));
  }
  return cells;
}

export class Sensor {
  constructor(model) {
    this.model = model;
    this.cells = spread(model.axes);
    this.logw = this.cells.map(c => Math.log(c.w));
    this.fit = new Float64Array(this.cells.length);
    this.moves = [];
    this.trippedAt = 0;
    this.fair = this.cells.map((c, i) => (c.at[0] === 0 ? i : -1)).filter(i => i >= 0);
    this.up = this.cells.map((c, i) => (c.at[0] > 0 ? i : -1)).filter(i => i >= 0);
    this.down = this.cells.map((c, i) => (c.at[0] < 0 ? i : -1)).filter(i => i >= 0);
    this.now = this.read();
  }

  mass(list) { return logSum(list.map(i => this.logw[i] + this.fit[i])); }

  read() {
    const fair = this.mass(this.fair), up = this.mass(this.up), down = this.mass(this.down);
    const biased = logSum([up, down]);
    return { evidence: biased - fair, side: up >= down ? 1 : -1, fair, up, down, biased };
  }

  // Feeds one move in and returns the sensor's new position.
  // `lean` runs from 0 (hanging straight) to 1 (touching the ring).
  move(trial, choice) {
    const before = this.now;
    for (let i = 0; i < this.cells.length; i++) this.fit[i] += this.model.ll(trial, choice, this.cells[i].at);
    const now = this.now = this.read();
    // How much this one move told the biased story apart from the fair one.
    const gave = now.evidence - before.evidence;
    this.moves.push({ trial, choice, gave });
    if (!this.trippedAt && now.evidence >= TRIP && this.moves.length >= 6) this.trippedAt = this.moves.length;
    return { ...now, gave, lean: this.lean(), tripped: this.trippedAt === this.moves.length };
  }

  lean() { return Math.max(0, Math.min(1, this.now.evidence / TRIP)); }

  // Belief over cells with even odds between fair and biased.
  belief() {
    const all = this.logw.map((w, i) => w + this.fit[i]), top = logSum(all);
    return all.map(v => Math.exp(v - top));
  }

  // Best single description of this player: the average of every cell, weighted by belief.
  portrait() {
    const p = this.belief(), mean = this.cells[0].at.map(() => 0);
    this.cells.forEach((c, i) => c.at.forEach((v, k) => { mean[k] += p[i] * v; }));
    return mean;
  }

  // The size of the bias if there is one, with a 90% range.
  size() {
    const p = this.belief(), by = new Map();
    this.cells.forEach((c, i) => by.set(c.at[0], (by.get(c.at[0]) ?? 0) + p[i]));
    const list = [...by].sort((a, b) => a[0] - b[0]);
    let run = 0, lo = list[0][0], hi = list.at(-1)[0], mean = 0, gotLo = false, gotHi = false;
    for (const [v, w] of list) {
      mean += v * w; run += w;
      if (!gotLo && run >= 0.05) { lo = v; gotLo = true; }
      if (!gotHi && run >= 0.95) { hi = v; gotHi = true; }
    }
    return { mean, lo, hi };
  }

  // The moves that gave the player away, most telling first.
  telling(count = 3) {
    const upTo = this.trippedAt || this.moves.length;
    return this.moves.slice(0, upTo).map((m, i) => ({ ...m, n: i + 1 }))
      .filter(m => m.gave > 0).sort((a, b) => b.gave - a.gave).slice(0, count).sort((a, b) => a.n - b.n);
  }

  // What the sensor would bet the player does next, before they do it.
  guess(trial) {
    const options = this.model.options(trial), p = this.belief(), odds = options.map(() => 0);
    this.cells.forEach((c, i) => {
      if (p[i] < 1e-6) return;
      options.forEach((o, k) => { odds[k] += p[i] * Math.exp(this.model.ll(trial, o, c.at)); });
    });
    const k = odds.indexOf(Math.max(...odds));
    return { choice: options[k], p: odds[k] / odds.reduce((a, b) => a + b, 0) };
  }
}

// Points the bias alone cost: what this player's leaning is expected to lose on
// these exact rounds, less what the same player would lose with the bias removed.
export function price(game, sensor) {
  const at = sensor.portrait(), clean = [0, ...at.slice(1)];
  let lost = 0;
  for (const { trial } of sensor.moves) {
    for (const o of game.model.options(trial)) {
      const p = Math.exp(game.model.ll(trial, o, at)), q = Math.exp(game.model.ll(trial, o, clean));
      lost += (q - p) * game.worth(trial, o);
    }
  }
  return Math.max(0, lost);
}

// Plays a whole game with a made-up player. Used for demos, tests and the twin.
export function playthrough(game, at, rng, sensor = new Sensor(game.model)) {
  const table = game.start(rng);
  let points = 0;
  for (let i = 0; i < game.rounds; i++) {
    const trial = game.deal(table, rng), choice = game.act(trial, at, rng);
    points += game.settle(table, trial, choice, rng).points;
    sensor.move(trial, choice);
  }
  return { sensor, points };
}
