import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeRng } from '../engine/random.js';
import { Sensor, playthrough, price } from '../engine/tilt.js';
import { byId, games, players } from '../games/index.js';

const rate = (game, at, n = 80) => {
  let trips = 0;
  for (let i = 0; i < n; i++) if (playthrough(game, at, makeRng(50 + i * 101)).sensor.trippedAt) trips++;
  return trips / n;
};

test('the same seed plays the same game', () => {
  const a = playthrough(byId.due, players.due.typical, makeRng(7)), b = playthrough(byId.due, players.due.typical, makeRng(7));
  assert.equal(a.points, b.points);
  assert.deepEqual(a.sensor.moves.map(m => m.choice), b.sensor.moves.map(m => m.choice));
});

for (const game of games) {
  test(`${game.id}: a fair player rarely tilts it, a strong lean nearly always does`, () => {
    const fair = rate(game, players[game.id].fair.typical), strong = rate(game, players[game.id].strong);
    assert.ok(fair <= 0.1, `fair ${fair}`);
    assert.ok(strong >= 0.8, `strong ${strong}`);
  });
  test(`${game.id}: chances over all options add up to one`, () => {
    const rng = makeRng(3), table = game.start(rng), t = game.deal(table, rng);
    const sum = game.model.options(t).reduce((s, o) => s + Math.exp(game.model.ll(t, o, players[game.id].typical)), 0);
    assert.ok(Math.abs(sum - 1) < 0.06, String(sum));
  });
  test(`${game.id}: never tilts before move six, and lean stays within reach`, () => {
    for (let i = 0; i < 20; i++) {
      const { sensor } = playthrough(game, players[game.id].strong, makeRng(i));
      assert.ok(!sensor.trippedAt || sensor.trippedAt >= 6);
      assert.ok(sensor.lean() >= 0 && Number.isFinite(sensor.lean()));
      assert.ok(price(game, sensor) >= 0);
    }
  });
}

test('the bias costs points in the first four games', () => {
  for (const game of games) {
    const p = players[game.id], mean = at => { let s = 0; for (let i = 0; i < 250; i++) s += playthrough(game, at, makeRng(i), { move() {} }).points; return s / 250; };
    const lean = p.strong, same = [0, ...lean.slice(1)];
    if (game.id === 'home') continue; // with the bias removed that player only guesses
    assert.ok(mean(same) > mean(lean), `${game.id}: ${mean(same)} against ${mean(lean)}`);
  }
});

test('due: the direction of the lean tells due from hot hand', () => {
  const side = at => { let s = 0; for (let i = 0; i < 40; i++) { const { sensor } = playthrough(byId.due, at, makeRng(i)); if (sensor.trippedAt) s += Math.sign(sensor.now.side); } return s; };
  assert.ok(side([-0.7, 0.25, 0]) < -20);
  assert.ok(side([0.7, 0.25, 0]) > 20);
});

test('homecoming: clean zones are worth more than holed ones of the same size', () => {
  const rng = makeRng(11), g = byId.home; let right = 0, n = 0;
  for (let i = 0; i < 60; i++) {
    const t = g.deal(g.start(rng), rng); // 1 and 2 are the wings
    if (Math.abs(t.holes[1] - t.holes[2]) < 4) continue;
    n++; const clean = t.holes[1] < t.holes[2] ? 1 : 2; if (t.saves[clean] > t.saves[3 - clean]) right++;
  }
  assert.equal(right, n);
});

test('real people: matches the published loss aversion figures', () => {
  const r = JSON.parse(readFileSync(new URL('../research/real-people.json', import.meta.url), 'utf8'));
  const pub = r.people.map(p => p.published).sort((a, b) => a - b), mid = (pub[7] + pub[8]) / 2;
  assert.equal(r.people.length, 16);
  assert.ok(Math.abs(mid - 1.93) < 0.02, String(mid));
  assert.equal(pub[0], 0.99); assert.equal(pub[15], 6.75);
  assert.ok(r.called > r.usual + 0.15);
});

test('a sensor with nothing to read stays quiet', () => {
  assert.equal(new Sensor(byId.due.model).trippedAt || 0, 0);
});
