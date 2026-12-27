// A whole run in a chat message: where the cat was and how it was turned, squeezed into about 1,000 letters and digits for a minute.
//   encode({ level, cat, name, t, m, score, map, week, day, track }) -> 'PURR-...'     track: what ghost.save() gives { hz, n, o, data }
//   decode(text) -> the same, with a clean track, or null. Whatever is pasted, it never throws and never returns a value outside the limits below.
// How: only the moments that matter are kept (the rest is redrawn as a smooth curve), each one is guessed from those before it, and only the error of the guess is
// written, with an arithmetic coder that learns as it goes (much tighter than deflate for so little data). Letters and digits only: chats eat _ and *.
// No imports: the server uses this file too.

export const CATS_ = ['pamuk', 'boncuk', 'duman', 'zeytin', 'aslan', 'ipek', 'lokum', 'sultan', 'komur', 'huysuz', 'benek', 'lale'];   // only ever add at the end: a code holds the place in this list
// the place in this list is what a code stores: only ever add to the end
export const LEVELS_ = ['golden', 'domes', 'market', 'tower', 'harbour', 'night', 'snow', 'tram', 'balloons', 'dream', 'bigred', 'endless'];
const CUT = 24;                                                    // metres a second: anything faster is not running but being put back after a fall
export const LIMIT = { chars: 9000, bytes: 6500, time: 600, metres: 5000, score: 999999, name: 14, far: 2000, speed: 34, jumps: 60 };
const VERSION = 1, HZ = 12, OUT = 15, POS = 25, ROT = 16, MODES = 11;       // positions in 1/25 m, turns in 1/16 rad
const TOL = .07, TURN = .17, STEP = 16;                                       // how far the curve may stray (m, rad), longest gap between two kept moments (ticks)

