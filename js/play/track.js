// One clean run of a level, recorded with the real cat (tools/dev/record.mjs). Rivals replay it, chasers follow it, and the player is measured against it.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), MODES = ['ground', 'air', 'climb', 'mantle', 'wallrun', 'rope', 'cloth', 'swing', 'slide', 'box', 'sled'];
// the runs were recorded when the cat ran a little faster: rivals, chasers and par times go by them, so they slow down with it
export const PACE = .94;
export class Track {
  constructor(d) {
    const b = atob(d.data), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); const a = new Int16Array(u.buffer), wrap = [0, 0, 0]; /* 16 bits of centimetres run out after 327 m: carry on counting */ this.n = d.n; this.hz = d.hz; this.len = (d.n - 1) / d.hz; this.far = (24 / d.hz) ** 2; /* faster than this between two samples is not running but being put somewhere else */ this.marks = d.marks; this.names = Object.keys(d.marks);
    this.p = []; this.q = []; this.m = []; this.s = [0]; for (let i = 0; i < d.n; i++) { const k = i * 8; if (i) for (let c = 0; c < 3; c++) { const j = a[k + c] - a[k + c - 8]; if (j > 32768) wrap[c] -= 655.36; else if (j < -32768) wrap[c] += 655.36; } this.p.push(V(d.o[0] + wrap[0] + a[k] / 100, d.o[1] + wrap[1] + a[k + 1] / 100, d.o[2] + wrap[2] + a[k + 2] / 100)); this.q.push(new THREE.Quaternion(a[k + 3], a[k + 4], a[k + 5], a[k + 6]).normalize()); this.m.push(MODES[a[k + 7]]); if (i) this.s.push(this.s[i - 1] + this.p[i].distanceTo(this.p[i - 1])); }
    this.soft = this.p.map((_, i) => { const c = V(); let w = 0; for (let j = -8; j <= 8; j++) { const k = i + j; if (k < 0 || k >= d.n) continue; const g = Math.exp(-j * j / 22); c.addScaledVector(this.p[k], g); w += g; } return c.divideScalar(w); });
  }
  start(name) { return (this.marks[name] ?? 0) / this.hz; }
  end(name) { const i = this.names.indexOf(name); return i < 0 || i === this.names.length - 1 ? this.len : this.marks[this.names[i + 1]] / this.hz; }
  #at(t) { const f = Math.min(this.n - 1.001, Math.max(0, t * this.hz)), i = Math.floor(f); return [i, f - i]; }
  pos(t, out = V(), soft = false) { const [i, k] = this.#at(t), L = soft ? this.soft : this.p; const a = L[i], b = L[i + 1]; if (soft || a.distanceToSquared(b) > this.far) return out.lerpVectors(a, b, a.distanceToSquared(b) > this.far && !soft ? 0 : k); const z = L[Math.max(0, i - 1)], c = L[Math.min(this.n - 1, i + 2)], k2 = k * k, k3 = k2 * k; if (z.distanceToSquared(a) > this.far || c.distanceToSquared(b) > this.far) return out.lerpVectors(a, b, k);
    return out.set(0, 0, 0).addScaledVector(a, 2 * k3 - 3 * k2 + 1).addScaledVector(b, -2 * k3 + 3 * k2).addScaledVector(V().subVectors(b, z), .5 * (k3 - 2 * k2 + k)).addScaledVector(V().subVectors(c, a), .5 * (k3 - k2)); }
  quat(t, out = new THREE.Quaternion()) { const [i, k] = this.#at(t); return out.slerpQuaternions(this.q[i], this.q[i + 1], k); }
  mode(t) { const [i, k] = this.#at(t); return this.m[k > .5 ? i + 1 : i]; }
  dist(t) { const [i, k] = this.#at(t); return this.s[i] + (this.s[i + 1] - this.s[i]) * k; }
  timeAt(s) { let a = 0, b = this.n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.s[m] <= s) a = m; else b = m; } const L = this.s[b] - this.s[a]; return (a + (L > 1e-6 ? Math.min(1, Math.max(0, (s - this.s[a]) / L)) : 0)) / this.hz; }
  vel(t, out = V()) { const a = this.pos(t - .04), b = this.pos(t + .04, V()); return out.subVectors(b, a).divideScalar(.08); }
  dir(t, out = V()) { const a = this.pos(t - .25, V(), true), b = this.pos(t + .25, V(), true); out.subVectors(b, a).setY(0); return out.lengthSq() > 1e-6 ? out.normalize() : out.set(0, 0, -1); }
  // where along the run is this point? looks near the last answer first
  find(P, t, back = 1.2, ahead = 3.2) { const go = (a, b) => { let bi = -1, bd = 1e9; for (let i = Math.max(0, a); i <= Math.min(this.n - 1, b); i++) { const d = this.p[i].distanceToSquared(P); if (d < bd) { bd = d; bi = i; } } return [bi / this.hz, Math.sqrt(bd)]; }; const c = Math.round(t * this.hz); let r = go(c - Math.round(back * this.hz), c + Math.round(ahead * this.hz)); if (r[1] > 1.2) { const f = go(c, c + Math.round(14 * this.hz)); if (f[1] < Math.min(1.5, r[1] * .5)) r = f; }   // cut across a roof: further on is where he is
    if (r[1] > 4.5) { const w = go(0, this.n - 1); if (w[1] < r[1] - 1) r = w; } return r; }
  firm(t, dir = 1) { let [i] = this.#at(t); while (i > 0 && i < this.n - 1 && !(this.m[i] === 'ground' && this.m[i + 1] === 'ground')) i += dir; return i / this.hz; }
}
