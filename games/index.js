import due from './due.js';
import dust from './dust.js';
import ping from './ping.js';
import mimic from './mimic.js';
import home from './home.js';

export const games = [due, dust, ping, mimic, home];
export const byId = Object.fromEntries(games.map(g => [g.id, g]));

// Styles of fair player for calibration, and a typical biased one. The first number is the bias.
export const players = {
  due: { fair: { sharp: [0, 2, 0], typical: [0, 0.4, 0.2], careless: [0, 0.05, 0], oneButton: [0, 0, 1.8] }, typical: [-0.36, 0.25, 0], strong: [-0.7, 0.25, 0] },
  dust: { fair: { sharp: [0, 18, 0], typical: [0, 9, 0.05], careless: [0, 0.5, 0], cautious: [0, 9, 0.4] }, typical: [Math.log(1.9), 9, 0.05], strong: [Math.log(2.8), 9, 0.05] },
  ping: { fair: { sharp: [0, 0.1, -0.05, 1], typical: [0, 0.2, -0.2, 0.85], careless: [0, 0.45, -0.2, 0.7], lowGuesser: [0, 0.2, -0.55, 0.8] }, typical: [0.3, 0.2, -0.2, 0.85], strong: [0.5, 0.2, -0.2, 0.85] },
  mimic: { fair: { sharp: [0, 2.5, 0], typical: [0, 0.9, 0], careless: [0, 0.1, 0], strict: [0, 0.8, 1] }, typical: [0.8, 1.7, 0], strong: [1, 2, 0] },
  home: { fair: { sharp: [0, 9, 0], typical: [0, 3, 0], careless: [0, 0, 0], bigZones: [0, 1, 3] }, typical: [2.2, 0.5, 0.5], strong: [4, 0, 0] },
};
