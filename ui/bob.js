// The tilt sensor itself: a brass bob on a rod, hanging through a steel ring.
import { Weight, each, surface, clamp } from './kit.js';

// The brass weight on its own, hanging from 0, 0.
export function brass(g, r) {
  const cone = () => { g.beginPath(); g.moveTo(-r * 0.35, -r * 1.05); g.lineTo(r * 0.35, -r * 1.05); g.quadraticCurveTo(r * 1.1, -r * 0.7, r, 0); g.lineTo(0, r * 2.15); g.lineTo(-r, 0); g.quadraticCurveTo(-r * 1.1, -r * 0.7, -r * 0.35, -r * 1.05); g.closePath(); };
  cone(); g.fillStyle = '#f0b92b'; g.fill(); g.save(); g.clip();
  g.fillStyle = '#a86a10'; g.beginPath(); g.moveTo(r * 0.25, -r * 1.3); g.lineTo(r * 1.4, -r * 1.3); g.lineTo(r * 1.4, r * 2.4); g.lineTo(0, r * 2.2); g.closePath(); g.fill();
  g.fillStyle = '#fff3b0'; g.beginPath(); g.moveTo(-r * 0.62, -r * 0.75); g.lineTo(-r * 0.4, -r * 0.85); g.lineTo(-r * 0.12, r * 1.3); g.lineTo(-r * 0.28, r * 1.2); g.closePath(); g.fill();
  g.fillStyle = 'rgba(80,40,0,.35)'; g.fillRect(-r * 1.2, -r * 0.08, r * 2.4, r * 0.12); g.restore();
}

export function drawBob(g, { x, y, size, ax, ay, hot = 0, lid = 0, high = 2.6, ink = '#0a0a18' }) {
  // The rod hangs from far above, so the bob slides around the ring's middle.
  const R = size, bx = x + ax * R * 0.62, by = y + ay * R * 0.2, flat = 0.34, r = R * 0.3;
  g.save(); g.lineCap = 'round';
  const ring = half => {
    g.lineWidth = R * 0.13; g.strokeStyle = hot > 0.5 ? '#fff' : '#8b97a8'; g.beginPath(); g.ellipse(x, y, R, R * flat, 0, half ? 0 : Math.PI, half ? Math.PI : Math.PI * 2); g.stroke();
    g.lineWidth = R * 0.05; g.strokeStyle = hot > 0.5 ? '#ffe100' : '#e8eef5'; g.beginPath(); g.ellipse(x, y - R * 0.028, R, R * flat, 0, half ? 0.15 : Math.PI + 0.2, half ? Math.PI - 0.5 : Math.PI * 2 - 0.5); g.stroke();
  };
  ring(false);
  g.strokeStyle = '#3a4250'; g.lineWidth = R * 0.075; g.beginPath(); g.moveTo(x - ax * R * 0.12, y - R * high); g.lineTo(bx, by); g.stroke();
  g.strokeStyle = '#c9d3df'; g.lineWidth = R * 0.022; g.beginPath(); g.moveTo(x - ax * R * 0.12 - R * 0.015, y - R * high); g.lineTo(bx - R * 0.015, by); g.stroke();
  // Brass cone: a base, a shadow plane, a light edge.
  const lean = ax * 0.3;
  g.translate(bx, by); g.rotate(-lean);
  brass(g, r);
  g.restore();
  g.save(); g.lineCap = 'round'; ring(true); g.restore();
  if (lid > 0.01) { // a cover plate that slides over the ring while the game is blind
    g.save(); g.globalAlpha = clamp(lid * 2, 0, 1); g.translate(0, (1 - lid) * R * 1.4);
    g.fillStyle = ink; g.beginPath(); g.roundRect(x - R * 1.15, y - R * 0.95, R * 2.3, R * 1.9, R * 0.2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.28)'; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.arc(x + sx * R * 0.96, y + sy * R * 0.76, R * 0.055, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; g.font = `${R * 0.62}px Shrikhand, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('tilt', x, y + R * 0.02); g.restore();
  }
}

// A small sensor for the corner of a machine or a tile.
export function sensorDial(parent, { cls = 'dial', ink } = {}) {
  const s = surface(parent, cls), x = new Weight(0, { pull: 60, drag: 3.2 }), y = new Weight(0, { pull: 60, drag: 3.2 }), lid = new Weight(0, { pull: 120, drag: 15 });
  let side = 1, lean = 0, hot = 0, awake = false, gone = null;
  const draw = dt => {
    x.to = side * lean; x.step(dt); y.step(dt); lid.step(dt); hot = Math.max(0, hot - dt);
    s.g.clearRect(0, 0, s.w, s.h);
    const size = Math.min(s.w / 2.6, s.h / 2.9);
    drawBob(s.g, { x: s.w / 2, y: s.h * 0.55, size, ax: clamp(x.x, -1.15, 1.15), ay: y.x, hot: Math.sin(hot * 22) > 0 && hot ? 1 : 0, lid: lid.x, ink });
    if (Math.abs(x.v) + Math.abs(y.v) + Math.abs(lid.v) < 0.004 && Math.abs(x.x - x.to) < 0.003 && !hot && !s.fresh) { gone?.(); gone = null; awake = false; }
    s.fresh = false;
  };
  const wake = () => { if (!awake) { awake = true; gone = each(draw); } };
  s.onfit = wake; wake(); document.fonts?.ready.then(() => { s.fresh = true; wake(); });
  return {
    set(v, dir = 1, kick = 0) { lean = v; side = dir; x.v += dir * kick * 5; y.v += kick * (Math.random() < 0.5 ? -3 : 3); wake(); },
    cover(on) { lid.to = on ? 1 : 0; wake(); },
    jump(on) { lid.jump(on ? 1 : 0); wake(); },
    strike() { hot = 1.4; wake(); },
    destroy() { gone?.(); s.watch.disconnect(); s.c.remove(); },
  };
}
