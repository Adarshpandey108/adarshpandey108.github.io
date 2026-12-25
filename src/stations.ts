import * as THREE from 'three';
import { V, YELLOW, add, ball, cyl, decal, extrude, font, frameGeo, group, lathe, lerp, live, mat, print, rbox, smooth, texture, tube } from './kit';
import { robot, type Robot } from './robot';

export type StationId =
  | 'retail' | 'vision' | 'skills' | 'documents' | 'voice' | 'health' | 'data' | 'contact'
  | 'defectgen' | 'pdf' | 'truthlens' | 'agri' | 'education' | 'achievements';

export interface Station {
  id: StationId; root: THREE.Group; agent?: Robot;
  update?(t: number, dt: number): void;
  select?(i: number): void;
}
type Build = (g: THREE.Group) => Partial<Station>;

/* ---------- shared props ---------- */
const TOP = 0.3;
let s0 = 11;
const R = (a = 0, b = 1) => { s0 = (s0 * 16807) % 2147483647; return a + ((b - a) * s0) / 2147483647; };

function bottle(p: THREE.Object3D, x: number, y: number, z: number, s = 1) {
  const g = group(p, x, y, z); g.scale.setScalar(s);
  add(lathe([[0, 0], [0.34, 0], [0.38, 0.04], [0.38, 0.74], [0.34, 0.82], [0.27, 0.86], [0.27, 0.9]]), mat.white, g);
  add(cyl(0.32, 0.32, 0.24), mat.dark, g, 0, 1.0, 0);
  add(new THREE.CylinderGeometry(0.386, 0.386, 0.42, 40, 1, true), mat.coral, g, 0, 0.4, 0);
  return g;
}
function flange(p: THREE.Object3D, y = 0) {
  const g = group(p, 0, y, 0);
  const s = new THREE.Shape(); s.absarc(0, 0, 0.62, 0, Math.PI * 2);
  const hole = (x: number, z: number, r: number) => { const h = new THREE.Path(); h.absarc(x, z, r, 0, Math.PI * 2); s.holes.push(h); };
  hole(0, 0, 0.2);
  for (let i = 0; i < 6; i++) hole(Math.cos((i * Math.PI) / 3) * 0.47, Math.sin((i * Math.PI) / 3) * 0.47, 0.065);
  add(extrude(s, 0.12, 0.02, 48), mat.steel, g, 0, 0.02, 0).rotation.x = -Math.PI / 2;
  add(lathe([[0.2, 0.15], [0.35, 0.15], [0.32, 0.24], [0.3, 0.5], [0.27, 0.53], [0.22, 0.53], [0.2, 0.5], [0.2, 0.15]]), mat.steel, g);
  return g;
}
function circuit(p: THREE.Object3D) {
  const g = group(p);
  add(rbox(1.15, 0.06, 0.85, 0.03), mat.teal, g, 0, 0.05, 0);
  add(rbox(0.34, 0.08, 0.34, 0.02), mat.dark, g, -0.1, 0.12, 0.02);
  for (const [x, z, w, d] of [[0.36, -0.2, 0.16, 0.1], [0.36, 0.02, 0.16, 0.1], [0.36, 0.24, 0.16, 0.1], [-0.42, -0.25, 0.12, 0.2], [-0.42, 0.2, 0.12, 0.12], [0, -0.32, 0.3, 0.08]]) add(rbox(w, 0.06, d, 0.015), mat.dark, g, x, 0.11, z);
  for (let i = 0; i < 4; i++) add(cyl(0.05, 0.05, 0.13, 16), mat.alu, g, -0.42 + i * 0.13, 0.14, 0.34);
  for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(0.03, 0.012, 0.09), mat.gold, g, -0.4 + i * 0.1, 0.085, -0.4);
  return g;
}
function spool(p: THREE.Object3D) {
  const g = group(p);
  add(lathe([[0.18, 0.02], [0.5, 0.02], [0.52, 0.06], [0.38, 0.98], [0.34, 1.0], [0.14, 1.0]]), mat.blue, g);
  for (let i = 0; i < 20; i++) add(new THREE.TorusGeometry(0.522 - i * 0.0072, 0.013, 5, 48), mat.blue, g, 0, 0.07 + i * 0.047, 0).rotation.x = Math.PI / 2;
  add(cyl(0.12, 0.15, 1.2), mat.dark, g, 0, 0.6, 0);
  return g;
}
const page = (title: string, tint = '#16181a') => texture(400, 560, (x, w, h) => {
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  x.fillStyle = tint; x.font = font(800, 44); x.fillText(title, 36, 78);
  x.fillStyle = '#c3c8ca';
  for (let i = 0; i < 4; i++) x.fillRect(36, 116 + i * 24, [300, 260, 320, 180][i], 9);
  x.fillStyle = '#16181a'; x.fillRect(36, 236, 328, 3); x.fillRect(36, 430, 328, 3);
  x.fillStyle = '#d6dadc'; for (let i = 0; i < 6; i++) { x.fillRect(36, 262 + i * 27, 150, 9); x.fillRect(230, 262 + i * 27, 40, 9); x.fillRect(310, 262 + i * 27, 54, 9); }
  x.fillStyle = tint; x.fillRect(270, 460, 94, 20); x.fillStyle = '#c3c8ca'; x.fillRect(36, 505, 200, 9);
});
function camera(p: THREE.Object3D, x: number, y: number, z: number, s = 1) {
  const c = group(p, x, y, z); c.scale.setScalar(s);
  add(rbox(0.34, 0.38, 0.34, 0.04), mat.dark, c);
  for (let k = 0; k < 3; k++) add(rbox(0.37, 0.02, 0.37, 0.008), mat.rubber, c, 0, -0.1 + k * 0.08, 0);
  add(cyl(0.12, 0.12, 0.1), mat.alu, c, 0, 0.23, 0);
  add(cyl(0.145, 0.135, 0.2), mat.rubber, c, 0, 0.35, 0);
  add(new THREE.SphereGeometry(0.12, 24, 8, 0, Math.PI * 2, 0, 0.9), mat.glass, c, 0, 0.375, 0);
  add(new THREE.TorusGeometry(0.135, 0.014, 8, 36), mat.yellow, c, 0, 0.45, 0).rotation.x = Math.PI / 2;
  return c;
}
const screen = (w: number, h: number, pw: number, ph: number, p: THREE.Object3D, x: number, y: number, z: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) => {
  add(rbox(w + 0.14, h + 0.14, 0.1, 0.05), mat.white, p, x, y, z - 0.055);
  return decal(w, h, texture(pw, ph, draw), p, x, y, z + 0.003);
};

