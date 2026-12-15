// 3D pieces for Raju's Kitchen, all procedural: the shop sign (lettering traced from the real
// signboard), marigold flowers, the wok with tossing schezwan rice, and the triple rice bowl.
import * as THREE from 'three';
import LETTERS from './letters.json';

const TAU = Math.PI * 2;
export const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const noise = (x, y, z) => Math.sin(x * 1.7 + y * 2.3) * Math.cos(y * 1.9 - z * 2.1) + 0.5 * Math.sin(z * 3.7 + x * 2.9) * Math.cos(x * 4.1 + y * 3.1);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* merge simple non-indexed geometries (position, normal, optional color) */
export function merge(list) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    if (!parts[0].attributes[name]) continue;
    const n = parts.reduce((a, g) => a + g.attributes[name].array.length, 0), arr = new Float32Array(n);
    let o = 0; for (const g of parts) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, 3));
  }
  return out;
}
const shade = (geo, fn) => {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3), col = new THREE.Color();
  for (let i = 0; i < p.count; i++) { fn(col, p.getX(i), p.getY(i), p.getZ(i)); c.set([col.r, col.g, col.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
};

/* ---------- the signboard: 2 units wide ---------- */
export const SIGN = { rx: 1, ry: 0.41 };
export function makeSign() {
  const g = new THREE.Group();
  const ell = new THREE.Shape(); ell.absellipse(0, 0, SIGN.rx, SIGN.ry, 0, TAU, false, 0);
  const board = new THREE.ExtrudeGeometry(ell, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 4, curveSegments: 96 });
  board.translate(0, 0, -0.062);
  const red = new THREE.MeshPhysicalMaterial({ color: '#d4141f', roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.75, emissive: '#b00d16', emissiveIntensity: 0.22 });
  const b = new THREE.Mesh(board, red); b.castShadow = b.receiveShadow = true; g.add(b);

  const k = 0.755, yOff = 0.0, shapes = [];
  for (const l of LETTERS.filter((x) => !x.hole)) shapes.push(new THREE.Shape(l.pts.map(([x, y]) => new THREE.Vector2(x * k, y * k + yOff))));
  for (const l of LETTERS.filter((x) => x.hole)) {
    const pts = l.pts.map(([x, y]) => new THREE.Vector2(x * k, y * k + yOff)), c = pts[0];
    const host = shapes.find((s) => { const q = s.getPoints(); let inside = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i].y > c.y) !== (q[j].y > c.y) && c.x < ((q[j].x - q[i].x) * (c.y - q[i].y)) / (q[j].y - q[i].y) + q[i].x) inside = !inside; return inside; });
    if (host) host.holes.push(new THREE.Path(pts));
  }
  const lg = new THREE.ExtrudeGeometry(shapes, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.005, bevelSegments: 3, curveSegments: 4 });
  const white = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.25, emissive: '#ffffff', emissiveIntensity: 0.18 });
  const letters = new THREE.Mesh(lg, white); letters.position.z = 0.012; letters.castShadow = letters.receiveShadow = true; g.add(letters);

  // the four fixing screws you can see on the real board
  const steel = new THREE.MeshStandardMaterial({ color: '#d8cfc2', metalness: 1, roughness: 0.3 });
  for (const [x, y] of [[-0.965, 0], [0.965, 0], [-0.16, 0.378], [0.12, -0.38]]) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.013, 16, 10), steel); s.position.set(x, y, 0.004); s.scale.z = 0.6; g.add(s);
  }
  g.userData = { red, white };
  return g;
}

