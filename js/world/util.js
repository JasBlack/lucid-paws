// Geometry batching, collision batching and small maths used by every world module. No DOM: also runs in node for the checks.
import * as THREE from 'three';

export const SURF = { TILE: 0, CONCRETE: 1, METAL: 2, WOOD: 3, CLOTH: 4, STONE: 5, GLASS: 6, PLANT: 7, ROPE: 8 };

// texture array layers. s = metres covered by one tile of the texture, m = default roughness multiplier
export const L = {
  CLAY: 0, PLASTER: 1, BRICKED: 2, BRICK: 3, CONCRETE: 4, FELT: 5, RUST: 6, PAINT: 7, WOOD: 8, STONE: 9,
  LEAD: 10, PAVE: 11, KILIM: 12, FABRIC: 13, IZNIK: 14, ROOF: 15, FACADE: 16, FACADE2: 17, STREET: 18, PLAIN: 19, YARN: 20, FACADE3: 21, GLASS: 22, RUBBLE: 23, WAVES: 24,
};
export const LAYERS = 25;
export const TILE_M = [0.9, 3.2, 3.2, 1.6, 2.6, 2.4, 1.6, 1.1, 1.1, 3.6, 2.4, 3.2, 1, 0.5, 1, 2.0, 1, 1, 4, 1.2, 0.4, 1, 1.5, 1.4, 14];

export function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.sgn = v => (f() * 2 - 1) * v;
  f.chance = p => f() < p;
  return f;
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), u), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), u), v);
}

const V = THREE.Vector3;
const _v = new V(), _n = new V(), _m3 = new THREE.Matrix3(), _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
export const col = c => (c && c.isColor) ? c : new THREE.Color(c ?? 0xffffff);

