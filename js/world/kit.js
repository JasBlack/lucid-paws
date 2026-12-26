// Kit of modelled rooftop parts. Every function draws with a Pen (local frame) and, where a cat can stand, writes a simplified collider.
import * as THREE from 'three';
import { L, SURF, v3, lerp, clamp, vnoise, catenary, TILE_M, rng } from './util.js';
const V = THREE.Vector3, PI = Math.PI;

export const CLAY = [0xffffff, 0xdde0ef, 0xc7cde3, 0xb8bdd2, 0xeef2ff, 0xb6b2c9];
const WHITE = 0xe9e6df;

// ---------- floors, parapets ----------
export function slab(P, layer, x, y, z, w, d, tint, surf = SURF.CONCRETE, o = {}) { // top at y; undulates a few mm, sub-divided
  P.quad(layer, v3(x - w / 2, y, z + d / 2), v3(x + w / 2, y, z + d / 2), v3(x + w / 2, y, z - d / 2), v3(x - w / 2, y, z - d / 2), tint, { n1: Math.ceil(w / 1.5), n2: Math.ceil(d / 1.5), disp: o.flat ? null : (u, v) => (vnoise(u * w * 0.7 + 3, v * d * 0.7) - 0.5) * 0.012, ...o });
  if (surf !== null) P.colQuad(v3(x - w / 2, y, z + d / 2), v3(x + w / 2, y, z + d / 2), v3(x + w / 2, y, z - d / 2), v3(x - w / 2, y, z - d / 2), surf);
}
export function parapet(P, x0, z0, x1, z1, y, h, o = {}) {
  const t = o.t || 0.2, len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, cop = o.coping ?? 1;
  P.box(o.layer ?? L.PLASTER, cx, y - 0.02, cz, len, h + 0.02 - (cop ? 0.05 : 0), t, o.tint ?? 0xeef1fb, { ry, bevel: 0.02, seg: 0.6, jit: 0.018, skip: 'y-' });
  if (cop) { // coping stones with open joints, one by one
    const n = Math.max(1, Math.round(len / (o.stone || 0.62))), s = len / n, Q = P.sub(cx, y + h - 0.055, cz, ry);
    for (let i = 0; i < n; i++) Q.box(o.copLayer ?? L.CONCRETE, -len / 2 + s * (i + 0.5) + P.r.sgn(0.003), P.r.sgn(0.003), P.r.sgn(0.005), s - 0.007, 0.055, t + 0.07, o.copTint ?? 0xd2d5e0, { bevel: 0.011, vary: 0.1, ry: P.r.sgn(0.006), rx: P.r.sgn(0.01) });
  }
  P.colBox(cx, y - 0.3, cz, len, h + 0.3, t + (cop ? 0.07 : 0), o.surf ?? SURF.CONCRETE, { ry });
}

