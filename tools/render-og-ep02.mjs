// Renders ants/og-ep02.html to assets/og/ep02-ants.png (1200x630). Run: cd tools && npm i && node render-og-ep02.mjs
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
const here = new URL('.', import.meta.url);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(new URL('../ants/og-ep02.html', here).href);
await p.waitForTimeout(300);
await p.screenshot({ path: fileURLToPath(new URL('../assets/og/ep02-ants.png', here)) });
await b.close();
console.log('wrote assets/og/ep02-ants.png');
