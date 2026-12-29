// Small animals with joints: one instanced mesh, any number of the same kind, every joint posed on the CPU and handed to the shader in a little float texture.
//   const B = joints([['hip', null, x, y, z], ['chest', 'hip', x, y, z], ...])      where the joints are in the resting shape
//   const g = new Geo(); g.surf(..., { x: B.on('hip') });  x: B.on('hip', 'chest', (u, v, p) => share of the second)      which joint a vertex hangs on; the last number of aX is free (o.k)
//   const R = new Rig(env, B, geo, max, { key, surf, ... });  every frame: R.begin(); const i = R.put(matrix, s0, s1, s2, s3); R.rot(k, x, y, z); R.scl(k, x, y, z); R.off(k, x, y, z); R.done(); ... R.end()
import * as THREE from 'three';
import { lit, mesh } from './lib.js';
export function joints(list) {
  const id = {}, B = list.map(([n, par, x, y, z], i) => { id[n] = i; return { n, par: par == null ? -1 : id[par], x, y, z }; });
  B.id = id; B.on = (a, b = a, w = 0, k = 0) => (u, v, p, n) => [id[a], id[b], typeof w === 'function' ? Math.min(1, Math.max(0, w(u, v, p))) : w, typeof k === 'function' ? k(u, v, p, n) : k]; return B;
}
export const JOINT_VP = 'attribute vec4 aS; varying vec4 vS; uniform highp sampler2D uJ; mat4 jt(float b){ int k=int(b+.5)*3; vec4 a=texelFetch(uJ,ivec2(k,gl_InstanceID),0), c=texelFetch(uJ,ivec2(k+1,gl_InstanceID),0), d=texelFetch(uJ,ivec2(k+2,gl_InstanceID),0); return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.); }\n';
export const JOINT_BEND = 'vS=aS; BEFORE\n { mat4 jm=jt(aX.x); if(aX.z>.001) jm=jm*(1.-aX.z)+jt(aX.y)*aX.z; p=(jm*vec4(p,1.)).xyz; n=normalize(mat3(jm)*n); }\n';
export class Rig {
  constructor(env, B, geo, max, { key, surf = '', film = .35, stay = 1.2, sss = '', uniforms = {}, vp = '', fp = '', before = '', after = '', side = THREE.DoubleSide, name = key, cast = true }) {
    this.B = B; this.nb = B.length; this.max = max; this.n = 0; const N = this.nb; this.data = new Float32Array(N * 3 * max * 4); this.tex = new THREE.DataTexture(this.data, N * 3, max, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
    this.r = new Float32Array(N * 3); this.s = new Float32Array(N * 3).fill(1); this.o = new Float32Array(N * 3); this.W = Array.from({ length: N }, () => new THREE.Matrix4());
    this.aS = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.aS.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aS', this.aS);
    const mat = lit({ trip: env.trip, key, side, film, stay, sss, uniforms: { uJ: { value: this.tex }, ...uniforms }, vp: JOINT_VP + vp, bend: JOINT_BEND.replace('BEFORE', before) + after, fp: 'varying vec4 vS;\n' + fp, surf });
    const m = this.m = mesh(geo, mat, { count: max, cast, receive: true }); m.name = name; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.visible = false; env.group.add(m); this.tris = geo.index.count / 3;
    this._l = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._p = new THREE.Vector3(); this._s = new THREE.Vector3();
  }
  begin() { this.n = 0; }
  put(M, a = 0, b = 0, c = 0, d = 0) { if (this.n >= this.max) return -1; const i = this.n++; M.toArray(this.m.instanceMatrix.array, i * 16); this.aS.array.set([a, b, c, d], i * 4); this.r.fill(0); this.o.fill(0); this.s.fill(1); this.M = M; return i; }
  rot(k, x, y = 0, z = 0) { k *= 3; this.r[k] = x; this.r[k + 1] = y; this.r[k + 2] = z; }
  scl(k, x, y = x, z = x) { k *= 3; this.s[k] = x; this.s[k + 1] = y; this.s[k + 2] = z; }
  off(k, x, y, z) { k *= 3; this.o[k] = x; this.o[k + 1] = y; this.o[k + 2] = z; }
  // work the joints out and write them down
  done() { const { B, W, r, s, o, data } = this; let w = (this.n - 1) * this.nb * 12;
    for (let k = 0; k < B.length; k++) { const b = B[k], q = b.par < 0 ? null : B[b.par], j = k * 3; this._p.set(b.x - (q ? q.x : 0) + o[j], b.y - (q ? q.y : 0) + o[j + 1], b.z - (q ? q.z : 0) + o[j + 2]); this._l.compose(this._p, this._q.setFromEuler(this._e.set(r[j], r[j + 1], r[j + 2], 'YXZ')), this._s.set(s[j], s[j + 1], s[j + 2])); const m = q ? W[k].multiplyMatrices(W[b.par], this._l) : W[k].copy(this._l), e = m.elements;
      for (let c = 0; c < 3; c++) { data[w++] = e[c]; data[w++] = e[4 + c]; data[w++] = e[8 + c]; data[w++] = e[12 + c] - e[c] * b.x - e[4 + c] * b.y - e[8 + c] * b.z; } } }
  // where a point of the resting shape that hangs on joint k is now, in the world (after done())
  at(k, x, y, z, out) { const b = this.B[k]; return out.set(x - b.x, y - b.y, z - b.z).applyMatrix4(this.W[k]).applyMatrix4(this.M); }
  end() { const m = this.m; m.count = this.n; m.visible = this.n > 0; if (this.n) { this.tex.needsUpdate = true; m.instanceMatrix.needsUpdate = true; this.aS.needsUpdate = true; } }
}
// fluff: little pointed tufts all over a surface that has been built already, so that the outline is soft. f(p, n) -> null or { len, col, lean (Vector3) }
export function tufts(g, from, to, count, R, f) {
  const P = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3(), B = new THREE.Vector3(), tri = []; let sum = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), rd = (A, k, o) => o.set(A[k * 3], A[k * 3 + 1], A[k * 3 + 2]);
  for (let i = from; i < to; i += 3) { rd(g.p, g.i[i], a); rd(g.p, g.i[i + 1], b); rd(g.p, g.i[i + 2], c); sum += b.sub(a).cross(c.sub(a)).length(); tri.push(sum); }
  for (let k = 0; k < count; k++) { const w = R() * sum; let lo = 0, hi = tri.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (tri[m] < w) lo = m + 1; else hi = m; } const i = from + lo * 3; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w0 = 1 - u - v, ia = g.i[i], ib = g.i[i + 1], ic = g.i[i + 2], mix = (A, s, j) => A[ia * s + j] * w0 + A[ib * s + j] * u + A[ic * s + j] * v;
    P.set(mix(g.p, 3, 0), mix(g.p, 3, 1), mix(g.p, 3, 2)); N.set(mix(g.n, 3, 0), mix(g.n, 3, 1), mix(g.n, 3, 2)).normalize(); const o = f(P, N); if (!o) continue; T.copy(o.lean).addScaledVector(N, -o.lean.dot(N)); if (T.lengthSq() < 1e-6) T.set(1, 0, 0); T.normalize(); B.crossVectors(N, T); const l = o.len * (.6 + .8 * R()), wd = o.w ?? l * .28, up = .30 + .5 * R(), base = g.verts, X = [g.x[ia * 4], g.x[ia * 4 + 1], mix(g.x, 4, 2), g.x[ia * 4 + 3]], C = [Math.pow(mix(g.c, 4, 0), 2), Math.pow(mix(g.c, 4, 1), 2), Math.pow(mix(g.c, 4, 2), 2)], ao = mix(g.c, 4, 3), pat = Math.round(g.m[ia * 4 + 3] * 8), side = (R() - .5) * .8;
    const put = (x, t, h, q) => { const pt = P.clone().addScaledVector(B, x + side * t).addScaledVector(T, t).addScaledVector(N, h), nn = N.clone().addScaledVector(B, x / (wd || 1) * .35).normalize(); g.vert(pt, nn, { col: C.map((c, j) => c * (o.col ? o.col[j] : 1) * q), m: [0, .85, 0, pat], ao: ao * (q < 1 ? .92 : 1), x: X }); };
    put(-wd, -l * .1, -.001, .94); put(wd, -l * .1, -.001, .94); put(0, l * .92, l * up, 1.08); g.i.push(base, base + 1, base + 2); }
  return g;
}
