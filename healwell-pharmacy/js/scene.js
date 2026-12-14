// Hero 3D: amber prescription vial that unscrews and pours capsules on scroll.
import * as THREE from 'three';
import { makeHeroVial, makeDeliveryBag, makePack, makeStrip, capsuleGeometry, pillMat, tabletGeometry, tabletMat, setAniso } from './packs.js';
import { studioEnvironment } from './env.js';

const lerp = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// x,y in half-viewport units; s scale; r* radians; o visibility
const STOPS = {
  hero: { v: { x: 0.36, y: -0.08, s: 1, rx: 0.12, ry: -0.12, rz: -0.1, o: 1 }, st: { x: 0.66, y: 0.42, s: 0.72, rx: 0.5, ry: -0.7, rz: 0.55, o: 1 }, open: 0, pour: 0, pile: 0, float: 1 },
  how:  { v: { x: -0.5, y: 0.22, s: 0.86, rx: 0.15, ry: 0.5, rz: -1.95, o: 1 }, st: { x: 0.9, y: 1.4, s: 0.6, rx: 1.2, ry: -1.4, rz: 1.2, o: 0 }, open: 1, pour: 1, pile: 0, float: 0.35 },
  end:  { v: { x: -0.3, y: 1.9, s: 0.6, rx: 0.4, ry: 1.6, rz: -2.4, o: 0 }, st: { x: 0.9, y: 1.6, s: 0.5, rx: 1.4, ry: -1.6, rz: 1.4, o: 0 }, open: 1, pour: 1, pile: 2.4, float: 0 },
};
const KEYS = ['x', 'y', 's', 'rx', 'ry', 'rz', 'o'];
const copy = (s) => ({ v: { ...s.v }, st: { ...s.st }, open: s.open, pour: s.pour, pile: s.pile, float: s.float });

