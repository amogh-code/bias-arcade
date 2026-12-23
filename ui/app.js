import { byId, games, players } from '../games/index.js';
import { makeRng } from '../engine/random.js';
import { Sensor, price } from '../engine/tilt.js';
import { Stop, Weight, button, calm, clamp, each, el, wait } from './kit.js';
import { drawBob, sensorDial } from './bob.js';
import { sound } from './sound.js';
import { demo } from './demo.js';
import { makeCard, saveCard } from './card.js';
import { mounts, words } from './words.js';
import { drawPeople } from './proof.js';

const $ = id => document.getElementById(id);
const KEY = 'bias-arcade:runs';
let runs = {};
try { localStorage.setItem('bias-arcade:seen', '1'); runs = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* private mode */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(runs)); } catch { /* private mode */ } };
const tuck = on => { try { window.Amogh?.tuck?.(on); } catch { /* the signature is optional */ } };

// ---- First screen: a real pinball tilt sensor, big enough to grab. ----
{
  const c = $('bob'), first = $('first'), g = c.getContext('2d'), cab = first.querySelector('.cabinet'), rays = first.querySelector('.rays');
  let w = 1, h = 1, ax = 0, ay = 0, vx = 0.9, vy = 0, hot = 0, held = null, hits = 0, cool = 0, seen = true, gx = 0, base = null;
  const sway = new Weight(0, { pull: 90, drag: 7 });
  const fit = () => { const d = Math.min(2, devicePixelRatio || 1); w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); };
  new ResizeObserver(fit).observe(c); fit();
  new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(first);
  const tilt = dir => { if (cool > 0) return; cool = 0.9; hot = 1.3; hits++; sound.play('tilt'); navigator.vibrate?.(80); sway.v += dir * 26; first.classList.add('tilted', 'known'); clearTimeout(tilt.t); tilt.t = setTimeout(() => first.classList.remove('tilted'), 1300); };
  each(dt => {
    if (!seen) return;
    cool -= dt; hot = Math.max(0, hot - dt);
    if (held) { vx += ((held.x - ax) * 90 - vx * 11) * dt; vy += ((held.y - ay) * 90 - vy * 11) * dt; } else { vx += ((gx - ax) * 26 - vx * 0.55) * dt; vy += (-ay * 26 - vy * 0.9) * dt; }
    if (calm.matches && !held) { vx *= 0.8; vy *= 0.8; }
    ax += vx * dt; ay += vy * dt;
    const far = Math.hypot(ax, ay * 0.8);
    if (far > 1.12) { const k = 1.12 / far; if (Math.hypot(vx, vy) > 0.7 || held) tilt(Math.sign(ax) || 1); ax *= k; ay *= k; const push = vx * ax + vy * ay; if (push > 0) { vx -= 1.5 * push * ax / 1.25; vy -= 1.5 * push * ay / 1.25; } }
    sway.to = ax * 1.6; sway.step(dt); cab.style.transform = `rotate(${sway.x}deg)`; rays.style.transform = `rotate(${sway.x * 2.2}deg)`;
    g.clearRect(0, 0, w, h); const { size, y } = place();
    drawBob(g, { x: w / 2, y, size, ax, ay, high: 6, hot: hot && Math.sin(hot * 26) > 0 ? 1 : 0 });
  });
  const place = () => ({ size: Math.min(w * 0.4, h * 0.3), y: h * 0.62 });
  addEventListener('deviceorientation', e => { if (e.gamma === null || calm.matches) return; base = base === null ? e.gamma : base + (e.gamma - base) * 0.01; gx = clamp((e.gamma - base) / 28, -1.4, 1.4); });
  const at = e => { const b = c.getBoundingClientRect(), { size, y } = place(); return { x: (e.clientX - b.left - w / 2) / (size * 0.62), y: (e.clientY - b.top - y) / (size * 0.62) }; };
  let from = null;
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); const p = at(e); from = { x: p.x - ax, y: p.y - ay }; held = { x: ax, y: ay }; sound.play('press'); });
  c.addEventListener('pointermove', e => { if (held) { const p = at(e); held = { x: clamp(p.x - from.x, -1.7, 1.7), y: clamp(p.y - from.y, -1.7, 1.7) }; } });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { held = null; });
  c.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { vx += k * 4; e.preventDefault(); } if (e.key === ' ' || e.key === 'Enter') { vx += 7; e.preventDefault(); } });
}

