// Add-to-cart throw: the product's 3D pack flies from its photo into the cart button.
// Runs on its own small overlay renderer so it can pass over the nav and modals.
import * as THREE from 'three';
import { makePack } from './packs.js';
import { studioEnvironment } from './env.js';

const DUR = 0.95;
let R = null;

function setup() {
  const canvas = document.createElement('canvas');
  canvas.id = 'fly';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  const key = new THREE.DirectionalLight('#ffffff', 1.5); key.position.set(4, 6, 6); scene.add(key);
  const back = new THREE.DirectionalLight('#ffe2b8', 1.1); back.position.set(-3, 2, -5); scene.add(back);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 0, 12);
  const size = { vw: 1, vh: 1, halfH: 1, halfW: 1 };
  const resize = () => {
    size.vw = window.innerWidth; size.vh = window.innerHeight;
    renderer.setSize(size.vw, size.vh, false);
    camera.aspect = size.vw / size.vh; camera.updateProjectionMatrix();
    size.halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    size.halfW = size.halfH * camera.aspect;
  };
  resize();
  window.addEventListener('resize', resize);
  R = { renderer, scene, camera, size, cache: new Map(), flights: [], raf: 0 };
}

// a pack normalised to max dimension 1, centred on its origin
function packFor(p) {
  if (!R.cache.has(p.id)) {
    const pack = makePack(p);
    const box = new THREE.Box3().setFromObject(pack);
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    pack.position.sub(c);
    const g = new THREE.Group(); g.add(pack);
    g.userData.norm = 1 / Math.max(s.x, s.y, s.z);
    const round = ['bottle', 'syrup', 'jar'].includes(p.type);
    g.userData.yaw = p.type === 'strip' ? -0.28 : p.type === 'tube' ? -0.35 : round ? 0.12 : -0.52;
    R.cache.set(p.id, g);
  }
  const src = R.cache.get(p.id);
  const g = src.clone();
  g.userData = { ...src.userData };
  return g;
}

const toWorld = (x, y, out) => out.set((x / R.size.vw * 2 - 1) * R.size.halfW, -(y / R.size.vh * 2 - 1) * R.size.halfH, 0);
const pxToWorld = (px) => (px / R.size.vh) * 2 * R.size.halfH;
const easeIO = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function tick() {
  const done = [];
  for (const f of R.flights) {
    f.t = (performance.now() - f.start) / 1000 / DUR;
    const k = Math.min(1, f.t), e = easeIO(k), a = 1 - e;
    const P = f.obj.position;
    P.copy(f.from).multiplyScalar(a * a).addScaledVector(f.ctrl, 2 * a * e).addScaledVector(f.to, e * e);
    P.z = Math.sin(k * Math.PI) * 2.2; // lift toward the camera mid-flight
    const s = THREE.MathUtils.lerp(f.s0, f.s1, Math.pow(e, 0.8)) * (k > 0.86 ? 1 - (k - 0.86) / 0.14 * 0.85 : 1);
    f.obj.scale.setScalar(s);
    f.obj.rotation.set(0.2 + Math.sin(k * Math.PI) * 0.6, f.obj.userData.yaw + e * Math.PI * 2.2, Math.sin(k * Math.PI) * -0.35);
    if (k >= 1) done.push(f);
  }
  for (const f of done) {
    R.scene.remove(f.obj);
    R.flights.splice(R.flights.indexOf(f), 1);
    const b = document.querySelector('.cartbtn');
    if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  }
  if (R.flights.length) { R.renderer.render(R.scene, R.camera); R.raf = requestAnimationFrame(tick); }
  else { R.renderer.clear(); R.raf = 0; }
}

export function throwToCart(p, img) {
  try { return launch(p, img); } catch (e) { console.warn('throw skipped', e); return false; }
}

function launch(p, img) {
  const target = document.querySelector('.cartbtn');
  if (!p || !img || !target) return false;
  const a = img.getBoundingClientRect(), b = target.getBoundingClientRect();
  if (!a.width || a.bottom < 0 || a.top > window.innerHeight) return false;
  if (!R) setup();
  const obj = packFor(p);
  const from = toWorld(a.left + a.width / 2, a.top + a.height / 2, new THREE.Vector3());
  const to = toWorld(b.left + 22, b.top + b.height / 2, new THREE.Vector3());
  const lift = Math.min(a.top + a.height / 2, b.top) - Math.max(120, window.innerHeight * 0.18);
  const ctrl = toWorld((a.left + a.width / 2) * 0.35 + (b.left + 22) * 0.65, Math.max(10, lift), new THREE.Vector3());
  const s0 = pxToWorld(Math.min(a.width, a.height) * 0.78) * obj.userData.norm;
  const s1 = pxToWorld(26) * obj.userData.norm;
  obj.position.copy(from); obj.scale.setScalar(s0);
  R.scene.add(obj);
  R.flights.push({ obj, from, to, ctrl, s0, s1, t: 0, start: performance.now() });
  img.animate([{ opacity: 1 }, { opacity: 0.15, offset: 0.15 }, { opacity: 0.15, offset: 0.55 }, { opacity: 1 }], { duration: 1100, easing: 'ease-out' });
  if (!R.raf) R.raf = requestAnimationFrame(tick);
  return true;
}
