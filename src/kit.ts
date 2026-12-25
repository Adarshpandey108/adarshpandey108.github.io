import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const YELLOW = 0xffc400;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const std = (color: number, roughness = 0.5, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

/** One shared palette, so everything on the floor batches well and looks like one product family. */
export const mat = {
  white: std(0xf4f5f5, 0.42),
  grey: std(0xc3c9cc, 0.5),
  dark: std(0x1c1f21, 0.42, 0.2),
  rubber: std(0x232628, 0.8),
  alu: std(0xd5dadd, 0.3, 0.8),
  steel: std(0xb4babd, 0.24, 1),
  yellow: std(YELLOW, 0.45),
  paper: std(0xffffff, 0.85),
  wood: std(0xc8935a, 0.7),
  soil: std(0x7a5236, 0.95),
  green: std(0x4f9d45, 0.6, 0, { side: THREE.DoubleSide }),
  greenDark: std(0x357a38, 0.6, 0, { side: THREE.DoubleSide }),
  coral: std(0xf0654a, 0.55),
  blue: std(0x3f78d8, 0.55),
  teal: std(0x2fa79a, 0.55),
  navy: std(0x25385f, 0.6),
  gold: std(0xf7bd36, 0.3, 0.55),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x0c1c38, roughness: 0.05, metalness: 0.5, clearcoat: 1 }),
  glow: new THREE.MeshBasicMaterial({ color: YELLOW }),
  ink: new THREE.MeshBasicMaterial({ color: 0x141516 }),
};

export function add(geo: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  parent.add(o);
  return o;
}
export function group(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export const rbox = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.02, h / 2.02, d / 2.02));
export const cyl = (a: number, b: number, h: number, n = 40) => new THREE.CylinderGeometry(a, b, h, n);
export const ball = (r: number, n = 28) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
export const lathe = (p: number[][], n = 48) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);
export const tube = (p: number[][], r: number, seg = 40, rad = 8) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(([x, y, z]) => V(x, y, z))), seg, r, rad);
export const extrude = (s: THREE.Shape, depth: number, bevel = 0.015, curve = 32) =>
  new THREE.ExtrudeGeometry(s, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: curve });

export function texture(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export const font = (weight: number, px: number) => `${weight} ${px}px "Archivo Variable", sans-serif`;

/** A flat, unlit picture (screens, labels). */
export function decal(w: number, h: number, t: THREE.Texture, parent: THREE.Object3D, x = 0, y = 0, z = 0, transparent = false) {
  const m = new THREE.MeshBasicMaterial({ map: t, transparent, depthWrite: !transparent, polygonOffset: true, polygonOffsetFactor: -2 });
  const o = add(new THREE.PlaneGeometry(w, h), m, parent, x, y, z);
  o.castShadow = o.receiveShadow = false;
  return o;
}
/** A lit picture (paper, tiles). */
export function print(w: number, h: number, t: THREE.Texture, parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const o = add(new THREE.PlaneGeometry(w, h), std(0xffffff, 0.8, 0, { map: t, polygonOffset: true, polygonOffsetFactor: -2 }), parent, x, y, z);
  o.castShadow = false;
  return o;
}

/** Yellow detection frame drawn as thin 3D bars. */
export function frameGeo(w: number, h: number, d: number, t = 0.025) {
  const g: THREE.BufferGeometry[] = [];
  const bar = (a: number, b: number, c: number, x: number, y: number, z: number) => { const q = new THREE.BoxGeometry(a, b, c); q.translate(x, y, z); g.push(q); };
  for (const y of [-1, 1]) for (const z of [-1, 1]) bar(w + t, t, t, 0, (y * h) / 2, (z * d) / 2);
  for (const x of [-1, 1]) for (const z of [-1, 1]) bar(t, h + t, t, (x * w) / 2, 0, (z * d) / 2);
  for (const x of [-1, 1]) for (const y of [-1, 1]) bar(t, t, d + t, (x * w) / 2, (y * h) / 2, 0);
  return mergeGeometries(g)!;
}

/** Merge every static mesh under `root` by material. Subtrees marked `live` stay separate and are fused on their own. */
export function fuse(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const by = new Map<THREE.Material, { geos: THREE.BufferGeometry[]; cast: boolean }>();
  const gone: THREE.Mesh[] = [];
  const live: THREE.Object3D[] = [];
  const walk = (o: THREE.Object3D) => {
    for (const c of o.children) {
      if (c.userData.live) { live.push(c); continue; }
      const m = c as THREE.Mesh;
      if (m.isMesh && !(m as any).isInstancedMesh) {
        const material = m.material as THREE.MeshStandardMaterial;
        let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        g.applyMatrix4(inv.clone().multiply(m.matrixWorld));
        for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(k === 'uv' && material.map)) g.deleteAttribute(k);
        g.clearGroups();
        const e = by.get(material) ?? { geos: [], cast: m.castShadow };
        e.geos.push(g);
        by.set(material, e);
        gone.push(m);
      }
      walk(c);
    }
  };
  walk(root);
  gone.forEach((m) => { m.parent!.remove(m); });
  by.forEach(({ geos, cast }, m) => {
    const o = new THREE.Mesh(mergeGeometries(geos)!, m);
    o.castShadow = cast;
    o.receiveShadow = !(m as any).isMeshBasicMaterial;
    root.add(o);
  });
  live.forEach(fuse);
  return root;
}
export const live = <T extends THREE.Object3D>(o: T): T => { o.userData.live = true; return o; };

export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
export const smooth = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
