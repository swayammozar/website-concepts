// Procedural models for Tibb's Frankie: rolled roti, wrapper sleeve, fillings, truck-art lorry.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import logoURL from '../assets/img/logo.webp';

const V2 = (x, y) => new THREE.Vector2(x, y);
const lerp = THREE.MathUtils.lerp;
let ANISO = 8;
export const setAniso = (n) => { ANISO = n; };

export const C = { red: '#E3171E', yellow: '#FFE41C', blue: '#1C2FA0', cream: '#F7EAD0', ink: '#1A1410', green: '#1F8F4E', pink: '#E8458B', teal: '#11A39B', orange: '#F28C1B' };

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function rng(seed) { let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; s = s || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
function noise3(seed = 1) {
  const p = new Uint8Array(512); const r = rng('n' + seed);
  const perm = [...Array(256).keys()].sort(() => r() - 0.5);
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const g = (i) => (p[i] / 255) * 2 - 1, f = (t) => t * t * (3 - 2 * t);
  return (x, y, z) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
    x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
    const u = f(x), v = f(y), w = f(z);
    const A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
    return lerp(lerp(lerp(g(AA), g(BA), u), lerp(g(AB), g(BB), u), v), lerp(lerp(g(AA + 1), g(BA + 1), u), lerp(g(AB + 1), g(BB + 1), u), v), w);
  };
}

export function loadLogo() {
  return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = logoURL; });
}

/* ---------------- roti ---------------- */
function rotiTextures(seed = 1) {
  const W = 1024, H = 512, r = rng('roti' + seed);
  const [c, x] = cv(W, H), [b, y] = cv(W, H);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#E9B56C'); g.addColorStop(1, '#DCA05A');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  y.fillStyle = '#808080'; y.fillRect(0, 0, W, H);
  // egg-wash patches (soft yellow)
  for (let i = 0; i < 26; i++) {
    const px = r() * W, py = r() * H, rr = 40 + r() * 110;
    const gr = x.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, 'rgba(240,196,70,.35)'); gr.addColorStop(1, 'rgba(240,196,70,0)');
    x.fillStyle = gr; x.fillRect(px - rr, py - rr, rr * 2, rr * 2);
  }
  // tawa char blisters: brown rings with darker centres, tiled horizontally
  // tawa blisters: irregular golden-brown patches, a few darker freckles
  const blob = (px, py, rr, col, a) => {
    for (const dx of [-W, 0, W]) {
      x.save(); x.translate(px + dx, py); x.rotate(r() * 3); x.scale(1 + r() * 1.2, 0.6 + r() * 0.5);
      const gr = x.createRadialGradient(0, 0, 0, 0, 0, rr);
      gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.6, `rgba(${col},${a * 0.45})`); gr.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = gr; x.beginPath(); x.arc(0, 0, rr, 0, 7); x.fill(); x.restore();
      const gb = y.createRadialGradient(px + dx, py, 0, px + dx, py, rr);
      gb.addColorStop(0, 'rgba(190,190,190,.8)'); gb.addColorStop(1, 'rgba(128,128,128,0)');
      y.fillStyle = gb; y.beginPath(); y.arc(px + dx, py, rr, 0, 7); y.fill();
    }
  };
  for (let i = 0; i < 70; i++) blob(r() * W, r() * H, 20 + r() * 50, '176,104,40', 0.25 + r() * 0.25);
  for (let i = 0; i < 90; i++) blob(r() * W, r() * H, 5 + r() * 14, '110,58,18', 0.25 + r() * 0.35);
  for (let i = 0; i < 25; i++) blob(r() * W, r() * H, 4 + r() * 7, '60,30,8', 0.5 + r() * 0.3);
  // pale flour streaks between the blisters
  for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(255,236,200,${0.15 + r() * 0.2})`; x.lineWidth = 2 + r() * 5; x.beginPath(); const sx = r() * W, sy = r() * H; x.moveTo(sx, sy); x.quadraticCurveTo(sx + 20 + r() * 40, sy + (r() - 0.5) * 30, sx + 40 + r() * 80, sy + (r() - 0.5) * 20); x.stroke(); }
  for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(90,46,14,${0.15 + r() * 0.35})`; x.beginPath(); x.arc(r() * W, r() * H, 0.6 + r() * 1.8, 0, 7); x.fill(); }
  // fine flour grain
  const id = x.getImageData(0, 0, W, H), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.8; }
  x.putImageData(id, 0, 0);
  return { map: tex(c), bump: tex(b, false) };
}