/* ---------- marigold (genda): ruffled petals packed on a ball, radius 1 ---------- */
export function marigoldGeometry() {
  const R = rng(5), parts = [], rings = 8;
  for (let j = 0; j < rings; j++) {
    const phi = 0.12 + (j / (rings - 1)) * 2.35, n = Math.max(3, Math.round(12.5 * Math.sin(phi)));
    for (let i = 0; i < n; i++) {
      const th = (i / n) * TAU + j * 0.7 + R() * 0.25, w = 0.36 + R() * 0.1, len = 0.46 + R() * 0.12, curl = 0.16 + R() * 0.14;
      const g = new THREE.PlaneGeometry(w, len, 3, 2), p = g.attributes.position;
      for (let v = 0; v < p.count; v++) {
        const x = p.getX(v) / w, y = p.getY(v) / len + 0.5;                    // y 0 root .. 1 tip
        const ruff = y * 0.07 * Math.sin(x * 11 + j + i * 2);
        p.setXYZ(v, p.getX(v) * (0.45 + 0.75 * y), y * len, ruff + curl * y * y - 0.16 * x * x * y);
      }
      shade(g, (c, x, y) => { const t = clamp(y / len); c.setRGB(0.78 + 0.22 * t, 0.6 + 0.4 * t, 0.5 + 0.5 * t); });
      // stand the petal up on the ball, leaning outwards
      g.rotateX(0.62 + phi * 0.16); g.translate(0, 0, 0.0);
      const dir = V(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
      const m = new THREE.Matrix4(), up = V(0, 1, 0), tan = new THREE.Vector3().crossVectors(up, dir).normalize(), z = new THREE.Vector3().crossVectors(tan, dir).normalize();
      m.makeBasis(tan, dir, z); m.setPosition(dir.clone().multiplyScalar(0.46));
      g.applyMatrix4(m); g.computeVertexNormals();
      // soften: blend petal normals with the ball normal so the flower shades as a whole
      const N = g.attributes.normal, P = g.attributes.position, q = V(0, 0, 0), s = V(0, 0, 0);
      for (let v = 0; v < N.count; v++) { q.fromBufferAttribute(N, v); s.fromBufferAttribute(P, v).normalize(); if (q.dot(s) < 0) q.negate(); q.lerp(s, 0.6).normalize(); N.setXYZ(v, q.x, q.y, q.z); }
      parts.push(g);
    }
  }
  const core = shade(new THREE.SphereGeometry(0.56, 12, 8), (c) => c.setRGB(0.4, 0.28, 0.2)); core.deleteAttribute('uv');
  parts.forEach((g) => g.deleteAttribute('uv'));
  return merge([core, ...parts]);
}
export const marigoldMaterial = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, envMapIntensity: 1.5 });

