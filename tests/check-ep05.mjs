// Episode 05 checks: desktop Chromium 1400px, iPhone 13 (WebKit), Pixel 7 (Chromium), with and without reduced motion.
// axe-core, touch + keyboard on all three interactives, clean console, no external requests, no overflow, footnotes, claims rule.
// Usage: python3 -m http.server 18795 --bind 127.0.0.1 &   then   BASE=http://127.0.0.1:18795/ SHOTS=/tmp/ep5 node tests/check-ep05.mjs
import { chromium, webkit, devices } from '../tools/node_modules/playwright/index.mjs';
import { readFileSync, mkdirSync } from 'node:fs';
import { claimsProblems } from './claims.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:18795/';
const SHOTS = process.env.SHOTS || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const axeSrc = readFileSync(new URL('../tools/node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const RUNS = [
  { name: 'desktop-1400', engine: chromium, ctx: { viewport: { width: 1400, height: 900 } } },
  { name: 'iphone13-webkit', engine: webkit, ctx: { ...devices['iPhone 13'] } },
  { name: 'pixel7-chromium', engine: chromium, ctx: { ...devices['Pixel 7'] } },
];
const H1 = 'I wonder why even a supercomputer can’t skip ahead.';
const results = []; let failed = 0;
const ok = (run, what, cond, extra = '') => { results.push({ run, what, pass: !!cond, extra }); if (!cond) failed++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function axe(page) {
  await page.addScriptTag({ content: axeSrc });
  return page.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }); return { violations: r.violations.map(v => ({ id: v.id, n: v.nodes.length, sample: v.nodes.slice(0, 2).map(n => n.target.join(' ')) })), passes: r.passes.length }; });
}
const txt = async (page, s) => (await page.textContent(s)) || '';
async function until(page, s, re, ms = 20000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await txt(page, s))) return true; await wait(150); } return false; }
for (const R of RUNS) {
  const browser = await R.engine.launch();
  for (const motion of ['no-preference', 'reduce']) {
    const tag = R.name + (motion === 'reduce' ? '/reduced' : '');
    const touch = !!R.ctx.hasTouch;
    {
      const ca = await browser.newContext({ ...R.ctx, bypassCSP: true, reducedMotion: motion }); const pa = await ca.newPage();
      await pa.goto(BASE, { waitUntil: 'networkidle' }); const ah = await axe(pa);
      ok(tag, 'axe home', ah.violations.length === 0, JSON.stringify(ah.violations));
      if (SHOTS && motion === 'no-preference') await pa.screenshot({ path: SHOTS + '/' + R.name + '-home.png' });
      await pa.goto(BASE + 'irreducible/', { waitUntil: 'networkidle' });
      await pa.locator('#fig-ant').scrollIntoViewIfNeeded(); await wait(1800);
      const ae = await axe(pa); ok(tag, 'axe episode 05', ae.violations.length === 0, 'passes=' + ae.passes + ' ' + JSON.stringify(ae.violations));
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
    ok(tag, 'home: ep05 card', await page.locator('a.ep__link[href="irreducible/"]').count() === 1);
    await page.goto(BASE + 'irreducible/', { waitUntil: 'networkidle' });
    const vw = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    ok(tag, 'no horizontal overflow', vw[0] <= vw[1] + 1, vw.join(' vs '));
    ok(tag, 'hero is the approved question', (await txt(page, 'h1')).replace(/\s+/g, ' ').trim() === H1);
    ok(tag, 'dek carries kaaro’s framing', (await txt(page, '.hero__dek')).includes('pockets of irreducibility'));
    ok(tag, 'emergence thesis visible', await page.locator('.thesis').isVisible());
    ok(tag, 'cross-link to ../ants/', await page.locator('main a[href="../ants/"]').count() >= 1);
    ok(tag, 'nothing autoplays', (await txt(page, '#ca-play')) === 'Play' && (await txt(page, '#ant-play')) === 'Play');
    if (SHOTS && motion === 'no-preference') await shot(() => page.screenshot({ path: SHOTS + '/' + R.name + '-hero.png' }));

    // 1 · rule explorer
    await act(page.locator('#ca-preset label').nth(1));
    ok(tag, 'rules: preset 90 by ' + (touch ? 'tap' : 'click'), (await txt(page, '#ca-read')).startsWith('Rule 90'));
    await page.focus('#ca-preset input[value="90"]'); await page.keyboard.press('ArrowRight');
    ok(tag, 'rules: keyboard arrow -> 110', (await txt(page, '#ca-read')).startsWith('Rule 110'));
    await page.fill('#ca-rule', '45'); await page.press('#ca-rule', 'Enter'); await page.locator('#ca-rule').blur();
    ok(tag, 'rules: any rule (45) typed', (await txt(page, '#ca-read')).startsWith('Rule 45'));
    await page.focus('#ca-step'); await page.keyboard.press('Enter');
    ok(tag, 'rules: step by keyboard', /step 4\d/.test(await txt(page, '#ca-read')));
    await act(page.locator('#ca-preset label').nth(1));
    await page.fill('#ask-n', '3000'); await page.fill('#ask-x', '0'); await act(page.locator('#ask-go'));
    ok(tag, 'shortcut: rule 90 answers instantly', (await txt(page, '#ask-read')).startsWith('Shortcut'));
    ok(tag, 'shortcut: rule 90 matches simulation', await until(page, '#ask-read', /They match/));
    await page.fill('#ask-n', '1000000000000'); await page.fill('#ask-x', '2'); await page.focus('#ask-go'); await page.keyboard.press('Enter');
    ok(tag, 'shortcut: rule 90 at step 10^12 via keyboard', /Shortcut: square 2 at step 1,000,000,000,000/.test(await txt(page, '#ask-read')));
    await act(page.locator('#ca-preset label').nth(0));
    await page.fill('#ask-n', '1500'); await page.fill('#ask-x', '0'); await act(page.locator('#ask-go'));
    ok(tag, 'shortcut: rule 30 computes every step', await until(page, '#ask-read', /took all 1,500 steps/));
    ok(tag, 'shortcut: work counter', (await txt(page, '#ask-u')) !== '0');
    if (SHOTS && motion === 'no-preference') await shot(() => page.locator('#fig-rules').screenshot({ path: SHOTS + '/' + R.name + '-1-rules.png' }));

    // 2 · Langton's ant
    await act(page.locator('#ant-step'));
    ok(tag, 'ant: step 100 by ' + (touch ? 'tap' : 'click'), (await txt(page, '#ant-t')) === '100');
    await page.focus('#ant-jump'); await page.keyboard.press('Enter');
    ok(tag, 'ant: keyboard jump -> highway from 9,976', (await txt(page, '#ant-p')) === 'highway' && (await txt(page, '#ant-read')).includes('from step 9,976'), await txt(page, '#ant-read'));
    await page.focus('#ant-speed'); await page.keyboard.press('End');
    ok(tag, 'ant: speed slider by keyboard', (await txt(page, '#ant-speed-v')) === '400');
    if (SHOTS && motion === 'no-preference') await shot(() => page.locator('#fig-ant').screenshot({ path: SHOTS + '/' + R.name + '-2-ant.png' }));
    await act(page.locator('#ant-play')); await wait(600); await act(page.locator('#ant-play'));
    ok(tag, 'ant: play then pause', +(await txt(page, '#ant-t')).replace(/,/g, '') > 12000);

    // 3 · coarse-graining
    const m0 = (await txt(page, '#cg-read')).match(/predicted ([\d,]+) of ([\d,]+)/);
    ok(tag, 'coarse: rule 128 predicts every coarse cell', m0 && m0[1] === m0[2], m0 && m0[0]);
    await act(page.locator('#cg-view label').nth(1));
    ok(tag, 'coarse: toggle by ' + (touch ? 'tap' : 'click'), (await txt(page, '#cg-read')).startsWith('Coarse view'));
    await page.focus('#cg-view input[value="coarse"]'); await page.keyboard.press('ArrowLeft');
    ok(tag, 'coarse: keyboard back to fine', (await txt(page, '#cg-read')).startsWith('Fine view'));
    if (SHOTS && motion === 'no-preference') await shot(() => page.locator('#fig-coarse').screenshot({ path: SHOTS + '/' + R.name + '-3-coarse.png' }));

    ok(tag, 'controls have accessible names', await page.evaluate(() => [...document.querySelectorAll('main input, main button, main select')].every(e => (e.labels && e.labels.length) || e.getAttribute('aria-label') || e.textContent.trim())));
    const broken = await page.evaluate(() => [...document.querySelectorAll('.fn a')].filter(a => !document.querySelector(a.getAttribute('href'))).length);
    ok(tag, 'every footnote target exists', broken === 0, 'broken=' + broken);
    const cp = await claimsProblems(page);
    ok(tag, 'claims: every numeric claim cited or R-marked; section questions are questions', cp.length === 0, cp.slice(0, 6).join(' | '));
    if (SHOTS && motion === 'reduce') await shot(() => page.screenshot({ path: SHOTS + '/' + R.name + '-fullpage.png', fullPage: true }).catch(e => console.log('fullpage shot skipped: ' + e.message.split('\n')[0])));
    ok(tag, 'console clean (no errors/warnings, incl. CSP, no external requests)', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close();
}
for (const r of results) console.log((r.pass ? 'PASS' : 'FAIL') + '  [' + r.run + '] ' + r.what + (r.extra && (!r.pass || r.what.startsWith('axe')) ? '  ' + r.extra : ''));
console.log(failed ? failed + ' check(s) failed' : 'all checks passed');
process.exit(failed ? 1 : 0);
