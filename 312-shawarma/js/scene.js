// 312 House — 3D scene: procedural shawarma roll, doner spit and floating garnish.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { SimplexNoise } from 'three/addons/SimplexNoise.js';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';

/* ---------------- utils ---------------- */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(312);
const R = (a, b) => a + (b - a) * rand();
const simplex = new SimplexNoise({ random: rand });
const n3 = (x, y, z) => simplex.noise3d(x, y, z);
const sstep = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;
const C = (hex) => new THREE.Color(hex);

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
let MAX_ANISO = 4;
function tex(c, color = true) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = MAX_ANISO;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
function speckle(g, w, h, n, colors, rmin, rmax, alpha) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * (0.4 + Math.random() * 0.6);
    g.fillStyle = colors[(Math.random() * colors.length) | 0];
    g.beginPath();
    g.ellipse(Math.random() * w, Math.random() * h, R(rmin, rmax), R(rmin, rmax) * R(0.5, 1), Math.random() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}
function strokeFill(g, text, x, y, fill, stroke, lw) {
  g.lineJoin = 'round';
  g.miterLimit = 2;
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.strokeText(text, x, y); }
  g.fillStyle = fill; g.fillText(text, x, y);
}
function drawSpit(g, cx, cy, s, rot = -0.7) {
  g.save(); g.translate(cx, cy); g.scale(s, s);
  g.strokeStyle = '#1A0F0A'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-42, 52); g.lineTo(44, -50); g.stroke();
  g.beginPath(); g.arc(48, -53, 6, 0, Math.PI * 2); g.lineWidth = 4; g.stroke();
  g.rotate(rot);
  g.beginPath();
  g.moveTo(-36, -40); g.lineTo(36, -40); g.quadraticCurveTo(44, -40, 41, -31); g.lineTo(28, 38);
  g.quadraticCurveTo(26, 45, 19, 45); g.lineTo(-19, 45); g.quadraticCurveTo(-26, 45, -28, 38);
  g.lineTo(-41, -31); g.quadraticCurveTo(-44, -40, -36, -40); g.closePath();
  g.fillStyle = '#D7261E'; g.fill(); g.lineWidth = 4; g.stroke();
  g.strokeStyle = '#97140D'; g.lineWidth = 3.2;
  for (let k = 0; k < 5; k++) {
    const y = -26 + k * 14, x0 = -38 + k * 3, x1 = 38 - k * 3;
    g.beginPath();
    for (let x = x0; x <= x1; x += 2) g.lineTo(x, y + Math.sin((x - x0) / 6) * 2.4);
    g.stroke();
  }
  g.restore();
}

