// Inside: send made-up players through a real machine and watch the evidence pile up.
import { Sensor, TRIP } from '../engine/tilt.js';
import { makeRng } from '../engine/random.js';
import { byId, games, players } from '../games/index.js';
import { button, calm, each, el } from './kit.js';
import { demo } from './demo.js';
import { paint, swing, whileSeen } from './live.js';
import { drawPeople, drawRates } from './proof.js';
import { mounts, words } from './words.js';

const $ = id => document.getElementById(id);
drawPeople($('people')); drawRates($('rates'));

const INK = { due: '#ffd500', dust: '#ff5c86', ping: '#4fd6b8', mimic: '#ff8fc7', home: '#7fe0b5' }, CROWD = 20;
let game = byId.due, kind = 'strong', seed = 1, lines = [], t = 0, stop = null, seen = false;
const s = paint('lab');

const kinds = { fair: 'Fair', typical: 'Typical lean', strong: 'Strong lean' };
const chips = games.map(g => { const b = el('button', `chip ${g.id}`, words[g.id].name); b.type = 'button'; b.addEventListener('click', () => { game = g; send(); }); $('who').append(b); return [b, g]; });
const keys = Object.entries(kinds).map(([k, name]) => { const b = button(name, `send-${k}`); b.addEventListener('click', () => { kind = k; send(); }); $('send').append(b); return [b, k]; });

function send() {
  const p = players[game.id], at = kind === 'fair' ? p.fair.typical : p[kind];
  for (const [b, g] of chips) b.setAttribute('aria-pressed', g === game); for (const [b, k] of keys) { b.classList.toggle('down', k === kind); b.setAttribute('aria-pressed', k === kind); }
  const began = performance.now(); let read = 0;
  lines = Array.from({ length: CROWD }, () => {
    const rng = makeRng(seed++ * 7919), table = game.start(rng), sensor = new Sensor(game.model), path = [0]; let hit = 0;
    for (let i = 0; i < game.rounds; i++) { const trial = game.deal(table, rng), choice = game.act(trial, at, rng), r = sensor.move(trial, choice); read++; path.push(r.evidence / TRIP); if (r.tripped) { hit = i + 1; break; } }
    return { path, hit };
  });
  $('took').textContent = `${read} moves read in ${Math.max(1, Math.round(performance.now() - began))} ms, on your device`;
  t = calm.matches ? 1e3 : 0; wake();
}
function draw(dt) {
  t += dt; const { g, w, h } = s, n = game.rounds, move = Math.min(n, t * n / 2.6), L = 8, R = w - 12, top = 34, floor = h - 30;
  const X = i => L + (R - L) * i / n, lo = -0.9, Y = v => floor - (floor - top) * (Math.max(lo, Math.min(1.02, v)) - lo) / (1 - lo);
  g.clearRect(0, 0, w, h); g.font = '700 17px "Barlow Condensed", sans-serif'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(228,0,63,.35)'; g.fillRect(0, 0, w, Y(1)); g.fillStyle = '#fff'; g.fillText('Tilt', L, Y(1) - 13); g.textAlign = 'right'; g.fillText(`move ${n}`, R, h - 12); g.textAlign = 'left'; g.fillText('move 1', L, h - 12);
  g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, Y(1)); g.lineTo(w, Y(1)); g.stroke();
  g.lineWidth = 3; g.lineJoin = 'round'; let hits = 0;
  for (const { path, hit } of lines) {
    const end = Math.min(path.length - 1, move), whole = Math.floor(end); g.strokeStyle = INK[game.id]; g.globalAlpha = hit && move >= hit ? 1 : 0.5; g.beginPath(); g.moveTo(X(0), Y(0));
    for (let i = 1; i <= whole; i++) g.lineTo(X(i), Y(path[i])); let x = X(whole), y = Y(path[whole]);
    if (end > whole) { x = X(end); y = Y(path[whole] + (path[whole + 1] - path[whole]) * (end - whole)); g.lineTo(x, y); } g.stroke();
    g.globalAlpha = 1; if (hit && move >= hit) { hits++; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } else { g.fillStyle = INK[game.id]; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  }
  const text = `${hits} of ${CROWD} tilted it`; if ($('count').textContent !== text) $('count').textContent = text;
  if (move >= n) { stop?.(); stop = null; }
}
function wake() { if (seen) stop ??= each(draw); }
s.onfit = () => draw(0);
new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; if (seen && t < 5) wake(); else { stop?.(); stop = null; } }).observe(s.c);
send();

// The diagram runs too: a real game, played by a made-up person, and the weight that listens.
swing(paint('lean', 'fill'), { size: 0.34, tall: 0.27, at: 0.5, tell: hit => document.querySelector('.b-out').classList.toggle('lit', hit) });
{
  const old = $('mini'), box = el('div', 'live'); old.replaceWith(box); box.inert = true; let run = null;
  whileSeen(box, async () => { if (run) return; const mine = run = new AbortController(), mount = (await mounts.dust().catch(() => null))?.mount; if (mount && !mine.signal.aborted) demo(byId.dust, mount, box, mine.signal); }, () => { run?.abort(); run = null; });
}
