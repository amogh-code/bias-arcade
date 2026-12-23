// MIMIC is drawn in chunky pixels, 128 by 96, as a spaceport door with a scanner arch.
import { Asker, Weight, button, clamp, each, el, surface, tag, wait } from '../kit.js';
import { makeRng } from '../../engine/random.js';

const W = 128, H = 96, FLOOR = 82;
const SKIN = ['#ffd7a8', '#c98a5a', '#8a5636', '#f2b38a', '#a7d8ff'], HAIR = ['#2b1b3d', '#ffe100', '#e4003f', '#ffffff', '#1b7f5a', '#3b2bd0'], COAT = ['#1b2fd0', '#e4003f', '#0c8f7a', '#ffd500', '#5a2a8a', '#ffffff'];

function person(seed) {
  const r = makeRng(seed);
  return { skin: r.pick(SKIN), hair: r.pick(HAIR), coat: r.pick(COAT), trim: r.pick(COAT), style: r.whole(0, 4), wide: r.whole(0, 2), hat: r.chance(0.3), glasses: r.chance(0.3), bag: r.chance(0.4) };
}

export function mount(root, { sound }) {
  const m = el('div', 'machine mimic'), tube = el('div', 'tube'), keys = el('div', 'keys'), ask = new Asker(); m.append(tube, keys); root.append(m);
  const s = surface(tube, 'pixels'), small = document.createElement('canvas'); small.width = W; small.height = H; const p = small.getContext('2d');
  const inn = button('Let in', 'in'), out = button('Throw out', 'out'); keys.append(inn, out);
  inn.addEventListener('click', () => ask.give(0)); out.addEventListener('click', () => ask.give(1));
  const lock = on => { inn.disabled = out.disabled = on; }; lock(true);
  let trial = null, who = null, crewed = -1, crew = [], x = new Weight(-14, { pull: 60, drag: 13 }), fall = 0, vy = 0, lamp = null, bared = false, act = 'walk', hatch = new Weight(0, { pull: 200, drag: 14 }), door = new Weight(0, { pull: 160, drag: 12 }), puff = [];
  const box = (c, a, b, w, h) => { p.fillStyle = c; p.fillRect(Math.round(a), Math.round(b), w, h); };

  function body(px, py, t) {
    const q = who, walk = act === 'walk' && Math.abs(x.v) > 4, step = walk ? Math.floor(t * 9) % 2 : 0, bob = walk ? step : 0; px = Math.round(px); py = Math.round(py) - bob;
    const w = 14 + q.wide * 2, l = px - w / 2;
    box('#231436', l + 2, py - 8, 4, 8 + bob - step * 2); box('#231436', l + w - 6, py - 8, 4, 8 + bob - (step ? 0 : walk ? 2 : 0));
    box(q.coat, l, py - 27, w, 20); box(q.trim, px - 1, py - 27, 2, 20); box(q.coat, l - 3, py - 25, 3, 12); box(q.coat, l + w, py - 25, 3, 12); box(q.skin, l - 3, py - 13, 3, 3); box(q.skin, l + w, py - 13, 3, 3);
    if (q.bag) { box('#231436', l + w + 1, py - 10, 8, 7); box('#ffd500', l + w + 4, py - 8, 2, 2); }
    if (!bared) {
      box(q.skin, px - 7, py - 42, 14, 15);
      box('#231436', px - 4, py - 36, 2, 3); box('#231436', px + 2, py - 36, 2, 3); box('#b0485a', px - 2, py - 30, 4, 1);
      if (q.glasses) { p.strokeStyle = '#231436'; box('#231436', px - 6, py - 37, 5, 1); box('#231436', px + 1, py - 37, 5, 1); box('#231436', px - 6, py - 33, 5, 1); box('#231436', px + 1, py - 33, 5, 1); }
      if (q.hat) { box(q.trim, px - 9, py - 43, 18, 2); box(q.trim, px - 6, py - 50, 12, 7); }
      else { box(q.hair, px - 8, py - 45, 16, 5); if (q.style > 1) { box(q.hair, px - 9, py - 43, 3, q.style * 3 + 3); box(q.hair, px + 6, py - 43, 3, q.style * 3 + 3); } if (q.style === 1) box(q.hair, px - 2, py - 49, 4, 5); }
    } else { // what was really in the coat
      const g = '#59e08a', d = '#1c8a55'; box(g, px - 11, py - 48, 22, 22); box(d, px + 5, py - 48, 6, 22);
      box(g, px - 14, py - 54, 4, 9); box(d, px + 10, py - 54, 4, 9);
      for (const [a, b, z] of [[-8, -44, 5], [3, -45, 5], [-2, -40, 4]]) { box('#fff', px + a, py + b, z, z); box('#231436', px + a + 1 + (Math.floor(t * 3) % 2), py + b + 1, 2, 2); }
      box('#231436', px - 9, py - 34, 18, 7); for (let i = 0; i < 5; i++) { box('#fff', px - 9 + i * 4, py - 34, 2, 3); box('#fff', px - 7 + i * 4, py - 30, 2, 3); }
      box(g, l - 9, py - 24, 7, 3); box(g, l + w + 2, py - 24, 7, 3); box(g, l - 11, py - 28, 3, 6); box(g, l + w + 8, py - 28, 3, 6);
    }
  }
  const stop = each((dt, t) => {
    x.step(dt); hatch.step(dt); door.step(dt); if (act === 'fall') { vy += 330 * dt; fall += vy * dt; }
    // Room.
    box('#5b2b8c', 0, 0, W, H); box('#6d38a3', 0, 26, W, 22); for (let i = 0; i < 6; i++) box('#5b2b8c', i * 24 - 2, 26, 2, 56);
    box('#ffb3d9', 0, FLOOR, W, 14); box('#e878b4', 0, FLOOR, W, 2); for (let i = 0; i < 9; i++) box('#e878b4', i * 16 - 6, FLOOR + 6, 9, 1);
    // Ship manifest: everyone aboard, monsters in green.
    box('#231436', 3, 3, W - 6, 21);
    crew.forEach((mon, i) => { const a = 8 + (i % 10) * 11.4, b = 5 + Math.floor(i / 10) * 9; if (mon) { box('#59e08a', a, b + 1, 7, 6); box('#59e08a', a - 1, b, 2, 2); box('#59e08a', a + 6, b, 2, 2); box('#231436', a + 1, b + 3, 2, 2); box('#231436', a + 4, b + 3, 2, 2); } else { box('#ffd7a8', a + 1, b + 1, 5, 6); box('#a8763f', a + 1, b, 5, 2); } });
    // Door on the right, hatch in the floor.
    box('#231436', 106, 40, 22, 42); const open = Math.round(clamp(door.x, 0, 1.1) * 19); box('#ffe9a8', 108, 42, 20, 40); box('#1bb8a0', 108, 42 - open * 2, 20, Math.max(0, 40)); box('#5b2b8c', 104, 24, 24, 16); box('#6d38a3', 104, 26, 24, 14); box('#231436', 106, 40, 22, 2);
    if (who) { p.save(); if (act === 'fall') { p.beginPath(); p.rect(0, 0, W, FLOOR + 3); p.clip(); } body(x.x, FLOOR + 3 + fall, t); p.restore(); }
    const gap = Math.round(clamp(hatch.x, 0, 1) * 15); if (gap) { box('#231436', 62 - gap, FLOOR + 2, gap * 2, 5); }
    // Scanner arch with its lamp and a row of ten: how often it is right.
    const hot = lamp === 'beep', cool = lamp === 'clear', blink = Math.floor(t * 7) % 2;
    box('#d9dff2', 38, 32, 5, 50); box('#8f9ac4', 41, 32, 2, 50); box('#d9dff2', 81, 32, 5, 50); box('#8f9ac4', 84, 32, 2, 50); box('#d9dff2', 38, 27, 48, 8); box('#8f9ac4', 38, 33, 48, 2);
    if (trial) for (let i = 0; i < 10; i++) box(i < trial.right ? '#ffe100' : '#5f6890', 43 + i * 4, 29, 3, 3);
    if (hot) { box(blink ? '#ff2b4a' : '#a10f2c', 90, 46, 11, 13); box('#fff', 94, 48, 3, 5); box('#fff', 94, 55, 3, 2); } else if (cool) { box('#1c8a55', 90, 46, 11, 13); box('#fff', 92, 52, 2, 2); box('#fff', 94, 54, 2, 2); box('#fff', 96, 51, 2, 3); box('#fff', 98, 49, 2, 2); } else box('#3f1f63', 90, 46, 11, 13);
    if (act === 'scan') { p.globalAlpha = 0.5; box('#ffe100', 43, 36 + (Math.floor(t * 60) % 44), 38, 2); p.globalAlpha = 1; }
    puff = puff.filter(q => (q.life -= dt) > 0); for (const q of puff) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 90 * dt; box(q.c, q.x, q.y, 2, 2); }
    // To the screen, with a faint raster.
    const g = s.g; g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, s.w, s.h); g.fillStyle = 'rgba(35,20,54,.13)'; const line = s.h / H; for (let i = 0; i < H; i++) g.fillRect(0, i * line + line * 0.68, s.w, line * 0.32);
  });
  const burst = c => { for (let i = 0; i < 22; i++) puff.push({ x: x.x, y: 55, vx: (Math.random() - 0.5) * 110, vy: -Math.random() * 70, life: 0.7, c }); };
  const board = t => { if (t.ship !== crewed || crew.length !== 20 || crew.filter(Boolean).length !== t.crew) { crewed = t.ship; const r = makeRng(t.crew * 31 + t.ship); crew = r.shuffle(Array.from({ length: 20 }, (_, i) => i < t.crew)); } };
  return {
    el: m,
    async deal(t, signal) {
      trial = t; board(t); who = person(t.face); bared = false; lamp = null; act = 'walk'; fall = 0; vy = 0; hatch.to = 0; door.to = 0; x.x = -14; x.v = 0; x.to = 62;
      await wait(520, signal); act = 'scan'; await wait(260, signal); lamp = t.beep ? 'beep' : 'clear'; act = 'stand'; sound.play(t.beep ? 'beep' : 'clear'); lock(false);
    },
    ask: signal => ask.wait(signal),
    press(choice) { (choice ? out : inn).sink(); ask.give(choice); },
    async settle(t, choice, o, signal) {
      lock(true); sound.play('press'); lamp = null;
      if (choice) { hatch.to = 1; act = 'fall'; vy = -60; if (t.monster) { bared = true; burst('#59e08a'); } sound.play('drop'); await wait(180, signal); sound.play(o.points > 0 ? 'win' : 'lose'); await wait(460, signal); } else { act = 'walk'; door.to = 1; x.to = 146; await wait(300, signal); if (t.monster) { bared = true; burst('#59e08a'); } sound.play(o.points > 0 ? 'win' : 'lose'); await wait(470, signal); }
    },
    recall(t, choice, best) {
      trial = t; board(t); who = person(t.face); bared = false; act = 'stand'; fall = 0; hatch.jump(0); door.jump(0); x.jump(62); lamp = t.beep ? 'beep' : 'clear'; lock(true); const k = [inn, out];
      const off = [tag(k[choice], 'you', 'you')]; if (best !== null && best !== choice) off.push(tag(k[best], 'better', 'better')); return () => off.forEach(f => f());
    },
    twin(choice) { return tag([inn, out][choice], 'twin', 'twin'); },
    destroy() { stop(); s.watch.disconnect(); m.remove(); },
  };
}
