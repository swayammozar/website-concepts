// Procedural medicine packs with printed canvas labels.
import * as THREE from 'three';
const lerp = THREE.MathUtils.lerp;
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';

const F = "Inter, 'Segoe UI', Arial, sans-serif";
let ANISO = 8;
export const setAniso = (n) => { ANISO = n; };

/* ---------------- canvas helpers ---------------- */
function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function tex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO;
  return t;
}
const col = (hex) => new THREE.Color(hex);
function shade(hex, amt) {
  const c = col(hex);
  const hsl = {}; c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, THREE.MathUtils.clamp(hsl.l + amt, 0, 1));
  return '#' + c.getHexString();
}
const isLight = (hex) => { const c = col(hex); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.62; };
function font(ctx, weight, size) { ctx.font = `${weight} ${size}px ${F}`; }
function fit(ctx, text, maxW, size, weight = 800) {
  let s = size;
  font(ctx, weight, s);
  while (ctx.measureText(text).width > maxW && s > 8) { s -= 2; font(ctx, weight, s); }
  return s;
}
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function rng(seed) {
  let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function barcode(ctx, x, y, w, h, seed) {
  const r = rng(seed);
  ctx.fillStyle = '#fff'; ctx.fillRect(x - 8, y - 8, w + 16, h + 34);
  ctx.fillStyle = '#111';
  let px = x;
  while (px < x + w) { const bw = 1 + Math.floor(r() * 4); if (r() > 0.45) ctx.fillRect(px, y, bw, h); px += bw + 1; }
  font(ctx, 500, 16);
  ctx.textAlign = 'center';
  ctx.fillText('8 901234 ' + Math.floor(100000 + r() * 899999), x + w / 2, y + h + 20);
  ctx.textAlign = 'left';
}
function makerMark(ctx, x, y, s, p, onDark) {
  ctx.fillStyle = onDark ? '#fff' : p.c1;
  ctx.beginPath(); ctx.arc(x + s * 0.5, y + s * 0.5, s * 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = onDark ? p.c1 : '#fff';
  font(ctx, 900, s * 0.62);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(p.maker[0], x + s * 0.5, y + s * 0.54);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = onDark ? '#fff' : '#333';
  font(ctx, 700, s * 0.5);
  ctx.fillText(p.maker, x + s * 1.25, y + s * 0.7);
}
function rxBadge(ctx, x, y, s) {
  ctx.fillStyle = '#C62828';
  rrect(ctx, x, y, s * 1.6, s, s * 0.14); ctx.fill();
  ctx.fillStyle = '#fff'; font(ctx, 900, s * 0.62);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Rx', x + s * 0.8, y + s * 0.55);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}
function swoosh(ctx, x, y, w, h, p, k = 0.62) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = p.c2;
  ctx.beginPath();
  ctx.moveTo(x, y + h * (k + 0.04));
  ctx.bezierCurveTo(x + w * 0.35, y + h * (k - 0.12), x + w * 0.65, y + h * (k + 0.16), x + w, y + h * (k - 0.06));
  ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.fill();
  ctx.fillStyle = p.c1;
  ctx.beginPath();
  ctx.moveTo(x, y + h * (k + 0.09));
  ctx.bezierCurveTo(x + w * 0.35, y + h * (k - 0.06), x + w * 0.65, y + h * (k + 0.22), x + w, y + h * (k + 0));
  ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.fill();
  ctx.restore();
}
// "Paracetamol 650" + "650 mg" -> don't repeat the number
const titleOf = (p) => (p.strength && p.name.includes(p.strength.split(' ')[0]) ? p.name : p.name + '  ' + p.strength);
const mrpText = (p) => `M.R.P. ₹${p.mrp.toFixed(2)} incl. of all taxes`;

/** The main printed panel used on every pack. */
function drawFront(ctx, x, y, w, h, p, o = {}) {
  const bg = o.bg || '#FBFBF7';
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  const dark = !isLight(bg);
  const u = Math.min(w, h * 1.25);
  const pad = u * 0.07;
  makerMark(ctx, x + pad, y + pad, u * 0.075, p, dark);
  if (p.rx) rxBadge(ctx, x + w - pad - u * 0.12, y + pad, u * 0.075);
  // name
  const ink = dark ? '#fff' : '#17201C';
  ctx.fillStyle = ink;
  const tw = (o.textW || w) - pad * 2;
  const ns = fit(ctx, p.name, tw, u * 0.15, 800);
  const ny = y + pad + u * 0.1 + ns;
  ctx.fillText(p.name, x + pad, ny);
  ctx.fillStyle = dark ? p.c2 : p.c1;
  fit(ctx, p.strength, tw, u * 0.085, 800);
  ctx.fillText(p.strength, x + pad, ny + u * 0.105);
  ctx.fillStyle = dark ? 'rgba(255,255,255,.8)' : '#5A615E';
  fit(ctx, p.generic, tw, u * 0.042, 500);
  ctx.fillText(p.generic, x + pad, ny + u * 0.175);
  // colour band
  const k = o.k ?? 0.6;
  swoosh(ctx, x, y, w, h, p, k);
  // pack size on band
  ctx.fillStyle = isLight(p.c1) ? '#17201C' : '#fff';
  fit(ctx, p.pack, w * 0.6, u * 0.055, 700);
  ctx.fillText(p.pack, x + pad, y + h - pad - (p.rx ? u * 0.07 : 0));
  if (p.rx) {
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.fillRect(x, y + h - u * 0.085, w, u * 0.085);
    ctx.fillStyle = '#fff';
    fit(ctx, 'SCHEDULE H PRESCRIPTION DRUG – CAUTION: Not to be sold by retail without the prescription of a Registered Medical Practitioner.', w - pad * 2, u * 0.024, 600);
    ctx.fillText('SCHEDULE H PRESCRIPTION DRUG – CAUTION: Not to be sold by retail without the prescription of a Registered Medical Practitioner.', x + pad, y + h - u * 0.032);
  }
}

function drawBackInfo(ctx, x, y, w, h, p, o = {}) {
  ctx.fillStyle = o.bg || '#FBFBF7'; ctx.fillRect(x, y, w, h);
  const s = Math.max(12, Math.min(w, h) * 0.045);
  const pad = s * 1.4;
  ctx.fillStyle = p.c1; ctx.fillRect(x, y, w, s * 0.5);
  ctx.fillStyle = '#222'; font(ctx, 800, s * 1.2);
  ctx.fillText(p.name, x + pad, y + pad + s * 1.2);
  font(ctx, 500, s * 0.85); ctx.fillStyle = '#444';
  const lines = [
    'Composition: ' + p.generic + (p.strength ? ' ' + p.strength : ''),
    'Dosage: As directed by the physician.',
    'Store below 25°C in a dry place. Protect from light.',
    'Keep out of reach of children.',
    'Mfd. by: ' + p.maker + ', Plot 14, MIDC, Taloja, Maharashtra.',
    'B.No. ' + p.id.toUpperCase().slice(0, 4) + '24' + String(p.mrp).slice(-2) + '   Mfg. 06/2026   Exp. 05/2028',
    mrpText(p),
  ];
  let ly = y + pad + s * 2.8;
  for (const l of lines) {
    if (ly > y + h - s * 5) break;
    ctx.fillText(l.length > 70 ? l.slice(0, 68) + '…' : l, x + pad, ly);
    ly += s * 1.35;
  }
  barcode(ctx, x + w - pad - s * 9, y + h - pad - s * 4, s * 9, s * 2.6, p.id);
}

/* ---------------- materials ---------------- */
const printedMat = (map, o = {}) => new THREE.MeshPhysicalMaterial({ map, roughness: o.roughness ?? 0.42, metalness: o.metalness ?? 0, clearcoat: o.clearcoat ?? 0.35, clearcoatRoughness: 0.3 });
const plastic = (hex, rough = 0.38) => new THREE.MeshPhysicalMaterial({ color: hex, roughness: rough, clearcoat: 0.25, clearcoatRoughness: 0.4 });
export function glassMat(tint, { transmission = false } = {}) {
  if (transmission) {
    return new THREE.MeshPhysicalMaterial({
      color: tint, transmission: 1, roughness: 0.08, ior: 1.5, thickness: 0.35,
      attenuationColor: shade(tint, -0.15), attenuationDistance: 0.55, clearcoat: 1, clearcoatRoughness: 0.05,
      specularIntensity: 1, side: THREE.DoubleSide,
    });
  }
  // cheap "glass" for packshots on a transparent background
  return new THREE.MeshPhysicalMaterial({ color: shade(tint, 0.06), roughness: 0.06, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1, reflectivity: 0.9 });
}

/* ---------------- pills ---------------- */
export function capsuleGeometry(a = '#C8312B', b = '#F4E3B5', r = 0.09, len = 0.2) {
  const g = new THREE.CapsuleGeometry(r, len, 8, 20);
  const pos = g.attributes.position;
  const ca = col(a), cb = col(b);
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const c = pos.getY(i) > 0.004 ? ca : cb;
    // tiny overlap ring where the two halves meet
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}
export const pillMat = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.15 });
export function tabletGeometry(r = 0.1) {
  const g = new THREE.SphereGeometry(r, 28, 14);
  g.scale(1, 0.36, 1);
  return g;
}
export const tabletMat = (hex = '#F7F5EF') => new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.72, sheen: 0.4, sheenColor: '#ffffff' });

