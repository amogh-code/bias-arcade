// How often does the sensor trip on players who are fair, and on players who are not?
// Run: npm run calibrate   (writes research/calibration.json)
import { writeFileSync } from 'node:fs';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { playthrough } from '../engine/tilt.js';
import { makeRng } from '../engine/random.js';
import { byId, games, players } from '../games/index.js';

const N = Number(process.argv[2] ?? 1000);

function measure(game, n) {
  const rate = at => {
    let trips = 0; const when = [];
    for (let i = 0; i < n; i++) {
      const { sensor } = playthrough(game, at, makeRng(1000 + i * 7919));
      if (sensor.trippedAt) { trips++; when.push(sensor.trippedAt); }
    }
    when.sort((a, b) => a - b);
    return { rate: trips / n, move: when[when.length >> 1] ?? null };
  };
  const p = players[game.id], fair = Object.fromEntries(Object.entries(p.fair).map(([k, at]) => [k, rate(at).rate]));
  return { fair, worstFalseTrip: Math.max(...Object.values(fair)), typical: rate(p.typical), strong: rate(p.strong) };
}

if (!isMainThread) {
  parentPort.postMessage(measure(byId[workerData.id], workerData.n));
} else {
  // One worker per game.
  const found = await Promise.all(games.map(g => new Promise((done, fail) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { id: g.id, n: N } });
    w.once('message', done); w.once('error', fail);
  })));
  const out = { players: N, games: Object.fromEntries(games.map((g, i) => [g.id, found[i]])) };
  for (const [id, r] of Object.entries(out.games)) console.log(id, JSON.stringify(r));
  writeFileSync(new URL('./calibration.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
}
