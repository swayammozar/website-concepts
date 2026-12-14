// 3D pieces: the Billionhair crest in polished gold on black lacquer, and the membership card.
import * as THREE from 'three';
import { LEAF, leaves, stemArc, CROWN, CROWN_BALLS, glyphCmds, scallopR } from './crestgeo.js';
import { crestSVG } from './crest2d.js';

let ANISO = 4;
export const setAniso = (a) => { ANISO = a; };

export const gold = () => new THREE.MeshPhysicalMaterial({ color: '#ffd668', metalness: 1, roughness: 0.26, envMapIntensity: 2.6, emissive: '#6b4a0c', emissiveIntensity: 0.32 });
const lacquer = () => new THREE.MeshPhysicalMaterial({ color: '#0c0a07', metalness: 0.15, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.9 });

/* ---------- crest ---------- */
export function makeCrest() {
  const g = new THREE.Group(), G = gold();
  const T = 0.1; // disc thickness

  // scalloped lacquer disc
  const disc = new THREE.Shape(), n = 336;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, r = scallopR(a); i ? disc.lineTo(r * Math.cos(a), r * Math.sin(a)) : disc.moveTo(r, 0); }
  const dg = new THREE.ExtrudeGeometry(disc, { depth: T, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 4, curveSegments: 4 });
  dg.translate(0, 0, -T / 2);
  g.add(new THREE.Mesh(dg, lacquer()));
  const z0 = T / 2 + 0.025; // front face

  // fine gold ring just inside the scallops
  const rp = [];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, r = scallopR(a) * 0.965; rp.push(new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), z0 + 0.004)); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp, true), 400, 0.009, 6, true), G));

  // laurel: instanced extruded leaves + stems
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0); leaf.quadraticCurveTo(LEAF.W, LEAF.L / 2, 0, LEAF.L); leaf.quadraticCurveTo(-LEAF.W, LEAF.L / 2, 0, 0);
  const lg = new THREE.ExtrudeGeometry(leaf, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.009, bevelSegments: 3, curveSegments: 10 });
  const L = leaves(), inst = new THREE.InstancedMesh(lg, G, L.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  L.forEach((l, i) => {
    q.setFromEuler(e.set(0, 0, l.ang));
    m.compose(new THREE.Vector3(l.x, l.y, z0 + 0.012), q, new THREE.Vector3(l.s, l.s, 1));
    inst.setMatrixAt(i, m);
  });
  g.add(inst);
  for (const sx of [1, -1]) {
    const pts = stemArc().map(([x, y]) => new THREE.Vector3(x * sx, y, z0 + 0.012));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.012, 6), G));
  }

  // crown
  const cs = new THREE.Shape(CROWN.map(([x, y]) => new THREE.Vector2(x, y)));
  const cg = new THREE.ExtrudeGeometry(cs, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.01, bevelSegments: 3 });
  const crown = new THREE.Mesh(cg, G); crown.position.z = z0 + 0.012; g.add(crown);
  for (const [x, y] of CROWN_BALLS) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 12), G); b.position.set(x, y, z0 + 0.03); g.add(b); }

  // script B from the glyph outline
  const sp = new THREE.ShapePath();
  for (const c of glyphCmds()) {
    if (c[0] === 'M') sp.moveTo(c[1], c[2]);
    else if (c[0] === 'L') sp.lineTo(c[1], c[2]);
    else if (c[0] === 'Q') sp.quadraticCurveTo(c[1], c[2], c[3], c[4]);
    else if (c[0] === 'C') sp.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
  }
  const bg = new THREE.ExtrudeGeometry(sp.toShapes(false), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.0055, bevelSegments: 3, curveSegments: 8 });
  const B = new THREE.Mesh(bg, G); B.position.z = z0 + 0.01; g.add(B);

  g.userData.radius = 1;
  return g;
}

/* ---------- gold sparkle sprite ---------- */
export function sparkTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.25, 'rgba(255,205,90,.75)'); gr.addColorStop(1, 'rgba(255,190,60,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = 'rgba(255,240,200,.8)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(32, 4); x.lineTo(32, 60); x.moveTo(4, 32); x.lineTo(60, 32); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- membership card ---------- */
const CW = 3.37, CH = 2.125, CR = 0.14;
function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function faceGeo(w, h, r) {
  const g = new THREE.ShapeGeometry(roundRect(w, h, r), 12), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h);
  return g;
}
function svgImage(svg) {
  return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
}
function canvasPair(W, H) {
  const a = document.createElement('canvas'), b = document.createElement('canvas');
  a.width = b.width = W; a.height = b.height = H;
  return [a, a.getContext('2d'), b, b.getContext('2d')];
}
const GOLD_GRAD = (x, y0, y1) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#FFE9A6'); g.addColorStop(0.5, '#F1C24B'); g.addColorStop(1, '#B78A2E'); return g; };

// colour map + metalness map: anything drawn in gold is also drawn white on the metal map
function drawGold(x, m, fn) { x.save(); m.save(); fn(x, true); fn(m, false); x.restore(); m.restore(); }