/* ---------------- carton ---------------- */
function cartonDims(p) {
  if (p.type === 'device') return p.big ? [1.65, 1.3, 0.72] : [1.25, 1.0, 0.42];
  if (p.id === 'glucostrip' || p.id === 'ors') return [0.95, 1.25, 0.42];
  if (p.id === 'plasters') return [1.3, 0.95, 0.38];
  return [1.35, 0.8, 0.36];
}
function deviceArt(ctx, x, y, w, h, p) {
  // a simple drawn product picture on the box front
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#E7ECEF');
  ctx.fillStyle = g;
  if (p.id === 'thermo') {
    ctx.rotate(-0.5); ctx.translate(-w * 0.1, h * 0.35);
    rrect(ctx, 0, 0, w * 0.95, h * 0.2, h * 0.1); ctx.fill();
    ctx.strokeStyle = '#B8C4CC'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#C9D7DE'; rrect(ctx, w * 0.12, h * 0.045, w * 0.34, h * 0.11, 6); ctx.fill();
    ctx.fillStyle = '#26323A'; font(ctx, 700, h * 0.09); ctx.fillText('98.6°F', w * 0.14, h * 0.135);
    ctx.fillStyle = p.c1; ctx.beginPath(); ctx.arc(w * 0.62, h * 0.1, h * 0.04, 0, 7); ctx.fill();
    ctx.fillStyle = '#AEB8BF'; rrect(ctx, w * 0.85, h * 0.07, w * 0.14, h * 0.06, h * 0.03); ctx.fill();
  } else if (p.id === 'oximeter') {
    ctx.translate(w * 0.18, h * 0.1);
    rrect(ctx, 0, 0, w * 0.64, h * 0.78, h * 0.22); ctx.fill();
    ctx.strokeStyle = '#B8C4CC'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#0F1417'; rrect(ctx, w * 0.1, h * 0.14, w * 0.44, h * 0.3, 10); ctx.fill();
    ctx.fillStyle = p.c2; font(ctx, 800, h * 0.13); ctx.fillText('98', w * 0.14, h * 0.32);
    ctx.fillStyle = '#FFCA28'; font(ctx, 800, h * 0.09); ctx.fillText('72', w * 0.38, h * 0.32);
    ctx.fillStyle = '#7FD3E0'; font(ctx, 600, h * 0.04); ctx.fillText('SpO₂%   PR bpm', w * 0.13, h * 0.4);
    ctx.fillStyle = p.c1; ctx.beginPath(); ctx.arc(w * 0.32, h * 0.58, h * 0.05, 0, 7); ctx.fill();
  } else {
    ctx.translate(w * 0.08, h * 0.08);
    rrect(ctx, 0, 0, w * 0.52, h * 0.78, h * 0.08); ctx.fill();
    ctx.strokeStyle = '#B8C4CC'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#B9C7B5'; rrect(ctx, w * 0.06, h * 0.07, w * 0.4, h * 0.38, 8); ctx.fill();
    ctx.fillStyle = '#1F2A22'; font(ctx, 800, h * 0.13); ctx.fillText('120', w * 0.16, h * 0.22);
    font(ctx, 800, h * 0.11); ctx.fillText('80', w * 0.22, h * 0.36);
    font(ctx, 700, h * 0.05); ctx.fillText('♥ 72', w * 0.07, h * 0.42);
    ctx.fillStyle = p.c1; ctx.beginPath(); ctx.arc(w * 0.26, h * 0.6, h * 0.07, 0, 7); ctx.fill();
    // cuff
    ctx.fillStyle = '#2B3A4A'; rrect(ctx, w * 0.56, h * 0.18, w * 0.34, h * 0.5, h * 0.06); ctx.fill();
    ctx.strokeStyle = '#90A4AE'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(w * 0.52, h * 0.4); ctx.bezierCurveTo(w * 0.6, h * 0.5, w * 0.55, h * 0.3, w * 0.62, h * 0.35); ctx.stroke();
  }
  ctx.restore();
}
function makeCarton(p) {
  const [w, h, d] = cartonDims(p);
  const R = 512 / Math.max(w, h);
  const W = Math.round(w * R * 2), H = Math.round(h * R * 2), D = Math.round(d * R * 2);
  const device = p.type === 'device';

  const [fc, fx] = cv(W, H);
  drawFront(fx, 0, 0, W, H, p, { k: device ? 0.76 : 0.6, bg: device ? '#F7F8F8' : undefined, textW: device ? W * 0.52 : W });
  if (device) deviceArt(fx, W * 0.5, H * 0.2, W * 0.46, H * 0.56, p);
  const [bc, bx] = cv(W, H); drawBackInfo(bx, 0, 0, W, H, p);

  const [sc, sx] = cv(D, H);
  sx.fillStyle = p.c1; sx.fillRect(0, 0, D, H);
  sx.fillStyle = p.c2; sx.fillRect(0, H * 0.8, D, H * 0.2);
  sx.save(); sx.translate(D * 0.62, H * 0.08); sx.rotate(Math.PI / 2);
  sx.fillStyle = isLight(p.c1) ? '#17201C' : '#fff';
  fit(sx, titleOf(p), H * 0.68, D * 0.36, 800);
  sx.fillText(titleOf(p), 0, 0);
  sx.restore();
  const [tc, tx] = cv(W, D);
  tx.fillStyle = p.c1; tx.fillRect(0, 0, W, D);
  tx.fillStyle = 'rgba(255,255,255,.85)'; fit(tx, p.name, W * 0.8, D * 0.32, 800);
  tx.fillText(p.name, D * 0.25, D * 0.62);
  tx.strokeStyle = 'rgba(0,0,0,.18)'; tx.lineWidth = 2;
  tx.beginPath(); tx.moveTo(0, D * 0.12); tx.lineTo(W, D * 0.12); tx.stroke();

  const card = { roughness: 0.55, clearcoat: 0.5 };
  const mats = [
    printedMat(tex(sc), card), printedMat(tex(sc), card),
    printedMat(tex(tc), card), printedMat(tex(tc), card),
    printedMat(tex(fc), card), printedMat(tex(bc), card),
  ];
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.012), mats);
  m.castShadow = true;
  m.position.y = h / 2;
  const g = new THREE.Group(); g.add(m);
  return g;
}

