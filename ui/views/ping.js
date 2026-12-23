// PING is a sonar scope with a brass dial around its rim and a random number drum on top.
import { Asker, Weight, button, clamp, each, el, surface, tag, wait } from '../kit.js';
import { makeRng } from '../../engine/random.js';

const LO = Math.log(8), HI = Math.log(400), SWEEP = Math.PI * 1.7, FROM = Math.PI / 2 + (Math.PI * 2 - SWEEP) / 2;
const angle = n => FROM + SWEEP * (Math.log(n) - LO) / (HI - LO);

export function mount(root, { sound }) {
  const m = el('div', 'machine ping'), top = el('div', 'drumbox'), scope = el('div', 'scope'), keys = el('div', 'keys'), ask = new Asker(), first = new Asker();
  const reels = [0, 1, 2].map(() => { const r = el('b', 'reel'), strip = el('i'); for (let k = 0; k < 20; k++) strip.append(el('em', '', String(k % 10))); r.append(strip); top.append(r); r.strip = strip; r.turn = 0; return r; });
  const fewer = button('Fewer', 'fewer'), more = button('More', 'more'), log = button('Lock', 'log'); keys.append(fewer, log, more);
  m.append(top, scope, keys); root.append(m);
  const s = surface(scope, 'glass'); s.c.setAttribute('role', 'slider'); s.c.tabIndex = 0; s.c.setAttribute('aria-label', 'How many dots'); s.c.setAttribute('aria-valuemin', 8); s.c.setAttribute('aria-valuemax', 400);
  fewer.addEventListener('click', () => first.give(0)); more.addEventListener('click', () => first.give(1)); log.addEventListener('click', () => { if (value) ask.give(value); });
  let phase = 'rest', dots = [], glow = 0, value = 0, truth = 0, drum = 0, held = false; const needle = new Weight(FROM, { pull: 140, drag: 11 });
  const mode = p => { phase = p; m.dataset.phase = p; fewer.disabled = more.disabled = p !== 'compare'; log.disabled = p !== 'dial' || !value; };
  mode('rest');
  const set = v => { value = clamp(Math.round(v), 8, 400); needle.to = angle(value); log.disabled = phase !== 'dial'; s.c.setAttribute('aria-valuenow', value); };
  const grab = e => {
    if (phase !== 'dial') return;
    const b = s.c.getBoundingClientRect(); let a = Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2);
    while (a < FROM - (Math.PI * 2 - SWEEP) / 2) a += Math.PI * 2;
    const f = clamp((a - FROM) / SWEEP, 0, 1), was = value; set(Math.exp(LO + f * (HI - LO))); if (Math.abs(was - value) > value * 0.04) sound.play('clack');
  };
  s.c.addEventListener('pointerdown', e => { held = true; s.c.setPointerCapture(e.pointerId); grab(e); });
  s.c.addEventListener('pointermove', e => { if (held) grab(e); });
  for (const n of ['pointerup', 'pointercancel']) s.c.addEventListener(n, () => { held = false; });
  s.c.addEventListener('keydown', e => { const k = { ArrowUp: 1.04, ArrowRight: 1.04, ArrowDown: 1 / 1.04, ArrowLeft: 1 / 1.04 }[e.key]; if (k && phase === 'dial') { e.preventDefault(); const n = (value || 50) * k; set(k > 1 ? Math.max(value + 1, n) : Math.min((value || 50) - 1, n)); } else if (e.key === 'Enter' && value) ask.give(value); });

  const roll = n => { drum = n; const t = String(n).padStart(3, '0'); reels.forEach((r, i) => { const to = Number(t[i]) + 10; r.strip.style.transition = 'none'; r.strip.style.transform = `translateY(${-(Number(t[i]) % 10) * 5 + 0}%)`; r.strip.offsetHeight; r.strip.style.transition = ''; r.strip.style.transitionDelay = `${i * 70}ms`; r.strip.style.transform = `translateY(${-to * 5}%)`; }); top.setAttribute('aria-label', `Random number ${n}`); };
  const scatter = t => { const rng = makeRng(t.seed), list = []; let tries = 0; const gap = 1.25 / Math.sqrt(t.dots); while (list.length < t.dots) { const a = rng.between(0, Math.PI * 2), r = Math.sqrt(rng.next()) * 0.9, d = { x: Math.cos(a) * r, y: Math.sin(a) * r, s: rng.between(0.8, 1.25) }; if (tries++ > 6000 || list.every(q => Math.hypot(q.x - d.x, q.y - d.y) > gap * 0.72)) list.push(d); } return list; };
  let sweep = 0;
  const stop = each(dt => {
    needle.step(dt); sweep += dt * 2.6; glow = Math.max(phase === 'flash' || phase === 'reveal' ? 1 : 0, glow - dt * 1.6);
    const g = s.g, w = s.w, h = s.h, R = Math.min(w, h) / 2 * 0.985, r = R * 0.8; g.clearRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2);
    // Rim.
    g.fillStyle = '#c99a3a'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.fillStyle = '#7d5a17'; g.beginPath(); g.arc(R * 0.03, R * 0.03, R * 0.955, 0, 7); g.fill(); g.fillStyle = '#e8c06a'; g.beginPath(); g.arc(0, 0, R * 0.945, 0, 7); g.fill();
    g.fillStyle = '#3a2a08'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${R * 0.085}px "Barlow Condensed", sans-serif`;
    for (const n of [10, 20, 30, 50, 80, 120, 200, 300]) { const a = angle(n); g.fillText(n, Math.cos(a) * R * 0.875, Math.sin(a) * R * 0.875); }
    g.strokeStyle = '#3a2a08'; g.lineWidth = R * 0.008; for (let i = 0; i <= 40; i++) { const a = FROM + SWEEP * i / 40; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.925, Math.sin(a) * R * 0.925); g.lineTo(Math.cos(a) * R * 0.94, Math.sin(a) * R * 0.94); g.stroke(); }
    // Glass.
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#04211c'; g.fill(); g.save(); g.clip();
    g.strokeStyle = 'rgba(140,255,190,.16)'; g.lineWidth = 1; for (const k of [0.33, 0.66, 0.985]) { g.beginPath(); g.arc(0, 0, r * k, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke();
    if (phase !== 'dial') { const c = g.createConicGradient(sweep, 0, 0); c.addColorStop(0, 'rgba(150,255,190,0)'); c.addColorStop(0.8, 'rgba(150,255,190,0)'); c.addColorStop(1, 'rgba(170,255,200,.34)'); g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); }
    if (glow > 0.01) { const size = clamp(r * 0.36 / Math.sqrt(dots.length), 1.8, r * 0.035); g.globalAlpha = glow * 0.35; g.fillStyle = '#7dffb0'; g.beginPath(); for (const d of dots) { g.moveTo(d.x * r + size * 2, d.y * r); g.arc(d.x * r, d.y * r, size * 2 * d.s, 0, 7); } g.fill(); g.globalAlpha = glow; g.fillStyle = '#f2ffd9'; g.beginPath(); for (const d of dots) { g.moveTo(d.x * r + size, d.y * r); g.arc(d.x * r, d.y * r, size * d.s, 0, 7); } g.fill(); g.globalAlpha = 1; }
    g.restore();
    const hand = (a, color) => { g.save(); g.rotate(a); g.fillStyle = color; g.beginPath(); g.moveTo(r * 1.13, 0); g.lineTo(r * 0.93, -r * 0.05); g.lineTo(r * 0.93, r * 0.05); g.fill(); g.restore(); };
    if (value && (phase === 'dial' || phase === 'reveal')) hand(needle.x, '#fff');
    if (phase === 'reveal') hand(angle(truth), '#ffe100');
    g.fillStyle = '#fff'; g.textAlign = 'center';
    if (phase === 'dial') { g.font = `${r * 0.55}px Shrikhand, serif`; g.fillText(value || '?', 0, r * 0.04); if (!value) { g.fillStyle = 'rgba(255,255,255,.7)'; g.font = `700 ${r * 0.12}px "Barlow Condensed", sans-serif`; g.fillText('turn the rim', 0, r * 0.42); } }
    if (phase === 'reveal') { g.lineJoin = 'round'; g.strokeStyle = '#04211c'; g.lineWidth = r * 0.09; g.font = `${r * 0.5}px Shrikhand, serif`; g.strokeText(truth, 0, 0); g.fillStyle = '#ffe100'; g.fillText(truth, 0, 0); if (value) { g.font = `${r * 0.24}px Shrikhand, serif`; g.strokeText(value, 0, r * 0.42); g.fillStyle = '#fff'; g.fillText(value, 0, r * 0.42); } }
    g.restore();
  });
  let off = null;
  return {
    el: m,
    async deal(t, signal) {
      mode('rest'); value = 0; dots = scatter(t); truth = t.dots; glow = 0; roll(t.drum); sound.play('drum'); await wait(900, signal);
      mode('flash'); sound.play('ping'); await wait(850, signal); mode('compare');
    },
    async ask(signal) { if (phase === 'compare') { await first.wait(signal); sound.play('press'); mode('dial'); } return ask.wait(signal); },
    // A demo hand answers in two steps, like a person.
    press(choice) { if (phase === 'compare') { (choice > drum ? more : fewer).sink(); first.give(1); setTimeout(() => { set(choice); setTimeout(() => { log.sink(); ask.give(value); }, 650); }, 250); } },
    async settle(t, choice, o, signal) { set(choice); mode('reveal'); sound.play(o.points > 32 ? 'win' : 'lose'); await wait(1050, signal); mode('rest'); },
    recall(t, choice) { dots = scatter(t); truth = t.dots; set(choice); roll(t.drum); mode('reveal'); return () => mode('rest'); },
    twin(choice) { off?.(); off = tag(top, `twin ${choice}`, 'twin'); return off; },
    destroy() { stop(); s.watch.disconnect(); m.remove(); },
  };
}