// ---------------------------------------------------------------- names: letters, digits and a little punctuation, whatever the script
export function cleanName(s) {
  let o = ''; try { s = String(s ?? '').normalize('NFC'); } catch { return ''; }
  let marks = 0, n = 0; for (const c of s.slice(0, 200)) { if (/\p{M}/u.test(c)) { if (!o || ++marks > 1) continue; o += c; continue; } if (!/[\p{L}\p{N} .'!?&+-]/u.test(c)) continue; if (c === ' ' && (!o || o.endsWith(' '))) continue; if (n >= LIMIT.name) break; o += c; n++; marks = 0; }
  return o.trim();
}

// ---------------------------------------------------------------- the coder: one bit at a time, each with its own running guess
const RATE = Int32Array.from({ length: 40 }, (_, i) => Math.floor(65536 / (i + 1.6)));
const newP = () => ({ p: 32768, n: 0 });
const learn = (c, bit) => { const r = RATE[Math.min(c.n, 26)]; c.p += Math.trunc(((bit ? 0 : 65535) - c.p) * r / 65536); if (c.p < 700) c.p = 700; else if (c.p > 64836) c.p = 64836; if (c.n < 39) c.n++; };
class Enc {
  constructor() { this.low = 0; this.range = 0xffffffff; this.cache = 0; this.size = 1; this.out = []; }
  shift() { if (this.low < 0xff000000 || this.low >= 0x100000000) { const c = this.low >= 0x100000000 ? 1 : 0; let k = this.cache; do { this.out.push((k + c) & 255); k = 255; } while (--this.size); this.cache = Math.floor(this.low / 0x1000000) & 255; } this.size++; this.low = (this.low % 0x1000000) * 256; }
  bit(c, b) { const x = Math.floor(this.range / 65536) * c.p; if (!b) this.range = x; else { this.low += x; this.range -= x; } learn(c, b); while (this.range < 0x1000000) { this.range *= 256; this.shift(); } return b; }
  end() { for (let i = 0; i < 5; i++) this.shift(); const o = this.out.slice(1); while (o.length && !o[o.length - 1]) o.pop(); return o; }
}
class Dec {
  constructor(b, i) { this.b = b; this.i = i; this.range = 0xffffffff; this.code = 0; for (let k = 0; k < 4; k++) this.code = this.code * 256 + this.next(); }
  next() { return this.i < this.b.length ? this.b[this.i++] : (this.i++, 0); }
  bit(c) { const x = Math.floor(this.range / 65536) * c.p; let b; if (this.code < x) { this.range = x; b = 0; } else { this.code -= x; this.range -= x; b = 1; } learn(c, b); while (this.range < 0x1000000) { this.range *= 256; this.code = this.code * 256 + this.next(); } return b; }
  get over() { return this.i > this.b.length + 6; }
}
// whole numbers and small sets, written with those bits. The same code reads and writes: v is ignored when reading
class Model {
  constructor(c, reading) { this.c = c; this.r = reading; this.m = new Map(); }
  b(key, v) { let p = this.m.get(key); if (!p) this.m.set(key, p = newP()); return this.r ? this.c.bit(p) : this.c.bit(p, v ? 1 : 0); }
  // one of n
  pick(key, v, n) { let k = 1, bits = 0; while (1 << bits < n) bits++; for (let i = bits - 1; i >= 0; i--) k = k * 2 + this.b(key + k, v >> i & 1); return k - (1 << bits); }
  // a signed number, small ones cheap
  num(key, v) { const a = Math.abs(v); if (!this.b(key + 'z', a > 0)) return 0; const s = this.b(key + 's', v < 0); let len = 0; const want = this.r ? 0 : 31 - Math.clz32(a); while (len < 15 && this.b(key + 'l' + len, want > len)) len++; let k = 1; for (let i = len - 1; i >= 0; i--) k = k * 2 + this.b(key + 'm' + (i === len - 1 ? len : 'r'), a >> i & 1); return s ? -k : k; }
}

// ---------------------------------------------------------------- turns, as plain arrays [x, y, z, w]
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const inv = a => [-a[0], -a[1], -a[2], a[3]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l, a[3] / l]; };
const log = q => { const s = q[3] < 0 ? -1 : 1, l = Math.hypot(q[0], q[1], q[2]); if (l < 1e-7) return [0, 0, 0]; const k = 2 * Math.atan2(l, q[3] * s) * s / l; return [q[0] * k, q[1] * k, q[2] * k]; };
const exp = r => { const l = Math.hypot(...r); if (l < 1e-9) return [0, 0, 0, 1]; const k = Math.sin(l / 2) / l; return [r[0] * k, r[1] * k, r[2] * k, Math.cos(l / 2)]; };
const between = (a, b, k) => { const r = log(mul(inv(a), b)); return unit(mul(a, exp([r[0] * k, r[1] * k, r[2] * k]))); };
const apart = (a, b) => Math.hypot(...log(mul(inv(a), b)));

// ---------------------------------------------------------------- the curve through the kept moments: K = [{ i, p:[x,y,z], q, m }]. cut: put somewhere else (a fall), nothing in between
const slope = (K, k, c) => { const a = K[k - 1], b = K[k], d = K[k + 1], l = a && !b.cut, r = d && !d.cut; if (l && r) { const u = b.i - a.i, v = d.i - b.i, x = (b.p[c] - a.p[c]) / u, y = (d.p[c] - b.p[c]) / v; return (x * v + y * u) / (u + v); } return l ? (b.p[c] - a.p[c]) / (b.i - a.i) : r ? (d.p[c] - b.p[c]) / (d.i - b.i) : 0; };
function curve(K, k, i) { // the point at tick i, between K[k] and K[k + 1]
  const a = K[k], b = K[k + 1]; if (!b) return { p: a.p, q: a.q, m: a.m }; const T = b.i - a.i, u = (i - a.i) / T; if (b.cut) return u < .999 ? { p: a.p, q: a.q, m: a.m } : { p: b.p, q: b.q, m: b.m };
  const u2 = u * u, u3 = u2 * u, p = [0, 1, 2].map(c => a.p[c] * (2 * u3 - 3 * u2 + 1) + b.p[c] * (3 * u2 - 2 * u3) + slope(K, k, c) * T * (u3 - 2 * u2 + u) + slope(K, k + 1, c) * T * (u3 - u2)); return { p, q: between(a.q, b.q, u), m: u > .5 ? b.m : a.m };
}

function unpackTrack(d) { // what ghost.save() made, as plain numbers at 12 a second
  const b = atob(d.data), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); const a = new Int16Array(u.buffer), w = [0, 0, 0], S = [];
  for (let i = 0; i < d.n; i++) { const k = i * 8; if (i) for (let c = 0; c < 3; c++) { const j = a[k + c] - a[k + c - 8]; if (j > 32768) w[c] -= 655.36; else if (j < -32768) w[c] += 655.36; } S.push({ p: [0, 1, 2].map(c => d.o[c] + w[c] + a[k + c] / 100), q: unit([a[k + 3], a[k + 4], a[k + 5], a[k + 6]]), m: a[k + 7] }); }
  if (d.hz === HZ) return S; const N = Math.floor((d.n - 1) / d.hz * HZ) + 1; return Array.from({ length: N }, (_, i) => { const f = Math.min(d.n - 1.001, i / HZ * d.hz), j = Math.floor(f), k = f - j, A = S[j], B = S[j + 1]; const far = Math.hypot(...A.p.map((v, c) => v - B.p[c])) > CUT / d.hz; return { p: A.p.map((v, c) => far ? v : v + (B.p[c] - v) * k), q: far ? A.q : between(A.q, B.q, k), m: (k > .5 ? B : A).m }; });
}
function packTrack(at, n, o) { // the format of js/play/track.js, 15 a second
  const a = new Int16Array(n * 8); for (let i = 0; i < n; i++) { const s = at(i), g = s.q[3] < 0 ? -1 : 1; a.set([...s.p.map((v, c) => Math.round((v - o[c]) * 100)), ...s.q.map(v => v * g * 32000), s.m], i * 8); }
  const u = new Uint8Array(a.buffer); let b = ''; for (let i = 0; i < u.length; i += 4096) b += String.fromCharCode(...u.subarray(i, i + 4096)); return { hz: OUT, n, o, data: btoa(b) };
}
const cls = v => { v = Math.abs(v); return v === 0 ? 0 : v < 3 ? 1 : v < 9 ? 2 : 3; };

// one kept moment after another; writes when given K, reads when not. Everything that steers the coder is a whole number, so every browser agrees
function moments(M, n, K) {
  const R = M.r, out = []; let i = 0, p = [0, 0, 0], v = [0, 0, 0], vs = 1, q = [0, 0, 0, 1], r = [0, 0, 0], m = 0, st = 4, ep = [0, 0, 0], air = 0;
  for (let k = 0; i < n - 1 || k === 0; k++) {
    if (k > 0 && out.length > n) return null; const w = R ? null : K[k], c = {};
    if (k > 0) { const d = M.pick('t' + Math.min(st, 9) + (air ? 'a' : 'g'), R ? 0 : w.i - i - 1, STEP) + 1; if (i + d > n - 1) return null; i += d; c.d = d; } else c.d = 1;
    const m1 = M.pick('m' + m + '.', R ? 0 : w.m, 16); if (m1 >= MODES) return null; const cut = k > 0 ? M.b('c', R ? 0 : w.cut) : 1, now = m1 === 1 || m1 === 7 ? 1 : 0, key = now + (air ? 'a' : 'g'), dt = c.d, sz = dt < 3 ? 0 : dt < 6 ? 1 : 2, P = [], E = [];
    for (let x = 0; x < 3; x++) { const g = cut ? p[x] : p[x] + Math.round(v[x] * dt / vs) - (x === 1 && now && air ? Math.round(.5 * 9.81 * POS / HZ / HZ * dt * (dt + vs)) : 0), e = cut ? 0 : x === 0 ? cls(ep[0]) : x === 2 ? cls(E[0]) : cls(ep[1]), h = M.num((cut ? 'j' : 'p') + (x === 1 ? 'y' : 'x') + key + sz + e, R ? 0 : w.P[x] - g); E.push(h); P.push(g + h); if (Math.abs(P[x]) > LIMIT.far * POS) return null; }
    const f = [0, 1, 2].map(x => { const g = Math.abs(r[x]) > 5 ? r[x] : 0, big = cls(r[x]); if (R) return g + M.num('r' + x + big + sz + (g ? 'g' : ''), 0); return { g, key: 'r' + x + big + sz + (g ? 'g' : '') }; });
    let rr; if (R) rr = f; else { const l = log(mul(inv(q), w.q)); rr = f.map((o, x) => o.g + M.num(o.key, Math.round(l[x] * ROT) - o.g)); }
    if (rr.some(x => Math.abs(x) > 60)) return null; q = unit(mul(q, exp(rr.map(x => x / ROT))));
    if (cut) { v = [0, 0, 0]; vs = 1; ep = [0, 0, 0]; r = [0, 0, 0]; } else { v = P.map((x, y) => x - p[y]); vs = dt; ep = E; r = rr; } p = P; m = m1; air = now; st = dt;
    out.push({ i, p: P.map(x => x / POS), q, m, cut: !!cut && k > 0 }); if (!R && k === K.length - 1) break; if (R && M.c.over) return null;
  }
  return out;
}
// which moments matter: start with few, add one where the curve strays most, until it does not
function choose(S) {
  const n = S.length, snap = s => s.p.map(v => Math.round(v * POS)), far = i => Math.hypot(...S[i].p.map((v, c) => v - S[i - 1].p[c])) > CUT / HZ, cuts = new Set(), on = new Set([0, n - 1]); for (let i = 1; i < n; i++) if (far(i)) { cuts.add(i); on.add(i); on.add(i - 1); }
  const L = [...on].sort((a, b) => a - b); for (let k = 0; k + 1 < L.length; k++) { const T = L[k + 1] - L[k], c = Math.ceil(T / STEP); for (let j = 1; j < c; j++) on.add(L[k] + Math.round(T * j / c)); }
  const mk = () => [...on].sort((a, b) => a - b).map(i => { const P = snap(S[i]); return { i, P, p: P.map(x => x / POS), q: S[i].q, m: S[i].m, cut: cuts.has(i) }; }); let K = mk(), dirty = null;
  for (let round = 0; round < 14; round++) { let more = 0; const next = new Set(); for (let k = 0; k + 1 < K.length; k++) { const a = K[k], b = K[k + 1]; if (b.i - a.i < 2) continue; if (dirty && ![k - 1, k, k + 1].some(j => K[j] && dirty.has(K[j].i))) continue; let w = 0, at = 0, bad = 0; for (let i = a.i + 1; i < b.i; i++) { const c = curve(K, k, i), s = S[i], e = Math.hypot(...c.p.map((v, x) => (v - s.p[x]) * (x === 1 ? 1.25 : 1))) / TOL, t = apart(c.q, s.q) / TURN, md = c.m !== s.m ? 1 : 0; bad = md ? bad + 1 : 0; const z = Math.max(e, t, bad > 2 ? 1.05 : 0); if (z > w) { w = z; at = i; } } if (w > 1) { on.add(at); next.add(at); more++; } } if (!more) break; K = mk(); dirty = next; }
  return K;
}

// ---------------------------------------------------------------- the envelope
const crc = b => { let c = -1; for (let i = 0; i < b.length; i++) { c ^= b[i]; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
const AB = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', chars = n => Math.ceil(n * 8 / Math.log2(62) - 1e-9); // 32 bytes in 43 letters
function letters(b) { let s = ''; for (let i = 0; i < b.length; i += 32) { const c = b.slice(i, i + 32); let v = 0n, t = ''; for (const x of c) v = v * 256n + BigInt(x); for (let k = chars(c.length); k > 0; k--) { t = AB[Number(v % 62n)] + t; v /= 62n; } s += t; } return s; }
function bytes(s, i, n) { const o = []; while (o.length < n) { const k = Math.min(32, n - o.length), L = chars(k), c = s.substr(i, L); if (c.length < L) return null; let v = 0n; for (const x of c) { const d = AB.indexOf(x); if (d < 0) return null; v = v * 62n + BigInt(d); } if (v >> BigInt(k * 8)) return null; const t = []; for (let j = 0; j < k; j++) { t.unshift(Number(v & 255n)); v >>= 8n; } o.push(...t); i += L; } return o; }

export function encode({ level, cat, name = '', t, m = 0, score = 0, map = 0, week = 0, day = 0, track }) {
  if (!track?.data) return null; const S = unpackTrack(track), li = LEVELS_.indexOf(level), ci = CATS_.indexOf(cat); if (li < 0 || ci < 0 || S.length < 24 || S.length > LIMIT.time * HZ) return null;
  const nm = [...new TextEncoder().encode(cleanName(name))], T = Math.round(t * 100), z = Math.round(score), u = (v, n) => Array.from({ length: n }, (_, i) => Math.floor(v / 256 ** i) & 255);
  const head = [VERSION, li | (ci & 7) << 5, map & 7 | (week ? 8 : 0) | (ci > 7 ? 16 : 0), ...u(T, 3), ...u(z, 3), ...(level === 'endless' ? u(Math.round(m * 10), 3) : []), ...(week ? u(week, 2) : []), ...u(day, 2), ...u(S.length, 2), nm.length, ...nm], M = new Model(new Enc(), false), K = choose(S); if (!moments(M, S.length, K)) return null;
  const all = [...head, ...M.c.end()], c = crc(all), b = [...u(all.length + 4, 2), ...u(c, 4), ...all]; if (b.length > LIMIT.bytes) return null; return 'PURR-' + letters(b);
}
export const looksLikeRun = text => /PURR\s*-/i.test(String(text).slice(0, 20000));
export function decode(text) { try { return read(String(text)); } catch { return null; } }
function read(text) {
  const s = text.slice(0, 20000), at = s.search(/PURR\s*-/i); if (at < 0) return null; const body = s.slice(at).replace(/^PURR\s*-/i, '').replace(/[\s\u200b\u200e\u200f\u2060\ufeff>]+/g, '').slice(0, LIMIT.chars);
  const h = bytes(body, 0, 32); if (!h) return null; const size = h[0] + h[1] * 256; if (size < 40 || size > LIMIT.bytes) return null; const b = bytes(body, 0, size + 2); if (!b) return null; let sum = 0; for (let i = 3; i >= 0; i--) sum = sum * 256 + b[2 + i]; const all = b.slice(6); if (crc(all) !== sum) return null;
  let i = 0; const u = n => { let v = 0; for (let k = n - 1; k >= 0; k--) v = v * 256 + all[i + k]; i += n; return v; }; if (u(1) !== VERSION) return null;
  const lc = u(1), level = LEVELS_[lc & 31], fl = u(1), cat = CATS_[lc >> 5 | (fl & 16 ? 8 : 0)], t = u(3) / 100, score = u(3), m = level === 'endless' ? u(3) / 10 : 0, week = fl & 8 ? u(2) : 0, day = u(2), n = u(2), nl = u(1); if (!level || !cat || (fl & 7) > 6 || fl > 31 || nl > LIMIT.name * 4 + 8 || i + nl > all.length) return null;
  if (!(t >= 5 && t <= LIMIT.time) || score > LIMIT.score || score > 2500 * t || m > LIMIT.metres || n < 24 || n > LIMIT.time * HZ + 24 || Math.abs(n / HZ - t) > 1.5) return null;
  const name = cleanName(new TextDecoder().decode(Uint8Array.from(all.slice(i, i + nl)))); i += nl; const K = moments(new Model(new Dec(all, i), true), n, null); if (!K || K[K.length - 1].i !== n - 1) return null;
  let jumps = 0, path = 0; for (let k = 1; k < K.length; k++) { if (K[k].cut) { if (++jumps > LIMIT.jumps) return null; continue; } const d = Math.hypot(...K[k].p.map((v, c) => v - K[k - 1].p[c])); path += d; if (d / ((K[k].i - K[k - 1].i) / HZ) > LIMIT.speed) return null; }   // no cat is that fast
  let k = 0; const N = Math.floor((n - 1) / HZ * OUT) + 1, track = packTrack(j => { const f = Math.min(n - 1, j / OUT * HZ); while (k + 1 < K.length - 1 && K[k + 1].i <= f) k++; return curve(K, k, f); }, N, K[0].p); return { level, cat, name, t, m, score, map: level === 'endless' ? fl & 7 : 0, week, day, track, path, falls: jumps };
}
export const parts = { crc, letters, bytes };                      // for the tests
