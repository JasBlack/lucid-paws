// Parts of Snow Day: pillows of snow, the sled channel, houses in winter coats, snow-cats, taxis under snow.
// The "dirt" byte of the world geometry says how the snow shader (snow-look.js) treats a surface.
import * as THREE from 'three';
import { L, SURF, TILE_M, v3, lerp, clamp, smooth, vnoise } from '../util.js';
import * as K from '../kit.js';
import { body } from '../course.js';
const PI = Math.PI, V = THREE.Vector3;
export const BARE = 0, GLOW = 9 / 255, SNOW = 30 / 255, ICE = 44 / 255;                 // everything above .2 collects snow on whatever faces up
export const WHITE = 0xffffff, SHADE = 0xbcb4e6, LEMON = 0xffd23c, LEMONGLOW = 0xb49a1c, FARSNOW = 0xd4d0f0;            // sunny yellow lines mark every roof of the route
// old timber houses of the Bosphorus: ochre, mustard, terracotta, brick red, cream and bare chestnut, and one teal among them
export const COAT = { berry: 0xc9583a, teal: 0x2f918c, ochre: 0xdf9a38, lilac: 0x8f5a38, sky: 0xe9b956, brick: 0xa83c30, mint: 0xf0d09a, rose: 0xe6a27c, plum: 0x74402e, butter: 0xf4deb2 };
export const TIMBER = 0x6e4630, TIMBER2 = 0x553524, REDBRICK = 0xb55a40, POLE = 0xf0e2cc;
export const c3 = c => { const q = new THREE.Color(c); return [q.r * 255, q.g * 255, q.b * 255]; }, _p = new V(), _n = new V();
export const put = (P, b, x, y, z, nx, ny, nz, u, v, layer, c, a) => { _p.set(x, y, z).applyMatrix4(P.m); _n.set(nx, ny, nz).transformDirection(P.m); return b.vert(_p.x, _p.y, _p.z, _n.x, _n.y, _n.z, u / TILE_M[layer], v / TILE_M[layer], layer, c[0], c[1], c[2], a * 255); };