/* ---------------- blister strip ---------------- */
export function makeStrip(p, o = {}) {
  const cols = 5, rows = p.pack.match(/10/) ? 2 : 3;
  const isCap = /capsule/i.test(p.pack) || !!p.capsule;
  const W = 2.0, H = rows === 2 ? 0.86 : 1.18, T = 0.018;
  const RES = 512;
  const cw = RES * 2, ch = Math.round(RES * 2 * H / W);
  // foil print (front)
  const [fc, f] = cv(cw, ch);
  const g = f.createLinearGradient(0, 0, cw, ch);
  g.addColorStop(0, '#E6E8EA'); g.addColorStop(0.5, '#C9CDD1'); g.addColorStop(1, '#E2E4E6');
  f.fillStyle = g; f.fillRect(0, 0, cw, ch);
  f.fillStyle = p.c1;
  f.fillRect(0, 0, cw, ch * 0.13);
  const head = titleOf(p).toUpperCase();
  f.fillStyle = '#fff'; fit(f, head, cw * 0.8, ch * 0.085, 800);
  f.fillText(head, cw * 0.04, ch * 0.095);
  if (p.rx) rxBadge(f, cw * 0.88, ch * 0.02, ch * 0.09);
  // perforations
  f.strokeStyle = 'rgba(80,88,96,.55)'; f.lineWidth = 2; f.setLineDash([6, 6]);
  for (let i = 1; i < cols; i++) { f.beginPath(); f.moveTo((cw * i) / cols, ch * 0.13); f.lineTo((cw * i) / cols, ch); f.stroke(); }
  f.setLineDash([]);
  f.fillStyle = shade(p.c1, -0.05);
  font(f, 700, ch * 0.04);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = (cw * (c + 0.5)) / cols, y = ch * 0.13 + ((ch * 0.87) * (r + 1)) / rows - ch * 0.03;
    f.textAlign = 'center'; f.fillText(p.name, x, y); f.textAlign = 'left';
  }
  f.fillStyle = '#4A5258'; font(f, 600, ch * 0.032);
  f.fillText(mrpText(p) + '   B.No. ' + p.id.toUpperCase().slice(0, 4) + '2406   Exp. 05/2028   ' + p.maker, cw * 0.04, ch * 0.985);

  // back foil
  const [bc, b] = cv(cw, ch);
  b.fillStyle = '#D9DCDF'; b.fillRect(0, 0, cw, ch);
  b.fillStyle = p.c1; font(b, 700, ch * 0.05);
  for (let y = ch * 0.1; y < ch; y += ch * 0.14) {
    b.fillText((p.name + ' ' + p.strength + ' · ' + p.maker + ' · ').repeat(4), (y * 0.7) % (cw * 0.2) - cw * 0.1, y);
  }

  const shape = new THREE.Shape();
  const r = 0.05, hw = W / 2, hh = H / 2;
  shape.moveTo(-hw + r, -hh); shape.lineTo(hw - r, -hh); shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r); shape.quadraticCurveTo(hw, hh, hw - r, hh); shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r); shape.lineTo(-hw, -hh + r); shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  const face = new THREE.ShapeGeometry(shape, 6);
  const uv = face.attributes.uv, ps = face.attributes.position;
  for (let i = 0; i < ps.count; i++) uv.setXY(i, (ps.getX(i) + hw) / W, (ps.getY(i) + hh) / H);
  const foil = { metalness: 0.75, roughness: 0.32, clearcoat: 0.3 };
  const front = new THREE.Mesh(face, printedMat(tex(fc), foil)); front.position.z = T / 2 + 0.0005;
  const back = new THREE.Mesh(face.clone(), printedMat(tex(bc), foil)); back.rotation.y = Math.PI; back.position.z = -T / 2 - 0.0005;
  const edge = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 6 }), new THREE.MeshStandardMaterial({ color: '#B8BDC2', metalness: 0.8, roughness: 0.35 }));
  edge.position.z = -T / 2;

  const grp = new THREE.Group();
  grp.add(edge, front, back);

  // blisters + pills
  const domeMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.28, roughness: 0.04, clearcoat: 1, specularIntensity: 1, depthWrite: false });
  const capGeo = capsuleGeometry(...(p.capsule || [p.c1, '#F4F1EA']), 0.075, 0.16);
  const tabGeo = tabletGeometry(0.095);
  const domeGeo = isCap ? new THREE.CapsuleGeometry(0.098, 0.17, 6, 18) : new THREE.SphereGeometry(0.13, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const pMat = isCap ? pillMat() : tabletMat(p.tablet || '#F6F4EE');
  for (let rr = 0; rr < rows; rr++) for (let c = 0; c < cols; c++) {
    const x = -hw + (W * (c + 0.5)) / cols;
    const y = -hh + H * 0.87 * ((rr + 0.5) / rows);
    const dome = new THREE.Mesh(domeGeo, domeMat);
    const pill = new THREE.Mesh(isCap ? capGeo : tabGeo, pMat);
    if (isCap) {
      dome.rotation.z = Math.PI / 2; dome.scale.set(1, 1, 0.55);
      pill.rotation.z = Math.PI / 2;
      dome.position.set(x, y, T / 2); pill.position.set(x, y, T / 2 + 0.06);
    } else {
      dome.rotation.x = Math.PI / 2; dome.scale.set(1, 0.42, 1);
      pill.rotation.x = Math.PI / 2;
      dome.position.set(x, y, T / 2); pill.position.set(x, y, T / 2 + 0.03);
    }
    dome.renderOrder = 2;
    grp.add(pill, dome);
  }
  if (o.raw) return grp;
  // stand it up leaning back a little
  const holder = new THREE.Group();
  grp.rotation.x = -0.22;
  grp.position.y = H / 2 + 0.02;
  holder.add(grp);
  return holder;
}

