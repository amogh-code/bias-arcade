// The evidence: 16 real people under the same sensor, and the folded method.
import { el, surface } from './kit.js';
import { drawBob } from './bob.js';
import { words } from './words.js';

const FAIR = 'Fair, but noisy', MILD = 'Typical lean', FIRM = 'Strong lean';
export async function buildProof(people, fold) {
  const [real, sim] = await Promise.all(['real-people', 'calibration'].map(n => fetch(`research/${n}.json`).then(r => r.json())));
  for (const p of real.people) {
    const d = el('figure'), s = surface(d, 'mini'), tripped = !!p.trippedAt;
    const draw = () => drawBob(s.g, { x: s.w / 2, y: s.h * 0.56, size: Math.min(s.w / 2.5, s.h / 2.9), ax: tripped ? 1 : 0.02, ay: 0 });
    s.onfit = draw; draw(); d.classList.toggle('fair', !tripped);
    d.append(el('figcaption', '', p.published.toFixed(1))); d.title = `One point lost felt like ${p.published} won. ${tripped ? `Tilted at bet ${p.trippedAt}.` : 'Never tilted.'}`; people.append(d);
  }
  const chart = el('div', 'chart'), key = el('p', 'key');
  for (const [k, t] of [['fair', FAIR], ['mild', MILD], ['firm', FIRM]]) key.append(el('span', k, t));
  for (const [id, r] of Object.entries(sim.games)) {
    const row = el('div', 'rowline'), bars = el('div', 'bars'); row.append(el('b', '', words[id].name), bars);
    for (const [k, v] of [['fair', r.worstFalseTrip], ['mild', r.typical.rate], ['firm', r.strong.rate]]) { const b = el('i', k); b.style.setProperty('--v', v); b.append(el('em', '', `${v < 0.1 ? (v * 100).toFixed(1) : Math.round(v * 100)}%`)); bars.append(b); }
    chart.append(row);
  }
  const list = (title, items) => { const s = el('section'); s.append(el('h4', '', title)); const u = el('ul'); for (const i of items) { const l = el('li'); if (Array.isArray(i)) { const a = el('a', '', i[0]); a.href = i[1]; l.append(a); } else l.textContent = i; u.append(l); } s.append(u); return s; };
  const c = el('section', 'wide'); c.append(el('h4', '', `How often each machine tilts: ${sim.players.toLocaleString('en')} simulated players of each kind`), chart, key);
  fold.append(
    c,
    list('The sensor', [
      'After every move it compares two stories: a fair but noisy player, and a leaning one.',
      'It tilts when the leaning story explains your moves 20 times better.',
      'Fair players come in styles: careless, cautious, always the same button. The bar shows the worst of them.',
      'Your twin is the best-fitting description of your moves, playing on its own.',
      'Everything runs in this page. Nothing you do is sent anywhere.',
    ]),
    list('The 16 people', [
      'They took or refused real 50/50 bets in a 2007 brain-scan study. The numbers show how many points of gain one point of loss weighed.',
      `The published middle value is 1.93. This sensor reads ${real.medianSensor.toFixed(2)} from the same choices.`,
      `It guessed ${Math.round(real.called * 100)}% of choices in advance. Always guessing each person’s usual answer gets ${Math.round(real.usual * 100)}%.`,
      `Half of those who tilted had done so by bet ${Math.ceil(real.medianTripMove)}.`,
    ]),
    list('What it can’t do', [
      'Only Double or Dust has been checked on real people. The other four are checked on simulated ones.',
      'A mild lean often slips through one short game. “It never tilted” is not a clean bill of health.',
      'A lean in a game may not show up in your job or your wallet.',
      'It is a toy for noticing, not a psychological test.',
    ]),
    list('Read more', [
      ['Tom, Fox, Trepel and Poldrack: loss aversion data', 'https://openneuro.org/datasets/ds000005'],
      ['Studer, Limbrick-Oldfield and Clark: gambler’s fallacy', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4515090'],
      ['Howe and others: ignoring base rates', 'https://dlab.sauder.ubc.ca/sjdm/journal/21/210928/jdm210928.html'],
      ['Enke: what you see is all there is', 'https://benjamin-enke.com/pdf/What_you_see.pdf'],
      ['Casselman: the legend of Abraham Wald', 'https://www.ams.org/samplings/feature-column/fc-2016-06'],
      ['Morewedge and others: one game can shrink a bias', 'https://www.hcii.cmu.edu/news/event/2015/09/debiasing-decisions-improved-decision-making-single-training-intervention'],
    ]),
  );
}