// a pillow of snow on a rectangle: flat top at y, round shoulders that hang a little over the edge
export function cap(P, x, y, z, w, d, o = {}) {
  const t = o.t ?? 0.26, ov = o.ov ?? 0.07, hx = w / 2 + ov, hz = d / 2 + ov, s = Math.min(1, Math.min(hx, hz) / 0.5), cr = 0.34 * s, b = P.vis, ring = [], Q = o.ry ? P.sub(x, 0, z, o.ry) : P.sub(x, 0, z), sd = P.r() * 90;
  const edge = (ax, az, bx, bz, nx, nz) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / (o.step ?? 0.42))); for (let i = 0; i < n; i++) ring.push([lerp(ax, bx, i / n), lerp(az, bz, i / n), nx, nz]); };
  const arc = (cx, cz, a0) => { for (let i = 0; i < 4; i++) { const a = a0 + i / 4 * PI / 2; ring.push([cx + Math.cos(a) * cr, cz + Math.sin(a) * cr, Math.cos(a), Math.sin(a)]); } };
  arc(hx - cr, hz - cr, 0); edge(hx - cr, hz, -hx + cr, hz, 0, 1); arc(-hx + cr, hz - cr, PI / 2); edge(-hx, hz - cr, -hx, -hz + cr, -1, 0); arc(-hx + cr, -hz + cr, PI); edge(-hx + cr, -hz, hx - cr, -hz, 0, -1); arc(hx - cr, -hz + cr, PI * 1.5); edge(hx, -hz + cr, hx, hz - cr, 1, 0);
  const R = [[0.32, 0, 1], [0.13, -0.012, 0.95], [0.045, -0.045, 0.74], [0, -0.105, 0.28], [0.0, -0.175, -0.12], [0.06, -t, -0.75]], W = c3(o.tint ?? WHITE), B = c3(o.low ?? SHADE), ids = [], n = ring.length;
  R.forEach(([ins, dy, ny], k) => { const row = [], nh = Math.sqrt(1 - ny * ny); ring.forEach(([px, pz, nx, nz], i) => { const bulge = k > 1 ? (vnoise(px * 2.1 + sd, pz * 2.1) - 0.5) * 0.07 * s : 0, droop = k > 3 ? (vnoise(px * 1.6 + 9, pz * 1.6 + sd) - 0.4) * 0.16 * s : 0, e = ins * s - bulge; row.push(put(Q, b, px - nx * e, y + dy * (k > 1 ? Math.min(1, s + 0.2) : 1) - droop, pz - nz * e, nx * nh, ny, nz * nh, px - nx * e, pz - nz * e + dy, L.PLASTER, k > 3 ? B : W, SNOW)); }); ids.push(row); });
  const c = put(Q, b, 0, y, 0, 0, 1, 0, 0, 0, L.PLASTER, W, SNOW); for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.tri(c, ids[0][j], ids[0][i]); for (let k = 0; k < R.length - 1; k++) { b.tri(ids[k][i], ids[k][j], ids[k + 1][j]); b.tri(ids[k][i], ids[k + 1][j], ids[k + 1][i]); } }
  if (o.col !== false) P.colBox(x, y - t, z, w, t, d, o.surf ?? SURF.CONCRETE, { ry: o.ry });
}
const coneG = new THREE.ConeGeometry(1, 1, 5, 1, true).rotateX(PI).translate(0, -0.5, 0);
export function icicles(P, a, b, len = 0.35, step = 0.13) { // tips down, along the edge a -> b
  const n = Math.max(2, Math.round(a.distanceTo(b) / step)), D = P.det(), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) { if (P.r.chance(0.25)) continue; const p = a.clone().lerp(b, (i + P.r()) / n), l = len * P.r.range(0.3, 1) * (0.5 + vnoise(i * 0.35, p.y)), r = 0.012 + l * 0.05; D.geo(coneG, M.makeScale(r, l, r).setPosition(p.x, p.y, p.z), L.GLASS, 0xd4ecff, { su: 1, dirt: ICE }); }
}
// a building you land on: coloured walls (facade atlas), stone band, thick snow, icicles
const RUG = [[0xcf4030, 0x2f918c], [0x9c3430, 0xf6e6c8], [0x8f4030, 0xe9b060], [0xb8402e, 0xe9b956]];
export function block(P, x, z, w, d, y, bot, tint, o = {}) {
  body(P, x - w / 2, x + w / 2, z + d / 2, z - d / 2, y - 0.2, bot, tint, { cap: 0.5, shops: false, ...o }); P.box(L.PLAIN, x, y - 0.34, z, w + 0.1, 0.16, d + 0.1, o.band ?? LEMONGLOW, { bevel: 0.02, dirt: GLOW }); cap(P, x, y, z, w, d, { t: 0.3, ...o.cap_ });
  if (o.rug !== false && Math.min(w, d) > 2.4) { const q = Math.abs(Math.round(x * 5.3 + z * 2.9 + w * 11)); K.floorArt(P.det(), RUG[q % RUG.length], x, y + 0.006, z, w * 0.86, d * 0.84, q % 2 ? 1 : q % 3 ? 3 : 0, 2.6); } // carpets get washed in the first snow, so they lie on every roof
  if (o.ice !== 0) { const e = 0.04, yy = y - 0.24; icicles(P, v3(x - w / 2 - e, yy, z - d / 2 - e), v3(x + w / 2 + e, yy, z - d / 2 - e), o.ice ?? 0.4); icicles(P, v3(x - w / 2 - e, yy, z + d / 2 + e), v3(x + w / 2 + e, yy, z + d / 2 + e), o.ice ?? 0.4); }
}
export function chimney(P, x, y, z, w, d, h, o = {}) { K.chimney(P, x, y, z, w, d, h, { brick: 1, tint: o.tint ?? REDBRICK, ...o }); if (o.smoke !== false) P.out.smoke.push({ pos: P.at(x, y + h + 0.35, z), r: 0.16 * (o.s ?? 1), h: 3.4 * (o.s ?? 1), k: o.k ?? 0.8 }); }
// awning under powder: cloth you bounce on. Base edge at the wall (z = 0), falls towards +z. Stripes stay visible all round the snow
export function awning(P, y, w, d, drop, cA, cB = LEMON) {
  K.awning(P, 0, y, 0, w, d, drop, cA, cB); const b = P.vis, W = c3(WHITE), n = 14, m = 8, ids = [], top = (u, v) => y - drop * v - 0.055 * Math.sin(v * PI) * (0.6 + 0.4 * Math.sin(u * PI));
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / m, e = Math.min(1, Math.min(u, 1 - u) * w / 0.3) * Math.min(1, Math.min(v + 0.2, 1 - v) * d / 0.3), h = 0.085 * Math.sqrt(clamp(e, 0, 1)) + 0.02 * vnoise(u * 7, v * 5) * e, uu = 0.05 + u * 0.90, vv = v * (0.40 + 0.10 * Math.sin(u * 17) + 0.05 * Math.sin(u * 41)); ids.push(put(P, b, (uu - 0.5) * w, top(uu, vv) + 0.004 + h, vv * d, (u - 0.5) * (1 - e) * 1.2, 1, drop / d + (v > 0.7 ? (1 - e) : 0), uu * w, vv * d, L.PLASTER, W, SNOW)); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; b.tri(ids[a], ids[a + n + 1], ids[a + 1]); b.tri(ids[a + 1], ids[a + n + 1], ids[a + n + 2]); }
}

