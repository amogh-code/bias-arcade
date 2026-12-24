// A crooked room. Hang the weight straight, then see which way the room pulled your eye.
import { calm, clamp, each, surface, Weight } from './kit.js';
import { brass } from './bob.js';

export function crooked(box, { say, done, again }) {
  const s = surface(box, 'room'), c = s.c, room = new Weight(0, { pull: 46, drag: 5 }), rod = new Weight(0, { pull: 190, drag: 13 });
  let side = Math.random() < 0.5 ? -1 : 1, told = false, held = null, mark = 0, stop = null, seen = false, moved = false;
  c.tabIndex = 0; c.setAttribute('role', 'slider'); c.setAttribute('aria-label', 'Angle of the hanging weight'); c.setAttribute('aria-valuemin', -45); c.setAttribute('aria-valuemax', 45);
  const rad = d => d * Math.PI / 180, long = () => Math.min(s.h * 0.62, s.w * 0.74), top = () => (s.h - long()) * 0.32;
  const turn = d => { if (told) return; rod.to = clamp(d, -45, 45); moved = true; done.disabled = false; c.setAttribute('aria-valuenow', rod.to.toFixed(1)); c.setAttribute('aria-valuetext', 'Weight moved'); wake(); };
  const at = e => { const b = c.getBoundingClientRect(); return Math.atan2(e.clientX - b.left - s.w / 2, Math.max(40, e.clientY - b.top - top())) * 180 / Math.PI; };
  c.addEventListener('pointerdown', e => { if (told) return; held = at(e) - rod.to; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (held !== null) turn(at(e) - held); });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { held = null; });
  // On a phone the page may scroll from anywhere except the weight itself.
  c.addEventListener('touchstart', e => { const b = c.getBoundingClientRect(), t = e.touches[0], a = rad(rod.x); if (Math.hypot(t.clientX - b.left - s.w / 2 - Math.sin(a) * long(), t.clientY - b.top - top() - Math.cos(a) * long()) < 90) e.preventDefault(); }, { passive: false });
  c.addEventListener('keydown', e => { const k = { ArrowLeft: -0.5, ArrowRight: 0.5 }[e.key]; if (k) { e.preventDefault(); turn(rod.to + k * (e.shiftKey ? 6 : 1)); } });

  function draw(dt) {
    room.step(dt); rod.step(dt); mark += ((told ? 1 : 0) - mark) * Math.min(1, dt * 7);
    const { g, w, h } = s, size = Math.min(w, h * 1.5) * 0.98; g.clearRect(0, 0, w, h); g.save();
    g.beginPath(); g.arc(w / 2, h / 2, Math.hypot(w, h), 0, 7); g.fillStyle = '#0c0c22'; g.fill();
    g.translate(w / 2, h / 2); g.rotate(rad(room.x)); const far = Math.hypot(w, h), step = Math.max(34, size / 11);
    for (let i = -Math.ceil(far / step); i < far / step; i++) { g.fillStyle = i % 2 ? '#e4003f' : '#c40036'; g.fillRect(i * step, -far, step + 1, far * 2); }
    g.fillStyle = '#12123a'; g.fillRect(-far, h * 0.47, far * 2, far); g.fillStyle = '#ffd500'; g.fillRect(-far, h * 0.45, far * 2, h * 0.025);
    const fw = size * 0.29, fh = Math.min(h * 0.43, size * 0.6); g.fillStyle = '#ffd500'; g.fillRect(-fw - 14, -fh - 14, fw * 2 + 28, fh * 2 + 28); g.fillStyle = '#1b2fd0'; g.fillRect(-fw, -fh, fw * 2, fh * 2);
    g.restore(); g.save(); g.translate(w / 2, top()); const L = long();
    if (mark > 0.02) { g.globalAlpha = mark; g.strokeStyle = '#ffd500'; g.lineWidth = 4; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, L * 1.18); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    g.rotate(-rad(rod.x)); g.strokeStyle = '#0a0a18'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, L); g.stroke(); g.strokeStyle = '#dfe7f2'; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.translate(0, L); brass(g, Math.min(38, h * 0.075)); g.restore();
    if (!s.fresh && Math.abs(room.v) + Math.abs(rod.v) < 0.01 && Math.abs(room.x - room.to) + Math.abs(rod.x - rod.to) < 0.01 && Math.abs(mark - (told ? 1 : 0)) < 0.01) { stop?.(); stop = null; } s.fresh = false;
  }
  function wake() { if (seen) stop ??= each(draw); }
  function start() { side = -side; told = moved = false; room.to = side * (13 + Math.random() * 4); if (calm.matches) room.x = room.to; rod.to = -side * (17 + Math.random() * 7); done.hidden = false; again.hidden = true; done.disabled = true; say.textContent = 'Drag the weight until it hangs straight down.'; c.setAttribute('aria-valuenow', rod.to.toFixed(1)); wake(); }
  done.addEventListener('click', () => {
    if (!moved) return; told = true; const off = rod.to, size = Math.abs(off), lean = side * off < 0; room.to = 0; // the room's wall leans by `side`, clockwise; the rod by `off`, anticlockwise
    say.textContent = size < 0.6 ? 'Dead straight. The room didn’t get you.' : `${size.toFixed(1)}° off, ${lean ? 'the way the room leaned' : 'against the room'}.`;
    done.hidden = true; again.hidden = false; again.focus({ preventScroll: true }); wake();
  });
  again.addEventListener('click', () => { start(); c.focus({ preventScroll: true }); });
  s.onfit = () => { s.fresh = true; draw(0); }; new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; if (seen) wake(); else { stop?.(); stop = null; } }).observe(c); start();
  return { get off() { return rod.to; }, get lean() { return room.to; } };
}
