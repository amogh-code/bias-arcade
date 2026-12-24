// The start page: three small pictures that really run, one guess, and an example card.
import { byId, players } from '../games/index.js';
import { Sensor, TRIP } from '../engine/tilt.js';
import { makeRng } from '../engine/random.js';
import { demo } from './demo.js';
import { paint, swing, whileSeen } from './live.js';
import { mounts } from './words.js';

const $ = id => document.getElementById(id);
try { if (localStorage.getItem('bias-arcade:seen')) $('back').textContent = 'Welcome back.'; } catch { /* private mode */ }

// One: every machine in turn, played by a simulated person.
{
  const box = $('one'), pane = box.closest('.pane'), show = [byId.mimic, byId.due, byId.ping, byId.dust, byId.home]; let run = null, n = 0; box.inert = true;
  const go = async () => {
    if (run) return; const mine = run = new AbortController();
    while (!mine.signal.aborted) {
      const game = show[n++ % show.length], mount = (await mounts[game.id]().catch(() => null))?.mount; if (!mount || mine.signal.aborted) return;
      pane.dataset.skin = game.id; await demo(game, mount, box, mine.signal, { rounds: 3 });
    }
  };
  whileSeen(pane, go, () => { run?.abort(); run = null; });
}

// Two: the bob swings wider with every lean until it hits the ring.
swing(paint('two', 'swing'), { tell: hit => document.querySelector('.pane.two').classList.toggle('hit', hit) });

// The doors to the other pages: a leaning weight, and evidence piling up in a real game.
swing(paint('lean', 'fill'), { size: 0.3, tall: 0.26, at: 0.5 });
{
  const s = paint('lines', 'fill'), rng = makeRng(11);
  const paths = Array.from({ length: 12 }, () => { const table = byId.dust.start(rng), sensor = new Sensor(byId.dust.model), path = [0]; for (let i = 0; i < 24; i++) { const trial = byId.dust.deal(table, rng), r = sensor.move(trial, byId.dust.act(trial, players.dust.strong, rng)); path.push(Math.min(1, r.evidence / TRIP)); if (r.tripped) break; } return path; });
  s.onfit = () => {
    const { g, w, h } = s, X = i => 14 + (w - 28) * i / 24, Y = v => h * 0.72 - h * 0.52 * Math.max(-0.4, v); g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(228,0,63,.55)'; g.fillRect(0, 0, w, Y(1)); g.fillStyle = '#fff'; g.fillRect(0, Y(1) - 2, w, 4); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#ffd500';
    for (const p of paths) { g.beginPath(); p.forEach((v, i) => g.lineTo(X(i), Y(v))); g.stroke(); if (p.at(-1) >= 1) { g.beginPath(); g.arc(X(p.length - 1), Y(1), 8, 0, 7); g.fill(); } }
  }; s.onfit();
}

// The guess.
const run = $('run'), why = $('why');
$('picks').addEventListener('click', e => {
  const b = e.target.closest('[data-pick]'); if (!b) return; const pick = b.dataset.pick;
  for (const k of $('picks').children) { k.classList.toggle('mine', k === b); k.classList.toggle('right', k.dataset.pick === '0'); }
  run.classList.add('told'); why.className = 'why told';
  why.textContent = pick === '0' ? 'Yes. A coin has no memory.' : pick === '2' ? 'Felt like a 2 was due? That pull is a bias. It’s still 50:50.' : 'Felt like a streak? That pull is a bias. It’s still 50:50.';
});
