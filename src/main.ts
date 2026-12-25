import '@fontsource-variable/archivo/standard.css';
import './style.css';
import { ask } from './answers';
import type { Stop, World } from './world';

const $ = <T extends HTMLElement>(q: string, p: ParentNode = document) => p.querySelector<T>(q)!;
const $$ = <T extends HTMLElement>(q: string, p: ParentNode = document) => [...p.querySelectorAll<T>(q)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const steps = $$('[data-stop]');
const index = new Map(steps.map((s, i) => [s.id, i]));

/* camera stop for every step on the page */
const views: Record<string, Stop> = {
  home: { station: 'hub', az: -0.62, el: 0.5, dist: 45, y: 0.2, dx: 0.6 },
  about: { station: 'hub', az: -0.42, el: 0.2, dist: 16, y: 2.4 },
  skills: { station: 'skills', az: 0.1, el: 0.2, dist: 16, y: 2.0 },
  factory: { station: 'vision', az: -0.42, el: 0.36, dist: 15.5, y: 1.35 },
  retail: { station: 'retail', az: -0.42, el: 0.56, dist: 15.5, y: 0.9 },
  documents: { station: 'documents', az: -0.3, el: 0.42, dist: 15.5, y: 1.1 },
  agents: { station: 'voice', az: -0.2, el: 0.26, dist: 14.5, y: 1.4 },
  wondrx: { station: 'health', az: -0.22, el: 0.3, dist: 15, y: 1.5 },
  imarticus: { station: 'data', az: -0.2, el: 0.28, dist: 15, y: 1.4 },
  defectgen: { station: 'defectgen', az: -0.3, el: 0.28, dist: 15, y: 1.5 },
  pdf: { station: 'pdf', az: -0.12, el: 0.24, dist: 15.5, y: 1.7 },
  truthlens: { station: 'truthlens', az: -0.28, el: 0.24, dist: 15.5, y: 1.7 },
  agrisahayak: { station: 'agri', az: -0.24, el: 0.36, dist: 15, y: 1.2 },
  education: { station: 'education', az: -0.26, el: 0.3, dist: 15, y: 1.5 },
  achievements: { station: 'achievements', az: -0.18, el: 0.24, dist: 15.5, y: 1.6 },
  contact: { station: 'contact', az: -0.16, el: 0.2, dist: 15, y: 1.7 },
};
const stops = steps.map((s) => views[s.id]);

/* ---------- scrolling ---------- */
let tops: number[] = [], holds: number[] = [], world: World | null = null, busy = false;
const measure = () => { tops = steps.map((s) => s.getBoundingClientRect().top + scrollY); holds = steps.map((s) => Math.max(0, s.offsetHeight - innerHeight)); };
const at = (y: number) => { for (let i = steps.length - 1; i >= 0; i--) if (y >= tops[i] - 1) { const rest = y - tops[i] - holds[i], span = (tops[i + 1] ?? Infinity) - tops[i] - holds[i]; return i + (rest > 0 && span > 0 ? Math.min(1, rest / span) : 0); } return 0; };
const links = $$<HTMLAnchorElement>('nav a[data-for]');
function sync() {
  const v = at(scrollY), i = Math.round(v), sec = steps[i].dataset.stop!;
  links.forEach((a) => { const on = a.dataset.for === sec; if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  document.body.classList.toggle('home', v < 0.5);
  if (!busy) world?.scroll(v);
}
function go(id: string, focus = true) {
  const i = index.get(id); if (i === undefined) return;
  measure(); const from = scrollY, to = Math.min(tops[i], document.documentElement.scrollHeight - innerHeight), far = Math.abs(at(from) - i), dur = still ? 0 : Math.min(2.2, 1.1 + far * 0.12);
  history.replaceState(null, '', '#' + id); world?.fly(i, Math.max(0.01, dur));
  const done = () => { busy = false; document.body.classList.remove('flying'); sync(); if (focus) { const h = $('h1,h2,h3', steps[i]); h.tabIndex = -1; h.focus({ preventScroll: true }); } };
  if (!dur) { scrollTo(0, to); return done(); }
  busy = true; if (far > 1.2) document.body.classList.add('flying');
  const t0 = performance.now(), stop = () => { cancel = true; }; let cancel = false;
  addEventListener('wheel', stop, { once: true, passive: true }); addEventListener('touchstart', stop, { once: true, passive: true });
  const run = (n: number) => { const u = Math.min(1, (n - t0) / dur / 1000), e = u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; if (cancel) return done(); scrollTo(0, from + (to - from) * e); if (u < 1) requestAnimationFrame(run); else done(); };
  requestAnimationFrame(run);
}
addEventListener('scroll', sync, { passive: true });
addEventListener('resize', () => { measure(); sync(); });
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]'); if (!a) return;
  e.preventDefault(); menu(false); go(a.hash.slice(1));
});