// painted floors: chevrons that point the way, an Iznik carpet, a great eye, or a striped rug. Flat, no collider, and it never touches the random stream
const FA = { dirt: 0, ou: 0, ov: 0 };
export function floorArt(D, [c, c2], x, y, z, w, l, n, big = 3.4) {
  const W = Math.min(w - 0.5, big), Ln = l - 0.9, lid = (ly, y, z, w, d, t) => D.quad(ly, v3(x - w / 2, y, z + d / 2), v3(x + w / 2, y, z + d / 2), v3(x + w / 2, y, z - d / 2), v3(x - w / 2, y, z - d / 2), t, FA), disc = (r, col, k) => D.geo(new THREE.CircleGeometry(r, 28), new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(x, y + k, z), L.PLAIN, col, FA);
  if (n % 4 === 0) { const h = W / 2, t = 0.1 * W, q = 0.28 * W, m = Math.max(1, Math.floor((Ln - h * 0.6) / q)); for (let i = 0; i < m; i++) { const zz = z + (m / 2 - i - 0.5) * q + h * 0.3, col = i % 2 ? c2 : c; for (const s of [-1, 1]) { const p = [v3(x + s * h, y, zz + t / 2), v3(x, y, zz - h * 0.6 + t / 2), v3(x, y, zz - h * 0.6 - t / 2), v3(x + s * h, y, zz - t / 2)]; s < 0 ? D.quad(L.PLAIN, ...p, col, FA) : D.quad(L.PLAIN, p[1], p[0], p[3], p[2], col, FA); } } }
  else if (n % 4 === 1) { lid(L.PLAIN, y, z, W, Ln, c2); lid(L.IZNIK, y + 0.003, z, W - 0.24, Ln - 0.24, 0xffffff); }
  else if (n % 4 === 2) { const r = Math.min(W, Ln) / 2; disc(r, 0x1233d6, 0); disc(r * 0.7, 0xffffff, 0.003); disc(r * 0.5, 0x46b8ff, 0.006); disc(r * 0.24, 0x0a0f3c, 0.009); if (Ln > r * 2 + 1.6) for (const s of [-1, 1]) lid(L.PLAIN, y, z + s * (r + 0.45), W, 0.3, c); }
  else { const m = Math.max(3, Math.round(Ln / 0.42)); for (let i = 0; i < m; i += 2) lid(L.PLAIN, y, z + ((i + 0.5) / m - 0.5) * Ln, W, Ln / m, i % 4 ? c2 : c); }
}
// ---------- terracotta: instanced pan + cover tiles ----------
export const PITCH = 0.2, ROW = 1 / 3, CREST = 0.108;
// plane patch: o = eave-left corner, ax = unit along the eave, up = unit up-slope; w,len metres; skip(u,v) metres -> hole
export function tilePatch(P, o, ax, up, w, len, opt = {}) {
  const S = P.w, n = new V().crossVectors(ax, up).normalize(), r = P.r, cols = Math.round(w / PITCH), rows = Math.round(len / ROW), pw = w / cols, rl = len / rows, skip = opt.skip || (() => false);
  const B = new THREE.Matrix4(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), R = new THREE.Matrix4(), p = new V(), one = new V(1, 1, 1);
  B.makeBasis(ax, n, up.clone().negate()); // tile local: x across, y normal, -z up-slope
  const put = (list, cx, cv, h, sc, lift) => {
    p.copy(o).addScaledVector(ax, cx).addScaledVector(up, cv).addScaledVector(n, h);
    e.set(0.045 + r.sgn(0.02) + (lift || 0), r.sgn(0.035), r.sgn(0.05)); R.makeRotationFromEuler(e);
    M.copy(B).multiply(R).setPosition(p); M.scale(one.set(sc * (1 + r.sgn(0.03)), 1 + r.sgn(0.05), 1 + r.sgn(0.02))); M.premultiply(P.m);
    const age = clamp(vnoise(p.x * 0.7 + 40, p.z * 0.7 + p.y) * 1.5 - 0.35 + r.sgn(0.35), 0, 1);
    const c = [lerp(1.05, 0.62, age) * lerp(0.86, 1.08, r()), lerp(1.0, 0.63, age) * lerp(0.86, 1.05, r()), lerp(0.98, 0.7, age) * lerp(0.85, 1.05, r())]; if (r.chance(0.05)) { c[0] = 1.25; c[1] = 1.12; c[2] = 1.0; }
    list.push([M.clone(), c]);
  };
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const cu = (i + 0.5) * pw, cv = (j + 0.5) * rl;
    if (!skip(cu, cv)) put(S.pans, cu, cv, 0.0, 1, 0);
    if (!skip(cu + pw / 2, cv) && i < cols - 1 && !(opt.missing && r.chance(opt.missing))) put(r.chance(0.12) ? S.chips : S.covers, cu + pw / 2 + r.sgn(0.006), cv + r.sgn(0.012), 0.042, 1, r.chance(0.03) ? 0.05 : 0);
  }
  // far LOD: wavy sheet with the same silhouette
  const K = P.sub(0, 0, 0); K.vis = S.farRoof; const hi = opt.quick ? 2 : 6, a = [], nn = cols * hi;
  for (let k = 0; k <= nn; k++) { const u = k / nn * w, h = 0.03 + 0.075 * Math.pow(Math.max(0, 0.5 + 0.5 * Math.cos((u / pw) * 2 * PI)), 0.7); a.push([u, h]); }
  sheet(K, o, ax, up, n, a, len, rows, skip);
  // underlay
  const up0 = (u, v) => o.clone().addScaledVector(ax, u).addScaledVector(up, v).addScaledVector(n, -0.012); for (const [u0, v0, u1, v1] of opt.under || opt.rects || [[0, 0, w, len]]) P.quad(L.CLAY, up0(u0, v0), up0(u1, v0), up0(u1, v1), up0(u0, v1), 0x6a5040, { two: true });
  // collider at crest height (split around holes when skip rect is given)
  const cp = (u, v) => o.clone().addScaledVector(ax, u).addScaledVector(up, v).addScaledVector(n, CREST);
  for (const [u0, v0, u1, v1] of opt.rects || [[0, 0, w, len]]) P.colQuad(cp(u0, v0), cp(u1, v0), cp(u1, v1), cp(u0, v1), SURF.TILE);
}
function sheet(K, o, ax, up, n, prof, len, rows, skip) {
  const b = K.batch(), N = new V(), q = new V(), t = TILE_M[L.ROOF], ou = 0;
  const seg = Math.max(1, Math.round(len / 1.0)), base = b.verts, i0 = b.i.n, W = prof.length, there = new Set();
  for (let j = 0; j < seg; j++) { const v0 = j / seg * len, v1 = (j + 1) / seg * len; let pa = -1, pb = -1;
    for (let k = 0; k < prof.length; k++) { const [u, h] = prof[k], l = prof[Math.max(0, k - 1)], r = prof[Math.min(prof.length - 1, k + 1)], sl = (r[1] - l[1]) / (r[0] - l[0]); N.copy(n).addScaledVector(ax, -sl).normalize().transformDirection(K.m);
      const mk = v => { q.copy(o).addScaledVector(ax, u).addScaledVector(up, v).addScaledVector(n, h).applyMatrix4(K.m); return b.vert(q.x, q.y, q.z, N.x, N.y, N.z, u / t + ou, v / t, L.ROOF, 235, 228, 222, 255); };
      const A = mk(v0), B = mk(v1); if (pa >= 0 && !skip((u + l[0]) / 2, (v0 + v1) / 2)) { b.tri(pa, A, B); b.tri(pa, B, pb); there.add(j * W + k); } pa = A; pb = B; } }
  if (seg > 1) b.part(i0, (tol, w) => { for (let k = 1; k < W; k++) for (let j = 0; j < seg; j++) { if (!there.has(j * W + k)) continue; const j0 = j; while (j + 1 < seg && there.has((j + 1) * W + k)) j++; const lo = base + (j0 * W + k) * 2, up = base + (j * W + k) * 2 + 1; w.tri(lo - 2, lo, up); w.tri(lo - 2, up, up - 2); } return true; }); // from afar: one strip per wave
}
export function ridge(P, a, b, o = {}) { // ridge caps along a->b (local, crest line of the two slopes at plane height)
  const S = P.w, d = new V().subVectors(b, a), len = d.length(); d.normalize(); const side = new V().crossVectors(d, v3(0, 1, 0)).normalize(), up = new V().crossVectors(side, d), n = Math.round(len / 0.34), B = new THREE.Matrix4().makeBasis(side, up, d.clone().negate()), r = P.r;
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * len; if (o.skip && o.skip(t)) continue; const M = B.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.05 + r.sgn(0.015), r.sgn(0.03), r.sgn(0.04)))).setPosition(a.clone().addScaledVector(d, t).addScaledVector(up, 0.06)); M.scale(new V(1.42, 1.25, 1.05)); M.premultiply(P.m); const k = r.range(0.75, 1.1); S.covers.push([M, [k, k * r.range(0.93, 1.02), k * r.range(0.9, 1.05)]]); }
  const segs = o.segs || [[0, len]];
  for (const [t0, t1] of segs) { const w = 0.1, h = 0.165, p = (t, x, y) => a.clone().addScaledVector(d, t).addScaledVector(side, x).addScaledVector(up, y);
    P.colQuad(p(t0, -w, h), p(t0, w, h), p(t1, w, h), p(t1, -w, h), SURF.TILE); P.colQuad(p(t0, w, h), p(t0, w * 2.2, h - 0.12), p(t1, w * 2.2, h - 0.12), p(t1, w, h), SURF.TILE); P.colQuad(p(t0, -w * 2.2, h - 0.12), p(t0, -w, h), p(t1, -w, h), p(t1, -w * 2.2, h - 0.12), SURF.TILE); }
}

