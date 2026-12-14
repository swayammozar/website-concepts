// Minimal 3D: one enamel "shop sign" badge in Tibb's colours, plus spice dust.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import logoUrl from '../assets/img/logo.webp';

export const C = { red: '#E3171E', red2: '#C40F16', yellow: '#FFE41C', blue: '#1C2FA0', blue2: '#13207A', cream: '#F7EAD0', ink: '#1A1410' };
let ANISO = 4;
export const setAniso = (a) => { ANISO = a; };

export function loadLogo() {
  return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = logoUrl; });
}

function tex(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
  return t;
}

// sign-painter rays, a double border and a ring of bulbs
function frame(x, W, H, bg1, bg2, bulb) {
  const cx = W / 2, cy = H * 0.52;
  x.fillStyle = bg1; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 36; i++) {
    const a0 = (i / 36) * Math.PI * 2, a1 = ((i + 0.5) / 36) * Math.PI * 2;
    x.fillStyle = bg2; x.beginPath(); x.moveTo(cx, cy);
    x.lineTo(cx + Math.cos(a0) * W, cy + Math.sin(a0) * W); x.lineTo(cx + Math.cos(a1) * W, cy + Math.sin(a1) * W); x.fill();
  }
  const vg = x.createRadialGradient(cx, cy, H * 0.1, cx, cy, W * 0.62);
  vg.addColorStop(0, 'rgba(255,255,255,.12)'); vg.addColorStop(1, 'rgba(0,0,0,.28)');
  x.fillStyle = vg; x.fillRect(0, 0, W, H);
  const m = 34;
  x.lineWidth = 14; x.strokeStyle = C.ink; x.strokeRect(m, m, W - m * 2, H - m * 2);
  x.lineWidth = 8; x.strokeStyle = C.yellow; x.strokeRect(m + 4, m + 4, W - m * 2 - 8, H - m * 2 - 8);
  // bulbs
  const step = 58, inset = m + 30;
  const dot = (px, py) => { x.fillStyle = bulb; x.beginPath(); x.arc(px, py, 9, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(px - 3, py - 3, 3, 0, 7); x.fill(); };
  for (let px = inset; px <= W - inset; px += step) { dot(px, inset); dot(px, H - inset); }
  for (let py = inset + step; py < H - inset; py += step) { dot(inset, py); dot(W - inset, py); }
}

function shadowText(x, txt, px, py, font, fill, shadow, depth = 6) {
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = shadow; for (let d = depth; d > 0; d--) x.fillText(txt, px + d, py + d);
  x.fillStyle = fill; x.fillText(txt, px, py);
}

function frontTexture(logo) {
  const W = 1600, H = 950, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  frame(x, W, H, C.red, C.red2, C.yellow);
  if (logo) { const lw = 980, lh = lw * logo.naturalHeight / logo.naturalWidth; x.drawImage(logo, (W - lw) / 2, 150, lw, lh); }
  shadowText(x, 'MUMBAI KA OG ROLL', W / 2, 640, '400 104px Bungee, Impact, sans-serif', C.yellow, C.ink, 7);
  shadowText(x, 'दिल है हिंदुस्तानी', W / 2, 772, '400 64px "Yatra One", serif', '#fff', 'rgba(26,20,16,.85)', 3);
  return tex(c);
}

function backTexture() {
  const W = 1600, H = 950, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  frame(x, W, H, C.blue, C.blue2, C.red);
  shadowText(x, 'SERVING', W / 2, 250, '400 96px Bungee, Impact, sans-serif', '#fff', C.ink, 5);
  shadowText(x, 'SINCE 1969', W / 2, 430, '400 190px Bungee, Impact, sans-serif', C.yellow, C.red, 9);
  shadowText(x, 'गरम गरम · हाथ से बना', W / 2, 640, '400 74px "Yatra One", serif', '#fff', C.ink, 3);
  shadowText(x, '220+ OUTLETS', W / 2, 770, '400 64px Bungee, Impact, sans-serif', C.yellow, C.ink, 4);
  return tex(c);
}

// a gently domed enamel face
function face(w, h, map) {
  const g = new THREE.PlaneGeometry(w, h, 40, 24);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / (w / 2), v = p.getY(i) / (h / 2);
    p.setZ(i, 0.045 * (1 - u * u) * (1 - v * v));
  }
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map, roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 }));
}

export function makeBadge(logo) {
  const W = 3.2, H = 1.9, D = 0.18;
  const g = new THREE.Group();
  const rim = new THREE.MeshPhysicalMaterial({ color: '#E8B923', metalness: 0.85, roughness: 0.28, clearcoat: 0.6 });
  g.add(new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 5, 0.08), rim));
  const f = face(W - 0.12, H - 0.12, frontTexture(logo)); f.position.z = D / 2 + 0.002; g.add(f);
  const b = face(W - 0.12, H - 0.12, backTexture()); b.rotation.y = Math.PI; b.position.z = -D / 2 - 0.002; g.add(b);
  const screw = new THREE.MeshPhysicalMaterial({ color: '#d9d4c8', metalness: 1, roughness: 0.22 });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [1, -1]) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), screw);
    s.rotation.x = sz > 0 ? Math.PI / 2 : -Math.PI / 2;
    s.position.set(sx * (W / 2 - 0.1), sy * (H / 2 - 0.1), sz * (D / 2 + 0.004)); g.add(s);
  }
  g.userData.size = { W, H };
  return g;
}

export function dustTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
