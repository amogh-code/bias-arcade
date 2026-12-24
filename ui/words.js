// Every word a machine says. `up` and `down` are the two ways a sensor can swing.
export const words = {
  due: {
    name: 'Due', ask: 'A fair coin picks the platform. Guess it right to win its number.', rule: 'The coin has no memory. Take the bigger number.',
    down: { say: 'You bet on “due”.', name: 'Gambler’s fallacy' }, up: { say: 'You rode the streak.', name: 'Hot hand fallacy' },
  },
  dust: {
    name: 'Double or Dust', ask: 'Heads wins the top number, tails the bottom. Flip or keep?', rule: 'Flip when the win is bigger than the loss.',
    up: { say: 'Losing scared you off.', name: 'Loss aversion' }, down: { say: 'You flipped too much.', name: 'Risk chasing' },
  },
  ping: {
    name: 'Ping', ask: 'The top number is random. More dots than that, or fewer?', rule: 'Cover the top number. Trust the dots.',
    up: { say: 'The top number pulled you.', name: 'Anchoring' }, down: { say: '', name: '' },
  },
  mimic: {
    name: 'Mimic', ask: 'Throw out monsters. Green faces: how many are aboard. Lit bulbs: how often the scanner is right.', rule: 'Count the monsters first. Then hear the beep.',
    up: { say: 'You trusted the beep.', name: 'Base-rate neglect' }, down: { say: 'You ignored the beep.', name: 'Conservatism' },
  },
  home: {
    name: 'Homecoming', ask: 'These planes came back. Hits land evenly all over. Bolt on three plates.', rule: 'Armour the clean spots. Those planes never came back.',
    up: { say: 'You patched the holes.', name: 'Survivorship bias' }, down: { say: '', name: '' },
  },
};
export const mounts = {
  due: () => import('./views/due.js'), dust: () => import('./views/dust.js'), ping: () => import('./views/ping.js'), mimic: () => import('./views/mimic.js'), home: () => import('./views/home.js'),
};