/* ---------- mobile menu ---------- */
const burger = $<HTMLButtonElement>('#menu');
const menu = (open: boolean) => { document.body.classList.toggle('menu', open); burger.setAttribute('aria-expanded', String(open)); burger.textContent = open ? 'Close' : 'Menu'; };
burger.onclick = () => menu(!document.body.classList.contains('menu'));

/* ---------- skills ---------- */
const tabs = $$<HTMLButtonElement>('[role=tab]'), sheets = $$('[role=tabpanel]');
const pick = (i: number, focus = false) => { tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; sheets[k].hidden = k !== i; }); if (focus) tabs[i].focus(); world?.skill(i); };
tabs.forEach((t, i) => { t.onclick = () => pick(i); t.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); } }; });
pick(1);

/* ---------- ask the agents ---------- */
const form = $<HTMLFormElement>('#ask'), input = $<HTMLInputElement>('#q'), reply = $('#reply'), who = $('#who'), text = $('#text');
let typing = 0;
function answer(q: string) {
  const a = ask(q); reply.hidden = false; clearInterval(typing);
  who.innerHTML = ''; ['Router', ...(a && a.agent !== 'Router' ? [a.agent] : [])].forEach((n) => { const b = document.createElement('b'); b.textContent = n; who.append(b); });
  const full = a ? a.text : 'I don’t have an answer for that one. Email adarshp12052006@gmail.com and Adarsh will tell you himself.';
  $('#sr').textContent = full;
  if (still) text.textContent = full; else { let n = 0; text.textContent = ''; typing = window.setInterval(() => { n += 3; text.textContent = full.slice(0, n); if (n >= full.length) clearInterval(typing); }, 22); }
  if (a) go(a.stop, false);
}
form.onsubmit = (e) => { e.preventDefault(); const q = input.value.trim(); if (!q) return input.focus(); answer(q); input.value = ''; input.blur(); };
$$<HTMLButtonElement>('#chips button').forEach((b) => (b.onclick = () => answer(b.textContent!)));
$('#close').onclick = () => { reply.hidden = true; clearInterval(typing); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') { reply.hidden = true; menu(false); } });

/* ---------- 3D ---------- */
measure(); sync();
document.fonts.ready.then(() => { measure(); sync(); });
(async () => {
  const canvas = $<HTMLCanvasElement>('#stage');
  try {
    const [{ createWorld }] = await Promise.all([import('./world'), document.fonts.load('750 50px "Archivo Variable"'), document.fonts.load('450 50px "Archivo Variable"')]);
    world = await createWorld(canvas, stops, still);
    addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') world!.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });
    const i = index.get(location.hash.slice(1)); if (i) { measure(); scrollTo(0, tops[i]); world.snap(i, 2.6); }
    world.start(); sync(); document.body.classList.add('ready');
    if (import.meta.env.DEV) { (window as any).world = world; (window as any).go = go; if (location.search.includes('bake')) { const { bake } = await import('./bake'); world.start = () => {}; (window as any).bake = () => bake(world!); } }
  } catch (err) { console.error(err); document.body.classList.add('flat'); }
})();
