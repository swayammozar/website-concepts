// Procedural models: silver cloche + platter, chocolate truffles, macarons, hamper box.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
let ANISO = 8;
export const setAniso = (n) => { ANISO = n; };

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function rng(seed) { let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; s = s || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// smooth 3D value noise for organic displacement
function noise3(seed = 1) {
  const p = new Uint8Array(512); const r = rng('n' + seed);
  const perm = [...Array(256).keys()].sort(() => r() - 0.5);
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const g = (i) => (p[i] / 255) * 2 - 1;
  const f = (t) => t * t * (3 - 2 * t);
  return (x, y, z) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
    x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
    const u = f(x), v = f(y), w = f(z);
    const A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
    const L = THREE.MathUtils.lerp;
    return L(L(L(g(AA), g(BA), u), L(g(AB), g(BB), u), v), L(L(g(AA + 1), g(BA + 1), u), L(g(AB + 1), g(BB + 1), u), v), w);
  };
}

/* ---------------- silver cloche ---------------- */
export const silver = () => new THREE.MeshPhysicalMaterial({ color: '#ECECEE', metalness: 1, roughness: 0.09, clearcoat: 0.4, clearcoatRoughness: 0.08, side: THREE.DoubleSide, envMapIntensity: 1.25 });
export const gold = (rough = 0.22) => new THREE.MeshPhysicalMaterial({ color: '#D8B06A', metalness: 1, roughness: rough, clearcoat: 0.3, envMapIntensity: 1.2 });

export function makeCloche() {
  const R = 1.58, H = 1.22;
  const pts = [V2(R + 0.1, 0), V2(R + 0.11, 0.035), V2(R + 0.07, 0.075), V2(R, 0.09)];
  for (let i = 1; i <= 40; i++) {
    const a = (i / 40) * Math.PI / 2;
    pts.push(V2(Math.max(0.0001, R * Math.pow(Math.cos(a), 0.92)), 0.09 + H * Math.pow(Math.sin(a), 0.86)));
  }
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.LatheGeometry(pts, 160), silver());
  g.add(dome);
  // gold bead on the rim
  const bead = new THREE.Mesh(new THREE.TorusGeometry(R + 0.105, 0.03, 16, 200), gold());
  bead.rotation.x = Math.PI / 2; bead.position.y = 0.04; g.add(bead);
  // handle: stem + flattened knob with gold collar
  const knobPts = [V2(0.15, 0), V2(0.12, 0.06), V2(0.09, 0.14), V2(0.1, 0.2), V2(0.24, 0.27), V2(0.3, 0.34), V2(0.27, 0.42), V2(0.14, 0.47), V2(0.0001, 0.48)];
  const knob = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(knobPts).getPoints(60), 96), silver());
  knob.position.y = 0.09 + H - 0.02; g.add(knob);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.025, 12, 64), gold());
  collar.rotation.x = Math.PI / 2; collar.position.y = 0.09 + H + 0.18; g.add(collar);
  g.userData = { R, H };
  return g;
}

export function makePlatter() {
  const pts = [V2(0.0001, 0.02), V2(1.9, 0.02), V2(2.1, 0.06), V2(2.32, 0.16), V2(2.38, 0.2), V2(2.36, 0.225), V2(2.28, 0.21), V2(2.06, 0.1), V2(1.9, 0.07), V2(0.0001, 0.07)];
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 160), silver());
  g.add(m);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.37, 0.022, 12, 220), gold());
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.215; g.add(rim);
  return g;
}

