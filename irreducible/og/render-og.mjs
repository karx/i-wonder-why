// Renders irreducible/og/og.html to assets/og/ep05-irreducible.png (1200x630). Run from tools/: node ../irreducible/og/render-og.mjs
import { chromium } from '../../tools/node_modules/playwright/index.mjs';
import { fileURLToPath } from 'node:url';
const here = new URL('.', import.meta.url);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(new URL('og.html', here).href);
await p.waitForTimeout(300);
await p.screenshot({ path: fileURLToPath(new URL('../../assets/og/ep05-irreducible.png', here)) });
await b.close();
console.log('wrote assets/og/ep05-irreducible.png');