// ---- The hall: every machine is alive, played by a simulated person with that bias. ----
const tiles = {};
for (const game of games) {
  const t = el('article', `tile ${game.id}`), stage = el('div', 'stage'), open = el('button', 'open'), head = el('header'), said = el('p', 'said');
  stage.inert = true; open.type = 'button'; open.setAttribute('aria-label', `Play ${words[game.id].name}`);
  head.append(el('h2', '', words[game.id].name), said); t.append(head, stage, open); $('hall').append(t);
  const dial = sensorDial(head), tile = tiles[game.id] = { t, said, dial, on: null };
  open.addEventListener('click', () => { location.hash = game.id; });
  tile.start = async () => {
    if (tile.on) return;
    const run = tile.on = new AbortController(), mount = (await mounts[game.id]().catch(() => null))?.mount;
    if (!mount || run.signal.aborted) return;
    await demo(game, mount, stage, run.signal, {
      begin: () => { if (!runs[game.id]) dial.set(0); },
      move: r => { if (!runs[game.id]) dial.set(r.lean, r.side, r.gave > 0.3 ? 0.4 : 0); },
      tilt: async () => { dial.strike(); t.classList.add('tilted'); await wait(1500, run.signal); t.classList.remove('tilted'); },
    });
    t.classList.remove('tilted');
  };
  tile.stop = () => { tile.on?.abort(); tile.on = null; };
}
const twinTile = el('article', 'tile you');
{
  const open = el('button', 'open'), face = el('div', 'faces'); open.type = 'button'; open.setAttribute('aria-label', 'Play against your twin');
  const save = button('Save my card', 'save'); save.hidden = true; save.addEventListener('click', () => saveCard(makeCard(runs)));
  face.append(el('i', 'me'), el('i', 'it')); twinTile.append(face, el('h2', '', 'Your Twin'), el('p', 'said', ''), open, save); $('hall').append(twinTile);
  open.addEventListener('click', () => {
    if (Object.keys(runs).length) location.hash = 'twin';
    else location.hash = games[0].id; // nothing to copy yet, so go and play
  });
}
function label() {
  for (const g of games) {
    const r = runs[g.id], x = tiles[g.id]; if (!r) { x.said.textContent = ''; continue; }
    const now = r.open ?? r.blind; x.dial.set(now.lean, now.side); x.said.textContent = r.blind.tripped ? words[g.id][r.blind.side > 0 ? 'up' : 'down'].name : 'Hung straight';
  }
  const n = Object.keys(runs).length; twinTile.classList.toggle('ready', n > 0);
  twinTile.querySelector('.said').textContent = n ? 'A copy of you, built from your moves. Beat it.' : 'Play one machine first. It learns to be you.';
  twinTile.querySelector('.save').hidden = !n;
}
label();
let playing = false;
const seen = new IntersectionObserver(list => { for (const e of list) { const x = tiles[e.target.dataset.id]; x.near = e.isIntersecting; if (e.isIntersecting && !playing) x.start(); else x.stop(); } }, { threshold: 0.35 });
for (const g of games) { tiles[g.id].t.dataset.id = g.id; seen.observe(tiles[g.id].t); }
const rest = on => { playing = on; for (const x of Object.values(tiles)) if (on) x.stop(); else if (x.near) x.start(); };

// ---- Playing. ----
let room = null;
function enter(cls, from) {
  leave();
  const o = el('div', `play ${cls}`), bar = el('header', 'bar'), quit = el('button', 'quit'), score = el('b', 'score', '0'), stage = el('div', 'stage'), line = el('p', 'line'), track = el('i', 'track'), panel = el('aside', 'panel'), slam = el('div', 'slam', 'Tilt');
  o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); quit.type = 'button'; quit.setAttribute('aria-label', 'Back to the hall'); score.setAttribute('aria-live', 'polite'); panel.setAttribute('aria-live', 'polite');
  bar.append(quit, score); o.append(track, bar, line, stage, panel, slam); document.body.append(o); document.body.classList.add('busy'); $('floor').inert = true;
  quit.addEventListener('click', () => { history.replaceState(null, '', '#hall'); route(); });
  const b = from?.getBoundingClientRect();
  if (b && !calm.matches) o.animate([{ clipPath: `inset(${Math.max(0, b.top)}px ${Math.max(0, innerWidth - b.right)}px ${Math.max(0, innerHeight - b.bottom)}px ${Math.max(0, b.left)}px round 28px)` }, { clipPath: 'inset(0 0 0 0 round 0)' }], { duration: 620, easing: 'cubic-bezier(.3,1.25,.5,1)' });
  room = { o, bar, score, stage, line, track, panel, slam, stop: new AbortController(), undo: [] }; room.undo.push(swipes(room)); rest(true); tuck(true); quit.focus({ preventScroll: true });
  return room;
}
function leave() {
  if (!room) return;
  room.stop.abort(); for (const f of room.undo.reverse()) f(); room.o.remove(); room = null; document.body.classList.remove('busy'); $('floor').inert = false; tuck(false); rest(false); label();
}
const pop = node => { if (!calm.matches) node.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,2.2,.5,1)' }); };

