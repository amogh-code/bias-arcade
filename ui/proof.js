// The evidence: 16 real people under the same sensor, and how often each machine tilts.
import { el, surface } from './kit.js';
import { drawBob } from './bob.js';
import { words } from './words.js';

const load = name => fetch(`research/${name}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
// Fills a box from a file. If the file does not arrive, the box says so and offers another go.
async function fill(box, name, draw) {
  box.replaceChildren(); box.classList.add('waiting');
  let data; try { data = await load(name); } catch {
    box.classList.remove('waiting'); const b = el('button', 'refetch', 'This picture didn’t load. Try again'); b.type = 'button'; b.addEventListener('click', () => fill(box, name, draw)); box.replaceChildren(b); return;
  }
  box.classList.remove('waiting'); draw(data);
}

export const drawPeople = box => fill(box, 'real-people', real => {
  for (const p of real.people) {
    const d = el('figure'), s = surface(d, 'mini'), tripped = !!p.trippedAt;
    const draw = () => drawBob(s.g, { x: s.w / 2, y: s.h * 0.56, size: Math.min(s.w / 2.5, s.h / 2.9), ax: tripped ? 1 : 0.02, ay: 0 });
    s.onfit = draw; draw(); d.classList.toggle('fair', !tripped);
    d.append(el('figcaption', '', p.published.toFixed(1))); d.title = `One point lost felt like ${p.published} won. ${tripped ? `Tilted at bet ${p.trippedAt}.` : 'Never tilted.'}`; box.append(d);
  }
});

export const drawRates = box => fill(box, 'calibration', sim => {
  const chart = el('div', 'chart'), key = el('p', 'key');
  for (const [k, t] of [['fair', 'Fair, but noisy'], ['mild', 'Typical lean'], ['firm', 'Strong lean']]) key.append(el('span', k, t));
  for (const [id, r] of Object.entries(sim.games)) {
    const row = el('div', 'rowline'), bars = el('div', 'bars'); row.append(el('b', '', words[id].name), bars);
    for (const [k, v] of [['fair', r.worstFalseTrip], ['mild', r.typical.rate], ['firm', r.strong.rate]]) { const b = el('i', k); b.style.setProperty('--v', v); b.append(el('em', '', `${v < 0.1 ? (v * 100).toFixed(1) : Math.round(v * 100)}%`)); bars.append(b); }
    chart.append(row);
  }
  box.append(chart, key);
});
