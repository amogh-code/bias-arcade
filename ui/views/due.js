// DUE is a split-flap departure board with two tracks running up to the booth.
import { Asker, button, calm, el, tag, wait } from '../kit.js';

export function flap(cls = '') {
  const f = el('b', `flap ${cls}`), top = el('i', 'top'), low = el('i', 'low'), fold = el('i', 'fold');
  for (const p of [top, low, fold]) p.append(el('em'));
  f.append(top, low, fold);
  let now = '', kind = '';
  const put = (p, text, k) => { p.className = p.className.replace(/ k\S*/g, '') + (k ? ` k${k}` : ''); p.firstChild.textContent = text; };
  f.set = (text, k = '', ms = 170) => {
    text = String(text);
    if (text === now && k === kind) return;
    const was = now, wasKind = kind; now = text; kind = k;
    f.getAnimations({ subtree: true }).forEach(a => a.cancel());
    put(top, text, k);
    if (calm.matches || !ms) { put(low, text, k); fold.style.visibility = 'hidden'; return; }
    put(low, was, wasKind); put(fold, was, wasKind);
    fold.classList.remove('under'); fold.style.visibility = 'visible';
    fold.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-90deg)' }], { duration: ms * 0.45, easing: 'ease-in' }).onfinish = () => {
      put(fold, text, k); fold.classList.add('under');
      fold.animate([{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0)' }], { duration: ms * 0.75, easing: 'cubic-bezier(.3,1.9,.6,1)' }).onfinish = () => { put(low, text, k); fold.style.visibility = 'hidden'; };
    };
  };
  return f;
}

export function mount(root, { sound }) {
  const m = el('div', 'machine due'), board = el('div', 'board'), past = el('div', 'past'), yard = el('div', 'yard'), ask = new Asker();
  const cells = Array.from({ length: 9 }, () => flap()); past.append(...cells);
  const sides = [0, 1].map(i => {
    const col = el('div', `track t${i + 1}`), fare = el('div', 'fare'), a = flap('big'), b = flap('big'), key = button(String(i + 1), `platform p${i + 1}`), train = el('div', 'train');
    key.setAttribute('aria-label', `Platform ${i + 1}`);
    fare.append(a, b); col.append(train, fare, key); yard.append(col);
    key.addEventListener('click', () => ask.give(i));
    return { col, a, b, key, train };
  });
  board.append(past); m.append(board, yard); root.append(m);
  let line = [];
  const fares = (t, ms) => sides.forEach((s, i) => { const v = t ? String(t.fares[i]).padStart(2, ' ') : '  '; s.a.set(v[0], '', ms); s.b.set(v[1], '', ms); });
  const show = (list, ms) => { const pad = Array(9 - list.length).fill(null).concat(list); cells.forEach((c, i) => c.set(pad[i] === null ? '' : pad[i] + 1, pad[i] === null ? '' : pad[i] + 1, ms)); };
  const lock = on => sides.forEach(s => { s.key.disabled = on; });
  lock(true);
  return {
    el: m,
    async deal(t, signal) {
      fares(null); lock(true);
      for (const side of t.ran) { line = [...line, side].slice(-9); show(line, 150); sound.play('clack'); await wait(t.ran.length > 4 ? 130 : 190, signal); }
      line = t.past; show(line, 0);
      await wait(120, signal); fares(t); sound.play('clack');
      lock(false);
    },
    ask: signal => ask.wait(signal),
    press(choice) { sides[choice].key.sink(); ask.give(choice); },
    async settle(t, choice, o, signal) {
      lock(true); sound.play('press'); sides[choice].key.classList.add('mine');
      const s = sides[o.train];
      s.train.animate([{ transform: 'translate(-50%,130%)' }, { transform: 'translate(-50%,-6%)', offset: 0.5, easing: 'ease-in' }, { transform: 'translate(-50%,-150%)' }], { duration: calm.matches ? 1 : 900, easing: 'cubic-bezier(.2,.8,.3,1)' });
      await wait(330, signal);
      line = [...line, o.train].slice(-9); show(line, 150); sound.play(o.points ? 'win' : 'lose');
      await wait(430, signal);
      sides[choice].key.classList.remove('mine');
    },
    // Shows an old round again, with your pick and the better one marked.
    recall(t, choice, best) {
      line = t.past; show(line, 160); fares(t, 160); lock(true);
      const off = [tag(sides[choice].key, 'you', 'you')]; if (best !== null && best !== choice) off.push(tag(sides[best].key, 'better', 'better'));
      cells.forEach((c, i) => c.classList.toggle('lit', i >= 9 - t.run));
      return () => { off.forEach(f => f()); cells.forEach(c => c.classList.remove('lit')); };
    },
    twin(choice) { return tag(sides[choice].key, 'twin', 'twin'); },
    destroy() { m.remove(); },
  };
}
