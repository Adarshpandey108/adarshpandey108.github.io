import * as THREE from 'three';
import { V, add, ball, cyl, damp, group, lathe, live, mat, rbox, tube } from './kit';

export interface Robot {
  root: THREE.Group; head: THREE.Group; armL: THREE.Group; armR: THREE.Group; hand: THREE.Group;
  look: THREE.Vector3; hop: number; update(t: number, dt: number): void;
}

/** The agents share one body; what they hold and where they look sets them apart. */
export function robot(parent: THREE.Object3D, x: number, z: number, facing = 0, scale = 1, seed = Math.random() * 10): Robot {
  const root = live(group(parent, x, 0, z));
  root.rotation.y = facing;
  root.scale.setScalar(scale);
  const body = live(group(root));
  add(lathe([[0, 0], [0.4, 0], [0.45, 0.05], [0.45, 0.14], [0.4, 0.2], [0.3, 0.22], [0, 0.22]]), mat.dark, body);
  add(lathe([[0, 0.2], [0.34, 0.2], [0.44, 0.34], [0.47, 0.55], [0.43, 0.84], [0.3, 1.0], [0.16, 1.05], [0, 1.05]]), mat.white, body);
  add(lathe([[0.462, 0.42], [0.482, 0.44], [0.482, 0.5], [0.468, 0.52]]), mat.yellow, body);
  add(cyl(0.11, 0.13, 0.16), mat.dark, body, 0, 1.1, 0);

  const head = live(group(body, 0, 1.48, 0));
  add(rbox(1.02, 0.7, 0.66, 0.2), mat.white, head);
  add(rbox(0.86, 0.52, 0.06, 0.03), mat.dark, head, 0, 0, 0.315);
  for (const s of [-1, 1]) {
    const ear = add(cyl(0.13, 0.13, 0.08), mat.yellow, head, s * 0.53, 0, 0);
    ear.rotation.z = Math.PI / 2;
  }
  add(cyl(0.018, 0.018, 0.2, 10), mat.dark, head, 0.28, 0.42, -0.05);
  add(ball(0.055, 16), mat.yellow, head, 0.28, 0.54, -0.05);
  const eyes = live(group(head, 0, 0.01, 0.35));
  for (const s of [-1, 1]) { const e = add(rbox(0.115, 0.2, 0.02, 0.05), mat.glow, eyes, s * 0.17, 0, 0); e.castShadow = false; }

  const arm = (s: number) => {
    const a = live(group(body, s * 0.45, 0.82, 0));
    add(ball(0.1, 20), mat.dark, a);
    add(tube([[0, 0, 0], [s * 0.1, -0.17, 0.05], [s * 0.08, -0.32, 0.2]], 0.052, 16, 10), mat.white, a);
    add(ball(0.088, 20), mat.yellow, a, s * 0.08, -0.35, 0.24);
    return a;
  };
  const armL = arm(-1), armR = arm(1);
  const hand = live(group(armR, 0.08, -0.35, 0.24));

  const r: Robot = {
    root, head, armL, armR, hand, look: V(0, 1.5, 6), hop: 0,
    update(t, dt) {
      const p = root.worldToLocal(r.look.clone()).sub(V(0, 1.48, 0));
      const yaw = THREE.MathUtils.clamp(Math.atan2(p.x, Math.max(0.2, p.z)), -1.1, 1.1);
      const pitch = THREE.MathUtils.clamp(-Math.atan2(p.y, Math.hypot(p.x, p.z)), -0.45, 0.5);
      head.rotation.y = damp(head.rotation.y, yaw * 0.8, 6, dt);
      head.rotation.x = damp(head.rotation.x, pitch * 0.8, 6, dt);
      head.rotation.z = Math.sin(t * 0.7 + seed) * 0.035;
      eyes.position.x = damp(eyes.position.x, yaw * 0.09, 9, dt);
      eyes.position.y = damp(eyes.position.y, 0.01 - pitch * 0.1, 9, dt);
      const b = (t + seed * 1.7) % 4.3;
      eyes.scale.y = b < 0.13 ? 0.12 : 1;
      r.hop = Math.max(0, r.hop - dt);
      const h = r.hop > 0 ? Math.abs(Math.sin(r.hop * Math.PI * 2.2)) * 0.28 : 0;
      body.position.y = h + Math.sin(t * 1.6 + seed) * 0.012;
    },
  };
  return r;
}
