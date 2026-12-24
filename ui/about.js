// Why: tick the quiz as often as you like. The weight doesn't care what you ticked.
import { paint, swing } from './live.js';

const $ = id => document.getElementById(id);
swing(paint('lean', 'fill'), { size: 0.34, tall: 0.26, at: 0.56, tell: hit => document.querySelector('.game').classList.toggle('hit', hit) });
for (const id of ['yes', 'no']) $(id).addEventListener('click', () => {
  for (const x of ['yes', 'no']) { $(x).classList.toggle('on', x === id); $(x).setAttribute('aria-pressed', x === id); }
  $('heard').textContent = id === 'no' ? 'Noted. Now watch the weight.' : 'Honest. But which way do you lean?';
});