/* ---------------- textures ---------------- */
function paperTexture() {
  const W = 2048, H = 1000;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#FBF1DC'; g.fillRect(0, 0, W, H);
  speckle(g, W, H, 2600, ['#E9D8B6', '#FFFFFF', '#E2CDA6'], 1, 3, 0.35);

  // faint repeating print
  g.save(); g.globalAlpha = 0.13; g.fillStyle = '#D7261E';
  g.font = '44px "Luckiest Guy"'; g.textAlign = 'center';
  for (let y = 120; y < H - 140; y += 110) for (let x = 0; x < W + 100; x += 170) {
    const ox = ((y / 110) % 2) * 85;
    g.fillText('312', x + ox, y);
  }
  g.restore();

  // top checker band
  const ch = 26;
  for (let x = 0; x < W; x += ch) for (let r = 0; r < 2; r++) {
    if (((x / ch) + r) % 2 === 0) { g.fillStyle = '#D7261E'; g.fillRect(x, 70 + r * ch, ch, ch); }
  }
  // bottom red band
  g.fillStyle = '#D7261E'; g.fillRect(0, H - 150, W, 150);
  g.fillStyle = '#FFC62B'; g.fillRect(0, H - 166, W, 10);
  g.fillStyle = '#FFC62B'; g.font = '46px "Luckiest Guy"'; g.textAlign = 'center';
  for (let x = 120; x < W; x += 340) g.fillText('★ 312 HOUSE ★', x, H - 60);

  // two labels, front and back
  for (const u of [0.25, 0.75]) label(g, W * u, H * 0.47);
  return tex(c);
}
function label(g, cx, cy) {
  g.save(); g.translate(cx, cy); g.rotate(-0.04);
  const w = 600, h = 470, r = 46;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, r);
  g.fillStyle = '#D7261E'; g.fill();
  g.lineWidth = 10; g.strokeStyle = '#1A0F0A'; g.stroke();
  g.beginPath(); g.roundRect(-w / 2 + 20, -h / 2 + 20, w - 40, h - 40, r - 16);
  g.setLineDash([16, 12]); g.lineWidth = 4; g.strokeStyle = '#FFC62B'; g.stroke(); g.setLineDash([]);
  drawSpit(g, 0, -105, 1.35);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = '128px "Luckiest Guy"';
  strokeFill(g, '312HOUSE', 0, 75, '#FFC62B', '#1A0F0A', 20);
  g.font = '62px "Anton"';
  strokeFill(g, 'CHEESE LAVA SHAWARMA', 0, 148, '#FFF4DE');
  g.font = '600 30px "Barlow Condensed"';
  g.fillStyle = '#FFD9CF';
  g.fillText('BORIVALI WEST  •  MUMBAI', 0, 196);
  g.restore();
}
function paperBump() {
  const [c, g] = canvas(1024, 512);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.3)';
    g.lineWidth = R(1, 4);
    g.beginPath();
    let x = Math.random() * 1024, y = Math.random() * 512;
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += R(-80, 80); y += R(-50, 50); g.lineTo(x, y); }
    g.stroke();
  }
  return tex(c, false);
}
// Tawa-toasted flatbread: colour, height (blisters) and roughness (butter sheen) maps.
// Canvas aspect matches the roll's unwrapped surface so spots stay round.
function pitaMaps(inner = false) {
  const W = 2048, H = 1600;
  const [c, g] = canvas(W, H), [hc, h] = canvas(W, H), [rc, r] = canvas(W, H);
  const wrapDraw = (x, rad, fn) => { for (const dx of [-W, 0, W]) if (x + dx > -rad && x + dx < W + rad) fn(x + dx); };
  const blob = (ctx, x, y, rad, stops, sy = 1) => wrapDraw(x, rad, (xx) => {
    ctx.save(); ctx.translate(xx, y); ctx.scale(1, sy);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  });

  g.fillStyle = inner ? '#EBC891' : '#DDA157'; g.fillRect(0, 0, W, H);
  h.fillStyle = '#808080'; h.fillRect(0, 0, W, H);
  r.fillStyle = '#b4b4b4'; r.fillRect(0, 0, W, H);

  // broad toasted and pale zones
  for (let i = 0; i < 60; i++) blob(g, R(0, W), R(0, H), R(90, 320), [[0, inner ? 'rgba(200,140,70,.3)' : 'rgba(176,98,32,.5)'], [1, 'rgba(176,98,32,0)']], R(0.5, 1));
  for (let i = 0; i < 24; i++) blob(g, R(0, W), R(0, H), R(60, 160), [[0, inner ? 'rgba(200,140,70,0)' : 'rgba(130,64,18,.35)'], [1, 'rgba(130,64,18,0)']], R(0.5, 1));
  for (let i = 0; i < 18; i++) blob(g, R(0, W), R(0, H), R(60, 180), [[0, 'rgba(240,206,150,.3)'], [1, 'rgba(240,206,150,0)']], R(0.5, 1));
  // buttery, glossy patches
  for (let i = 0; i < 26; i++) blob(r, R(0, W), R(0, H), R(80, 260), [[0, 'rgba(70,70,70,.75)'], [1, 'rgba(70,70,70,0)']], R(0.4, 1));

  // leopard spotting: clusters of charred blisters
  const clusters = inner ? 18 : 95;
  for (let k = 0; k < clusters; k++) {
    const cx = R(0, W), cy = R(0, H), n = (R(4, 15)) | 0, spread = R(30, 110);
    for (let i = 0; i < n; i++) {
      const x = cx + R(-spread, spread), y = cy + R(-spread, spread) * 0.8, rad = R(4, 17) * (inner ? 0.6 : 1);
      blob(g, x, y, rad * 2.8, [[0, 'rgba(150,78,24,.32)'], [1, 'rgba(150,78,24,0)']]);
      blob(g, x, y, rad, [[0, inner ? 'rgba(120,62,20,.55)' : 'rgba(38,16,4,.95)'], [0.45, 'rgba(92,44,12,.7)'], [1, 'rgba(120,60,18,0)']], R(0.6, 1));
      blob(h, x, y, rad * 1.6, [[0, 'rgba(255,255,255,.85)'], [0.6, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]);
      blob(r, x, y, rad * 1.2, [[0, 'rgba(235,235,235,.9)'], [1, 'rgba(235,235,235,0)']]);
    }
  }
  // pale raised bubbles (uncharred)
  for (let i = 0; i < 220; i++) {
    const x = R(0, W), y = R(0, H), rad = R(6, 22);
    blob(g, x, y, rad, [[0, 'rgba(236,196,130,.35)'], [1, 'rgba(236,196,130,0)']]);
    blob(h, x, y, rad, [[0, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]);
  }
  // fine flour / crumb speckle
  speckle(g, W, H, 5000, ['#EBC68A', '#A96526', '#7A3E12'], 0.8, 2.6, 0.5);
  speckle(h, W, H, 3000, ['#9a9a9a', '#666666'], 1, 3, 0.6);
  return { map: tex(c), bump: tex(hc, false), rough: tex(rc, false) };
}
function sealTexture() {
  const S = 512;
  const [c, g] = canvas(S, S);
  g.fillStyle = '#FBF1DC'; g.fillRect(0, 0, S, S);
  g.translate(S / 2, S / 2);
  g.beginPath(); g.arc(0, 0, 240, 0, Math.PI * 2); g.fillStyle = '#1A0F0A'; g.fill();
  g.beginPath(); g.arc(0, 0, 226, 0, Math.PI * 2); g.fillStyle = '#FFC62B'; g.fill();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    g.beginPath(); g.arc(Math.cos(a) * 206, Math.sin(a) * 206, 6, 0, Math.PI * 2); g.fillStyle = '#D7261E'; g.fill();
  }
  g.beginPath(); g.arc(0, 0, 186, 0, Math.PI * 2); g.fillStyle = '#D7261E'; g.fill();
  g.lineWidth = 6; g.strokeStyle = '#1A0F0A'; g.stroke();
  drawSpit(g, 0, -40, 1.25);
  g.textAlign = 'center';
  g.font = '96px "Luckiest Guy"';
  strokeFill(g, '312', 0, 108, '#FFC62B', '#1A0F0A', 16);
  return tex(c);
}
function fiberBump() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 700; i++) {
    g.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.35)';
    g.lineWidth = R(1, 3);
    const x = Math.random() * 512, y = Math.random() * 512;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-30, 30), y + R(-4, 4)); g.stroke();
  }
  return tex(c, false);
}