// ---------- machines ----------
export function ac(P, x, y, z, ry = 0, o = {}) { // outdoor unit, front along +z, BASE at y, back at z-0.18
  const Q = P.sub(x, y, z, ry), w = o.w || 0.9, h = o.h || 0.62, d = 0.36, c = o.tint ?? P.r.pick([0xe3e1ea, 0xd2d5da, 0xe5e2ef]);
  Q.box(L.PAINT, 0, 0, 0, w, h, d, c, { bevel: 0.022, vary: 0.05, col: o.nocol ? false : SURF.METAL });
  Q.box(L.PAINT, 0, h - 0.004, 0, w + 0.03, 0.022, d + 0.03, c, { bevel: 0.008 });
  const fx = -w * 0.14, fr = h * 0.4, D = Q.det();
  D.lathe(L.PLAIN, fx, h / 2, d / 2 - 0.012, [[0, 0.004], [fr * 0.96, 0.004]], 0x15171a, { rx: PI / 2, seg: 20 }); // dark fan well
  D.lathe(L.PAINT, fx, h / 2, d / 2 - 0.004, [[fr * 0.98, 0], [fr * 1.06, 0.004], [fr * 1.06, 0.016], [fr * 0.98, 0.02]], c, { rx: PI / 2, seg: 22 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; D.box(L.PLAIN, fx + Math.cos(a) * fr * 0.45, h / 2 + Math.sin(a) * fr * 0.45 - 0.05, d / 2 - 0.004, fr * 0.72, 0.1, 0.004, 0x3a3d40, { rz: a + 0.2, bevel: 0.001 }); }
  for (let i = 1; i < 7; i++) { const rr = fr * i / 6.5, pts = []; for (let k = 0; k <= 20; k++) { const a = k / 20 * PI * 2; pts.push(v3(fx + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr, d / 2 + 0.018)); } D.tube(L.PAINT, pts, 0.0028, 0x9b9a94, { seg: 3, caps: false }); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI + 0.4; D.tube(L.PAINT, [v3(fx - Math.cos(a) * fr, h / 2 - Math.sin(a) * fr, d / 2 + 0.018), v3(fx + Math.cos(a) * fr, h / 2 + Math.sin(a) * fr, d / 2 + 0.018)], 0.004, 0x9b9a94, { seg: 4 }); }
  D.lathe(L.PAINT, fx, h / 2, d / 2 + 0.014, [[0, 0.012], [0.05, 0.01], [0.055, 0]].reverse(), c, { rx: PI / 2, seg: 12 });
  for (let i = 0; i < 9; i++) D.box(L.PLAIN, w * 0.38, 0.1 + i * (h - 0.2) / 9, d / 2 - 0.004, w * 0.16, 0.012, 0.01, 0x8d8c86, { bevel: 0.002 });
  if (o.bracket) for (const s of [-1, 1]) { Q.box(L.RUST, s * w * 0.36, -0.045, -0.02, 0.035, 0.045, d + 0.1, 0x898c99, { bevel: 0.004 }); D.tube(L.RUST, [v3(s * w * 0.36, -0.03, d / 2 - 0.02), v3(s * w * 0.36, -0.36, -d / 2 - 0.04)], 0.012, 0x797c89, { seg: 5 }); }
  else for (const s of [-1, 1]) Q.box(L.PLAIN, s * w * 0.34, -0.05, 0, 0.08, 0.055, d, 0x2a2a2a, { bevel: 0.006 });
  // lagging pipes
  D.tube(L.FABRIC, [v3(w / 2, 0.12, -0.05), v3(w / 2 + 0.08, 0.13, -0.05), v3(w / 2 + 0.12, 0.05, -0.1), v3(w / 2 + 0.12, -0.35, -d / 2 - 0.02)], 0.018, 0xced0db, { seg: 6 });
  D.tube(L.FABRIC, [v3(w / 2, 0.18, -0.05), v3(w / 2 + 0.11, 0.19, -0.05), v3(w / 2 + 0.16, 0.08, -0.1), v3(w / 2 + 0.16, -0.5, -d / 2 - 0.02)], 0.013, 0xc7c5d5, { seg: 6 });
}
export function dish(P, x, y, z, ry, s = 0.42, o = {}) {
  const Q = P.sub(x, y, z), D = Q; const c = P.r.pick([0xdcd9d0, 0xc4c6cc, 0xe4e1da, 0xaca9bb]);
  D.cyl(L.RUST, 0, 0, 0, 0.022, 0.75, 0xb1b2ba, { seg: 7 }); D.box(L.RUST, 0, 0, 0, 0.18, 0.012, 0.18, 0x999aa2, {});
  const H = Q.sub(0, 0.78, 0, ry, 0), F = H.sub(0, 0, 0.09, 0, PI / 2 - 0.62); const prof = []; for (let i = 0; i <= 7; i++) { const r = s * i / 7; prof.push([r, r * r / (4 * s * 0.62)]); }
  F.lathe(L.PAINT, 0, 0, 0, [...prof.slice().reverse().map(([r, yy]) => [r, yy + 0.006])], c, { seg: 24, sx: 0.92 }); F.lathe(L.PAINT, 0, 0, 0, prof, c, { seg: 24, sx: 0.92 });
  const f = s * 0.75; F.tube(L.PAINT, [v3(0, 0.02, s * 0.9), v3(0, f, s * 0.12)], 0.011, 0x8b8b88, { seg: 5 }); F.tube(L.PAINT, [v3(-s * 0.75, s * 0.22, 0), v3(0, f, s * 0.1)], 0.005, 0x8b8b88, { seg: 4 }); F.tube(L.PAINT, [v3(s * 0.75, s * 0.22, 0), v3(0, f, s * 0.1)], 0.005, 0x8b8b88, { seg: 4 });
  F.box(L.PLAIN, 0, f - 0.05, s * 0.08, 0.055, 0.1, 0.055, 0xd8d6cc, { bevel: 0.012 }); H.box(L.RUST, 0, -0.07, 0.03, 0.07, 0.14, 0.1, 0x86888d, {});
  P.colBox(x, y, z, 0.12, 0.8, 0.12, SURF.METAL); if (o.cable !== false) Q.tube(L.PLAIN, [v3(0.02, 0.6, 0), v3(0.05, 0.2, 0.03), v3(0.1, 0.012, 0.1), v3(0.6, 0.01, 0.25), v3(1.1, 0.01, 0.1)], 0.005, 0x16161a, { seg: 4 });
}
export function antenna(P, x, y, z, h = 2.6, ry = 0) {
  const Q = P.sub(x, y, z, ry, P.r.sgn(0.02), P.r.sgn(0.03)); Q.cyl(L.RUST, 0, 0, 0, 0.018, h, 0xa7a6ac, { seg: 6 });
  const n = 9; Q.tube(L.PAINT, [v3(-0.55, h - 0.12, 0), v3(0.75, h - 0.1, 0)], 0.009, 0xb5b3ac, { seg: 5 }); for (let i = 0; i < n; i++) { const l = lerp(0.36, 0.2, i / n), xx = -0.5 + i * 0.145; Q.tube(L.PAINT, [v3(xx, h - 0.11, -l), v3(xx, h - 0.11, l)], 0.004, 0xb9b8b2, { seg: 4 }); }
  Q.tube(L.PAINT, [v3(-0.3, h - 0.55, 0), v3(0.4, h - 0.55, 0)], 0.008, 0xb5b3ac, { seg: 4 }); for (let i = 0; i < 4; i++) Q.tube(L.PAINT, [v3(-0.25 + i * 0.2, h - 0.55, -0.5 + i * 0.04), v3(-0.25 + i * 0.2, h - 0.55, 0.5 - i * 0.04)], 0.004, 0xb9b8b2, { seg: 4 });
  for (const a of [0.4, 2.5, 4.6]) Q.tube(L.PLAIN, [v3(0, h * 0.7, 0), v3(Math.cos(a) * 1.1, 0.02, Math.sin(a) * 1.1)], 0.0022, 0x55524e, { seg: 3 });
  P.colBox(x, y, z, 0.05, h, 0.05, SURF.METAL);
}
export function chimney(P, x, y, z, w, d, h, o = {}) {
  const brick = o.brick; P.box(brick ? L.BRICK : L.BRICKED, x, y - 0.6, z, w, h + 0.6 - 0.06, d, o.tint ?? 0xe8ecf8, { bevel: 0.02, seg: 0.4, jit: 0.02 });
  P.box(L.CONCRETE, x, y + h - 0.14, z, w + 0.1, 0.07, d + 0.1, 0xc4c7d1, { bevel: 0.015 }); P.box(L.CONCRETE, x, y + h - 0.07, z, w + 0.18, 0.07, d + 0.18, 0xc9ced6, { bevel: 0.018 });
  P.colBox(x, y - 0.6, z, w + 0.1, h + 0.6, d + 0.1, SURF.STONE);
  const n = o.pots ?? Math.max(1, Math.round(w / 0.36)); for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * (w / n), hh = P.r.range(0.28, 0.42), D = P;
    if (o.pots === 0) break; D.lathe(L.CLAY, px, y + h, z, [[0.1, 0], [0.105, 0.03], [0.082, 0.05], [0.078, hh - 0.05], [0.098, hh - 0.03], [0.1, hh], [0.08, hh], [0.06, hh - 0.12]], P.r.pick(CLAY), { seg: 14 }); D.lathe(L.PLAIN, px, y + h + hh - 0.12, z, [[0, 0], [0.07, 0]].reverse(), 0x0a0908, { seg: 8 }); }
}
export function waterTank(P, x, y, z, r, len, axis, o = {}) { // horizontal cylinder on a cradle; top at y + 2r + leg
  const leg = o.leg ?? 0.15, c = o.tint ?? 0xcfd3cf, ry = axis === 'x' ? 0 : PI / 2, Q = P.sub(x, y, z, ry), yy = leg + r, b = 0.05;
  Q.lathe(o.layer ?? L.PAINT, -len / 2, yy, 0, [[0, -0.09], [r * 0.5, -0.07], [r * 0.85, -0.02], [r, b], [r + 0.008, b], [r + 0.008, b + 0.05], [r, b + 0.05], [r, len / 2 - 0.03], [r + 0.008, len / 2 - 0.03], [r + 0.008, len / 2 + 0.03], [r, len / 2 + 0.03], [r, len - b - 0.05], [r + 0.008, len - b - 0.05], [r + 0.008, len - b], [r, len - b], [r * 0.85, len + 0.02], [r * 0.5, len + 0.07], [0, len + 0.09]], c, { rz: -PI / 2, seg: 28, dirt: 1 });
  for (const s of [-1, 1]) { Q.box(L.RUST, s * len * 0.32, 0, 0, 0.07, leg + r * 0.35, r * 1.5, 0x9a97a8, { bevel: 0.006 }); }
  Q.det().cyl(L.PAINT, len * 0.18, yy + r - 0.02, 0, 0.13, 0.07, 0xb9bdba, { seg: 16 }); Q.det().tube(L.RUST, [v3(-len * 0.3, yy - r * 0.6, r * 0.8), v3(-len * 0.3, 0.06, r + 0.06), v3(-len * 0.3, 0.05, r + 0.6), v3(len * 0.6, 0.05, r + 0.6)], 0.02, 0xa9aab2, { seg: 7 });
  // octagon collider
  const pts = [], C = P.collide, n = 10; for (let i = 0; i < n; i++) { const a = PI / 2 + (i + 0.5) / n * PI * 2, k = r / Math.cos(PI / n) * 0.985; pts.push([Math.sin(a) * k, Math.cos(a) * k]); }
  for (let i = 0; i < n; i++) { const [z0, y0] = pts[i], [z1, y1] = pts[(i + 1) % n]; Q.colQuad(v3(-len / 2, yy + y1, z1), v3(len / 2, yy + y1, z1), v3(len / 2, yy + y0, z0), v3(-len / 2, yy + y0, z0), SURF.METAL); }
  for (const s of [-1, 1]) for (let i = 1; i < n - 1; i++) { const p = k => v3(s * len / 2, yy + pts[k][1], pts[k][0]); const t = s > 0 ? [p(0), p(i + 1), p(i)] : [p(0), p(i), p(i + 1)]; const id = t.map(q => { q.applyMatrix4(Q.m); return C.v(q.x, q.y, q.z); }); C.tri(id[0], id[1], id[2], SURF.METAL); }
}
export function plasticTank(P, x, y, z, r, h, tint = 0x6d8494) { // ribbed vertical tank, flat lid
  const p = [[0, 0], [r - 0.02, 0], [r, 0.03]]; const n = Math.round(h / 0.22); for (let i = 1; i < n; i++) { const yy = i * h / n; p.push([r, yy - 0.05], [r - 0.022, yy - 0.025], [r - 0.022, yy + 0.02], [r, yy + 0.045]); } p.push([r, h - 0.08], [r * 0.93, h - 0.02], [r * 0.6, h], [0, h]);
  P.lathe(L.PLAIN, x, y, z, p, tint, { seg: 28, sharp: 0.55 }); P.det().cyl(L.PLAIN, x + r * 0.25, y + h - 0.005, z, 0.2, 0.05, tint, { seg: 18 }); const g = new THREE.CylinderGeometry(r * 0.97, r, h, 14); P.collide.geo(g, new THREE.Matrix4().multiplyMatrices(P.m, new THREE.Matrix4().makeTranslation(x, y + h / 2, z)), SURF.METAL);
}
export function solarHeater(P, x, y, z, ry = 0) {
  const Q = P.sub(x, y, z, ry), a = 0.62, w = 1.1, l = 1.8; const F = Q.sub(0, 0.12, 0.6, 0, a); // panel leans, faces +z
  for (const s of [-1, 1]) { F.box(L.PAINT, s * (w * 0.5 + 0.02), 0, -l / 2, w, 0.08, l, 0x8d9294, { bevel: 0.006 }); F.box(L.GLASS, s * (w * 0.5 + 0.02), 0.078, -l / 2, w - 0.07, 0.008, l - 0.07, 0x1b2a44, { bevel: 0.001, ou: 0 }); for (let i = 1; i < 7; i++) F.det().box(L.PAINT, s * (w * 0.5 + 0.02) - w / 2 + i * w / 7, 0.084, -l / 2, 0.006, 0.003, l - 0.08, 0x60666a, { bevel: 0.0005 }); }
  const top = 0.12 + Math.sin(a) * l; Q.lathe(L.PAINT, -1.05, top + 0.3, 0.6 - Math.cos(a) * l - 0.1, [[0, 0], [0.24, 0], [0.26, 0.03], [0.26, 2.07], [0.24, 2.1], [0, 2.1]], 0xd9dbd8, { rz: -PI / 2, seg: 24 });
  for (const s of [-1, 1]) { Q.box(L.RUST, s * 0.9, 0, 0.6 - Math.cos(a) * l - 0.1, 0.05, top + 0.1, 0.05, 0x95969b, {}); Q.box(L.RUST, s * 0.9, 0, 0.55, 0.05, 0.14, 0.05, 0x95969b, {}); Q.tube(L.PAINT, [v3(s * 0.7, 0.14, 0.62), v3(s * 1.2, 0.1, 0.5), v3(s * 1.2, top, -0.9), v3(s * 1.0, top + 0.1, -0.95)], 0.018, 0xc2c5ca, { seg: 6 }); }
  const p = (xx, zz) => v3(xx, 0.12 + Math.tan(a) * (0.6 - zz) + 0.1, zz); Q.colQuad(p(-1.15, 0.6), p(1.15, 0.6), p(1.15, 0.6 - Math.cos(a) * l), p(-1.15, 0.6 - Math.cos(a) * l), SURF.GLASS); Q.colBox(0, top + 0.06, 0.5 - Math.cos(a) * l, 2.1, 0.5, 0.46, SURF.METAL); Q.colBox(0, 0, 0.5, 2.2, 0.2, 0.1, SURF.METAL);
}
export function skylight(P, x, y, z, w, d, h = 0.35, ry = 0) {
  const Q = P.sub(x, y, z, ry); Q.box(L.PLASTER, 0, -0.02, 0, w, h * 0.55 + 0.02, d, 0xced0db, { bevel: 0.015 }); Q.box(L.PAINT, 0, h * 0.55, 0, w + 0.06, 0.05, d + 0.06, 0x6f7a72, { bevel: 0.008 }); Q.box(L.GLASS, 0, h * 0.55 + 0.05, 0, w - 0.06, 0.012, d - 0.06, 0x33403f, { bevel: 0.002 });
  const n = Math.round(w / 0.45); for (let i = 0; i <= n; i++) Q.box(L.PAINT, -w / 2 + 0.03 + i * (w - 0.06) / n, h * 0.55 + 0.05, 0, 0.03, 0.03, d, 0x75807a, { bevel: 0.005 }); Q.colBox(0, 0, 0, w + 0.05, h * 0.55 + 0.075, d + 0.05, SURF.GLASS);
}
export function pipe(P, pts, r = 0.05, tint = 0xaeb1ba, o = {}) { P.tube(o.layer ?? L.RUST, pts, r, tint, { seg: o.seg || 9, col: o.col }); if (o.flange !== false) for (let i = 1; i < pts.length - 1; i++) P.geo(new THREE.SphereGeometry(r * 1.18, 9, 7), new THREE.Matrix4().makeTranslation(pts[i].x, pts[i].y, pts[i].z), o.layer ?? L.RUST, tint, {}); }
export function gutter(P, a, b, r = 0.07) { const d = b.clone().sub(a), len = d.length(), m = new THREE.Matrix4().makeBasis(d.clone().normalize(), v3(0, 1, 0), d.clone().normalize().cross(v3(0, 1, 0))).setPosition(a); // open half pipe
  const g = new THREE.BufferGeometry(), p = [], n = [], u = [], ix = [], S = 8; for (const [rr, s] of [[r, 1], [r - 0.006, -1]]) { const B = p.length / 3; for (let i = 0; i <= S; i++) { const t = PI + i / S * PI, y = Math.sin(t), z = Math.cos(t); for (const x of [0, len]) { p.push(x, y * rr, z * rr); n.push(0, y * s, z * s); u.push(x, i * 0.03); } } for (let i = 0; i < S; i++) { const q = B + i * 2; s > 0 ? ix.push(q, q + 1, q + 2, q + 2, q + 1, q + 3) : ix.push(q, q + 2, q + 1, q + 2, q + 3, q + 1); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); P.geo(g, m, L.RUST, 0xb2b4bc, { su: 1 }); const D = P.det(); const k = Math.round(len / 0.9); for (let i = 0; i <= k; i++) { const c = a.clone().lerp(b, (i + 0.02) / (k + 0.04)); D.box(L.RUST, c.x, c.y - r - 0.012, c.z, 0.025, 0.012, r * 2.3, 0x85878e, { ry: Math.atan2(-d.z, d.x), bevel: 0.002 }); }
}
export function vent(P, x, y, z, h = 0.6) { P.cyl(L.RUST, x, y, z, 0.06, h, 0xadafb6, { seg: 10 }); P.lathe(L.RUST, x, y + h, z, [[0.13, 0], [0.13, 0.03], [0.02, 0.12], [0, 0.12]], 0x9ba1a6, { seg: 14 }); for (let i = 0; i < 3; i++) P.box(L.RUST, x + Math.cos(i * 2.1) * 0.055, y + h - 0.04, z + Math.sin(i * 2.1) * 0.055, 0.012, 0.06, 0.012, 0x999, {}); P.lathe(L.FELT, x, y - 0.005, z, [[0.17, 0], [0.07, 0.05], [0.062, 0.12]], 0x888888, { seg: 12 }); P.colBox(x, y, z, 0.16, h + 0.1, 0.16, SURF.METAL); }

// ---------- timber ----------
export function plank(P, a, b, w = 0.24, t = 0.04, tint = 0xffffff, o = {}) { // top surface runs a->b
  const d = b.clone().sub(a), len = d.length(), ry = Math.atan2(-d.x, -d.z), rx = Math.asin(d.y / len), c = a.clone().lerp(b, 0.5), Q = P.sub(c.x, c.y, c.z, ry, rx, o.roll || 0);
  Q.box(L.WOOD, 0, -t, 0, w, t, len, tint, { bevel: 0.006, vary: 0.14, seg: o.seg, col: o.col === undefined ? SURF.WOOD : o.col });
}
export function deck(P, x, y, z, w, d, tint = 0xffffff, o = {}) { // boards along z, top y
  const bw = o.bw || 0.14, n = Math.round(w / bw), s = w / n; for (let i = 0; i < n; i++) { const cut = P.r.range(0.3, 0.7) * d, xx = x - w / 2 + (i + 0.5) * s; for (const [z0, z1] of [[z - d / 2, z - d / 2 + cut], [z - d / 2 + cut, z + d / 2]]) P.box(L.WOOD, xx, y - 0.032 + P.r.sgn(0.0025), (z0 + z1) / 2, s - 0.008, 0.032, z1 - z0 - 0.006, tint, { bevel: 0.005, vary: 0.2 }); }
  P.colBox(x, y - 0.1, z, w, 0.1, d, SURF.WOOD);
}
export function crate(P, x, y, z, w, h, d, ry = 0, o = {}) { // slatted fruit crate
  const Q = P.sub(x, y, z, ry), c = o.tint ?? P.r.pick([0xffffff, 0xd5d9eb, 0xc6cad8]), n = Math.max(2, Math.round(h / 0.11)), s = h / n;
  for (let i = 0; i < n; i++) { for (const q of [-1, 1]) { Q.box(L.WOOD, 0, i * s + 0.008, q * (d / 2 - 0.007), w, s - 0.018, 0.013, c, { bevel: 0.003, vary: 0.2 }); Q.box(L.WOOD, q * (w / 2 - 0.007), i * s + 0.008, 0, 0.013, s - 0.018, d - 0.03, c, { bevel: 0.003, vary: 0.2 }); } }
  for (const a of [-1, 1]) for (const b of [-1, 1]) Q.box(L.WOOD, a * (w / 2 - 0.03), 0, b * (d / 2 - 0.03), 0.032, h, 0.032, c, { bevel: 0.003 });
  if (o.lid !== false) { const k = Math.round(d / 0.12); for (let i = 0; i < k; i++) Q.box(L.WOOD, 0, h - 0.012, -d / 2 + (i + 0.5) * d / k, w, 0.014, d / k - 0.012, c, { bevel: 0.003, vary: 0.2, rot: false }); }
  Q.colBox(0, 0, 0, w, h, d, SURF.WOOD);
}
export function table(P, x, y, z, w, d, h = 0.42, o = {}) { const c = o.tint ?? 0xb3bbdb; const n = Math.round(w / 0.13); for (let i = 0; i < n; i++) P.box(L.WOOD, x - w / 2 + (i + 0.5) * w / n, y + h - 0.03, z, w / n - 0.006, 0.03, d, c, { bevel: 0.006, vary: 0.12 }); for (const a of [-1, 1]) { P.box(L.WOOD, x + a * (w / 2 - 0.05), y + h - 0.09, z, 0.03, 0.06, d - 0.1, c, {}); for (const b of [-1, 1]) P.box(L.WOOD, x + a * (w / 2 - 0.05), y, z + b * (d / 2 - 0.06), 0.045, h - 0.03, 0.045, c, { bevel: 0.006 }); } P.colBox(x, y + h - 0.06, z, w, 0.06, d, SURF.WOOD); }
export function stool(P, x, y, z, h = 0.34, ry = 0) { const Q = P.sub(x, y, z, ry), c = 0x939ec8; for (const a of [-1, 1]) for (const b of [-1, 1]) Q.box(L.WOOD, a * 0.14, 0, b * 0.14, 0.03, h, 0.03, c, {}); for (const a of [-1, 1]) { Q.box(L.WOOD, a * 0.14, h * 0.35, 0, 0.02, 0.025, 0.28, c, {}); Q.box(L.WOOD, 0, h * 0.5, a * 0.14, 0.28, 0.025, 0.02, c, {}); } Q.box(L.FABRIC, 0, h - 0.03, 0, 0.34, 0.035, 0.34, 0xaeb9e6, { bevel: 0.015 }); Q.colBox(0, 0, 0, 0.33, h, 0.33, SURF.WOOD); }
export function cushion(P, x, y, z, w, d, h, ry, tint, layer = L.KILIM) { const g = new THREE.SphereGeometry(1, 20, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), f = q => Math.sign(q) * Math.pow(Math.abs(q), 0.45); p.setXYZ(i, f(X), Math.sign(Y) * Math.pow(Math.abs(Y), 0.85), f(Z)); } g.computeVertexNormals(); P.geo(g, new THREE.Matrix4().compose(v3(x, y + h / 2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), v3(w / 2, h / 2, d / 2)), layer, tint, {}); P.colBox(x, y, z, w * 0.92, h * 0.85, d * 0.92, SURF.CLOTH, { ry }); }
export function rug(P, x, y, z, w, d, ry = 0, tint = 0xffffff) { const Q = P.sub(x, y, z, ry); Q.quad(L.KILIM, v3(-w / 2, 0.012, d / 2), v3(w / 2, 0.012, d / 2), v3(w / 2, 0.012, -d / 2), v3(-w / 2, 0.012, -d / 2), tint, { uv: [0, 0, Math.max(1, Math.round(w)), Math.max(1, Math.round(d))], n1: 8, n2: 14, disp: (u, v) => 0.008 * vnoise(u * 5 + x, v * 9 + z) + (Math.min(v, 1 - v, u, 1 - u) < 0.01 ? -0.012 : 0) }); }
export function rugOverRail(P, x, yTop, z, w, drop, ry = 0, tint = 0xffffff) { // hangs over a 0.27 m wide parapet
  const Q = P.sub(x, yTop, z, ry).soft(), t = 0.15, path = [[drop, -t - 0.012], [0.03, -t - 0.012], [-0.012, -t + 0.02], [-0.014, t - 0.02], [0.03, t + 0.012], [drop * 0.85, t + 0.014]]; let v = 0; const tot = path.reduce((s, p, i) => i ? s + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0, 0);
  const b = Q.batch(), n = 12, rows = [], W = new V(), pp = []; for (let i = 0; i < path.length - 1; i++) { const k = i === 0 || i === path.length - 2 ? 6 : 1; for (let j = 0; j < k; j++) pp.push([lerp(path[i][0], path[i + 1][0], j / k), lerp(path[i][1], path[i + 1][1], j / k)]); } pp.push(path[path.length - 1]);
  let pv = null; pp.forEach((q, i) => { if (pv) v += Math.hypot(q[0] - pv[0], q[1] - pv[1]); pv = q; const a = pp[Math.max(0, i - 1)], c = pp[Math.min(pp.length - 1, i + 1)], ty = -(c[0] - a[0]), tz = c[1] - a[1], nl = Math.hypot(ty, tz), row = []; for (let k = 0; k <= n; k++) { const u = k / n, hang = clamp(q[0] / drop, 0, 1), sway = Math.sin(u * 9 + x) * 0.012 * hang + (vnoise(u * 3 + x, i * 0.4) - 0.5) * 0.02 * hang; const p = new V((u - 0.5) * w * (1 - 0.02 * hang), -q[0], q[1] + Math.sign(q[1]) * Math.max(0, sway + 0.012 * hang)).applyMatrix4(Q.m); W.set(0, tz / nl, -ty / nl).transformDirection(Q.m); if (tz < 0) W.negate(); row.push(b.vert(p.x, p.y, p.z, W.x, W.y, W.z, u, v / tot * Math.max(1, Math.round(tot / w)), L.KILIM, ...[1, 1, 1].map((_, z2) => new THREE.Color(tint).toArray()[z2] * 255), 0)); } rows.push(row); });
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < n; k++) { b.tri(rows[i][k], rows[i + 1][k], rows[i + 1][k + 1]); b.tri(rows[i][k], rows[i + 1][k + 1], rows[i][k + 1]); }
}