// ---------- the sled channel ----------
// segs: { len, turn: degrees (+ left), slope: degrees down, w: half width, kick: { up, len, gap, fall } }. Returns rows (local space) and the frame at the end
export function plot(st, segs, ds = 0.6) {
  const strips = []; let cur = { ...st }, raw = []; const sm = (a, k, sig) => a.map((_, i) => { let s = 0, w = 0; const r = Math.ceil(sig * 2.4); for (let j = -r; j <= r; j++) { const q = clamp(i + j, 0, a.length - 1), g = Math.exp(-j * j / (2 * sig * sig)); s += a[q][k] * g; w += g; } return s / w; });
  const flush = kick => { const n = raw.length, K_ = sm(raw, 'k', 3.4), S = sm(raw, 's', 2.6), W = sm(raw, 'w', 3), rows = []; let len = 0; for (let i = 0; i <= n; i++) { const j = Math.min(n - 1, i); let s = S[j]; if (kick) { const t = clamp((len - (n * ds - kick.len)) / kick.len, 0, 1); s = lerp(s, -Math.tan(kick.up * PI / 180), t * t * (3 - 2 * t)); } rows.push({ p: v3(cur.x, cur.y, cur.z), yaw: cur.yaw, k: K_[j], w: W[j], bank: clamp(K_[j] * 7.2, -0.5, 0.5), tag: raw[j].tag, s: len }); if (i < n) { cur.yaw += K_[j] * ds; cur.x -= Math.sin(cur.yaw) * ds; cur.z -= Math.cos(cur.yaw) * ds; cur.y -= s * ds; len += ds; } }
    strips.push(rows); raw = []; if (kick) { rows.kick = kick; cur.x -= Math.sin(cur.yaw) * kick.gap; cur.z -= Math.cos(cur.yaw) * kick.gap; cur.y -= kick.fall; } };
  for (const g of segs) { const n = Math.round(g.len / ds); for (let i = 0; i < n; i++) raw.push({ k: (g.turn || 0) * PI / 180 / g.len, s: Math.tan((g.slope || 0) * PI / 180), w: g.w ?? 1.7, tag: g.tag }); if (g.kick) flush(g.kick); } flush(null);
  return { strips, end: cur, path: strips.flatMap(r => r.filter((_, i) => !(i % 3) || i === r.length - 1).map(q => q.p.clone())) };
}
const right = y => v3(Math.cos(y), 0, -Math.sin(y));
export const spot = (r, x, h = 0) => r.p.clone().addScaledVector(right(r.yaw), x).add(v3(0, h + clamp(x, -r.w, r.w) * Math.tan(r.bank), 0)); // a point beside the centre line of a row
export function channel(P, rows, o = {}) {
  const b = P.vis, C = P.collide, W = c3(WHITE), B = c3(0xa9c6ec), I = c3(o.ice ?? 0xb4dcf6), S = c3(o.skirt ?? 0xa88a78), foot = o.foot ?? 0.9, SL = o.skirtL ?? L.STONE;
  const prof = w => [[-w - 0.62, 1.15], [-w - 0.36, 0.5], [-w, 0.15], [-w * 0.72, 0.035], [-w * 0.36, 0], [0, 0], [w * 0.36, 0], [w * 0.72, 0.035], [w, 0.15], [w + 0.36, 0.5], [w + 0.62, 1.15]], out = [[0.86, 1.22], [1.12, 1.08], [1.26, 0.7], [1.28, 0.35]];
  const at = (r, x, h) => spot(r, x, h), G = rows.map(r => prof(r.w).map(([x, h]) => at(r, x, h))), n = rows.length, wp = p => p.clone().applyMatrix4(P.m);
  // visible: the channel itself, polished blue down the middle
  const id = G.map((g, i) => g.map((p, k) => { const a = G[Math.max(0, i - 1)][k], e = G[Math.min(n - 1, i + 1)][k], l = g[Math.max(0, k - 1)], q = g[Math.min(10, k + 1)], N = q.clone().sub(l).cross(e.clone().sub(a)).normalize(); const mid = Math.abs(k - 5), c = mid < 2 ? I : W; return put(P, b, p.x, p.y, p.z, N.x, N.y, N.z, (k - 5) * 0.5, rows[i].s, L.PLASTER, c, mid < 2 ? ICE : SNOW); }));
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 10; k++) { b.tri(id[i][k], id[i][k + 1], id[i + 1][k + 1]); b.tri(id[i][k], id[i + 1][k + 1], id[i + 1][k]); }
  { const v = G.map(g => g.map(p => { const q = wp(p); return C.v(q.x, q.y, q.z); })); for (let i = 0; i < n - 1; i++) for (let k = 0; k < 10; k++) { C.tri(v[i][k], v[i][k + 1], v[i + 1][k + 1], SURF.CONCRETE); C.tri(v[i][k], v[i + 1][k + 1], v[i + 1][k], SURF.CONCRETE); } }
  for (const s of [-1, 1]) { // outer shoulder, skirt, and an unseen rail above the rim
    const L_ = rows.map((r, i) => { const e = G[i][s < 0 ? 0 : 10], q = [e, ...out.map(([x, h]) => at(r, s * (r.w + x), h)), at(r, s * (r.w + 1.28), 0.35), at(r, s * (r.w + 1.2), -foot)], R = right(r.yaw).multiplyScalar(s); return q.map((p, k) => { const [nh, ny] = [[0.1, 1], [0.1, 1], [0.6, 0.8], [1, 0.1], [1, -0.4], [1, 0], [1, 0]][k], h = Math.hypot(nh, ny); return put(P, b, p.x, p.y, p.z, R.x * nh / h, ny / h, R.z * nh / h, k > 4 ? r.s : k * 0.3, k > 4 ? p.y : r.s, k > 4 ? SL : L.PLASTER, k > 4 ? S : k > 2 ? B : W, k > 4 ? (o.skirtA ?? 1) : SNOW); }); });
    for (let i = 0; i < n - 1; i++) for (const k of [0, 1, 2, 3, 5]) { const a = L_[i][k], c = L_[i][k + 1], d = L_[i + 1][k + 1], e = L_[i + 1][k]; s > 0 ? (b.tri(a, c, d), b.tri(a, d, e)) : (b.tri(a, d, c), b.tri(a, e, d)); }
    if (!(o.open?.[s])) for (let i = 0; i < n - 1; i += 2) { const j = Math.min(n - 1, i + 2), a = wp(G[i][s < 0 ? 0 : 10]), c = wp(G[j][s < 0 ? 0 : 10]), a1 = a.clone().add(v3(0, 1.7, 0)), c1 = c.clone().add(v3(0, 1.7, 0)); a.y -= 0.1; c.y -= 0.1; s > 0 ? C.quad(a, a1, c1, c, SURF.GLASS) : C.quad(c, c1, a1, a, SURF.GLASS); } }
  for (const [i, s] of [[0, 1], [n - 1, -1]]) { const r = rows[i], f = v3(Math.sin(r.yaw) * s, 0, Math.cos(r.yaw) * s), pr = prof(r.w); for (let k = 0; k < 10; k++) { const A = G[i][k], E = G[i][k + 1], a0 = at(r, pr[k][0], -foot), e0 = at(r, pr[k + 1][0], -foot), q = [a0, e0, E, A].map((p, j) => put(P, b, p.x, p.y, p.z, f.x, 0, f.z, pr[k + (j === 1 || j === 2)][0], p.y, SL, S, o.skirtA ?? 1)); s > 0 ? (b.tri(q[0], q[1], q[2]), b.tri(q[0], q[2], q[3])) : (b.tri(q[1], q[0], q[3]), b.tri(q[1], q[3], q[2])); C.quad(...(s > 0 ? [a0, e0, E, A] : [e0, a0, A, E]).map(wp), SURF.CONCRETE); }
    if (s < 0 && o.flags !== false && rows.kick) flags(P, r); }
  if (!o.solid) { const l = rows.map(r => [at(r, -r.w - 1.2, -foot), at(r, r.w + 1.2, -foot)]).map(q => q.map(p => put(P, b, p.x, p.y, p.z, 0, -1, 0, p.x, p.z, SL, S, 0))); for (let i = 0; i < n - 1; i++) { b.tri(l[i][0], l[i + 1][1], l[i][1]); b.tri(l[i][0], l[i + 1][0], l[i + 1][1]); } }
}
function flags(P, r) { for (const s of [-1, 1]) { const a = spot(r, s * (r.w + 0.9), 1.1), Q = P.sub(a.x, a.y, a.z, r.yaw); Q.tube(L.WOOD, [v3(0, -0.3, 0), v3(0, 1.5, 0)], 0.022, POLE, { seg: 6, dirt: 0 }); const S = Q.soft(), c = s < 0 ? 0xe03a3a : 0x2fb0a8; S.quad(L.FABRIC, v3(0, 1.0, 0), v3(0.62, 1.16, 0), v3(0.62, 1.3, 0), v3(0, 1.48, 0), c, { two: true, n1: 5, dirt: 0.9, su: 1 }); } }
// a raised lane of boards inside the channel, on one side: up a ramp, along, and off the end
export function shelf(P, rows, i0, i1, s, H, up = 5, x0 = 0.25, tint = LEMON) {
  const b = P.vis, C = P.collide, hh = i => H * smooth(0, up, (i - i0) * 0.6) - 0.02, R = []; for (let i = i0; i <= i1; i++) { const r = rows[i]; R.push([spot(r, s * x0, hh(i)), spot(r, s * (r.w + 0.6), hh(i)), spot(r, s * x0, -0.2), r.yaw, r.s]); } const wp = p => p.clone().applyMatrix4(P.m), T = c3(tint), E = c3(0xd03a34), Wt = c3(0xfff6e6);
  for (let i = 0; i < R.length - 1; i++) { const [a, e, f] = R[i], [a1, e1, f1] = R[i + 1], v = [a, e, e1, a1].map((p, k) => put(P, b, p.x, p.y + 0.004, p.z, 0, 1, 0, k > 1 ? 0.6 : 0, k === 1 || k === 2 ? 1.6 : 0, L.PLAIN, T.map(c => c * (0.80 + 0.2 * ((i * 7) % 5) / 5)), 0)), rt = right(R[i][3]).multiplyScalar(-s); s > 0 ? (b.tri(v[0], v[1], v[2]), b.tri(v[0], v[2], v[3])) : (b.tri(v[1], v[0], v[3]), b.tri(v[1], v[3], v[2]));
    const lift = Math.min(0.16, Math.max(0, a.y - f.y - 0.2)), q = [[f, 0], [f1, 0], [a1, 0.004], [a, 0.004]].map(([p, h], k) => put(P, b, p.x, p.y + h, p.z, rt.x, 0, rt.z, k === 1 || k === 2 ? 0.6 : 0, p.y, L.PAINT, i % 4 < 2 ? E : Wt, 0)); s < 0 ? (b.tri(q[0], q[1], q[2]), b.tri(q[0], q[2], q[3])) : (b.tri(q[1], q[0], q[3]), b.tri(q[1], q[3], q[2]));
    const Q = s > 0 ? [a, e, e1, a1] : [e, a, a1, e1]; C.quad(...Q.map(wp), SURF.WOOD); C.quad(...(s < 0 ? [f, f1, a1, a] : [f1, f, a, a1]).map(wp), SURF.WOOD); }
  const [a, e, f, y] = R.at(-1), g = e.clone().setY(f.y), nn = v3(-Math.sin(y), 0, -Math.cos(y)), q = (s > 0 ? [g, f, a, e] : [f, g, e, a]); { const v = q.map(p => put(P, b, p.x, p.y, p.z, nn.x, 0, nn.z, p.x + p.z, p.y, L.WOOD, c3(TIMBER), 0)); b.tri(v[0], v[1], v[2]); b.tri(v[0], v[2], v[3]); C.quad(...q.map(wp), SURF.WOOD); }
}
// a vault over rows i0..i1: stone ring at both mouths, lamps inside, snow on its back
export function tunnel(P, rows, i0, i1, o = {}) {
  const b = P.vis, n = 12, W = c3(WHITE), IN = c3(o.inside ?? 0xb88a6c), F = c3(o.face ?? 0xc4503a), hgt = o.h ?? 3.0, rx = r => r.w + 0.95, pt = (r, a, k) => spot(r, Math.cos(a) * rx(r) * k, 0.2).setY(r.p.y + 0.2 + Math.sin(a) * (hgt - 0.2) * k + (k > 1 ? 0 : 0)), inn = [], out = [], step = 2, R = []; for (let i = i0; i <= i1; i += step) R.push(rows[i]); if (R.at(-1) !== rows[i1]) R.push(rows[i1]);
  for (const r of R) { const X = right(r.yaw), a_ = [], b_ = []; for (let j = 0; j <= n; j++) { const a = j / n * PI, c = Math.cos(a), s = Math.sin(a), p = pt(r, a, 1), q = pt(r, a, 1.3); a_.push(put(P, b, p.x, p.y, p.z, -X.x * c, -s, -X.z * c, j * 0.5, r.s, o.layer ?? L.BRICK, IN, o.inA ?? 0)); b_.push(put(P, b, q.x, q.y - (j === 0 || j === n ? 1.2 : 0), q.z, X.x * c, s, X.z * c, j * 0.6, r.s, L.PLASTER, W, SNOW)); } inn.push(a_); out.push(b_); }
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) { b.tri(inn[i][j], inn[i][j + 1], inn[i + 1][j + 1]); b.tri(inn[i][j], inn[i + 1][j + 1], inn[i + 1][j]); b.tri(out[i][j], out[i + 1][j + 1], out[i][j + 1]); b.tri(out[i][j], out[i + 1][j], out[i + 1][j + 1]); }
  for (const [r, s] of [[R[0], 1], [R.at(-1), -1]]) { const f = v3(Math.sin(r.yaw) * s, 0, Math.cos(r.yaw) * s); for (let j = 0; j < n; j++) { const a0 = j / n * PI, a1 = (j + 0.94) / n * PI, q = [pt(r, a0, 1), pt(r, a0, 1.32), pt(r, a1, 1.32), pt(r, a1, 1)].map((p, k) => put(P, b, p.x + f.x * 0.05, p.y, p.z + f.z * 0.05, f.x, 0, f.z, k * 0.3, j * 0.5, L.STONE, j % 2 ? F : c3(0xfbeed8), 0)); s > 0 ? (b.tri(q[0], q[1], q[2]), b.tri(q[0], q[2], q[3])) : (b.tri(q[1], q[0], q[3]), b.tri(q[1], q[3], q[2])); }
    const pts = []; for (let j = 1; j < n; j++) pts.push(pt(r, j / n * PI, 1.0).addScaledVector(f, 0.02)); for (let j = 1; j < pts.length; j++) icicles(P, pts[j - 1], pts[j], 0.5, 0.16); }
  for (let i = 2; i < R.length - 1; i += 3) { const p = pt(R[i], PI / 2, 0.9); P.det().lathe(L.PLAIN, p.x, p.y - 0.3, p.z, [[0, 0], [0.09, 0.05], [0.12, 0.14], [0.06, 0.26], [0, 0.27]], o.lamp ?? 0xffc860, { seg: 8, dirt: GLOW }); }
}