/* ---------------- materials ---------------- */
let M = {};
function buildMaterials() {
  const pita = pitaMaps(), pitaIn = pitaMaps(true);
  const paperMap = paperTexture();
  const crinkle = paperBump();
  const fiber = fiberBump();
  fiber.wrapT = THREE.RepeatWrapping;
  fiber.repeat.set(3, 3);
  M = {
    pita: new THREE.MeshPhysicalMaterial({ map: pita.map, bumpMap: pita.bump, bumpScale: 4, roughnessMap: pita.rough, roughness: 1, clearcoat: 0.12, clearcoatRoughness: 0.4, envMapIntensity: 0.5 }),
    pitaInner: new THREE.MeshStandardMaterial({ map: pitaIn.map, bumpMap: pitaIn.bump, bumpScale: 3, roughness: 0.8, side: THREE.DoubleSide, envMapIntensity: 0.5 }),
    strip: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.3, bumpMap: fiber, bumpScale: 3, envMapIntensity: 0.6 }),
    shred: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide, envMapIntensity: 0.6 }),
    mayo: new THREE.MeshPhysicalMaterial({ color: '#F1E6CC', roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.15, sheen: 0.4, sheenColor: C('#fff8e8') }),
    paper: new THREE.MeshStandardMaterial({ map: paperMap, bumpMap: crinkle, bumpScale: 3, roughness: 0.62, side: THREE.DoubleSide }),
    paperPlain: new THREE.MeshStandardMaterial({ color: '#F7ECD6', bumpMap: crinkle, bumpScale: 3, roughness: 0.65 }),
    seal: new THREE.MeshStandardMaterial({ map: sealTexture(), roughness: 0.4, transparent: false }),
    chunk: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3, bumpMap: fiber, bumpScale: 0.8, envMapIntensity: 0.6 }),
    cheese: new THREE.MeshPhysicalMaterial({ color: '#EE9616', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, emissive: C('#a34a00'), emissiveIntensity: 0.38, envMapIntensity: 0.75 }),
    lettuce: new THREE.MeshStandardMaterial({ color: '#7DBA3B', roughness: 0.5, side: THREE.DoubleSide }),
    lettuce2: new THREE.MeshStandardMaterial({ color: '#A9D25A', roughness: 0.5, side: THREE.DoubleSide }),
    onion: new THREE.MeshPhysicalMaterial({ color: '#D88BB8', roughness: 0.25, clearcoat: 0.8, sheen: 0.6, sheenColor: C('#7a1f5c'), emissive: C('#4a0f30'), emissiveIntensity: 0.25 }),
    tomato: new THREE.MeshPhysicalMaterial({ color: '#E0402C', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, emissive: C('#5a0a00'), emissiveIntensity: 0.25 }),
    darkInside: new THREE.MeshStandardMaterial({ color: '#7A4318', roughness: 0.7 }),
    herb: new THREE.MeshStandardMaterial({ color: '#2F6A1E', roughness: 0.6 }),
    paprika: new THREE.MeshStandardMaterial({ color: '#9A2412', roughness: 0.6 }),
    meat: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, clearcoat: 0.22, clearcoatRoughness: 0.4, bumpMap: fiber, bumpScale: 5, envMapIntensity: 0.35 }),
    steel: new THREE.MeshStandardMaterial({ color: '#d9d9d9', metalness: 1, roughness: 0.22 }),
    steelDark: new THREE.MeshStandardMaterial({ color: '#9a9a9a', metalness: 1, roughness: 0.35 }),
    juice: new THREE.MeshPhysicalMaterial({ color: '#C9581E', roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85 }),
    chili: new THREE.MeshPhysicalMaterial({ color: '#C8161D', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 }),
    stem: new THREE.MeshStandardMaterial({ color: '#4F8A2B', roughness: 0.6 }),
    fry: new THREE.MeshStandardMaterial({ color: '#F2B84A', roughness: 0.55, emissive: C('#3a2000'), emissiveIntensity: 0.15 }),
    pickle: new THREE.MeshPhysicalMaterial({ color: '#8FA63A', roughness: 0.35, clearcoat: 0.6 }),
  };
}

/* ---------------- geometry helpers ---------------- */
// Lumpy chicken-chunk geometry with baked char in vertex colors.
const CHUNK_COLS = ['#B8732E', '#A86428', '#C3823A', '#9C5822', '#BD7A34'].map(C);
const CHAR = C('#3A1805'), CHAR2 = C('#6E3510'), JUICY = C('#D9A056');
function chunkGeometry(seed) {
  const g = new THREE.SphereGeometry(1, 56, 40); // indexed, so normals come out smooth
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const v = new THREE.Vector3();
  const base = CHUNK_COLS[seed % CHUNK_COLS.length];
  const tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const o = seed * 7.13;
    const d = 0.28 * n3(v.x * 1.6 + o, v.y * 1.6, v.z * 1.6) + 0.1 * n3(v.x * 4 + o, v.y * 4, v.z * 4);
    v.multiplyScalar(1 + d);
    p.setXYZ(i, v.x, v.y, v.z);
    const ch = sstep(d, 0.05, 0.3);
    tmp.copy(base).lerp(JUICY, sstep(-d, 0.1, 0.3) * 0.5).lerp(ch > 0.6 ? CHAR : CHAR2, ch * 0.85);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
let CHUNK_GEOS = [];

function leafGeometry(w, h) {
  const g = new THREE.PlaneGeometry(w, h, 10, 10);
  const p = g.attributes.position;
  const o = rand() * 100;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const z = 0.06 * n3(x * 6 + o, y * 6, o) + (x * x) * 1.2 - 0.03 * Math.sin(y * 30 + o);
    // ruffled edge outline
    const edge = 1 - 0.18 * Math.abs(n3(x * 9 + o, y * 9, 3));
    p.setXYZ(i, x * edge, y * edge, z);
  }
  g.computeVertexNormals();
  return g;
}

/* ---------------- builds ---------------- */
const RAD = 0.62, LEN = 3.0, HP = 1.72, EZ = 0.86;

/* ---- the roll: a flatbread wrapped in a spiral ---- */
const TAU = Math.PI * 2, SEAM_K = 0.85;
// radius of the bread surface at angle th (around) and height y (along the roll)
function pitaR(th, y) {
  const sx = Math.sin(th), cz = Math.cos(th);
  let r = RAD * (1 + 0.018 * n3(sx * 1.4, y * 1.2, cz * 1.4) + 0.004 * n3(sx * 5, y * 6, cz * 5));
  // long creases running along the wrap direction
  const a2 = th + y * 0.9;
  r -= 0.017 * Math.pow(1 - Math.abs(n3(Math.sin(a2) * 2.4, y * 0.55, Math.cos(a2) * 2.4)), 5);
  r -= 0.008 * Math.pow(1 - Math.abs(n3(Math.sin(a2) * 5.5 + 4, y * 1.3, Math.cos(a2) * 5.5)), 6);
  r += 0.003 * n3(sx * 22, y * 24, cz * 22);
  // the outer flap: a spiral ledge where the bread's edge sits on the layer below
  const d = ((((th - y * SEAM_K - 0.6) % TAU) + TAU) % TAU) / TAU;
  r += 0.032 * (1 - d) * sstep(d, 0, 0.005);
  // the open top flares a little
  r *= 1 + 0.1 * sstep(y, LEN / 2 - 0.5, LEN / 2);
  return r;
}
const surf = (th, y, out = 0) => { const r = pitaR(th, y) + out; return new THREE.Vector3(Math.sin(th) * r, y, Math.cos(th) * r * EZ); };
// the same surface without creases or the flap step, for things that flow over it
const smoothR = (th, y) => RAD * (1 + 0.018 * n3(Math.sin(th) * 1.4, y * 1.2, Math.cos(th) * 1.4)) * (1 + 0.1 * sstep(y, LEN / 2 - 0.5, LEN / 2)) + 0.012;
const surfSmooth = (th, y, out = 0) => { const r = smoothR(th, y) + out; return new THREE.Vector3(Math.sin(th) * r, y, Math.cos(th) * r * EZ); };

