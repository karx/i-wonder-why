// Renders crowds/og/og.html to assets/og/ep04-crowds.png (1200x630). Run from repo root: node crowds/og/render-og.mjs (needs tools/ npm install)
import { chromium } from '../../tools/node_modules/playwright/index.mjs';
import { fileURLToPath } from 'node:url';
const here = new URL('.', import.meta.url);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(new URL('og.html', here).href);
await p.waitForTimeout(300);
await p.screenshot({ path: fileURLToPath(new URL('../../assets/og/ep04-crowds.png', here)) });
await b.close();
console.log('wrote assets/og/ep04-crowds.png');
