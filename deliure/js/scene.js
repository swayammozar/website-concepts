// One fixed WebGL layer: silver cloche hero, floating sweets, opening hamper.
import * as THREE from 'three';
import { studioEnvironment } from './env.js';
import { makeCloche, makePlatter, makeTruffle, makeMacaron, makeHamper, contactShadow, dustTexture, setAniso } from './models.js';

const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const eo = (t) => 1 - Math.pow(1 - t, 3);

// stage progress for a tall section with a sticky 100vh stage
function track(el, vh) {
  if (!el) return { vis: false, p: 0, off: 0 };
  const r = el.getBoundingClientRect();
  const stage = el.firstElementChild?.getBoundingClientRect() || r;
  return { vis: r.top < vh * 1.05 && r.bottom > -vh * 0.05, p: clamp(-r.top / Math.max(1, r.height - vh), 0, 1), off: stage.top / vh, top: r.top / vh, bottom: r.bottom / vh };
}

export async function createScene(canvas, onProgress = () => {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  onProgress(0.3);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 12);
  const key = new THREE.SpotLight('#fff3e0', 60, 30, 0.5, 0.6); key.position.set(2, 9, 5); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffd9a0', 1.2); rim.position.set(-5, 3, -4); scene.add(rim);
  try { await document.fonts.load('600 40px "Cormorant Garamond"'); } catch { /* offline */ }

  /* hero: platter + cloche */
  const hero = new THREE.Group(); scene.add(hero);
  const platter = makePlatter(); hero.add(platter);
  const cloche = makeCloche(); cloche.position.y = 0.07; hero.add(cloche);
  const pshadow = contactShadow(6.5, 3.2, 0.7); pshadow.position.y = -0.01; hero.add(pshadow);
  onProgress(0.5);

  /* floating sweets */
  const kinds = [['dark', 3], ['milk', 5], ['white', 7], ['ruby', 9]];
  const macs = [['#E9909E', '#F8E9E4'], ['#BCCB8C', '#F4EED6'], ['#6A4330', '#3B2418'], ['#F1E2C4', '#E7B15C']];
  const sweets = new THREE.Group(); scene.add(sweets);
  const spots = [[-0.86, 0.55], [0.84, 0.62], [-0.72, -0.45], [0.9, -0.2], [-0.95, 0.05], [0.66, 0.05], [0.78, -0.68], [-0.6, 0.85]];
  const items = [];
  for (let i = 0; i < 8; i++) {
    const m = i % 2 === 0 ? makeTruffle(...kinds[i / 2]) : makeMacaron(macs[(i - 1) / 2][0], macs[(i - 1) / 2][1], i);
    m.userData.spot = spots[i]; m.userData.z = -1 + (i % 3) * 0.9; m.userData.phase = i * 1.3;
    m.userData.spin = new THREE.Vector3(0.25 + (i % 3) * 0.12, 0.35 + (i % 2) * 0.2, 0.12);
    m.rotation.set(i * 0.7, i * 1.1, i * 0.3);
    sweets.add(m); items.push(m);
  }
  onProgress(0.7);

  /* hamper */
  const hamperPivot = new THREE.Group(); scene.add(hamperPivot);
  const hamper = makeHamper('DELIURE'); hamperPivot.add(hamper);
  const hshadow = contactShadow(4.6, 4.6, 0.65); hamper.add(hshadow);
  const gifts = [makeTruffle('dark', 21), makeMacaron('#E9909E', '#F8E9E4', 22), makeTruffle('ruby', 23), makeMacaron('#BCCB8C', '#F4EED6', 24), makeTruffle('milk', 25)];
  const giftTo = [[-0.75, 2.25, 0.2], [0.05, 2.75, 0.35], [0.8, 2.3, 0.1], [-0.35, 3.35, -0.1], [0.55, 3.25, 0.25]];
  gifts.forEach((m, i) => { m.userData.to = giftTo[i]; hamper.add(m); });

  /* gold dust */
  const N = 220, dpos = new Float32Array(N * 3), dseed = new Float32Array(N);
  for (let i = 0; i < N; i++) { dpos[i * 3] = (Math.random() - 0.5) * 16; dpos[i * 3 + 1] = (Math.random() - 0.5) * 9; dpos[i * 3 + 2] = (Math.random() - 0.5) * 6; dseed[i] = Math.random() * 10; }
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ map: dustTexture(), size: 0.07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  scene.add(dust);

  renderer.compile(scene, camera);
  onProgress(1);

  /* layout */
  let vw = 1, vh = 1, halfH = 1, halfW = 1, mobile = false;
  const els = { hero: document.querySelector('[data-hero]'), sweets: document.querySelector('[data-sweets]'), hamper: document.querySelector('[data-hamper]') };
  function measure() {
    vw = window.innerWidth; vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    halfW = halfH * camera.aspect;
    mobile = camera.aspect < 0.9;
  }
  measure();
  window.addEventListener('resize', measure);
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (e) => { mouse.x = (e.clientX / vw) * 2 - 1; mouse.y = (e.clientY / vh) * 2 - 1; });
  // screen fraction (0 top .. 1 bottom) → world y
  const wy = (f) => (0.5 - f) * 2 * halfH;

  const api = { intro: 0, heroP: 0 };
  const clock = new THREE.Clock();
  const sp = { hero: 0, sweets: 0, hamper: 0 };
  let raf;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    const k = api._snap ? 1 : 1 - Math.exp(-dt * 6);
    mouse.sx = lerp(mouse.sx, mouse.x, 1 - Math.exp(-dt * 3)); mouse.sy = lerp(mouse.sy, mouse.y, 1 - Math.exp(-dt * 3));
    const ie = eo(api.intro);
    let any = false;

    /* hero */
    const H = track(els.hero, vh);
    hero.visible = H.vis && api.intro > 0;
    if (hero.visible) {
      any = true;
      sp.hero = lerp(sp.hero, H.p, k);
      const p = sp.hero;
      const fit = Math.min(1, (halfW * 2 * 0.94) / 4.8);
      const s = fit * (mobile ? 1 : 0.92);
      const baseY = wy(mobile ? 0.8 : 0.83) - H.off * 2 * halfH;
      const lift = sm(0.04, 0.34, p), away = sm(0.3, 0.52, p), sink = sm(0.36, 0.62, p);
      hero.position.set(0, baseY - (1 - ie) * 2 - sink * halfH * 1.4, 0);
      hero.scale.setScalar(s * (0.85 + 0.15 * ie));
      hero.rotation.set(0.32 + mouse.sy * 0.04 + sink * 0.5, mouse.sx * 0.12, 0);
      hero.visible = sink < 0.999;
      cloche.position.set(lift * 0.6 + away * 1.6, 0.07 + lift * 3.0 + away * 5.5, -lift * 0.9);
      cloche.rotation.set(-lift * 0.75 - away * 0.3, t * 0.12 + lift * 0.8, lift * 0.25 + away * 0.3);
      cloche.visible = away < 0.999;
      pshadow.material.opacity = 1;
    }

    /* floating sweets */
    const S = track(els.sweets, vh);
    sweets.visible = S.vis;
    if (S.vis) {
      any = true;
      sp.sweets = lerp(sp.sweets, clamp(1 - S.top, -1, 3), k);
      const sc = mobile ? 0.62 : Math.min(1, Math.max(0.6, (camera.aspect - 0.9) / 0.9));
      items.forEach((m, i) => {
        const u = m.userData;
        const par = (S.top + S.bottom) / 2 - 0.5; // section centre offset in viewports
        const hideMid = mobile && Math.abs(u.spot[0]) < 0.8;
        m.position.set(u.spot[0] * halfW * (mobile ? 1.02 : 0.98) + Math.sign(u.spot[0]) * (1 - sc) * 0.6, wy(0.5 - u.spot[1] * 0.42) - par * 2 * halfH * (0.8 + u.z * 0.08) + Math.sin(t * 0.8 + u.phase) * 0.12, u.z);
        m.rotation.x += u.spin.x * dt; m.rotation.y += u.spin.y * dt; m.rotation.z += u.spin.z * dt * 0.5;
        m.scale.setScalar(hideMid ? 0.001 : sc * (1.35 + (i % 3) * 0.2));
      });
      sweets.position.set(mouse.sx * -0.25, mouse.sy * 0.15, 0);
    }

    /* hamper */
    const B = track(els.hamper, vh);
    hamperPivot.visible = B.vis;
    if (B.vis) {
      any = true;
      sp.hamper = lerp(sp.hamper, B.p, k);
      const p = sp.hamper;
      const enter = clamp(1 - B.off, 0, 1);
      const s = mobile ? Math.min(0.6, camera.aspect * 1.3) : 0.95;
      hamperPivot.position.set((mobile ? 0 : 0.42) * halfW, wy(mobile ? 0.9 : 0.74) - B.off * 2 * halfH + Math.sin(t * 0.9) * 0.04, 0);
      hamperPivot.scale.setScalar(s * (0.8 + 0.2 * enter));
      hamperPivot.rotation.set(0.38 + mouse.sy * 0.05, -0.55 + p * 0.9 + mouse.sx * 0.15 + (1 - enter) * 0.6, 0);
      const open = sm(0.15, 0.5, p);
      hamper.userData.lid.rotation.x = -open * 1.95;
      gifts.forEach((m, i) => {
        const g = sm(0.38 + i * 0.07, 0.68 + i * 0.07, p);
        const [x, y, z] = m.userData.to;
        m.visible = g > 0.001;
        m.position.set(x * g, lerp(0.8, y, eo(g)) + Math.sin(t * 1.1 + i) * 0.06 * g, z * g);
        m.rotation.set(t * 0.3 + i, t * 0.4 + i * 2, 0.2);
        m.scale.setScalar(1.05 * (0.4 + 0.6 * g));
      });
    }

    /* dust drifts everywhere, brighter in the hero */
    dust.visible = api.intro > 0;
    if (dust.visible) {
      const a = dgeo.attributes.position;
      for (let i = 0; i < N; i++) { let y = a.array[i * 3 + 1] + dt * (0.08 + (dseed[i] % 1) * 0.12); if (y > 4.8) y = -4.8; a.array[i * 3 + 1] = y; a.array[i * 3] += Math.sin(t * 0.3 + dseed[i]) * dt * 0.05; }
      a.needsUpdate = true;
      dust.material.opacity = (H.vis ? 0.9 : 0.45) * ie;
      dust.position.set(mouse.sx * -0.35, mouse.sy * 0.2 + (window.scrollY / vh) * 0.6 % 9.6, 0);
      any = true;
    }

    if (any) renderer.render(scene, camera); else renderer.clear();
  }
  frame();
  api.measure = measure;
  api.snap = () => { api._snap = true; cancelAnimationFrame(raf); frame(); api._snap = false; };
  api.debug = { scene, camera, hero, cloche, hamper };
  return api;
}
