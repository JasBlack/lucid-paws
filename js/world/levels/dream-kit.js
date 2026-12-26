// Things the dream is built from. Same rules as js/world/kit.js: a Pen draws in its local frame and writes a simplified collider where paws can go.
import * as THREE from 'three';
import { L, SURF, TILE_M, v3, lerp, clamp, smooth, vnoise, rng } from '../util.js';
import { headGeometry, EYE } from '../../fx/heads.js';
import { PAT, PAT2, PALS, code } from './dream-look.js';
const V = THREE.Vector3, PI = Math.PI, W = 0xffffff, CREAM = 0xffffff; export const IVORY = 0xffffff;

// ---------- walkable tops ----------
// flat panel, top at y. Surface metres are centred on it, v runs forward (-z)
export function panel(P, layer, x, y, z, w, d, tint, pat, pal, o = {}) {
  const t = TILE_M[layer], n1 = Math.max(1, Math.round(w / 1.6)), n2 = Math.max(1, Math.round(d / 1.6)), ov = o.v0 ?? 0;
  P.quad(layer, v3(x - w / 2, y, z + d / 2), v3(x + w / 2, y, z + d / 2), v3(x + w / 2, y, z - d / 2), v3(x - w / 2, y, z - d / 2), tint, { uv: o.uv01 ? [0, 0, 1, 1] : [-w / 2 / t, (-d / 2 + ov) / t, w / 2 / t, (d / 2 + ov) / t], n1, n2, dirt: code(pat, pal) });
}
// a floating floor: patterned panel in a pale enamel lip. The lip is the promise "paws can land here" and is the same all through the dream
export function pad(P, x, y, z, w, d, o = {}) {
  const h = o.h ?? 0.34, lip = o.lip ?? 0.06, tr = o.trim ?? CREAM, T = { bevel: 0.016, dirt: code(PAT.TRIM, o.pal ?? 0), ou: 0, ov: 0 };
  P.box(L.PLAIN, x, y - 0.055, z + d / 2 - lip / 2, w, 0.055, lip, tr, T); P.box(L.PLAIN, x, y - 0.055, z - d / 2 + lip / 2, w, 0.055, lip, tr, T);
  for (const s of [-1, 1]) P.box(L.PLAIN, x + s * (w / 2 - lip / 2), y - 0.055, z, lip, 0.055, d - lip * 2, tr, T);
  panel(P, o.layer ?? L.PLAIN, x, y - 0.002, z, w - lip * 1.8, d - lip * 1.8, o.tint ?? IVORY, PAT.TOP, o.pal ?? 0, { v0: o.v0 });
  P.box(L.PLAIN, x, y - h, z, w - 0.05, h - 0.05, d - 0.05, W, { bevel: 0.03, skip: 'y+', seg: 1, ou: 0, ov: 0, dirt: code(o.pat ?? ((o.pal ?? 0) % 4 ? PAT.WAVES : PAT.CHECK), o.pal ?? 0) });
  P.colBox(x, y - h, z, w, h, d, o.surf ?? SURF.STONE);
}
export function hung(P, top, f) { const v0 = P.vis.verts; f(); const p0 = P.at(0, top, 0).y; (P.w.hang ||= []).push([v0, P.vis.verts, p0]); }     // everything drawn in f sways below `top`