function breadLayer(scale, rimLift, mat, seed) {
  const geo = new THREE.CylinderGeometry(RAD, RAD, LEN, 180, 110, true);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const th = Math.atan2(x, z), sx = Math.sin(th), cz = Math.cos(th);
    const r = pitaR(th, y) * scale;
    if (y > LEN / 2 - 0.001) y += rimLift + 0.08 * n3(sx * 1.6, cz * 1.6, seed) + 0.03 * n3(sx * 6, cz * 6, seed + 2) + 0.012 * n3(sx * 18, cz * 18, seed);
    p.setXYZ(i, sx * r, y, cz * r * EZ);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

// a shaved chicken strip: thin, ragged, curled, golden with charred edges
const STRIP_GOLD = C('#CC8A3F'), STRIP_DEEP = C('#A9622A'), STRIP_JUICE = C('#DDA25A'), STRIP_CHAR = C('#2E1204');
function stripGeometry(seed) {
  const o = seed * 3.7, h = R(0.32, 0.5), curl = R(1.2, 3.2) * (rand() > 0.5 ? 1 : -1), twist = R(-1.2, 1.2);
  const g = new THREE.BoxGeometry(1, h, 0.07, 18, 6, 1);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ox = x, oy = y;
    y *= 1 + 0.32 * n3(x * 3 + o, 1, o) * Math.sign(y); // ragged outline
    x *= 1 + 0.12 * n3(y * 4 + o, 2, o) * Math.sign(x);
    z += 0.035 * n3(x * 5 + o, y * 5, o) + 0.015 * n3(x * 14, y * 14, o);
    // twist around the length, then curl
    const tw = x * twist, cy = y * Math.cos(tw) - z * Math.sin(tw), cz2 = y * Math.sin(tw) + z * Math.cos(tw);
    const ang = x * curl, rr = 1 / curl;
    p.setXYZ(i, Math.sin(ang) * (rr - cz2), cy, rr - Math.cos(ang) * (rr - cz2));
    // colour from the flat position so every face agrees
    const e = Math.max(Math.abs(ox) / 0.5, Math.abs(oy) / (h / 2));
    const n = n3(ox * 4 + o, oy * 4, o + 9);
    c.copy(STRIP_GOLD).lerp(STRIP_DEEP, 0.5 + 0.5 * n).lerp(STRIP_JUICE, sstep(-n, 0.2, 0.6) * 0.6);
    c.lerp(STRIP_CHAR, Math.min(0.85, sstep(e + 0.2 * n3(ox * 9 + o, oy * 9, 3), 0.86, 1.12) * 0.85 + sstep(n, 0.55, 0.85) * 0.45));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
// a thin curly ribbon (shredded lettuce / cabbage)
function shredGeometry(len, w, cA, cB) {
  const g = new THREE.PlaneGeometry(len, w, 16, 1), p = g.attributes.position;
  const col = new Float32Array(p.count * 3), c = new THREE.Color(), o = rand() * 50, bend = R(2, 5);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), a = x * bend;
    p.setXYZ(i, Math.sin(a) / bend, y + 0.04 * n3(x * 6 + o, 0, o), (1 - Math.cos(a)) / bend + 0.03 * n3(x * 9, y, o));
    c.copy(cA).lerp(cB, 0.5 + 0.5 * n3(x * 5 + o, y * 20, 2));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
// cheese running down the bread: a tube hugging the surface that thins, then beads at the end
function dripGeometry(a0, len, w) {
  const top = LEN / 2, pts = [], N = 26;
  pts.push(surfSmooth(a0, top + 0.06, w * 0.7));
  for (let i = 0; i <= N; i++) {
    const t = i / N, y = top - 0.02 - t * len;
    const th = a0 + 0.07 * n3(a0 * 3, t * 2.2, 5) * t;
    pts.push(surfSmooth(th, y, w * 0.3));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const segs = 64, rad = 14;
  const g = new THREE.TubeGeometry(curve, segs, 1, rad, false), p = g.attributes.position;
  const P = new THREE.Vector3(), V = new THREE.Vector3(), out = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const ring = Math.floor(i / (rad + 1)), t = ring / segs;
    curve.getPointAt(t, P);
    V.fromBufferAttribute(p, i).sub(P);
    const k = w * (1.3 - 0.45 * sstep(t, 0.04, 0.3) - 0.12 * sstep(t, 0.3, 0.85) + 0.2 * sstep(t, 0.85, 1)) * (1 + 0.07 * n3(t * 2.2, a0, 1));
    V.multiplyScalar(k);
    // flatten against the bread
    out.set(P.x, 0, P.z / EZ).normalize();
    const along = V.dot(out);
    V.addScaledVector(out, -along * 0.45);
    p.setXYZ(i, P.x + V.x, P.y + V.y, P.z + V.z);
  }
  g.computeVertexNormals();
  const end = curve.getPointAt(1);
  return { geo: g, end };
}

function buildShawarma() {
  const root = new THREE.Group();
  const g = new THREE.Group();
  root.add(g);
  g.rotation.y = -Math.PI / 2; // put the label at the front

  // bread: the outer wrap plus a paler inner layer showing at the open top
  g.add(breadLayer(1, 0, M.pita, 7));
  g.add(breadLayer(0.955, -0.035, M.pitaInner, 13));

  // paper wrap
  {
    const geo = new THREE.CylinderGeometry(RAD * 1.1, RAD * 1.08, HP, 140, 40, true);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const th = Math.atan2(x, z);
      const sx = Math.sin(th), cz = Math.cos(th);
      let r = Math.hypot(x, z);
      r += 0.012 * n3(sx * 6, y * 5, cz * 6) + 0.007 * Math.abs(n3(sx * 18, y * 14, cz * 18));
      const top = sstep(y, HP / 2 - 0.25, HP / 2);
      r *= 1 + 0.05 * top;
      if (y > HP / 2 - 0.001) y += 0.05 * Math.sin(th * 6) + 0.05 * n3(sx * 3, cz * 3, 1) + 0.025 * Math.abs(n3(sx * 12, cz * 12, 4));
      p.setXYZ(i, sx * r, y, cz * r * EZ);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, M.paper);
    m.position.y = -LEN / 2 + HP / 2 - 0.04;
    g.add(m);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(RAD * 1.05, 64, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.paperPlain);
    cap.scale.set(1, 0.16, EZ);
    cap.position.y = -LEN / 2 - 0.04;
    g.add(cap);
    const seal = new THREE.Mesh(new THREE.CircleGeometry(RAD * 0.52, 64), M.seal);
    seal.rotation.x = Math.PI / 2;
    seal.rotation.z = Math.PI / 2;
    seal.position.y = -LEN / 2 - 0.04 - RAD * 1.05 * 0.16 - 0.006;
    g.add(seal);
  }

  // filling, heaped out of the open top
  const top = LEN / 2;
  const dome = (x, z) => { const rr = Math.hypot(x, z / EZ) / RAD; return top - 0.04 + 0.34 * Math.max(0, 1 - rr * rr); };
  {
    const disk = new THREE.Mesh(new THREE.CircleGeometry(RAD * 1.04, 48), M.darkInside);
    disk.rotation.x = -Math.PI / 2; disk.scale.y = EZ; disk.position.y = top - 0.1;
    g.add(disk);

    // shaved chicken
    const strips = Array.from({ length: 12 }, (_, i) => stripGeometry(i + 3));
    for (let i = 0; i < 64; i++) {
      const rr = RAD * 1.0 * Math.sqrt(rand()), a = rand() * TAU;
      const x = Math.sin(a) * rr, z = Math.cos(a) * rr * EZ;
      const m = new THREE.Mesh(strips[i % strips.length], M.strip);
      m.position.set(x, dome(x, z) - R(0.06, 0.0), z);
      m.scale.setScalar(R(0.22, 0.34));
      // lie roughly on the heap, tipped outward near the edge, some standing up
      const edge = rr / RAD;
      m.rotation.set(R(-0.9, 0.9) - 0.6 * edge, a + R(-1.2, 1.2), R(-0.9, 0.9) + (rand() > 0.75 ? 1.2 : 0));
      g.add(m);
    }

    // shredded lettuce + purple cabbage peeking through
    const LG = C('#9BCB46'), LG2 = C('#5E9E2A'), LP = C('#E4F0B4');
    for (let i = 0; i < 26; i++) {
      const rr = RAD * R(0.25, 1.05), a = rand() * TAU;
      const x = Math.sin(a) * rr, z = Math.cos(a) * rr * EZ;
      const m = new THREE.Mesh(shredGeometry(R(0.3, 0.5), R(0.035, 0.06), i % 3 ? LG : LP, LG2), M.shred);
      m.position.set(x, dome(x, z) + R(-0.02, 0.05), z);
      m.rotation.set(R(-1, 1), rand() * TAU, R(-0.8, 0.8));
      g.add(m);
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + R(-0.3, 0.3);
      const m = new THREE.Mesh(leafGeometry(R(0.24, 0.32), R(0.22, 0.3)), i % 2 ? M.lettuce : M.lettuce2);
      const rr = RAD * R(0.85, 1.0);
      m.position.set(Math.sin(a) * rr, top + R(0.0, 0.08), Math.cos(a) * rr * EZ);
      m.rotation.set(R(-0.5, -0.1), a, R(-0.4, 0.4));
      m.rotateX(-0.7);
      g.add(m);
    }
    // red onion slivers
    for (let i = 0; i < 9; i++) {
      const a = rand() * TAU, rr = RAD * R(0.15, 0.85);
      const x = Math.sin(a) * rr, z = Math.cos(a) * rr * EZ;
      const m = new THREE.Mesh(new THREE.TorusGeometry(R(0.09, 0.14), 0.009, 6, 28, Math.PI * R(0.5, 0.9)), M.onion);
      m.position.set(x, dome(x, z) + R(0.03, 0.07), z);
      m.rotation.set(R(-1.9, -1.2), R(-0.4, 0.4), rand() * 6);
      g.add(m);
    }
    // tomato
    for (let i = 0; i < 6; i++) {
      const a = rand() * TAU, rr = RAD * R(0.3, 0.85);
      const x = Math.sin(a) * rr, z = Math.cos(a) * rr * EZ;
      const m = new THREE.Mesh(new RoundedBoxGeometry(R(0.06, 0.08), 0.045, R(0.05, 0.07), 2, 0.008), M.tomato);
      m.position.set(x, dome(x, z) + 0.03, z);
      m.rotation.set(R(-0.4, 0.4), rand() * 6, R(-0.4, 0.4));
      g.add(m);
    }

    // molten cheese: an uneven blanket that lets the chicken show through
    const cr = RAD * 0.9;
    const cg = new THREE.SphereGeometry(cr, 110, 44, 0, TAU, 0, Math.PI / 2);
    const p = cg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + 0.16 * n3(x * 3.2, 1.3, z * 3.2) + 0.05 * n3(x * 9, y * 9, z * 9);
      const holes = sstep(n3(x * 4.2 + 3, 2, z * 4.2), 0.18, 0.5); // dips below the filling
      p.setXYZ(i, x * k, y * (0.78 + 0.3 * n3(x * 4, 5, z * 4)) - holes * 0.16, z * k);
    }
    cg.computeVertexNormals();
    const cheese = new THREE.Mesh(cg, M.cheese);
    cheese.scale.set(1, 0.5, EZ);
    cheese.position.set(0.03, top + 0.03, 0.02);
    g.add(cheese);

    // pooled cheese around the rim
    {
      const rim = new THREE.TorusGeometry(RAD * 1.1, 0.062, 18, 200);
      const p = rim.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const k = Math.max(0.35, 1 + 0.55 * n3(x * 2.3, y * 2.3, 1.7) + 0.12 * n3(x * 9, y * 9, z * 9));
        const cx = x / Math.hypot(x, y) * RAD * 1.1, cy = y / Math.hypot(x, y) * RAD * 1.1;
        p.setXYZ(i, cx + (x - cx) * k, cy + (y - cy) * k, z * k * 1.1);
      }
      rim.computeVertexNormals();
      const m = new THREE.Mesh(rim, M.cheese);
      m.rotation.x = Math.PI / 2; m.scale.set(1, EZ, 1); m.position.y = top + 0.03;
      g.add(m);
    }
    // drips running down the bread
    const drips = 8;
    for (let i = 0; i < drips; i++) {
      const a = (i / drips) * TAU + R(-0.25, 0.25);
      const w = R(0.045, 0.075);
      const { geo, end } = dripGeometry(a, i % 3 === 0 ? R(0.6, 0.95) : R(0.15, 0.45), w);
      g.add(new THREE.Mesh(geo, M.cheese));
      const bead = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), M.cheese);
      bead.position.copy(end); bead.scale.set(1, 1.25, 1).multiplyScalar(w * 0.92);
      g.add(bead);
    }

    // garlic mayo drizzle zig-zagging across the top
    for (let d = 0; d < 1; d++) {
      const pts = [], ang = d ? 0.9 : -0.5, ca = Math.cos(ang), sa = Math.sin(ang);
      for (let k = 0; k <= 90; k++) {
        const q = k / 90, u = (q - 0.5) * 1.5 * RAD, v = Math.sin(q * Math.PI * 9) * RAD * 0.38 * (1 - Math.abs(q - 0.5) * 0.9);
        const x = u * ca - v * sa, z = (u * sa + v * ca) * EZ;
        pts.push(new THREE.Vector3(x, dome(x, z) + 0.075, z));
      }
      const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 300, 0.011, 8, false);
      g.add(new THREE.Mesh(tube, M.mayo));
    }

    // chopped parsley + chilli flakes on the cheese
    const fleckGeo = new THREE.BoxGeometry(0.018, 0.004, 0.012);
    for (let i = 0; i < 60; i++) {
      const a = rand() * TAU, rr = cr * 0.95 * Math.sqrt(rand());
      const x = Math.sin(a) * rr, z = Math.cos(a) * rr * EZ;
      const m = new THREE.Mesh(fleckGeo, rand() > 0.22 ? M.herb : M.paprika);
      m.position.set(x, dome(x, z) + 0.06, z);
      m.rotation.set(R(-0.3, 0.3), rand() * 6, R(-0.3, 0.3));
      g.add(m);
    }
  }
  return root;
}

