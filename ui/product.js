// The games: a crooked room to try, three real screenshots, and a door into every machine.
import { crooked } from './straight.js';
import { exampleCard } from './live.js';

const $ = id => document.getElementById(id);
export const room = crooked($('room'), { say: $('off'), done: $('done'), again: $('redo') });
exampleCard($('card'));

// On a laptop, pointing at a step brings its picture up. On a phone the steps are a rail.
const steps = [...$('film').querySelectorAll('li')], show = li => steps.forEach(x => { x.classList.toggle('on', x === li); x.querySelector('button').setAttribute('aria-pressed', x === li); });
for (const li of steps) { const b = li.querySelector('button'); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(li); }); b.addEventListener('focus', () => show(li)); b.addEventListener('click', () => { show(li); if (matchMedia('(max-width:899px)').matches) li.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }); }
show(steps[0]);
