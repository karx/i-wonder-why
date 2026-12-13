// Episode 03 checks: desktop Chromium 1400px, iPhone 13 (WebKit), Pixel 7 (Chromium), each with and without reduced motion.
// axe-core, claims rule, touch + keyboard on every interactive, console clean, overflow, footnotes, screenshots.
// Usage: python3 -m http.server 18791 &   then   BASE=http://127.0.0.1:18791/ SHOTS=/tmp/shots node tests/ep03.mjs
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
for (const R of RUNS) {
  const browser = await R.engine.launch();
  for (const motion of ['no-preference', 'reduce']) {
    const ctx = await browser.newContext({ ...R.ctx, reducedMotion: motion });
    const page = await ctx.newPage(); const errors = [];
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    const tag = R.name + (motion === 'reduce' ? '/reduced' : ''); const touch = !!R.ctx.hasTouch;
    const act = async (loc) => touch ? loc.tap() : loc.click();
    const shot = async (fn) => { const n0 = errors.length; await page.evaluate(() => { const t = document.querySelector('.tb'); if (t) t.style.visibility = 'hidden'; }); await fn(); await page.evaluate(() => { const t = document.querySelector('.tb'); if (t) t.style.visibility = ''; }); for (let i = errors.length - 1; i >= n0; i--) if (/Refused to apply a stylesheet/.test(errors[i])) errors.splice(i, 1); };
    const S = SHOTS && motion === 'no-preference';

    await page.goto(BASE, { waitUntil: 'networkidle' });
    ok(tag, 'home: episode 03 card', await page.locator('a.ep__link[href="birds/"]').count() === 1);
    if (motion === 'no-preference') {
      const cA = await browser.newContext({ ...R.ctx, bypassCSP: true }); const pa = await cA.newPage();
      await pa.goto(BASE, { waitUntil: 'networkidle' }); const ah = await axe(pa);
      ok(tag, 'axe home', ah.violations.length === 0, JSON.stringify(ah.violations));
      if (SHOTS) await pa.screenshot({ path: SHOTS + '/' + R.name + '-home.png' });
      await pa.goto(BASE + 'birds/', { waitUntil: 'networkidle' }); await wait(300); const ae = await axe(pa);
      ok(tag, 'axe episode 03', ae.violations.length === 0, 'passes=' + ae.passes + ' incomplete=' + ae.incomplete + ' ' + JSON.stringify(ae.violations));
      await cA.close();
    }
    const reqs = []; page.on('request', q => reqs.push(q.url()));
    await page.goto(BASE + 'birds/', { waitUntil: 'networkidle' });
    ok(tag, 'no third-party requests', reqs.every(u => u.startsWith(BASE) || u.startsWith('data:')), reqs.filter(u => !u.startsWith(BASE)).join(' '));
    const vw = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    ok(tag, 'no horizontal overflow', vw[0] <= vw[1] + 1, vw.join(' vs '));
    ok(tag, 'hero is the exact question', (await page.textContent('h1')).replace(/\s+/g, ' ').trim() === 'I wonder if the birds flying for years actually know where they’re going.');
    ok(tag, 'emergence thesis visible', await page.locator('#thesis').isVisible());
    if (S) await shot(() => page.screenshot({ path: SHOTS + '/' + R.name + '-hero.png' }));

    // 1 Perdeck
    ok(tag, '1 perdeck: idle text', (await page.textContent('#pd-read')).startsWith('Normal route'));
    await act(page.locator('#pd-fly')); await wait(motion === 'reduce' ? 50 : 1400);
    ok(tag, '1 perdeck: juvenile ' + (touch ? 'tap' : 'click'), (await page.textContent('#pd-read')).startsWith('First-year'));
    await page.focus('#pd-who input[value="juv"]'); await page.keyboard.press('ArrowRight'); await wait(motion === 'reduce' ? 50 : 1400);
    ok(tag, '1 perdeck: keyboard -> adult', (await page.textContent('#pd-read')).startsWith('Adult'));
    if (S) await shot(() => page.locator('#fig-perdeck').screenshot({ path: SHOTS + '/' + R.name + '-1-perdeck.png' }));
    await page.focus('#pd-reset'); await page.keyboard.press('Enter');
    ok(tag, '1 perdeck: keyboard reset', (await page.textContent('#pd-read')).startsWith('Normal route'));

    // 2 radical pair
    await act(page.locator('#rp-flip'));
    ok(tag, '2 rp: flip ' + (touch ? 'tap' : 'click'), (await page.textContent('#rp-read')).includes('identical'));
    await page.focus('#rp-noise'); await page.keyboard.press('Space');
    ok(tag, '2 rp: keyboard noise', (await page.textContent('#rp-read')).includes('washes out'));
    await page.keyboard.press('Space');
    await page.focus('#rp-h'); await page.keyboard.press('End');
    ok(tag, '2 rp: keyboard heading End', (await page.textContent('#rp-h-v')) === '350°');
    await page.focus('#rp-h'); await page.keyboard.press('Home');
    if (S) await shot(() => page.locator('#fig-rp').screenshot({ path: SHOTS + '/' + R.name + '-2-radical-pair.png' }));

    // 3 field explorer
    const r0 = await page.textContent('#mf-read');
    ok(tag, '3 field: initial readout', r0.startsWith('Model field at 55.0°N 21.0°E'), r0.slice(0, 80));
    await page.locator('#mf-map').scrollIntoViewIfNeeded(); await wait(300);
    const box = await page.locator('#mf-map').boundingBox();
    if (touch) await page.touchscreen.tap(box.x + box.width * 0.25, box.y + box.height * 0.6); else await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.6);
    const r1 = await page.textContent('#mf-read');
    ok(tag, '3 field: ' + (touch ? 'tap' : 'click') + ' moves bird', r1 !== r0 && /°S/.test(r1), r1.slice(0, 80));
    await page.focus('#mf-lat'); await page.keyboard.press('End');
    ok(tag, '3 field: keyboard latitude End', (await page.textContent('#mf-lat-v')) === '80°N');
    await act(page.locator('#mf-coil label').nth(1));
    const r2 = await page.textContent('#mf-read');
    ok(tag, '3 field: Zvenigorod coil', r2.startsWith('Coil on') && r2.includes('55.0°N 21.0°E'), r2.slice(0, 90));
    if (S) await shot(() => page.locator('#fig-field').screenshot({ path: SHOTS + '/' + R.name + '-3-field-zvenigorod.png' }));
    await page.focus('#mf-coil input[value="zv"]'); await page.keyboard.press('ArrowRight');
    ok(tag, '3 field: keyboard declination coil', (await page.textContent('#mf-read')).startsWith('Coil turns declination'));
    await page.focus('#mf-layer input[value="I"]'); await page.keyboard.press('ArrowRight');
    ok(tag, '3 field: keyboard layer -> intensity', await page.locator('#mf-layer input[value="F"]').isChecked());
    if (S) await shot(() => page.locator('#fig-field').screenshot({ path: SHOTS + '/' + R.name + '-3-field-declination.png' }));

    ok(tag, 'controls have accessible names', await page.evaluate(() => [...document.querySelectorAll('main input, main button')].every(e => (e.labels && e.labels.length) || e.getAttribute('aria-label') || e.textContent.trim())));
    const broken = await page.evaluate(() => [...document.querySelectorAll('.fn a')].filter(a => !document.querySelector(a.getAttribute('href'))).length);
    ok(tag, 'every footnote target exists', broken === 0, 'broken=' + broken);
    const cp = await claimsProblems(page);
    ok(tag, 'claims: every numeric claim cited or R-marked; section questions are questions', cp.length === 0, cp.slice(0, 8).join(' | '));
    if (SHOTS && motion === 'reduce') await shot(() => page.screenshot({ path: SHOTS + '/' + R.name + '-fullpage.png', fullPage: true }).catch(e => console.log('fullpage skipped: ' + e.message.split('\n')[0])));
    ok(tag, 'console clean (no errors/warnings, incl. CSP)', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close();
}
for (const r of results) console.log((r.pass ? 'PASS' : 'FAIL') + '  [' + r.run + '] ' + r.what + (r.extra && (!r.pass || r.what.startsWith('axe')) ? '  ' + r.extra : ''));
console.log(failed ? failed + ' check(s) failed' : 'all checks passed');
process.exit(failed ? 1 : 0);
