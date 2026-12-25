import * as THREE from 'three';
import { V, YELLOW, add, cyl, damp, decal, font, fuse, group, lathe, lerp, mat, rbox, smooth, texture } from './kit';
import { robot } from './robot';
import { PLACE, TOP, makeStation, type Station, type StationId } from './stations';

export interface Stop { station: StationId | 'hub'; az: number; el: number; dist: number; y?: number; dx?: number }
interface Pose { x: number; y: number; z: number; az: number; el: number; dist: number }

export const REGION = { x0: -13, z0: -13, w: 44, h: 26 };
const NIGHT = new THREE.Color(0x14171a);

/** Orthogonal cable route along the gaps between platforms, with rounded corners. */
function route(points: number[][]) {
  const path = new THREE.CurvePath<THREE.Vector3>(), p = points.map(([x, z]) => V(x, 0.09, z)), r = 0.55;
  let from = p[0];
  for (let i = 1; i < p.length; i++) {
    const last = i === p.length - 1, dir = p[i].clone().sub(p[i - 1]).normalize();
    const cut = last ? p[i] : p[i].clone().addScaledVector(dir, -Math.min(r, p[i].distanceTo(p[i - 1]) / 2));
    path.add(new THREE.LineCurve3(from, cut));
    if (!last) { const nd = p[i + 1].clone().sub(p[i]).normalize(), out = p[i].clone().addScaledVector(nd, Math.min(r, p[i + 1].distanceTo(p[i]) / 2)); path.add(new THREE.QuadraticBezierCurve3(cut, p[i], out)); from = out; }
  }
  return path;
}
const ROUTES: Record<StationId, number[][]> = {
  documents: [[-1.6, 0], [-4.25, 0]], voice: [[1.6, 0], [4.25, 0]], vision: [[0, -1.6], [0, -4.25]], data: [[0, 1.6], [0, 4.25]],
  retail: [[-1, -1.2], [-1, -3.5], [-7, -3.5], [-7, -4.25]], health: [[-1, 1.2], [-1, 3.5], [-7, 3.5], [-7, 4.25]],
  skills: [[1, -1.2], [1, -3.85], [7, -3.85], [7, -4.25]], contact: [[0.6, 1.4], [0.6, 3.95], [7, 3.95], [7, 4.25]],
  defectgen: [[1.3, -1], [1.3, -3.55], [18, -3.55], [18, -4.25]], pdf: [[1.6, -0.8], [1.6, -3.2], [25, -3.2], [25, -4.25]],
  truthlens: [[1.6, 0.8], [1.6, 3.15], [18, 3.15], [18, 2.75]], agri: [[1.85, 0.6], [1.85, 2.98], [25, 2.98], [25, 2.75]],
  education: [[1.3, 1], [1.3, 3.4], [18, 3.4], [18, 4.25]], achievements: [[1, 1.2], [1, 3.65], [25, 3.65], [25, 4.25]],
};