/* ---------------- wrap label (bottles, tubes, jars) ---------------- */
function wrapLabelCanvas(p, aspect, o = {}) {
  // aspect = label circumference / label height
  const H = 640, W = Math.round(H * aspect);
  const [c, x] = cv(W, H);
  const bg = o.bg || '#FBFBF7';
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  const fw = Math.min(W * 0.46, H * 1.05);
  drawFront(x, (W - fw) / 2, 0, fw, H, p, { bg, k: o.k ?? 0.62 });
  // side panels
  const sw = (W - fw) / 2;
  drawBackInfo(x, 0, 0, sw, H, p, { bg });
  x.fillStyle = bg; x.fillRect(W - sw, 0, sw, H);
  swoosh(x, W - sw, 0, sw, H, p, o.k ?? 0.62);
  x.fillStyle = '#333'; font(x, 600, H * 0.04);
  x.fillText(mrpText(p), W - sw + 24, H * 0.12);
  x.fillText('Net qty: ' + p.pack, W - sw + 24, H * 0.19);
  barcode(x, W - sw + 24, H * 0.26, Math.min(sw * 0.6, 220), H * 0.11, p.id);
  return c;
}
function wrapCylinder(r, h, arc, canvas) {
  const g = new THREE.CylinderGeometry(r, r, h, 96, 1, true, -arc / 2, arc);
  const m = new THREE.Mesh(g, printedMat(tex(canvas), { roughness: 0.45, clearcoat: 0.6 }));
  return m;
}
function ridgedCap(r, h, hex, ridges = 60) {
  const g = new THREE.CylinderGeometry(r, r, h, ridges * 4, 1, false);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const rr = Math.hypot(x, z);
    if (rr > r * 0.98) {
      const a = Math.atan2(z, x);
      const k = 1 + 0.012 * Math.sign(Math.sin(a * ridges));
      pos.setX(i, x * k); pos.setZ(i, z * k);
    }
  }
  g.computeVertexNormals();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.97, r, 0.02, 64), plastic(hex, 0.45));
  top.position.y = h / 2 + 0.005;
  const m = new THREE.Mesh(g, plastic(hex, 0.45));
  const grp = new THREE.Group(); grp.add(m, top);
  return grp;
}
function lathe(points, seg = 96) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg);
}