function buildDoner() {
  const root = new THREE.Group();
  // profile (r, y)
  const ctrl = [[0.06, -1.66], [0.5, -1.64], [0.64, -1.5], [0.74, -0.9], [0.88, -0.1], [1.0, 0.7], [1.08, 1.25], [1.02, 1.58], [0.72, 1.74], [0.08, 1.8]];
  const curve = new THREE.SplineCurve(ctrl.map(([r, y]) => new THREE.Vector2(r, y)));
  const pts = curve.getPoints(160);
  const geo = new THREE.LatheGeometry(pts, 200);
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  const cA = C('#93300F'), cB = C('#C0561D'), cCut = C('#D7843F'), cChar = C('#220903'), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = Math.hypot(x, z);
    const th = Math.atan2(x, z), sx = Math.sin(th), cz = Math.cos(th);
    const phase = y * 34 + 2.6 * n3(sx * 1.2, y * 0.7, cz * 1.2);
    const layers = 0.013 * Math.sin(phase);
    const lumps = 0.07 * n3(sx * 1.8, y * 2.0, cz * 1.8) + 0.035 * n3(sx * 5, y * 6, cz * 5) + 0.012 * n3(sx * 14, y * 16, cz * 14);
    const cut = sstep(n3(sx * 1.1 + 9, y * 0.55, cz * 1.1), 0.25, 0.7);
    const edge = sstep(r, 0.12, 0.45);
    const nr = r + (layers + lumps - cut * 0.06) * edge;
    const k = r > 1e-4 ? nr / r : 1;
    p.setXYZ(i, x * k, y, z * k);
    tmp.copy(cA).lerp(cB, 0.5 + 0.5 * Math.sin(phase));
    tmp.lerp(cChar, sstep(lumps + 0.03 * Math.sin(phase * 0.5), -0.01, 0.08) * 0.92 * (1 - cut));
    tmp.lerp(cCut, cut * 0.75);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const meat = new THREE.Mesh(geo, M.meat);
  root.add(meat);
  root.userData.spin = meat;

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.8, 24), M.steel);
  root.add(rod);
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.25, 24), M.steel);
  spike.position.y = 2.52; root.add(spike);
  const topPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 48), M.steel);
  topPlate.position.y = 1.86; root.add(topPlate);
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.82, 0.16, 64, 1, true), M.steelDark);
  tray.position.y = -1.84; root.add(tray);
  const trayBase = new THREE.Mesh(new THREE.CircleGeometry(0.82, 64), M.steelDark);
  trayBase.rotation.x = -Math.PI / 2; trayBase.position.y = -1.92; root.add(trayBase);
  const juice = new THREE.Mesh(new THREE.CircleGeometry(0.9, 64), M.juice);
  juice.rotation.x = -Math.PI / 2; juice.position.y = -1.86; root.add(juice);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.025, 10, 80), M.steel);
  lip.rotation.x = Math.PI / 2; lip.position.y = -1.76; root.add(lip);
  return root;
}