// ---------- plants (modelled leaves, soft batch) ----------
const leafG = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.32, 0.08, -0.45, 0, 0.0, -0.5, 0.32, 0.08, -0.45, 0, -0.12, -1], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0.35, 0.93, 0, 0, 1, 0, -0.35, 0.93, 0, 0, 0.95, -0.3], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0.5, 0, 0, 0.45, 0.5, 0.5, 1, 0.45, 0.5, 1], 2)); g.setAttribute('color', new THREE.Float32BufferAttribute([0.7, 0.7, 0.7, 1.05, 1.05, 1.05, 0.85, 0.85, 0.85, 1.05, 1.05, 1.05, 1, 1, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]); return g; })();
export function leaf(S, p, yaw, pitch, roll, size, wid, tint, wind = 0.5) { S.geo(leafG, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')), v3(size * wid, size, size)), L.PLAIN, tint, { su: 0.2, vary: 0.25, dirt: wind }); }
export function bush(P, x, y, z, R, H, n, o = {}) { // rosette/shrub: leaves on arching stems
  const S = P.soft(), r = P.r, cols = o.cols || [0x5f7a35, 0x6f8a3c, 0x4c6a30, 0x86984a]; const stems = o.stems || Math.max(4, Math.round(n / 9)); let k = 0;
  for (let s = 0; s < stems; s++) { const a = s / stems * PI * 2 + r.sgn(0.5), sp = R * r.range(0.35, 1), top = H * r.range(0.65, 1), pts = []; for (let i = 0; i <= 4; i++) { const t = i / 4; pts.push(v3(x + Math.cos(a) * sp * t * t * (o.droop ? 1.2 : 1), y + (o.droop ? top * (t * 2 - t * t * 2.6) * 0.8 : top * t * (1.15 - 0.15 * t)), z + Math.sin(a) * sp * t * t)); } P.det().tube(L.PLAIN, pts, t => 0.004 * (1.3 - t), 0x5a6034, { seg: 3, caps: false });
    const m = Math.round(n / stems); for (let i = 0; i < m; i++) { const t = r.range(0.25, 1.02) * 4, j = Math.min(3, Math.floor(t)), p = pts[j].clone().lerp(pts[j + 1], t - j); leaf(S, p, r() * 7, r.range(-0.5, 0.7) + (o.droop ? -0.5 : 0), r.sgn(0.5), (o.leaf || 0.07) * r.range(0.6, 1.25), o.wid || 0.8, r.pick(cols), 0.35 + 0.5 * t / 4); k++; } }
  if (o.flower) for (let i = 0; i < (o.nf || 9); i++) { const a = r() * 7, q = v3(x + Math.cos(a) * R * r.range(0.2, 0.9), y + H * r.range(0.75, 1.1), z + Math.sin(a) * R * r.range(0.2, 0.9)); for (let j = 0; j < 9; j++) leaf(S, q.clone().add(v3(r.sgn(0.02), r.sgn(0.015), r.sgn(0.02))), r() * 7, r.range(-0.2, 1.1), r.sgn(0.4), 0.032, 1.3, o.flower, 0.8); }
}
export function oliveTin(P, x, y, z, s = 1, kind = 0) { // 17 l olive-oil tin with a plant
  const w = 0.23 * s, h = 0.34 * s, r = P.r, ry = r.sgn(0.6), c = r.pick([0xa8ad30, 0x2f6b46, 0xb8392c, 0x2d5f8c, 0xcbd3da]); const Q = P.sub(x, y, z, ry);
  Q.box(L.PAINT, 0, 0, 0, w, h, w, c, { bevel: 0.014 }); Q.det().box(L.PLAIN, 0, h * 0.28, w / 2 - 0.001, w * 0.72, h * 0.42, 0.003, 0xd6dcf2, { bevel: 0.001 }); Q.det().box(L.PLAIN, 0, h * 0.42, w / 2 + 0.001, w * 0.4, h * 0.14, 0.003, c === 0xb8392c ? 0x2f6b46 : 0xa8321f, { bevel: 0.001 }); Q.box(L.PLAIN, 0, h - 0.03, 0, w - 0.02, 0.03, w - 0.02, 0x3b2a1e, {}); P.colBox(x, y, z, w, h, w, SURF.METAL, { ry });
  plantIn(P, x, y + h, z, s, kind);
}
export function plantIn(P, x, y, z, s, kind) {
  if (kind === 0) bush(P, x, y, z, 0.2 * s, 0.32 * s, 90, { flower: P.r.pick([0xd83a3a, 0xf08a9a, 0xe8e4e0, 0xe0503a]), leaf: 0.06, wid: 1.25 }); // geranium
  else if (kind === 1) bush(P, x, y, z, 0.16 * s, 0.42 * s, 150, { leaf: 0.035, wid: 0.75, cols: [0x4d8036, 0x5f9440, 0x3f6e2e], stems: 16 }); // basil
  else if (kind === 2) bush(P, x, y, z, 0.24 * s, 0.75 * s, 130, { leaf: 0.075, wid: 0.36, cols: [0x7f8c62, 0x8f9a72, 0x6b7a50], stems: 12 }); // olive / rosemary-like
  else if (kind === 3) { for (let i = 0; i < 14; i++) { const a = i * 2.4, q = P.r.range(0.5, 1); leaf(P.soft(), v3(x, y, z), a, 1.25 - 0.06 * i * q, 0, 0.36 * s * q, 0.28, 0x7d9276, 0.1); } } // aloe
  else bush(P, x, y, z, 0.3 * s, 0.35 * s, 130, { leaf: 0.06, wid: 0.8, droop: true, cols: [0x6f8f45, 0x88a552, 0x587a38] });
}
export function clayPot(P, x, y, z, r = 0.13, h = 0.22, kind = 1, s = 1) { P.lathe(L.CLAY, x, y, z, [[0, 0], [r * 0.68, 0], [r * 0.95, h * 0.78], [r * 1.08, h * 0.79], [r * 1.1, h], [r * 0.95, h], [r * 0.9, h * 0.86], [0, h * 0.86]], P.r.pick(CLAY), { seg: 20 }); P.lathe(L.PLAIN, x, y + h * 0.87, z, [[r * 0.92, 0], [0, 0.004]], 0x35261b, { seg: 12 }); P.colBox(x, y, z, r * 1.9, h, r * 1.9, SURF.TILE); if (kind >= 0) plantIn(P, x, y + h * 0.86, z, s, kind); }
export function vine(P, pts, n, o = {}) { // climbing vine along a polyline
  const S = P.soft(), r = P.r; P.tube(L.WOOD, pts, t => lerp(0.02, 0.006, t), 0x777a89, { seg: 5 }); for (let i = 0; i < n; i++) { const t = r() * (pts.length - 1), j = Math.floor(t), p = pts[j].clone().lerp(pts[Math.min(pts.length - 1, j + 1)], t - j); const s = o.spread || 0.16; p.add(v3(r.sgn(s), r.sgn(s * 0.7), r.sgn(s))); leaf(S, p, r() * 7, r.range(-0.9, 0.5), r.sgn(0.6), r.range(0.06, 0.12) * (o.big || 1), 1.15, r.pick([0x5d8a34, 0x78a040, 0x4a7430, 0xa39a3c, 0x90a844]), 0.7); }
}

// ---------- windows ----------
export function windowUnit(P, x, y, w, h, o = {}) { // on a wall whose surface is z=0, facing +z; draws surround, frame, glass standing in a 0.12 recess box
  const wood = o.wood ?? 0xcfd6d2, D = P, t = 0.05; const sur = o.surround ?? 0xdee0eb;
  D.box(L.STONE, x, y - 0.09, 0.05, w + 0.3, 0.09, 0.2, sur, { bevel: 0.014, col: o.sill === false ? undefined : SURF.STONE }); // sill, a cat can perch
  for (const s of [-1, 1]) D.box(L.PLASTER, x + s * (w / 2 + 0.06), y, 0.02, 0.12, h, 0.06, sur, { bevel: 0.01 }); D.box(L.PLASTER, x, y + h, 0.025, w + 0.3, 0.14, 0.09, sur, { bevel: 0.012 });
  D.box(L.GLASS, x, y + 0.02, -0.045, w - 0.02, h - 0.04, 0.05, o.glass ?? 0x20262a, { bevel: 0.002 });
  for (const s of [-1, 1]) D.box(L.WOOD, x + s * (w / 2 - t / 2), y, 0.0, t, h, 0.05, wood, {}); D.box(L.WOOD, x, y, 0.0, w, t, 0.05, wood, {}); D.box(L.WOOD, x, y + h - t, 0.0, w, t, 0.05, wood, {}); D.box(L.WOOD, x, y, 0.003, 0.055, h, 0.05, wood, {}); D.box(L.WOOD, x, y + h * 0.68, 0.003, w, 0.045, 0.045, wood, {});
  if (o.shutter) for (const s of [-1, 1]) { const sw = w / 2, Q = D.sub(x + s * (w / 2 + 0.08), y, 0.055, s * (o.open ?? -0.18)), c = o.shutter; const cx = s * sw / 2; for (const q of [-1, 1]) Q.box(L.WOOD, cx + q * (sw / 2 - 0.03), 0, 0, 0.055, h, 0.03, c, {}); for (const yy of [0, h * 0.5 - 0.03, h - 0.06]) Q.box(L.WOOD, cx, yy, 0, sw - 0.08, 0.06, 0.028, c, {}); const n = Math.floor(h / 0.055); for (let i = 1; i < n; i++) Q.det().box(L.WOOD, cx, i * h / n - 0.02, 0, sw - 0.1, 0.045, 0.007, c, { rx: -0.6, bevel: 0.001, vary: 0.08 }); }
  if (o.grille) for (let i = 0; i <= 5; i++) D.tube(L.RUST, [v3(x - w / 2 + i * w / 5, y, 0.09), v3(x - w / 2 + i * w / 5, y + h, 0.09)], 0.008, 0x5a5652, { seg: 5 });
}

// ---------- lines & lights ----------
export function stringLights(P, a, b, sag, n, lights) { const pts = catenary(a, b, sag, 18); P.det().tube(L.PLAIN, pts, 0.0045, 0x14120f, { seg: 4, caps: false }); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, k = t * 18, j = Math.floor(k), p = pts[j].clone().lerp(pts[j + 1], k - j); P.det().cyl(L.PLAIN, p.x, p.y - 0.05, p.z, 0.013, 0.05, 0x1b1916, { seg: 6 }); lights.push(new V(p.x, p.y - 0.075, p.z).applyMatrix4(P.m)); } }
export function cable(P, a, b, sag, r = 0.008, tint = 0x15151a) { P.det().tube(L.PLAIN, catenary(a, b, sag, 14), r, tint, { seg: 4, caps: false }); }

// Awning: sloped cloth panel on a frame, base edge at wall (z=0) falling to +z. Bouncy.
export function awning(P, x, y, z, w, d, drop, cA, cB, o = {}) {
  const S = P.soft(), n = Math.round(w / 0.3), s = w / n, m = 8; const top = (u, v) => y - drop * v - 0.055 * Math.sin(v * PI) * (0.6 + 0.4 * Math.sin(u * PI));
  const b = S.batch(), pt = new V(), nn = new V(); for (let i = 0; i < n; i++) { const c = new THREE.Color(i % 2 ? cA : cB), g = []; for (let j = 0; j <= m; j++) for (const q of [0, 1]) { const u = (i + q) / n, v = j / m, sc = Math.sin((i + q) * PI) * 0; pt.set(x - w / 2 + (i + q) * s, top(u, v) + sc, z + v * d).applyMatrix4(P.m); nn.set(0, d, drop).normalize().transformDirection(P.m); g.push(b.vert(pt.x, pt.y, pt.z, nn.x, nn.y, nn.z, (i + q) * s / 0.5, v * d / 0.5, L.FABRIC, c.r * 255, c.g * 255, c.b * 255, 0)); } for (let j = 0; j < m; j++) { const q = g[0] + j * 2; b.tri(q, q + 2, q + 1); b.tri(q + 1, q + 2, q + 3); }
    // scalloped valance
    const yb = top(0.5, 1), K = 5, r0 = []; for (let k = 0; k <= K; k++) { const u = k / K; for (const e of [0, 1]) { pt.set(x - w / 2 + (i + u) * s, yb - e * (0.12 + 0.07 * Math.sin(u * PI)), z + d + e * 0.012 * Math.sin(i * 1.7 + u * 3)).applyMatrix4(P.m); nn.set(0, 0, 1).transformDirection(P.m); r0.push(b.vert(pt.x, pt.y, pt.z, nn.x, nn.y, nn.z, (i + u) * s / 0.5, e * 0.4, L.FABRIC, c.r * 255, c.g * 255, c.b * 255, e * 60)); } } for (let k = 0; k < K; k++) { const q = r0[0] + k * 2; b.tri(q, q + 1, q + 2); b.tri(q + 2, q + 1, q + 3); } }
  for (const e of [-1, 0, 1]) P.tube(L.PAINT, [v3(x + e * w / 2 * 0.985, y - 0.03, z), v3(x + e * w / 2 * 0.985, y - drop * 0.5 - (e ? 0.075 : 0.1), z + d * 0.5), v3(x + e * w / 2 * 0.985, top(0.5, 1) - 0.03, z + d)], 0.016, 0xc4c5cb, { seg: 6 }); P.tube(L.PAINT, [v3(x - w / 2, top(0.5, 1) - 0.02, z + d), v3(x + w / 2, top(0.5, 1) - 0.02, z + d)], 0.02, 0xc4c5cb, { seg: 6 }); for (const e of [-1, 1]) P.tube(L.PAINT, [v3(x + e * w / 2 * 0.985, top(0.5, 0.9) - 0.04, z + d * 0.9), v3(x + e * w / 2 * 0.985, y - drop - 0.55, z)], 0.014, 0xc4c5cb, { seg: 5 });
  P.colQuad(v3(x - w / 2, y - drop - 0.02, z + d), v3(x + w / 2, y - drop - 0.02, z + d), v3(x + w / 2, y - 0.02, z), v3(x - w / 2, y - 0.02, z), SURF.CLOTH); P.colQuad(v3(x - w / 2, y - 0.1, z), v3(x + w / 2, y - 0.1, z), v3(x + w / 2, y - drop - 0.1, z + d), v3(x - w / 2, y - drop - 0.1, z + d), SURF.CLOTH);
}