class Arr { // growable typed array
  constructor(T, n) { this.T = T; this.a = new T(n); this.n = 0; }
  need(k) { if (this.n + k > this.a.length) { const b = new this.T(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } }
  done() { return this.a.slice(0, this.n); }
}

// One merged geometry for the uber material: position, normal, uv (metres / tile), color rgb(+a dirt), layer
export class Batch {
  constructor(name) { this.name = name; this.p = new Arr(Float32Array, 3000); this.nr = new Arr(Float32Array, 3000); this.t = new Arr(Float32Array, 2000); this.c = new Arr(Uint8Array, 4000); this.l = new Arr(Uint8Array, 1000); this.i = new Arr(Uint32Array, 6000); this.parts = []; }
  get verts() { return this.l.n; }
  get tris() { return this.i.n / 3; }
  vert(x, y, z, nx, ny, nz, u, v, layer, r, g, b, a = 255) {
    const { p, nr, t, c, l } = this; p.need(3); nr.need(3); t.need(2); c.need(4); l.need(1);
    p.a[p.n++] = x; p.a[p.n++] = y; p.a[p.n++] = z; nr.a[nr.n++] = nx; nr.a[nr.n++] = ny; nr.a[nr.n++] = nz;
    t.a[t.n++] = u; t.a[t.n++] = v; c.a[c.n++] = Math.sqrt(r / 255) * 255; c.a[c.n++] = Math.sqrt(g / 255) * 255; c.a[c.n++] = Math.sqrt(b / 255) * 255; c.a[c.n++] = a; l.a[l.n++] = layer;
    return l.n - 1;
  }
  twin(v, dx, dy, dz) { const T = this.twins ||= new Map(); let n = T.get(v); if (n === undefined) { const { p, nr, t, c, l } = this; p.need(3); nr.need(3); t.need(2); c.need(4); l.need(1); p.a[p.n++] = p.a[v * 3] + dx; p.a[p.n++] = p.a[v * 3 + 1] + dy; p.a[p.n++] = p.a[v * 3 + 2] + dz; for (let k = 0; k < 3; k++) nr.a[nr.n++] = nr.a[v * 3 + k]; for (let k = 0; k < 2; k++) t.a[t.n++] = t.a[v * 2 + k]; for (let k = 0; k < 4; k++) c.a[c.n++] = c.a[v * 4 + k]; l.a[l.n++] = l.a[v]; T.set(v, n = l.n - 1); } return n; } // a copy of vertex v, moved
  tri(a, b, c) { const i = this.i; i.need(3); i.a[i.n++] = a; i.a[i.n++] = b; i.a[i.n++] = c; }
  // remembers that the triangles from index i0 on are one thing (a box, a pipe, a dome): coarse(tol, out) can write a lighter list for it, or null
  part(i0, coarse) { if (this.i.n > i0) this.parts.push([i0, this.i.n, coarse]); }
  // the same surface with fewer triangles: nothing moves by more than tol, things smaller than min are left out. Mostly the same vertices, only another index list
  coarse(tol, min, edge = tol) { // edge: the widest chamfer that may go
    const src = this.i.a, p = this.p, out = []; let at = 0; const ctx = { b: this, edge, tri: (a, b, c) => out.push(a, b, c) }, copy = (a, b) => { for (let k = a; k < b; k++) out.push(src[k]); };
    for (const [i0, i1, f] of this.parts) {
      if (i0 < at) continue; copy(at, i0); at = i1; const P = p.a; let area = 0;
      for (let k = i0; k < i1 && area < min * min * 6; k += 3) { const a = src[k] * 3, b = src[k + 1] * 3, c = src[k + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; area += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); }
      if (area < min * min * 6) continue; if (!f || !f(tol, ctx)) copy(i0, i1);
    }
    copy(at, this.i.n); return out;
  }
  // lod: [[from metres, tol, min], ...] lighter lists behind the full one in the same index buffer (see setLod); shadow: the list for the shadow map; only: keep nothing but the lightest
  build(opt) {
    let lists = null; if (opt) { lists = opt.lod.map(l => this.coarse(l[1], l[2], l[3])); if (opt.shadow) lists.push(this.coarse(...opt.shadow)); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p.done(), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nr.done(), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(this.t.done(), 2));
    g.setAttribute('aTint', new THREE.BufferAttribute(this.c.done(), 4, true)); // sqrt-encoded linear rgb + dirt/wind
    g.setAttribute('aLayer', new THREE.BufferAttribute(this.l.done(), 1));
    const full = this.i.done(); let ix = full;
    if (lists && opt.only) { ix = lists[0]; const map = new Int32Array(this.l.n).fill(-1); let n = 0; ix = Uint32Array.from(ix, v => map[v] < 0 ? map[v] = n++ : map[v]); for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize, q = new a.array.constructor(n * s); for (let i = 0; i < map.length; i++) if (map[i] >= 0) for (let j = 0; j < s; j++) q[map[i] * s + j] = a.array[i * s + j]; g.setAttribute(k, new THREE.BufferAttribute(q, s, a.normalized)); } }
    else if (lists) { // [full][lighter][lighter still][shadow]: a list that saves next to nothing shares the one before it
      let n = full.length; const add = [], range = (l, prev) => { if (l.length > prev[1] * 0.92) return prev; const r = [n, l.length]; add.push(l); n += l.length; return r; }, rg = [[0, n]];
      if (opt.shadow) g.userData.shadow = range(lists.pop(), rg[0]); for (const l of lists) rg.push(range(l, rg[rg.length - 1]));
      ix = new Uint32Array(n); ix.set(full); let k = full.length; for (const l of add) { ix.set(l, k); k += l.length; } g.userData.lod = rg; g.userData.from = opt.lod.map(l => l[0]); }
    const big = g.attributes.position.count >= 65536; g.setIndex(new THREE.BufferAttribute(big ? (ix instanceof Uint32Array ? ix : Uint32Array.from(ix)) : Uint16Array.from(ix), 1)); if (opt) { this.parts = []; this.twins = null; if (g.userData.lod) g.setDrawRange(0, full.length); }
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

// far: how many metres away the nearest part of it is
export function setLod(g, far) { const u = g.userData, r = u.lod; if (!r) return true; let k = 0; while (k < u.from.length && far > u.from[k]) k++; g.setDrawRange(r[k][0], r[k][1]); return r[k][1] > 0; }
// segments a circle of radius r needs so that it stays within tol of round
const around = (r, tol, arc = Math.PI * 2) => { const full = Math.PI * 2 / arc; return r < tol ? Math.max(1, Math.ceil(3 / full)) : Math.max(Math.ceil(5 / full), Math.ceil(arc / 2 / Math.acos(Math.max(0, 1 - tol / r)))); };
const run = (n, off, tol) => { const r = [0]; let a = 0; for (let k = 2; k < n; k++) { let bad = false; for (let q = a + 1; q < k && !bad; q++) bad = off(a, k, q) > tol; if (bad) r.push(a = k - 1); } if (n > 1) r.push(n - 1); return r; }; // which points of a line can stay

export class Collider {
  constructor() { this.p = new Arr(Float32Array, 30000); this.i = new Arr(Uint32Array, 30000); this.s = new Arr(Uint8Array, 10000); }
  tri(a, b, c, s) { this.i.need(3); this.s.need(1); this.i.a[this.i.n++] = a; this.i.a[this.i.n++] = b; this.i.a[this.i.n++] = c; this.s.a[this.s.n++] = s; }
  v(x, y, z) { this.p.need(3); this.p.a[this.p.n++] = x; this.p.a[this.p.n++] = y; this.p.a[this.p.n++] = z; return this.p.n / 3 - 1; }
  quad(a, b, c, d, s) { const i = [a, b, c, d].map(q => this.v(q.x, q.y, q.z)); this.tri(i[0], i[1], i[2], s); this.tri(i[0], i[2], i[3], s); }
  geo(g, m, s) {
    const p = g.attributes.position, base = this.p.n / 3, ix = g.index, flip = m && m.determinant() < 0;
    for (let k = 0; k < p.count; k++) { _v.fromBufferAttribute(p, k); if (m) _v.applyMatrix4(m); this.v(_v.x, _v.y, _v.z); }
    const n = ix ? ix.count : p.count;
    for (let k = 0; k < n; k += 3) { const a = base + (ix ? ix.getX(k) : k), b = base + (ix ? ix.getX(k + 1) : k + 1), c = base + (ix ? ix.getX(k + 2) : k + 2); flip ? this.tri(a, c, b, s) : this.tri(a, b, c, s); }
  }
  get tris() { return this.s.n; }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p.done(), 3)); g.setIndex(new THREE.BufferAttribute(this.i.done(), 1));
    g.computeBoundingBox(); g.computeBoundingSphere();
    return { geometry: g, surf: this.s.done() };
  }
}