function buildGarnish() {
  const group = new THREE.Group();
  const items = [];
  const mkChili = () => {
    const gr = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.35, 0.05, 0), new THREE.Vector3(-0.1, 0.02, 0), new THREE.Vector3(0.15, -0.04, 0), new THREE.Vector3(0.36, -0.16, 0)]);
    const tg = new THREE.TubeGeometry(curve, 40, 0.07, 16, false);
    // taper toward the tip
    const p = tg.attributes.position;
    const pt = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const seg = Math.floor(i / 17) / 40;
      curve.getPointAt(Math.min(1, seg), pt);
      const k = 1 - 0.85 * sstep(seg, 0.45, 1);
      p.setXYZ(i, pt.x + (p.getX(i) - pt.x) * k, pt.y + (p.getY(i) - pt.y) * k, pt.z + (p.getZ(i) - pt.z) * k);
    }
    tg.computeVertexNormals();
    gr.add(new THREE.Mesh(tg, M.chili));
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), M.chili); cap.position.set(-0.35, 0.05, 0); gr.add(cap);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.16, 8), M.stem);
    st.position.set(-0.44, 0.08, 0); st.rotation.z = 1.1; gr.add(st);
    return gr;
  };
  const mkOnion = () => new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 14, 40), M.onion);
  const mkFry = () => new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.62, 0.09, 2, 0.022), M.fry);
  const mkChunk = (i) => { const m = new THREE.Mesh(CHUNK_GEOS[i % CHUNK_GEOS.length], M.chunk); m.scale.set(0.2, 0.13, 0.16); return m; };
  const mkLeaf = () => new THREE.Mesh(leafGeometry(0.3, 0.42), M.lettuce);
  const mkPickle = () => new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 28), M.pickle);

  // [maker, x (-1..1 of half width), y (-1..1 of half height), z, scale]
  const layout = [
    [mkChili, -0.78, 0.38, 1.2, 1.1], [mkOnion, 0.74, 0.5, 0.6, 1], [mkFry, -0.55, -0.25, 1.5, 1],
    [mkChunk, 0.58, -0.12, 1.2, 1], [mkLeaf, -0.86, -0.05, -0.5, 1.2], [mkPickle, 0.86, 0.12, 0.2, 1],
    [mkFry, 0.42, 0.58, -0.6, 0.9], [mkChunk, -0.36, 0.62, -0.8, 0.9], [mkChili, 0.7, -0.5, 0.8, 0.9],
    [mkOnion, -0.68, -0.62, 0.4, 0.8], [mkChunk, -0.2, -0.78, 1.8, 0.8], [mkLeaf, 0.3, -0.75, 1.0, 0.9],
  ];
  layout.forEach(([fn, x, y, z, s], i) => {
    const m = fn(i);
    m.scale.multiplyScalar(s);
    m.rotation.set(rand() * 6, rand() * 6, rand() * 6);
    m.userData = { base: m.scale.clone(), nx: x, ny: y, z, spin: new THREE.Vector3(R(-0.6, 0.6), R(-0.6, 0.6), R(-0.4, 0.4)), phase: rand() * 6 };
    group.add(m);
    items.push(m);
  });
  group.userData.items = items;
  return group;
}