/* ---------------- supplement bottle (HDPE) ---------------- */
function makeBottle(p) {
  const r = 0.5, h = 1.2;
  const body = new THREE.Mesh(lathe([[0, 0], [r - 0.06, 0], [r, 0.05], [r, h - 0.12], [r - 0.06, h - 0.02], [0.4, h + 0.03], [0.36, h + 0.06], [0.36, h + 0.14], [0, h + 0.14]]), plastic('#F6F6F2', 0.32));
  const label = wrapCylinder(r + 0.004, h * 0.72, Math.PI * 2 * 0.94, wrapLabelCanvas(p, (2 * Math.PI * r * 0.94) / (h * 0.72), { k: 0.64 }));
  label.position.y = h * 0.47;
  const cap = ridgedCap(0.4, 0.36, p.capColor || p.c1);
  cap.position.y = h + 0.22;
  const g = new THREE.Group(); g.add(body, label, cap);
  return g;
}

/* ---------------- syrup / liquid bottle ---------------- */
function makeSyrup(p, o = {}) {
  const small = /15 ml/.test(p.pack);
  const big = /500 ml/.test(p.pack);
  const r = small ? 0.3 : big ? 0.52 : 0.44;
  const h = small ? 0.75 : big ? 1.55 : 1.25;
  const white = p.glass === 'white';
  const neck = r * 0.42;
  const pts = [[0, 0], [r - 0.05, 0], [r, 0.05], [r, h * 0.78], [r * 0.96, h * 0.84], [neck * 1.1, h * 0.95], [neck, h], [neck, h + 0.12], [neck * 1.12, h + 0.13], [neck * 1.12, h + 0.16], [0, h + 0.16]];
  const bodyMat = white ? plastic(p.bottle || '#F4F4F0', 0.3) : glassMat('#9C4E12', { transmission: !!o.transmission });
  const body = new THREE.Mesh(lathe(pts), bodyMat);
  const lh = h * 0.6;
  const label = wrapCylinder(r + 0.004, lh, Math.PI * 2 * 0.86, wrapLabelCanvas(p, (2 * Math.PI * r * 0.86) / lh, { k: 0.66 }));
  label.position.y = h * 0.43;
  const cap = ridgedCap(neck * 1.22, small ? 0.4 : 0.3, white ? p.c1 : '#F2F2EE', 50);
  cap.position.y = h + (small ? 0.3 : 0.22);
  const g = new THREE.Group(); g.add(body, label, cap);
  if (small) {
    // dropper tip
    const tip = new THREE.Mesh(new THREE.ConeGeometry(neck * 0.5, 0.25, 32), plastic('#ffffff', 0.3));
    tip.position.y = h + 0.62; g.add(tip);
  }
  return g;
}

/* ---------------- tube ---------------- */
function makeTube(p) {
  const big = /100 g/.test(p.pack);
  const r = big ? 0.32 : 0.27, L = big ? 1.75 : 1.45;
  const g = new THREE.CylinderGeometry(r, r, L, 96, 48, true, -Math.PI, Math.PI * 2);
  g.translate(0, L / 2, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), t = y / L;
    const s = THREE.MathUtils.smoothstep(t, 0.08, 1);
    pos.setX(i, pos.getX(i) * (1 + 0.62 * s));
    pos.setZ(i, pos.getZ(i) * (1 - 0.94 * Math.pow(s, 0.9)));
  }
  g.computeVertexNormals();
  // label: whole tube printed
  const H = 1024, W = Math.round(H * (2 * Math.PI * r) / L);
  const [c, x] = cv(W, H);
  const bg = p.c2 && isLight(p.c2) ? p.c2 : '#FAFAF7';
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  // front panel occupies middle; canvas is "upside down" relative to y since v=0 at bottom
  x.save();
  x.translate(W / 2, H / 2); x.rotate(-Math.PI / 2); x.translate(-H / 2, -W / 2);
  // now drawing in a W'=H, H'=W space: tube text runs along the tube length
  const fw = H * 0.8, fh = W * 0.42;
  drawFront(x, H * 0.1, (W - fh) / 2, fw, fh, p, { bg, k: 0.66 });
  x.fillStyle = '#555'; font(x, 500, W * 0.022);
  x.fillText(p.generic + ' · ' + mrpText(p), H * 0.12, (W - fh) / 2 - W * 0.04);
  x.restore();
  // crimp end band
  const tubeMat = printedMat(tex(c), { roughness: 0.3, clearcoat: 0.8 });
  const tube = new THREE.Mesh(g, tubeMat);
  const crimp = new THREE.Mesh(new RoundedBoxGeometry(r * 2 * 1.64, 0.14, 0.035, 2, 0.01), plastic(bg, 0.35));
  crimp.position.y = L + 0.04;
  // shoulder + cap
  const shoulder = new THREE.Mesh(lathe([[0, 0], [r * 0.5, 0], [r * 0.5, 0.04], [r, 0.14], [r, 0.16]], 64), plastic(bg, 0.3));
  shoulder.rotation.x = Math.PI; shoulder.position.y = 0.16;
  const cap = new THREE.Mesh(lathe([[0, 0], [r * 0.62, 0], [r * 0.66, 0.03], [r * 0.66, 0.32], [r * 0.6, 0.34], [0, 0.34]], 64), plastic(p.c1, 0.35));
  cap.position.y = -0.34;
  const grp = new THREE.Group();
  grp.add(tube, crimp, shoulder, cap);
  grp.position.y = 0.34;
  const holder = new THREE.Group(); holder.add(grp);
  return holder;
}

