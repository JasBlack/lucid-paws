// Endless Roofs: lays the pieces of endless-chunks.js end to end. Pure and deterministic: the same seed gives the same course everywhere.
import * as THREE from 'three';
import { SURF, Pen, Collider, v3, rng, clamp } from '../util.js';
import { section } from '../course.js';
import * as K from './endless-kit.js';
import { CHUNKS, KINDS } from './endless-chunks.js';
const PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const SALT = [1, 1, 2, 0, 3, 0, 6]; // the draw of each weekday, picked because the test cat can finish it
export const LENGTH = 1240, STRETCH = 120, ROW = 200, BEND = 145; // straight rows joined by half circles, so the whole thing fits in a square
export const hard = s => s < 100 ? 0.08 * s / 100 : s < 400 ? lerp(0.08, 0.5, (s - 100) / 300) : s < 900 ? lerp(0.5, 1, (s - 400) / 500) : lerp(1, 1.18, (s - 900) / 340);

export function buildEndless(seed = 0) {
  const r = rng(9176 + seed * 7919 + (globalThis.SALT ?? SALT[seed]) * 131), hand = seed % 2 ? 1 : -1, collider = new Collider(), sections = [];
  const out = { seed, sections, frames: {}, collider, tripCollider: new Collider(), cloths: [], lights: [], ropes: [], bars: [], checkpoints: [], catnip: [], fish: [], props: [], trip: [], birds: [], hops: [], obb: [], roofs: [], gadgets: [], movers: [], gold: [], belts: [], planks: [], stretches: [], pieces: [], slow: [], route: [] };
  const B = { r, out, s: 0, T: K.THEMES[0], d: 0, n: 0, o: v3(0, 27, 0), yaw: 0, hw: 2, hl: 4, id: '0' }; let k = 0;
  // the line the course hugs: straight rows with a little sway, half circles between them. aim() = which way to turn to get back to it
  const line = []; { let x = 0, z = 0; for (let i = 0; i <= 1500; i++) { line.push([x, z]); const p = i % (ROW + BEND), n = Math.floor(i / (ROW + BEND)), dir = n % 2 ? -hand : hand, h = (n % 2 ? hand * PI : 0) + (p < ROW ? 0.26 * Math.sin(p / 19 + seed * 1.7) * Math.min(1, p / 20, (ROW - p) / 20) : dir * PI * (p - ROW) / BEND); x -= Math.sin(h); z -= Math.cos(h); } }
  let u = 0; const aim = () => { let bd = 1e9; for (let i = Math.max(0, u - 5); i < Math.min(line.length, u + 60); i++) { const d = Math.hypot(line[i][0] - B.o.x, line[i][1] - B.o.z); if (d < bd) { bd = d; u = i; } } const q = line[Math.min(line.length - 1, u + 17)]; return Math.atan2(-(q[0] - B.o.x), -(q[1] - B.o.z)); };
  const frame = () => { const i = Math.floor(B.s / 100); if (!sections[i]) { sections[i] = section('roofs ' + i, collider); sections[i].s0 = B.s; } const m = new THREE.Matrix4().makeRotationY(B.yaw).setPosition(B.o); B.P = new Pen(sections[i], m, 71 + k * 13 + seed * 997); B.P.out = out; B.y0 = B.o.y; };
  B.gap = () => lerp(3.2, 7.7, Math.pow(clamp(B.d, 0, 1.2), 0.9)) * r.range(0.93, 1.05); B.len = () => lerp(5.2, 2.2, clamp(B.d, 0, 1.1)) * (B.d > 0.5 && r() < 0.4 ? 1.6 : 1); B.wid = () => Math.max(1.05, lerp(3.5, 1.1, B.d));
  // metres of roof behind the take-off point, straight back from a landing at x
  B.runup = x => { const q = B.pad, a = B.P.at(0, 0, 0.3), b = B.P.at(x, 0, -6), dx = a.x - b.x, dz = a.z - b.z, L = Math.hypot(dx, dz), c = Math.cos(q.yaw), s = Math.sin(q.yaw); for (let t = 0; t < 9; t += 0.15) { const X = a.x + dx / L * t - q.c.x, Z = a.z + dz / L * t - q.c.z; if (Math.abs(X * c - Z * s) > q.w / 2 || Math.abs(X * s + Z * c) > (q.free ?? 1) * q.l / 2) return t; } return 9; };
  // what a cat can clear from this roof: the longer the run-up, the wider the gap may be (also after a respawn)
  B.reach = (dy, x = 0) => lerp(0.94, 1.1, clamp(B.d, 0, 1)) * Math.min(6.9, Math.sqrt(18 * Math.max(0.6, B.runup(x) - 0.3))) - Math.max(0, dy) * 1.5 + Math.max(0, -dy) * 0.3;
  B.gad = o => { const g = { ...o }; for (const q of ['pos', 'to', 'off', 'a', 'b']) if (g[q]) g[q] = B.P.at(...g[q]); out.gadgets.push(g); return out.gadgets.length - 1; };
  B.hop = (kind, a, b, o = {}) => { out.hops.push({ name: `${B.id}.${k++}`, kind, a: B.P.at(...a), b: B.P.at(...b), ...(o.via ? { via: o.via } : {}), ...(o.g_ !== undefined ? { g: o.g_ } : {}), ...(o.path ? { path: o.path.map(p => B.P.at(...p)) } : {}), s: B.s }); };
  B.slow = pts => out.slow.push(pts.map(p => B.P.at(...p)));
  B.plank = (x, y, z, w, l, rz, ry) => { const Q = B.P.sub(x, y, z, ry, 0, rz); Q.colBox(0, -0.05, 0, w, 0.05, l, SURF.WOOD); out.planks.push({ m: Q.m.clone(), w, l, s: B.s - z, c: [K.C.white, B.T.trim][out.planks.length % 2], sec: Math.floor(B.s / 100) }); };
  B.belt = (a, b, w, v) => { B.gad({ type: 'belt', a, b, w, v }); const A = v3(...a), E = v3(...b), l = A.distanceTo(E); B.P.det().box(7, (A.x + E.x) / 2, A.y - 0.05, (A.z + E.z) / 2, w, 0.06, l, K.C.ink, { bevel: 0, dirt: 0 }); out.belts.push({ a: B.P.at(...a), b: B.P.at(...b), w, v, l, c: v < 0 ? K.C.tulip : K.C.turq }); };
  // a roof at (x, y) from zn to zn - l, and the way to it
  const roof = o => { const { x, dy, g, l, w } = o; if (o.drawn) return; if (o.dome) K.domePad(B.P, B.T, x, dy, -g - l / 2, l / 2, o.dome); else if (o.stack) K.stack(B.P, B.T, x, dy, -g, l); else K.block(B.P, B.T, x, dy, -g, l, w, { bead: o.bead ?? (r() < 0.35 ? 0.34 : 0), stripe: r() < 0.4, runner: o.runner, lip: !o.flush }); };
  const fill = o => { o.dy ??= r.sgn(0.2); o.g ??= B.gap() - Math.max(0, o.dy) * 1.1; o.x ??= 0; o.l ??= B.len(); o.w ??= B.wid(); if (!o.kind && !o.far && !o.silent) o.g = Math.min(o.g, lerp(5.8, 7.2, clamp(B.d, 0, 1)) - Math.max(0, o.dy) * 0.8, B.reach(o.dy, o.x)); return o; };
  const move = (x, y, zEnd, l, w, steer = true) => { const old = B.o.clone(), y0 = B.yaw, c = B.P.at(x, y, zEnd + l / 2); let t = l / 2; B.s += Math.hypot(...[0, 2].map(i => B.P.at(x, y, zEnd).getComponent(i) - old.getComponent(i))); if (steer) { const lim = Math.min(0.46, 0.12 + w * 0.13), dy = clamp(wrap(aim() - B.yaw), -lim, lim); if (Math.abs(dy) > 0.03) { B.yaw += dy; t = Math.min(l / 2 / Math.cos(dy), w / 2 / Math.abs(Math.sin(dy))); } } B.o.set(c.x - Math.sin(B.yaw) * t, c.y, c.z - Math.cos(B.yaw) * t); B.hw = w / 2; B.hl = t; B.pad = { c, l, w, yaw: y0 }; out.route.push(c.clone()); frame(); };
  B.leap = o => { fill(o); roof(o); if (!o.silent) B.hop(o.kind || 'run', [o.ax ?? 0, 0, o.a ?? 0.3], [o.bx ?? o.x, o.dy, -o.g - (o.bz ?? Math.min(1.5, o.l * 0.45))], o); move(o.x, o.dy, -o.g - o.l, o.l, o.w, o.steer); };
  B.open = o => { fill(o); roof(o); B.hop('run', [0, 0, 0.3], [o.x, o.dy, -o.g - Math.min(1.5, o.l * 0.45)]); B.x = o.x; B.y = o.dy; B.zStart = -o.g; B.zEnd = -o.g - o.l; B.op = o; return B.zStart; };
  B.close = (steer = true) => move(B.x, B.y, B.zEnd, B.op.l, B.op.w, steer);
  const cp = (name, o = {}) => out.checkpoints.push({ pos: B.P.at(0, 0, Math.min(3.2, B.hl * 2 - 0.55)), yaw: B.yaw, radius: 2.3, name, s: B.s, ...o });

  // ---------- the start: a long roof with a garage at its far end ----------
  frame(); { const P = B.P; K.block(P, B.T, 0, 0, 30, 34, 7, { bead: 0 }); K.garage(P, B.T, 29.5, 0); for (let i = 0; i < 7; i++) P.det().box(19, 0, 0.004, 24 - i * 3.6, 0.5, 0.004, 2.0, K.C.turq, { bevel: 0, dirt: 0 }); B.o.copy(P.at(0, 0, -4)); B.hl = 4; B.pad = { c: P.at(0, 0, 0), l: 8, w: 7, yaw: 0 }; out.spawn = { pos: P.at(0, 0, 1.5), yaw: 0 }; out.den = { pos: P.at(0, 0, 26), dir: v3(0, 0, -1) }; out.route.push(P.at(0, 0, 26), P.at(0, 0, 0)); out.stretches.push({ s: 0, i: 0, T: B.T, name: B.T.name, pos: P.at(0, 0, 0) }); frame(); cp(B.T.name, { theme: 0, pos: out.spawn.pos.clone(), yaw: 0 }); }

  // ---------- the middle: pick a piece, never the same twice in a row ----------
  const used = {}, last = []; let next = STRETCH, stretch = 0; const golds = [150, 380, 640].map(s => s + r.sgn(30));
  while (B.s < LENGTH) {
    B.d = hard(B.s); B.n++;
    if (B.s > next - 10) { stretch++; next += STRETCH; const T = B.T = K.THEMES[Math.min(stretch, K.THEMES.length - 1)]; B.id = 'gate' + stretch; const g = Math.min(5.6, B.gap()), l = 12.5, w = 4.6, dy = clamp((26 - B.o.y) * 0.12, -0.8, 0.5); B.leap({ g, dy, l, w, bead: 0.5, runner: true, steer: false }); const back = new Pen(B.P.w, new THREE.Matrix4().makeRotationY(B.yaw).setPosition(B.o), 5); K.gate(back, T, l - 2.2, w - 1.1, Math.round((B.s - l) / 5) * 5); const name = stretch === 9 ? 'Still Past the Map' : stretch > 9 ? 'There Is No Map' : T.name; out.stretches.push({ s: B.s - l, i: Math.min(stretch, K.THEMES.length - 1), T, name, pos: B.pad.c.clone() }); cp(name, { theme: stretch }); continue; }
    const straight = ROW - u % (ROW + BEND), w = KINDS.map(n => { const c = CHUNKS[n]; if (B.s < c.min || last.includes(n) || c.len > 40 && (straight < c.len + 6 || B.o.y < 21)) return 0; let v = (c.w || 1) / (1 + 1.6 * (used[n] || 0)); if (B.s < 100 && !used[n]) v *= 2; const h = B.o.y - 26; if (c.up) v *= c.up * h > 0 ? Math.max(0.05, 1 - Math.abs(h) / 9) : 1 + Math.abs(h) / 4; if (straight < 6 && /cable|zoom|cannon|fork|wallrun|swing/.test(n)) v *= 0.25; if (c.len > 20 && B.s + c.len > next + 12) v = 0; return v; });
    let q = r() * w.reduce((a, b) => a + b, 0), i = 0; while (i < w.length - 1 && (q -= w[i]) > 0) i++; const n = KINDS[i], c = CHUNKS[n]; used[n] = (used[n] || 0) + 1; last.push(n); if (last.length > 3) last.shift(); B.id = n + used[n]; const s0 = B.s, h0 = out.hops.length; c.make(B, B.d); out.pieces.push({ n, s0, s1: B.s, h0, h1: out.hops.length }); if (B.pad.l > 2.1 && B.pad.w > 1.3) cp(c.name, { quiet: true });
    // three golden sardines, each on a stack of its own beside a roof you can already stand on
    if (golds.length && B.s > golds[0] && out.gold.length < 3 && B.pad.l > 2.3) { golds.shift(); const sd = r() < 0.5 ? 1 : -1, x = sd * (B.pad.w / 2 + 2.5), z = Math.min(1.2, B.hl); K.stack(B.P, { ...B.T, side: K.C.tulip, trim: K.C.lemon }, x, 0.45, z + 0.6, 1.2); out.gold.push(B.P.at(x, 0.45 + 0.36, z)); }
  }
  // ---------- nobody was supposed to get here ----------
  B.T = K.THEMES[8]; B.id = 'home'; B.leap({ g: 4.6, dy: 0, l: 16, w: 7, bead: 0.6, steer: false }); cp('End of Istanbul'); out.goal = { pos: B.P.at(0, 0, 3.2), radius: 1.1 }; B.hop('walk', [0, 0, 13], [0, 0, 5]); out.route.push(B.P.at(0, 0, 0)); out.length = B.s;
  out.frame = B.P; return out;
}
