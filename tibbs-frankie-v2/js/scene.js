// One fixed WebGL layer. Each [data-slot] element in the page gets an enamel badge
// that follows the slot's box on screen, so layout stays in CSS.
import * as THREE from 'three';
import { studioEnvironment } from './env.js';
import { makeBadge, dustTexture, loadLogo, setAniso } from './models.js';

const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const eo = (t) => 1 - Math.pow(1 - t, 3);

export async function createScene(canvas, onProgress = () => {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  onProgress(0.4);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 12);
  const key = new THREE.DirectionalLight('#fff4e0', 1.6); key.position.set(3, 5, 6); scene.add(key);
  try { await Promise.all([document.fonts.load('400 40px Bungee'), document.fonts.load('400 40px "Yatra One"', 'दिल')]); } catch { /* offline */ }
  const logo = await loadLogo();
  onProgress(0.7);

  const items = [...document.querySelectorAll('[data-slot]')].map((el) => {
    const pivot = new THREE.Group(), b = makeBadge(logo);
    pivot.add(b); scene.add(pivot);
    return { el, kind: el.dataset.slot, pivot, b, e: 0 };
  });
  const BW = items[0]?.b.userData.size.W || 3.2;

  /* spice dust that drifts around the hero badge */
  const N = 160, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = [];
  const pal = [[0.86, 0.3, 0.06], [0.95, 0.62, 0.12], [0.7, 0.16, 0.05], [1, 0.86, 0.35]];
  for (let i = 0; i < N; i++) { seed.push([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 6.28, 0.15 + Math.random() * 0.35]); col.set(pal[i % 4], i * 3); }
  const dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); dgeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ map: dustTexture(), size: 0.07, vertexColors: true, transparent: true, depthWrite: false, opacity: 0.9 }));
  scene.add(dust);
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

  const api = { intro: 0 };
  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    const k = 1 - Math.exp(-dt * 5);
    mouse.sx = lerp(mouse.sx, mouse.x, 1 - Math.exp(-dt * 3)); mouse.sy = lerp(mouse.sy, mouse.y, 1 - Math.exp(-dt * 3));
    const ie = eo(api.intro);
    let any = false, heroAt = null;
    for (const it of items) {
      const r = it.el.getBoundingClientRect();
      const vis = r.bottom > -vh * 0.25 && r.top < vh * 1.25 && r.width > 0;
      it.pivot.visible = vis;
      if (!vis) continue;
      any = true;
      // slot centre → world (z = 0 plane), slot width → badge scale
      const x = ((r.left + r.width / 2) / vw * 2 - 1) * halfW, y = -((r.top + r.height / 2) / vh * 2 - 1) * halfH;
      const s = (r.width / vw) * 2 * halfW / BW;
      const enter = clamp((vh - r.top) / (vh + r.height), 0, 1); // 0 entering from below → 1 gone above
      it.e = lerp(it.e, enter, k);
      const swayY = Math.sin(t * 0.6) * 0.14 + mouse.sx * 0.35, swayX = Math.sin(t * 0.8) * 0.05 - mouse.sy * 0.18;
      if (it.kind === 'hero') {
        const out = sm(0.55, 1, it.e); // flips to the back as the hero scrolls away
        it.pivot.position.set(x, y + Math.sin(t * 1.1) * 0.06 * s - (1 - ie) * 1.2, 0);
        it.pivot.scale.setScalar(s * (0.7 + 0.3 * ie));
        it.b.rotation.set(swayX + out * 0.3, swayY - 0.25 + out * Math.PI, Math.sin(t * 0.5) * 0.03 - 0.04);
        heroAt = { x, y, s, out };
      } else {
        const inn = sm(0.12, 0.5, it.e); // spins in as it arrives
        it.pivot.position.set(x, y + Math.sin(t * 1.1 + 1) * 0.05 * s, 0);
        it.pivot.scale.setScalar(s * (0.6 + 0.4 * inn));
        it.b.rotation.set(swayX, swayY + (1 - inn) * Math.PI * 2.5, (1 - inn) * 0.4);
      }
    }
    dust.visible = !!heroAt;
    if (heroAt) {
      const a = dgeo.attributes.position, R = 2.4 * heroAt.s;
      for (let i = 0; i < N; i++) {
        const q = seed[i], fall = ((q[1] + 1) / 2 - t * q[4] * 0.12) % 1;
        const yy = ((fall + 1) % 1) * 2 - 1;
        a.setXYZ(i, heroAt.x + q[0] * R * 1.4 + Math.sin(t * 0.7 + q[3]) * 0.08, heroAt.y + yy * R, q[2] * 1.5);
      }
      a.needsUpdate = true;
      dust.material.opacity = 0.85 * ie * (1 - heroAt.out);
      dust.material.size = 0.06 * Math.max(0.6, heroAt.s);
    }
    if (any || api._force) renderer.render(scene, camera);
    else renderer.clear();
  }
  frame();
  return api;
}