/* ---------- food bits ---------- */
const glossy = (o = {}) => new THREE.MeshPhysicalMaterial({ roughness: 0.52, clearcoat: 0.28, clearcoatRoughness: 0.35, envMapIntensity: 0.7, ...o });
const RICE = ['#f09a4a', '#e77f2e', '#f5b673', '#e0702a', '#f8c98e', '#ea8a3c', '#d9601c'].map((c) => new THREE.Color(c));
const grainGeometry = () => {
  const g = new THREE.CapsuleGeometry(0.0122, 0.056, 3, 7), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); { const k = 1 - 330 * y * y; p.setX(i, p.getX(i) * Math.max(0.5, k) + y * y * 2.6); p.setZ(i, p.getZ(i) * Math.max(0.5, k)); }; }
  g.rotateZ(Math.PI / 2); g.computeVertexNormals(); return g;
};
const diceGeometry = (s, e = 5, seg = 14) => {                                  // soft-cornered dice
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.72)), p = g.attributes.position, v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = Math.pow(Math.pow(Math.abs(v.x), e) + Math.pow(Math.abs(v.y), e) + Math.pow(Math.abs(v.z), e), 1 / e); v.divideScalar(k).multiplyScalar(s); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};
const ringGeometry = (r, h) => {                               // spring onion ring
  const pts = [[r * 0.72, -h], [r, -h], [r * 1.04, 0], [r, h], [r * 0.72, h], [r * 0.68, 0], [r * 0.72, -h]].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 14);
};
const stripGeometry = (l, w) => {                              // pepper strip: curved, waxy
  const c = new THREE.CatmullRomCurve3([V(-l, 0, 0), V(-l * 0.4, l * 0.22, 0), V(l * 0.4, l * 0.22, 0), V(l, 0, 0)]);
  const N = 18, g = new THREE.TubeGeometry(c, N, w, 9), p = g.attributes.position, q = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 10) / N, o = c.getPointAt(t), k = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), 7)), 0.5) + 0.02; q.fromBufferAttribute(p, i).sub(o).multiplyScalar(k); p.setXYZ(i, q.x + o.x, q.y * 0.6 + o.y, q.z * 2 + o.z); }
  g.computeVertexNormals(); return g;
};
const chilliGeometry = () => {
  const c = new THREE.CatmullRomCurve3([V(-0.2, 0, 0), V(-0.07, 0.035, 0), V(0.08, 0.02, 0.01), V(0.22, -0.05, 0.02)]);
  const g = new THREE.TubeGeometry(c, 26, 0.03, 10), p = g.attributes.position, q = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 11) / 26, o = c.getPointAt(t), k = Math.max(0.05, Math.pow(Math.sin(Math.PI * (0.14 + t * 0.86)), 0.7)); q.fromBufferAttribute(p, i).sub(o).multiplyScalar(k * (1 + 0.12 * Math.sin(t * 30 + i))).add(o); p.setXYZ(i, q.x, q.y, q.z); }
  g.computeVertexNormals(); return g;
};
export const chunkGeometry = (s, seed) => {                    // crisp-fried chicken piece: big lumps plus small batter blisters
  const g = new THREE.SphereGeometry(s, 72, 52), p = g.attributes.position, v = V(0, 0, 0), R = rng(Math.round(seed * 97)), B = [], h = new Float32Array(p.count);
  const dir = () => { const z = R() * 2 - 1, a = R() * TAU, k = Math.sqrt(1 - z * z); return V(k * Math.cos(a), z, k * Math.sin(a)); };
  for (let i = 0; i < 8; i++) B.push([dir(), 0.16 + R() * 0.26, 9]); for (let i = 0; i < 210; i++) B.push([dir(), (R() - 0.35) * 0.12, 90 + R() * 260]);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let d = 0.8, f = 0; for (const [c, a, k] of B) { const e = a * Math.exp(-k * (1 - v.dot(c))); d += e; if (k > 60) f += e; } h[i] = f; p.setXYZ(i, v.x * s * d * 1.2, v.y * s * d * 0.78, v.z * s * d); }
  g.computeVertexNormals();
  const c = new Float32Array(p.count * 3), col = new THREE.Color(), hi = new THREE.Color('#e88a34'), lo = new THREE.Color('#641803');
  for (let i = 0; i < p.count; i++) { col.set('#b8430f'); const t = h[i] * 13; col.lerp(t > 0 ? hi : lo, clamp(Math.abs(t), 0, 0.85)); c.set([col.r, col.g, col.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
};
/* everything that can go in a wok: geometry, material, colours, share */
function bitKinds(scale = 1) {
  const C = (...a) => a.map((c) => new THREE.Color(c));
  return [
    { n: 64, geo: diceGeometry(0.026 * scale), cols: C('#ee7a12', '#e0640c', '#f08c28'), mat: glossy() },                // carrot
    { n: 44, geo: diceGeometry(0.022 * scale).scale(1.9, 0.75, 0.75), cols: C('#4f7d1e', '#64942a', '#3d6616'), mat: glossy() }, // beans
    { n: 100, geo: ringGeometry(0.03 * scale, 0.012 * scale), cols: C('#5f9a2c', '#8db850', '#cfdfa8', '#477c1e'), mat: glossy({ side: THREE.DoubleSide }) }, // spring onion
    { n: 18, geo: stripGeometry(0.085 * scale, 0.0105 * scale), cols: C('#3d8024', '#539632'), mat: glossy({ roughness: 0.34 }) },   // capsicum
    { n: 16, geo: stripGeometry(0.085 * scale, 0.0105 * scale), cols: C('#b81a10', '#cf2a16'), mat: glossy({ roughness: 0.34 }) },   // red pepper
    { n: 30, geo: stripGeometry(0.08 * scale, 0.007 * scale), cols: C('#ecdcae', '#e0cb8c', '#efe3c2'), mat: glossy() },          // cabbage
  ];
}

/* ---------- carbon-steel wok, radius 1 ---------- */
const WOKD = 0.4;
const wokY = (r) => -WOKD * (1 - Math.pow(clamp(r), 2.1));
function steelTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), R = rng(11);
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#2e2825'); g.addColorStop(0.45, '#3d3431'); g.addColorStop(0.78, '#57483f'); g.addColorStop(1, '#8a7565');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 1500; i++) { x.globalAlpha = 0.05 + R() * 0.1; x.fillStyle = R() < 0.5 ? '#120d0b' : '#a58f80'; x.fillRect(R() * 1024, R() * 512, 20 + R() * 120, 0.6 + R() * 1.6); }
  for (let i = 0; i < 60; i++) { const a = R() * 1024, b = R() * 512, r = 20 + R() * 70, q = x.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, R() < 0.6 ? 'rgba(20,14,12,.5)' : 'rgba(96,88,110,.35)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = 0.7; x.fillStyle = q; x.fillRect(a - r, b - r, r * 2, r * 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
export function makeWok({ grains = 4200 } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const prof = []; for (let i = 0; i <= 30; i++) { const r = i / 30; prof.push(new THREE.Vector2(Math.max(0.0001, r), wokY(r))); }
  prof.push(new THREE.Vector2(1.028, 0.012), new THREE.Vector2(1.034, -0.004));
  for (let i = 29; i >= 0; i--) { const r = i / 30; prof.push(new THREE.Vector2(Math.max(0.0001, r * 1.005), wokY(r) - 0.028)); }
  const steel = new THREE.MeshStandardMaterial({ map: steelTexture(), metalness: 0.82, roughness: 0.4, envMapIntensity: 1.25 });
  const wok = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), steel); wok.castShadow = wok.receiveShadow = true; body.add(wok);

  // long handle: steel socket, then turned wood
  const h = new THREE.Group(); h.position.set(1.0, -0.02, 0); h.rotation.z = -Math.PI / 2 + 0.2; body.add(h);
  const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.085, 0.4, 24), steel); sock.position.y = 0.16; sock.castShadow = true; h.add(sock);
  const wp = [[0.048, 0], [0.06, 0.04], [0.064, 0.3], [0.07, 0.72], [0.078, 0.95], [0.066, 1.06], [0.001, 1.08]].map(([x, y]) => new THREE.Vector2(x, y));
  const wood = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(wp).getPoints(40), 28), new THREE.MeshPhysicalMaterial({ color: '#8f4f22', roughness: 0.55, clearcoat: 0.3 }));
  wood.position.y = 0.33; wood.castShadow = true; h.add(wood);

  // the bed of rice that stays in the wok
  const bedR = 0.8, bedY = (x, z) => { const r = Math.hypot(x, z) / bedR; return r < 1 ? lerp(-0.07, wokY(bedR) + 0.005, Math.pow(r, 2.2)) + 0.025 * noise(x * 5, 0, z * 5) : wokY(Math.hypot(x, z)); };
  const bg = new THREE.CircleGeometry(bedR, 64, 0, TAU); // replaced below with a ringed disc
  const disc = new THREE.RingGeometry(0.0001, bedR, 72, 16); bg.dispose(); disc.rotateX(-Math.PI / 2);
  { const p = disc.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, bedY(p.getX(i), p.getZ(i)) - 0.02); disc.computeVertexNormals(); }
  const bed = new THREE.Mesh(disc, glossy({ color: '#b4561a', roughness: 0.85, clearcoat: 0.1, side: THREE.DoubleSide })); bed.receiveShadow = true; body.add(bed);

  const R = rng(21), sets = [];
  const add = (geo, mat, n, cols, airShare, size) => {
    const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    const P = [];
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt(R()) * 0.79, a = R() * TAU, x = r * Math.cos(a), z = r * Math.sin(a), air = R() < airShare;
      P.push({ x, z, y: bedY(x, z) + R() * size, air, s: 0.1 + 0.16 * (0.5 + x / 1.6) + R() * 0.1, d: 0.42 + R() * 0.16, h: 0.5 + Math.pow(R(), 1.5) * 1.15, b: 0.12 + R() * 0.5, dz: (R() - 0.5) * 0.55,
        rx: R() * TAU, ry: R() * TAU, rz: (R() - 0.5) * 1.1, wx: (R() - 0.5) * 16, wz: (R() - 0.5) * 16, k: 0.85 + R() * 0.35 });
      mesh.setColorAt(i, cols[(R() * cols.length) | 0]);
    }
    body.add(mesh); sets.push({ mesh, P });
  };
  add(grainGeometry(), glossy({ roughness: 0.38 }), grains, RICE, 0.5, 0.05);
  for (const k of bitKinds(1.3)) add(k.geo, k.mat, Math.round(k.n * (grains / 4200)), k.cols, 0.7, 0.045);
  const chil = new THREE.Color('#c81010'); add(chilliGeometry(), glossy({ roughness: 0.26 }), 5, [chil], 0.75, 0.05);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = V(0, 0, 0), sc = V(1, 1, 1);
  // phase 0..1 of one toss; boost lifts the arc higher as you scroll
  g.userData.update = (phase, boost = 0, still = false) => {
    const ph = still ? 0.36 : phase;
    // cook's wrist: dip the far lip, push, snap back
    const dip = sstep(0, 0.1, ph) * (1 - sstep(0.12, 0.26, ph)), snap = sstep(0.14, 0.26, ph) * (1 - sstep(0.3, 0.62, ph)), land = sstep(0.66, 0.74, ph) * (1 - sstep(0.76, 0.95, ph));
    body.rotation.z = dip * 0.16 - snap * 0.2 + land * 0.035;
    body.position.set(-dip * 0.12 + snap * 0.06, snap * 0.07 - land * 0.05, 0);
    for (const { mesh, P } of sets) {
      for (let i = 0; i < P.length; i++) {
        const a = P[i]; let u = 0;
        if (a.air) u = clamp((ph - a.s) / a.d);
        const f = Math.sin(Math.PI * u), lift = 4 * u * (1 - u) * a.h * (1 + boost * 0.9);
        pos.set(a.x - f * a.b * (1 + boost * 0.5), a.y + lift, a.z + f * a.dz * (1 + boost));
        const sp = u * (1 - u) * 4;
        q.setFromEuler(e.set(a.rx * (u > 0 ? 1 : 1) + a.wx * u * sp * 0.25, a.ry + a.wz * 0.15 * u * sp, a.rz + a.wz * sp * 0.25));
        m.compose(pos, q, sc.setScalar(a.k)); mesh.setMatrixAt(i, m);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  g.userData.update(0);
  return g;
}

/* schezwan gravy: brick red with orange oil, chopped garlic, chilli flecks and greens */
function gravyMaps() {
  const n = 1024, mk = (f) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); f(x); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
  const bits = [], R = rng(33); for (let i = 0; i < 620; i++) bits.push([R() * n, R() * n, 2 + R() * 6, R() * 3.1, R(), 0.4 + R() * 0.6]);
  const map = mk((x) => {
    x.fillStyle = '#b5350b'; x.fillRect(0, 0, n, n);
    for (let i = 0; i < 320; i++) { const a = R() * n, b = R() * n, r = 20 + R() * 90, g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, ['rgba(214,84,16,.5)', 'rgba(140,28,6,.5)', 'rgba(232,118,28,.36)'][(R() * 3) | 0]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, 2 * r, 2 * r); }
    for (const [a, b, r, w, k, e] of bits) { x.fillStyle = k < 0.42 ? '#e7a552' : k < 0.72 ? '#6d1204' : k < 0.88 ? '#c9320f' : '#587a24'; x.globalAlpha = 0.85; x.beginPath(); x.ellipse(a, b, r, r * e, w, 0, TAU); x.fill(); } x.globalAlpha = 1;
  }); map.colorSpace = THREE.SRGBColorSpace;
  const bump = mk((x) => { x.fillStyle = '#777'; x.fillRect(0, 0, n, n); for (const [a, b, r, w, , e] of bits) { const g = x.createRadialGradient(a, b, 0, a, b, r * 1.5); g.addColorStop(0, '#eee'); g.addColorStop(1, 'rgba(119,119,119,0)'); x.fillStyle = g; x.save(); x.translate(a, b); x.rotate(w); x.scale(1, e); x.translate(-a, -b); x.fillRect(a - r * 1.5, b - r * 1.5, r * 3, r * 3); x.restore(); } });
  return { map, bump };
}

