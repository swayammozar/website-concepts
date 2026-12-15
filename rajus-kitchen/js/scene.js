// One fixed WebGL layer. Each [data-slot] in the page is a box that a 3D piece follows on screen:
// garland, sign, wok (hero), triple (pinned bowl), night (the same sign, lit, at the end).
import * as THREE from 'three';
import { studioEnvironment } from './env.js';
import { makeSign, makeWok, makeTriple, clamp, sstep } from './models.js';
import { createGarland } from './garland.js';

const lerp = THREE.MathUtils.lerp;
export async function createScene(canvas, onProgress = () => {}, { reduced = false } = {}) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 620;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 2 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.LinearToneMapping; renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.environment = studioEnvironment(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60); camera.position.z = 12;
  const key = new THREE.DirectionalLight('#fff3df', 3.1); key.position.set(-3.6, 6.2, 8); key.castShadow = true;
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); key.shadow.bias = -0.0016; key.shadow.normalBias = 0.045; key.shadow.radius = 4.5;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#ffd9a8', 0.7); fill.position.set(5, 1, 5); scene.add(fill);
  const tick = () => new Promise((r) => setTimeout(r, 0));
  onProgress(0.3); await tick();

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.15, color: '#3a0a0c' })); wall.position.z = -0.95; wall.receiveShadow = true; scene.add(wall);
  const sign = new THREE.Group(), signObj = makeSign(); sign.add(signObj); scene.add(sign);
  const garland = createGarland(scene);
  onProgress(0.5); await tick();
  const wok = new THREE.Group(), wokObj = makeWok({ grains: small ? 2000 : 4200 }); wok.add(wokObj); scene.add(wok);
  onProgress(0.7); await tick();
  const triple = new THREE.Group(), tripleObj = makeTriple({ grains: small ? 2700 : 5600 }); triple.add(tripleObj); scene.add(triple);
  const table = new THREE.Mesh(new THREE.CircleGeometry(4, 40), new THREE.ShadowMaterial({ opacity: 0.32, color: '#5a2a00' })); table.rotation.x = -Math.PI / 2; table.position.y = -0.56; table.receiveShadow = true; tripleObj.add(table);
  onProgress(0.88); await tick();

  const slot = (n) => document.querySelector(`[data-slot="${n}"]`);
  const S = { garland: slot('garland'), sign: slot('sign'), wok: slot('wok'), triple: slot('triple'), night: slot('night') };
  let vw = 1, vh = 1, halfH = 1, halfW = 1, px = 1;
  function measure() {
    const w0 = vw; vw = window.innerWidth; vh = window.innerHeight; renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z; halfW = halfH * camera.aspect; px = (2 * halfH) / vh;
    const c = key.shadow.camera, R = Math.max(halfW, halfH) + 1.2; c.left = -R; c.right = R; c.top = halfH + 2.5; c.bottom = -halfH - 2.5; c.near = 1; c.far = 26; c.updateProjectionMatrix();
    if (Math.abs(vw - w0) > 2) garland.build(halfW * 2 + 2, px);
  }
  measure(); window.addEventListener('resize', measure);

  const mouse = { x: 0, y: 0, sx: 0, sy: 0, wx: 99, wy: 99, vx: 0, vy: 0 };
  window.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / vw) * 2 - 1; mouse.y = (e.clientY / vh) * 2 - 1;
    const wx = mouse.x * halfW, wy = -mouse.y * halfH; if (mouse.wx < 50) { mouse.vx = clamp(wx - mouse.wx, -0.3, 0.3); mouse.vy = clamp(wy - mouse.wy, -0.3, 0.3); } mouse.wx = wx; mouse.wy = wy;
  }, { passive: true });

  const api = { intro: 0, triple: 0, pick: 'chicken', lit: 0, renderer, scene, camera, time: null };
  // screen box -> world position on the plane z, corrected for perspective
  const place = (el, z = 0) => {
    const r = el.getBoundingClientRect(), k = (camera.position.z - z) / camera.position.z;
    return { vis: r.bottom > -vh * 0.25 && r.top < vh * 1.25 && r.width > 0, x: ((r.left + r.width / 2) / vw * 2 - 1) * halfW * k, y: -((r.top + r.height / 2) / vh * 2 - 1) * halfH * k, w: r.width * px * k, h: r.height * px * k, top: (1 - (r.top / vh) * 2) * halfH * k, r };
  };
  const clock = new THREE.Clock(); let T = 0, drawn = true;
  renderer.compile(scene, camera);

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05); T = api.time ?? T + dt;
    const k3 = 1 - Math.exp(-dt * 3); mouse.sx = lerp(mouse.sx, mouse.x, k3); mouse.sy = lerp(mouse.sy, mouse.y, k3);
    const it = api.intro, scrolled = clamp(window.scrollY / vh, 0, 1.5);
    let any = false;

    // hero ------------------------------------------------------------
    const g = place(S.garland), hs = place(S.sign, -0.55), nt = S.night ? place(S.night) : { vis: false };
    garland.root.visible = g.vis; wall.visible = scrolled < 0.95; wall.material.opacity = 0.15 * (1 - sstep(0.25, 0.9, scrolled));
    if (g.vis) {
      any = true; garland.root.position.set(0, g.top, -0.2);
      const p = { x: mouse.wx, y: mouse.wy - g.top, r: 95 * px, vx: mouse.vx * 0.5, vy: mouse.vy * 0.5 };
      garland.update(dt, p, reduced ? 0 : 1); mouse.vx *= 0.8; mouse.vy *= 0.8;
    }
    sign.visible = hs.vis || nt.vis;
    if (hs.vis) {
      any = true; const drop = 1 - Math.pow(1 - clamp(it * 1.5), 3);
      sign.position.set(hs.x, hs.y + (1 - drop) * 5 - scrolled * 0.35, -0.55); sign.scale.setScalar(hs.w / 2);
      const swing = (1 - clamp(it)) * Math.sin(it * 16) * 0.12;
      signObj.rotation.set(-0.03 - mouse.sy * 0.05, mouse.sx * 0.1 - 0.05, 0.035 + swing);
      signObj.userData.white.emissiveIntensity = 0.18; signObj.userData.red.emissiveIntensity = 0.22;
    } else if (nt.vis) {
      any = true; sign.position.set(nt.x, nt.y, 0); sign.scale.setScalar(nt.w / 2);
      const en = sstep(1.0, 0.25, nt.r.top / vh);
      signObj.rotation.set(0.04 - mouse.sy * 0.08, (1 - en) * -0.9 + mouse.sx * 0.16, 0.03);
      const fl = en > 0.6 ? (en < 0.97 && !reduced && Math.sin(en * 260) > 0.4 ? 0.35 : 1) : 0; api.lit = lerp(api.lit, fl, 1 - Math.exp(-dt * 16));
      S.night.parentElement.style.setProperty('--lit', api.lit.toFixed(2)); signObj.userData.white.emissiveIntensity = 0.05 + 1.1 * api.lit; signObj.userData.red.emissiveIntensity = 0.05 + 0.75 * api.lit;
    }
    const w = place(S.wok, 0.5); wok.visible = w.vis;
    if (w.vis) {
      any = true; const e = 1 - Math.pow(1 - clamp((it - 0.3) / 0.7), 3);
      wok.position.set(w.x + (1 - e) * 4.5, w.y - scrolled * 0.2, 0.5); wok.scale.setScalar(w.w / 2);
      wokObj.rotation.set(0.5 + mouse.sy * 0.05, -0.12 + mouse.sx * 0.12, 0.05);
      wokObj.userData.update((T / 2.7) % 1, scrolled * 1.2, reduced);
    }

    // the triple ------------------------------------------------------
    const t = place(S.triple); triple.visible = t.vis;
    if (t.vis) {
      any = true; triple.position.set(t.x, t.y, 0); triple.scale.setScalar(t.w / 2.55);
      tripleObj.rotation.set(0.68 + mouse.sy * 0.05, -0.25 + api.triple * 0.75 + mouse.sx * 0.18 + (reduced ? 0 : Math.sin(T * 0.4) * 0.04), 0);
      tripleObj.userData.update(reduced ? Math.max(api.triple, 0.99) : api.triple, T, api.pick, dt);
    }
    key.intensity = nt.vis && !hs.vis && !t.vis ? lerp(0.8, 1.6, api.lit) : 3.1;
    if (any) { renderer.render(scene, camera); drawn = true; } else if (drawn) { renderer.clear(); drawn = false; }
  }
  frame(); onProgress(1);
  return api;
}