// rounded rectangle ring, 0..1 -> point
const rrect = (u, w, d) => { const a = u * PI * 2, c = Math.cos(a), s = Math.sin(a), k = 6, q = Math.pow(Math.abs(c) ** k + Math.abs(s) ** k, -1 / k); return [c * q * w / 2, s * q * d / 2]; };
// lofted surface through rings [(u) => [x, y, z]]; uv metres, smooth normals
export function loft(P, layer, rings, n, tint, o = {}) {
  const b = P.batch(), t = o.unit ? 1 : TILE_M[layer], pts = rings.map(r => { const a = []; for (let i = 0; i <= n; i++) a.push(new V(...r(i / n))); return a; }), N = new V(), A = new V(), B = new V(), c = new THREE.Color(tint), ids = [], m = rings.length, d = (o.dirt ?? 0) * 255; let vv = o.v0 ?? 0;
  for (let j = 0; j < m; j++) { const row = []; let uu = 0; if (j) vv += pts[j][0].distanceTo(pts[j - 1][0]) * (o.vs ?? 1); for (let i = 0; i <= n; i++) {
    const q = pts[j][i], im = i === 0 ? n - 1 : i - 1, ip = i === n ? 1 : i + 1; A.copy(pts[j][o.open ? Math.min(n, i + 1) : ip]).sub(pts[j][o.open ? Math.max(0, i - 1) : im]); B.copy(pts[Math.min(m - 1, j + 1)][i]).sub(pts[Math.max(0, j - 1)][i]); N.crossVectors(A, B); if (o.flip) N.negate(); if (N.lengthSq() < 1e-12) N.set(0, o.flip ? 1 : -1, 0); N.normalize().transformDirection(P.m);
    if (i) uu += pts[j][i].distanceTo(pts[j][i - 1]); const w = q.clone().applyMatrix4(P.m), s = o.shade ? o.shade(i / n, j / (m - 1)) : 1; const col = o.color ? c.set(o.color(i / n, j / (m - 1))) : c;
    row.push(b.vert(w.x, w.y, w.z, N.x, N.y, N.z, o.uv ? o.uv(i / n, j / (m - 1))[0] : uu / t, o.uv ? o.uv(i / n, j / (m - 1))[1] : vv / t, layer, col.r * 255 * s, col.g * 255 * s, col.b * 255 * s, d)); } ids.push(row); }
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = ids[j][i], e = ids[j][i + 1], f = ids[j + 1][i + 1], g = ids[j + 1][i]; o.flip ? (b.tri(a, f, e), b.tri(a, g, f)) : (b.tri(a, e, f), b.tri(a, f, g)); }
}
// torn root of a building: masonry that narrows and frays
export function root(P, x, y, z, w, d, depth, o = {}) {
  const sd = P.r() * 50, K = o.rings ?? 7, rings = []; for (let j = 0; j <= K; j++) { const t = j / K, k = lerp(1, 0.10, Math.pow(t, o.pow ?? 1.25)); rings.push(u => { const a = Math.cos(u * PI * 2), b = Math.sin(u * PI * 2), n = vnoise(a * 2.2 + sd, b * 2.2 + t * 4) - 0.5, [px, pz] = rrect(u, w * k, d * k), q = 1 + n * 0.75 * smooth(0, 0.25, t); return [x + px * q, y - depth * t - (vnoise(a * 4 + sd + 9, b * 4 + j) - 0.5) * 0.9 * smooth(0, 0.2, t), z + pz * q]; }); }
  loft(P, o.layer ?? L.BRICKED, rings, 26, o.tint ?? 0xcacedf, { dirt: code(PAT.REAL, o.pal ?? 0), shade: (u, v) => 1 - 0.55 * v });
}
// a piece of an Istanbul house hanging under a roof: facades with lit windows, then the torn root
export function house(P, x, y, z, w, d, o = {}) {
  const st = o.floors ?? 1, H = st * 3.0, r = P.r, tint = o.tint ?? 0xe8b0a8;
  hung(P, y, () => {
    for (const [cx, cz, ry, l] of [[x, z + d / 2, 0, w], [x, z - d / 2, PI, w], [x + w / 2, z, PI / 2, d], [x - w / 2, z, -PI / 2, d]]) { const Q = P.sub(cx, 0, cz, ry), nx = Math.max(1, Math.round(l / 2.9)), ou = 64 * (r() * 4 | 0) + (r() * 40 | 0), ov = r() * 20 | 0; Q.quad([L.FACADE, L.FACADE2][r() * 2 | 0], v3(-l / 2, y - H, 0), v3(l / 2, y - H, 0), v3(l / 2, y, 0), v3(-l / 2, y, 0), tint, { uv: [ou, ov, ou + nx, ov + st], n1: 3, n2: st * 4, dirt: code(PAT.WINDOW, o.pal ?? 0) }); }
    P.box(L.STONE, x, y - 0.16, z, w + 0.22, 0.16, d + 0.22, 0xdcdfed, { bevel: 0.03, dirt: code(PAT.REAL, o.pal ?? 0) });
    root(P, x, y - H, z, w, d, o.root ?? 3.4, { tint, pal: o.pal });
  });
}
// enamel that has run over an edge: a curtain with a wandering lower hem, along a -> b (outside is to the right of a -> b seen from above)
export function drip(P, a, b, len, tint, pal = 0, o = {}) {
  const l = a.distanceTo(b), n = Math.max(8, Math.round(l / 0.11)), dir = b.clone().sub(a).normalize(), out = v3(-dir.z, 0, dir.x).negate(), sd = P.r() * 90; const B = P.batch(), c = new THREE.Color(tint), dc = code(PAT.MELT, pal) * 255; const hem = i => { const x = i / n * l; const k = Math.pow(vnoise(x * 2.3 + sd, 1.5), 1.7) * 1.5 + 0.10; return len * k * (0.35 + 0.65 * Math.sin(clamp(i / n, 0.04, 0.96) * PI) ** 0.3); };
  const id = []; for (let i = 0; i <= n; i++) { const h = hem(i), th = 0.022 + 0.02 * Math.min(1, h), dh = (hem(Math.min(n, i + 1)) - hem(Math.max(0, i - 1))) * 1.2; const row = []; for (let j = 0; j <= 5; j++) { const t = j / 5, y = -h * Math.sin(t * PI / 2), bul = th * (0.5 + 0.9 * t * t) * (j === 5 ? 0.3 : 1); const p = a.clone().addScaledVector(dir, i / n * l).addScaledVector(out, bul); p.y += y; const N = out.clone().addScaledVector(dir, dh * t * 0.8).add(v3(0, -0.9 * t * t, 0)).normalize().transformDirection(P.m); p.applyMatrix4(P.m); row.push(B.vert(p.x, p.y, p.z, N.x, N.y, N.z, i / n * l / 1.2, y / 1.2, L.PLAIN, c.r * 255, c.g * 255, c.b * 255, dc)); } id.push(row); }
  for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const p = id[i][j], q = id[i + 1][j], r = id[i + 1][j + 1], s = id[i][j + 1]; B.tri(p, s, r); B.tri(p, r, q); }
}
export function drips(P, x, y, z, w, d, len, tint, pal) { const a = [v3(x - w / 2, y, z + d / 2), v3(x + w / 2, y, z + d / 2), v3(x + w / 2, y, z - d / 2), v3(x - w / 2, y, z - d / 2)]; for (let i = 0; i < 4; i++) drip(P, a[i], a[(i + 1) % 4], len, tint, pal); }

