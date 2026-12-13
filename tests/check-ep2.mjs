// Episode 02 (ants) end-to-end checks. Same harness as tests/check.mjs: desktop Chromium 1400px,
// iPhone 13 (WebKit), Pixel 7 (Chromium), each with and without reduced motion.
// Usage: python3 -m http.server 18791 &  then  BASE=http://127.0.0.1:18791/ SHOTS=/tmp/shots node tests/check-ep2.mjs
import { chromium, webkit, devices } from '../tools/node_modules/playwright/index.mjs';
import { readFileSync, mkdirSync } from 'node:fs';
import { claimsProblems } from './claims.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:18791/';
const SHOTS = process.env.SHOTS || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const axeSrc = readFileSync(new URL('../tools/node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const RUNS = [
  { name: 'desktop-1400', engine: chromium, ctx: { viewport: { width: 1400, height: 900 } } },
  { name: 'iphone13-webkit', engine: webkit, ctx: { ...devices['iPhone 13'] } },
  { name: 'pixel7-chromium', engine: chromium, ctx: { ...devices['Pixel 7'] } },
];
const results = []; let failed = 0;
const ok = (run, what, cond, extra = '') => { results.push({ run, what, pass: !!cond, extra }); if (!cond) failed++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function axe(page) {
  await page.addScriptTag({ content: axeSrc });
  return page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
    return { violations: r.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, sample: v.nodes.slice(0, 2).map(n => n.target.join(' ')) })), passes: r.passes.length, incomplete: r.incomplete.length };
  });
}
const URL_EP = BASE + 'ants/';
for (const R of RUNS) {
  const browser = await R.engine.launch();
  for (const motion of ['no-preference', 'reduce']) {
    const ctx = await browser.newContext({ ...R.ctx, reducedMotion: motion });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    const tag = R.name + (motion === 'reduce' ? '/reduced' : '');
    const touch = !!R.ctx.hasTouch;
    const act = async (loc) => touch ? loc.tap() : loc.click();
    const shot = async (fn) => { const n0 = errors.length; await page.evaluate(() => { const t = document.querySelector('.tb'); if (t) t.style.visibility = 'hidden'; }); await fn(); await page.evaluate(() => { const t = document.querySelector('.tb'); if (t) t.style.visibility = ''; }); for (let i = errors.length - 1; i >= n0; i--) if (/Refused to apply a stylesheet/.test(errors[i])) errors.splice(i, 1); };

    await page.goto(BASE, { waitUntil: 'networkidle' });
    ok(tag, 'home: ep02 card link', await page.locator('a.ep__link[href="ants/"]').count() === 1);
    if (motion === 'no-preference') {
      const ctxA = await browser.newContext({ ...R.ctx, bypassCSP: true }); const pa = await ctxA.newPage();
      await pa.goto(BASE, { waitUntil: 'networkidle' }); const ah = await axe(pa);
      results.push({ run: tag, what: 'axe home', pass: ah.violations.length === 0, extra: JSON.stringify(ah.violations) }); if (ah.violations.length) failed++;
      await pa.goto(URL_EP, { waitUntil: 'networkidle' }); await pa.locator('#sim-ff').click(); await wait(200);
      const ae = await axe(pa);
      results.push({ run: tag, what: 'axe episode 02', pass: ae.violations.length === 0, extra: 'passes=' + ae.passes + ' incomplete=' + ae.incomplete + ' ' + JSON.stringify(ae.violations) }); if (ae.violations.length) failed++;
      await ctxA.close();
    }
    const ext = []; page.on('request', rq => { const u = rq.url(); if (!u.startsWith(BASE) && !u.startsWith('data:')) ext.push(u); });
    await page.goto(URL_EP, { waitUntil: 'networkidle' });
    ok(tag, 'hero is the exact opening question', (await page.textContent('h1')).replace(/\s+/g, ' ').trim() === 'I wonder why the ant seems to know the shape of the colony it\u2019s building.');
    ok(tag, 'emergence thesis visible', await page.locator('#thesis').isVisible() && (await page.textContent('#thesis')).includes('The ant doesn\u2019t know the nest'));
    const vw = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    ok(tag, 'no horizontal overflow', vw[0] <= vw[1] + 1, vw.join(' vs '));
    if (SHOTS && motion === 'no-preference') await shot(() => page.screenshot({ path: SHOTS + '/' + R.name + '-hero.png' }));

    // 1 loop
    await act(page.locator('#loop-next')); await act(page.locator('#loop-next'));
    ok(tag, 'loop: next ' + (touch ? 'tap' : 'click'), (await page.textContent('#loop-read')).startsWith('Step 2 of 5'));
    await page.focus('#loop-next'); await page.keyboard.press('Enter');
    ok(tag, 'loop: keyboard Enter', (await page.textContent('#loop-read')).startsWith('Step 3 of 5'));
    if (SHOTS && motion === 'no-preference') await shot(() => page.locator('#fig-loop').screenshot({ path: SHOTS + '/' + R.name + '-1-loop.png' }));

    // 2 sim
    await page.locator('#sim-cv').scrollIntoViewIfNeeded(); if (motion !== 'reduce') await page.waitForFunction(() => document.querySelector('#sim-play').getAttribute('aria-pressed') === 'true', null, { timeout: 4000 }).catch(() => {}); else await wait(800);
    const pressed = await page.getAttribute('#sim-play', 'aria-pressed');
    ok(tag, 'sim: ' + (motion === 'reduce' ? 'paused by default under reduced motion' : 'autoplays when visible'), motion === 'reduce' ? pressed === 'false' && (await page.textContent('#sim-t')) === '0' : pressed === 'true');
    if (motion === 'reduce') { await act(page.locator('#sim-play')); await wait(700); ok(tag, 'sim: play runs ticks', +(await page.textContent('#sim-t')).replace(/,/g, '') > 0); }
    await act(page.locator('#sim-reset'));
    ok(tag, 'sim: reset to 0 and paused', (await page.textContent('#sim-t')) === '0' && (await page.getAttribute('#sim-play', 'aria-pressed')) === 'false');
    await act(page.locator('#sim-ff'));
    const humid = +(await page.textContent('#sim-p'));
    ok(tag, 'sim: damp preset grows pillars (skip ahead)', humid >= 5, 'pillars=' + humid + ' :: ' + (await page.textContent('#sim-read')));
    if (SHOTS && motion === 'no-preference') await shot(() => page.locator('#fig-sim').screenshot({ path: SHOTS + '/' + R.name + '-2-sim.png' }));
    await act(page.locator('#sim-preset label').nth(2)); await act(page.locator('#sim-ff'));
    const none = +(await page.textContent('#sim-p'));
    ok(tag, 'sim: no-pheromone preset grows far fewer pillars', none < humid / 2, 'none=' + none + ' damp=' + humid);
    await page.focus('#sim-preset input[value="none"]'); await page.keyboard.press('ArrowLeft');
    ok(tag, 'sim: keyboard arrow switches preset', await page.locator('#sim-preset input[value="dry"]').isChecked() && (await page.inputValue('#sim-life')) === '30');
    await page.focus('#sim-n'); await page.keyboard.press('End');
    ok(tag, 'sim: keyboard End on ants slider', (await page.textContent('#sim-n-v')) === '400');
    await page.focus('#sim-play'); await page.keyboard.press('Space'); await wait(300);
    ok(tag, 'sim: keyboard Space toggles play', (await page.getAttribute('#sim-play', 'aria-pressed')) === 'true');
    await page.keyboard.press('Space');
    ok(tag, 'sim: live readout has text', (await page.textContent('#sim-read')).length > 20);

    // 4 tug
    await page.focus('#tug-n'); await page.keyboard.press('Home');
    const one = await page.textContent('#tug-read');
    await page.keyboard.press('End');
    const forty = await page.textContent('#tug-read');
    const sd = s => +s.match(/about ([\d.]+)/)[1];
    ok(tag, 'tug: pooling wobble shrinks with team size (keyboard)', sd(forty) < sd(one) / 3, sd(one) + ' -> ' + sd(forty));
    await act(page.locator('#tug-mode label').nth(1));
    ok(tag, 'tug: leader mode ' + (touch ? 'tap' : 'click'), (await page.textContent('#tug-read')).startsWith('Follow one leader, 40'));
    await act(page.locator('#tug-again'));
    if (SHOTS && motion === 'no-preference') await shot(async () => { await act(page.locator('#tug-mode label').nth(0)); await page.locator('#fig-tug').screenshot({ path: SHOTS + '/' + R.name + '-4-tug.png' }); });

    // 5 mound
    await act(page.locator('#mound-time label').nth(1));
    ok(tag, 'mound: night ' + (touch ? 'tap' : 'click'), (await page.textContent('#mound-read')).startsWith('Night'));
    await page.focus('#mound-time input[value="night"]'); await page.keyboard.press('ArrowLeft');
    ok(tag, 'mound: keyboard back to day', (await page.textContent('#mound-read')).startsWith('Day'));
    if (SHOTS && motion === 'no-preference') await shot(() => page.locator('#fig-mound').screenshot({ path: SHOTS + '/' + R.name + '-5-mound.png' }));

    ok(tag, 'controls with accessible names', await page.evaluate(() => [...document.querySelectorAll('main input, main button')].every(e => (e.labels && e.labels.length) || e.getAttribute('aria-label') || e.textContent.trim())));
    const broken = await page.evaluate(() => [...document.querySelectorAll('.fn a')].filter(a => !document.querySelector(a.getAttribute('href'))).length);
    ok(tag, 'every footnote target exists', broken === 0, 'broken=' + broken);
    const cp = await claimsProblems(page);
    ok(tag, 'claims: every numeric claim cited or R-marked; section questions are questions', cp.length === 0, cp.slice(0, 8).join(' | '));
    ok(tag, 'no requests to other origins', ext.length === 0, ext.slice(0, 3).join(' '));
    if (SHOTS && motion === 'reduce') await shot(() => page.screenshot({ path: SHOTS + '/' + R.name + '-fullpage.png', fullPage: true }).catch(e => console.log('fullpage shot skipped: ' + e.message.split('\n')[0])));
    ok(tag, 'console clean (no errors/warnings, incl. CSP)', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close();
}
for (const r of results) console.log((r.pass ? 'PASS' : 'FAIL') + '  [' + r.run + '] ' + r.what + (r.extra && (!r.pass || r.what.startsWith('axe')) ? '  ' + r.extra : ''));
console.log(failed ? failed + ' check(s) failed' : 'all checks passed');
process.exit(failed ? 1 : 0);
