// Static world queries on a BVH, plus a tiny rigid-body solver for the things cats knock over.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class Collider {
  constructor(geo, triSurface) { this.layers = [this.#mk(geo, triSurface, true)]; this.movers = []; this.ray_ = new THREE.Ray(); this.s_ = new THREE.Sphere(); this.o_ = V(); this.d_ = V(); }
  #mk(geo, surf, on) { const bvh = new MeshBVH(geo, { indirect: true, maxLeafTris: 6 }), pos = geo.attributes.position.array, idx = geo.index.array, n = idx.length / 3, nrm = new Float32Array(n * 3), a = V(), b = V(), c = V();
    for (let i = 0; i < n; i++) { a.fromArray(pos, idx[i * 3] * 3); b.fromArray(pos, idx[i * 3 + 1] * 3); c.fromArray(pos, idx[i * 3 + 2] * 3); b.sub(a); c.sub(a); b.cross(c).normalize().toArray(nrm, i * 3); } return { bvh, surf, nrm, on }; }
  add(geo, surf) { const l = this.#mk(geo, surf, false); this.layers.push(l); return l; }
  // a solid that moves: at(t, pos, quat) says where it is. Everything it does is a function of time, so it can be replayed.
  addMover({ geo, surf, at, name }) { const l = this.#mk(geo, surf, true), Q = () => new THREE.Quaternion(); geo.computeBoundingSphere(); l.mv = { name, at, pos: V(), quat: Q(), pp: V(), pq: Q(), iq: Q(), c: V(), bs: geo.boundingSphere, l }; this.movers.push(l.mv); this.layers.push(l); return l.mv; }
  velAt(m, p) { const q = this.back(m, V().copy(p)); return this.dt > 0 ? q.sub(p).multiplyScalar(-1 / this.dt) : q.set(0, 0, 0); }
  setTime(t) { this.dt = Math.min(.1, Math.max(0, t - (this.T ?? t))); this.T = t; for (const m of this.movers) { m.pp.copy(m.pos); m.pq.copy(m.quat); m.at(t, m.pos, m.quat); m.iq.copy(m.quat).invert(); m.c.copy(m.bs.center).applyQuaternion(m.quat).add(m.pos); } }
  // where a point that rides on the mover has gone since the last setTime
  carry(m, p) { return p.sub(m.pp).applyQuaternion(_q.copy(m.pq).invert()).applyQuaternion(m.quat).add(m.pos); }
  back(m, p) { return p.sub(m.pos).applyQuaternion(m.iq).applyQuaternion(m.pq).add(m.pp); }
  // nearest hit; normal faces the ray origin
  ray(o, d, far) { const R = this.ray_; this.o_.copy(o); this.d_.copy(d).normalize(); let best = null; for (const l of this.layers) { if (!l.on) continue; const m = l.mv; R.origin.copy(this.o_); R.direction.copy(this.d_);
      if (m) { _a.copy(m.c).sub(this.o_); const t = Math.min(far, Math.max(0, _a.dot(this.d_))); if (_a.addScaledVector(this.d_, -t).lengthSq() > m.bs.radius * m.bs.radius) continue; R.origin.sub(m.pos).applyQuaternion(m.iq); R.direction.applyQuaternion(m.iq); }
      const h = l.bvh.raycastFirst(R, THREE.DoubleSide, 0, best ? best.distance : far); if (h && (!best || h.distance < best.distance)) { h.l = l; if (m) h.point.applyQuaternion(m.quat).add(m.pos); best = h; } }
    if (!best) return null; const n = V().fromArray(best.l.nrm, best.faceIndex * 3); if (best.l.mv) n.applyQuaternion(best.l.mv.quat); const back = n.dot(this.d_) > 0; if (back) n.negate(); return { back, point: best.point.clone(), normal: n, distance: best.distance, surf: best.l.surf ? best.l.surf[best.faceIndex] : 0, trip: best.l !== this.layers[0] && !best.l.mv, mv: best.l.mv || null }; }
  // push a sphere out of everything it touches; fills contacts
  sphere(c, r, contacts) { const p = V(), d = V(), k = V(); let moved = false;
    for (let it = 0; it < 4; it++) { let deep = 1e-4, bn = null, bs = 0, bm = null; this.s_.radius = r;
      for (const l of this.layers) { if (!l.on) continue; const m = l.mv; k.copy(c); if (m) { if (m.c.distanceTo(c) > m.bs.radius + r) continue; k.sub(m.pos).applyQuaternion(m.iq); } this.s_.center.copy(k);
        l.bvh.shapecast({ intersectsBounds: (b) => b.intersectsSphere(this.s_), intersectsTriangle: (t, i) => { t.closestPointToPoint(k, p); d.copy(k).sub(p); const L = d.length(); if (L < r && r - L > deep) { deep = r - L; bn = L > 1e-5 ? d.clone().divideScalar(L) : V().fromArray(l.nrm, i * 3); bs = l.surf ? l.surf[i] : 0; bm = m; if (m) bn.applyQuaternion(m.quat); } return false; } }); }
      if (!bn) break; c.addScaledVector(bn, deep); moved = true; contacts?.push({ n: bn, surf: bs, depth: deep, mv: bm }); } return moved; }
}
const _a = V(), _q = new THREE.Quaternion();

// ---- props ------------------------------------------------------------------------------------------
// Each prop is a rigid body whose surface is sampled by points; contacts are resolved with impulses at those points.
const G = V(0, -9.81, 0);
export class Props {
  constructor(col, list, onHit) { this.col = col; this.onHit = onHit; this.b = list.map(p => {
    const s = p.size, pts = []; let I;
    if (p.shape === 'sphere') { pts.push([0, 0, 0]); const i = .4 * p.mass * s[0] ** 2; I = V(i, i, i); }
    else if (p.shape === 'cylinder') { const [r, h] = s; for (let i = 0; i < 8; i++) for (const y of [-1, 1]) pts.push([Math.cos(i * Math.PI / 4) * r, y * h / 2, Math.sin(i * Math.PI / 4) * r]); const a = p.mass * (3 * r * r + h * h) / 12; I = V(a, .5 * p.mass * r * r, a); }
    else { for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) pts.push([x * s[0] / 2, y * s[1] / 2, z * s[2] / 2]); const k = p.mass / 12; I = V(k * (s[1] ** 2 + s[2] ** 2), k * (s[0] ** 2 + s[2] ** 2), k * (s[0] ** 2 + s[1] ** 2)); }
    const rad = p.shape === 'sphere' ? s[0] : p.shape === 'cylinder' ? Math.hypot(s[0], s[1] / 2) : Math.hypot(...s) / 2;
    return { p, o: p.object, x: p.object.position, q: p.object.quaternion, v: V(), w: V(), pts: pts.map(a => V(...a)), im: 1 / p.mass, iI: V(1 / I.x, 1 / I.y, 1 / I.z), rad, sr: p.shape === 'sphere' ? s[0] : 0, sleep: 1, home: p.object.position.clone(), hq: p.object.quaternion.clone(), snd: 0 }; }); }
  reset() { for (const b of this.b) { b.x.copy(b.home); b.q.copy(b.hq); b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.sleep = 1; } }
  #iw(b, t) { const qi = b.q.clone().invert(); return t.clone().applyQuaternion(qi).multiply(b.iI).applyQuaternion(b.q); } // world inverse inertia * t
  impulse(b, j, r) { b.sleep = 0; b.v.addScaledVector(j, b.im); b.w.add(this.#iw(b, V().crossVectors(r, j))); b.w.clampLength(0, 40); }
  #contact(b, r, n, depth, e, mu, vel) { const vr = V().crossVectors(b.w, r).add(b.v); if (vel) vr.sub(vel); const vn = vr.dot(n), k = (d) => b.im + V().crossVectors(this.#iw(b, V().crossVectors(r, d)), r).dot(d); b.x.addScaledVector(n, depth * .6); if (vn >= 0) return 0;
    const jn = -(1 + (vn < -.6 ? e : 0)) * vn / k(n); this.impulse(b, n.clone().multiplyScalar(jn), r); const t = vr.addScaledVector(n, -vn), tl = t.length(); if (tl > 1e-4) { t.divideScalar(tl); const jt = Math.min(mu * jn, tl / k(t)); this.impulse(b, t.multiplyScalar(-jt), r); } return jn * b.im; }
  // cat: spheres [{c, r}] moving at vel
  update(dt, spheres, vel, killY) { const n = 2, h = dt / n; let push = 0;
    for (const b of this.b) { if (b.x.distanceToSquared(spheres[0].c) > 900 && b.sleep >= 1) continue; b.snd = Math.max(0, b.snd - dt);
      for (let s = 0; s < n; s++) {
        for (const sp of spheres) { const d = b.x.clone().sub(sp.c), L = d.length(); if (L < sp.r + b.rad) { // closest point of the body to the sphere centre
            let c; const loc = sp.c.clone().sub(b.x).applyQuaternion(b.q.clone().invert()), z = b.p.size; if (b.p.shape === 'box') c = loc.clone().clamp(V(-z[0] / 2, -z[1] / 2, -z[2] / 2), V(z[0] / 2, z[1] / 2, z[2] / 2)); else if (b.p.shape === 'cylinder') { const rr = Math.hypot(loc.x, loc.z), k = rr > z[0] ? z[0] / rr : 1; c = V(loc.x * k, Math.min(z[1] / 2, Math.max(-z[1] / 2, loc.y)), loc.z * k); } else c = loc.clone().clampLength(0, z[0]);
            const cw = c.applyQuaternion(b.q), nn = cw.clone().add(b.x).sub(sp.c), dl = nn.length(); if (dl < sp.r) { if (dl < 1e-4) nn.copy(d); nn.y *= .4; nn.normalize(); const j = this.#contact(b, cw, nn, Math.min(.02, sp.r - dl), .1, .4, vel); push = Math.max(push, j * b.p.mass); if (j > .35 && !b.snd) { b.snd = .15; this.onHit?.(b, Math.min(1, j * .4)); } } } }
        if (b.sleep >= 1) continue; b.v.addScaledVector(G, h); b.v.multiplyScalar(1 - .15 * h); b.w.multiplyScalar(1 - 1.2 * h); b.x.addScaledVector(b.v, h); const wq = new THREE.Quaternion(b.w.x * h / 2, b.w.y * h / 2, b.w.z * h / 2, 0).multiply(b.q); b.q.set(b.q.x + wq.x, b.q.y + wq.y, b.q.z + wq.z, b.q.w + wq.w).normalize();
        let hit = 0; if (b.sr) { const c = b.x.clone(), ct = []; if (this.col.sphere(c, b.sr, ct)) for (const k of ct) hit = Math.max(hit, this.#contact(b, k.n.clone().multiplyScalar(-b.sr), k.n, k.depth, .55, .5)); }
        else { const lo = [], dd = V(0, -1, 0); for (const p of b.pts) { const r = p.clone().applyQuaternion(b.q), sp2 = V().crossVectors(b.w, r).add(b.v), len = r.length(); const dir = r.clone().divideScalar(len || 1), k = this.col.ray(b.x, dir, len); if (k) { const pen = (len - k.distance) * Math.max(.15, -k.normal.dot(dir)); lo.push([r, k.normal, pen]); } } const m = lo.length || 1; for (const [r, nn, pen] of lo) hit = Math.max(hit, this.#contact(b, r, nn, pen / m * 1.2, .22, .55)); }
        if (hit > .5 && !b.snd) { b.snd = .12; this.onHit?.(b, Math.min(1, hit * .3)); }
        if (b.v.lengthSq() < .004 && b.w.lengthSq() < .05 && hit) b.sleep += h * 3; else b.sleep = 0;
      }
      if (b.x.y < killY - 4) { b.x.copy(b.home); b.q.copy(b.hq); b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.sleep = 1; }
    } return push; }
}