export async function createScene(canvasEl, store, onProgress = () => {}) {
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  onProgress(0.3);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 0, 12);
  const key = new THREE.DirectionalLight('#ffffff', 1.6); key.position.set(4, 6, 6); scene.add(key);
  const back = new THREE.DirectionalLight('#ffe2b8', 1.4); back.position.set(-3, 2, -5); scene.add(back);

  try { await document.fonts.load('800 40px Inter'); await document.fonts.load('600 40px Inter'); } catch { /* offline */ }

  // vial
  const vial = makeHeroVial(store);
  const vialPivot = new THREE.Group();
  vial.position.y = -vial.userData.height / 2 - 0.2;
  vialPivot.add(vial);
  scene.add(vialPivot);
  onProgress(0.55);

  // blister strip
  const amox = store.products.find((p) => p.id === 'amox500') || store.products.find((p) => p.type === 'strip');
  const strip = makeStrip(amox, { raw: true });
  const stripPivot = new THREE.Group(); stripPivot.add(strip); scene.add(stripPivot);

  // capsules that pour out: take them out of the vial and drive them in world space
  const pourGroup = new THREE.Group(); scene.add(pourGroup);
  const pills = vial.userData.inner.map((m, i) => {
    vial.remove(m);
    pourGroup.add(m);
    const u = m.userData;
    u.local = m.position.clone();
    u.localQ = m.quaternion.clone();
    u.delay = (i / vial.userData.inner.length) * 0.55;
    u.end = new THREE.Vector3((Math.random() - 0.3) * 0.5, -0.5 - Math.random() * 0.25, (Math.random() - 0.5) * 2.2);
    u.endRot = new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.PI / 2 + (Math.random() - 0.5));
    u.spin = new THREE.Vector3(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3);
    return m;
  });

  // floating decor pills
  const floatGroup = new THREE.Group(); scene.add(floatGroup);
  const fl = [];
  const capGeos = [capsuleGeometry('#C8312B', '#F4E3B5', 0.11, 0.25), capsuleGeometry('#1E6FB8', '#F2F2EE', 0.11, 0.25), capsuleGeometry('#0E5A43', '#E9A23B', 0.1, 0.22)];
  const tabGeo = tabletGeometry(0.16);
  const pm = pillMat(), tm = tabletMat(), tm2 = tabletMat('#F3D34A');
  const spots = [[-0.97, 0.9], [-0.6, -0.86], [0.12, 0.8], [0.95, -0.55], [0.08, -0.3], [0.98, 0.15], [-0.98, -0.4], [0.3, -0.86], [0.62, 0.86], [0.18, 0.42]];
  spots.forEach(([nx, ny], i) => {
    const isTab = i % 3 === 2;
    const m = new THREE.Mesh(isTab ? tabGeo : capGeos[i % 3], isTab ? (i % 2 ? tm : tm2) : pm);
    m.userData = { nx, ny, z: -1.5 + (i % 4) * 0.9, phase: i * 1.7, spin: new THREE.Vector3(0.2 + (i % 3) * 0.15, 0.3 + (i % 2) * 0.2, 0.1), base: 0.9 + (i % 3) * 0.25 };
    m.rotation.set(i, i * 2, i * 0.5);
    floatGroup.add(m); fl.push(m);
  });
  // delivery bag + three packs that drop into it
  const bag = makeDeliveryBag(store);
  const bagPivot = new THREE.Group(); bagPivot.add(bag); scene.add(bagPivot);
  bagPivot.visible = false;
  const B = bag.userData.size;
  const pick = (id, type) => store.products.find((p) => p.id === id) || store.products.find((p) => p.type === type);
  const drops = [[pick('ibu400', 'carton'), -0.36, 0.05, 0.12], [pick('coughsyr', 'syrup'), 0.42, -0.1, -0.15], [pick('para650', 'strip'), 0.02, 0.18, 0.05]]
    .filter((d) => d[0])
    .map(([p, x, z, r], i) => {
      const pack = makePack(p);
      const wrap = new THREE.Group(); wrap.add(pack);
      const box = new THREE.Box3().setFromObject(pack);
      const c = box.getCenter(new THREE.Vector3());
      pack.position.set(-c.x, -box.min.y, -c.z);
      if (p.type === 'strip') { pack.rotation.x = 0; }
      const sz = box.getSize(new THREE.Vector3());
      const s = Math.min(0.62, (B.hb * 0.62) / sz.y, (B.w * 0.5) / Math.max(sz.x, sz.z));
      wrap.scale.setScalar(s);
      wrap.userData = { x, z, r, i, h: sz.y * s, spin: new THREE.Vector3(1.2 - i * 0.7, 2.2 + i * 0.6, 0.8 - i * 0.5) };
      bag.add(wrap);
      return wrap;
    });
  const bagEl = document.querySelector('[data-bag]');
  const stageEl = bagEl?.querySelector('.packed__stage');
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  onProgress(0.8);
  renderer.compile(scene, camera);
  onProgress(1);

  /* layout */
  let vw = 1, vh = 1, halfH = 1, halfW = 1, mobile = false;
  const anchors = [];
  function measure() {
    vw = window.innerWidth; vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    halfW = halfH * camera.aspect;
    mobile = camera.aspect < 0.9;
    anchors.length = 0;
    document.querySelectorAll('[data-stop]').forEach((el) => {
      const id = el.dataset.stop;
      if (!STOPS[id]) return;
      const r = el.getBoundingClientRect();
      const top = r.top + window.scrollY;
      anchors.push({ id, a: id === 'hero' ? 0 : top + r.height / 2 - vh / 2 });
    });
    anchors.sort((p, q) => p.a - q.a);
  }
  measure();
  window.addEventListener('resize', measure);

  const target = copy(STOPS.hero);
  const cur = copy(STOPS.hero);
  function sample(scroll) {
    let i = 0;
    while (i < anchors.length - 1 && scroll > anchors[i + 1].a) i++;
    const A = STOPS[anchors[i].id], B = STOPS[(anchors[i + 1] || anchors[i]).id];
    const span = anchors[i + 1] ? anchors[i + 1].a - anchors[i].a : 1;
    const t = anchors[i + 1] ? easeIO(clamp((scroll - anchors[i].a) / span, 0, 1)) : 0;
    for (const k of KEYS) { target.v[k] = lerp(A.v[k], B.v[k], t); target.st[k] = lerp(A.st[k], B.st[k], t); }
    for (const k of ['open', 'pour', 'pile', 'float']) target[k] = lerp(A[k], B[k], t);
  }

  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (e) => { mouse.x = (e.clientX / vw) * 2 - 1; mouse.y = (e.clientY / vh) * 2 - 1; });

  const api = { intro: 0 };
  const clock = new THREE.Clock();
  const tmpV = new THREE.Vector3(), tmpA = new THREE.Vector3(), tmpM = new THREE.Vector3(), tmpC = new THREE.Vector3(), tmpE = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion();
  const mouthLocal = new THREE.Vector3(0, 0, 0);
  let raf;
  let bagP = 0;

  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    sample(window.scrollY);
    const damp = api._snap ? 1 : 1 - Math.exp(-dt * 5);
    for (const k of KEYS) { cur.v[k] = lerp(cur.v[k], target.v[k], damp); cur.st[k] = lerp(cur.st[k], target.st[k], damp); }
    for (const k of ['open', 'pour', 'pile', 'float']) cur[k] = lerp(cur[k], target[k], damp);
    mouse.sx = lerp(mouse.sx, mouse.x, 1 - Math.exp(-dt * 3));
    mouse.sy = lerp(mouse.sy, mouse.y, 1 - Math.exp(-dt * 3));

    const ie = 1 - Math.pow(1 - api.intro, 3);
    const fit = mobile ? Math.min(1, camera.aspect * 1.45) : 1;
    const xs = mobile ? 0.25 : 1;
    const my = mobile ? -0.5 : 0;

    // vial
    const V = cur.v;
    const vVis = V.o * V.s > 0.02 && api.intro > 0;
    vialPivot.visible = vVis;
    if (vVis) {
      vialPivot.position.set(V.x * halfW * xs, (V.y + my) * halfH - (1 - ie) * halfH * 1.6 + Math.sin(t * 1.1) * 0.06, 0);
      vialPivot.scale.setScalar(V.s * fit * (0.7 + 0.3 * ie) * Math.min(1, V.o * 1.5));
      vialPivot.rotation.set(V.rx + mouse.sy * 0.12, V.ry + (1 - ie) * 3 + Math.sin(t * 0.5) * 0.08 + mouse.sx * 0.3, V.rz + Math.sin(t * 0.7) * 0.03);
      const cap = vial.userData.cap;
      const op = cur.open;
      cap.position.y = vial.userData.height + 0.02 + op * 0.75;
      cap.position.x = op * op * 0.9;
      cap.rotation.set(0, op * 5.5, -op * 0.7);
    }

    // strip
    const S = cur.st;
    const sVis = !mobile && S.o * S.s > 0.02 && api.intro > 0;
    stripPivot.visible = sVis;
    if (sVis) {
      stripPivot.position.set(S.x * halfW * (mobile ? 0.6 : 1), (S.y + (mobile ? 0.12 : 0)) * halfH + (1 - ie) * halfH * 1.4 + Math.sin(t * 0.9 + 1) * 0.08, -1.6);
      stripPivot.scale.setScalar(S.s * fit * Math.min(1, S.o * 1.5));
      stripPivot.rotation.set(S.rx + Math.sin(t * 0.6) * 0.08 - mouse.sy * 0.1, S.ry + mouse.sx * 0.2, S.rz);
    }

    // pouring capsules
    vialPivot.updateMatrixWorld(true);
    tmpM.copy(mouthLocal).setY(vial.userData.height + 0.15);
    vial.localToWorld(tmpM);
    vial.getWorldQuaternion(tmpQ);
    const pileOff = cur.pile * halfH;
    for (const m of pills) {
      const u = m.userData;
      const k = clamp((cur.pour - u.delay) / 0.45, 0, 1);
      m.visible = vVis || k > 0.02;
      tmpV.copy(u.local); vial.localToWorld(tmpV); // inside position
      if (k <= 0) {
        m.position.copy(tmpV);
        m.quaternion.copy(tmpQ).multiply(u.localQ);
        m.scale.setScalar(vialPivot.scale.x);
        continue;
      }
      // end point in screen space
      tmpE.set((V.x * xs + 0.1 + u.end.x * 0.6) * halfW * (mobile ? 0.8 : 1), (u.end.y + my) * halfH + pileOff, u.end.z);
      // quadratic bezier: inside -> past the mouth -> pile
      tmpC.copy(tmpM).sub(vialPivot.position).normalize().multiplyScalar(1.1).add(tmpM);
      const a = 1 - k;
      tmpA.copy(tmpV).multiplyScalar(a * a).addScaledVector(tmpC, 2 * a * k).addScaledVector(tmpE, k * k);
      m.position.copy(tmpA);
      tmpQ2.setFromEuler(new THREE.Euler(u.endRot.x * k + u.spin.x * k * (1 - k), u.endRot.y * k + u.spin.y * k * (1 - k), u.endRot.z * k));
      m.quaternion.copy(tmpQ).multiply(u.localQ).slerp(tmpQ2, k);
      m.scale.setScalar(lerp(vialPivot.scale.x || 1, 1.05 * fit, k));
    }

    // floating decor
    const f = cur.float * ie;
    floatGroup.visible = f > 0.02;
    if (floatGroup.visible) {
      const lift = (window.scrollY / vh) * halfH * 1.4;
      for (const m of fl) {
        const u = m.userData;
        m.position.set(u.nx * halfW * (mobile ? 0.95 : 1), u.ny * halfH + lift * (1 + u.z * 0.1) + Math.sin(t * 0.8 + u.phase) * 0.12, u.z);
        m.rotation.x += u.spin.x * dt; m.rotation.y += u.spin.y * dt; m.rotation.z += u.spin.z * dt;
        m.scale.setScalar(mobile && Math.abs(u.nx) < 0.5 && u.ny > -0.2 ? 0.001 : Math.max(0.001, u.base * f * fit));
      }
      floatGroup.position.set(mouse.sx * -0.2, mouse.sy * 0.12, 0);
    }

    // delivery bag (scrubbed by its own section)
    let bVis = false;
    if (bagEl && stageEl) {
      const r = bagEl.getBoundingClientRect();
      bVis = r.top < vh * 1.05 && r.bottom > -vh * 0.05;
      if (bVis) {
        const sr = stageEl.getBoundingClientRect();
        const span = Math.max(1, r.height - vh);
        const pRaw = clamp(-r.top / span, 0, 1);
        bagP = api._snap ? pRaw : lerp(bagP, pRaw, 1 - Math.exp(-dt * 7));
        const p = bagP;
        const enter = clamp(1 - sr.top / vh, 0, 1);
        const bs = mobile ? Math.min(0.95, camera.aspect * 2) : 1.02;
        const bx = mobile ? 0 : 0.46;
        const by = mobile ? -0.86 : -0.62;
        const slide = sm(0.9, 1, p);
        bagPivot.position.set(bx * halfW + slide * halfW * 1.25, by * halfH - (sr.top / vh) * 2 * halfH + Math.sin(t * 0.9) * 0.03, 0);
        let thud = 0;
        const n = drops.length;
        drops.forEach((m, i) => {
          const u = m.userData;
          const a0 = 0.04 + i * (0.5 / n), k = clamp((p - a0) / 0.17, 0, 1);
          const fall = k * k; // accelerate under gravity
          m.visible = k > 0 && k < 1.0001 && p < 0.62;
          const yTop = B.hb + 2.6, yRest = 0.03 + i * 0.05;
          m.position.set(u.x * (0.4 + 0.6 * fall), lerp(yTop, yRest, fall), u.z);
          m.rotation.set(u.spin.x * (1 - fall) + (u.i === 2 ? -0.25 : 0), u.r + u.spin.y * (1 - fall), u.spin.z * (1 - fall));
          const after = (p - a0 - 0.17) / 0.06;
          if (after > 0 && after < 1) thud = Math.max(thud, Math.sin(after * Math.PI));
        });
        bag.scale.set(1 + thud * 0.025, 1 - thud * 0.04, 1 + thud * 0.02);
        bag.userData.top.userData.squeeze(sm(0.6, 0.7, p));
        bag.userData.top.rotation.x = sm(0.7, 0.8, p) * Math.PI * 0.993;
        const st = sm(0.8, 0.88, p);
        const stk = bag.userData.sticker;
        stk.visible = st > 0.001;
        stk.position.z = B.d / 2 + 0.07 + (1 - st) * 1.2;
        stk.scale.setScalar(1 + (1 - st) * 0.6);
        stk.rotation.z = (1 - st) * 0.6 - 0.12;
        stk.material.opacity = Math.min(1, st * 2.5);
        bagPivot.scale.setScalar(bs * (0.85 + 0.15 * enter));
        bagPivot.rotation.set(0.2 - mouse.sy * 0.05 + (1 - enter) * 0.25, (mobile ? 0.25 : -0.38) + mouse.sx * 0.15 + slide * 0.5 + Math.sin(t * 0.5) * 0.03, -slide * 0.08);
      }
    }
    bagPivot.visible = bVis;

    if (vVis || sVis || bVis || floatGroup.visible || pills.some((m) => m.visible)) renderer.render(scene, camera);
    else renderer.clear();
  }
  frame();

  api.measure = measure;
  api.snap = () => { api._snap = true; cancelAnimationFrame(raf); frame(); api._snap = false; };
  api.debug = { camera, scene, vialPivot };
  return api;
}
