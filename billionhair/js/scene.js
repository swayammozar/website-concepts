// One fixed WebGL layer. Each [data-slot] in the page gets a 3D piece that follows the
// slot's box on screen: "crest" (hero), "card" (membership, flips with api.card), "seal" (closing).
import * as THREE from 'three';
import { studioEnvironment } from './env.js';
import { makeCrest, makeCard, sparkTexture, setAniso } from './models.js';

const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const eo = (t) => 1 - Math.pow(1 - t, 3);

export async function createScene(canvas, onProgress = () => {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  onProgress(0.35);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 0, 12);
  const key = new THREE.DirectionalLight('#fff1d6', 2.2); key.position.set(-4, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffd27a', 1.4); rim.position.set(5, -2, -3); scene.add(rim);
  try {
    await Promise.all(['700 40px "Cormorant Garamond"', '600 40px "Cormorant Garamond"', '400 40px "Great Vibes"', '500 40px Jost', '400 40px Jost'].map((f) => document.fonts.load(f)));
  } catch { /* offline: system fallbacks */ }
  onProgress(0.55);

  const items = [];
  for (const el of document.querySelectorAll('[data-slot]')) {
    const kind = el.dataset.slot, pivot = new THREE.Group();
    const obj = kind === 'card' ? await makeCard() : makeCrest();
    pivot.add(obj); scene.add(pivot);
    items.push({ el, kind, pivot, obj, e: 0, w: kind === 'card' ? obj.userData.width : 2 });
  }
  onProgress(0.8);

  /* gold sparkles drifting up around the hero crest */
  const N = 140, pos = new Float32Array(N * 3), seed = [];
  for (let i = 0; i < N; i++) seed.push([Math.random() * 2 - 1, Math.random(), Math.random() * 2 - 1, Math.random() * 6.28, 0.3 + Math.random() * 0.7]);
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sparks = new THREE.Points(sgeo, new THREE.PointsMaterial({ map: sparkTexture(), size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 }));
  scene.add(sparks);
  renderer.compile(scene, camera);
  onProgress(1);

  let vw = 1, vh = 1, halfH = 1, halfW = 1;
  function measure() {
    vw = window.innerWidth; vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    halfW = halfH * camera.aspect;
  }
  measure();
  window.addEventListener('resize', measure);
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (e) => { mouse.x = (e.clientX / vw) * 2 - 1; mouse.y = (e.clientY / vh) * 2 - 1; });

  const api = { intro: 0, card: 0 };
  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    const k = 1 - Math.exp(-dt * 5);
    mouse.sx = lerp(mouse.sx, mouse.x, 1 - Math.exp(-dt * 3)); mouse.sy = lerp(mouse.sy, mouse.y, 1 - Math.exp(-dt * 3));
    const ie = eo(api.intro);
    let any = false, hero = null;
    for (const it of items) {
      const r = it.el.getBoundingClientRect();
      const vis = r.bottom > -vh * 0.3 && r.top < vh * 1.3 && r.width > 0;
      it.pivot.visible = vis;
      if (!vis) continue;
      any = true;
      const x = ((r.left + r.width / 2) / vw * 2 - 1) * halfW, y = -((r.top + r.height / 2) / vh * 2 - 1) * halfH;
      const s = (r.width / vw) * 2 * halfW / it.w;
      const enter = clamp((vh - r.top) / (vh + r.height), 0, 1);
      it.e = lerp(it.e, enter, k);
      if (it.kind === 'crest') {
        const out = sm(0.5, 1, it.e);
        const spin = (1 - ie) * -Math.PI * 1.6;
        it.pivot.position.set(x, y + Math.sin(t * 0.9) * 0.05 * s - (1 - ie) * 0.8, 0);
        it.pivot.scale.setScalar(s * (0.75 + 0.25 * ie));
        it.obj.rotation.set(-mouse.sy * 0.22 + Math.sin(t * 0.7) * 0.04 - out * 0.9, spin + Math.sin(t * 0.45) * 0.32 + mouse.sx * 0.4, Math.sin(t * 0.5) * 0.03);
        hero = { x, y, s, out };
      } else if (it.kind === 'card') {
        const flip = sm(0.05, 0.95, api.card) * Math.PI;
        it.pivot.position.set(x, y + Math.sin(t * 1.0) * 0.04 * s, 0);
        it.pivot.scale.setScalar(s);
        it.obj.rotation.set(0.18 - mouse.sy * 0.15 + Math.sin(t * 0.8) * 0.03, flip - 0.22 + mouse.sx * 0.25, -0.06 + Math.sin(t * 0.6) * 0.02);
      } else {
        const inn = sm(0.1, 0.5, it.e);
        it.pivot.position.set(x, y + Math.sin(t * 1.1) * 0.04 * s, 0);
        it.pivot.scale.setScalar(s * (0.6 + 0.4 * inn));
        it.obj.rotation.set(-mouse.sy * 0.15, (1 - inn) * Math.PI * 3 + Math.sin(t * 0.5) * 0.25 + mouse.sx * 0.3, 0);
      }
    }
    sparks.visible = !!hero;
    if (hero) {
      const a = sgeo.attributes.position, R = 1.7 * hero.s;
      for (let i = 0; i < N; i++) {
        const q = seed[i], rise = (q[1] + t * q[4] * 0.06) % 1;
        a.setXYZ(i, hero.x + q[0] * R * 1.3 + Math.sin(t * 0.8 + q[3]) * 0.06 * hero.s, hero.y + (rise * 2 - 1) * R * 1.2, q[2] * 1.6);
      }
      a.needsUpdate = true;
      sparks.material.opacity = 0.9 * ie * (1 - hero.out);
      sparks.material.size = 0.08 * Math.max(0.6, hero.s);
    }
    if (any) renderer.render(scene, camera);
    else renderer.clear();
  }
  frame();
  return api;
}
