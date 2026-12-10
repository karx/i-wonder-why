// Renders tools/og.html to assets/og/ep01-ports.png (1200x630). Run: cd tools && npm i && npm run og
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
const here = new URL('.', import.meta.url);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(new URL('og.html', here).href);
await p.waitForTimeout(300);
await p.screenshot({ path: fileURLToPath(new URL('../assets/og/ep01-ports.png', here)) });
await b.close();
console.log('wrote assets/og/ep01-ports.png');