/* ---------------- chocolate truffles ---------------- */
function truffleTexture(kind, seed) {
  const S = 512, [c, x] = cv(S, S / 2); const r = rng('t' + kind + seed);
  const base = { dark: '#3A2218', milk: '#6B4128', white: '#EFE6D2', ruby: '#7E2B3A' }[kind] || '#3A2218';
  x.fillStyle = base; x.fillRect(0, 0, S, S / 2);
  if (kind === 'dark') { // cocoa dusting
    for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${90 + r() * 40},${55 + r() * 25},${35 + r() * 15},${0.25 + r() * 0.4})`; x.fillRect(r() * S, r() * S / 2, 1 + r() * 2, 1 + r() * 2); }
  }
  if (kind === 'milk' || kind === 'ruby') { // drizzle lines
    x.strokeStyle = kind === 'milk' ? '#F1E4CC' : '#F6D4DC'; x.lineWidth = 5; x.lineCap = 'round';
    for (let k = 0; k < 7; k++) { x.beginPath(); const y0 = 40 + k * 28 + r() * 10; x.moveTo(0, y0); for (let X = 0; X <= S; X += 16) x.lineTo(X, y0 + Math.sin(X * 0.05 + k) * 7); x.stroke(); }
  }
  if (kind === 'white') { for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(160,110,60,${0.15 + r() * 0.25})`; x.fillRect(r() * S, r() * S / 2, 2 + r() * 4, 2 + r() * 3); } }
  // gold leaf flakes
  if (kind !== 'dark' || seed % 2) {
    for (let i = 0; i < 5; i++) {
      const px = r() * S, py = 20 + r() * 60, w = 14 + r() * 24;
      x.fillStyle = '#E2B85E'; x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 7; k++) x.lineTo(px + Math.cos(k) * w * (0.5 + r()), py + Math.sin(k) * w * 0.5 * (0.5 + r()));
      x.fill();
    }
  }
  return tex(c);
}
export function makeTruffle(kind = 'dark', seed = 1) {
  const geo = new THREE.SphereGeometry(0.34, 72, 54);
  const n = noise3(seed), pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const d = 1 + n(v.x * 4 + seed, v.y * 4, v.z * 4) * 0.06 + n(v.x * 14, v.y * 14, v.z * 14 + seed) * 0.012;
    v.multiplyScalar(d); v.y *= 0.92; pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const gloss = kind === 'dark' ? 0.75 : 0.42;
  const mat = new THREE.MeshPhysicalMaterial({ map: truffleTexture(kind, seed), roughness: gloss, clearcoat: kind === 'dark' ? 0 : 0.35, clearcoatRoughness: 0.4, sheen: kind === 'dark' ? 0.6 : 0, sheenColor: '#8a6a50' });
  return new THREE.Mesh(geo, mat);
}

/* ---------------- macarons ---------------- */
export function makeMacaron(color = '#E98A9A', fill = '#F7EEDC', seed = 1) {
  const g = new THREE.Group();
  const n = noise3(seed + 10);
  const shellPts = [V2(0.0001, 0), V2(0.4, 0), V2(0.445, 0.012), V2(0.46, 0.04), V2(0.455, 0.07), V2(0.44, 0.085), V2(0.43, 0.1), V2(0.39, 0.15), V2(0.3, 0.195), V2(0.16, 0.222), V2(0.0001, 0.23)];
  const shellGeo = () => {
    const geo = new THREE.LatheGeometry(new THREE.SplineCurve(shellPts).getPoints(40), 120);
    const pos = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const a = Math.atan2(v.z, v.x), rr = Math.hypot(v.x, v.z);
      if (v.y < 0.095 && rr > 0.38) { // ruffled "foot"
        const k = 1 + (n(Math.cos(a) * 9, Math.sin(a) * 9, v.y * 30) * 0.05 + 0.02) * (1 - v.y / 0.095);
        v.x *= k; v.z *= k; v.y += n(Math.cos(a) * 20, Math.sin(a) * 20, 3) * 0.008;
      } else { const k = 1 + n(v.x * 6, v.y * 6, v.z * 6) * 0.01; v.x *= k; v.z *= k; }
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const shellMat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.58, sheen: 0.5, sheenColor: '#ffffff', sheenRoughness: 0.6 });
  const top = new THREE.Mesh(shellGeo(), shellMat); top.position.y = 0.055;
  const bottom = new THREE.Mesh(shellGeo(), shellMat); bottom.rotation.x = Math.PI; bottom.position.y = -0.055;
  const filling = new THREE.Mesh(new THREE.CylinderGeometry(0.395, 0.395, 0.12, 96, 1), new THREE.MeshPhysicalMaterial({ color: fill, roughness: 0.4, clearcoat: 0.2 }));
  g.add(top, bottom, filling);
  g.scale.setScalar(0.9);
  return g;
}

