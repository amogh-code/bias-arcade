// The keepsake: one picture of how you leaned on every machine you played.
import { games } from '../games/index.js';
import { drawBob } from './bob.js';
import { words } from './words.js';

const W = 1080, H = 1350, SKIN = { due: ['#ffd500', '#0c0c22'], dust: ['#e4003f', '#fff'], ping: ['#0a4a42', '#fff'], mimic: ['#ff8fc7', '#231436'], home: ['#7fe0b5', '#10208f'] };

export function makeCard(runs) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
  g.fillStyle = '#1b2fd0'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffd500'; g.font = '118px Shrikhand, serif'; g.textBaseline = 'middle'; g.fillText('How I lean', 60, 105);
  const top = 200, row = 212;
  games.forEach((game, i) => {
    const [back, ink] = SKIN[game.id], y = top + i * row, r = runs[game.id]?.blind, say = words[game.id], tilted = r?.tripped;
    g.fillStyle = back; g.fillRect(0, y, W, row + 1);
    g.fillStyle = ink; g.globalAlpha = r ? 1 : 0.45; g.font = '62px Shrikhand, serif'; g.fillText(say.name, 60, y + 72);
    g.font = '700 42px "Barlow Condensed", sans-serif'; g.fillText(!r ? 'Not played' : tilted ? say[r.side > 0 ? 'up' : 'down'].name : 'Hung straight', 62, y + 142);
    g.save(); g.beginPath(); g.rect(700, y, 380, row); g.clip(); drawBob(g, { x: 890, y: y + row * 0.56, size: 118, ax: r ? (tilted ? 1.02 : Math.min(0.8, r.lean)) * (r.side || 1) : 0, ay: 0, high: 6 }); g.restore(); g.globalAlpha = 1;
  });
  g.fillStyle = '#fff'; g.font = '700 34px "Barlow Condensed", sans-serif'; g.fillText('amogh-code.github.io/bias-arcade', 60, H - 44);
  return c;
}
export function saveCard(c) {
  c.toBlob(async blob => {
    const file = new File([blob], 'how-i-lean.png', { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
}
