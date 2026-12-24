// Takes every picture on the site by playing the real thing, at laptop and phone size.
// Run: npm start, then: node tools/pictures.mjs   (needs Playwright and Chrome)
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(process.env.PLAYWRIGHT ?? import.meta.url)('playwright');
const url = process.env.SITE ?? 'http://localhost:4173/', out = new URL('../', import.meta.url), only = process.argv[2]?.split(',');
const sizes = { '': { viewport: { width: 1280, height: 800 } }, '-p': { viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } };
const runs = { due: [-0.7, 0.25, 0], dust: [0.85, 6, 0], ping: [0.55, 0.19, -0.2, 0.8], mimic: [1, 2, 0], home: [4, 0, 0] };
const saved = JSON.stringify(Object.fromEntries(Object.entries(runs).map(([k, at]) => [k, { blind: { lean: 1, side: k === 'due' ? -1 : 1, tripped: true }, at }])));

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome' });
const press = page => page.waitForFunction(() => document.querySelectorAll('.stage .key:not(:disabled)').length > 1, null, { timeout: 40000 });
// Plays DUE like someone who always bets that a change is due.
const lean = async page => { for (let i = 0; i < 150; i++) { if (await page.$('.slammed')) return; if (await page.evaluate(() => { const k = [...document.querySelectorAll('.stage .key:not(:disabled)')], c = [...document.querySelectorAll('.past .flap')].map(x => (x.querySelector('.k1') ? 1 : 2)); if (k.length > 1) k[2 - c.at(-1)].click(); return !!document.querySelector('.slammed'); })) return; await page.waitForTimeout(120); } };
const scenes = {
  due: ['due', async p => { await press(p); await p.waitForTimeout(400); }],
  dust: ['dust', async p => { await press(p); await p.waitForTimeout(300); }],
  ping: ['ping', async p => { await p.waitForSelector('.ping[data-phase=flash]'); await p.waitForTimeout(350); }],
  mimic: ['mimic', async p => { await press(p); await p.waitForTimeout(250); }],
  home: ['home', async p => { await p.waitForFunction(() => document.querySelectorAll('.pad:not(:disabled)').length > 6); await p.waitForTimeout(1600); }],
  twin: ['twin', async p => { await p.waitForFunction(() => { const k = document.querySelectorAll('.stage .key:not(:disabled), .stage .pad:not(:disabled)'); if (!document.querySelector('.tag.twin') && k.length > 1) k[k.length - 1].click(); const g = document.querySelector('.ping[data-phase=dial] .glass'); if (g) { g.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })); document.querySelector('.log').click(); } return document.querySelector('.key .tag.twin, .pad .tag.twin'); }, null, { polling: 120, timeout: 60000 }); await p.waitForTimeout(300); }],
  slam: ['due', async p => { await lean(p); await p.waitForTimeout(850); }],
  caught: ['due', async p => { await lean(p); await p.waitForSelector('.reviewing', { timeout: 40000 }); await p.waitForTimeout(1300); }],
  // The trains cross the board fast, so wait for a moment without one.
  hall: ['hall', async p => { await p.waitForTimeout(3000); await p.waitForFunction(() => !document.getAnimations().some(a => /train|fold/.test(a.effect.target?.className)) && document.querySelectorAll('.fare .low em')[1]?.textContent.trim()); }],
};
await Promise.all(Object.entries(scenes).flatMap(([name, [hash, act]]) => Object.entries(sizes).map(async ([tail, size]) => {
  if (only && !only.includes(name)) return;
  const page = await (await browser.newContext(size)).newPage();
  if (name === 'twin') await page.addInitScript(r => localStorage.setItem('bias-arcade:runs', r), saved);
  await page.goto(`${url}play.html#${hash}`); await page.evaluate(() => { const s = document.createElement('style'); s.textContent = '#hear, .quit { outline: 0 !important }'; document.head.append(s); });
  await act(page); const png = (await page.screenshot()).toString('base64');
  const shrink = (type, wide) => page.evaluate(async ([png, type, wide]) => { const i = new Image(); i.src = `data:image/png;base64,${png}`; await i.decode(); const c = document.createElement('canvas'); c.width = wide; c.height = Math.round(i.height * wide / i.width); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL(type, 0.86).split(',')[1]; }, [png, type, wide]);
  writeFileSync(new URL(`pics/${name}${tail}.webp`, out), Buffer.from(await shrink('image/webp', tail ? 600 : 1280), 'base64'));
  await page.close(); console.log(name + tail);
}))).finally(() => browser.close());