/* ---------------- hamper box ---------------- */
function boxTexture(w, h, brand, label) {
  const [c, x] = cv(w, h); const r = rng('box' + label);
  x.fillStyle = '#121010'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 60; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.025})`; x.fillRect(r() * w, r() * h, 1, 1); }
  if (label) {
    x.fillStyle = '#D8B06A'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const cx = w * 0.36;
    x.font = `600 ${h * 0.2}px "Cormorant Garamond", Georgia, serif`;
    if ('letterSpacing' in x) x.letterSpacing = `${h * 0.04}px`;
    x.fillText(brand, cx + h * 0.02, h * 0.48);
    if ('letterSpacing' in x) x.letterSpacing = `${h * 0.012}px`;
    x.font = `500 ${h * 0.05}px Inter, Arial, sans-serif`;
    x.fillText('PATISSERIE  ·  MUMBAI', cx, h * 0.66);
    x.strokeStyle = '#D8B06A'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(cx - h * 0.3, h * 0.58); x.lineTo(cx + h * 0.3, h * 0.58); x.stroke();
  }
  return tex(c);
}
export function makeHamper(brand = 'DELIURE') {
  const W = 2.3, H = 1.25, D = 2.3, LH = 0.34;
  const g = new THREE.Group();
  const matte = (t) => new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.6 });
  const plain = matte(boxTexture(512, 256, brand, ''));
  const front = matte(boxTexture(1024, 512, brand, 'front'));
  const baseMats = [plain, plain, plain, plain, front, plain];
  const base = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 4, 0.03), baseMats);
  base.position.y = H / 2; g.add(base);
  // inside (dark velvet)
  const inner = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.02, D - 0.1), new THREE.MeshStandardMaterial({ color: '#3B0D16', roughness: 0.95 }));
  inner.position.y = H - 0.18; g.add(inner);
  const satin = new THREE.MeshPhysicalMaterial({ color: '#C99A4E', metalness: 0.55, roughness: 0.32, sheen: 1, sheenColor: '#ffe3a8', clearcoat: 0.4 });
  // base ribbons (vertical bands)
  const OX = W * 0.28, OZ = D * 0.22;
  const rb1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, H + 0.004, D + 0.012), satin); rb1.position.set(OX, H / 2, 0); g.add(rb1);
  const rb2 = new THREE.Mesh(new THREE.BoxGeometry(W + 0.012, H + 0.004, 0.26), satin); rb2.position.set(0, H / 2, -OZ); g.add(rb2);
  // lid group, hinged at the back edge
  const lid = new THREE.Group(); lid.position.set(0, H, -D / 2 - 0.03);
  const lidMesh = new THREE.Mesh(new RoundedBoxGeometry(W + 0.06, LH, D + 0.06, 4, 0.03), plain);
  lidMesh.position.set(0, LH / 2 - 0.12, D / 2 + 0.03); lid.add(lidMesh);
  const lb1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, LH + 0.01, D + 0.075), satin); lb1.position.copy(lidMesh.position); lb1.position.x += OX; lid.add(lb1);
  const lb2 = new THREE.Mesh(new THREE.BoxGeometry(W + 0.075, LH + 0.01, 0.26), satin); lb2.position.copy(lidMesh.position); lb2.position.z -= OZ; lid.add(lb2);
  // bow: two loops + two tails + knot
  const bow = new THREE.Group(); bow.position.set(OX, LH - 0.1, D / 2 + 0.03 - OZ); bow.rotation.y = 0.5;
  const loopGeo = new THREE.TorusGeometry(0.32, 0.07, 18, 64, Math.PI * 1.75);
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(loopGeo, satin);
    loop.scale.set(1.15, 0.62, 0.55); loop.rotation.set(Math.PI / 2 - 0.25, 0, s > 0 ? -0.6 : Math.PI + 0.6);
    loop.position.set(s * 0.33, 0.16, 0); bow.add(loop);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.7), satin);
    tail.position.set(s * 0.16, 0.02, 0.32); tail.rotation.set(0.08, s * 0.5, 0); bow.add(tail);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 32, 24), satin); knot.scale.set(1, 0.75, 1); knot.position.y = 0.12; bow.add(knot);
  lid.add(bow);
  g.add(lid);
  g.userData = { lid, W, H, D };
  return g;
}

/* soft round shadow */
export function contactShadow(w = 2, d = 2, strength = 0.55) {
  const [c, x] = cv(256, 256);
  const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, `rgba(0,0,0,${strength})`); gr.addColorStop(0.55, `rgba(0,0,0,${strength * 0.35})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.003;
  return m;
}

/* gold dust sprite */
export function dustTexture() {
  const [c, x] = cv(64, 64);
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,236,190,1)'); gr.addColorStop(0.25, 'rgba(240,200,120,0.6)'); gr.addColorStop(1, 'rgba(240,200,120,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
