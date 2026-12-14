// Geometry of the Billionhair crest (scalloped disc, laurel wreath, crown, script B),
// in a unit circle with y up. Shared by the 3D model and the 2D SVG.
import { GLYPH } from './glyphB.js';

const D = Math.PI / 180;
export const LEAF = { L: 0.235, W: 0.13 };
export const R_LEAF = 0.655;
export const B_HEIGHT = 0.7;
export const B_CENTER = [0.015, -0.02];
export const SCALLOPS = 28;

export const scallopR = (a) => 0.93 + 0.07 * Math.abs(Math.cos((SCALLOPS / 2) * a));

// leaf stations along two mirrored arcs, from the bottom up to either side of the crown
export function leaves() {
  const out = [], N = 13, a0 = -98 * D, a1 = -250 * D;
  const add = (x, y, ax, ay, s) => {
    const ang = Math.atan2(ay, ax) - Math.PI / 2;
    out.push({ x, y, ang, s }, { x: -x, y, ang: -ang, s });
  };
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), a = a0 + (a1 - a0) * u;
    const c = Math.cos(a), s = Math.sin(a), x = R_LEAF * c, y = R_LEAF * s;
    const tx = s, ty = -c; // direction of travel (towards the tips)
    const k = 1 - 0.35 * u;
    add(x + c * 0.012, y + s * 0.012, tx * 0.72 + c * 0.7, ty * 0.72 + s * 0.7, k);
    add(x - c * 0.012, y - s * 0.012, tx * 0.78 - c * 0.62, ty * 0.78 - s * 0.62, k * 0.9);
  }
  const c = Math.cos(a1), s = Math.sin(a1);
  add(R_LEAF * c, R_LEAF * s, s, -c, 0.66);
  return out;
}

export function stemArc(n = 48) {
  const pts = [], a0 = -98 * D, a1 = -250 * D;
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); pts.push([R_LEAF * Math.cos(a), R_LEAF * Math.sin(a)]); }
  return pts;
}

export const CROWN = [[-0.15, 0.77], [0.15, 0.77], [0.15, 0.805], [0.19, 0.9], [0.085, 0.84], [0, 0.93], [-0.085, 0.84], [-0.19, 0.9], [-0.15, 0.805]];
export const CROWN_BALLS = [[-0.19, 0.91], [0, 0.942], [0.19, 0.91]];

// glyph commands scaled to the crest
export function glyphCmds() {
  const k = B_HEIGHT;
  return GLYPH.map((c) => [c[0], ...c.slice(1).map((v, i) => v * k + B_CENTER[i % 2])]);
}