// Fetches a machine. Shows a swinging bob while it waits, and a way back in if the network drops.
async function fetchMachine(id, r) {
  const slow = setTimeout(() => r.o.classList.add('loading'), 250);
  try { return (await mounts[id]()).mount; } catch {
    if (r.stop.signal.aborted) return null;
    r.line.textContent = 'The machine is stuck. Check your connection.';
    const again = button('Try again', 'retry'); r.stage.append(again); again.addEventListener('click', () => location.reload()); return null;
  } finally { clearTimeout(slow); r.o.classList.remove('loading'); }
}

async function playMachine(id, bare = false) {
  const game = byId[id], say = words[id], r = enter(id, bare ? null : tiles[id].t), { signal } = r.stop;
  const mount = await fetchMachine(id, r); if (!mount || signal.aborted) return;
  const view = mount(r.stage, { sound }), dial = sensorDial(r.bar); r.undo.push(() => view.destroy(), () => dial.destroy());
  dial.jump(!bare); r.line.textContent = bare ? say.rule : say.ask; r.o.classList.toggle('bare', bare);
  const seed = Math.floor(Math.random() * 1e9), rng = makeRng(seed), table = game.start(rng), sensor = new Sensor(game.model);
  const two = id !== 'ping'; let points = 0, called = 0, asked = 0;
  try {
    await wait(bare ? 200 : 700, signal);
    for (let i = 0; i < game.rounds; i++) {
      const trial = game.deal(table, rng), bet = two && i >= 5 ? sensor.guess(trial) : null;
      await view.deal(trial, signal); const choice = await view.ask(signal);
      if (bet) { asked++; if (bet.choice === choice) called++; }
      const o = game.settle(table, trial, choice, rng), m = sensor.move(trial, choice);
      const done = view.settle(trial, choice, o, signal); points += o.points;
      setTimeout(() => { if (o.points) { r.score.textContent = points; pop(r.score); } }, 350);
      if (bare) dial.set(m.lean, m.side, m.gave > 0.4 ? 0.7 : 0);
      r.track.style.transform = `scaleX(${(i + 1) / game.rounds})`;
      await done;
      if (m.tripped && !bare) break;
    }
    const tripped = !!sensor.trippedAt, found = { lean: sensor.lean(), side: sensor.now.side, tripped };
    if (bare) (runs[id] ??= { blind: found }).open = found; else runs[id] = { blind: found, at: sensor.portrait() };
    keep(); dial.cover(false);
    if (tripped && !bare) { await wait(250, signal); dial.set(1.1, found.side, 1); dial.strike(); sound.play('tilt'); navigator.vibrate?.([60, 40, 160]); r.o.classList.add('slammed'); await wait(1500, signal); r.o.classList.remove('slammed'); } else { dial.set(found.lean, found.side, 0.3); if (!tripped) sound.play('ring'); await wait(500, signal); }
    await review({ r, id, game, say, view, sensor, found, called, asked, bare, signal });
  } catch (e) { if (!(e instanceof Stop)) throw e; }
}