// ---------- books ----------
export function book(P, x, y, z, w, h, d, ry, tint, o = {}) { // top of the cover at y, spine on -x
  const Q = P.sub(x, y, z, ry), c = Math.min(0.055, h * 0.16), B = { bevel: 0.014, dirt: code(PAT.REAL, o.pal ?? 0) }; Q.box(L.FABRIC, 0, -c, 0, w, c - 0.002, d, tint, { ...B, skip: 'y+' }); panel(Q, L.FABRIC, 0, 0, 0, w - 0.03, d - 0.03, tint, PAT.FOIL, o.pal ?? 0, { uv01: true });
  Q.box(L.FABRIC, 0, -h, 0, w, c, d, tint, B); { const n = 7, r = h / 2, rg = z2 => u => { const a = PI / 2 + u * PI; return [-w / 2 + 0.01 + Math.cos(a) * r * 0.45, -r + Math.sin(a) * r, z2]; }; loft(Q, L.FABRIC, [rg(d / 2), rg(-d / 2)], n, tint, { open: true, dirt: B.dirt, flip: false }); }
  const t = TILE_M[L.PLASTER], pg = (a, b2, e, f, l) => Q.quad(L.PLASTER, a, b2, e, f, 0xf3efff, { uv: [0, 0, l / t, h / t], dirt: code(PAT.PAGES, o.pal ?? 0) }), i = 0.05, y0 = -h + c, y1 = -c, X = w / 2 - i, Z = d / 2 - i, X0 = -w / 2 + 0.03; pg(v3(X, y0, Z), v3(X, y0, -Z), v3(X, y1, -Z), v3(X, y1, Z), d); pg(v3(X0, y0, Z), v3(X, y0, Z), v3(X, y1, Z), v3(X0, y1, Z), w); pg(v3(X, y0, -Z), v3(X0, y0, -Z), v3(X0, y1, -Z), v3(X, y1, -Z), w);
  if (o.col !== false) Q.colBox(0, -h, 0, w, h, d, SURF.WOOD);
}
export const COVERS = [0xd0104a, 0x0a8f98, 0x5a22d8, 0x1233d6, 0x0a8a5a, 0xc42aa8, 0xe8f53a, 0x0a2a8c];
export function pile(P, x, y, z, w, d, n, o = {}) { // a column of books below a floor, each a little askew
  const r = P.r; let yy = y, k = r() * 8 | 0; hung(P, y, () => { for (let i = 0; i < n; i++) { const h = r.range(0.32, 0.62), s = 1 - i * 0.03; book(P, x + r.sgn(0.16), yy, z + r.sgn(0.16), w * s * r.range(0.86, 1.04), h, d * s * r.range(0.86, 1.04), r.sgn(0.16), COVERS[(k + i) % 8], { col: false, pal: o.pal }); yy -= h + 0.004; } });
}