/* ---------------- jar ---------------- */
function makeJar(p) {
  const r = 0.55, h = 0.48;
  const body = new THREE.Mesh(lathe([[0, 0], [r - 0.06, 0], [r, 0.06], [r, h], [r * 0.92, h + 0.04], [0, h + 0.04]]), glassMat(p.c1));
  const label = wrapCylinder(r + 0.004, h * 0.7, Math.PI * 2 * 0.7, wrapLabelCanvas(p, (2 * Math.PI * r * 0.7) / (h * 0.7), { k: 0.7 }));
  label.position.y = h * 0.5;
  const cap = new THREE.Mesh(lathe([[0, 0], [r * 1.02, 0], [r * 1.04, 0.02], [r * 1.04, 0.2], [r, 0.24], [0, 0.24]]), plastic(p.c2 && !isLight(p.c2) ? p.c2 : '#1F6E43', 0.35));
  cap.position.y = h + 0.02;
  // printed lid sticker
  const [c, x] = cv(512, 512);
  x.fillStyle = p.c1; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill();
  x.fillStyle = '#fff'; fit(x, p.name, 400, 70, 800); x.textAlign = 'center'; x.fillText(p.name, 256, 270);
  font(x, 600, 36); x.fillText(p.pack, 256, 330);
  const lid = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 64), printedMat(tex(c)));
  lid.rotation.x = -Math.PI / 2; lid.position.y = h + 0.265;
  const g = new THREE.Group(); g.add(body, label, cap, lid);
  return g;
}

/** Build a pack for any product. Origin is at the base, centred. */
export function makePack(p, o = {}) {
  switch (p.type) {
    case 'strip': return makeStrip(p, o);
    case 'bottle': return makeBottle(p, o);
    case 'syrup': return makeSyrup(p, o);
    case 'tube': return makeTube(p, o);
    case 'jar': return makeJar(p, o);
    default: return makeCarton(p, o);
  }
}

/* ---------------- hero: amber prescription vial ---------------- */
export function makeHeroVial(store) {
  const r = 0.62, h = 1.75;
  const grp = new THREE.Group();
  const glass = glassMat('#E08A2C', { transmission: true });
  const body = new THREE.Mesh(lathe([[0, 0.0], [r - 0.08, 0], [r - 0.01, 0.04], [r, 0.12], [r, h], [r + 0.03, h + 0.02], [r + 0.03, h + 0.1], [r - 0.03, h + 0.12], [r - 0.04, h]], 128), glass);
  grp.add(body);

  // pharmacy label
  const lh = 1.05, arc = Math.PI * 0.92;
  const W = 1600, H = Math.round(W * lh / (r * arc));
  const [c, x] = cv(W, H);
  x.fillStyle = '#FDFCF8'; x.fillRect(0, 0, W, H);
  x.fillStyle = store.colors.brand; x.fillRect(0, 0, W, H * 0.2);
  const L = W * 0.07, MW = W * 0.86;
  x.fillStyle = '#fff'; fit(x, (store.name + ' ' + store.suffix).toUpperCase(), MW, H * 0.1, 800);
  x.fillText((store.name + ' ' + store.suffix).toUpperCase(), L, H * 0.135);
  x.fillStyle = '#1B1B1B'; font(x, 800, H * 0.07);
  x.fillText('Rx 04127', L, H * 0.32);
  x.fillStyle = '#666'; font(x, 500, H * 0.045);
  x.fillText('Dr. A. Mehta · 13/12/2026', L + W * 0.3, H * 0.32);
  x.fillStyle = '#111'; fit(x, 'Amoxicillin 500 mg', MW, H * 0.11, 800);
  x.fillText('Amoxicillin 500 mg', L, H * 0.48);
  x.fillStyle = '#333'; fit(x, 'Take 1 capsule three times a day', MW, H * 0.062, 600);
  x.fillText('Take 1 capsule three times a day', L, H * 0.6);
  x.fillText('after meals for 5 days.', L, H * 0.68);
  x.fillStyle = store.colors.brand; font(x, 700, H * 0.052);
  x.fillText('Qty 15 · Refills 0', L, H * 0.84);
  x.fillStyle = '#F2C94C'; x.fillRect(W * 0.58, H * 0.76, W * 0.35, H * 0.14);
  x.fillStyle = '#3B2F00'; fit(x, 'FINISH ALL', W * 0.3, H * 0.05, 800);
  x.fillText('FINISH ALL', W * 0.61, H * 0.82); fit(x, 'this medication', W * 0.3, H * 0.04, 600); x.fillText('this medication', W * 0.61, H * 0.875);
  const label = wrapCylinder(r + 0.006, lh, arc, c);
  label.position.y = h * 0.47;
  grp.add(label);

  // child-resistant cap
  const cap = new THREE.Group();
  const capBody = ridgedCap(r + 0.08, 0.46, '#F7F7F4', 90);
  capBody.position.y = 0.23;
  const [cc, cx] = cv(512, 512);
  cx.fillStyle = '#F4F4F0'; cx.fillRect(0, 0, 512, 512);
  cx.strokeStyle = '#D5D5CF'; cx.lineWidth = 10; cx.beginPath(); cx.arc(256, 256, 230, 0, 7); cx.stroke();
  cx.fillStyle = '#9A9A94'; font(cx, 800, 40); cx.textAlign = 'center';
  cx.fillText('PUSH DOWN & TURN', 256, 160);
  cx.beginPath(); cx.moveTo(150, 290); cx.arc(256, 290, 106, Math.PI, Math.PI * 1.9); cx.lineWidth = 12; cx.strokeStyle = '#9A9A94'; cx.stroke();
  cx.beginPath(); cx.moveTo(360, 250); cx.lineTo(385, 300); cx.lineTo(330, 300); cx.fill();
  const capTop = new THREE.Mesh(new THREE.CircleGeometry(r + 0.06, 96), printedMat(tex(cc), { roughness: 0.5, clearcoat: 0.2 }));
  capTop.rotation.x = -Math.PI / 2; capTop.position.y = 0.475;
  cap.add(capBody, capTop);
  cap.position.y = h + 0.02;
  grp.add(cap);

  // capsules inside
  const pillGeo = capsuleGeometry('#C8312B', '#F4E3B5', 0.1, 0.22);
  const pm = pillMat();
  const inner = [];
  const rnd = rng('vial');
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(pillGeo, pm);
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * (r - 0.2);
    m.position.set(Math.cos(a) * rr, 0.15 + (i / 16) * 1.25 + rnd() * 0.08, Math.sin(a) * rr);
    m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    grp.add(m); inner.push(m);
  }
  grp.userData = { cap, inner, height: h, radius: r };
  return grp;
}

