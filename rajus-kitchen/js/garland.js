// The marigold toran under the sign: rope physics (verlet) per strand, one instanced flower each.
import * as THREE from 'three';
import { marigoldGeometry, marigoldMaterial, rng } from './models.js';

const YEL = ['#ffb908', '#ffc933', '#ffae00'], ORA = ['#ff7410', '#ff6404', '#ff8a24'];
export function createGarland(scene) {
  const geo = marigoldGeometry(), mat = marigoldMaterial(), bead = new THREE.MeshPhysicalMaterial({ color: '#c2187a', roughness: 0.2, clearcoat: 1, metalness: 0.3 });
  const root = new THREE.Group(); scene.add(root);
  let strands = [], mesh = null, beads = null, flowers = [], beadAt = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();

  function build(width, px) {                     // width in world units, px = world units per css pixel
    if (mesh) { root.remove(mesh, beads); mesh.dispose(); beads.dispose(); }
    const R = rng(9); strands = []; flowers = []; beadAt = [];
    const small = width / px < 700, r = (small ? 7.5 : 10.5) * px, step = r * 1.32, swag = (small ? 118 : 178) * px, n = Math.max(2, Math.round(width / swag)), w = width / n, x0 = -width / 2;
    const rope = (ax, bx, len, cols, pinB, rad) => {
      const c = Math.max(3, Math.round(len / step)), pts = [];
      for (let i = 0; i <= c; i++) { const t = i / c, x = ax + (bx - ax) * t, y = pinB ? -Math.sin(Math.PI * t) * len * 0.3 : -t * len; pts.push({ x, y, px: x, py: y, pin: i === 0 || (pinB && i === c), hx: x, hy: y }); }
      const st = { pts, seg: len / c, cols }; strands.push(st);
      pts.forEach((p, i) => flowers.push({ p, r: rad * (0.92 + R() * 0.18), c: cols[(R() * cols.length) | 0], rx: R() * 6.28, ry: R() * 6.28, z: (R() - 0.5) * r * 0.5 + (cols === ORA ? r * 0.5 : 0), i }));
      return st;
    };
    for (let i = 0; i < n; i++) {
      const a = x0 + i * w, b = a + w;
      rope(a, b, w * 1.36, YEL, true, r); rope(a + w * 0.06, b - w * 0.06, w * 1.08, ORA, true, r * 0.95);
    }
    const top = []; const cnt = Math.round(width / step); // the flat row along the board
    for (let i = 0; i <= cnt; i++) { const p = { x: x0 + (i / cnt) * width, y: r * 0.35, pin: true }; top.push(p); flowers.push({ p, r: r * (0.95 + R() * 0.15), c: (Math.floor(i / 4) % 2 ? ORA : YEL)[(R() * 3) | 0], rx: R() * 6.28, ry: R() * 6.28, z: r * 0.8, i }); }
    for (let i = 0; i <= n; i++) { const st = rope(x0 + i * w, x0 + i * w, w * 0.4, i % 2 ? ORA : YEL, false, r * 1.02); beadAt.push({ st, r: r * 0.62 }); }
    mesh = new THREE.InstancedMesh(geo, mat, flowers.length); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
    flowers.forEach((f, i) => mesh.setColorAt(i, col.set(f.c)));
    beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 12), bead, beadAt.length); beads.frustumCulled = false; beads.castShadow = true;
    root.add(mesh, beads);
    for (let i = 0; i < 90; i++) step2(1 / 60, null);
  }
  function step2(dt, ptr) {
    const g = -9 * dt * dt;
    for (const st of strands) {
      for (const p of st.pts) {
        if (p.pin) continue;
        let vx = (p.x - p.px) * 0.975, vy = (p.y - p.py) * 0.975; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + g;
        if (ptr) { const dx = p.x - ptr.x, dy = p.y - ptr.y, d = Math.hypot(dx, dy); if (d < ptr.r && d > 1e-4) { const k = (1 - d / ptr.r) * 0.5; p.x += (dx / d) * ptr.r * k * 0.25 + ptr.vx * k; p.y += (dy / d) * ptr.r * k * 0.25 + ptr.vy * k * 0.6; } }
      }
      for (let it = 0; it < 7; it++) for (let i = 1; i < st.pts.length; i++) {
        const a = st.pts[i - 1], b = st.pts[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, k = (d - st.seg) / d;
        if (a.pin && b.pin) continue; if (a.pin) { b.x -= dx * k; b.y -= dy * k; } else if (b.pin) { a.x += dx * k; a.y += dy * k; } else { a.x += dx * k * 0.5; a.y += dy * k * 0.5; b.x -= dx * k * 0.5; b.y -= dy * k * 0.5; }
      }
    }
  }
  function update(dt, ptr, wind) {
    if (!mesh) return;
    for (const st of strands) for (const p of st.pts) if (!p.pin) p.px -= wind * Math.sin(performance.now() * 0.0011 + p.x * 0.9) * 0.0005;
    step2(1 / 60, ptr); if (dt > 0.024) step2(1 / 60, null);
    flowers.forEach((f, i) => { q.setFromEuler(e.set(f.rx, f.ry + (f.p.x - (f.p.hx || f.p.x)) * 2, 0)); m.compose(v.set(f.p.x, f.p.y, f.z), q, s.setScalar(f.r)); mesh.setMatrixAt(i, m); });
    beadAt.forEach((b, i) => { const p = b.st.pts[b.st.pts.length - 1]; m.compose(v.set(p.x, p.y - b.r * 2, 0), q.identity(), s.setScalar(b.r)); beads.setMatrixAt(i, m); });
    mesh.instanceMatrix.needsUpdate = beads.instanceMatrix.needsUpdate = true;
  }
  return { root, build, update };
}