const BOX_COL = new THREE.BoxGeometry(1, 1, 1);
const cache = new Map();
const cached = (k, f) => { let g = cache.get(k); if (!g) cache.set(k, g = f()); return g; };

// Drawing pen: a local frame + the batches it writes to.
export const detail = { seg: 1, flat: false }; // render tessellation only: colliders never change with quality
export class Pen {
  constructor(world, matrix, seed = 1) { this.w = world; this.m = matrix.clone(); this.r = rng(seed); this.vis = world.vis; this.detail = false; this.collide = world.collider; }
  soft() { const p = Object.create(this); p.vis = this.w.soft; return p; }
  det() { const p = Object.create(this); p.vis = this.w.det; return p; }
  sub(x, y, z, ry = 0, rx = 0, rz = 0) { const p = Object.create(this); p.m = this.m.clone().multiply(new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V(1, 1, 1))); return p; }
  at(x, y, z) { return new V(x, y, z).applyMatrix4(this.m); }
  yaw() { const f = new V(0, 0, -1).transformDirection(this.m); return Math.atan2(-f.x, -f.z); }
  batch() { return this.vis; }

  // Append a plain THREE geometry. uvMode: 'geo' (use uvs * su,sv metres), 'box' (triplanar by dominant normal axis, local space)
  geo(g, m, layer, tint, o = {}) {
    const b = this.batch(), M = _m4.multiplyMatrices(this.m, m || new THREE.Matrix4()), N = _m3.getNormalMatrix(M), P = g.attributes.position, Nn = g.attributes.normal, T = g.attributes.uv, C = g.attributes.color;
    const t = TILE_M[layer], c = col(tint), base = b.verts, ou = o.ou ?? this.r() * 7, ov = o.ov ?? this.r() * 7, flip = M.determinant() < 0, su = o.su, sv = o.sv ?? 1, dirt = (o.dirt ?? 1) * 255, vr = o.vary || 0;
    const E = M.clone(), M_scale = M.getMaxScaleOnAxis() || 1, i0 = b.i.n;
    let k = 1; if (vr) k = 1 + this.r.sgn(vr);
    const cr = clamp(c.r * k, 0, 1) * 255, cg = clamp(c.g * k, 0, 1) * 255, cb = clamp(c.b * k, 0, 1) * 255;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i); _v.set(x, y, z).applyMatrix4(E);
      const nx = Nn.getX(i), ny = Nn.getY(i), nz = Nn.getZ(i); _n.set(nx, ny, nz).applyMatrix3(N).normalize();
      let u, v;
      if (su !== undefined) { u = T.getX(i) * su / t + ou; v = T.getY(i) * sv / t + ov; }
      else { const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz); if (ay >= ax && ay >= az) { u = x; v = -z; } else if (ax > az) { u = -z * Math.sign(nx); v = y; } else { u = x * Math.sign(nz); v = y; } if (o.rot) { const q = u; u = v; v = q; } u = u / t + ou; v = v / t + ov; }
      const q = C ? C.getX(i) : 1;
      b.vert(_v.x, _v.y, _v.z, _n.x, _n.y, _n.z, u, v, layer, cr * q, cg * q, cb * q, dirt);
    }
    const ix = g.index, n = ix ? ix.count : P.count;
    for (let i = 0; i < n; i += 3) { const a = base + (ix ? ix.getX(i) : i), q = base + (ix ? ix.getX(i + 1) : i + 1), r = base + (ix ? ix.getX(i + 2) : i + 2); flip ? b.tri(a, r, q) : b.tri(a, q, r); }
    const lod = g.userData.lod; b.part(i0, lod && ((tol, w) => lod(tol / M_scale, (a, q, r) => flip ? w.tri(base + a, base + r, base + q) : w.tri(base + a, base + q, base + r))));
    if (o.col !== undefined && o.col !== false) this.collide.geo(g, E, o.col);
  }

  // Bevelled box centred at x,z with its BASE at y. The chamfer borrows the face normals so it shades round.
  box(layer, x, y, z, w, h, d, tint, o = {}) {
    const bv = detail.flat ? 0 : Math.min(o.bevel ?? 0.012, w * 0.3, h * 0.3, d * 0.3), t = TILE_M[layer], b = this.batch();
    const m = new THREE.Matrix4().compose(_v.set(x, y + h / 2, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), _n.set(1, 1, 1));
    if (o.col !== undefined && o.col !== false) this.collide.geo(BOX_COL, new THREE.Matrix4().multiplyMatrices(this.m, m).multiply(new THREE.Matrix4().makeScale(w, h, d)), o.col);
    if (o.hidden) return;
    m.premultiply(this.m);
    const c = col(tint), k = 1 + (o.vary ? this.r.sgn(o.vary) : 0), cr = clamp(c.r * k, 0, 1) * 255, cg = clamp(c.g * k, 0, 1) * 255, cb = clamp(c.b * k, 0, 1) * 255, dirt = (o.dirt ?? 1) * 255;
    const N = _m3.getNormalMatrix(m), H = [w / 2, h / 2, d / 2], S = [w, h, d], skip = o.skip || '';
    const ou = o.ou ?? this.r() * 5, ov = o.ov ?? this.r() * 5, grain = o.grain ?? (layer === L.WOOD), base = b.verts, i0 = b.i.n;
    const id = {}; // vertex per (face, signA, signB)
    const F = [[0, 1, 'x+'], [0, -1, 'x-'], [1, 1, 'y+'], [1, -1, 'y-'], [2, 1, 'z+'], [2, -1, 'z-']];
    const nseg = o.seg || 0, P = [0, 0, 0];
    const put = (ax, s, pa, pb) => { // pa,pb positions on the other two axes
      const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3; P[ax] = s * H[ax]; P[a1] = pa; P[a2] = pb;
      let u, v; if (ax === 1) { u = P[0]; v = -P[2]; } else if (ax === 0) { u = -P[2] * s; v = P[1]; } else { u = P[0] * s; v = P[1]; }
      if (grain) { // grain (v) along the longest axis of the face
        const su = ax === 1 ? w : (ax === 0 ? d : w), svv = ax === 1 ? d : h; if (su > svv) { const q = u; u = v; v = q; }
      }
      if (o.rot) { const q = u; u = v; v = q; }
      _v.set(P[0], P[1], P[2]).applyMatrix4(m); _n.set(ax === 0 ? s : 0, ax === 1 ? s : 0, ax === 2 ? s : 0).applyMatrix3(N).normalize();
      if (o.jit) { const q = o.jit; _v.x += (vnoise(_v.y * 1.7 + 9, _v.z * 1.7) - 0.5) * q; _v.y += (vnoise(_v.x * 1.3, _v.z * 1.3 + 5) - 0.5) * q; _v.z += (vnoise(_v.x * 1.7, _v.y * 1.7) - 0.5) * q; }
      return b.vert(_v.x, _v.y, _v.z, _n.x, _n.y, _n.z, u / t + ou, v / t + ov, layer, cr, cg, cb, dirt);
    };
    for (const [ax, s, nm] of F) {
      const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3, A = H[a1] - bv, B = H[a2] - bv;
      if (skip.includes(nm)) continue;
      const n1 = nseg ? Math.max(1, Math.round(S[a1] / nseg)) : 1, n2 = nseg ? Math.max(1, Math.round(S[a2] / nseg)) : 1, g = [];
      for (let i = 0; i <= n1; i++) for (let j = 0; j <= n2; j++) g.push(put(ax, s, lerp(-A, A, i / n1), lerp(-B, B, j / n2)));
      for (let i = 0; i < n1; i++) for (let j = 0; j < n2; j++) { const q = i * (n2 + 1) + j, a = g[q], e = g[q + n2 + 1], f = g[q + n2 + 2], h1 = g[q + 1]; if (s > 0) { b.tri(a, e, f); b.tri(a, f, h1); } else { b.tri(a, f, e); b.tri(a, h1, f); } }
      id[nm] = g; id[nm + 'n'] = [n1, n2];
    }
    const light = o.jit || (bv <= 0.0005 && !nseg) ? null : (tol, w) => { // plain box: the faces grow out to the sharp edges
      if (bv > 0.0005 && bv * 1.4 > w.edge) return false;
      for (const [ax, s, nm] of F) { const f = id[nm]; if (!f) continue; const [n1, n2] = id[nm + 'n'], c = [f[0], f[n2], f[n1 * (n2 + 1)], f[f.length - 1]]; let q = c; // -- , -+ , +- , ++
        if (bv > 0.0005) { const P = b.p.a, d = [0, 1, 2].map(k => P[c[2] * 3 + k] - P[c[0] * 3 + k]), e = [0, 1, 2].map(k => P[c[1] * 3 + k] - P[c[0] * 3 + k]), ld = bv / (Math.hypot(...d) || 1), le = bv / (Math.hypot(...e) || 1); q = c.map((v, i) => { const x = i > 1 ? ld : -ld, y = i & 1 ? le : -le; return b.twin(v, d[0] * x + e[0] * y, d[1] * x + e[1] * y, d[2] * x + e[2] * y); }); }
        if (s > 0) { w.tri(q[0], q[2], q[3]); w.tri(q[0], q[3], q[1]); } else { w.tri(q[0], q[3], q[2]); w.tri(q[0], q[1], q[3]); } }
      return true; };
    if (bv <= 0.0005) { b.part(i0, light); return; }
    // edge chamfers (only endpoints: fine since neighbours are planar unless jittered, where the gap is sub-millimetre)
    const V3 = i => new V(b.p.a[i * 3], b.p.a[i * 3 + 1], b.p.a[i * 3 + 2]), ctr = new V(0, 0, 0).applyMatrix4(m);
    const orient = (a, q, r) => { const A = V3(a), n = V3(q).sub(A).cross(V3(r).sub(A)); n.dot(A.sub(ctr)) >= 0 ? b.tri(a, q, r) : b.tri(a, r, q); };
    const nmOf = (ax, s) => 'xyz'[ax] + (s > 0 ? '+' : '-');
    const corner = (nm, ax, sg) => { const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3, [n1, n2] = id[nm + 'n']; return id[nm][(sg[a1] > 0 ? n1 : 0) * (n2 + 1) + (sg[a2] > 0 ? n2 : 0)]; };
    const line = (nm, ax, along, sg) => { // vertices of face along axis `along`
      const a1 = (ax + 1) % 3, [n1, n2] = id[nm + 'n'], r = []; const o2 = 3 - ax - along;
      if (along === a1) for (let i = 0; i <= n1; i++) r.push(id[nm][i * (n2 + 1) + (sg[o2] > 0 ? n2 : 0)]); else for (let j = 0; j <= n2; j++) r.push(id[nm][(sg[o2] > 0 ? n1 : 0) * (n2 + 1) + j]);
      return r;
    };
    for (let along = 0; along < 3; along++) { const p = (along + 1) % 3, q = (along + 2) % 3; for (const sp of [1, -1]) for (const sq of [1, -1]) { const A = nmOf(p, sp), B = nmOf(q, sq); if (!id[A] || !id[B]) continue; const sg = [0, 0, 0]; sg[p] = sp; sg[q] = sq; const la = line(A, p, along, sg), lb = line(B, q, along, sg); for (let i = 0; i < la.length - 1; i++) { orient(la[i], la[i + 1], lb[i + 1]); orient(la[i], lb[i + 1], lb[i]); } } }
    for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) { const s = [sx, sy, sz], A = nmOf(0, sx), B = nmOf(1, sy), C = nmOf(2, sz); if (id[A] && id[B] && id[C]) orient(corner(A, 0, s), corner(B, 1, s), corner(C, 2, s)); }
    b.part(i0, light);
  }

  // vertical cylinder, base at y. o: r2 (top radius), seg, open, cap bevel
  cyl(layer, x, y, z, r, h, tint, o = {}) {
    const s = o.seg || 14, r2 = o.r2 ?? r, bv = Math.min(o.bevel ?? 0.008, h * 0.2, r * 0.3), pts = [];
    if (!o.open) pts.push([0, 0]); pts.push([r - bv, 0], [r, bv], [r2, h - bv], [r2 - bv, h]); if (!o.open) pts.push([0, h]);
    this.lathe(layer, x, y, z, pts, tint, { seg: s, ...o });
  }
  // profile = [[r,y],...] bottom to top
  lathe(layer, x, y, z, prof, tint, o = {}) {
    const s0 = o.seg || 16, s = o.col !== undefined && o.col !== false ? s0 : Math.max(Math.min(s0, 6), Math.round(s0 * detail.seg)), key = 'l' + s + JSON.stringify(prof) + (o.arc || '') + (o.sharp || '');
    const g = cached(key, () => { // hard edges between segments steeper than ~35 deg
      const pos = [], nor = [], uv = [], ix = [], arc = o.arc || Math.PI * 2, rows = []; let len = 0;
      for (let k = 0; k < prof.length - 1; k++) {
        const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], dl = Math.hypot(r1 - r0, y1 - y0); if (dl < 1e-6) continue; const nr = (y1 - y0) / dl, ny = -(r1 - r0) / dl;
        const nrm = kk => { if (kk < 0 || kk >= prof.length - 1) return null; const a = prof[kk], b = prof[kk + 1], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / q, -(b[0] - a[0]) / q]; };
        const avg = o2 => { if (o2 && o2[0] * nr + o2[1] * ny > (o.sharp ?? 0.75)) { const q = Math.hypot(nr + o2[0], ny + o2[1]); return [(nr + o2[0]) / q, (ny + o2[1]) / q]; } return [nr, ny]; };
        const n0 = avg(nrm(k - 1)), n1 = avg(nrm(k + 1)), base = pos.length / 3, rm = Math.max(r0, r1); rows.push([base, r0, y0, r1, y1]);
        for (let i = 0; i <= s; i++) { const a = i / s * arc, c = Math.cos(a), sn = -Math.sin(a); pos.push(r0 * c, y0, r0 * sn, r1 * c, y1, r1 * sn); nor.push(n0[0] * c, n0[1], n0[0] * sn, n1[0] * c, n1[1], n1[0] * sn); const u = a * (Math.abs(nr) > 0.4 ? rm : (r0 + r1) / 2); uv.push(u, len, u, len + dl); }
        for (let i = 0; i < s; i++) { const a = base + i * 2; if (r0 > 1e-5) ix.push(a, a + 2, a + 1); if (r1 > 1e-5) ix.push(a + 1, a + 2, a + 3); }
        len += dl;
      }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(ix); const R = rows.length ? Math.max(...rows.map(q => Math.max(q[1], q[3]))) : 0, ln = rows.map(q => [q[1], q[2]]); if (rows.length) ln.push([rows[rows.length - 1][3], rows[rows.length - 1][4]]);
      G.userData.lod = (tol, tri) => { const n = Math.min(s, around(R, tol, arc)), keep = run(ln.length, (a, b, q) => { const [ax, ay] = ln[a], dx = ln[b][0] - ax, dy = ln[b][1] - ay, px = ln[q][0] - ax, py = ln[q][1] - ay, d2 = dx * dx + dy * dy, t = d2 ? clamp((px * dx + py * dy) / d2, 0, 1) : 0; return Math.hypot(px - t * dx, py - t * dy); }, tol);
        for (let k = 0; k < keep.length - 1; k++) { const lo = rows[keep[k]], up = rows[keep[k + 1] - 1]; for (let i = 0; i < n; i++) { const e = Math.round(i / n * s) * 2, f = Math.round((i + 1) / n * s) * 2, a = lo[0] + e, b = lo[0] + f, c = up[0] + e + 1, d = up[0] + f + 1; if (lo[1] > 1e-5) tri(a, b, c); if (up[3] > 1e-5) tri(c, b, d); } } return true; };
      return G;
    });
    const m = new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new V(o.sx || 1, o.sy || 1, o.sz || 1));
    this.geo(g, m, layer, tint, { su: 1, ...o });
  }
  // tube along world/local points; pts are local Vector3
  tube(layer, pts, r, tint, o = {}) {
    const s = Math.max(3, Math.round((o.seg || 7) * detail.seg)), n = pts.length, pos = [], nor = [], uv = [], ix = []; let len = 0; const T = new V(), U = new V(0, 1, 0), A = new V(), B = new V();
    let prev = null;
    for (let i = 0; i < n; i++) {
      T.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
      if (!prev) { A.crossVectors(Math.abs(T.y) > 0.95 ? _v.set(1, 0, 0) : U, T).normalize(); } else A.copy(prev).addScaledVector(T, -prev.dot(T)).normalize();
      prev = A.clone(); B.crossVectors(T, A); if (i) len += pts[i].distanceTo(pts[i - 1]);
      const rr = typeof r === 'function' ? r(i / (n - 1)) : r;
      for (let j = 0; j <= s; j++) { const a = j / s * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), nx = A.x * c + B.x * sn, ny = A.y * c + B.y * sn, nz = A.z * c + B.z * sn; pos.push(pts[i].x + nx * rr, pts[i].y + ny * rr, pts[i].z + nz * rr); nor.push(nx, ny, nz); uv.push(a * rr, len); }
      if (i) for (let j = 0; j < s; j++) { const a = (i - 1) * (s + 1) + j, b = a + s + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    const caps = o.caps !== false;
    if (caps) for (const [i, dir] of [[0, -1], [n - 1, 1]]) { T.copy(pts[i]).sub(pts[i ? i - 1 : 1]).normalize(); const b0 = pos.length / 3; pos.push(pts[i].x, pts[i].y, pts[i].z); nor.push(T.x, T.y, T.z); uv.push(0, 0); for (let j = 0; j <= s; j++) { const q = (i * (s + 1) + j) * 3; pos.push(pos[q], pos[q + 1], pos[q + 2]); nor.push(T.x, T.y, T.z); uv.push(nor[q] * 0.02, nor[q + 2] * 0.02); } for (let j = 0; j < s; j++) dir > 0 ? ix.push(b0, b0 + 1 + j, b0 + 2 + j) : ix.push(b0, b0 + 2 + j, b0 + 1 + j); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(ix);
    const wide = typeof r === 'function' ? Math.max(...pts.map((p, i) => r(i / (n - 1)))) : r, side = (n - 1) * s * 6, e0 = new V(), e1 = new V();
    G.userData.lod = (tol, tri) => { const k = Math.min(s, around(wide, tol)), keep = run(n, (a, b, q) => { e0.copy(pts[b]).sub(pts[a]); e1.copy(pts[q]).sub(pts[a]); const d = e0.lengthSq(); return e1.addScaledVector(e0, -(d ? clamp(e1.dot(e0) / d, 0, 1) : 0)).length(); }, tol); // same rings, some skipped
      for (let i = 1; i < keep.length; i++) for (let j = 0; j < k; j++) { const j0 = Math.round(j / k * s), j1 = Math.round((j + 1) / k * s), a = keep[i - 1] * (s + 1), b = keep[i] * (s + 1); tri(a + j0, a + j1, b + j0); tri(b + j0, a + j1, b + j1); }
      if (wide > tol) for (let i = side; i < ix.length; i += 3) tri(ix[i], ix[i + 1], ix[i + 2]); return true; };
    this.geo(G, null, layer, tint, { su: 1, ...o, col: undefined });
    if (o.col !== undefined && o.col !== false) this.tubeCol(pts, typeof r === 'function' ? r(0.5) : r, o.col);
  }
  tubeCol(pts, r, surf) { // square prism collider, flat side up
    const C = this.collide; let ring = null;
    for (let i = 0; i < pts.length; i++) {
      const T = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(); const A = Math.abs(T.y) > 0.95 ? new V(1, 0, 0) : new V(0, 1, 0).cross(T).normalize(); const B = T.clone().cross(A);
      const q = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => { const p = pts[i].clone().addScaledVector(A, a * r).addScaledVector(B, b * r).applyMatrix4(this.m); return C.v(p.x, p.y, p.z); });
      if (ring) for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; C.tri(ring[j], ring[k], q[j], surf); C.tri(q[j], ring[k], q[k], surf); } else { C.tri(q[0], q[2], q[1], surf); C.tri(q[0], q[3], q[2], surf); }
      ring = q;
    }
    C.tri(ring[0], ring[1], ring[2], surf); C.tri(ring[0], ring[2], ring[3], surf);
  }
  // arbitrary quad a,b,c,d (counter-clockwise seen from outside), optionally subdivided & displaced
  quad(layer, a, b, c, d, tint, o = {}) {
    const n1 = o.n1 || 1, n2 = o.n2 || 1, B = this.batch(), t = TILE_M[layer], cc = col(tint), i0 = B.i.n; const N = new V().subVectors(b, a).cross(new V().subVectors(d, a)).normalize(), W = N.clone().transformDirection(this.m), lu = a.distanceTo(b), lv = a.distanceTo(d), area2 = lu * lv, ou = o.ou ?? this.r() * 5, ov = o.ov ?? this.r() * 5, base = B.verts;
    for (let j = 0; j <= n2; j++) for (let i = 0; i <= n1; i++) {
      const u = i / n1, v = j / n2, p = new V().copy(a).lerp(b, u).lerp(new V().copy(d).lerp(c, u), v); if (o.disp) p.addScaledVector(N, o.disp(u, v)); p.applyMatrix4(this.m);
      let uu, vv; if (o.uv) { uu = lerp(o.uv[0], o.uv[2], u); vv = lerp(o.uv[1], o.uv[3], v); } else { uu = (o.rot ? v * lv : u * lu) / t + ou; vv = (o.rot ? u * lu : v * lv) / t + ov; }
      const s = o.shade ? o.shade(u, v) : 1; B.vert(p.x, p.y, p.z, W.x, W.y, W.z, uu, vv, layer, cc.r * 255 * s, cc.g * 255 * s, cc.b * 255 * s, (o.dirt ?? 1) * 255);
    }
    for (let j = 0; j < n2; j++) for (let i = 0; i < n1; i++) { const q = base + j * (n1 + 1) + i; B.tri(q, q + 1, q + n1 + 2); B.tri(q, q + n1 + 2, q + n1 + 1); }
    if (n1 * n2 > 1 || area2 < 0.6) B.part(i0, n1 * n2 > 1 && !o.disp && !o.shade ? (tol, w) => { const q = base + n1, r = base + n2 * (n1 + 1); w.tri(base, q, r + n1); w.tri(base, r + n1, r); return true; } : null);
    if (o.two) { const w = { ...o, two: false, col: undefined }; this.quad(layer, b, a, d, c, tint, w); }
    if (o.col !== undefined && o.col !== false) this.collide.quad(...[a, b, c, d].map(q => q.clone().applyMatrix4(this.m)), o.col);
  }
  colBox(x, y, z, w, h, d, surf, o = {}) { this.box(0, x, y, z, w, h, d, 0, { ...o, col: surf, hidden: true }); }
  colQuad(a, b, c, d, surf) { this.collide.quad(...[a, b, c, d].map(q => q.clone().applyMatrix4(this.m)), surf); }
}
export const v3 = (x, y, z) => new V(x, y, z);
export function catenary(a, b, sag, n = 12) { const r = []; for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); r.push(p); } return r; }
