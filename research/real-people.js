// Checks the DOUBLE OR DUST sensor on 16 real people.
// Data: Tom, Fox, Trepel and Poldrack (2007), OpenNeuro ds000005, public domain (PDDL).
// Everyone there was offered 50/50 gambles to win G or lose L, and took or refused each one.
// Run: npm run real   (writes research/real-people.json)
import { readFileSync, writeFileSync } from 'node:fs';
import { Sensor } from '../engine/tilt.js';
import dust from '../games/dust.js';

const rows = readFileSync(new URL('./data/tom2007.csv', import.meta.url), 'utf8').trim().split('\n').slice(1).map(r => r.split(',').map(Number));

// The published way: logistic regression on gain and loss, lambda = -b_loss / b_gain.
function published(list) {
  let b = [0, 0, 0];
  for (let k = 0; k < 60; k++) {
    const g = [0, 0, 0], H = [[1e-6, 0, 0], [0, 1e-6, 0], [0, 0, 1e-6]];
    for (const [, G, L, y] of list) {
      const x = [1, G, L], p = 1 / (1 + Math.exp(-(b[0] + b[1] * G + b[2] * L)));
      for (let i = 0; i < 3; i++) { g[i] += (y - p) * x[i]; for (let j = 0; j < 3; j++) H[i][j] += p * (1 - p) * x[i] * x[j]; }
    }
    b = b.map((v, i) => v + solve(H, g)[i]);
  }
  return -b[2] / b[1];
}
function solve(A, y) {
  const M = A.map((r, i) => [...r, y[i]]);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) { const f = M[j][i] / M[i][i]; for (let k = i; k < 4; k++) M[j][k] -= f * M[i][k]; }
  return M.map((r, i) => r[3] / r[i]);
}

// Their study had no loss-free rounds, so caution cannot be told apart from loss aversion. It is held at zero here.
const model = { ...dust.model, axes: [dust.model.axes[0], dust.model.axes[1], { values: [0] }] };
const people = [];
for (let who = 1; who <= 16; who++) {
  const list = rows.filter(r => r[0] === who);
  const sensor = new Sensor(model);
  let called = 0, usual = 0, took = 0;
  list.forEach(([, G, L, y], i) => {
    const t = { lossy: true, hi: G, lo: -L, sure: 0 };
    if (i >= 20) { called += sensor.guess(t).choice === y; usual += (took / i >= 0.5 ? 1 : 0) === y; }
    took += y;
    sensor.move(t, y);
  });
  people.push({ who, choices: list.length, tookShare: +(took / list.length).toFixed(2), published: +published(list).toFixed(2), sensor: +Math.exp(sensor.size().mean).toFixed(2), sharp: +sensor.portrait()[1].toFixed(1), trippedAt: sensor.trippedAt || null, side: sensor.now.side, called: called / (list.length - 20), usual: usual / (list.length - 20) });
}
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const rank = a => { const s = [...a].sort((x, y) => x - y); return a.map(v => s.indexOf(v)); };
const corr = (a, b) => { const ma = mean(a), mb = mean(b); return mean(a.map((x, i) => (x - ma) * (b[i] - mb))) / Math.sqrt(mean(a.map(x => (x - ma) ** 2)) * mean(b.map(x => (x - mb) ** 2))); };
const out = {
  people,
  medianPublishedMethod: median(people.map(p => p.published)),
  medianSensor: median(people.map(p => p.sensor)),
  rankCorrelation: +corr(rank(people.map(p => p.published)), rank(people.map(p => p.sensor))).toFixed(3),
  tripped: people.filter(p => p.trippedAt && p.side > 0).length,
  medianTripMove: median(people.filter(p => p.trippedAt).map(p => p.trippedAt)),
  called: +mean(people.map(p => p.called)).toFixed(3),
  usual: +mean(people.map(p => p.usual)).toFixed(3),
};
console.table(people); console.log({ ...out, people: undefined });
writeFileSync(new URL('./real-people.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