// a roti sheet rolled into a loose spiral, open at the top
export function makeRoll({ R0 = 0.4, turns = 1.4, step = 0.05, H = 2.5, seed = 1 } = {}) {
  const U = 200, V = 48, n = noise3(seed);
  const pos = [], uv = [], idx = [];
  const TH = turns * Math.PI * 2;
  for (let j = 0; j <= V; j++) {
    const v = j / V;
    for (let i = 0; i <= U; i++) {
      const u = i / U, th = u * TH;
      const top = H + 0.07 * Math.sin(th * 2.3 + 1) + n(Math.cos(th) * 2, Math.sin(th) * 2, 3) * 0.08 - (u < 0.15 ? (0.15 - u) * 0.4 : 0);
      const y = v * top;
      const bulge = 1 + 0.07 * Math.sin(Math.PI * Math.min(1, y / H)) + n(Math.cos(th) * 3, y * 2, 1) * 0.035;
      const r = (R0 + (th / (Math.PI * 2)) * step) * bulge;
      pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
      uv.push(u * turns * 1.3, v * 0.95);
    }
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
    const a = j * (U + 1) + i, b = a + 1, c2 = a + U + 1, d = c2 + 1;
    idx.push(a, c2, b, b, c2, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const t = rotiTextures(seed);
  const mat = new THREE.MeshPhysicalMaterial({ map: t.map, bumpMap: t.bump, bumpScale: 2.2, roughness: 0.78, sheen: 0.6, sheenColor: '#ffe0b0', sheenRoughness: 0.7, side: THREE.DoubleSide });
  const g = new THREE.Group();
  const roll = new THREE.Mesh(geo, mat); g.add(roll);
  // folded closed bottom
  const cap = new THREE.Mesh(new THREE.SphereGeometry(R0 + turns * step + 0.02, 48, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat);
  cap.scale.y = 0.35; g.add(cap);
  g.userData = { H, R: R0 + turns * step };
  return g;
}

/* ---------------- fillings ---------------- */
function charTexture(base, dark, seed) {
  const [c, x] = cv(256, 256); const r = rng('ch' + seed);
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { const px = r() * 256, py = r() * 256, rr = 6 + r() * 30; const g = x.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, dark); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(60,20,5,${r() * 0.5})`; x.fillRect(r() * 256, r() * 256, 2, 2); }
  for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(255,200,120,${r() * 0.35})`; x.fillRect(r() * 256, r() * 256, 2, 2); }
  return tex(c);
}
const lumpy = (geo, amt, seed) => {
  const n = noise3(seed), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + n(v.x * 5 + seed, v.y * 5, v.z * 5) * amt; p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
  geo.computeVertexNormals(); return geo;
};
export function makeTikka(seed = 1) {
  const geo = lumpy(new RoundedBoxGeometry(0.26, 0.2, 0.22, 4, 0.06), 0.18, seed);
  return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: charTexture('#C8501C', 'rgba(70,20,5,.75)', seed), roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.4 }));
}
export function makePaneer(seed = 1) {
  const geo = lumpy(new RoundedBoxGeometry(0.24, 0.2, 0.22, 3, 0.04), 0.08, seed);
  return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: charTexture('#F3E7CF', 'rgba(150,70,20,.6)', seed + 9), roughness: 0.6 }));
}
export function makeOnion(seed = 1) {
  const r = rng('on' + seed);
  const geo = new THREE.TorusGeometry(0.15 + r() * 0.05, 0.022, 10, 48, Math.PI * (1.2 + r() * 0.8));
  const mat = new THREE.MeshPhysicalMaterial({ color: '#D9A2C9', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, transmission: 0.25, thickness: 0.05, sheen: 0.5, sheenColor: '#ffffff' });
  return new THREE.Mesh(geo, mat);
}
export function makeChilli(seed = 1) {
  const r = rng('chil' + seed);
  const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.12, 0.05 + r() * 0.04, 0), new THREE.Vector3(0.26, 0.04, 0.02), new THREE.Vector3(0.4, -0.03 - r() * 0.05, 0.03), new THREE.Vector3(0.5, -0.12, 0.02)];
  const curve = new THREE.CatmullRomCurve3(pts);
  const TS = 40, RS = 12;
  const geo = new THREE.TubeGeometry(curve, TS, 0.035, RS, false);
  const p = geo.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= TS; i++) {
    const t = i / TS, k = t < 0.1 ? 0.6 + t * 4 : Math.max(0.05, 1 - Math.pow((t - 0.1) / 0.9, 1.8));
    curve.getPointAt(t, c);
    for (let j = 0; j <= RS; j++) { const ii = i * (RS + 1) + j; p.setXYZ(ii, c.x + (p.getX(ii) - c.x) * k, c.y + (p.getY(ii) - c.y) * k, c.z + (p.getZ(ii) - c.z) * k); }
  }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#2F8F2A', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 })));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.09, 8), new THREE.MeshStandardMaterial({ color: '#5B6B2A', roughness: 0.7 }));
  stem.rotation.z = Math.PI / 2 + 0.3; stem.position.set(-0.04, 0.01, 0); g.add(stem);
  return g;
}
export function makeLeaf(seed = 1) {
  const s = new THREE.Shape(); const r = rng('leaf' + seed);
  s.moveTo(0, 0);
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI, rr = 0.07 * (0.75 + 0.25 * Math.sin(i * 2.3 + r())); s.lineTo(Math.cos(a) * rr * 1.2, Math.sin(a) * rr + 0.05); }
  s.lineTo(0, 0);
  const geo = new THREE.ShapeGeometry(s);
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#3C9A3A', roughness: 0.45, side: THREE.DoubleSide }));
}
export function makeDrop() {
  const pts = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24, a = t * Math.PI; pts.push(V2(Math.max(0.0001, Math.sin(a) * 0.11 * Math.pow(1 - t * 0.85, 0.6)), -Math.cos(a) * 0.13 + t * t * 0.12)); }
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 32), new THREE.MeshPhysicalMaterial({ color: '#F0C04A', roughness: 0.05, transmission: 0.85, thickness: 0.2, ior: 1.35, clearcoat: 1 }));
}