async function review({ r, id, game, say, view, sensor, found, called, asked, bare, signal }) {
  const lean = say[found.side > 0 ? 'up' : 'down'], p = r.panel, cost = Math.round(price(game, sensor)); r.o.classList.add('reviewing'); setTimeout(() => window.Amogh?.refresh?.(), 700); r.line.textContent = '';
  const stuck = !found.tripped && ['due', 'dust', 'mimic'].includes(id) && new Set(sensor.moves.map(m => m.choice)).size === 1;
  p.append(el('h3', '', stuck ? 'One button, all game.' : found.tripped ? (bare ? 'Still leaning.' : lean.say) : bare && runs[id].blind.tripped ? 'You hung straight.' : 'It never tilted.'));
  if (found.tripped || stuck) p.append(el('p', 'name', stuck ? 'Nothing to read. Mix it up.' : lean.name));
  const facts = el('div', 'facts');
  const fact = (n, t) => { const d = el('div'); d.append(el('b', '', n), el('span', '', t)); facts.append(d); };
  if (found.tripped && cost >= 3) fact(`−${cost}`, 'points, from the lean alone');
  if (!stuck && asked >= 4 && called / asked > 0.6) fact(`${called}/${asked}`, 'moves guessed before you made them');
  if (facts.children.length) p.append(facts);
  if (found.tripped || !bare) p.append(el('p', 'rule', say.rule));
  const row = el('div', 'row'), again = button(bare ? 'Once more' : 'Uncover it', 'again'), next = button('Next machine', 'next'); row.append(again, next); p.append(row);
  again.addEventListener('click', () => playMachine(id, true));
  next.addEventListener('click', () => { const left = games.filter(g => !runs[g.id]); location.hash = left.length ? left[0].id : 'twin'; });
  next.firstChild.textContent = games.some(g => !runs[g.id]) ? 'Next machine' : 'Meet your twin';
  // The moves that swung the bob the most, shown again on the machine itself.
  const told = found.tripped ? sensor.telling(3) : [];
  for (let i = 0; told.length; i = (i + 1) % told.length) {
    const { trial, choice } = told[i], undo = view.recall(trial, choice, game.best(trial));
    r.undo.push(undo); await wait(2600, signal); undo(); r.undo.pop();
  }
}

// ---- Your twin: a copy built from your own moves, playing the same rounds. ----
async function playTwin() {
  const ids = games.map(g => g.id).filter(id => runs[id]?.at); if (!ids.length) { location.hash = 'hall'; return; }
  const r = enter('you', twinTile), { signal } = r.stop, rng = makeRng(Math.floor(Math.random() * 1e9)), race = el('div', 'race'), me = el('i', 'me'), it = el('i', 'it');
  race.append(me, it); r.score.remove(); r.bar.append(race); r.line.textContent = 'Your twin makes your mistakes. Don’t.';
  let mine = 0, its = 0, most = 0, view = null; r.undo.push(() => view?.destroy());
  const deck = rng.shuffle(ids.length < 3 ? [...ids, ...ids] : ids), total = deck.reduce((s, id) => s + (id === 'home' ? 3 : 4), 0) * 10;
  try {
    await wait(900, signal);
    for (const id of deck) {
      const game = byId[id], mount = await fetchMachine(id, r); if (!mount) return; view?.destroy(); r.o.className = `play you as-${id}`; view = mount(r.stage, { sound }); const table = game.start(rng); sound.play('clack');
      for (let i = 0; i < (id === 'home' ? 3 : 4); i++) {
        const trial = game.deal(table, rng), copy = game.act(trial, runs[id].at, rng);
        await view.deal(trial, signal); const choice = await view.ask(signal), all = game.model.options(trial).map(o => game.worth(trial, o)), top = Math.max(...all), low = Math.min(...all), grade = c => (top - low < 1e-9 ? 10 : clamp(10 * (game.worth(trial, c) - low) / (top - low), 0, 10));
        const off = view.twin(copy); r.undo.push(off);
        mine += grade(choice); its += grade(copy); most += 10; me.style.setProperty('--at', mine / total); it.style.setProperty('--at', its / total);
        await view.settle(trial, choice, game.settle(table, trial, choice, rng), signal); off(); r.undo.pop();
      }
    }
    r.o.classList.add('reviewing', 'done'); r.line.textContent = ''; const won = mine > its + 0.5, tie = Math.abs(mine - its) <= 0.5; sound.play(won ? 'ring' : 'lose');
    { const end = el('div', 'faces end'); end.append(el('i', `me ${won ? 'won' : tie ? '' : 'lost'}`), el('i', `it ${won ? 'lost' : tie ? '' : 'won'}`)); r.bar.before(end); }
    r.panel.append(el('h3', '', won ? 'You beat you.' : tie ? 'Dead level.' : 'Your twin won.'));
    const facts = el('div', 'facts'); for (const [n, t] of [[Math.round(mine), 'you'], [Math.round(its), 'your twin']]) { const d = el('div'); d.append(el('b', '', n), el('span', '', t)); facts.append(d); }
    const row = el('div', 'row'), again = button('Rematch', 'again'), hall = button('The hall', 'next'); row.append(again, hall); r.panel.append(facts, row); again.addEventListener('click', playTwin); hall.addEventListener('click', () => { location.hash = 'hall'; });
  } catch (e) { if (!(e instanceof Stop)) throw e; }
}