/* ---------------- scroll choreography ---------------- */
// x,y in -1..1 of the half viewport; s = scale; r* = rotation in radians.
const HIDE_SH = { x: 0.9, y: -1.6, s: 0.2, rx: 2, ry: 8, rz: 1, o: 0 };
const HIDE_DN = { x: 0, y: -1.9, s: 0.4, rx: 0, ry: 0, rz: 0, o: 0 };
const STOPS = {
  hero: { sh: { x: 0, y: -0.1, s: 1, rx: 0.62, ry: 0, rz: -0.34, o: 1 }, dn: HIDE_DN, gar: 1 },
  s1:   { sh: { x: 0.3, y: 0.2, s: 1.05, rx: 1.75, ry: 1.6, rz: -0.95, o: 1 }, dn: HIDE_DN, gar: 0 },
  s2:   { sh: { x: 0.12, y: 0.02, s: 1.1, rx: 0.25, ry: 3.4, rz: 0.55, o: 1 }, dn: HIDE_DN, gar: 0 },
  s3:   { sh: { x: -0.32, y: 0.0, s: 1.05, rx: -2.3, ry: 4.6, rz: 0.8, o: 1 }, dn: HIDE_DN, gar: 0 },
  s4:   { sh: { x: 0.0, y: 0.22, s: 0.95, rx: 1.2, ry: 6.3, rz: -1.35, o: 1 }, dn: HIDE_DN, gar: 0 },
  s5:   { sh: { x: 0.36, y: 0.12, s: 1.0, rx: 2.4, ry: 7.4, rz: -0.6, o: 1 }, dn: HIDE_DN, gar: 0 },
  spit: { sh: HIDE_SH, dn: { x: 0, y: -0.02, s: 1, rx: 0.12, ry: 0, rz: 0, o: 1 }, gar: 0 },
  menu: { sh: HIDE_SH, dn: { x: 0, y: 1.9, s: 0.6, rx: 0.3, ry: 0, rz: 0, o: 0 }, gar: 0 },
};
const KEYS = ['x', 'y', 's', 'rx', 'ry', 'rz', 'o'];
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ---------------- main ---------------- */
export async function createScene(canvasEl, onProgress = () => {}) {
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 11);

  const key = new THREE.DirectionalLight('#fff1dd', 2.4); key.position.set(4, 6, 7); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffb070', 2.2); rim.position.set(-6, 3, -5); scene.add(rim);
  const hemi = new THREE.HemisphereLight('#fff4e0', '#6a2a10', 0.7); scene.add(hemi);
  const fire = new THREE.PointLight('#ff6a1a', 0, 14, 1.2); fire.position.set(0, 0.5, -3); scene.add(fire);
  const fire2 = new THREE.PointLight('#ff8a2a', 0, 10, 1.4); fire2.position.set(2.5, -1, 1.5); scene.add(fire2);

  onProgress(0.15);
  buildMaterials();
  CHUNK_GEOS = Array.from({ length: 7 }, (_, i) => chunkGeometry(i + 1));
  onProgress(0.35);
  const shawarma = buildShawarma();
  onProgress(0.6);
  const doner = buildDoner();
  const garnish = buildGarnish();
  onProgress(0.8);

  // wrappers so scroll pose, mouse tilt and idle motion stack cleanly
  const shPivot = new THREE.Group(); shPivot.add(shawarma); scene.add(shPivot);
  const dnPivot = new THREE.Group(); dnPivot.add(doner); scene.add(dnPivot);
  scene.add(garnish);

  // warm up shaders
  renderer.compile(scene, camera);
  onProgress(1);

  /* ---- layout / scroll anchors ---- */
  let vw = 1, vh = 1, halfH = 1, halfW = 1, mobile = false;
  const anchors = [];
  function measure() {
    vw = window.innerWidth; vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    halfW = halfH * camera.aspect;
    mobile = camera.aspect < 0.9;
    anchors.length = 0;
    document.querySelectorAll('[data-stop]').forEach((el) => {
      const id = el.dataset.stop;
      if (!STOPS[id]) return;
      const r = el.getBoundingClientRect();
      const top = r.top + window.scrollY;
      const a = id === 'hero' ? 0 : top + r.height / 2 - vh / 2;
      anchors.push({ id, a });
    });
    anchors.sort((p, q) => p.a - q.a);
  }
  measure();
  window.addEventListener('resize', measure);

  const target = { sh: {}, dn: {}, gar: 1 };
  const cur = { sh: { ...STOPS.hero.sh }, dn: { ...HIDE_DN }, gar: 1 };
  function sample(scroll) {
    let i = 0;
    while (i < anchors.length - 1 && scroll > anchors[i + 1].a) i++;
    const A = STOPS[anchors[i].id];
    const B = STOPS[(anchors[i + 1] || anchors[i]).id];
    const span = anchors[i + 1] ? anchors[i + 1].a - anchors[i].a : 1;
    const t = anchors[i + 1] ? easeIO(THREE.MathUtils.clamp((scroll - anchors[i].a) / span, 0, 1)) : 0;
    for (const k of KEYS) {
      target.sh[k] = lerp(A.sh[k], B.sh[k], t);
      target.dn[k] = lerp(A.dn[k], B.dn[k], t);
    }
    target.gar = lerp(A.gar, B.gar, t);
  }

  /* ---- input ---- */
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / vw) * 2 - 1;
    mouse.y = (e.clientY / vh) * 2 - 1;
  });

  const api = { intro: 0, visible: true };

  /* ---- loop ---- */
  const clock = new THREE.Clock();
  let raf;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const scroll = window.scrollY;
    sample(scroll);
    const damp = api._snap ? 1 : 1 - Math.exp(-dt * 5.5);
    for (const k of KEYS) {
      cur.sh[k] = lerp(cur.sh[k], target.sh[k], damp);
      cur.dn[k] = lerp(cur.dn[k], target.dn[k], damp);
    }
    cur.gar = lerp(cur.gar, target.gar, damp);
    mouse.sx = lerp(mouse.sx, mouse.x, 1 - Math.exp(-dt * 3));
    mouse.sy = lerp(mouse.sy, mouse.y, 1 - Math.exp(-dt * 3));

    const fit = mobile ? Math.min(1, camera.aspect * 1.25) : 1;
    const xs = mobile ? 0.45 : 1;
    const intro = api.intro;
    const ie = 1 - Math.pow(1 - intro, 3);

    // shawarma
    const S = cur.sh;
    const shVis = S.s * S.o > 0.02 && intro > 0;
    shPivot.visible = shVis;
    if (shVis) {
      shPivot.position.set(S.x * halfW * xs, S.y * halfH + (1 - ie) * halfH * 2.2 + Math.sin(t * 1.2) * 0.05, 0);
      shPivot.scale.setScalar(S.s * fit * (0.4 + 0.6 * ie));
      shPivot.rotation.set(S.rx + mouse.sy * 0.18, S.ry + (1 - ie) * 5 + Math.sin(t * 0.6) * 0.12 + mouse.sx * 0.35, S.rz + Math.sin(t * 0.8) * 0.04);
    }

    // doner
    const D = cur.dn;
    const dnVis = D.s * D.o > 0.02;
    dnPivot.visible = dnVis;
    if (dnVis) {
      dnPivot.position.set(D.x * halfW, D.y * halfH, 0);
      dnPivot.scale.setScalar(D.s * fit * 0.85);
      dnPivot.rotation.set(D.rx + mouse.sy * 0.08, mouse.sx * 0.15, D.rz);
      doner.userData.spin.rotation.y += dt * 0.55;
    }
    const heat = THREE.MathUtils.clamp(D.o, 0, 1);
    fire.intensity = heat * (18 + Math.sin(t * 7) * 2 + Math.sin(t * 13.3) * 1.5);
    fire2.intensity = heat * 4;
    rim.color.setHSL(0.07, 1, 0.65 + 0.1 * heat);

    // garnish follows the hero section as it scrolls away
    const gar = cur.gar * ie;
    garnish.visible = gar > 0.02;
    if (garnish.visible) {
      const lift = (scroll / vh) * halfH * 2;
      for (const m of garnish.userData.items) {
        const u = m.userData;
        m.position.set(u.nx * halfW * (mobile ? 0.95 : 1), u.ny * halfH + lift * (1 + u.z * 0.12) + Math.sin(t * 0.9 + u.phase) * 0.08 + (1 - ie) * -halfH, u.z);
        m.rotation.x += u.spin.x * dt; m.rotation.y += u.spin.y * dt; m.rotation.z += u.spin.z * dt;
        m.scale.copy(u.base).multiplyScalar(Math.max(0.001, gar));
      }
      garnish.position.set(mouse.sx * -0.15, mouse.sy * 0.1, 0);
    }

    if (shVis || dnVis || garnish.visible) renderer.render(scene, camera);
    else renderer.clear();
  }
  frame();

  api.measure = measure;
  api.debug = { camera, shPivot, dnPivot, scene };
  // render one fully-settled frame (useful for screenshots in throttled tabs)
  api.snap = () => { api._snap = true; cancelAnimationFrame(raf); frame(); api._snap = false; };
  api.stop = () => cancelAnimationFrame(raf);
  return api;
}
