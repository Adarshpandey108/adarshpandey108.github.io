// Development only: renders the soft ground shadows once, so visitors download a small picture instead of computing them.
import * as THREE from 'three';
import { REGION, type World } from './world';
export function bake(w: World, passes = 220) {
  const { renderer: r, scene, floor, plates, signs, beads, key, hemi, lamp } = w.raw, W = 2112, H = 1248;
  const white = new THREE.MeshLambertMaterial({ color: 0xffffff }), hide = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  const ground = new Set<THREE.Object3D>([floor, ...plates.children]);
  signs.visible = beads.visible = false; r.shadowMap.autoUpdate = true;
  scene.traverse((o: any) => { if (o.isMesh) { if (o.isInstancedMesh) o.visible = false; o.material = ground.has(o) ? white : hide; } if (o.isGroup) o.visible = true; });
  signs.visible = false; hemi.intensity = lamp.intensity = 0; scene.environment = null; scene.fog = null; scene.background = new THREE.Color(0); r.toneMapping = THREE.NoToneMapping;
  const cam = new THREE.OrthographicCamera(-REGION.w / 2, REGION.w / 2, REGION.h / 2, -REGION.h / 2, 1, 80), cx = REGION.x0 + REGION.w / 2, cz = REGION.z0 + REGION.h / 2;
  cam.position.set(cx, 50, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz);
  key.color.set(0xffffff); key.target.position.set(cx, 0, cz); const sc = key.shadow.camera; sc.left = sc.bottom = -27; sc.right = sc.top = 27; sc.near = 1; sc.far = 140; sc.updateProjectionMatrix(); key.shadow.map?.dispose(); key.shadow.map = null; key.shadow.mapSize.setScalar(4096); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02;
  const a = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }), px = new Float32Array(W * H * 4), sum = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType }); r.getContext().getExtension('EXT_float_blend');
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: a.texture } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,1.)/${passes}.,1.);}`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false })), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  r.autoClear = false; r.setRenderTarget(sum); r.setClearColor(0, 1); r.clear();
  for (let i = 0; i < passes; i++) { const u = ((i + 0.5) / passes) * 0.93, s = Math.sqrt(u), c = Math.sqrt(1 - u), p = i * 2.399963; key.position.set(cx + Math.cos(p) * s * 70, c * 70, cz + Math.sin(p) * s * 70); key.intensity = Math.PI / c; r.setRenderTarget(a); r.clear(); r.render(scene, cam); r.setRenderTarget(sum); r.render(q, oc); }
  r.readRenderTargetPixels(sum, 0, 0, W, H, px); r.setRenderTarget(null);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d')!, im = x.createImageData(W, H);
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) { const s = ((H - 1 - yy) * W + xx) * 4, o = (yy * W + xx) * 4, v = Math.min(255, px[s] * 255); im.data[o] = im.data[o + 1] = im.data[o + 2] = v; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); return cv.toDataURL('image/webp', 0.86);
}