export function makeMound(R) {
  const geo = lumpy(new THREE.SphereGeometry(R, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), 0.22, 7);
  return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: charTexture('#B8501E', 'rgba(70,25,5,.8)', 77), roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.3 }));
}

/* ---------------- wrapper sleeve ---------------- */
function sleeveTexture(logo) {
  const W = 2048, H = 640; const [c, x] = cv(W, H);
  x.fillStyle = C.red; x.fillRect(0, 0, W, H);
  // paper fibre
  const r = rng('paper');
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.05})`; x.fillRect(r() * W, r() * H, 1 + r() * 3, 1); }
  // printed bands
  x.fillStyle = C.yellow; x.fillRect(0, H - 70, W, 18); x.fillRect(0, 52, W, 10);
  x.fillStyle = C.blue; x.fillRect(0, H - 46, W, 10);
  const face = (cx) => {
    if (logo) { const lw = 560, lh = lw * logo.height / logo.width; x.drawImage(logo, cx - lw / 2, 150, lw, lh); }
    x.fillStyle = '#fff'; x.textAlign = 'center';
    x.font = '400 64px Bungee, Impact, sans-serif'; x.fillText('MUMBAI KA OG ROLL', cx, 470);
    x.font = '400 40px "Yatra One", serif'; x.fillText('दिल है हिंदुस्तानी', cx, 535);
  };
  face(W * 0.25); face(W * 0.75);
  return tex(c);
}
export function makeSleeve(R, logo) {
  const H = 1.3, U = 160;
  const geo = new THREE.CylinderGeometry(R, R * 0.96, H, U, 6, true);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > H / 2 - 0.001) p.setY(i, p.getY(i) + (i % 2 ? 0.035 : -0.01)); // crimped top
  geo.translate(0, H / 2, 0); geo.computeVertexNormals();
  const t = sleeveTexture(logo); t.wrapS = THREE.RepeatWrapping; t.offset.x = 0.25;
  const outer = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, side: THREE.FrontSide }));
  const inner = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#F4EEE2', roughness: 0.9, side: THREE.BackSide }));
  const base = new THREE.Mesh(new THREE.CircleGeometry(R * 0.96, 48), new THREE.MeshStandardMaterial({ color: C.red, roughness: 0.6 }));
  base.rotation.x = Math.PI / 2; base.position.y = 0.001;
  const g = new THREE.Group(); g.add(outer, inner, base);
  g.userData = { H, mats: [outer.material, inner.material, base.material] };
  return g;
}

/* ---------------- truck-art lorry ---------------- */
function truckSide(logo) {
  const W = 2048, H = 1024; const [c, x] = cv(W, H); const r = rng('truck');
  // planks
  x.fillStyle = '#E9A21A'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#F1B42A' : '#DF9314'; x.fillRect(0, i * H / 9, W, H / 9 - 4); x.fillStyle = 'rgba(90,40,0,.35)'; x.fillRect(0, (i + 1) * H / 9 - 4, W, 4); }
  // top crest band
  x.fillStyle = C.teal; x.fillRect(0, 0, W, 170);
  for (let i = 0; i < 26; i++) { const cx = 40 + i * 80; x.fillStyle = i % 2 ? C.pink : C.yellow; x.beginPath(); x.moveTo(cx - 40, 170); x.lineTo(cx, 110); x.lineTo(cx + 40, 170); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, 60, 14, 0, 7); x.fill(); x.fillStyle = C.red; x.beginPath(); x.arc(cx, 60, 7, 0, 7); x.fill(); }
  // bottom chain band
  x.fillStyle = C.red; x.fillRect(0, H - 150, W, 150);
  for (let i = 0; i < 52; i++) { const cx = 20 + i * 40; x.fillStyle = i % 3 === 0 ? C.yellow : i % 3 === 1 ? '#fff' : C.teal; x.beginPath(); x.moveTo(cx, H - 130); x.lineTo(cx + 16, H - 75); x.lineTo(cx, H - 20); x.lineTo(cx - 16, H - 75); x.fill(); }
  // centre panel
  const px = 260, py = 220, pw = W - 520, ph = H - 420;
  x.fillStyle = C.blue; x.beginPath(); x.roundRect(px, py, pw, ph, 60); x.fill();
  x.lineWidth = 14; x.strokeStyle = C.yellow; x.stroke();
  x.lineWidth = 5; x.strokeStyle = '#fff'; x.beginPath(); x.roundRect(px + 22, py + 22, pw - 44, ph - 44, 44); x.stroke();
  if (logo) { const lw = 820, lh = lw * logo.height / logo.width; x.drawImage(logo, W / 2 - lw / 2, py + 40, lw, lh); }
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '400 86px Bungee, Impact, sans-serif';
  x.fillText('220+ OUTLETS', W / 2, py + ph - 70);
  // painted flowers either side
  const flower = (fx, fy, s) => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; x.fillStyle = k % 2 ? C.pink : C.red; x.beginPath(); x.ellipse(fx + Math.cos(a) * s, fy + Math.sin(a) * s, s * 0.75, s * 0.4, a, 0, 7); x.fill(); } x.fillStyle = C.yellow; x.beginPath(); x.arc(fx, fy, s * 0.55, 0, 7); x.fill(); x.fillStyle = C.green; x.beginPath(); x.arc(fx, fy, s * 0.22, 0, 7); x.fill(); };
  flower(130, H / 2, 62); flower(W - 130, H / 2, 62);
  void r;
  return tex(c);
}
function cabTexture() {
  const W = 1024, H = 1024; const [c, x] = cv(W, H);
  x.fillStyle = C.red; x.fillRect(0, 0, W, H);
  x.fillStyle = C.yellow; x.fillRect(0, H * 0.62, W, 26); x.fillStyle = C.blue; x.fillRect(0, H * 0.62 + 34, W, 14);
  for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#fff' : C.yellow; x.beginPath(); x.arc(60 + i * 82, H * 0.82, 22, 0, 7); x.fill(); x.fillStyle = C.teal; x.beginPath(); x.arc(60 + i * 82, H * 0.82, 10, 0, 7); x.fill(); }
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '400 70px "Yatra One", serif'; x.fillText('दिल है हिंदुस्तानी', W / 2, H * 0.55);
  return tex(c);
}
function backTexture() {
  const W = 1024, H = 1024; const [c, x] = cv(W, H);
  x.fillStyle = C.yellow; x.fillRect(0, 0, W, H);
  x.fillStyle = C.red; x.textAlign = 'center'; x.font = '400 150px Bungee, Impact, sans-serif';
  x.fillText('ROLL', W / 2, 330); x.fillStyle = C.blue; x.fillText('OK', W / 2, 520); x.fillStyle = C.red; x.fillText('PLEASE', W / 2, 710);
  x.strokeStyle = C.ink; x.lineWidth = 20; x.strokeRect(40, 40, W - 80, H - 80);
  return tex(c);
}
function wheel() {
  const g = new THREE.Group();
  const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.16, 18, 48), new THREE.MeshStandardMaterial({ color: '#1b1b1d', roughness: 0.85 }));
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.26, 32), new THREE.MeshPhysicalMaterial({ color: C.red, roughness: 0.35, clearcoat: 0.8 }));
  hub.rotation.x = Math.PI / 2;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 20), new THREE.MeshStandardMaterial({ color: '#d9d9d9', metalness: 1, roughness: 0.25 }));
  cap.rotation.x = Math.PI / 2;
  g.add(tyre, hub, cap);
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.3), new THREE.MeshStandardMaterial({ color: C.yellow })); const a = i / 6 * Math.PI * 2; b.position.set(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0); g.add(b); }
  return g;
}
export function makeTruck(logo) {
  const g = new THREE.Group();
  const gloss = (map, color) => new THREE.MeshPhysicalMaterial({ map: map || null, color: map ? '#ffffff' : color, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  // chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.3, 1.7), new THREE.MeshStandardMaterial({ color: '#2a2422', roughness: 0.8 }));
  chassis.position.set(0, 0.75, 0); g.add(chassis);
  // cargo body
  const side = truckSide(logo), back = backTexture();
  const plain = gloss(null, '#E9A21A');
  const body = new THREE.Mesh(new RoundedBoxGeometry(4.1, 2.1, 2.0, 3, 0.05), [plain, gloss(back), plain, plain, gloss(side), gloss(side)]);
  body.position.set(-0.9, 2.0, 0); g.add(body);
  // cab
  const cabT = cabTexture();
  const cab = new THREE.Mesh(new RoundedBoxGeometry(1.75, 1.9, 1.95, 5, 0.22), [gloss(cabT), gloss(cabT), gloss(null, C.red), gloss(null, C.red), gloss(cabT), gloss(cabT)]);
  cab.position.set(2.25, 1.85, 0); g.add(cab);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0d1b2a', roughness: 0.05, metalness: 0.2, clearcoat: 1 });
  const wind = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 1.6), glass); wind.position.set(3.13, 2.3, 0); g.add(wind);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.62, 0.05), glass); w.position.set(2.35, 2.32, s * 0.99); g.add(w); }
  // painted visor over the windscreen
  const visor = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.16, 2.0, 3, 0.05), gloss(null, C.yellow)); visor.position.set(3.0, 2.78, 0); g.add(visor);
  for (let i = 0; i < 7; i++) { const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshPhysicalMaterial({ color: i % 2 ? C.teal : C.pink, roughness: 0.15, clearcoat: 1 })); b2.position.set(3.26, 2.78, -0.84 + i * 0.28); g.add(b2); }
  // bumper + lights
  const bumper = new THREE.Mesh(new RoundedBoxGeometry(0.25, 0.32, 2.1, 3, 0.06), gloss(null, C.blue)); bumper.position.set(3.15, 0.95, 0); g.add(bumper);
  for (const s of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 24), new THREE.MeshStandardMaterial({ color: '#fff7d0', emissive: '#ffe9a0', emissiveIntensity: 1.2 }));
    hl.rotation.z = Math.PI / 2; hl.position.set(3.17, 1.45, s * 0.7); g.add(hl);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.6, 0.5), gloss(null, C.ink)); flap.position.set(-2.95, 0.55, s * 0.8); g.add(flap);
    for (let k = 0; k < 4; k++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 8), gloss(null, k % 2 ? C.red : C.yellow)); t.rotation.x = Math.PI; t.position.set(-2.95, 0.17, s * 0.8 + (k - 1.5) * 0.12); g.add(t); }
  }
  // wheels
  const wheels = [];
  for (const wx of [2.2, -1.3, -2.3]) for (const s of [-1, 1]) { const w = wheel(); w.position.set(wx, 0.52, s * 0.9); g.add(w); wheels.push(w); }
  g.userData.wheels = wheels;
  return g;
}

export function contactShadow(w = 2, d = 2, strength = 0.45) {
  const [c, x] = cv(256, 256);
  const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, `rgba(60,25,0,${strength})`); gr.addColorStop(0.55, `rgba(60,25,0,${strength * 0.35})`); gr.addColorStop(1, 'rgba(60,25,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.003;
  return m;
}