// ---------- sardines and their tins ----------
export function sardine(seg = 10, ribs = 14, layer = L.PLAIN, dirt = code(PAT.SCALES, PALS.sea), fin = 1) { // about 1 m long, nose to -z: a plain geometry with the world attributes
  const pos = [], nor = [], uv = [], ti = [], ix = []; const prof = t => Math.pow(Math.sin(Math.min(1, t * 0.94 + 0.03) * PI), 0.62) * (1 - 0.28 * t); const push = (x, y, z, nx, ny, nz, u, v, k, d = dirt) => { pos.push(x, y, z); nor.push(nx, ny, nz); uv.push(u, v); ti.push(...k.map(c => Math.sqrt(c) * 255), d * 255); return pos.length / 3 - 1; };
  for (let j = 0; j <= ribs; j++) { const t = j / ribs, z = -0.5 + t * 0.86, h = 0.125 * prof(t) + 0.004, w = 0.062 * prof(t) + 0.003; for (let i = 0; i <= seg; i++) { const a = i / seg * PI * 2, c = Math.cos(a), s = Math.sin(a), back = smooth(0.25, 0.7, s), belly = smooth(-0.3, -0.8, s), k = [lerp(1, 0.20, back) * lerp(1, 1.1, belly), lerp(1, 0.34, back), lerp(1, 0.42, back)].map(q => Math.min(1, q)); const g = Math.abs(t - 0.2) < 0.02 ? 0.5 : 1; push(c * w, s * h, z, c / w * 0.06, s / h * 0.12, (t - 0.45) * 0.5, z / 1.2 * 1, (s * h * 2.2) / 1.2, k.map(q => q * g)); } }
  for (let j = 0; j < ribs; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const flat = (P3, k) => { for (const f of [1, -1]) { const q = P3.map(p => push(p[0] + f * 0.0015, p[1], p[2], f, 0, 0, p[2], p[1], k)); for (let i = 1; i < q.length - 1; i++) f > 0 ? ix.push(q[0], q[i + 1], q[i]) : ix.push(q[0], q[i], q[i + 1]); } };
  flat([[0, 0.012, 0.33], [0, 0.15 * fin, 0.50], [0, 0.035, 0.42], [0, 0, 0.40]], [0.5, 0.6, 0.65]); flat([[0, 0, 0.40], [0, -0.035, 0.42], [0, -0.15 * fin, 0.50], [0, -0.012, 0.33]], [0.5, 0.6, 0.65]); flat([[0, 0.105, -0.08], [0, 0.175, 0.04], [0, 0.10, 0.10]], [0.4, 0.5, 0.55]); flat([[0, -0.09, 0.12], [0, -0.135, 0.22], [0, -0.06, 0.24]], [0.5, 0.6, 0.65]);
  for (const s of [-1, 1]) for (const [r, o, k, d] of [[0.026, 0, [0.9, 0.85, 0.6], code(PAT.REAL)], [0.015, 0.004, [0.01, 0.01, 0.015], code(PAT.REAL)]]) { const c = push(s * (0.044 + o), 0.022, -0.405, s, 0, -0.2, 0, 0, k, d), q = []; for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; q.push(push(s * (0.040 + o), 0.022 + Math.sin(a) * r, -0.405 + Math.cos(a) * r, s, 0, -0.2, 0, 0, k, d)); } for (let i = 0; i < 9; i++) s > 0 ? ix.push(c, q[(i + 1) % 9], q[i]) : ix.push(c, q[i], q[(i + 1) % 9]); }
  const g = new THREE.BufferGeometry(), N = pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.normalizeNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aTint', new THREE.BufferAttribute(Uint8Array.from(ti, v => clamp(v + 0.3, 0, 255)), 4, true)); g.setAttribute('aLayer', new THREE.BufferAttribute(new Uint8Array(N).fill(layer), 1)); g.setIndex(ix); g.computeBoundingSphere(); return g;
}
export function bake(P, g, m) { // writes a geometry that already carries tint and layer into a pen
  const b = P.batch(), M = new THREE.Matrix4().multiplyMatrices(P.m, m), N = new THREE.Matrix3().getNormalMatrix(M), p = new V(), n = new V(), A = g.attributes, base = b.verts, q = v => (v / 255) ** 2 * 255; for (let i = 0; i < A.position.count; i++) { p.fromBufferAttribute(A.position, i).applyMatrix4(M); n.fromBufferAttribute(A.normal, i).applyMatrix3(N).normalize(); const t = A.aTint.array, k = i * 4; b.vert(p.x, p.y, p.z, n.x, n.y, n.z, A.uv.getX(i), A.uv.getY(i), A.aLayer.array[i], q(t[k]), q(t[k + 1]), q(t[k + 2]), t[k + 3] + 0.3); }
  const ix = g.index; for (let i = 0; i < ix.count; i += 3) b.tri(base + ix.getX(i), base + ix.getX(i + 1), base + ix.getX(i + 2));
}
let fishG = null;
export function tin(P, x, y, z, w, l, o = {}) { // y = what the paws feel: the flanks of the fish. Open at both ends of the route, rims 0.22 above
  const h = 1.15, rim = o.rim ?? 0.22, Q = P.sub(x, y, z, o.ry || 0), pal = o.pal ?? PALS.sea, gold = 0xd1d73c, sil = 0xe7eaf6; fishG ||= sardine(16, 16, L.PLAIN, code(PAT.SCALES, PALS.sea), 0.7);
  const N = 48, out = q => u => { const [a, b] = rrect(u, w + q * 2, l + q * 2); return [a, b]; }; const ring = (q, yy, end) => u => { const [a, b] = out(q)(u), e = smooth(l / 2 - 0.55, l / 2 - 0.1, Math.abs(b)); return [a, yy === null ? lerp(rim, 0.012, e) + end : yy, b]; };
  const uv = (u, v) => [u * (w + l) * 2 / 1.2, v * h / 1.2]; loft(Q, L.PLAIN, [ring(-0.10, -h - 0.02, 0), ring(0, -h + 0.06, 0), ring(0, -0.22, 0)], N, o.tint ?? gold, { dirt: code(o.pat ?? PAT.HEADS, pal), uv, flip: true }); loft(Q, L.PAINT, [ring(0, -0.22, 0), ring(0.0, null, -0.03), ring(0.03, null, -0.02), ring(0.035, null, 0.005), ring(-0.01, null, 0.012), ring(-0.035, null, 0), ring(-0.035, -0.10, 0)], N, sil, { dirt: code(PAT.TRIM, pal), flip: true });
  if (!o.shut) { const n = 2, rows = Math.max(1, Math.round((l - 0.1) / 2.0)), fl = (l - 0.1) / rows, fw = 0.46; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) bake(Q, fishG, new THREE.Matrix4().compose(v3((i ? 1 : -1) * (w / 2 - 0.27), -0.085 + P.r.sgn(0.006), -l / 2 + 0.05 + (j + 0.52) * fl), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (i + j) % 2 ? 0 : PI, (i % 2 ? 1 : -1) * PI / 2 + P.r.sgn(0.05), 'YZX')), v3(fw / 0.215, fw / 0.255, fl * 1.06))); panel(Q, L.PLAIN, 0, -0.028, 0, w - 0.07, l - 0.07, W, PAT.TOP, pal); for (const s of [-1, 1]) P.sub(x, y, z, o.ry || 0).box(L.PLAIN, s * (w / 2 - 0.52), -0.03, 0, 0.03, 0.034, l - 0.5, CREAM, { bevel: 0.008, dirt: code(PAT.TRIM, pal) }); }
  else { panel(Q, L.PLAIN, 0, -0.004, 0, w - 0.06, l - 0.10, sil, o.top ?? PAT.HEADS, pal); }
  Q.colBox(0, -h, 0, w * 0.985, h, l * 0.985, SURF.METAL); if (!o.shut) for (const s of [-1, 1]) Q.colBox(s * (w / 2 - 0.02), -0.1, 0, 0.05, rim + 0.1, l - 1.1, SURF.METAL);
}
export function lidBand(P, x, y, z, w, l, clear, pal = PALS.sea) { // what is left of a peeled lid: a sheet at `clear` above the floor, rolled up at both ends
  const r = 0.27, n = 30, sheet = []; for (const s of [1, -1]) { const pr = []; for (let i = 0; i <= n; i++) { const a = i / n * PI * 3.4, q = r - 0.055 * i / n * 1.7; pr.push([s * (l / 2) + s * Math.sin(a) * q, clear + 0.012 + r - Math.cos(a) * q]); } if (s > 0) sheet.unshift(...pr.reverse()); else sheet.push(...pr); }
  const th = 0.016, X = w / 2 - 0.005, Q = P.sub(x, y, z), rg = (sx, off) => u => { const k = Math.min(sheet.length - 1, Math.round(u * (sheet.length - 1))), a = sheet[Math.max(0, k - 1)], b = sheet[Math.min(sheet.length - 1, k + 1)], nx = b[1] - a[1], ny = -(b[0] - a[0]), q = Math.hypot(nx, ny) || 1; return [sx, sheet[k][1] + ny / q * off * -1, sheet[k][0] + nx / q * off * -1]; };
  const m = sheet.length - 1, uv = (u, v) => [(v - 0.5) * w / 1.2, u * 6 / 1.2]; loft(Q, L.PAINT, [rg(-X, th), rg(X, th)], m, 0xd9df3e, { open: true, uv, dirt: code(PAT.TRIM, pal) }); loft(Q, L.PLAIN, [rg(-X, 0), rg(X, 0)], m, 0xd9df3e, { open: true, uv, flip: true, dirt: code(PAT.WAVES, pal) });
  Q.colBox(0, clear, 0, w, 0.05, l, SURF.METAL); for (const s of [-1, 1]) Q.colBox(0, clear, s * l / 2, w, r * 2 + 0.02, r * 1.7, SURF.METAL);
}