/* ---------- the triple: bowl fills as t goes 0..1 ---------- */
const BX = 1.22; // the bowl is an oval
const domeY = (x, z) => { const r = Math.hypot(x / BX, z); return 0.02 + 0.4 * Math.pow(Math.max(0, 1 - Math.pow(r / 0.9, 2.3)), 0.8) + 0.014 * noise(x * 5, 1, z * 5); };
export function makeTriple({ grains = 5200 } = {}) {
  const g = new THREE.Group();
  const prof = [[0.0001, -0.5], [0.42, -0.5], [0.45, -0.47], [0.5, -0.44], [0.78, -0.27], [0.95, -0.02], [1.02, 0.07], [1.045, 0.085], [1.04, 0.06], [0.975, -0.06], [0.8, -0.33], [0.56, -0.5], [0.5, -0.55], [0.43, -0.56], [0.0001, -0.54]].map(([x, y]) => new THREE.Vector2(x, y));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof.flatMap((p, i) => (i < prof.length - 1 ? [0, 0.25, 0.5, 0.75].map((t) => p.clone().lerp(prof[i + 1], t)) : [p])), 128), new THREE.MeshPhysicalMaterial({ color: '#ffffff', emissive: '#fff6ea', emissiveIntensity: 0.14, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }));
  bowl.scale.x = BX; bowl.castShadow = bowl.receiveShadow = true; g.add(bowl);
  // red band round the rim, like the counter at the shop
  const band = new THREE.Mesh(new THREE.LatheGeometry([[0.972, 0.022], [1.0, 0.056]].map(([x, y]) => new THREE.Vector2(x, y)), 128), new THREE.MeshPhysicalMaterial({ color: '#d4141f', roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide }));
  band.scale.x = BX; g.add(band);

  const R = rng(77), sets = [];
  const spot = (max = 0.86) => { const r = Math.sqrt(R()) * max, a = R() * TAU; return [r * Math.cos(a) * BX, r * Math.sin(a)]; };
  const slope = (x, z) => { const e = 0.03, dx = (domeY(x + e, z) - domeY(x - e, z)) / (2 * e), dz = (domeY(x, z + e) - domeY(x, z - e)) / (2 * e); return new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(-dx, 1, -dz).normalize()); };
  const add = (geo, mat, n, cols, t0, t1, { max = 0.86, up = 0, flat = 0.5, k0 = 0.85, k1 = 0.3 } = {}) => {
    const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; const P = [];
    for (let i = 0; i < n; i++) { const [x, z] = spot(max); P.push({ x, z, y: domeY(x, z) + up + R() * 0.025, a: lerp(t0, t1 - 0.1, R()), q: slope(x, z).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * flat, R() * TAU, (R() - 0.5) * flat))), w: (R() - 0.5) * 9, k: k0 + R() * k1, dx: (R() - 0.5) * 0.5 }); if (cols) mesh.setColorAt(i, cols[(R() * cols.length) | 0]); }
    const s = { mesh, P }; sets.push(s); g.add(mesh); return s;
  };

  // 1. rice
  const base = new THREE.RingGeometry(0.0001, 0.9, 80, 20); base.rotateX(-Math.PI / 2); base.scale(BX, 1, 1);
  { const p = base.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, domeY(p.getX(i), p.getZ(i)) - 0.025); base.computeVertexNormals(); }
  const mound = new THREE.Mesh(base, glossy({ color: '#b8581c', roughness: 0.9, clearcoat: 0.05 })); mound.receiveShadow = true; g.add(mound);
  add(grainGeometry(), glossy({ roughness: 0.46 }), grains, RICE, 0.0, 0.26, { flat: 1.0, max: 0.915 });
  for (const k of bitKinds(1.05)) add(k.geo, k.mat, Math.round(k.n * 0.8), k.cols, 0.04, 0.27, { up: 0.008, flat: 1.2, max: 0.88 });

  // 2. noodles: long soft strands that lie over the mound
  const noodleMat = [['#e2942f', 0.45], ['#d67d1e', 0.42], ['#eaa94a', 0.48]].map(([c, r]) => glossy({ color: c, roughness: r, clearcoat: 0.45 }));
  const noodles = [];
  for (let i = 0; i < 84; i++) {
    const pts = []; let [x, z] = spot(0.56), a = R() * TAU, turn = (R() - 0.5) * 1.2; const lay = R() * 0.085 + 0.018, n = 15 + (R() * 8 | 0);
    for (let j = 0; j < n; j++) {
      pts.push(V(x, domeY(x, z) + lay + 0.018 * Math.sin(j * 1.3 + i), z));
      a += turn * 0.42 + Math.sin(j * 0.9 + i) * 0.4; const r = Math.hypot(x / BX, z); if (r > 0.56) a = Math.atan2(-z, -x) + Math.sin(j + i) * 0.9;
      x += Math.cos(a) * 0.105; z += Math.sin(a) * 0.105;
    }
    const me = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 6, 0.0125 + R() * 0.003, 7), noodleMat[i % 3]);
    me.castShadow = me.receiveShadow = true; g.add(me); noodles.push({ me, a: 0.34 + (i / 84) * 0.17, r: (R() - 0.5) * 1.6 });
  }

  // 3. gravy: a pour, then a glossy pool that runs down the mound
  const GR = 34, GS = 120, gg = new THREE.PlaneGeometry(1, 1, GS, GR);
  const gt = gravyMaps(), gmat = new THREE.MeshPhysicalMaterial({ map: gt.map, bumpMap: gt.bump, bumpScale: 2.2, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.14, envMapIntensity: 0.5, side: THREE.DoubleSide });
  { const u = gg.attributes.uv, pp = gg.attributes.position; void pp; for (let r = 0; r <= GR; r++) for (let s = 0; s <= GS; s++) { const a = (s / GS) * TAU, q = r / GR; u.setXY(r * (GS + 1) + s, 0.5 + 0.48 * q * Math.cos(a), 0.5 + 0.48 * q * Math.sin(a)); } }
  const gravy = new THREE.Mesh(gg, gmat); gravy.receiveShadow = true; gravy.frustumCulled = false; g.add(gravy);
  const wob = new Float32Array(GS + 1); for (let i = 0; i <= GS; i++) { const a = (i / GS) * TAU; wob[i] = 0.665 + 0.07 * Math.sin(a * 2 + 0.7) + 0.06 * Math.sin(a * 3 + 2.1) + 0.045 * Math.sin(a * 7 + 1) + 0.02 * Math.sin(a * 13); }
  let lastG = -1;
  const setGravy = (k) => {
    if (Math.abs(k - lastG) < 1e-4) return; lastG = k; gravy.visible = k > 0.002; if (!gravy.visible) return;
    const p = gg.attributes.position;
    for (let r = 0; r <= GR; r++) for (let s = 0; s <= GS; s++) {
      const q = r / GR, a = (s / GS) * TAU, rad = q * wob[s] * (0.12 + 0.88 * k), x = rad * Math.cos(a) * BX, z = rad * Math.sin(a);
      const th = 0.135 * Math.pow(Math.max(0, 1 - Math.pow(q, 7)), 0.5) * (0.5 + 0.5 * k);
      p.setXYZ(r * (GS + 1) + s, x, domeY(x, z) + th - 0.02 + 0.012 * noise(x * 7, 3, z * 7) * (1 - q), z);
    }
    p.needsUpdate = true; gg.computeVertexNormals();
    const n = gg.attributes.normal; for (let r = 0; r <= GR; r++) { const i = r * (GS + 1), j = i + GS, v = V(n.getX(i) + n.getX(j), n.getY(i) + n.getY(j), n.getZ(i) + n.getZ(j)).normalize(); n.setXYZ(i, v.x, v.y, v.z); n.setXYZ(j, v.x, v.y, v.z); if (v.y < 0) lastG = k; }
  };
  const sp = []; for (let i = 0; i <= 14; i++) { const t = i / 14; sp.push(V(Math.sin(t * 5) * 0.02, 0.42 + t * 3.4, Math.cos(t * 4) * 0.015)); }
  const sg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp), 60, 0.05, 14);
  { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 0.75 + 0.5 * sstep(0.8, 3, y) + 0.8 * (1 - sstep(0.42, 0.62, y)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } sg.computeVertexNormals(); }
  const stream = new THREE.Mesh(sg, glossy({ color: '#b8440f', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, emissive: '#7a2204', emissiveIntensity: 0.4 })); stream.castShadow = true; g.add(stream);

  // finish: spring onion, then whatever you chose
  const finish = add(ringGeometry(0.034, 0.013), glossy({ side: THREE.DoubleSide }), 90, ['#5f9a2c', '#8db850', '#477c1e', '#d3e2ae'].map((c) => new THREE.Color(c)), 0.82, 0.98, { max: 0.62, up: 0.085, flat: 1.2 });
  add(stripGeometry(0.1, 0.011), glossy({ roughness: 0.32 }), 10, ['#3d8024', '#b81a10'].map((c) => new THREE.Color(c)), 0.82, 0.96, { max: 0.55, up: 0.09, flat: 0.7 });

  const tops = { veg: new THREE.Group(), egg: new THREE.Group(), chicken: new THREE.Group(), paneer: new THREE.Group() };
  Object.values(tops).forEach((t) => { t.userData.s = 0; g.add(t); });
  const put = (grp, me, x, z, up, rx = 0, ry = 0, rz = 0) => { me.position.set(x, domeY(x, z) + up, z); me.quaternion.copy(slope(x, z)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz))); me.castShadow = me.receiveShadow = true; grp.add(me); };
  // chicken
  const cm = glossy({ vertexColors: true, roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.22 });
  [[-0.3, 0.2], [0.06, 0.32], [0.36, 0.1], [-0.08, -0.08], [0.22, -0.26], [-0.42, -0.14], [0.5, 0.36], [-0.12, 0.44], [0.55, -0.12]].forEach(([x, z], i) => put(tops.chicken, new THREE.Mesh(chunkGeometry(0.105 + (i % 3) * 0.022, i * 3.1 + 1), cm), x, z, 0.13, 0.2 * (i % 2), i * 1.9, 0));
  // paneer: seared cubes
  const pg = shade(diceGeometry(0.1, 14, 64).scale(1.12, 0.72, 0.95), (c, x, y, z) => { const e = noise(x * 19, y * 23, z * 21), f = noise(x * 60, y * 50, z * 64), edge = Math.max(Math.abs(x) / 0.112, Math.abs(z) / 0.095); c.set('#f6dfa8').lerp(new THREE.Color('#d4661a'), clamp(0.42 + e * 0.5 + f * 0.12)).lerp(new THREE.Color('#7a2c08'), clamp((Math.abs(y) > 0.066 ? 0.2 + e * 0.45 : 0) + sstep(0.93, 1, edge) * 0.35)); }), pm = glossy({ vertexColors: true, roughness: 0.4, clearcoat: 0.6 });
  [[-0.3, 0.2], [0.02, 0.3], [0.34, 0.12], [-0.1, -0.06], [0.18, -0.24], [-0.44, -0.12], [0.46, 0.38], [0.14, 0.06]].forEach(([x, z], i) => put(tops.paneer, new THREE.Mesh(pg, pm), x, z, 0.15, 0.15 * ((i % 3) - 1), i * 0.83, 0.1 * ((i % 2) * 2 - 1)));
  // fried egg
  { const E = new THREE.RingGeometry(0.0001, 1, 90, 20); E.rotateX(-Math.PI / 2); const p = E.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), w = 0.44 * (1 + 0.1 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5) + 0.025 * Math.sin(a * 13)), X = x * w * 1.12 + 0.04, Z = z * w + 0.08; p.setXYZ(i, X, domeY(X, Z) + 0.12 + 0.035 * Math.sqrt(Math.max(0, 1 - Math.pow(r, 6))) + 0.012 * Math.sin(a * 9) * r * r, Z); }
    E.computeVertexNormals(); shade(E, () => {}); const c = E.attributes.color, base2 = new THREE.RingGeometry(0.0001, 1, 90, 20).attributes.position, col = new THREE.Color();
    for (let i = 0; i < c.count; i++) { const r = Math.hypot(base2.getX(i), base2.getY(i)); col.set('#fffaf0').lerp(new THREE.Color('#b8661c'), sstep(0.88, 1, r) * 0.85); c.setXYZ(i, col.r, col.g, col.b); }
    const w = new THREE.Mesh(E, glossy({ vertexColors: true, roughness: 0.3, clearcoat: 0.8, side: THREE.DoubleSide })); w.castShadow = w.receiveShadow = true; tops.egg.add(w);
    const y = new THREE.Mesh(new THREE.SphereGeometry(0.15, 40, 24), new THREE.MeshPhysicalMaterial({ color: '#ffa60a', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04, emissive: '#e06a00', emissiveIntensity: 0.25 })); y.scale.y = 0.52; y.position.set(0.05, domeY(0.05, 0.1) + 0.155, 0.1); y.castShadow = true; tops.egg.add(y); }
  // veg: baby corn and pepper
  { const corn = new THREE.CapsuleGeometry(0.042, 0.2, 8, 16), p = corn.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), yy = p.getY(i), k = (1 + 0.06 * Math.sin(a * 9) * Math.sin(yy * 130)) * (1 - 0.35 * sstep(0, 0.14, yy)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } corn.rotateZ(Math.PI / 2); corn.computeVertexNormals();
    const c1 = glossy({ color: '#f6d36a' }); [[-0.28, 0.22], [0.16, 0.3], [0.32, -0.04], [-0.12, -0.16], [0.48, 0.3]].forEach(([x, z], i) => put(tops.veg, new THREE.Mesh(corn, c1), x, z, 0.13, 0, i * 1.3 + 0.4, 0));
    const st = stripGeometry(0.13, 0.015); [[0, 0.1, 0], [-0.4, 0, 1], [0.2, 0.14, 1], [0.1, -0.24, 0], [-0.2, 0.36, 0]].forEach(([x, z, r], i) => put(tops.veg, new THREE.Mesh(st, glossy({ color: r ? '#b81a10' : '#3d8024', roughness: 0.32 })), x, z, 0.13, 0, i * 1.1, 0)); }

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = V(0, 0, 0), sc = V(1, 1, 1);
  let lastT = -1;
  g.userData.update = (t, time, pick, dt) => {
    if (Math.abs(t - lastT) > 1e-4) {
      lastT = t;
      for (const { mesh, P } of sets) {
        for (let i = 0; i < P.length; i++) {
          const a = P[i], u = clamp((t - a.a) / 0.1), f = 1 - u * u;                        // gravity: slow start, fast finish
          pos.set(a.x + a.dx * f, a.y + f * 3.6, a.z); q.copy(a.q); if (u < 1) q.multiply(new THREE.Quaternion().setFromEuler(e.set(a.w * f, a.w * f * 0.6, 0)));
          m.compose(pos, q, sc.setScalar(u > 0 ? a.k : 0.0001)); mesh.setMatrixAt(i, m);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
      const fill = sstep(0.04, 0.24, t); mound.visible = fill > 0.02; mound.scale.set(0.5 + 0.5 * fill, fill, 0.5 + 0.5 * fill); mound.position.y = -0.3 * (1 - fill);
      for (const n of noodles) { const u = clamp((t - n.a) / 0.1), f = 1 - u * u; n.me.visible = u > 0; n.me.position.y = f * 3.4; n.me.rotation.set(n.r * f * 0.5, n.r * f, n.r * f * 0.5); }
      setGravy(sstep(0.63, 0.84, t));
      const on = sstep(0.585, 0.63, t), off = sstep(0.79, 0.85, t); stream.visible = on > 0.01 && off < 0.99;
      stream.scale.y = 1; stream.position.y = (1 - on) * 3.6 - off * 0.2; stream.scale.set(1 - off, 1 - 0, 1 - off); if (off > 0) stream.position.y = off * 3;
    }
    if (stream.visible) stream.rotation.y = time * 2.2;
    const show = sstep(0.84, 0.95, t);
    for (const [k, grp] of Object.entries(tops)) {
      const want = k === pick ? show : 0; grp.userData.s += (want - grp.userData.s) * (1 - Math.exp(-dt * 9)); const s = grp.userData.s;
      grp.visible = s > 0.01; grp.position.y = (1 - s) * 1.4; grp.scale.setScalar(0.55 + 0.45 * s);
    }
  };
  void finish;
  return g;
}
