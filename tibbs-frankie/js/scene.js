// One fixed WebGL layer: the hero Frankie (wrapped → unwrapped → exploded) and the truck-art lorry.
import * as THREE from 'three';
import { studioEnvironment } from './env.js';
import { makeRoll, makeMound, makeSleeve, makeTikka, makePaneer, makeOnion, makeChilli, makeLeaf, makeDrop, makeTruck, contactShadow, loadLogo, setAniso } from './models.js';

const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const eo = (t) => 1 - Math.pow(1 - t, 3);

function track(el, vh) {
  if (!el) return { vis: false, p: 0, top: 9, bottom: 9 };
  const r = el.getBoundingClientRect();
  return { vis: r.top < vh * 1.05 && r.bottom > -vh * 0.05, p: clamp(-r.top / Math.max(1, r.height - vh), 0, 1), top: r.top / vh, bottom: r.bottom / vh };
}

export async function createScene(canvas, labels, onProgress = () => {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  onProgress(0.25);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 12);
  const key = new THREE.DirectionalLight('#fff1dc', 2.2); key.position.set(3, 6, 6); scene.add(key);
  const fill = new THREE.DirectionalLight('#ffd0a0', 0.7); fill.position.set(-5, 1, 3); scene.add(fill);
  scene.add(new THREE.HemisphereLight('#fff6e8', '#b0703a', 0.5));
  try { await Promise.all([document.fonts.load('400 40px Bungee'), document.fonts.load('400 40px "Yatra One"')]); } catch { /* offline */ }
  const logo = await loadLogo();
  onProgress(0.45);

  /* ---------- hero frankie ---------- */
  const hero = new THREE.Group(); scene.add(hero);
  const spin = new THREE.Group(); hero.add(spin);
  const roll = makeRoll({ seed: 3 }); spin.add(roll);
  const { H, R } = roll.userData;
  roll.position.y = -H / 2;
  const mound = makeMound(0.42); mound.position.y = H / 2 - 0.12; mound.scale.y = 0.55; spin.add(mound);
  const sleeve = makeSleeve(R + 0.035, logo); sleeve.position.y = -H / 2 - 0.02; spin.add(sleeve);
  sleeve.userData.mats.forEach((m) => { m.transparent = true; });

  // filling: pieces that sit in the open top, and fly out on scroll
  const pieces = [];
  const tmp2 = new THREE.Vector3();
  const add = (mesh, group, inside, out, spinv) => { mesh.userData = { group, inside, out, spin: spinv, rot0: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6) }; hero.add(mesh); pieces.push(mesh); return mesh; };
  const top = H / 2;
  const ring = (i, n, rr, y) => new THREE.Vector3(Math.cos(i / n * 6.28) * rr, y, Math.sin(i / n * 6.28) * rr);
  // [label key, list of out positions] — out positions are relative to the roll centre, in roll units
  for (let i = 0; i < 5; i++) add(i % 2 ? makePaneer(i) : makeTikka(i), 'filling', ring(i, 5, 0.2, top + 0.08 + (i % 2) * 0.1), new THREE.Vector3(-1.75 + (i % 3) * 0.32, 1.15 - Math.floor(i / 3) * 0.32 + (i % 2) * 0.06, 0.2 * (i % 2)), 1);
  for (let i = 0; i < 4; i++) add(makeOnion(i), 'onion', ring(i + 0.5, 4, 0.24, top + 0.14), new THREE.Vector3(1.55 + (i % 2) * 0.34, 1.05 - Math.floor(i / 2) * 0.3, -0.1 + (i % 2) * 0.2), 0.6);
  for (let i = 0; i < 2; i++) add(makeChilli(i), 'chilli', ring(i, 2, 0.1, top + 0.22), new THREE.Vector3(-1.85 + i * 0.25, -0.55 - i * 0.28, 0.1), 0.5);
  for (let i = 0; i < 6; i++) add(makeLeaf(i), 'leaf', ring(i, 6, 0.28, top + 0.2), new THREE.Vector3(1.45 + (i % 3) * 0.28, -0.4 - Math.floor(i / 3) * 0.3, 0.15 * (i % 2)), 1.4);
  for (let i = 0; i < 3; i++) add(makeDrop(), 'drop', ring(i, 3, 0.1, top - 0.2), new THREE.Vector3(1.8 - i * 0.22, -1.25 + i * 0.14, 0.2), 0.2);
  // masala dust burst
  const MN = 260, mpos = new Float32Array(MN * 3), mdir = [], mcol = new Float32Array(MN * 3);
  const pal = [[0.85, 0.27, 0.06], [0.62, 0.17, 0.05], [0.95, 0.55, 0.12], [0.45, 0.25, 0.1]];
  for (let i = 0; i < MN; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.2 - 0.2, s = 0.6 + Math.random() * 1.6; mdir.push(new THREE.Vector3(Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + 0.4, Math.sin(a) * Math.cos(e) * s * 0.5)); const c = pal[i % 4]; mcol.set(c, i * 3); }
  const mgeo = new THREE.BufferGeometry(); mgeo.setAttribute('position', new THREE.BufferAttribute(mpos, 3)); mgeo.setAttribute('color', new THREE.BufferAttribute(mcol, 3));
  const masala = new THREE.Points(mgeo, new THREE.PointsMaterial({ size: 0.035, vertexColors: true, transparent: true, depthWrite: false }));
  spin.add(masala);
  const hshadow = contactShadow(3.2, 1.6, 0.5); hero.add(hshadow);
  onProgress(0.7);

  /* ---------- truck ---------- */
  const truckPivot = new THREE.Group(); scene.add(truckPivot);
  const truck = makeTruck(logo); truckPivot.add(truck);
  const tshadow = contactShadow(7.5, 2.8, 0.55); truckPivot.add(tshadow);
  renderer.compile(scene, camera);
  onProgress(1);

  /* ---------- layout ---------- */
  let vw = 1, vh = 1, halfH = 1, halfW = 1, mobile = false;
  const els = { hero: document.querySelector('[data-hero]'), truck: document.querySelector('[data-truck]') };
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
  const wy = (f) => (0.5 - f) * 2 * halfH;

  // label anchors: average of a group's pieces
  const groups = ['filling', 'onion', 'chilli', 'leaf', 'drop', 'roti'];
  const v = new THREE.Vector3(), tmp = new THREE.Vector3(), wp = new THREE.Vector3();
  function placeLabels(show) {
    for (const key of groups) {
      const el = labels[key]; if (!el) continue;
      if (key === 'roti') { v.set(0, -0.2, R); spin.localToWorld(v); }
      else { v.set(0, 0, 0); let n = 0; for (const m of pieces) if (m.userData.group === key) { v.add(m.getWorldPosition(wp)); n++; } v.multiplyScalar(1 / n); }
      v.project(camera);
      el.style.transform = `translate(${(v.x * 0.5 + 0.5) * vw}px, ${(-v.y * 0.5 + 0.5) * vh}px)`;
      el.style.opacity = String(show);
    }
  }

  const api = { intro: 0 };
  const clock = new THREE.Clock();
  const sp = { hero: 0, truck: 0 };
  let raf, dist = 0, lastX = null;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    const k = api._snap ? 1 : 1 - Math.exp(-dt * 6);
    mouse.sx = lerp(mouse.sx, mouse.x, 1 - Math.exp(-dt * 3)); mouse.sy = lerp(mouse.sy, mouse.y, 1 - Math.exp(-dt * 3));
    const ie = eo(api.intro);
    let any = false;

    /* hero */
    const Hs = track(els.hero, vh);
    hero.visible = Hs.vis && api.intro > 0;
    let labelShow = 0;
    if (hero.visible) {
      any = true;
      sp.hero = lerp(sp.hero, Hs.p, k);
      const p = sp.hero;
      const unwrap = sm(0.06, 0.26, p), burst = sm(0.2, 0.48, p), back = sm(0.82, 0.97, p);
      const open = burst * (1 - back);
      labelShow = sm(0.42, 0.5, p) * (1 - sm(0.76, 0.82, p));
      const fit = Math.min(1, halfW * 2 / (mobile ? 4.6 : 6.2));
      const s = fit * (mobile ? 0.95 : 1.45) * (0.75 + 0.25 * ie) * (1 - open * 0.08);
      const offY = Hs.top > 0 ? -Hs.top * 2 * halfH : Hs.bottom < 1 ? (1 - Hs.bottom) * 2 * halfH : 0; // move with the page outside the pin
      hero.position.set(mobile ? 0 : lerp(halfW * 0.16, 0, sm(0.1, 0.3, p)) * (1 - back) + back * halfW * (mobile ? 0 : 0.34), wy(mobile ? 0.44 : 0.6) + offY - (1 - ie) * 1.5 + open * 0.35, 0);
      hero.scale.setScalar(s);
      // upright and gently spinning → tilted showcase while exploded
      spin.rotation.set(mouse.sy * 0.08 + open * 0.15, t * 0.35 * (1 - open * 0.8) + p * 3.2 + mouse.sx * 0.25, lerp(-0.22, -0.5, unwrap) * (1 - back) + back * -0.22);
      // sleeve slides off and fades, returns at the end
      const off = unwrap * (1 - back);
      sleeve.position.y = -H / 2 - 0.02 - off * 1.7;
      sleeve.userData.mats.forEach((m) => { m.opacity = 1 - sm(0.4, 0.9, off); });
      sleeve.visible = off < 0.99;
      // pieces
      spin.updateMatrix();
      const outv = tmp2;
      for (const m of pieces) {
        const u = m.userData;
        const delay = (u.out.x > 0 ? 0.04 : 0) + Math.abs(u.out.y) * 0.03;
        const b = eo(clamp((open - delay) / (1 - delay), 0, 1));
        // pieces orbit in screen space; undo the spin so they stay put on screen
        tmp.copy(u.inside).applyMatrix4(spin.matrix);
        outv.copy(u.out); if (mobile) { outv.x *= 0.5; outv.y *= 1.35; }
        m.position.lerpVectors(tmp, outv, b);
        m.position.y += Math.sin(b * Math.PI) * 0.7 + Math.sin(t * 1.3 + u.rot0.x) * 0.04 * b;
        m.rotation.set(u.rot0.x + t * u.spin * b, u.rot0.y + t * u.spin * 0.7 * b, u.rot0.z);
        m.visible = b > 0.002 || u.inside.y > top - 0.15;
        const ss = u.group === 'leaf' ? 1.1 : 1;
        m.scale.setScalar(ss * (1 + 0.25 * b));
      }
      // masala burst
      const mb = sm(0.22, 0.6, p) * (1 - back);
      masala.visible = mb > 0.01;
      if (masala.visible) {
        const a = mgeo.attributes.position;
        for (let i = 0; i < MN; i++) { const d = mdir[i], e = eo(mb); a.setXYZ(i, d.x * e * 1.4, top + d.y * e * 1.2 - mb * mb * 0.8, d.z * e); }
        a.needsUpdate = true;
        masala.material.opacity = Math.min(1, mb * 3) * (1 - sm(0.7, 1, mb));
      }
      hshadow.position.y = -H / 2 - 0.1;
      hshadow.material.opacity = 1 - open * 0.4;
    }
    placeLabels(hero.visible ? labelShow : 0);

    /* truck: drives across as you scroll through the section */
    const T = track(els.truck, vh);
    truckPivot.visible = T.vis;
    if (T.vis) {
      any = true;
      sp.truck = lerp(sp.truck, T.p, k);
      const p = sp.truck;
      const s = mobile ? Math.min(0.5, camera.aspect * 0.8) : Math.min(0.7, halfW * 2 / 16);
      const span = halfW + 3.6 * s;
      const x = lerp(-span, span, p);
      if (lastX !== null) dist += x - lastX; lastX = x;
      const offY = T.top > 0 ? -T.top * 2 * halfH : T.bottom < 1 ? (1 - T.bottom) * 2 * halfH : 0;
      truckPivot.position.set(x, wy(0.86) + offY + Math.abs(Math.sin(t * 9)) * 0.012, 0);
      truckPivot.scale.setScalar(s);
      truckPivot.rotation.set(0.12, -0.35 + mouse.sx * 0.05, 0);
      for (const w of truck.userData.wheels) w.rotation.z = -dist / (0.52 * s);
      truck.rotation.z = Math.sin(t * 7) * 0.004;
    }

    if (any) renderer.render(scene, camera); else renderer.clear();
  }
  frame();
  api.measure = measure;
  api.debug = { scene, camera, hero, spin, truck };
  return api;
}