// ---------- doors ----------
export const DOORS = [0xf0106c, 0x1233d6, 0x1fd6d2, 0xeaff3b, 0x8a3cff, 0xff7ad0, 0x00b36a];
export function doorFrame(P, x, y, z, w, h, tint, o = {}) { const t = 0.13, d = 0.24, c = { bevel: 0.02, dirt: code(PAT.TRIM, o.pal ?? PALS.ember) }; for (const s of [-1, 1]) { P.box(L.PLAIN, x + s * (w / 2 + t / 2), y, z, t, h + t, d, tint, { ...c, col: o.col === false ? undefined : SURF.WOOD }); } P.box(L.PLAIN, x, y + h, z, w, t, d, tint, { ...c, col: o.col === false ? undefined : SURF.WOOD }); P.box(L.PLAIN, x, y + h + t, z, w + t * 2 + 0.16, 0.07, d + 0.12, tint, c); }
export function doorLeaf(P, x, y, z, w, h, tint, o = {}) { // panelled leaf, hinge at x, spreads to +x
  const t = 0.05, dc = code(PAT.REAL, o.pal ?? 0), c = { bevel: 0.008, dirt: dc }, k = new THREE.Color(tint), lt = k.clone().lerp(new THREE.Color(1, 1, 1), 0.18); P.box(L.PAINT, x + w / 2, y, z, w, h, t * 0.6, k, c); const st = 0.13 * w; for (const xx of [st / 2, w / 2, w - st / 2]) P.box(L.PAINT, x + xx, y, z, st, h, t, lt, c); for (const f of [0, 0.40, 0.62, 1]) P.box(L.PAINT, x + w / 2, y + f * (h - st), z, w, st, t * 1.02, lt, c); for (const s of [-1, 1]) { P.geo(new THREE.SphereGeometry(0.05, 12, 8), new THREE.Matrix4().makeTranslation(x + w - st / 2, y + h * 0.46, z + s * 0.075), L.PAINT, 0xd3d93d, { dirt: code(PAT.TRIM, 0) }); }
}

// ---------- wool ----------
export function yarnBall(P, x, y, z, R, tint, o = {}) { // y = its highest point
  const c = v3(x, y - R, z), g = new THREE.SphereGeometry(R, 40, 26), dc = code(PAT.YARN, o.pal ?? PALS.wool); P.geo(g, new THREE.Matrix4().makeTranslation(c.x, c.y, c.z), L.YARN, tint, { su: 2 * PI * R, sv: PI * R, dirt: dc }); const r = P.r, nS = o.strands ?? 13;
  for (let k = 0; k < nS; k++) { const ax = v3(r.sgn(1), r.sgn(1), r.sgn(1)).normalize(), e = v3(0, 1, 0).cross(ax).normalize(), h = ax.clone().cross(e), off = r.sgn(0.5) * R, a0 = r() * 7; for (let j = 0; j < 3; j++) { const q = off + (j - 1) * 0.085, rr = Math.sqrt(Math.max(0.01, R * R - q * q)) - 0.004, pts = []; for (let i = 0; i <= 26; i++) { const a = a0 + i / 26 * PI * 1.7; pts.push(e.clone().multiplyScalar(Math.cos(a) * rr).addScaledVector(h, Math.sin(a) * rr).addScaledVector(ax, q).add(c)); } P.tube(L.YARN, pts, 0.040, tint, { seg: 5, caps: false, dirt: dc }); } }
  P.collide.geo(new THREE.SphereGeometry(R + 0.018, 28, 20), new THREE.Matrix4().multiplyMatrices(P.m, new THREE.Matrix4().makeTranslation(c.x, c.y, c.z)), SURF.PLANT);
}
export function thread(P, a, b, tint, out, r = 0.04) { // a yarn zip line; a and b on top of the thread
  const n = 24, pts = []; for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(b, t); p.y -= r; pts.push(p); } const dc = code(PAT.YARN, PALS.wool); for (let k = 0; k < 2; k++) { const tw = []; for (let i = 0; i <= n * 8; i++) { const t = i / (n * 8), p = a.clone().lerp(b, t), q = t * a.distanceTo(b) * 9 + k * PI; p.y += -r + Math.sin(q) * r * 0.42; p.x += Math.cos(q) * r * 0.42; tw.push(p); } P.tube(L.YARN, tw, r * 0.62, tint, { seg: 5, dirt: dc }); }
  P.tubeCol(pts, r, SURF.ROPE); out.ropes.push({ pts: pts.map(p => p.clone().applyMatrix4(P.m)), radius: r });
}
export function needle(P, x, y, z, tint = 0xe3eaff, lean = 0.05) { // a sewing needle planted where a thread begins: the cat runs through its eye
  const Q = P.sub(x, y, z, 0, 0, lean), o = { seg: 12, dirt: code(PAT.TRIM, 0) }, pts = []; for (let i = 0; i <= 30; i++) { const a = -0.42 * PI + i / 30 * PI * 1.84; pts.push(v3(Math.cos(a) * 0.40, 0.44 + Math.sin(a) * 0.62, 0)); } Q.tube(L.PAINT, pts, 0.036, tint, { ...o, caps: true }); Q.tube(L.PAINT, [v3(0, 1.06, 0), v3(0, 1.3, 0), v3(0, 3.2, 0), v3(0, 4.3, 0)], t => 0.075 * (1 - t) ** 0.6 + 0.004, tint, o);
}
export function bar(P, x, y, z, w, out, o = {}) { // brass swing bar hung on two silk ribbons
  P.tube(L.PAINT, [v3(x - w / 2 - 0.08, y, z), v3(x + w / 2 + 0.08, y, z)], 0.020, 0xdae03f, { seg: 10, dirt: code(PAT.GLOW, 0) }); for (const s of [-1, 1]) { const X = x + s * (w / 2 + 0.05); P.geo(new THREE.SphereGeometry(0.060, 16, 10), new THREE.Matrix4().makeTranslation(x + s * (w / 2 + 0.10), y, z), L.PAINT, 0xd3d93d, { dirt: code(PAT.TRIM, 0) }); const H = o.h ?? 5, n = 12, rg = q => u => { const t = u; return [X + q * 0.03 * s + 0.05 * Math.sin(t * 9 + s) * t, y + t * H, z + q * 0.09 * Math.cos(t * 5) + 0.12 * Math.sin(t * 4) * t]; }; loft(P, L.FABRIC, [rg(-1), rg(1)], n, o.tint ?? 0xd8447a, { open: true, dirt: code(PAT.RAINBOW, 0) }); loft(P, L.FABRIC, [rg(-1), rg(1)], n, o.tint ?? 0xd8447a, { open: true, flip: true, dirt: code(PAT.RAINBOW, 0) }); }
  out.bars.push({ a: P.at(x - w / 2, y, z), b: P.at(x + w / 2, y, z) });
}

