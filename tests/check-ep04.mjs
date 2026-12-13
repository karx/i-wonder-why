// Episode 04 checks: desktop Chromium 1400px, iPhone 13 (WebKit), Pixel 7 (Chromium), with and without reduced motion.
// axe-core, touch + keyboard on both interactives, clean console, no overflow, footnotes, claims rule.
// Usage: python3 -m http.server 18794 --bind 127.0.0.1 &   then   BASE=http://127.0.0.1:18794/ SHOTS=/tmp/ep4 node tests/check-ep04.mjs
import { chromium, webkit, devices } from '../tools/node_modules/playwright/index.mjs';
import { readFileSync, mkdirSync } from 'node:fs';
import { claimsProblems } from './claims.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:18794/';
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
  return page.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }); return { violations: r.violations.map(v => ({ id: v.id, n: v.nodes.length, sample: v.nodes.slice(0, 2).map(n => n.target.join(' ')) })), passes: r.passes.length }; });
}
for (const R of RUNS) {
  const browser = await R.engine.launch();
  for (const motion of ['no-preference', 'reduce']) {
    const tag = R.name + (motion === 'reduce' ? '/reduced' : '');
    const touch = !!R.ctx.hasTouch;
    if (motion === 'no-preference') {
      const ca = await browser.newContext({ ...R.ctx, bypassCSP: true }); const pa = await ca.newPage();
      await pa.goto(BASE, { waitUntil: 'networkidle' }); const ah = await axe(pa);
      ok(tag, 'axe home', ah.violations.length === 0, JSON.stringify(ah.violations));
      if (SHOTS) await pa.screenshot({ path: SHOTS + '/' + R.name + '-home.png' });
      await pa.goto(BASE + 'crowds/', { waitUntil: 'networkidle' });
      await pa.locator('#fig-net').scrollIntoViewIfNeeded(); await wait(1500);
      const ae = await axe(pa); ok(tag, 'axe episode 04', ae.violations.length === 0, 'passes=' + ae.passes + ' ' + JSON.stringify(ae.violations));
      await ca.close();
    }
    const ctx = await browser.newContext({ ...R.ctx, reducedMotion: motion });
    const page = await ctx.newPage(); const errors = [];
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    page.on('request', q => { const u = q.url(); if (!u.startsWith(BASE) && !u.startsWith('data:')) errors.push('external request: ' + u); });
    const act = async (loc) => touch ? loc.tap() : loc.click();
    const shot = async (fn) => { const n0 = errors.length; await page.evaluate(() => { document.querySelector('.tb').style.visibility = 'hidden'; }); await fn(); await page.evaluate(() => { document.querySelector('.tb').style.visibility = ''; }); for (let i = errors.length - 1; i >= n0; i--) if (/Refused to apply a stylesheet/.test(errors[i])) errors.splice(i, 1); };
    await page.goto(BASE, { waitUntil: 'networkidle' });
    ok(tag, 'home: ep04 card', await page.locator('a.ep__link[href="crowds/"]').count() === 1);
    await page.goto(BASE + 'crowds/', { waitUntil: 'networkidle' });
    const vw = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    ok(tag, 'no horizontal overflow', vw[0] <= vw[1] + 1, vw.join(' vs '));
    ok(tag, 'hero is the exact opening question', (await page.textContent('h1')).replace(/\s+/g, ' ').trim() === 'I wonder why people behave completely differently in a group than they do alone.');
    ok(tag, 'emergence thesis visible', await page.locator('.thesis').isVisible());
    if (SHOTS && motion === 'no-preference') await shot(() => page.screenshot({ path: SHOTS + '/' + R.name + '-hero.png' }));

    // 1 · cascade line
    const l0 = await page.textContent('#ln-read');
    ok(tag, 'line: 20 people rendered', await page.locator('#ln-row li').count() === 20);
    await act(page.locator('#ln-new'));
    ok(tag, 'line: new line by ' + (touch ? 'tap' : 'click'), (await page.textContent('#ln-read')).length > 20);
    await page.focus('#ln-p'); await page.keyboard.press('End');
    ok(tag, 'line: keyboard End -> 95%', (await page.textContent('#ln-p-v')) === '95%');
    await page.focus('#ln-new'); await page.keyboard.press('Enter');
    ok(tag, 'line: keyboard Enter on button', (await page.textContent('#ln-read')).length > 20, l0.slice(0, 40));
    if (SHOTS && motion === 'no-preference') await shot(() => page.locator('#fig-line').screenshot({ path: SHOTS + '/' + R.name + '-1-line.png' }));

    // 2 · network
    await page.locator('#fig-net').scrollIntoViewIfNeeded(); await wait(400);
    const playing0 = await page.getAttribute('#nw-play', 'aria-pressed');
    if (motion === 'reduce') ok(tag, 'net: reduced motion starts paused', playing0 !== 'true', 'pressed=' + playing0);
    if (playing0 === 'true') await act(page.locator('#nw-play'));
    await act(page.locator('#nw-reset')); await wait(300);
    ok(tag, 'net: reset -> round 0', (await page.textContent('#nw-m1')).startsWith('0'));
    await act(page.locator('#nw-step')); await wait(400);
    ok(tag, 'net: step ' + (touch ? 'tap' : 'click') + ' -> round 1 + live summary', (await page.textContent('#nw-m1')).startsWith('1') && (await page.textContent('#nw-read')).startsWith('Round 1'));
    await page.focus('#nw-step'); for (let i = 0; i < 4; i++) await page.keyboard.press('Enter'); await wait(400);
    ok(tag, 'net: keyboard Enter steps', (await page.textContent('#nw-m1')).startsWith('5'));
    // equal network, no leader: median error should not get worse over rounds in this seed (toy check)
    await page.focus('#nw-struct input[value="equal"]'); await page.keyboard.press('ArrowRight'); await wait(300);
    ok(tag, 'net: keyboard arrow -> one hub', await page.isChecked('#nw-struct input[value="hub"]'));
    await act(page.locator('#nw-leader')); await wait(300);
    ok(tag, 'net: leader toggle pressed', (await page.getAttribute('#nw-leader', 'aria-pressed')) === 'true');
    for (let i = 0; i < 12; i++) await act(page.locator('#nw-step')); await wait(400);
    const lr = await page.textContent('#nw-read');
    ok(tag, 'net: hub + loud leader drags the crowd (summary says worse)', /worse/.test(lr), lr.slice(0, 160));
    if (SHOTS && motion === 'no-preference') await shot(() => page.locator('#fig-net').screenshot({ path: SHOTS + '/' + R.name + '-2-net-guess-hub-leader.png' }));
    // open-mindedness -> fragmentation
    await act(page.locator('#nw-leader')); await page.check('#nw-struct input[value="clusters"]', { force: true });
    await page.focus('#nw-open'); await page.keyboard.press('Home'); await wait(200);
    for (let i = 0; i < 30; i++) await act(page.locator('#nw-step')); await wait(400);
    const fr = await page.textContent('#nw-read');
    ok(tag, 'net: low open-mindedness -> camps', /split into/.test(fr), fr.slice(0, 160));
    // trend mode
    await act(page.locator('#nw-mode label').nth(1)); await wait(300);
    ok(tag, 'net: trend mode shows threshold control', await page.locator('#nw-th').isVisible() && !(await page.locator('#nw-self').isVisible()));
    await page.check('#nw-struct input[value="equal"]', { force: true });
    await page.focus('#nw-th'); await page.keyboard.press('Home'); await wait(200);
    await act(page.locator('#nw-play')); await wait(5000);
    const tr = await page.textContent('#nw-read');
    ok(tag, 'net: low threshold -> cascade spreads', /joined/.test(tr) && !/^Round 0/.test(tr), tr.slice(0, 160));
    if ((await page.getAttribute('#nw-play', 'aria-pressed')) === 'true') await act(page.locator('#nw-play'));
    if (touch) { const box = await page.locator('#nw-th').boundingBox(); await page.touchscreen.tap(box.x + box.width * 0.9, box.y + box.height / 2); await wait(200); ok(tag, 'net: touch tap on slider track', +(await page.inputValue('#nw-th')) > 50, await page.inputValue('#nw-th')); }
    if (SHOTS && motion === 'no-preference') await shot(() => page.locator('#fig-net').screenshot({ path: SHOTS + '/' + R.name + '-3-net-trend.png' }));

    ok(tag, 'controls have accessible names', await page.evaluate(() => [...document.querySelectorAll('main input, main button')].every(e => (e.labels && e.labels.length) || e.getAttribute('aria-label') || e.textContent.trim())));
    const broken = await page.evaluate(() => [...document.querySelectorAll('.fn a')].filter(a => !document.querySelector(a.getAttribute('href'))).length);
    ok(tag, 'every footnote target exists', broken === 0, 'broken=' + broken);
    const cp = await claimsProblems(page);
    ok(tag, 'claims: every numeric claim cited or R-marked; section questions are questions', cp.length === 0, cp.slice(0, 8).join(' | '));
    if (SHOTS && motion === 'reduce') await shot(() => page.screenshot({ path: SHOTS + '/' + R.name + '-fullpage.png', fullPage: true }).catch(e => console.log('fullpage skipped ' + e.message.split('\n')[0])));
    ok(tag, 'console clean, no external requests', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close();
}
for (const r of results) console.log((r.pass ? 'PASS' : 'FAIL') + '  [' + r.run + '] ' + r.what + (r.extra && (!r.pass || r.what.startsWith('axe')) ? '  ' + r.extra : ''));
console.log(failed ? failed + ' check(s) failed' : 'all checks passed');
process.exit(failed ? 1 : 0);