// ---------- somebody has been busy ----------
const ball = (n, m) => new THREE.SphereGeometry(1, n, m), B1 = ball(16, 11), B2 = ball(9, 6);
export function snowCat(P, x, y, z, ry = 0, s = 1, o = {}) {
  const Q = P.sub(x, y, z, ry), G = o.far ? B2 : B1, M = new THREE.Matrix4(), q0 = new THREE.Quaternion(), S = (px, py, pz, r, t = WHITE, a = SNOW, sy = 1, l = L.PLASTER) => Q.geo(G, M.compose(v3(px * s, py * s, pz * s), q0, v3(r * s, r * sy * s, r * s)), l, t, { dirt: a });   // faces +z
  S(0, 0.34, 0, 0.42, WHITE, SNOW, 0.88); S(0, 0.86, 0, 0.30); S(0, 1.27, 0.02, 0.24);
  for (const e of [-1, 1]) { Q.lathe(L.PLASTER, e * 0.13 * s, 1.42 * s, 0, [[0.10 * s, 0], [0.055 * s, 0.10 * s], [0, 0.20 * s]], WHITE, { seg: 6, dirt: SNOW, rz: -e * 0.25 }); S(e * 0.088, 1.31, 0.225, 0.032, 0x15131a, BARE, 1.25, L.PLAIN);
    for (const k of [-1, 0, 1]) Q.det().tube(L.WOOD, [v3(e * 0.05 * s, (1.225 + k * 0.012) * s, 0.25 * s), v3(e * 0.30 * s, (1.225 + k * 0.05) * s, 0.27 * s)], 0.005 * s, 0x3a2820, { seg: 3, dirt: 0 });
    const up = o.arms ?? 0.25; Q.tube(L.WOOD, [v3(e * 0.26 * s, 0.92 * s, 0), v3(e * 0.52 * s, (0.98 + up * 0.5) * s, 0.06 * s), v3(e * 0.70 * s, (0.98 + up) * s, 0.10 * s)], t => 0.018 * s * (1.2 - t * 0.6), 0x4a3222, { seg: 4, dirt: 0 }); }
  if (o.nose !== false) Q.lathe(L.PLAIN, 0, 1.25 * s, 0.24 * s, [[0.036 * s, 0], [0.026 * s, 0.05 * s], [0, 0.15 * s]], o.nose ?? 0xe8742a, { rx: PI / 2 + 0.1, seg: 7, dirt: 0 }); for (let i = 0; i < 3; i++) S(0, 0.74 + i * 0.12, 0.285 + (i === 1 ? 0.018 : 0), 0.024, 0x1c1820, BARE, 1, L.PLAIN);
  const c = o.scarf ?? P.r.pick([0xd8383c, 0x2f918c, 0xf0b53c, 0x7a3a5a]); Q.lathe(L.FABRIC, 0, 1.02 * s, 0.01 * s, [[0.20 * s, 0], [0.255 * s, 0.03 * s], [0.255 * s, 0.075 * s], [0.20 * s, 0.10 * s]], c, { seg: 12, dirt: 0 }); Q.box(L.FABRIC, 0.13 * s, 0.76 * s, 0.27 * s, 0.09 * s, 0.30 * s, 0.03 * s, c, { rx: -0.12, dirt: 0, bevel: 0.008 });
  if (o.hat === 'fez') Q.lathe(L.FABRIC, 0, 1.46 * s, 0, [[0.125 * s, 0], [0.095 * s, 0.17 * s], [0, 0.175 * s]], 0xe01848, { seg: 12, dirt: 0 }); if (o.hat === 'pot') Q.lathe(L.LEAD, 0, 1.45 * s, 0, [[0.17 * s, 0], [0.18 * s, 0.02 * s], [0.15 * s, 0.17 * s], [0, 0.18 * s]], 0xffffff, { seg: 12, dirt: 0 });
  if (o.score) scoreCard(Q, 0.0, 1.0 * s, 0.42 * s, s, o.score); if (o.col !== false) P.colBox(x, y, z, 0.62 * s, 1.4 * s, 0.62 * s, SURF.CONCRETE, { ry });
}
const SEG7 = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
function scoreCard(Q, x, y, z, s, txt) { const w = (0.22 + txt.length * 0.2) * s, h = 0.46 * s; Q.box(L.WOOD, x, y - h * 0.8, z, 0.04 * s, h, 0.03 * s, TIMBER, { dirt: 0 }); Q.box(L.PLAIN, x, y, z, w, h, 0.03 * s, 0xffffff, { dirt: 0 }); [...txt].forEach((ch, i) => { const cx = x + (i - (txt.length - 1) / 2) * 0.2 * s, k = 0.06 * s, t = 0.026 * s, F = { a: [0, 2, 1], g: [0, 1, 1], d: [0, 0, 1], f: [-1, 1.5, 0], b: [1, 1.5, 0], e: [-1, 0.5, 0], c: [1, 0.5, 0] }; for (const q of SEG7[ch] || '') { const [a, b, hz] = F[q]; Q.box(L.PLAIN, cx + a * k, y + 0.07 * s + b * 0.145 * s - (hz ? t / 2 : 0.06 * s), z + 0.018 * s, hz ? k * 2 : t, hz ? t : 0.125 * s, 0.012 * s, 0xf0184e, { dirt: 0, bevel: 0.001 }); } }); }
export function taxi(P, x, y, z, ry = 0, o = {}) {
  const Q = P.sub(x, y, z, ry, 0, P.r.sgn(0.03)), Y = 0xf4e41c, k = 0x17161c; Q.box(L.PAINT, 0, 0.28, 0, 1.72, 0.52, 4.15, Y, { bevel: 0.12, dirt: 0 }); const g = new THREE.BoxGeometry(1.56, 0.52, 2.3), p = g.attributes.position; for (let i = 0; i < 24; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.8); p.setZ(i, p.getZ(i) * 0.72 - 0.05); } g.computeVertexNormals(); Q.geo(g, new THREE.Matrix4().makeTranslation(0, 1.06, 0.1), L.GLASS, 0x2a3440, { dirt: 0 });
  Q.box(L.PAINT, 0, 1.28, 0.05, 1.24, 0.06, 1.62, Y, { bevel: 0.02, dirt: 0 }); for (const s of [-1, 1]) { for (const e of [-1, 1]) Q.lathe(L.PLAIN, s * 0.86, 0.32, e * 1.32, [[0, -0.1], [0.32, -0.1], [0.32, 0.1], [0, 0.1]], k, { rz: PI / 2, seg: 12, dirt: 0 }); for (let i = 0; i < 12; i++) Q.box(L.PLAIN, s * 0.866, 0.56 + (i % 2) * 0.07, -1.7 + i * 0.3, 0.012, 0.07, 0.15, k, { dirt: 0, bevel: 0.001 }); for (const e of [-0.42, 0.42]) Q.box(L.PAINT, s * 0.70, 0.8, 0.1 + e, 0.06, 0.5, 0.07, Y, { dirt: 0, rz: s * 0.28 }); for (const e of [-1, 1]) Q.box(L.PLAIN, s * 0.6, 0.55, e * 2.06, 0.32, 0.13, 0.05, e > 0 ? 0xfbffd0 : 0xff2f5e, { dirt: e > 0 ? GLOW : 0 }); }
  Q.box(L.PLAIN, 0, 1.56, 0.05, 0.5, 0.17, 0.16, 0xfaff9a, { dirt: GLOW }); cap(Q, 0, 1.55, 0.05, 1.1, 1.45, { t: 0.2, col: false }); cap(Q, 0, 0.98, 1.62, 1.4, 0.75, { t: 0.18, col: false }); cap(Q, 0, 0.98, -1.55, 1.4, 0.85, { t: 0.18, col: false }); if (o.cat) snowCat(Q, 0, 1.5, 0.45, o.cat.ry ?? 0, 0.62, { far: true, col: false, ...o.cat });
}
// houses that are only looked at: painted walls, thick white gable or hip, a line of tiles showing under it
export function cottage(P, w, d, bot, top, tint, o = {}) {
  body(P, -w / 2, w / 2, d / 2, -d / 2, top, bot, tint, { col: false, cap: 0.4, shops: o.shops }); const b = P.vis, ov = 0.4, hx = w / 2 + ov, hz = d / 2 + ov, rise = Math.min(w, d) * (o.pitch ?? 0.3), along = d >= w, hip = o.hip ?? 0.55, rx = along ? 0 : hx - hz * hip, rz = along ? hz - hx * hip : 0, W = c3(FARSNOW), T = c3(0xa8452e), B = c3(SHADE), t = 0.34;
  const e = [[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]], face = (pts, c, layer, a) => { const A = v3(...pts[0]), N = v3(...pts[1]).sub(A).cross(v3(...pts[2]).sub(A)).normalize(), i = pts.map(p => put(P, b, ...p, N.x, N.y, N.z, p[0] + p[2], Math.abs(N.y) > 0.5 ? p[2] - p[0] : p[1], layer, c, a)); for (let k = 2; k < i.length; k++) b.tri(i[0], i[k - 1], i[k]); };
  for (let i = 0; i < 4; i++) { const [ax, az] = e[i], [bx, bz] = e[(i + 1) % 4], tp = along ? (i === 0 ? [[0, rz]] : i === 1 ? [[0, -rz], [0, rz]] : i === 2 ? [[0, -rz]] : [[0, rz], [0, -rz]]) : (i === 0 ? [[rx, 0], [-rx, 0]] : i === 1 ? [[rx, 0]] : i === 2 ? [[-rx, 0], [rx, 0]] : [[-rx, 0]]); face([[ax, top + t, az], [bx, top + t, bz], ...tp.map(([x, z]) => [x, top + t + rise, z])], W, L.PLASTER, SNOW); face([[ax, top + 0.08, az], [bx, top + 0.08, bz], [bx, top + t, bz], [ax, top + t, az]], B, L.PLASTER, SNOW); face([[ax, top - 0.06, az], [bx, top - 0.06, bz], [bx, top + 0.08, bz], [ax, top + 0.08, az]], T, L.CLAY, 0); }
  face([[-hx, top - 0.06, -hz], [hx, top - 0.06, -hz], [hx, top - 0.06, hz], [-hx, top - 0.06, hz]], c3(TIMBER2), L.WOOD, 0); const cx = w * 0.22, cz = -d * 0.18; P.box(L.BRICK, cx, top, cz, 0.7, rise + 1.0, 0.7, REDBRICK, { bevel: 0 }); P.box(L.PLASTER, cx, top + rise + 1.0, cz, 0.84, 0.16, 0.84, WHITE, { bevel: 0.05, dirt: SNOW }); return v3(cx, top + rise + 1.2, cz);
}