// ---------- creatures of the dream ----------
const attrs = (g, layer, f) => { const p = g.attributes.position, n = p.count, t = new Uint8Array(n * 4), uv = new Float32Array(n * 2), v = new V(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); const [c, d, u, w] = f(v, i); t.set(c.map(q => Math.sqrt(clamp(q, 0, 1)) * 255), i * 4); t[i * 4 + 3] = d * 255 + 0.3; uv[i * 2] = u; uv[i * 2 + 1] = w; } g.setAttribute('aTint', new THREE.BufferAttribute(t, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aLayer', new THREE.BufferAttribute(new Uint8Array(n).fill(layer), 1)); return g; };
export function giantHead(detail, pal) { // the head of fx/heads.js in fur, with glass eyes that follow the cat
  const s = headGeometry(detail, true), g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, s.attributes[k]); g.setIndex(s.index); const kind = s.attributes.aKind, E = new V();
  attrs(g, L.FABRIC, (v, i) => { const e = E.set(Math.abs(v.x) - EYE[0], v.y - EYE[1], v.z - EYE[2]), d = e.length(); if (kind.getX(i) > 0.5) return [[1, 1, 1], code(PAT2.STAR, pal), 0, 0]; if (d < EYE[3] * 1.06 && v.z > 0.40) return [[1, 1, 1], code(PAT2.EYE, pal), (v.x - Math.sign(v.x) * EYE[0]) / EYE[3], (v.y - EYE[1]) / EYE[3]]; const nose = Math.abs(v.x) < 0.085 && v.y < -0.165 && v.y > -0.275 && v.z > 0.55; if (nose) return [[1, 1, 1], code(PAT2.NOSE, pal), v.x, v.y]; return [[v.z > 0.05 ? 1 : 0.02, 1, 1], code(PAT2.FUR, pal), v.x, v.y]; });
  { const ix = g.index.array, t = g.attributes.aTint, a = Array.from(ix), pos = g.attributes.position; // the pattern code is flat per triangle: split shared corners where codes differ
    const P2 = [], N2 = [], T2 = [], U2 = [], I2 = [], map = new Map(); for (let i = 0; i < a.length; i += 3) { const c = [0, 1, 2].map(k => t.array[a[i + k] * 4 + 3]), eye = code(PAT2.EYE, pal) * 255 | 0, m = c.includes(eye) && c.filter(q => q === eye).length >= 2 ? eye : c[0] === c[1] ? c[0] : c[2] === eye ? c[0] : c[2]; for (let k = 0; k < 3; k++) { const id = a[i + k], key = id + ':' + m; let j = map.get(key); if (j === undefined) { j = P2.length / 3; map.set(key, j); const x = pos.getX(id), y = pos.getY(id), z = pos.getZ(id); P2.push(x, y, z); N2.push(g.attributes.normal.getX(id), g.attributes.normal.getY(id), g.attributes.normal.getZ(id)); T2.push(...t.array.slice(id * 4, id * 4 + 3), m); m === eye ? U2.push((x - Math.sign(x) * EYE[0]) / EYE[3], (y - EYE[1]) / EYE[3]) : U2.push(x, y); } I2.push(j); } }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); o.setAttribute('aTint', new THREE.BufferAttribute(Uint8Array.from(T2), 4, true)); o.setAttribute('aLayer', new THREE.BufferAttribute(new Uint8Array(P2.length / 3).fill(L.FABRIC), 1)); o.setIndex(I2); o.computeBoundingSphere(); return o; }
}
// one paw on a long arm, reaching up; palm faces +z. Star-shaped about its axis, so every ring is found by marching inwards
const sm = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, el = (x, y, z, a, b, c) => { const k = Math.hypot(x / a, y / b, z / c), q = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return q < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / q; };
export function giantPaw(pal, nr = 46, seg = 30) { // about 1 unit wide, the top of the toes at y = 0, arm down to -9
  const pads = (x, y, z) => { let d = el(x, y + 0.72, z - 0.37, 0.24, 0.19, 0.13); for (const [tx, ty] of [[-0.33, -0.36], [-0.12, -0.20], [0.12, -0.20], [0.33, -0.36]]) d = Math.min(d, el(x - tx, y - ty, z - 0.37, 0.085, 0.12, 0.11)); return d; };
  const f = (x, y, z) => { let d = Math.max(Math.hypot(x * 1.0, z * 1.1) - (0.34 + 0.018 * Math.max(0, -y - 1.2)), y + 0.7); d = sm(d, el(x, y + 0.70, z - 0.02, 0.50, 0.46, 0.40), 0.22); for (const [tx, ty, r] of [[-0.36, -0.40, 0.17], [-0.13, -0.22, 0.19], [0.13, -0.22, 0.19], [0.36, -0.40, 0.17]]) d = sm(d, el(x - tx, y - ty, z - 0.08, r, 0.23, 0.30), 0.06); return sm(d, pads(x, y, z), 0.03); };
  const ys = []; for (let j = 0; j <= nr; j++) { const t = j / nr; ys.push(t < 0.72 ? lerp(0.0, -1.5, t / 0.72) : lerp(-1.5, -9, Math.pow((t - 0.72) / 0.28, 1.4))); } const pos = [], nor = [], ix = [], cd = [];
  for (const y of ys) for (let i = 0; i <= seg; i++) { const a = i / seg * PI * 2, c = Math.cos(a), s = Math.sin(a); let r = 1.1; for (let k = 0; k < 60; k++) { const d = f(c * r, y, s * r); if (d < 1e-3) break; r -= Math.max(d * 0.75, 1e-3); if (r <= 0.002) { r = 0.002; break; } } const x = c * r, z = s * r, h = 0.01; const n = new V(f(x + h, y, z) - f(x - h, y, z), f(x, y + h, z) - f(x, y - h, z), f(x, y, z + h) - f(x, y, z - h)).normalize(); pos.push(x, y, z); nor.push(n.x, n.y, n.z); cd.push(pads(x, y, z) < 0.012 ? 1 : 0, a / 6.2832); }
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix); attrs(g, L.FABRIC, (v, i) => cd[i * 2] ? [[1, 0.5, 0.6], code(PAT2.NOSE, pal), 0, 0] : [[1, 1, 1], code(PAT2.SKIN, pal), cd[i * 2 + 1], v.y * 3]); g.computeBoundingSphere(); return g;
}
// a little marble cat, walking pose; legs carry their swing in uv.x (phase) and uv.y (lever)
export function marbleCat(P, pose = 0) { const d = code(PAT.REAL, PALS.bone), c = 0xeaedf6, E = (x, y, z, a, b, e, rx = 0) => P.geo(new THREE.SphereGeometry(1, 12, 9), new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), v3(a, b, e)), L.STONE, c, { dirt: d }); E(0, 0.215, 0.0, 0.058, 0.066, 0.19); E(0, 0.225, -0.12, 0.055, 0.066, 0.09); E(0, 0.22, 0.12, 0.058, 0.068, 0.085); E(0, 0.285, -0.215, 0.032, 0.05, 0.05, -0.7); E(0, 0.325, -0.265, 0.045, 0.042, 0.05); E(0, 0.312, -0.31, 0.020, 0.018, 0.022); for (const s of [-1, 1]) P.lathe(L.STONE, s * 0.026, 0.35, -0.25, [[0.018, 0], [0.002, 0.042]], c, { seg: 6, dirt: d });
  for (const [x, z, k] of [[-1, -0.13, 1], [1, -0.13, -1], [-1, 0.14, -1], [1, 0.14, 1]]) { const sw = Math.sin(pose) * k * 0.075, lift = Math.max(0, Math.cos(pose) * k) * 0.03; P.tube(L.STONE, [v3(x * 0.032, 0.2, z), v3(x * 0.034, 0.11, z + (z > 0 ? 0.03 : -0.005) + sw * 0.4), v3(x * 0.033, 0.03 + lift, z + sw), v3(x * 0.033, 0.012 + lift, z + sw - 0.022)], t => 0.028 - 0.015 * Math.min(1, t * 1.4), c, { seg: 6, dirt: d }); }
  P.tube(L.STONE, [v3(0, 0.24, 0.19), v3(0, 0.27, 0.29), v3(0.02, 0.36, 0.36), v3(0.01, 0.45, 0.35), v3(-0.02, 0.50, 0.30)], t => 0.018 - 0.008 * t, c, { seg: 6, dirt: d }); }