/* ---------- the agents' stations ---------- */
const build: Record<StationId, Build> = {
  vision(g) {
    // short conveyor through a camera arch; a different product every few seconds
    const y = 1.0, line = group(g, -0.25, 0, -0.1); line.rotation.y = 0.62;
    add(rbox(5.2, 0.1, 1.5, 0.04), mat.rubber, line, 0, y - 0.05, 0);
    for (const s of [-1, 1]) {
      add(rbox(5.2, 0.26, 0.1, 0.03), mat.alu, line, 0, y - 0.07, s * 0.8);
      for (const x of [-2.2, 0, 2.2]) { add(rbox(0.11, y - 0.15, 0.11, 0.02), mat.alu, line, x, (y - 0.15) / 2, s * 0.8); add(cyl(0.1, 0.12, 0.05), mat.dark, line, x, 0.025, s * 0.8); }
    }
    const arch = group(line, 0.35, y + 0.45, 0); arch.rotation.y = Math.PI / 2;
    const s = new THREE.Shape(); const a0 = -0.42, a1 = Math.PI + 0.42;
    s.absarc(0, 0, 1.62, a0, a1, false); s.absarc(0, 0, 1.4, a1, a0, true);
    add(extrude(s, 0.26, 0.02, 80).translate(0, 0, -0.13), mat.white, arch);
    for (const q of [-1, 1]) { add(rbox(0.32, 0.9, 0.36, 0.05), mat.white, arch, q * 1.38, -0.98, 0); }
    for (let i = 0; i < 7; i++) { const a = a0 + 0.35 + ((a1 - a0 - 0.7) * i) / 6; camera(arch, Math.cos(a) * 1.24, Math.sin(a) * 1.24, 0, 0.78).rotation.z = a + Math.PI / 2; }
    const items = [flange, circuit, spool, (p: THREE.Object3D) => bottle(p, 0, 0, 0, 1.05)].map((f) => { const h = live(group(line, 0, y, 0)); f(h); h.visible = false; return h; });
    const sizes = [[1.36, 0.66, 1.36], [1.3, 0.32, 1.0], [1.16, 1.3, 1.16], [0.92, 1.26, 0.92]];
    const boxes = sizes.map(([w, h, d], i) => { const b = live(group(items[i])); add(frameGeo(w, h, d, 0.03), mat.glow, b, 0, h / 2 + 0.02, 0).castShadow = false; return b; });
    const agent = robot(g, 1.75, 1.65, -0.55, 1.12, 1);
    return {
      agent,
      update(t) {
        const T = 4.6, k = Math.floor(t / T) % items.length, u = (t % T) / T;
        items.forEach((o, i) => (o.visible = i === k));
        const x = u < 0.28 ? lerp(-3.1, 0.35, smooth(u / 0.28)) : u < 0.74 ? 0.35 : lerp(0.35, 3.1, smooth((u - 0.74) / 0.26));
        const o = items[k]; o.position.x = x; o.rotation.y = u * 5;
        const edge = Math.min(1, (3.05 - Math.abs(x)) * 2.4); o.scale.setScalar(Math.max(0.001, edge));
        boxes[k].visible = u > 0.33 && u < 0.76 && !(u > 0.36 && u < 0.38);
        agent.look.copy(line.localToWorld(V(x, 1.5, 0)));
        agent.armR.rotation.x = u > 0.33 && u < 0.74 ? -1.2 : -0.1 + Math.sin(t * 2) * 0.05;
      },
    };
  },

  retail(g) {
    // a small clothes shop seen from its CCTV camera: customers are boxed, uniformed staff are not
    add(rbox(5, 0.06, 4.7, 0.03), mat.wood, g, 0, 0.03, -0.1);
    add(rbox(5, 2.3, 0.14, 0.03), mat.white, g, 0, 1.15, -2.42);
    add(rbox(0.14, 2.3, 4.7, 0.03), mat.white, g, 2.5, 1.15, -0.1);
    const heat = texture(512, 512, (x) => { for (const [cx, cy, r, a] of [[150, 190, 150, 0.95], [350, 330, 130, 0.8], [260, 420, 90, 0.6], [390, 140, 90, 0.5]]) { const q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, `rgba(226,48,24,${a})`); q.addColorStop(0.4, `rgba(255,140,20,${a * 0.75})`); q.addColorStop(0.7, `rgba(255,214,70,${a * 0.4})`); q.addColorStop(1, 'rgba(255,230,120,0)'); x.fillStyle = q; x.fillRect(0, 0, 512, 512); } });
    decal(4.7, 4.4, heat, g, 0, 0.075, -0.1, true).rotation.x = -Math.PI / 2;
    const shirt = new THREE.Shape(([[-0.13, 0.3], [-0.3, 0.2], [-0.24, 0.03], [-0.17, 0.08], [-0.17, -0.34], [0.17, -0.34], [0.17, 0.08], [0.24, 0.03], [0.3, 0.2], [0.13, 0.3], [0, 0.24]] as const).map(([a, b]) => new THREE.Vector2(a, b)));
    const sg = extrude(shirt, 0.05, 0.01, 4), cs = [mat.coral, mat.blue, mat.yellow, mat.teal, mat.white, mat.navy];
    const rail = (x: number, z: number, ry: number, n: number) => { const r = group(g, x, 0.06, z); r.rotation.y = ry; add(cyl(0.025, 0.025, n * 0.17 + 0.3, 10), mat.dark, r, 0, 1.22, 0).rotation.z = Math.PI / 2; for (const s of [-1, 1]) { add(cyl(0.025, 0.025, 1.22, 10), mat.dark, r, s * (n * 0.085 + 0.12), 0.61, 0); add(cyl(0.14, 0.16, 0.04, 20), mat.dark, r, s * (n * 0.085 + 0.12), 0.02, 0); } for (let i = 0; i < n; i++) { const c = add(sg, cs[(i * 5 + n) % 6], r, (i - (n - 1) / 2) * 0.17, 0.84, 0); c.rotation.y = Math.PI / 2 - 0.25; } };
    rail(-1.25, -1.75, 0, 9); rail(1.0, -1.75, 0, 7); rail(1.95, 0.2, Math.PI / 2, 9);
    add(rbox(1.3, 0.8, 0.55, 0.05), mat.white, g, -1.6, 0.45, 1.5); add(rbox(1.4, 0.06, 0.65, 0.03), mat.dark, g, -1.6, 0.88, 1.5); add(rbox(0.36, 0.26, 0.04, 0.02), mat.dark, g, -1.75, 1.08, 1.5).rotation.x = -0.2;
    const cam = camera(g, 2.2, 2.15, -2.1, 0.75); cam.rotation.set(0.9, 0, 2.25); add(cyl(0.03, 0.03, 0.4, 10), mat.alu, g, 2.3, 2.25, -2.25).rotation.x = 0.8;
    screen(0.95, 0.6, 380, 240, g, -0.1, 1.75, -2.33, (x, w, h) => { x.fillStyle = '#1c1f21'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffc400'; [70, 110, 90, 150, 130, 180, 120].forEach((v, i) => x.fillRect(32 + i * 47, h - 24 - v, 32, v)); });
    // people
    const n = 9, bodyG = lathe([[0, 0], [0.15, 0], [0.17, 0.05], [0.15, 0.45], [0.09, 0.6], [0, 0.62]], 20), headG = ball(0.115, 18), box = frameGeo(0.46, 0.98, 0.46, 0.022);
    const im = (q: THREE.BufferGeometry, m: THREE.Material, c: number) => { const o = new THREE.InstancedMesh(q, m, c); o.castShadow = !(m as any).isMeshBasicMaterial; o.frustumCulled = false; g.add(o); return o; };
    const pm = new THREE.MeshStandardMaterial({ roughness: 0.6 }), hm = new THREE.MeshStandardMaterial({ roughness: 0.7 });
    const B = im(bodyG, pm, n), H = im(headG, hm, n), F = im(box, mat.glow, n - 2), col = new THREE.Color(), d = new THREE.Object3D();
    [0x1c1f21, 0x1c1f21, 0xf0654a, 0x3f78d8, 0x2fa79a, 0xffffff, 0x7d5bbe, 0x4f9d45, 0xe88aa2].forEach((c, i) => B.setColorAt(i, col.set(c)));
    [0x8a5a3c, 0xc68e64, 0x9b6a48, 0xd9a47c, 0x7a4c32, 0xb27c56, 0xc68e64, 0x8a5a3c, 0xd9a47c].forEach((c, i) => H.setColorAt(i, col.set(c)));
    return {
      update(t) {
        for (let i = 0; i < n; i++) {
          const w = 0.22 + (i % 4) * 0.05, a = t * w * (i % 2 ? 1 : -1) + i * 2.1;
          let x = -0.1 + Math.sin(a) * (0.75 + (i % 3) * 0.45), z = -0.1 + Math.sin(a * 1.31 + i) * (0.55 + (i % 4) * 0.22);
          if (i < 2) { x = i ? 1.35 : -1.6 + Math.sin(t * 0.4) * 0.3; z = i ? -1.1 + Math.sin(t * 0.3) * 0.25 : 2.0; }
          const y = 0.06 + Math.abs(Math.sin(t * 5 + i)) * 0.025;
          d.position.set(x, y, z); d.updateMatrix(); B.setMatrixAt(i, d.matrix);
          d.position.y = y + 0.73; d.updateMatrix(); H.setMatrixAt(i, d.matrix);
          if (i > 1) { d.position.y = y + 0.45; d.updateMatrix(); F.setMatrixAt(i - 2, d.matrix); }
        }
        B.instanceMatrix.needsUpdate = H.instanceMatrix.needsUpdate = F.instanceMatrix.needsUpdate = true;
      },
    };
  },

  documents(g) {
    // scanner: a mixed stack goes in on the left, sorted trays come out in front
    const m = group(g, -0.2, 0, -1.2);
    add(rbox(3.0, 1.35, 1.5, 0.12), mat.white, m, 0, 0.72, 0); add(rbox(3.04, 0.12, 1.54, 0.05), mat.dark, m, 0, 0.1, 0);
    add(rbox(2.4, 0.5, 1.3, 0.1), mat.white, m, 0, 1.55, -0.05); add(rbox(1.7, 0.07, 0.3, 0.03), mat.dark, m, 0, 1.32, 0.63);
    add(rbox(1.7, 0.09, 0.2, 0.03), mat.rubber, m, 0, 0.92, 0.72);
    screen(0.62, 0.34, 260, 143, m, 0.72, 1.58, 0.66, (x, w, h) => { x.fillStyle = '#ffc400'; x.fillRect(0, 0, w, h); x.fillStyle = '#141516'; x.font = font(800, 62); x.fillText('60/min', 24, 92); });
    const tray = group(m, 0, 1.78, -0.35); tray.rotation.x = 0.95; add(rbox(1.5, 0.05, 1.3, 0.02), mat.alu, tray, 0, 0, -0.35);
    for (let i = 0; i < 16; i++) add(new THREE.BoxGeometry(1.0, 0.012, 1.25), mat.paper, tray, R(-0.03, 0.03), 0.04 + i * 0.016, -0.35 + R(-0.03, 0.03)).rotation.y = R(-0.03, 0.03);
    const kinds = [['Invoice', '#d4452c'], ['Form', '#2a62c4'], ['Report', '#23857a']] as const, tex = kinds.map(([a, c]) => page(a, c));
    const trays = [-1.75, 0, 1.75].map((x, i) => {
      const q = group(g, x, 0, 1.25); q.rotation.y = 0;
      add(rbox(1.3, 0.1, 1.6, 0.04), [mat.coral, mat.blue, mat.teal][i], q, 0, 0.06, 0); for (const s of [-1, 1]) add(rbox(0.06, 0.3, 1.6, 0.02), [mat.coral, mat.blue, mat.teal][i], q, s * 0.63, 0.16, 0);
      for (let k = 0; k < 7 + i * 3; k++) add(new THREE.BoxGeometry(1.0, 0.012, 1.36), mat.paper, q, R(-0.02, 0.02), 0.12 + k * 0.015, R(-0.03, 0.03)).rotation.y = R(-0.03, 0.03);
      print(1.0, 1.36, tex[i], q, 0, 0.125 + (7 + i * 3) * 0.015, 0).rotation.x = -Math.PI / 2; return q;
    });
    const sheets = [0, 1, 2].map((i) => { const s = live(group(g)); const p = print(1.0, 1.36, tex[i], s); p.rotation.x = -Math.PI / 2; (p.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; p.castShadow = true; return s; });
    const agent = robot(g, 2.2, -0.75, -0.5, 1.1, 3);
    return {
      agent,
      update(t) {
        sheets.forEach((s, i) => {
          const u = ((t / 3.3 + i / 3) % 1); s.visible = u < 0.94;
          const out = smooth(u / 0.35), fly = smooth((u - 0.3) / 0.6), to = trays[i].position;
          s.position.set(lerp(-0.2, to.x, fly), lerp(0.98, 0.5 - fly * 0.2, fly) + Math.sin(fly * Math.PI) * 0.75, lerp(lerp(-1.4, 0.15, out), to.z, fly));
          s.rotation.set(Math.sin(fly * Math.PI) * 0.3, 0, Math.sin(fly * Math.PI) * 0.25 * (i - 1));
          if (u > 0.3 && u < 0.6) agent.look.copy(g.localToWorld(s.position.clone()));
        });
        agent.armL.rotation.x = -0.9 + Math.sin(t * 1.9) * 0.35;
      },
    };
  },

  voice(g) {
    // an operator's microphone and a wall of sound
    const n = 15, bars: THREE.Group[] = [];
    add(rbox(4.9, 0.3, 0.7, 0.08), mat.dark, g, 0, 0.15, -1.75);
    const bg = new THREE.CapsuleGeometry(0.1, 0.5, 6, 16);
    for (let i = 0; i < n; i++) { const b = live(group(g, (i - (n - 1) / 2) * 0.31, 1.35, -1.75)); add(bg, i % 3 === 1 ? mat.yellow : mat.white, b); bars.push(b); }
    const m = group(g, 1.15, 0, 0.75); add(cyl(0.5, 0.56, 0.12), mat.dark, m, 0, 0.06, 0);
    add(tube([[0, 0.1, 0], [0, 0.7, 0], [0.02, 1.15, 0.02]], 0.05), mat.alu, m); add(new THREE.CapsuleGeometry(0.3, 0.45, 8, 28), mat.alu, m, 0, 1.75, 0); add(cyl(0.312, 0.312, 0.1), mat.dark, m, 0, 1.62, 0);
    for (let i = 0; i < 6; i++) add(new THREE.TorusGeometry(0.303, 0.012, 6, 40), mat.dark, m, 0, 1.75 + i * 0.075 - 0.02, 0).rotation.x = Math.PI / 2;
    const u = new THREE.TorusGeometry(0.44, 0.035, 10, 40, Math.PI); add(u, mat.yellow, m, 0, 1.62, 0).rotation.z = Math.PI;
    const h = group(g, 2.0, 0, 1.9); add(rbox(0.5, 0.16, 0.7, 0.06), mat.white, h, 0, 0.08, 0); add(cyl(0.13, 0.13, 0.08), mat.yellow, h, 0, 0.18, 0);
    const agent = robot(g, -0.95, 0.75, 0.25, 1.25, 5);
    const band = group(agent.head); add(new THREE.TorusGeometry(0.56, 0.04, 10, 40, Math.PI), mat.dark, band, 0, 0.02, 0).scale.y = 0.82; band.userData.live = true; add(tube([[-0.55, -0.05, 0.02], [-0.5, -0.32, 0.32], [-0.22, -0.4, 0.45]], 0.022), mat.dark, band); add(ball(0.05, 14), mat.yellow, band, -0.2, -0.4, 0.45);
    return {
      agent,
      update(t) {
        const talk = 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.9));
        bars.forEach((b, i) => { const c = 1 - Math.abs(i - 7) / 10; b.scale.y = 0.45 + c * talk * (1.1 + 0.9 * Math.sin(t * 7 + i * 1.7) * Math.sin(t * 3.1 + i)); });
        agent.look.copy(g.localToWorld(V(1.15, 1.8, 1.6)));
        agent.armR.rotation.x = -0.9 - talk * 0.5 + Math.sin(t * 5) * 0.12; agent.armL.rotation.x = -0.3 - talk * 0.4 + Math.sin(t * 4.2) * 0.1;
      },
    };
  },

  health(g) {
    // a prescription read line by line
    const b = group(g, 0.2, 0, -0.6); b.rotation.x = -0.34; b.position.y = 0.1;
    add(rbox(2.7, 3.3, 0.1, 0.06), mat.wood, b, 0, 1.65, 0); add(rbox(0.9, 0.24, 0.16, 0.05), mat.alu, b, 0, 3.2, 0.08);
    add(rbox(0.12, 2.6, 0.12, 0.03), mat.dark, g, 0.2, 1.25, -2.0).rotation.x = 0.24;
    print(2.4, 2.95, texture(720, 885, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a62c4'; x.font = font(800, 60); x.fillText('Prescription', 50, 110); x.fillRect(50, 140, 620, 5); x.fillStyle = '#16181a'; x.font = font(650, 40); ['Paracetamol', 'Cetirizine', 'Vitamin D3'].forEach((s, i) => { x.fillStyle = '#16181a'; x.font = font(700, 44); x.fillText(s, 60, 240 + i * 175); x.font = font(450, 34); x.fillStyle = '#5b6164'; x.fillText(['500 mg, after food', '10 mg, at night', '60,000 IU, once a week'][i], 60, 290 + i * 175); }); x.strokeStyle = '#25385f'; x.lineWidth = 5; x.beginPath(); x.moveTo(470, 800); x.bezierCurveTo(500, 720, 530, 850, 560, 780); x.bezierCurveTo(590, 730, 600, 830, 660, 770); x.stroke(); }), b, 0, 1.56, 0.056);
    const hl = live(group(b, 0, 2.24, 0.09)); add(frameGeo(2.2, 0.55, 0.02, 0.035), mat.glow, hl).castShadow = false;
    bottle(g, 2.05, 0, 0.1, 1.15); bottle(g, 1.75, 0, 1.15, 0.8);
    const cap = (x: number, z: number, a: number, m1: THREE.Material) => { const c = group(g, x, 0.11, z); c.rotation.set(0, a, Math.PI / 2); add(new THREE.SphereGeometry(0.11, 18, 10, 0, 6.3, 0, 1.571), m1, c, 0, 0.1, 0); add(cyl(0.11, 0.11, 0.2, 18), m1, c, 0, 0, 0); add(new THREE.SphereGeometry(0.108, 18, 10, 0, 6.3, 1.571, 1.571), mat.white, c, 0, -0.18, 0); add(cyl(0.108, 0.108, 0.2, 18), mat.white, c, 0, -0.1, 0); };
    cap(0.6, 1.5, 0.4, mat.coral); cap(0.95, 1.9, -0.7, mat.yellow); cap(0.2, 1.95, 1.3, mat.teal); cap(1.35, 2.15, 0.2, mat.coral);
    const agent = robot(g, -1.75, 0.55, 0.6, 1.1, 7);
    return {
      agent,
      update(t) { const k = Math.floor(t / 1.7) % 3; hl.position.y = lerp(hl.position.y, 2.24 - k * 0.583, 0.12); agent.look.copy(g.localToWorld(V(0.3, hl.position.y, -0.4))); agent.armR.rotation.x = -1.5 + (2 - k) * -0.18; agent.armR.rotation.z = 0.5; },
    };
  },

  data(g) {
    const vals = [0.8, 1.25, 1.0, 1.75, 1.5, 2.3], bars = vals.map((_, i) => { const b = live(group(g, -0.75 + i * 0.58, 0, -0.35)); add(rbox(0.44, 1, 0.44, 0.04).translate(0, 0.5, 0), [mat.blue, mat.teal, mat.blue, mat.coral, mat.blue, mat.yellow][i], b); return b; });
    add(rbox(4, 0.1, 1.0, 0.04), mat.white, g, 0.65, 0.05, -0.35);
    screen(3.4, 1.9, 1020, 570, g, 0.3, 2.1, -1.9, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#16181a'; x.font = font(800, 52); x.fillText('Monthly sales', 44, 86); x.strokeStyle = '#dfe3e4'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(44, 180 + i * 105); x.lineTo(640, 180 + i * 105); x.stroke(); } x.strokeStyle = '#3f78d8'; x.lineWidth = 12; x.lineJoin = 'round'; x.beginPath(); [430, 380, 400, 310, 330, 240, 200].forEach((y, i) => (i ? x.lineTo(50 + i * 96, y) : x.moveTo(50, y))); x.stroke(); let a = -1.57; [[0.45, '#ffc400'], [0.3, '#3f78d8'], [0.25, '#f0654a']].forEach(([v, c]) => { x.strokeStyle = c as string; x.lineWidth = 58; x.beginPath(); x.arc(830, 320, 105, a, a + (v as number) * 6.283); x.stroke(); a += (v as number) * 6.283; }); });
    add(rbox(0.16, 1.1, 0.16, 0.03), mat.alu, g, 0.3, 0.55, -2.02); add(rbox(1.5, 0.08, 0.7, 0.03), mat.alu, g, 0.3, 0.04, -2.02);
    const agent = robot(g, -1.85, 0.75, 0.55, 1.1, 9);
    return { agent, update(t) { bars.forEach((b, i) => { b.scale.y = vals[i] * (0.86 + 0.14 * Math.sin(t * 0.9 + i * 1.3)); }); agent.look.copy(g.localToWorld(V(1.6, 1.8, -0.4))); agent.armR.rotation.x = -1.25 + Math.sin(t * 1.3) * 0.15; agent.armR.rotation.z = 0.35; } };
  },

  skills(g) {
    const names = ['Generative AI', 'Computer vision', 'Agents and LLMs', 'Deep learning', 'Voice AI', 'Languages', 'Databases', 'Deployment'];
    const rack = group(g, 0.5, 0, -0.9); add(rbox(4.5, 0.2, 1.5, 0.06), mat.white, rack, 0, 0.1, 0); add(rbox(4.5, 0.12, 1.5, 0.05), mat.white, rack, 0, 3.86, 0); for (const x of [-2.18, 0, 2.18]) for (const z of [-0.65, 0.65]) add(rbox(0.09, 3.7, 0.09, 0.015), mat.alu, rack, x, 1.95, z); add(rbox(4.4, 3.6, 0.05, 0.02), mat.grey, rack, 0, 2, -0.68);
    let cur = 1;
    const mods = names.map((n, i) => {
      const m = live(group(rack, i % 2 ? 1.09 : -1.09, 3.36 - Math.floor(i / 2) * 0.88, 0));
      add(rbox(2.02, 0.76, 1.25, 0.06), mat.white, m); add(rbox(1.86, 0.58, 0.04, 0.02), mat.dark, m, 0, 0, 0.62);
      const mk = (on: boolean) => { const d = decal(1.82, 0.54, texture(728, 216, (x, w, h) => { x.fillStyle = on ? '#ffc400' : '#1c1f21'; x.fillRect(0, 0, w, h); x.fillStyle = on ? '#141516' : '#f3f4f4'; x.font = font(750, 78); x.fillText(n, 34, 134); }), m, 0, 0, 0.645); d.userData.live = true; return d; };
      return { m, off: mk(false), on: mk(true) };
    });
    const agent = robot(g, -2.15, 1.75, 0.5, 1.0, 2);
    return {
      agent, select(i) { cur = i; agent.hop = 0.5; },
      update(t, dt) { mods.forEach((q, i) => { q.m.position.z += ((i === cur ? 0.5 : 0) - q.m.position.z) * Math.min(1, dt * 7); q.on.visible = i === cur; q.off.visible = i !== cur; }); agent.look.copy(rack.localToWorld(mods[cur].m.position.clone())); agent.armR.rotation.x = -1.3 + Math.sin(t * 1.5) * 0.08; },
    };
  },

  contact(g) {
    // outbox: the agent waves next to a mailbox
    const m = group(g, 1.2, 0, -0.5); add(rbox(0.22, 1.3, 0.22, 0.04), mat.dark, m, 0, 0.65, 0); add(cyl(0.45, 0.5, 0.1), mat.dark, m, 0, 0.05, 0);
    const s = new THREE.Shape(); s.moveTo(-0.62, 0); s.lineTo(0.62, 0); s.lineTo(0.62, 0.62); s.absarc(0, 0.62, 0.62, 0, Math.PI, false); s.closePath();
    add(extrude(s, 1.7, 0.03, 40).translate(0, 0, -0.85), mat.yellow, m, 0, 1.3, 0); add(rbox(0.82, 0.09, 0.05, 0.02), mat.dark, m, 0, 2.0, 0.88); add(rbox(0.06, 0.7, 0.09, 0.02), mat.coral, m, 0.68, 2.25, 0.2); add(rbox(0.06, 0.26, 0.4, 0.02), mat.coral, m, 0.68, 2.5, 0.38);
    const e = live(group(g, -0.2, 2.3, 1.1)); add(rbox(0.95, 0.62, 0.05, 0.02), mat.paper, e);
    const f = new THREE.Shape([[-0.46, 0.3], [0.46, 0.3], [0, -0.06]].map(([a, b]) => new THREE.Vector2(a, b))); add(extrude(f, 0.012, 0.006, 4), mat.white, e, 0, 0, 0.026); add(cyl(0.07, 0.07, 0.03, 20), mat.coral, e, 0, -0.04, 0.045).rotation.x = Math.PI / 2;
    const agent = robot(g, -1.35, 0.35, 0.1, 1.45, 4);
    return { agent, update(t) { const u = (t / 4.4) % 1, k = smooth((u - 0.35) / 0.5); e.visible = u < 0.88; e.position.set(lerp(-0.1, 1.2, k), 1.75 + Math.sin(t * 2) * 0.06 * (1 - k) + Math.sin(k * Math.PI) * 0.7 + k * 0.25, lerp(1.45, 0.35, k)); e.rotation.set(k * -0.3, -0.35 * (1 - k), 0.12 * (1 - k)); e.scale.setScalar(1 - smooth((u - 0.74) / 0.12) * 0.75); agent.armL.rotation.set(-0.3, 0, -2.3 + Math.sin(t * 7) * 0.35); agent.armR.rotation.x = -1.1; } };
  },

  /* ---------- projects ---------- */
  defectgen(g) {
    // a robot paints realistic defects on clean tiles
    const tile = (p: THREE.Object3D, w: number, t?: THREE.Texture) => { add(rbox(w, w, 0.09, 0.03), mat.steel, p); if (t) print(w * 0.96, w * 0.96, t, p, 0, 0, 0.05); };
    const metal = (kind: number) => texture(360, 360, (x, w, h) => { x.fillStyle = '#bcc3c6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '90,100,105'},${R(0.03, 0.12)})`; x.fillRect(0, R(0, h), w, R(1, 3)); } x.lineCap = 'round'; x.strokeStyle = '#454b4e'; if (kind === 1) for (let i = 0; i < 7; i++) { x.lineWidth = R(2, 7); x.beginPath(); x.moveTo(70 + i * 14, 80 + R(-10, 40)); x.lineTo(210 + i * 16, 250 + R(-30, 40)); x.stroke(); } if (kind === 2) { for (let i = 0; i < 40; i++) { const a = R(0, 6.28), r = R(0, 80); x.fillStyle = `rgba(150,72,24,${R(0.15, 0.5)})`; x.beginPath(); x.arc(180 + Math.cos(a) * r, 190 + Math.sin(a) * r * 0.8, R(8, 34), 0, 7); x.fill(); } } if (kind === 3) { x.lineWidth = 6; x.beginPath(); x.moveTo(60, 60); [[110, 120], [100, 170], [170, 210], [165, 260], [240, 300]].forEach(([a, b]) => x.lineTo(a, b)); x.moveTo(170, 210); x.lineTo(250, 190); x.stroke(); } if (kind === 4) { const q = x.createRadialGradient(165, 165, 10, 180, 180, 90); q.addColorStop(0, '#6c7478'); q.addColorStop(0.7, '#a7afb2'); q.addColorStop(0.88, '#eef1f2'); q.addColorStop(1, 'rgba(188,195,198,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); } });
    const kinds = [1, 2, 3, 4].map(metal), e = group(g, 0.55, 1.72, -0.75); e.rotation.x = -0.16; add(rbox(2.6, 2.6, 0.1, 0.05), mat.dark, e, 0, 0, -0.1); for (const s of [-1, 1]) add(rbox(0.12, 2.2, 0.12, 0.03), mat.dark, g, 0.55 + s * 0.9, 0.75, -1.15).rotation.x = 0.3; add(rbox(2.6, 0.1, 0.34, 0.04), mat.dark, e, 0, -1.25, 0.08);
    const clean = group(e); tile(clean, 2.3, metal(0));
    const faces = kinds.map((t) => { const f = live(print(2.2, 2.2, t, e, 0, 0, 0.06)); (f.material as any).transparent = true; return f; });
    const fr = live(group(e, 0, 0, 0.1)); add(frameGeo(1.5, 1.5, 0.02, 0.04), mat.glow, fr).castShadow = false;
    [[1.75, 1.35, 1, 0.2], [0.75, 1.75, 2, -0.15], [2.15, 0.45, 3, 0.05]].forEach(([x, z, k, a]) => { for (let i = 0; i < 3; i++) { const q = group(g, x + R(-0.04, 0.04), 0.06 + i * 0.1, z); q.rotation.set(-Math.PI / 2, 0, a + R(-0.1, 0.1)); tile(q, 0.95, i === 2 ? kinds[k - 1] : undefined); } });
    const agent = robot(g, -1.55, 0.6, 0.65, 1.2, 6);
    const brush = group(agent.hand); brush.rotation.x = 1.2; add(cyl(0.035, 0.03, 0.7, 14), mat.wood, brush, 0, 0.2, 0); add(cyl(0.05, 0.04, 0.12, 14), mat.alu, brush, 0, 0.58, 0); add(lathe([[0.045, 0], [0.06, 0.08], [0.03, 0.2], [0, 0.26]], 16), mat.dark, brush, 0, 0.63, 0);
    return { agent, update(t) { const T = 4, k = Math.floor(t / T) % 4, u = (t % T) / T; faces.forEach((f, i) => { f.visible = i === k; if (i === k) (f.material as THREE.Material).opacity = smooth(u / 0.5) * (1 - smooth((u - 0.92) / 0.08)); }); fr.visible = u > 0.56 && u < 0.93; const w = u < 0.5 ? 1 : 0; agent.armR.rotation.x = -1.65 + Math.sin(t * 6) * 0.25 * w; agent.armR.rotation.z = 0.35 + Math.cos(t * 4.4) * 0.22 * w; agent.look.copy(g.localToWorld(V(0.4, 1.7, -0.6))); } };
  },

  pdf(g) {
    const b = group(g, -0.35, 1.75, -1.0); b.rotation.set(-0.12, 0.14, 0); add(rbox(2.35, 3.2, 0.08, 0.04), mat.paper, b, 0.08, -0.05, -0.12); add(rbox(2.35, 3.2, 0.08, 0.04), mat.paper, b);
    print(2.25, 3.1, texture(700, 965, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#d4452c'; x.fillRect(48, 52, 130, 62); x.fillStyle = '#fff'; x.font = font(800, 44); x.fillText('PDF', 64, 99); x.fillStyle = '#16181a'; x.font = font(800, 54); x.fillText('Annual report', 48, 200); x.fillStyle = '#cfd4d6'; for (let i = 0; i < 17; i++) x.fillRect(48, 250 + i * 38, 600 - ((i * 97) % 190), 13); x.fillStyle = '#ffe07a'; x.fillRect(44, 472, 520, 28); x.fillRect(44, 510, 400, 28); x.fillStyle = '#6b7174'; x.fillRect(48, 478, 500, 13); x.fillRect(48, 516, 380, 13); }), b, 0, 0, 0.046);
    add(rbox(2.7, 0.16, 0.8, 0.05), mat.dark, g, -0.35, 0.08, -0.85);
    const bub = (w: number, h: number, x: number, y: number, z: number, m: THREE.Material, q: string, c: string, left: boolean) => { const u = live(group(g, x, y, z)); u.rotation.y = -0.1; add(rbox(w, h, 0.16, 0.14), m, u); const s = new THREE.Shape([[0, 0], [0.3, 0], [left ? 0 : 0.3, -0.26]].map(([a, d]) => new THREE.Vector2(a, d))); add(extrude(s, 0.12, 0.01, 4).translate(0, 0, -0.06), m, u, left ? -w / 2 + 0.25 : w / 2 - 0.55, -h / 2 + 0.02, 0); decal(w * 0.9, h * 0.8, texture(Math.round(w * 260), Math.round(h * 230), (t, tw, th) => { t.fillStyle = c; t.font = font(650, 50); q.split('|').forEach((l, i, a) => t.fillText(l, 14, th / 2 + 18 + (i - (a.length - 1) / 2) * 60)); }), u, 0, 0, 0.09, true); return u; };
    const q1 = bub(1.95, 0.62, 1.55, 2.95, 0.1, mat.dark, 'What grew most?', '#fff', false), q2 = bub(2.05, 0.9, 1.4, 1.85, 0.6, mat.yellow, 'Exports, as|page 12 shows.', '#141516', true);
    const agent = robot(g, 1.55, 1.35, -0.25, 1.0, 8);
    return { agent, update(t) { const u = (t / 5) % 1, pop = (a: number) => Math.max(0.001, smooth((u - a) / 0.1) * (1 - smooth((u - 0.93) / 0.07))); q1.scale.setScalar(pop(0.05)); q2.scale.setScalar(pop(0.4)); q1.position.y = 2.95 + Math.sin(t * 1.2) * 0.04; q2.position.y = 1.85 + 0.35 + Math.sin(t * 1.2 + 1) * 0.04; agent.look.copy(g.localToWorld(V(u < 0.38 ? -0.4 : 0.6, 2, u < 0.38 ? -0.8 : 6))); agent.armL.rotation.x = u > 0.38 ? -1.3 : -0.2; } };
  },

  truthlens(g) {
    // half photograph, half generated: the lens finds the seam
    const portrait = texture(600, 720, (x, w, h) => {
      const face = () => { const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#8fc1e3'); q.addColorStop(1, '#dbeaf2'); x.fillStyle = q; x.fillRect(0, 0, w, h); x.fillStyle = '#2f4d80'; x.beginPath(); x.ellipse(300, 760, 250, 220, 0, 0, 7); x.fill(); x.fillStyle = '#b87a52'; x.fillRect(250, 470, 100, 110); x.fillStyle = '#231a17'; x.beginPath(); x.ellipse(300, 285, 178, 200, 0, 0, 7); x.fill(); x.fillStyle = '#c98b60'; x.beginPath(); x.ellipse(300, 345, 140, 172, 0, 0, 7); x.fill(); x.fillStyle = '#231a17'; x.beginPath(); x.ellipse(300, 205, 150, 66, 0, 0, 7); x.fill(); for (const s of [-1, 1]) { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(300 + s * 58, 340, 27, 15, 0, 0, 7); x.fill(); x.fillStyle = '#231a17'; x.beginPath(); x.arc(300 + s * 58, 340, 12, 0, 7); x.fill(); x.fillRect(300 + s * 58 - 32, 302, 64, 9); } x.strokeStyle = '#9b6240'; x.lineWidth = 7; x.beginPath(); x.moveTo(300, 350); x.lineTo(288, 402); x.lineTo(308, 405); x.stroke(); x.strokeStyle = '#8d3b32'; x.lineWidth = 11; x.beginPath(); x.arc(300, 420, 48, 0.5, 2.64); x.stroke(); };
      face(); const n = 24, d = x.getImageData(0, 0, w, h).data; for (let yy = 0; yy < h / n; yy++) for (let xx = Math.floor(w / 2 / n); xx < w / n; xx++) { const i = ((yy * n + n / 2) * w + xx * n + n / 2) * 4, j = R(-22, 22); x.fillStyle = `rgb(${d[i] + j},${d[i + 1] + j * 0.6},${d[i + 2] + j * 1.3})`; x.fillRect(xx * n, yy * n, n + 1, n + 1); } });
    const f = group(g, 0.45, 2.0, -1.05); f.rotation.x = -0.1; add(rbox(3.1, 3.7, 0.14, 0.05), mat.wood, f); add(rbox(2.8, 3.4, 0.05, 0.02), mat.white, f, 0, 0, 0.07); print(2.6, 3.12, portrait, f, 0, 0, 0.1); add(rbox(2.6, 0.2, 0.9, 0.05), mat.dark, g, 0.45, 0.1, -0.95);
    const L = live(group(g, 0.5, 2.1, 0)); add(new THREE.TorusGeometry(0.62, 0.075, 14, 56), mat.dark, L); add(new THREE.TorusGeometry(0.55, 0.03, 10, 56), mat.yellow, L, 0, 0, 0.02); const gl = add(new THREE.CircleGeometry(0.56, 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, roughness: 0, depthWrite: false }), L); gl.castShadow = false; gl.userData.live = true; const hd = group(L); hd.rotation.z = 0.7; add(cyl(0.075, 0.095, 0.95, 20), mat.dark, hd, 0, -1.12, 0); add(cyl(0.08, 0.08, 0.12, 20), mat.alu, hd, 0, -0.68, 0);
    const agent = robot(g, -1.7, 0.95, 0.5, 1.1, 10);
    return { agent, update(t) { L.position.set(0.5 + Math.sin(t * 0.7) * 0.85, 2.25 + Math.sin(t * 1.1) * 0.5, -0.35); agent.look.copy(g.localToWorld(L.position.clone())); agent.armR.rotation.x = -1.3 - (L.position.y - 2.2) * 0.4; agent.armR.rotation.z = 0.3; } };
  },

  agri(g) {
    add(rbox(5.0, 0.24, 3.2, 0.08), mat.soil, g, 0, 0.12, -0.8);
    const lf = (l: number, w: number) => { const s = new THREE.PlaneGeometry(w, l, 4, 8); s.translate(0, l / 2, 0); const p = s.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / l; p.setX(i, p.getX(i) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.08)) * 1.1); p.setZ(i, Math.abs(p.getX(i)) * 0.5 - v * v * l * 0.45); } s.computeVertexNormals(); return s; };
    const small = lf(0.62, 0.26), big = lf(1.15, 0.6), sway: THREE.Group[] = [];
    for (let r = 0; r < 4; r++) { const row = live(group(g, 0, 0.22, -2.05 + r * 0.82)); sway.push(row); add(rbox(4.7, 0.14, 0.42, 0.07), mat.soil, row, 0, 0.02, 0); for (let c = 0; c < 8; c++) { const p = group(row, -2.05 + c * 0.58, 0.05, 0), k = R(0.75, 1.15); p.scale.setScalar(k); for (let i = 0; i < 7; i++) { const l = add(small, i % 2 ? mat.green : mat.greenDark, p); l.rotation.set(-0.35 - (i % 3) * 0.2, 0, 0); const h = group(p); h.rotation.y = i * 0.9 + R(0, 0.4); h.add(l); } if (r % 2) add(ball(0.07, 12), mat.coral, p, R(-0.1, 0.1), 0.34, 0.12); } }
    const hero = live(group(g, 0.85, 0, 1.65)); add(lathe([[0, 0], [0.3, 0], [0.42, 0.5], [0.46, 0.52], [0.46, 0.6], [0.38, 0.6], [0.36, 0.52], [0, 0.5]]), mat.coral, hero); add(tube([[0, 0.5, 0], [0.03, 1.0, 0], [0, 1.5, 0]], 0.04), mat.green, hero); for (let i = 0; i < 6; i++) { const h = group(hero, 0, 0.75 + i * 0.13, 0); h.rotation.y = i * 2.2 + 0.4; const l = add(big, i % 2 ? mat.green : mat.greenDark, h); l.rotation.x = 0.75; l.scale.set(0.9, 1, -1); }
    const sick = group(hero, 0.05, 1.45, 0.12); sick.rotation.set(-0.15, 0, 0.1); add(lf(1.2, 0.85), mat.green, sick); for (const [x, y, r] of [[-0.12, 0.5, 0.07], [0.12, 0.62, 0.055], [0.02, 0.35, 0.05], [-0.05, 0.78, 0.04], [0.18, 0.42, 0.035]]) add(new THREE.CircleGeometry(r, 18), mat.wood, sick, x, y, 0.09).castShadow = false;
    const fr = live(group(hero, 0, 2.0, 0.25)); add(frameGeo(0.85, 1.0, 0.03, 0.035), mat.glow, fr).castShadow = false;
    const agent = robot(g, -1.1, 1.75, 0.35, 1.0, 12);
    return { agent, update(t) { sway.forEach((s, i) => (s.rotation.x = Math.sin(t * 1.3 + i) * 0.025)); hero.rotation.z = Math.sin(t * 1.1) * 0.02; fr.visible = (t % 3) > 0.7; agent.look.copy(g.localToWorld(V(0.85, 1.9, 1.7))); agent.armR.rotation.x = -1.4 + Math.sin(t * 1.4) * 0.1; } };
  },

  education(g) {
    const books = (x: number, z: number, ms: THREE.Material[], n: number, label: string) => { const s = group(g, x, 0, z); let y = 0; for (let i = 0; i < n; i++) { const h = 0.3 + R(0, 0.1), w = 1.9 - i * 0.07, b = group(s, R(-0.05, 0.05), y, R(-0.04, 0.04)); b.rotation.y = R(-0.13, 0.13); add(rbox(w - 0.1, h - 0.08, 1.3, 0.02), mat.paper, b, 0.02, h / 2, 0); add(rbox(w, 0.045, 1.42, 0.02), ms[i % ms.length], b, 0, 0.022, 0); add(rbox(w, 0.045, 1.42, 0.02), ms[i % ms.length], b, 0, h - 0.022, 0); add(rbox(w, h, 0.07, 0.03), ms[i % ms.length], b, 0, h / 2, 0.7); if (i === n - 2) decal(w * 0.9, h * 0.72, texture(760, 130, (c, _w, th) => { c.fillStyle = '#fff'; c.font = font(750, 76); c.fillText(label, 14, th / 2 + 26); }), b, 0, h / 2, 0.74, true); y += h; } return { s, y }; };
    const a = books(-0.95, -0.7, [mat.navy, mat.coral, mat.blue], 5, 'Mumbai, BCA'), b = books(1.25, -0.9, [mat.teal, mat.navy, mat.greenDark], 4, 'IIT Ropar, AI');
    const cap = live(group(a.s, 0, a.y, 0)); add(lathe([[0, 0], [0.5, 0], [0.48, 0.3], [0, 0.32]]), mat.dark, cap); add(rbox(1.5, 0.07, 1.5, 0.02), mat.dark, cap, 0, 0.34, 0).rotation.y = 0.78; add(cyl(0.05, 0.05, 0.05), mat.yellow, cap, 0, 0.4, 0); add(tube([[0, 0.4, 0], [0.5, 0.4, 0.35], [0.72, 0.3, 0.5], [0.74, -0.12, 0.52]], 0.02), mat.yellow, cap); add(cyl(0.045, 0.07, 0.25, 12), mat.yellow, cap, 0.74, -0.2, 0.52);
    const c = group(b.s, 0, b.y, 0); add(rbox(0.75, 0.5, 0.6, 0.08), mat.dark, c, 0, 0.25, 0); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) add(rbox(0.05, 0.05, 0.16, 0.01), mat.gold, c, -0.28 + i * 0.14, 0.12, s * 0.34); add(rbox(0.4, 0.02, 0.32, 0.01), mat.yellow, c, 0, 0.505, 0);
    const agent = robot(g, 2.1, 1.5, -0.35, 1.0, 14); const bk = group(agent.hand); bk.position.set(-0.3, 0.02, 0.08); add(rbox(0.62, 0.05, 0.42, 0.02), mat.coral, bk); add(rbox(0.56, 0.05, 0.38, 0.01), mat.paper, bk, 0, 0.04, 0);
    return { agent, update(t) { cap.position.y = a.y + Math.max(0, Math.sin(t * 0.9)) * 0.22; cap.rotation.y = Math.sin(t * 0.45) * 0.2; agent.look.copy(agent.root.localToWorld(V(Math.sin(t * 0.8) * 0.4, 0.5, 1.1))); agent.armR.rotation.x = -0.55; agent.armL.rotation.x = -0.55; } };
  },

  achievements(g) {
    ([[0, 1.25, mat.white], [-1.55, 0.85, mat.white], [1.55, 0.85, mat.white]] as const).forEach(([x, h, m]) => { add(rbox(1.45, h, 1.4, 0.06), m, g, x, h / 2, -0.8); add(rbox(1.47, 0.1, 1.42, 0.03), mat.yellow, g, x, h - 0.12, -0.8); });
    const cup = live(group(g, 0, 1.25, -0.8)); add(lathe([[0, 0], [0.36, 0], [0.36, 0.14], [0.14, 0.24], [0.09, 0.45], [0.16, 0.56], [0.42, 0.75], [0.54, 1.1], [0.57, 1.42], [0.53, 1.42], [0.48, 1.1], [0.36, 0.82], [0, 0.72]]), mat.gold, cup); for (const s of [-1, 1]) add(tube([[s * 0.52, 1.28, 0], [s * 0.86, 1.25, 0], [s * 0.8, 0.88, 0], [s * 0.4, 0.78, 0]], 0.05), mat.gold, cup);
    const medal = (x: number, y: number, n: string, ribbon: THREE.Material) => { const m = live(group(g, x, y, -0.8)); for (const s of [-1, 1]) add(rbox(0.16, 0.75, 0.03, 0.01), ribbon, m, s * 0.13, 0.98, 0).rotation.z = s * -0.3; const d = add(cyl(0.42, 0.42, 0.09, 48), mat.gold, m, 0, 0.42, 0.03); d.rotation.x = Math.PI / 2; decal(0.6, 0.3, texture(300, 150, (c) => { c.fillStyle = '#4a3200'; c.font = font(850, 100); c.textAlign = 'center'; c.fillText(n, 150, 110); }), m, 0, 0.42, 0.085, true); return m; };
    const ms = [medal(-1.55, 0.85, 'IBM', mat.blue), medal(1.55, 0.85, 'AWS', mat.coral)];
    const flags = [-2.35, 2.35].map((x) => { const f = live(group(g, x, 0, -2.0)); add(cyl(0.035, 0.035, 3.1, 12), mat.alu, f, 0, 1.55, 0); const q = new THREE.PlaneGeometry(1.15, 0.72, 14, 4); q.translate(0.575 * -Math.sign(x), 0, 0); const o = live(add(q, new THREE.MeshStandardMaterial({ color: YELLOW, side: THREE.DoubleSide, roughness: 0.7 }), f, 0, 2.68, 0)); return o; });
    const cf = 46, conf = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.012, 0.055), new THREE.MeshStandardMaterial({ roughness: 0.6 }), cf), cc = new THREE.Color(), d = new THREE.Object3D(); for (let i = 0; i < cf; i++) conf.setColorAt(i, cc.set([YELLOW, 0xf0654a, 0x3f78d8, 0x2fa79a][i % 4])); conf.frustumCulled = false; g.add(conf);
    const agent = robot(g, 0.1, 1.55, -0.1, 0.85, 13);
    return { agent, update(t) { cup.rotation.y = t * 0.6; ms.forEach((m, i) => (m.rotation.y = Math.sin(t * 0.9 + i) * 0.35)); flags.forEach((o, k) => { const p = (o.geometry as THREE.PlaneGeometry).attributes.position; for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)); p.setZ(i, Math.sin(x * 5 - t * 4 + k) * 0.09 * x); } p.needsUpdate = true; o.geometry.computeVertexNormals(); }); for (let i = 0; i < cf; i++) { const a = i * 2.399, r = 0.4 + ((i * 0.37) % 2), y = 3.6 - ((t * 0.55 + i * 0.171) % 3.5); d.position.set(Math.cos(a) * r, y, -0.4 + Math.sin(a) * r); d.rotation.set(t * 2 + i, t * 1.4 + i, i); d.updateMatrix(); conf.setMatrixAt(i, d.matrix); } conf.instanceMatrix.needsUpdate = true; agent.armL.rotation.set(0, 0, -2.4 + Math.sin(t * 6) * 0.25); agent.armR.rotation.set(0, 0, 2.4 - Math.sin(t * 6) * 0.25); agent.look.copy(g.localToWorld(V(0.4, 2.4, 6))); } };
  },
};

export const GRID = 7;
export const PLACE: Record<StationId, [number, number, string]> = {
  retail: [-7, -7, 'Retail'], vision: [0, -7, 'Vision'], skills: [7, -7, 'Skills'],
  documents: [-7, 0, 'Documents'], voice: [7, 0, 'Voice'],
  health: [-7, 7, 'Healthcare'], data: [0, 7, 'Dashboards'], contact: [7, 7, 'Outbox'],
  defectgen: [18, -7, 'DefectGen'], pdf: [25, -7, 'PDF Q&A Bot'],
  truthlens: [18, 0, 'TruthLens'], agri: [25, 0, 'AgriSahayak'],
  education: [18, 7, 'Education'], achievements: [25, 7, 'Achievements'],
};
export function makeStation(id: StationId, scene: THREE.Object3D): Station {
  const [x, z] = PLACE[id], root = group(scene, x, TOP, z);
  s0 = 11 + id.length * 97;
  return { id, root, ...build[id](root) };
}
export { TOP };