export async function createWorld(canvas: HTMLCanvasElement, stops: Stop[], still: boolean) {
  const small = matchMedia('(max-width: 860px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio, small ? 1.6 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene(), bg = NIGHT.clone();
  scene.background = bg;
  const fog = new THREE.Fog(bg, 45, 105);
  fog.color = bg; // shared, so the horizon matches the background
  scene.fog = fog;
  { // softbox studio, only used for reflections
    const e = new THREE.Scene(); e.background = new THREE.Color(0x80868a);
    for (const [x, y, z, w, h, d, i] of [[0, 9, 0, 9, 0.2, 5, 5], [-9, 4, 4, 0.2, 7, 5, 3.2], [9, 3, 6, 0.2, 6, 2, 4], [0, 3, 11, 5, 5, 0.2, 1.6], [0, -6, 0, 20, 0.2, 20, 0.6]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i) })); m.position.set(x, y, z); e.add(m); }
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(e, 0.02).texture; pm.dispose();
  }
  const key = new THREE.DirectionalLight(0xfffaf0, 0.28), hemi = new THREE.HemisphereLight(0xffffff, 0xaab0b4, 0.16), lamp = new THREE.PointLight(0xffe3b8, 0, 16, 1.6);
  key.castShadow = true; key.shadow.mapSize.setScalar(small ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.radius = 4;
  scene.environmentIntensity = 0.1;
  scene.add(key, key.target, hemi, lamp);

  /* ground: baked soft shadows are multiplied in by world position */
  const shade = { value: null as THREE.Texture | null };
  const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true; shade.value = blank;
  const spots = Object.values(PLACE).map(([x, z]) => new THREE.Vector4(x, z, 2.95, 0)); spots.push(new THREE.Vector4(0, 0, 2.6, 0));
  const ground = (color: number, roughness: number) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness });
    m.onBeforeCompile = (s) => {
      s.uniforms.shade = shade; s.uniforms.spots = { value: spots };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;uniform sampler2D shade;uniform vec4 spots[15];').replace('#include <color_fragment>', `#include <color_fragment>
        vec2 gu=vec2((vGW.x-(${REGION.x0.toFixed(1)}))/${REGION.w.toFixed(1)},(vGW.z-(${REGION.z0.toFixed(1)}))/${REGION.h.toFixed(1)});
        vec2 ge=smoothstep(vec2(0.),vec2(.03),gu)*smoothstep(vec2(0.),vec2(.03),1.-gu);
        float sh=mix(1.,texture2D(shade,vec2(gu.x,1.-gu.y)).r,ge.x*ge.y);
        for(int i=0;i<15;i++){vec2 q=abs(vGW.xz-spots[i].xy);sh=mix(sh,1.,spots[i].w*(1.-smoothstep(spots[i].z-.35,spots[i].z,max(q.x,q.y))));}
        diffuseColor.rgb*=sh;`);
    };
    return m;
  };
  const floorMat = ground(0x3c4144, 0.8), plateMat = ground(0xf3f5f5, 0.6);
  const floor = add(new THREE.PlaneGeometry(400, 400), floorMat, scene); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const plates = group(scene), signs = group(scene);
  const inkSign = (t: string) => texture(900, 130, (c, _w, h) => { c.fillStyle = '#141516'; c.font = font(780, 96); c.fillText(t, 6, h - 34); });

  /* hub: the Router agent */
  const hub = group(scene);
  add(lathe([[0, 0], [2.05, 0], [2.1, 0.05], [2.1, 0.28], [2.0, 0.36], [1.55, 0.4], [1.5, 0.52], [0, 0.52]], 96), mat.white, hub);
  add(lathe([[2.105, 0.12], [2.125, 0.13], [2.125, 0.2], [2.105, 0.21]], 96), mat.yellow, hub);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, j = add(cyl(0.07, 0.07, 0.07, 16), i % 3 ? mat.dark : mat.yellow, hub, Math.sin(a) * 1.77, 0.4, Math.cos(a) * 1.77); j.receiveShadow = false; }
  const router = robot(hub, 0, 0, -0.5, 2.15, 0); router.root.position.y = 0.5;

  /* stations, platforms, cables */
  const ids = Object.keys(PLACE) as StationId[], stations = {} as Record<StationId, Station>;
  const cables = {} as Record<StationId, { path: THREE.CurvePath<THREE.Vector3>; m: THREE.MeshStandardMaterial; len: number; heat: number; ph: number }>;
  const plate = rbox(5.7, TOP, 5.7, 0.12), yel = new THREE.Color(YELLOW), cold = new THREE.Color(0x596165);
  for (const id of ids) {
    const [x, z, label] = PLACE[id];
    add(plate, plateMat, plates, x, TOP / 2, z);
    const s = decal(2.7, 0.39, inkSign(label), signs, x - 1.32, TOP + 0.004, z + 2.55, true); s.rotation.x = -Math.PI / 2;
    stations[id] = makeStation(id, scene);
    const path = route(ROUTES[id]), len = path.getLength(), m = new THREE.MeshStandardMaterial({ color: cold, roughness: 0.55 });
    const c = add(new THREE.TubeGeometry(path as any, Math.round(len * 5) + 12, 0.055, 8), m, scene); c.castShadow = false;
    cables[id] = { path, m, len, heat: 0, ph: Math.random() };
    await new Promise((r) => setTimeout(r)); // keep the page responsive while building
  }
  fuse(plates); fuse(hub); ids.forEach((id) => fuse(stations[id].root));
  const PK = 4, beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 16, 12), mat.glow, ids.length * PK), d = new THREE.Object3D(); beads.frustumCulled = false; scene.add(beads);

  if (!(import.meta.env.DEV && location.search.includes('bake'))) new THREE.TextureLoader().load('./shade.webp', (t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; shade.value = t; });

  /* camera */
  const cam = new THREE.PerspectiveCamera(28, 1, 1, 260);
  const poseOf = (s: Stop): Pose => { const p = s.station === 'hub' ? [0, 0] : PLACE[s.station]; const tall = innerWidth / innerHeight < 0.8; return { x: (p[0] as number) + (s.dx ?? 0), y: s.y ?? 1.5, z: p[1] as number, az: s.az, el: s.el, dist: s.dist * (tall ? 1.45 : innerWidth / innerHeight < 1.5 ? 1.15 : 1) }; };
  let poses = stops.map(poseOf);
  const mix = (a: Pose, b: Pose, f: number): Pose => { const k = smooth(f), gap = Math.hypot(a.x - b.x, a.z - b.z), o = {} as Pose; for (const q of Object.keys(a) as (keyof Pose)[]) o[q] = lerp(a[q], b[q], k); o.dist *= 1 + Math.sin(k * Math.PI) * Math.min(0.75, gap / 26); o.el += Math.sin(k * Math.PI) * Math.min(0.16, gap / 90); return o; };
  let want = 0, cur = { ...poses[0] }, flight: { from: Pose; to: number; t: number; dur: number } | null = null;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let active: StationId | null = null;

  const size = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; const wide = w > 860; if (wide) cam.setViewOffset(w, h, -w * 0.19, 0, w, h); cam.updateProjectionMatrix(); poses = stops.map(poseOf); };
  size(); addEventListener('resize', size);

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(V(0, 0, 1), 0), eye = V();
  const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere(V(), 4.6);
  let t = still ? 2.6 : 0, last = performance.now(), slow = 0, frames = 0, tick = 0;

  function frame(now: number) {
    const raw = Math.max(0, now - last) / 1000, dt = Math.min(0.05, raw); last = now;
    if (!still) t += dt;
    // adapt resolution if the device struggles
    if (!document.hidden && raw < 0.5) { slow = slow * 0.96 + raw * 0.04; if (++frames > 90 && slow > 0.026 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.82); renderer.setPixelRatio(dpr); size(); frames = 0; slow = 0.016; } }

    let goal: Pose;
    if (flight) { flight.t += dt / flight.dur; goal = mix(flight.from, poses[flight.to], flight.t); if (flight.t >= 1) flight = null; cur = goal; }
    else { const i = Math.min(poses.length - 1, Math.floor(want)); goal = mix(poses[i], poses[Math.min(poses.length - 1, i + 1)], want - i); if (still) cur = goal; else for (const q of Object.keys(cur) as (keyof Pose)[]) cur[q] = damp(cur[q], goal[q], 7, dt); }
    mouse.sx = damp(mouse.sx, mouse.x, 3, dt); mouse.sy = damp(mouse.sy, mouse.y, 3, dt);
    const az = cur.az + (still ? 0 : mouse.sx * 0.07 + Math.sin(t * 0.25) * 0.012), el = cur.el - (still ? 0 : mouse.sy * 0.035);
    if (innerWidth <= 860) { const far = smooth((cur.dist - 26) / 24); cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * lerp(0.25, -0.18, far), innerWidth, innerHeight); }
    cam.position.set(cur.x + Math.sin(az) * Math.cos(el) * cur.dist, cur.y + Math.sin(el) * cur.dist, cur.z + Math.cos(az) * Math.cos(el) * cur.dist);
    cam.lookAt(cur.x, cur.y, cur.z); cam.updateMatrixWorld();

    fog.near = cur.dist + 1; fog.far = cur.dist + lerp(21, 62, Math.min(1, Math.max(0, (cur.dist - 18) / 18)));
    // the lamp hangs over whatever the camera is looking at, and rises to light the whole floor in the wide view
    const wide = smooth((cur.dist - 17) / 26);
    lamp.position.set(cur.x + lerp(0.3, -3, wide), lerp(5.2, 15, wide), cur.z + lerp(1.6, 9, wide)); lamp.distance = lerp(16, 60, wide); lamp.intensity = lerp(62, 470, wide);
    const half = Math.min(24, Math.max(8, cur.dist * 0.5)), sc = key.shadow.camera; if (Math.abs(sc.right - half) > 0.05) { sc.left = sc.bottom = -half; sc.right = sc.top = half; sc.near = 1; sc.far = 90; sc.updateProjectionMatrix(); }
    key.target.position.set(cur.x, 0, cur.z); key.position.set(cur.x - 13, 30, cur.z + 13);

    // the Router follows the cursor, or watches the agent it just called
    if (active) { const p = PLACE[active]; router.look.set(p[0], 2.2, p[1]); }
    else { ray.setFromCamera(new THREE.Vector2(mouse.x, -mouse.y), cam); eye.copy(cam.getWorldDirection(V())); plane.setFromNormalAndCoplanarPoint(eye, V(0, 3, 0).addScaledVector(eye, -5)); ray.ray.intersectPlane(plane, router.look); }
    const turn = active ? Math.atan2(PLACE[active][0], PLACE[active][1]) : -0.5; router.root.rotation.y = damp(router.root.rotation.y, turn, 2.5, dt);
    router.armL.rotation.set(-0.25 + Math.sin(t * 1.3) * 0.08, 0, -0.12); router.armR.rotation.set(active ? -1.5 : -0.25 - Math.sin(t * 1.3) * 0.08, 0, 0.12); router.update(t, dt);

    const tx = Math.sin(cur.az), tz = Math.cos(cur.az), near = cur.dist < 24;
    const blocks = (x: number, z: number) => near && (x - cur.x) * tx + (z - cur.z) * tz > 1.1;
    const fold = (o: THREE.Object3D, hide: boolean) => { const v = still ? (hide ? 0 : 1) : damp(o.scale.x, hide ? 0 : 1, 7, dt); o.scale.setScalar(Math.max(0.0001, v)); return v > 0.02; };
    hub.visible = fold(hub, blocks(0, 0)); spots[14].w = 1 - hub.scale.x;
    pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
    ids.forEach((id, i) => {
      const s = stations[id], c = cables[id]; sph.center.set(PLACE[id][0], 1.6, PLACE[id][1]); const seen = fold(s.root, id !== active && blocks(PLACE[id][0], PLACE[id][1])) && frustum.intersectsSphere(sph); s.root.visible = seen; spots[i].w = 1 - s.root.scale.x;
      if (seen) { s.update?.(t, dt); s.agent?.update(t, dt); }
      c.heat = damp(c.heat, id === active ? 1 : 0, 5, dt); c.m.color.lerpColors(cold, yel, c.heat);
      c.ph = (c.ph + (dt * lerp(1.4, 5.5, c.heat)) / c.len) % 1;
      for (let j = 0; j < PK; j++) { const on = j === 0 ? 1 : c.heat; d.position.copy(c.path.getPointAt((c.ph + j / PK) % 1)); d.scale.setScalar(Math.max(0.0001, on * lerp(0.75, 1.25, c.heat))); d.updateMatrix(); beads.setMatrixAt(i * PK + j, d.matrix); }
    });
    beads.instanceMatrix.needsUpdate = true;
    tick++; renderer.shadowMap.needsUpdate = tick % 2 === 0 || tick < 4; // half-rate shadows are not noticeable and save a lot
    renderer.render(scene, cam);
  }
  const loop = (n: number) => { frame(n); requestAnimationFrame(loop); };
  const world = {
    start: () => { last = performance.now(); requestAnimationFrame(loop); },
    scroll: (v: number) => { want = v; const i = Math.round(v); const s = stops[i]?.station; const a = s && s !== 'hub' ? s : null; if (!flight) active = a; },
    fly: (i: number, dur: number) => { if (still) { want = i; cur = { ...poses[i] }; } else flight = { from: { ...cur }, to: i, t: 0, dur }; const s = stops[i].station; active = s === 'hub' ? null : s; const who = active && stations[active].agent; (who || router).hop = 0.9; },
    pointer: (x: number, y: number) => { mouse.x = x; mouse.y = y; },
    skill: (i: number) => stations.skills.select!(i),
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, ms: +(slow * 1000).toFixed(1), dpr }),
    snap: (i: number, time: number) => { want = i; cur = { ...poses[i] }; const s = stops[i].station; active = s === 'hub' ? null : s; t = time; },
    raw: { renderer, scene, floor, plates, signs, beads, key, hemi, lamp, stations, cables, ids },
  };
  return world;
}
export type World = Awaited<ReturnType<typeof createWorld>>;