function route() {
  const id = location.hash.slice(1);
  if (byId[id]) playMachine(id); else if (id === 'twin') playTwin(); else leave();
}
addEventListener('hashchange', route);
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (!room) { const n = Number(e.key); if (n >= 1 && n <= games.length) location.hash = games[n - 1].id; else if (n === games.length + 1) twinTile.querySelector('.open').click(); return; }
  if (e.key === 'Escape') { history.replaceState(null, '', '#hall'); route(); return; }
  const onButton = e.target.closest?.('button, a');
  if (room.o.classList.contains('reviewing')) {
    const k = [...room.panel.querySelectorAll('.key')];
    if (e.key === 'Enter' && (!onButton || onButton.matches('.quit'))) { e.preventDefault(); k.at(-1)?.click(); } else if (e.key === 'r') k[0]?.click();
    return;
  }
  const pads = [...room.stage.querySelectorAll('.pad:not(:disabled)')], step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
  if (pads.length) { if (step) { e.preventDefault(); const i = pads.indexOf(document.activeElement); pads[(i + step + (i < 0 && step < 0 ? 1 : 0) + pads.length) % pads.length].focus(); } return; }
  const rim = room.stage.querySelector('.ping[data-phase=dial] .glass');
  if (rim) { if (e.target !== rim && (step || (e.key === 'Enter' && !onButton?.matches('.log')))) { e.preventDefault(); rim.focus(); rim.dispatchEvent(new KeyboardEvent('keydown', { key: e.key })); } return; }
  const keys = [...room.stage.querySelectorAll('.key:not(:disabled)')].filter(k => !k.matches('.log')), n = { ArrowLeft: 0, ArrowRight: -1, 1: 0, 2: 1 }[e.key];
  if (n !== undefined && keys.length > 1) { e.preventDefault(); keys.at(n).click(); }
});

// A thumb can throw the whole machine left or right instead of reaching for a key.
function swipes(r) {
  const lean = new Weight(0, { pull: 260, drag: 17 }); let from = null, side = 0;
  const pair = () => { const k = [...r.stage.querySelectorAll('.key:not(:disabled)')].filter(x => !x.matches('.log')); return k.length === 2 && !r.o.classList.contains('reviewing') ? k : null; };
  const mark = n => { if (n === side) return; side = n; const k = pair(); k?.forEach((x, i) => x.classList.toggle('aim', n !== 0 && i === (n < 0 ? 0 : 1))); if (n) navigator.vibrate?.(8); };
  r.stage.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && e.isPrimary && pair() && !e.target.closest('.glass')) from = { x: e.clientX, id: e.pointerId }; });
  const move = e => { if (!from || e.pointerId !== from.id) return; const d = e.clientX - from.x; lean.to = lean.x = clamp(d / 14, -13, 13); mark(Math.abs(d) > 56 ? Math.sign(d) : 0); };
  const up = e => { if (!from || e.pointerId !== from.id) return; const k = pair(), n = side; from = null; lean.to = 0; mark(0); if (n && k && e.type === 'pointerup') k[n < 0 ? 0 : 1].click(); };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  let still = true;
  const stop = each(dt => { if (!from) lean.step(dt); const at = Math.abs(lean.x) < 0.02 && Math.abs(lean.v) < 0.02; if (at && still) return; still = at; r.stage.style.transform = at ? '' : `translateX(${lean.x * 2.4}px) rotate(${lean.x * 0.35}deg)`; });
  return () => { stop(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
}
const hear = $('hear'); const paint = () => { hear.setAttribute('aria-pressed', sound.on); }; paint();
hear.addEventListener('click', () => { sound.on = !sound.on; paint(); sound.play('ring'); });
addEventListener('load', () => tuck(!!room));
drawPeople($('people'));
route();
