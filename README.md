# Bias Arcade

Five small games with a tilt sensor for your thinking.

**Play: https://amogh-code.github.io/bias-arcade/**

![The hall](shots/hall.png)

A pinball table tilts when you shove it. These tilt when your moves lean the same wrong way again and again. There are no quiz questions: the sensor only sees what you do.

| Machine | You | It catches |
| --- | --- | --- |
| Due | pick a platform after a run of coin flips | gambler's fallacy, hot hand |
| Double or Dust | flip a coin or keep the points | loss aversion |
| Ping | count dots after a random number | anchoring |
| Mimic | decide who is a monster when the scanner beeps | ignoring base rates |
| Homecoming | armour planes that came back with holes | survivorship bias |
| Your Twin | play against a copy built from your own moves | all of the above |

## The sensor

Each game describes a player with a few numbers: one for the bias, the rest for harmless habits such as being noisy or liking one button. After every move the sensor compares two families of player, fair and biased, and tilts when the biased one explains your moves 20 times better. See `engine/tilt.js`.

**Simulated players** (`npm run calibrate`, 1,000 of each kind)

| Machine | Fair, worst style | Typical lean | Strong lean |
| --- | --- | --- | --- |
| Due | 4.9% | 57% | 97% |
| Double or Dust | 3.9% | 73% | 99.5% |
| Ping | 3.8% | 85% | 99.6% |
| Mimic | 1.3% | 67% | 92% |
| Homecoming | 2.5% | 61% | 99% |

**Real people** (`npm run real`). 3,942 bets by 16 people from Tom, Fox, Trepel and Poldrack (2007), [OpenNeuro ds000005](https://openneuro.org/datasets/ds000005), public domain. The published middle loss aversion is 1.93; the sensor reads 2.04 from the same choices. It tilted for 14 of 16, and guessed 89% of choices before seeing them, against 68% for always guessing each person's usual answer.

## Limits

- Only Double or Dust is checked on real people. The other four are checked on simulated ones.
- A mild lean often slips through one short game.
- Nobody has tested whether playing makes you think better.
- A lean in a game may not show up in real life. This is a toy for noticing, not a psychological test.

## Run it

```
npm start               # http://localhost:4173
npm test                # the rules and the sensor
node test/pages.mjs     # visits every page at six screen sizes (needs Playwright and npm start)
node tools/pictures.mjs # plays the games and retakes every screenshot
```

| Page | What it is |
| --- | --- |
| [Home](https://amogh-code.github.io/bias-arcade/) | what it is, in one screen |
| [The games](https://amogh-code.github.io/bias-arcade/product.html) | what you play and what you leave with |
| [Why](https://amogh-code.github.io/bias-arcade/about.html) | our take, and what it can't do |
| [Inside](https://amogh-code.github.io/bias-arcade/made.html) | how the sensor works, the checks, the trade-offs |
| [The arcade](https://amogh-code.github.io/bias-arcade/play.html) | the games themselves |

No build step and no libraries in the page. Rules (`games/`) are separate from drawing (`ui/`), so the simulated players play exactly the games you do.

MIT licence. Fonts: Shrikhand and Barlow Condensed, SIL Open Font License.