// ---------- gears ----------
export function gearTeeth(P, r, n, h, tint, o = {}) { const pal = o.pal ?? PALS.gold, dc = { dirt: code(PAT.REAL, pal), bevel: 0.03 }; for (let i = 0; i < n; i++) { const a = i / n * PI * 2; P.box(L.PAINT, Math.cos(a) * (r + 0.13), -h, Math.sin(a) * (r + 0.13), 0.42, h - 0.03, PI * 2 * r / n * 0.52, tint, { ...dc, ry: -a }); } }
export function disc(P, x, y, z, r, h, pat, pal, o = {}) { // round floor with the enamel lip
  P.lathe(L.PLAIN, x, y - h, z, [[0, 0], [r * 0.93, 0], [r, 0.05], [r, h - 0.02], [r - 0.02, h], [r - 0.09, h]], o.trim ?? CREAM, { seg: 56, dirt: code(PAT.TRIM, pal) }); const b = P.batch(), n = 56, q = [[0, 1]], R = r - 0.085, rs = [0.34, 0.67, 1]; const mk = (a, k) => { const X = Math.cos(a) * R * k, Z = -Math.sin(a) * R * k, p = P.at(x + X, y - 0.002, z + Z), N = v3(0, 1, 0).transformDirection(P.m), c = new THREE.Color(o.tint ?? IVORY); return b.vert(p.x, p.y, p.z, N.x, N.y, N.z, X / 1.2, -Z / 1.2, L.PLAIN, c.r * 255, c.g * 255, c.b * 255, code(PAT.TOP, pal) * 255); };
  const c0 = mk(0, 0), id = rs.map(k => { const a = []; for (let i = 0; i <= n; i++) a.push(mk(i / n * PI * 2, k)); return a; }); for (let i = 0; i < n; i++) { b.tri(c0, id[0][i], id[0][i + 1]); for (let j = 0; j < 2; j++) { b.tri(id[j][i], id[j + 1][i], id[j + 1][i + 1]); b.tri(id[j][i], id[j + 1][i + 1], id[j][i + 1]); } }
  if (o.col !== false) P.collide.geo(new THREE.CylinderGeometry(r, r * 0.95, h, 30), new THREE.Matrix4().multiplyMatrices(P.m, new THREE.Matrix4().makeTranslation(x, y - h / 2, z)), o.surf ?? SURF.METAL);
}

