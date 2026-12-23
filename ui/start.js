// The start page: three small pictures that really run, one guess, and an example card.
import { byId, games } from '../games/index.js';
import { drawBob } from './bob.js';
import { makeCard } from './card.js';
import { demo } from './demo.js';
import { calm, each, surface } from './kit.js';
import { mounts } from './words.js';

const $ = id => document.getElementById(id);
try { if (localStorage.getItem('bias-arcade:seen')) $('back').textContent = 'Welcome back.'; } catch { /* private mode */ }

// Enter starts, unless something else has the keyboard.
addEventListener('keydown', e => { if (e.key === 'Enter' && !e.target.closest('a, button')) document.querySelector('[data-start]').click(); });

const seen = (node, on, off) => new IntersectionObserver(list => { if (list.at(-1).isIntersecting) on(); else off(); }, { threshold: 0.15 }).observe(node);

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
  seen(pane, go, () => { run?.abort(); run = null; });
}

// Two: the bob swings wider with every lean until it hits the ring.
{
  const pane = $('two').closest('.pane'), s = surface(pane, 'swing'); $('two').replaceWith(s.c); let stop = null, t = 0, hot = 0;
  const draw = dt => {
    t += calm.matches ? 0 : dt; const turn = t % 5.2, a = turn < 3.6 ? Math.sin(turn * 5.2) * (0.12 + 0.2 * turn) * (turn > 3 ? 1.2 : 1) : 0, hit = turn >= 3.45 && turn < 4.7;
    const ax = hit ? 1.05 : turn >= 4.7 ? 1.05 * (5.2 - turn) * 2 * Math.cos((turn - 4.7) * 9) : a; hot = hit && turn < 3.9; pane.classList.toggle('hit', hit);
    s.g.clearRect(0, 0, s.w, s.h); drawBob(s.g, { x: s.w / 2, y: s.h * 0.55, size: Math.min(s.w * 0.36, s.h * 0.24), ax, ay: 0, high: 8, hot: hot ? 1 : 0 });
  };
  s.onfit = () => draw(0); draw(0); seen(pane, () => { stop ??= each(draw); }, () => { stop?.(); stop = null; });
}

// The guess.
const run = $('run'), why = $('why');
$('picks').addEventListener('click', e => {
  const b = e.target.closest('[data-pick]'); if (!b) return; const pick = b.dataset.pick;
  for (const k of $('picks').children) { k.classList.toggle('mine', k === b); k.classList.toggle('right', k.dataset.pick === '0'); }
  run.classList.add('told'); why.className = 'why told';
  why.textContent = pick === '0' ? 'Yes. A coin has no memory.' : pick === '2' ? 'Felt like a 2 was due? That pull is a bias. It’s still 50:50.' : 'Felt like a streak? That pull is a bias. It’s still 50:50.';
});

// An example card, made by the same code that makes yours.
document.fonts.load('60px Shrikhand').then(() => document.fonts.load('700 40px "Barlow Condensed"')).finally(() => {
  const lean = (side, tripped = true, l = 1) => ({ blind: { side, tripped, lean: l } });
  $('card').append(makeCard({ due: lean(-1), dust: lean(1), ping: lean(1, false, 0.3), mimic: lean(1), home: lean(1, false, 0.1) }));
});

// Past the first screen the phone keeps only Start.
new IntersectionObserver(e => document.body.classList.toggle('below', !e.at(-1).isIntersecting), { threshold: 0.5 }).observe(document.querySelector('.top'));
new IntersectionObserver(e => document.body.classList.toggle('ended', e.at(-1).isIntersecting), { threshold: 0.4 }).observe(document.querySelector('.again'));
