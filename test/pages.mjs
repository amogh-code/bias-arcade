// Uses every page the way a first visitor would, on six screens: mouse, real touch events and keyboard.
// Run: npm start, then: node test/pages.mjs [width,width]   (needs Playwright and Chrome). SITE=https://… checks the live site.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.PLAYWRIGHT ?? import.meta.url)('playwright');
const url = process.env.SITE ?? 'http://localhost:4173/', only = process.argv[2]?.split(',');
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', ...(process.env.SITE && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}) });
const pages = ['', 'product.html', 'about.html', 'made.html'], sizes = [[1440, 900], [1280, 680], [820, 1180, 1], [390, 844, 1], [360, 640, 1], [320, 568, 1]];

async function visit([w, h, touch]) {
  const cx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch }), p = await cx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  if (process.env.SIGN) await p.route('**/signature.js', r => r.fulfill({ contentType: 'text/javascript', path: process.env.SIGN }));
  const cdp = await cx.newCDPSession(p), go = async u => { await p.goto(url + u); await p.waitForTimeout(700); }, show = q => p.evaluate(q => document.querySelector(q).scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }), q), phone = w < 900;
  for (const u of pages) {
    await go(u); const say = m => `${w}x${h} /${u} ${m}`;
    assert.equal(await p.locator('h1').count(), 1, say('one h1')); assert.equal(await p.locator('.lanes a[aria-current]').count(), 1, say('no current page'));
    assert.ok(await p.evaluate(() => [...document.querySelectorAll('a[href="play.html"]')].some(a => { const b = a.getBoundingClientRect(); return b.width && b.top >= -8 && b.bottom <= innerHeight && getComputedStyle(a).visibility === 'visible'; })), say('no Start in sight'));
    // Nothing of ours under the signature at the top of the page.
    const under = await p.evaluate(() => [...document.querySelectorAll('main :is(p,h1,h2,li,button,a,small)')].filter(e => { const r = document.createRange(); r.selectNodeContents(e); const b = (e.matches('a,button') ? e : r).getBoundingClientRect(); return b.width && b.left < Math.min(230, innerWidth * 0.62) && b.right > 10 && b.bottom > innerHeight - 74 && b.top < innerHeight - 4 && !e.closest('.panes') && getComputedStyle(e).visibility === 'visible'; }).map(e => e.textContent.trim().slice(0, 30)));
    assert.deepEqual(under, [], say('sits under the signature'));
    const missing = await p.evaluate(async () => { const out = []; for (const i of document.images) { i.loading = 'eager'; try { await i.decode(); } catch { out.push(i.src); } if (!i.hasAttribute('alt')) out.push(`no alt ${i.src}`); } return out; }); assert.deepEqual(missing, [], say('pictures'));
    await p.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; }); await p.waitForTimeout(200);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth) <= w, say('runs off the side'));
    const bad = await p.evaluate(async touch => { const out = []; for (const e of document.querySelectorAll('main a, main button, summary')) { if (e.disabled || e.hidden || e.closest('[inert]') || !e.getClientRects().length || getComputedStyle(e).visibility !== 'visible') continue; e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); await new Promise(r => setTimeout(r, 40)); const b = e.getBoundingClientRect(), t = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); if (!e.contains(t)) out.push(`${e.textContent.trim().slice(0, 24)} covered by ${t?.className}`); if (touch && b.height < 44) out.push(`${e.textContent.trim().slice(0, 24)} only ${b.height} high`); } return out; }, !!touch); assert.deepEqual(bad, [], say('controls'));
  }
  // The guess on Home.
  await go(''); await show('#picks'); await p.locator('[data-pick="2"]').click(); assert.match(await p.textContent('#why'), /still 50:50/);
  // Getting around.
  if (phone) { await p.locator('#menu').click(); await p.waitForTimeout(500); await p.screenshot({ path: `/tmp/menu-${w}.png` }); await p.locator('.lanes a').nth(2).click(); } else await p.locator('.lanes a').nth(2).click();
  await p.waitForURL('**/about.html'); await p.waitForTimeout(400); await p.locator('#no').click(); assert.match(await p.textContent('#heard'), /weight/);
  // The crooked room: by hand, then by keyboard.
  await go('product.html'); const box = await p.locator('.room').boundingBox(), long = Math.min(box.height * 0.62, box.width * 0.74), top = (box.height - long) * 0.32, start = Number(await p.getAttribute('.room', 'aria-valuenow'));
  const spot = d => [box.x + box.width / 2 + Math.sin(d * Math.PI / 180) * long, box.y + top + Math.cos(d * Math.PI / 180) * long]; assert.ok(await p.locator('#done').isDisabled());
  if (touch) { const f = (type, a) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: a ? [{ x: a[0], y: a[1] }] : [] }); await p.waitForTimeout(700); await f('touchStart', spot(start)); for (let i = 1; i <= 12; i++) { await f('touchMove', spot(start + (2 - start) * i / 12)); await p.waitForTimeout(16); } await f('touchEnd'); } else { await p.waitForTimeout(700); await p.mouse.move(...spot(start)); await p.mouse.down(); await p.mouse.move(...spot(2), { steps: 12 }); await p.mouse.up(); }
  const now = Number(await p.getAttribute('.room', 'aria-valuenow')); assert.ok(Math.abs(now - 2) < 1.6, `${w}: the weight went to ${now}`); await p.locator('#done').click(); assert.match(await p.textContent('#off'), /° off|straight/); await p.waitForTimeout(700); await p.screenshot({ path: `/tmp/room-${w}.png` });
  await p.locator('#redo').click(); await p.locator('.room').focus(); await p.keyboard.press('ArrowLeft'); assert.ok(await p.locator('#done').isEnabled());
  // Pictures that change, and a game that opens where it says.
  await show('#film li:nth-child(3) button'); await p.locator('#film li:nth-child(3) button').click(); assert.ok(await p.evaluate(() => document.querySelector('#film li:nth-child(3)').classList.contains('on')));
  await show('#rack a:nth-child(2)'); await p.locator('#rack a:nth-child(2)').click(); await p.waitForSelector('.play.dust'); await p.goBack(); await p.waitForURL('**/product.html');
  // The live sensor.
  await go('made.html'); assert.match(await p.textContent('#took'), /moves read in \d+ ms/); await p.locator('.send-fair').click(); await p.locator('.chip.ping').click(); await p.waitForTimeout(3000); assert.match(await p.textContent('#count'), /^\d+ of 20/); assert.equal(await p.locator('.rowline').count(), 5); assert.equal(await p.locator('#people figure').count(), 16);
  // Old links, and Enter on a laptop.
  await p.goto(`${url}how.html#limits`); await p.waitForURL('**/about.html#limits'); await p.goto(`${url}how.html`); await p.waitForURL('**/made.html');
  if (!touch) { await go('about.html'); await p.keyboard.press('Enter'); await p.waitForURL('**/play.html'); }
  assert.deepEqual(errors, []); console.log('ok', w, h); await cx.close();
}
await Promise.all(sizes.filter(s => !only || only.includes(String(s[0]))).map(s => visit(s).catch(e => { console.log('FAIL', s[0], e.message.slice(0, 700)); process.exitCode = 1; })));
await browser.close();
