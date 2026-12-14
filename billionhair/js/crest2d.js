// Flat SVG crest for the nav, loader, footer and the membership card texture.
import { LEAF, leaves, stemArc, CROWN, CROWN_BALLS, glyphCmds, scallopR } from './crestgeo.js';

const f = (n) => Math.round(n * 1000) / 1000;
let uid = 0;

export function crestSVG({ disc = true, ring = true, gold = ['#FFE59A', '#F1C24B', '#B98A2C'] } = {}) {
  const id = `g${++uid}`;
  const P = (x, y) => `${f(x)} ${f(-y)}`; // y up → svg y down
  let d = '';
  for (const l of leaves()) {
    const { L, W } = LEAF, s = l.s, c = Math.cos(l.ang), sn = Math.sin(l.ang);
    const T = (x, y) => P(l.x + (x * c - y * sn) * s, l.y + (x * sn + y * c) * s);
    d += `M${T(0, 0)}Q${T(W, L / 2)} ${T(0, L)}Q${T(-W, L / 2)} ${T(0, 0)}Z`;
  }
  d += `M${CROWN.map(([x, y]) => P(x, y)).join('L')}Z`;
  for (const [x, y] of CROWN_BALLS) d += `M${P(x - 0.02, y)}a.02 .02 0 1 0 .04 0a.02 .02 0 1 0 -.04 0Z`;
  let b = '';
  for (const c of glyphCmds()) {
    if (c[0] === 'Z') b += 'Z';
    else b += c[0] + [...Array((c.length - 1) / 2)].map((_, i) => P(c[1 + i * 2], c[2 + i * 2])).join(' ');
  }
  const stem = stemArc();
  const sl = stem.map(([x, y]) => P(x, y)).join('L'), sr = stem.map(([x, y]) => P(-x, y)).join('L');
  let sc = '';
  if (disc) { const n = 280; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, r = scallopR(a); sc += (i ? 'L' : 'M') + P(r * Math.cos(a), r * Math.sin(a)); } sc += 'Z'; }
  return `<svg viewBox="-1.02 -1.02 2.04 2.04" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="-1" x2="0" y2="1" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${gold[0]}"/><stop offset=".5" stop-color="${gold[1]}"/><stop offset="1" stop-color="${gold[2]}"/></linearGradient></defs>${disc ? `<path d="${sc}" fill="#0A0907"/>` : ''}${ring && disc ? `<path d="${sc}" fill="none" stroke="url(#${id})" stroke-width=".018" transform="scale(.97)"/>` : ''}<path d="M${sl}M${sr}" fill="none" stroke="url(#${id})" stroke-width=".022" stroke-linecap="round"/><path d="${d}" fill="url(#${id})"/><path d="${b}" fill="url(#${id})" fill-rule="nonzero"/></svg>`;
}
