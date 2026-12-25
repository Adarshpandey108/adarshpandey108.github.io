// node tools/shot.mjs <out-dir> <width> <height> <stop,stop,...>
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'fs';
const [dir, w, h, list, url = 'http://localhost:5173/'] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CH, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, isMobile: +w < 600, hasTouch: +w < 600, deviceScaleFactor: 1 });
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300)));
if (list === 'bake') { await p.goto(url + '?bake'); await p.waitForFunction('window.bake', null, { timeout: 30000 }); const d = await p.evaluate(() => window.bake()); writeFileSync('public/shade.webp', Buffer.from(d.split(',')[1], 'base64')); console.log('baked', d.length); await b.close(); process.exit(); }
await p.goto(url); await p.waitForSelector('body.ready', { timeout: 30000 }).catch(() => console.log('not ready'));
for (const id of list.split(',')) { await p.evaluate((id) => { const s = document.getElementById(id); scrollTo(0, s.getBoundingClientRect().top + scrollY); }, id); await p.waitForTimeout(2600); await p.screenshot({ path: `${dir}/${id}.png` }); console.log(id, JSON.stringify(await p.evaluate(() => window.world?.info()))); }
await b.close();