/* soft contact shadow */
export function contactShadow(w = 2, d = 1.2, strength = 0.45) {
  const [c, x] = cv(256, 256);
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, `rgba(0,0,0,${strength})`); g.addColorStop(0.5, `rgba(0,0,0,${strength * 0.35})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.002;
  return m;
}

/* ---------------- delivery: kraft pharmacy bag ---------------- */
function kraft(W, H, seed, base = '#D6B288') {
  const [c, x] = cv(W, H);
  x.fillStyle = base; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(255,240,215,0.10)'); g.addColorStop(1, 'rgba(60,35,10,0.10)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = rng(seed);
  for (let i = 0; i < W * H / 90; i++) { // speckle
    x.fillStyle = r() < 0.5 ? `rgba(90,58,25,${0.05 + r() * 0.08})` : `rgba(255,236,205,${0.04 + r() * 0.07})`;
    x.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  x.lineWidth = 1;
  for (let i = 0; i < W * H / 900; i++) { // fibres
    const px = r() * W, py = r() * H, a = r() * Math.PI, l = 6 + r() * 22;
    x.strokeStyle = `rgba(${r() < 0.5 ? '95,62,28' : '240,215,175'},${0.06 + r() * 0.08})`;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  return [c, x];
}
function crossMark(x, cx, cy, s, color) {
  x.fillStyle = color;
  const t = s * 0.34;
  rrect(x, cx - t / 2, cy - s / 2, t, s, t * 0.18); x.fill();
  rrect(x, cx - s / 2, cy - t / 2, s, t, t * 0.18); x.fill();
}
function stickerTexture(store) {
  const S = 512, [c, x] = cv(S, S);
  const brand = store.colors.brand;
  x.fillStyle = brand; x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 4, 0, 7); x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 6; x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 30, 0, 7); x.stroke();
  x.beginPath(); x.arc(S / 2, S / 2, S * 0.27, 0, 7); x.stroke();
  crossMark(x, S / 2, S / 2 - 6, S * 0.24, '#fff');
  // ring text
  const ring = (text, start, sign) => {
    font(x, 800, 34); x.fillStyle = '#fff'; x.textAlign = 'center';
    const rad = S / 2 - 70, step = 0.165;
    const n = text.length, a0 = start - sign * (n - 1) * step / 2;
    for (let i = 0; i < n; i++) {
      const a = a0 + sign * i * step;
      x.save(); x.translate(S / 2 + Math.cos(a) * rad, S / 2 + Math.sin(a) * rad);
      x.rotate(a + sign * Math.PI / 2); x.fillText(text[i], 0, 12); x.restore();
    }
  };
  ring('SEALED', -Math.PI / 2, 1);
  ring('PHARMACIST', Math.PI / 2, -1);
  x.fillStyle = store.colors.accent; x.beginPath(); x.arc(S * 0.2, S / 2, 9, 0, 7); x.arc(S * 0.8, S / 2, 9, 0, 7); x.fill();
  const t = tex(c);
  return t;
}
export function makeDeliveryBag(store) {
  const w = 1.7, d = 0.8, hb = 1.95, ht = 0.5;
  const brand = store.colors.brand;
  const bag = new THREE.Group();
  const PX = 600; // px per unit
  // front print
  const [fc, fx] = kraft(Math.round(w * PX), Math.round(hb * PX), 'bag-front');
  const FW = fc.width, FH = fc.height;
  fx.globalAlpha = 0.93;
  fx.fillStyle = brand; fx.textAlign = 'center';
  const nm = (store.name || '').toUpperCase();
  fit(fx, nm, FW * 0.8, FH * 0.085, 800); fx.fillText(nm, FW / 2, FH * 0.635);
  fit(fx, (store.suffix || 'Pharmacy').toUpperCase(), FW * 0.6, FH * 0.038, 700);
  const sfx = (store.suffix || 'Pharmacy').toUpperCase().split('').join(String.fromCharCode(8202));
  fx.fillText(sfx, FW / 2, FH * 0.685);
  fx.fillRect(FW * 0.3, FH * 0.705, FW * 0.4, 3);
  font(fx, 500, FH * 0.03); fx.fillText('Your medicines, checked & sealed for safety', FW / 2, FH * 0.76);
  font(fx, 600, FH * 0.03); fx.fillText(store.phone || '', FW / 2, FH * 0.875);
  font(fx, 500, FH * 0.022); fx.fillText('Store in a cool, dry place · Keep out of reach of children', FW / 2, FH * 0.92);
  fx.globalAlpha = 1;
  // side gusset with crease
  const [sc, sx] = kraft(Math.round(d * PX), Math.round(hb * PX), 'bag-side');
  sx.strokeStyle = 'rgba(70,45,20,0.22)'; sx.lineWidth = 3; sx.beginPath(); sx.moveTo(sc.width / 2, 0); sx.lineTo(sc.width / 2, sc.height * 0.86); sx.lineTo(0, sc.height); sx.moveTo(sc.width / 2, sc.height * 0.86); sx.lineTo(sc.width, sc.height); sx.stroke();
  const [bc] = kraft(Math.round(w * PX), Math.round(hb * PX), 'bag-back');
  const [tc, tx] = kraft(Math.round(w * PX), Math.round(ht * PX), 'bag-top');
  // serrated top edge shading + fold crease hint
  tx.fillStyle = 'rgba(70,45,20,0.10)'; tx.fillRect(0, tc.height * 0.45, tc.width, 2);
  const [ic] = kraft(256, 256, 'bag-in', '#B8916A');

  const outer = (c) => new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.92, metalness: 0, side: THREE.FrontSide });
  const innerM = new THREE.MeshStandardMaterial({ map: tex(ic), roughness: 0.95, side: THREE.BackSide, color: '#d0d0d0' });
  const mF = outer(fc), mS = outer(sc), mB = outer(bc), mT = outer(tc);
  const panel = (W, H, mat, parent, pos, rotY = 0, rotX = 0) => {
    const g = new THREE.PlaneGeometry(W, H);
    const a = new THREE.Mesh(g, mat), b = new THREE.Mesh(g, innerM);
    const grp = new THREE.Group(); grp.add(a, b);
    grp.position.copy(pos); grp.rotation.set(rotX, rotY, 0);
    parent.add(grp);
    return grp;
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const body = new THREE.Group(); bag.add(body);
  // body panels are baked into bag space so the upper part can pinch shut like real paper
  const bake = (W, H, mat, pos, rotY = 0, rotX = 0, seg = 1) => {
    const g = new THREE.PlaneGeometry(W, H, 1, seg);
    g.applyMatrix4(new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, 0)), new THREE.Vector3(1, 1, 1)));
    g.userData.rest = g.attributes.position.array.slice();
    body.add(new THREE.Mesh(g, mat), new THREE.Mesh(g, innerM));
    return g;
  };
  bake(w, hb, mF, V(0, hb / 2, d / 2));
  const soft = [
    bake(w, hb, mB, V(0, hb / 2, -d / 2), Math.PI, 0, 16),
    bake(d, hb, mS, V(-w / 2, hb / 2, 0), -Math.PI / 2, 0, 16),
    bake(d, hb, mS, V(w / 2, hb / 2, 0), Math.PI / 2, 0, 16),
  ];
  bake(w, d, mB, V(0, 0.001, 0), 0, Math.PI / 2);

  // top collar: squeezes shut with the body, then folds over the front
  const top = new THREE.Group();
  top.position.set(0, hb, d / 2 + 0.004);
  panel(w, ht, mT, top, V(0, ht / 2, 0));
  const tb = panel(w, ht, mT, top, V(0, ht / 2, -d), Math.PI);
  const tl = panel(d, ht, mS, top, V(-w / 2, ht / 2, -d / 2), -Math.PI / 2);
  const tr = panel(d, ht, mS, top, V(w / 2, ht / 2, -d / 2), Math.PI / 2);
  bag.add(top);
  const front = d / 2 - 0.004, shut = 0.022;
  let lastS = -1;
  // s: 0 open → 1 pinched shut
  top.userData.squeeze = (s) => {
    if (Math.abs(s - lastS) < 1e-4) return;
    lastS = s;
    const dd = lerp(d, shut, s);
    tb.position.z = -dd; tl.position.z = tr.position.z = -dd / 2;
    tl.scale.x = tr.scale.x = dd / d;
    for (const g of soft) {
      const a = g.attributes.position, r = g.userData.rest;
      for (let i = 0; i < a.count; i++) {
        const y = r[i * 3 + 1], z = r[i * 3 + 2];
        const k = s * Math.pow(THREE.MathUtils.smoothstep(y, hb * 0.35, hb), 0.9);
        a.array[i * 3 + 2] = lerp(z, front - (front - z) * (shut / d), k);
      }
      a.needsUpdate = true; g.computeVertexNormals();
    }
  };

  const sticker = new THREE.Mesh(new THREE.CircleGeometry(0.26, 64), new THREE.MeshPhysicalMaterial({ map: stickerTexture(store), roughness: 0.3, clearcoat: 0.6, transparent: true }));
  sticker.position.set(0, hb - ht + 0.03, d / 2 + 0.07);
  bag.add(sticker);

  const shadow = contactShadow(w * 1.7, d * 2.6, 0.5);
  bag.add(shadow);
  bag.userData = { top, sticker, body, shadow, size: { w, d, hb, ht } };
  return bag;
}
