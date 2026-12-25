// node tools/check.mjs <url> <desk|phone|sizes|still>
import { chromium } from 'playwright-core';
const [url, part] = process.argv.slice(2), bad = [];
const b = await chromium.launch({ executablePath: process.env.CH, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const open = async (w, h, o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, ...o }), p = await c.newPage(); p.on('pageerror', (e) => bad.push('ERR ' + e.message)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text())); p.on('response', (r) => r.status() >= 400 && bad.push(r.status() + ' ' + r.url())); const t = Date.now(); await p.goto(url); await p.waitForSelector('body.ready', { timeout: 20000 }); p.ready = Date.now() - t; return p; };
const ok = (n, v, x = '') => console.log(v ? 'PASS' : 'FAIL', part, n, x);
const where = (p) => p.evaluate(() => { const s = [...document.querySelectorAll('[data-stop]')].find((s) => { const r = s.getBoundingClientRect(); return r.top <= 5 && r.bottom > 100; }); return s?.id; });
if (part === 'desk') {
  const p = await open(1440, 810); ok('3D ready', true, p.ready + ' ms');
  for (const [n, id] of [['Contact', 'contact'], ['Experience', 'factory'], ['Education', 'education'], ['Home', 'home']]) { await p.click(`nav a:text-is("${n}")`); await p.waitForTimeout(2700); ok('menu ' + n, (await where(p)) === id && (await p.getAttribute(`nav a:text-is("${n}")`, 'aria-current')) === 'true', await where(p)); }
  for (const [q, id] of [['Can he automate paperwork?', 'documents'], ['Does he know LangGraph?', 'agents'], ['deepfake detection', 'truthlens'], ['how do I hire him', 'contact'], ['what is his phone number', 'contact'], ['Who is Adarsh?', 'about'], ['what did he study', 'education']]) { await p.fill('#q', q); await p.press('#q', 'Enter'); await p.waitForTimeout(3000); ok('ask: ' + q, (await where(p)) === id, await where(p)); }
  await p.fill('#q', 'favourite pizza topping'); await p.press('#q', 'Enter'); await p.waitForTimeout(400); ok('unknown question is admitted', (await p.textContent('#sr')).includes('don’t have an answer'));
  await p.click('nav a:text-is("Skills")'); await p.waitForTimeout(2600); await p.click('[role=tab]:text-is("Databases")'); ok('skill tab', await p.isVisible('text=PostgreSQL'));
} else if (part === 'phone') {
  const p = await open(390, 844, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await p.tap('#menu'); await p.waitForTimeout(300); ok('menu opens', await p.isVisible('nav a:text-is("Projects")')); await p.tap('nav a:text-is("Projects")'); await p.waitForTimeout(2800); ok('menu jumps and closes', (await where(p)) === 'defectgen' && !(await p.isVisible('nav a:text-is("Projects")')));
  await p.fill('#q', 'retail footfall'); await p.press('#q', 'Enter'); await p.waitForTimeout(2800); ok('ask', (await where(p)) === 'retail'); await p.screenshot({ path: process.env.OUT + '/phone-ask.png' });
} else if (part === 'sizes') {
  for (const [w, h] of [[360, 640], [768, 1024], [1024, 700], [1366, 650], [1920, 1080]]) { const p = await open(w, h); const r = await p.evaluate(() => ({ side: document.documentElement.scrollWidth - innerWidth, tall: [...document.querySelectorAll('.panel')].filter((x) => x.offsetHeight > innerHeight - 72 - (innerWidth <= 860 ? 84 : 20)).map((x) => x.closest('section').id + ':' + x.offsetHeight) })); ok(`${w}x${h}`, r.side <= 0 && !r.tall.length, JSON.stringify(r)); await p.context().close(); }
} else { const p = await open(1280, 720, { reducedMotion: 'reduce' }); await p.click('nav a:text-is("Education")'); await p.waitForTimeout(400); ok('reduced motion jumps instantly', (await where(p)) === 'education'); }
console.log(part, 'errors:', bad.length ? bad : 'none'); await b.close();