// a head in the middle of the best yawn of the year. The way through is real: 0.42 by 0.5 of its half width, along z
export function yawner(P, pal) {
  const Q = Object.create(P); Q.vis = P.w.two; const oy = -0.18, rx = 0.43, ry = 0.52, fur = code(PAT2.FUR, pal), pink = code(PAT2.NOSE, pal), T = PI * 2;
  const ring = (z, k, f) => u => { const a = u * T, c = Math.cos(a), s = Math.sin(a), X = 1.0 * (1 + 0.10 * Math.exp(-((s + 0.35) ** 2) * 6)), Y = s > 0 ? 0.86 : 0.98; return [c * lerp(rx * f, X, k), lerp(oy + s * ry * f, s * Y + 0.02, k), z]; };
  loft(Q, L.FABRIC, [ring(0.46, 0, 0.98), ring(0.55, 0, 1.03), ring(0.59, 0.10, 1.04), ring(0.57, 0.24, 1.02), ring(0.48, 0.50, 1), ring(0.32, 0.76, 1), ring(0.10, 0.94, 1), ring(-0.14, 1, 1), ring(-0.4, 0.93, 1), ring(-0.6, 0.7, 1), ring(-0.7, 0.4, 1), ring(-0.7, 0, 1.04)], 56, 0xffffff, { dirt: fur, flip: true, unit: true });
  loft(Q, L.FABRIC, [ring(0.55, 0, 1.03), ring(0.46, 0, 0.98), ring(0.0, 0, 1.0), ring(-0.7, 0, 1.04)], 40, 0xffffff, { dirt: pink, flip: true });
  for (const s of [-1, 1]) { loft(Q, L.FABRIC, [0, 0.35, 0.7, 0.93, 1].map(k => u => { const a = u * T, w = (1 - k) * 0.34 + 0.015 * (k < 1); return [s * (0.56 + 0.16 * k) + Math.cos(a) * w, 0.52 + 0.72 * k, 0.02 + Math.sin(a) * w * 0.55]; }), 18, 0xffffff, { dirt: fur, flip: true });
    const e = []; for (let i = 0; i <= 12; i++) { const a = PI * i / 12; e.push(v3(s * 0.48 + Math.cos(a) * 0.17, 0.50 - 0.02 + Math.sin(a) * 0.09, 0.43 - 0.06 * Math.sin(a))); } P.tube(L.PAINT, e, 0.022, 0x2a0a20, { seg: 8, dirt: code(PAT.REAL) });
    for (const i of [-1, 0, 1]) P.tube(L.PAINT, [v3(s * 0.52, -0.02 + i * 0.07, 0.55), v3(s * 1.0, 0.04 + i * 0.17, 0.62), v3(s * 1.45, -0.02 + i * 0.30, 0.52)], 0.009, 0xf0f4ff, { seg: 5, dirt: code(PAT.TRIM) });
    for (const [y, d] of [[oy + ry * 0.90, -1], [oy - ry * 0.90, 1]]) P.geo(new THREE.ConeGeometry(0.052, 0.17, 12), new THREE.Matrix4().makeRotationX(d < 0 ? PI : 0).setPosition(s * 0.17, y + d * 0.05, 0.47), L.PAINT, 0xf0f4ff, { dirt: code(PAT.TRIM) }); }
  Q.geo(new THREE.SphereGeometry(1, 18, 12), new THREE.Matrix4().makeScale(0.12, 0.075, 0.08).setPosition(0, oy + ry + 0.10, 0.60), L.PAINT, 0xffffff, { dirt: pink });
  loft(Q, L.FABRIC, [[0.1, -0.02], [0.4, 0.0], [0.62, 0.0], [0.78, 0.05], [0.84, 0.14], [0.80, 0.20]].map(([z, y], i) => u => { const a = u * T, w = [0.2, 0.22, 0.21, 0.18, 0.12, 0.02][i]; return [Math.cos(a) * w, oy - ry * 0.93 + y + Math.sin(a) * 0.035, z]; }), 16, 0xffffff, { dirt: pink });
}
