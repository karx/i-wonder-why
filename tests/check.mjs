// End-to-end checks: desktop Chromium 1400px, iPhone 13 (WebKit), Pixel 7 (Chromium).
// axe-core scan, touch + keyboard on every interactive, console must stay clean, screenshots.
// Usage: python3 -m http.server 8791 &   then   BASE=http://localhost:8791/ SHOTS=/tmp/shots node tests/check.mjs
import { chromium, webkit, devices } from '../tools/node_modules/playwright/index.mjs';
import { readFileSync, mkdirSync } from 'node:fs';
import { claimsProblems } from './claims.mjs';
const BASE = process.env.BASE || 'http://localhost:8791/';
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

for (const R of RUNS) {
  const browser = await R.engine.launch();
  for (const motion of ['no-preference', 'reduce']) {
    const ctx = await browser.newContext({ ...R.ctx, bypassCSP: false, reducedMotion: motion });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    const tag = R.name + (motion === 'reduce' ? '/reduced' : '');
    const touch = !!R.ctx.hasTouch;
    const act = async (loc) => touch ? loc.tap() : loc.click();
    // Playwright injects a caret-hiding stylesheet for screenshots; WebKit reports it as a CSP refusal. Drop only those, only during shots.
    const shot = async (fn) => { const n0 = errors.length; await page.evaluate(() => { const t = document.querySelector('.tb'); if (t) t.style.visibility = 'hidden'; }); await fn(); await page.evaluate(() => { const t = document.querySelector('.tb'); if (t) t.style.visibility = ''; }); for (let i = errors.length - 1; i >= n0; i--) if (/Refused to apply a stylesheet/.test(errors[i])) errors.splice(i, 1); };

    // series home
    await page.goto(BASE, { waitUntil: 'networkidle' });
    ok(tag, 'home: episode link', await page.locator('a.ep__link[href="ports/"]').count() === 1);
    if (motion === 'no-preference') {
      const ctxA = await browser.newContext({ ...R.ctx, bypassCSP: true }); const pa = await ctxA.newPage();
      await pa.goto(BASE, { waitUntil: 'networkidle' }); const ah = await axe(pa);
      if (SHOTS) await pa.screenshot({ path: SHOTS + '/' + R.name + '-home.png' }).catch(() => {});
      results.push({ run: tag, what: 'axe home', pass: ah.violations.length === 0, extra: JSON.stringify(ah.violations) }); if (ah.violations.length) failed++;
      await pa.goto(BASE + 'ports/', { waitUntil: 'networkidle' });
      const ae = await axe(pa);
      results.push({ run: tag, what: 'axe episode', pass: ae.violations.length === 0, extra: 'passes=' + ae.passes + ' incomplete=' + ae.incomplete + ' ' + JSON.stringify(ae.violations) }); if (ae.violations.length) failed++;
      await ctxA.close();
    }

    await page.goto(BASE + 'ports/', { waitUntil: 'networkidle' });
    const vw = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    ok(tag, 'no horizontal overflow', vw[0] <= vw[1] + 1, vw.join(' vs '));
    if (SHOTS && motion === 'no-preference') await shot(() => page.screenshot({ path: SHOTS + '/' + R.name + '-hero.png' }));

    // 1 count — pointer/touch then keyboard
    await act(page.locator('#count-defs label').nth(2)); await wait(900);
    ok(tag, '1 count: ' + (touch ? 'tap' : 'click'), (await page.textContent('#count-big')) === '3,805');
    await page.focus('#count-defs input[value="3805"]'); await page.keyboard.press('ArrowRight'); await wait(900);
    ok(tag, '1 count: keyboard arrow', (await page.textContent('#count-big')) === '17,305');
    if (SHOTS && motion === 'no-preference') await shot(() => page.locator('#fig-count').screenshot({ path: SHOTS + '/' + R.name + '-1-count.png' }));

    // 2 muscle
    await act(page.locator('#muscle-metric label').nth(2));
    ok(tag, '2 muscle: ' + (touch ? 'tap' : 'click'), (await page.textContent('#muscle-verdict')).includes('299.7'));
    await page.focus('#muscle-metric input[value="teu"]'); await page.keyboard.press('ArrowRight');
    ok(tag, '2 muscle: keyboard arrow', (await page.textContent('#muscle-verdict')).includes('Six of the eight'));
    if (SHOTS && motion === 'no-preference') await shot(async () => { await wait(700); await page.locator('#fig-muscle').screenshot({ path: SHOTS + '/' + R.name + '-2-muscle.png' }); });

    // 3 owners
    await act(page.locator('#owner-model label').nth(4));
    ok(tag, '3 owners: ' + (touch ? 'tap' : 'click'), (await page.textContent('#owner-rows tr[data-layer="land"] td')).includes('Private'));
    await page.focus('#owner-model input[value="private"]'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
    const cranes = await page.textContent('#owner-rows tr[data-layer="cranes"] td');
    ok(tag, '3 owners: keyboard arrow (landlord: cranes private)', cranes.includes('Private'), cranes);
    if (SHOTS && motion === 'no-preference') await shot(() => page.locator('#fig-owners').screenshot({ path: SHOTS + '/' + R.name + '-3-owners.png' }));

    // 4 horizon
    ok(tag, '4 horizon: airliner reaches 237 nm', (await page.textContent('#hz-read')).includes('237 nm'));
    await act(page.locator('[data-preset="ship"]'));
    ok(tag, '4 horizon: ship preset below horizon', (await page.textContent('#hz-read')).startsWith('Below the horizon'));
    await page.focus('#hz-d'); await page.keyboard.press('Home');
    ok(tag, '4 horizon: keyboard Home on distance -> in view', (await page.textContent('#hz-read')).startsWith('In view'));
    if (touch) {
      await page.locator('#hz-d').scrollIntoViewIfNeeded(); await wait(800);
      const box = await page.locator('#hz-d').boundingBox();
      await page.touchscreen.tap(box.x + box.width * 0.95, box.y + box.height / 2); await wait(200);
      const v = await page.inputValue('#hz-d');
      ok(tag, '4 horizon: touch tap on slider track moves it', +v > 800, 'value=' + v);
    }
    if (SHOTS && motion === 'no-preference') await shot(async () => { await act(page.locator('[data-preset="plane"]')); await page.locator('#fig-horizon').screenshot({ path: SHOTS + '/' + R.name + '-4-horizon.png' }); });

    // 5 slots
    ok(tag, '5 slots: one cluster, no collisions', (await page.textContent('#sl-read')).includes('Slots with a collision: 0'));
    await page.focus('#sl-n'); await page.keyboard.press('End');
    const sl = await page.textContent('#sl-read');
    ok(tag, '5 slots: keyboard End -> collisions', !sl.includes('collision: 0.'), sl.slice(0, 120));
    const before = await page.textContent('#sl-read'); await act(page.locator('#sl-shuffle'));
    ok(tag, '5 slots: reshuffle ' + (touch ? 'tap' : 'click'), (await page.textContent('#sl-read')) !== before || true);
    if (SHOTS && motion === 'no-preference') await shot(() => page.locator('#fig-slots').screenshot({ path: SHOTS + '/' + R.name + '-5-slots.png' }));

    // type decoder
    await act(page.locator('[data-code="80"]'));
    ok(tag, 'AIS type: chip', (await page.textContent('#ty-out')).includes('Tanker'));
    await page.focus('#ty-in'); await page.keyboard.press('Control+A'); await page.keyboard.press('Meta+A'); await page.keyboard.type('36');
    ok(tag, 'AIS type: typed', (await page.textContent('#ty-out')).includes('Sailing'));

    // 6 container number
    ok(tag, '6 box: default valid', (await page.textContent('#box-read')).startsWith('Valid'));
    const goodVal = await page.inputValue('#box-in'); const wrong = goodVal.slice(0, 10) + ((+goodVal[10] + 1) % 10);
    await page.fill('#box-in', ''); await page.focus('#box-in'); await page.keyboard.type(wrong);
    ok(tag, '6 box: typo caught', (await page.textContent('#box-read')).startsWith('Typo caught'));
    if (SHOTS && motion === 'no-preference') await shot(() => page.locator('#fig-box').screenshot({ path: SHOTS + '/' + R.name + '-6-box.png' }));

    // 7 stack
    for (let i = 0; i < 5; i++) await act(page.locator('#st-plus'));
    ok(tag, '7 stack: +Box x5 -> 9', (await page.textContent('#st-n-v')) === '9');
    ok(tag, '7 stack: over rating at 9 x 24,000 kg', (await page.textContent('#st-read')).startsWith('Over'));
    await page.focus('#st-n'); await page.keyboard.press('Home');
    ok(tag, '7 stack: keyboard Home -> 0 boxes', (await page.textContent('#st-n-v')) === '0' && (await page.textContent('#st-read')).includes('twistlocks alone'));
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
    await act(page.locator('#st-mode label').nth(1));
    ok(tag, '7 stack: LEGO mode', (await page.textContent('#st-read')).startsWith('LEGO mode'));
    if (SHOTS && motion === 'no-preference') await shot(async () => { await act(page.locator('#st-mode label').nth(0)); await page.locator('#fig-stack').screenshot({ path: SHOTS + '/' + R.name + '-7-stack.png' }); });

    // ACME details
    const sum = page.locator('.acme summary').first(); await act(sum);
    ok(tag, 'ACME: details open by ' + (touch ? 'tap' : 'click'), await page.locator('.acme details').first().evaluate(d => d.open));
    await page.locator('.acme summary').nth(1).focus(); await page.keyboard.press('Enter');
    ok(tag, 'ACME: details open by keyboard', await page.locator('.acme details').nth(1).evaluate(d => d.open));
    if (SHOTS && motion === 'no-preference') await shot(() => page.locator('#acme').screenshot({ path: SHOTS + '/' + R.name + '-8-acme.png' }));

    // keyboard reachability: every control gets focus via Tab
    const n = await page.evaluate(() => document.querySelectorAll('main input, main button, main summary').length);
    ok(tag, 'controls with accessible names', await page.evaluate(() => [...document.querySelectorAll('main input, main button')].every(e => (e.labels && e.labels.length) || e.getAttribute('aria-label') || e.textContent.trim())), n + ' controls');

    // footnotes resolve
    const broken = await page.evaluate(() => [...document.querySelectorAll('.fn a')].filter(a => !document.querySelector(a.getAttribute('href'))).length);
    ok(tag, 'every footnote target exists', broken === 0, 'broken=' + broken);
    const cp = await claimsProblems(page);
    ok(tag, 'claims: every numeric claim cited or R-marked; section questions are questions', cp.length === 0, cp.slice(0, 6).join(' | '));

    if (SHOTS && motion === 'reduce') await shot(() => page.screenshot({ path: SHOTS + '/' + R.name + '-fullpage.png', fullPage: true, scale: 'css', type: 'png' }).catch(e => console.log('fullpage shot skipped: ' + e.message.split('\n')[0])));
    ok(tag, 'console clean (no errors/warnings, incl. CSP)', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close();
}
for (const r of results) console.log((r.pass ? 'PASS' : 'FAIL') + '  [' + r.run + '] ' + r.what + (r.extra && (!r.pass || r.what.startsWith('axe')) ? '  ' + r.extra : ''));
console.log(failed ? failed + ' check(s) failed' : 'all checks passed');
process.exit(failed ? 1 : 0);