export async function makeCard() {
  const W = 2048, H = Math.round(W * CH / CW);
  const crest = await svgImage(crestSVG({ disc: false })), crestW = await svgImage(crestSVG({ disc: false, gold: ['#fff', '#fff', '#fff'] }));
  const bgFill = (x) => {
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#16120c'); g.addColorStop(0.55, '#0a0806'); g.addColorStop(1, '#14100a');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
  };
  const guilloche = (x, col) => {
    x.strokeStyle = col; x.lineWidth = 1.4;
    for (let k = 0; k < 26; k++) {
      x.beginPath();
      for (let i = 0; i <= 220; i++) { const u = i / 220, px = u * W, py = H * 0.62 + Math.sin(u * 9 + k * 0.24) * 80 + Math.sin(u * 23 + k) * 14 + (k - 13) * 9; i ? x.lineTo(px, py) : x.moveTo(px, py); }
      x.stroke();
    }
  };

  // front
  const [fc, fx, fm, mx] = canvasPair(W, H);
  bgFill(fx); mx.fillStyle = '#000'; mx.fillRect(0, 0, W, H);
  drawGold(fx, mx, (x, col) => { x.globalAlpha = 0.16; guilloche(x, col ? '#F1C24B' : '#888'); });
  const mono = (x, col) => {
    x.globalAlpha = 1;
    const im = col ? crest : crestW; if (im) x.drawImage(im, 120, 150, 380, 380);
    x.fillStyle = col ? GOLD_GRAD(x, 170, 330) : '#fff';
    x.font = '700 150px "Cormorant Garamond", Georgia, serif'; x.textBaseline = 'alphabetic';
    x.letterSpacing = '14px'; x.fillText('BILLIONHAIR', 560, 340);
    x.font = '500 46px Jost, sans-serif'; x.letterSpacing = '22px'; x.fillText('UNISEX SALON', 566, 420);
    x.font = '400 150px "Great Vibes", cursive'; x.letterSpacing = '0px'; x.fillText('Member', 130, 870);
    x.font = '500 50px Jost, sans-serif'; x.letterSpacing = '12px';
    x.fillText('MEMBERSHIP  ·  ₹499 / YEAR', 136, 1110);
    x.textAlign = 'right'; x.fillText('ACADEMY · HAIR · NAILS · SKIN', W - 130, 1110);
    x.lineWidth = 3; x.strokeStyle = col ? '#C9993A' : '#fff'; x.strokeRect(60, 60, W - 120, H - 120);
  };
  drawGold(fx, mx, mono);

  // back
  const [bc, bx, bm, bmx] = canvasPair(W, H);
  bgFill(bx); bmx.fillStyle = '#000'; bmx.fillRect(0, 0, W, H);
  bx.fillStyle = '#050403'; bx.fillRect(0, 140, W, 220);
  bmx.fillStyle = '#333'; bmx.fillRect(0, 140, W, 220);
  drawGold(bx, bmx, (x, col) => {
    x.fillStyle = col ? GOLD_GRAD(x, 470, 1100) : '#fff';
    x.font = '600 74px "Cormorant Garamond", Georgia, serif'; x.letterSpacing = '6px';
    x.fillText('Offers valid for members', 140, 520);
    x.font = '400 50px Jost, sans-serif'; x.letterSpacing = '3px';
    x.fillText('Balayage   ₹3,999 for members', 140, 650);
    x.globalAlpha = col ? 0.7 : 0.5; x.fillText('₹4,399 for non-members', 140, 726); x.globalAlpha = 1;
    x.fillText('Membership ₹499, annually', 140, 830);
    x.font = '500 40px Jost, sans-serif'; x.letterSpacing = '10px';
    x.fillText('@BILLIONHAIRSALONS', 140, 1110);
    const im = col ? crest : crestW; if (im) { x.globalAlpha = col ? 0.9 : 1; x.drawImage(im, W - 560, 440, 420, 420); }
  });

  const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t; };
  const faceMat = (c, m) => { const t = tex(c); return new THREE.MeshPhysicalMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.62, metalnessMap: tex(m, false), metalness: 1, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: 1.8 }); };

  const g = new THREE.Group(), D = 0.03;
  const body = new THREE.ExtrudeGeometry(roundRect(CW - 0.012, CH - 0.012, CR), { depth: D, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 12 });
  body.translate(0, 0, -D / 2);
  g.add(new THREE.Mesh(body, new THREE.MeshPhysicalMaterial({ color: '#b98d34', metalness: 1, roughness: 0.3 })));
  const front = new THREE.Mesh(faceGeo(CW, CH, CR), faceMat(fc, fm)); front.position.z = D / 2 + 0.0075;
  const back = new THREE.Mesh(faceGeo(CW, CH, CR), faceMat(bc, bm)); back.position.z = -D / 2 - 0.0075; back.rotation.y = Math.PI;
  g.add(front, back);
  g.userData.width = CW;
  return g;
}
