// A simulated person with the bias plays a machine, over and over, until stopped.
import { makeRng } from '../engine/random.js';
import { Sensor } from '../engine/tilt.js';
import { players } from '../games/index.js';
import { Stop, wait } from './kit.js';
import { hush } from './sound.js';

export async function demo(game, mount, stage, signal, { begin, move, tilt, rounds = Infinity } = {}) {
  const view = mount(stage, { sound: hush }); let seed = Math.floor(Math.random() * 1e9), left = rounds;
  try {
    while (left > 0) {
      const rng = makeRng(seed++), table = game.start(rng), sensor = new Sensor(game.model); begin?.();
      for (let i = 0; i < game.rounds && left-- > 0; i++) {
        const trial = game.deal(table, rng), choice = game.act(trial, players[game.id].strong, rng);
        await view.deal(trial, signal); const answer = view.ask(signal); answer.catch(() => {}); await wait(700, signal); view.press(choice); await answer;
        const o = game.settle(table, trial, choice, rng), r = sensor.move(trial, choice);
        await view.settle(trial, choice, o, signal); move?.(r);
        if (r.tripped) { await tilt?.(); break; }
      }
    }
  } catch (e) { if (!(e instanceof Stop)) throw e; } finally { view.destroy(); }
}
