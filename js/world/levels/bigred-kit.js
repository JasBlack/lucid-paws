// Parts of the TOZ vacuum works: white landings with a turquoise lip, belts, presses, hooks, painted brick, sawtooth roof.
// Rules of the house: white top + turquoise lip = land here. Lemon and ink stripes = this moves. Tulip red = Big Red, and nobody else.
import * as THREE from 'three';
import { L, SURF, Pen, Collider, v3, catenary } from '../util.js';
import { glow } from './night-light.js';
const PI = Math.PI, V = THREE.Vector3, ME = SURF.METAL;
export const C = { white: 0xfff8ee, top: 0xfff4e6, mint: 0xffc9bd, ink: 0x17100f, inkHi: 0x44302d, petrol: 0x6e0f0c, petrolHi: 0x9c1c14, pale: 0xe2cdc2, steel: 0x9a8f8c, steelDk: 0x453b3a, cobalt: 0xd8140c, turq: 0xfff0a8, lemon: 0xeaff3b, lilac: 0xffa79a, plum: 0x4a0d0c, plumHi: 0x8a1c16, dust: 0x9a8b88, tulip: 0xff1408 };
export const LEMON = [0.82, 1, 0.92], MINT = [0.66, 1, 0.88], MOONL = [0.88, 0.80, 0.80], ALARM = [1, 0.06, 0.02];
const mid = (a, b) => (a + b) / 2;
// anything a cat lands on: white tread plate, drawn in the soft batch (its own material, see bigred-look.js)
const tread = (P, x, y, z, w, d, o = {}) => P.soft().box(L.PLAIN, x, y - 0.045, z, w, 0.045, d, o.tint ?? C.top, { bevel: 0.011, vary: 0.03, ou: 0, ov: 0, ...o });

// ---------- light ----------
// a pool of light: c colour, k strength, r reach. The plug of this hall's zone switches it over to moonlight
export const lamp = (P, x, y, z, c, k, r, o = {}) => P.out.lamps.push({ pos: P.at(x, y, z), c: c.map(v => v * k), r, zone: P.zone, ...o });
export function pendant(P, x, y, z, big, o = {}) { // enamel shade over a landing; y = floor it lights
  const h = big ? 5.3 : 2.9, s = big ? 1.5 : 1, Q = P.over, yy = y + h, c = o.c || LEMON;
  Q.lathe(L.PAINT, x, yy, z, [[0.36 * s, 0], [0.30 * s, 0.10 * s], [0.12 * s, 0.20 * s], [0.06 * s, 0.32 * s], [0, 0.34 * s]], C.cobalt, { seg: 18 }); Q.lathe(L.PLAIN, x, yy, z, [[0.10 * s, 0.19 * s], [0.29 * s, 0.09 * s], [0.355 * s, 0.002]].reverse(), 0xffffff, { seg: 18 });
  glow(Q, 3).lathe(L.PLAIN, x, yy - 0.05 * s, z, [[0, 0], [0.07 * s, 0.02 * s], [0.09 * s, 0.08 * s], [0.05 * s, 0.16 * s]], c === MINT ? 0xc8ffe8 : 0xfcffd0, { seg: 12, dirt: 0 }); Q.tube(L.PLAIN, [v3(x, yy + 0.3 * s, z), v3(x, P.roofY ?? yy + 4, z)], 0.012, C.ink, { seg: 4, caps: false });
  lamp(P, x, yy - 0.12, z, c, big ? 62 : 20, big ? 9.5 : 5.6, { pool: 1 }); P.out.cones.push({ pos: P.at(x, yy, z), h: h + 0.1, r: big ? 2.5 : 1.35, r0: 0.3 * s, c, zone: P.zone });
}
export function alarm(P, x, y, z) { // red beacon on a column
  const Q = P.over; Q.cyl(L.PAINT, x, y - 0.12, z, 0.13, 0.12, C.ink, { seg: 12 }); P.out.beacons.push({ pos: P.at(x, y, z), zone: P.zone }); lamp(P, x, y + 0.1, z, ALARM, 34, 11, { alarm: 1, flick: 0.5 });
}

// ---------- stripes: a strip w x h in the plane z = 0 facing +z, centred on x ----------
export function haz(P, w, h) {
  const n = Math.max(2, Math.round((w - h * 0.6) / (h * 1.25))), s = (w - h * 0.6) / n, q = (x0, x1, l, z, c) => P.quad(L.PAINT, v3(x0, 0, z), v3(x1, 0, z), v3(x1 + l, h, z), v3(x0 + l, h, z), c, {});
  q(-w / 2, w / 2, 0, 0.001, C.ink); for (let i = 0; i < n; i++) q(-w / 2 + i * s, -w / 2 + (i + 0.5) * s, h * 0.6, 0.004, C.lemon);
}
export const bolt = (D, x, y, z, r = 0.018, c = C.steel) => D.lathe(L.PAINT, x, y, z, [[r, 0], [r, r * 0.5], [r * 0.5, r * 0.9], [0, r * 0.9]], c, { seg: 6 });
function legs(P, x, z0, z1, y, w) { // riveted trestles down into the dust
  const len = z0 - z1, n = Math.max(2, Math.round(len / 4.5) + 1), hx = w / 2 - 0.22; let pz = null;
  for (let i = 0; i < n; i++) { const z = z0 - 0.4 - (len - 0.8) * i / (n - 1); for (const s of [-1, 1]) { P.box(L.PAINT, x + s * hx, -0.4, z, 0.2, y - 0.02, 0.035, C.steelDk, { bevel: 0.004 }); P.box(L.PAINT, x + s * hx, -0.4, z, 0.035, y - 0.02, 0.2, C.steelDk, { bevel: 0.004 }); if (pz !== null) { const a = v3(x + s * hx, Math.max(0, y - 3.4), pz), b = v3(x + s * hx, y - 0.4, z); P.tube(L.PAINT, [a, b], 0.026, C.steelDk, { seg: 4, caps: false }); P.tube(L.PAINT, [v3(a.x, b.y, a.z), v3(a.x, a.y, b.z)], 0.026, C.steelDk, { seg: 4, caps: false }); } }
    P.box(L.PAINT, x, y - 0.55, z, w - 0.3, 0.16, 0.06, C.steelDk, { bevel: 0.006 }); if (y > 5) P.tube(L.PAINT, [v3(x - hx, y - 3.2, z), v3(x + hx, y - 0.6, z)], 0.022, C.steelDk, { seg: 4, caps: false }); pz = z; }
}
// ---------- the landing ----------
const DECK = [[C.top, 0xff6a5a], [C.top, 0xbfb2ae], [C.top, 0xff9a86], [C.top, 0xe8ddd4]];
export function deck(P, x, z0, z1, y, w, o = {}) {
  const len = z0 - z1, zc = mid(z0, z1), n = Math.max(1, Math.round(len / 1.55)), s = len / n, D = P.det();
  P.colBox(x, y - 0.4, zc, w, 0.4, len, ME); for (let i = 0; i < n; i++) tread(P, x, y, z0 - (i + 0.5) * s, w, s - 0.012, { tint: DECK[Math.abs(Math.round(z0 + y * 3)) % 4][(n - i) % 2] });
  const lip = glow(P, 0); for (const e of [1, -1]) { lip.box(L.PAINT, x, y - 0.135, e > 0 ? z0 + 0.012 : z1 - 0.012, w + 0.05, 0.085, 0.05, C.turq, { bevel: 0.012 }); lip.box(L.PAINT, x + e * (w / 2 + 0.002), y - 0.135, zc, 0.05, 0.085, len, C.turq, { bevel: 0.012 }); P.box(L.PAINT, x, y - 0.42, e > 0 ? z0 - 0.05 : z1 + 0.05, w - 0.06, 0.28, 0.05, C.cobalt, { bevel: 0.01 }); P.box(L.PAINT, x + e * (w / 2 - 0.06), y - 0.42, zc, 0.05, 0.28, len - 0.1, C.cobalt, { bevel: 0.01 }); }
  for (let i = 0; i < n; i++) for (const e of [1, -1]) for (const k of [0.12, 0.88]) bolt(D, x + e * (w / 2 - 0.09), y - 0.002, z0 - (i + k) * s, 0.014);
  if (o.solid) { P.box(L.PAINT, x, y - 1.4, z0 - 0.1, w - 0.1, 1.0, 0.1, C.cobalt, { bevel: 0.01 }); P.colBox(x, y - 1.4, z0 - 0.5, w, 1.0, 1.0, ME); }
  legs(P, x, z0, z1, y - 0.4, w); if (o.lamp !== undefined) pendant(P, o.lx ?? x, y, o.lamp, o.big);
}
export function landing(P, x, y, z, w) { pendant(P, x, y, z, true); }
// ---------- conveyor: still white plate, moving belt, still white plate ----------
export function belt(P, x, z0, z1, y, w, v) {
  const PL = 1.3, len = z0 - z1, zc = mid(z0, z1), a = z0 - PL, b = z1 + PL, D = P.det(); P.colBox(x, y - 0.4, zc, w, 0.4, len, ME); P.out.gadgets.push({ type: 'belt', a: P.at(x, y, a), b: P.at(x, y, b), w, v });
  for (const [p, q] of [[z0, a], [b, z1]]) tread(P, x, y, mid(p, q), w, PL - 0.05); for (const e of [1, -1]) P.box(L.PAINT, x, y - 0.14, e > 0 ? z0 + 0.01 : z1 - 0.01, w + 0.05, 0.09, 0.05, C.turq, { bevel: 0.012 });
  { const B = new Pen(P.out.belts, P.m, 5), u = w / 2 - 0.13; B.quad(L.PLAIN, v3(x - u, y - 0.004, a), v3(x + u, y - 0.004, a), v3(x + u, y - 0.004, b), v3(x - u, y - 0.004, b), 0xffffff, { uv: [-u, 0, u, a - b], dirt: P.zone / 2 }); }
  for (const s of [-1, 1]) { P.box(L.PAINT, x + s * (w / 2 - 0.065), y - 0.06, mid(a, b), 0.13, 0.055, a - b, C.steel, { bevel: 0.01 }); P.box(L.PAINT, x + s * (w / 2 - 0.04), y - 0.42, zc, 0.06, 0.36, len - 0.05, C.ink, { bevel: 0.01 }); haz(P.sub(x + s * (w / 2 - 0.009), y - 0.36, zc, s * PI / 2), len - 0.2, 0.2); }
  for (const z of [a, b]) D.lathe(L.PAINT, x - w / 2 + 0.13, y - 0.05, z, [[0, 0], [0.047, 0], [0.047, w - 0.26], [0, w - 0.26]], C.steel, { rz: -PI / 2, seg: 10 });
  P.box(L.PAINT, x, y - 0.44, z0 - 0.06, w - 0.1, 0.30, 0.05, C.ink, { bevel: 0.008 }); P.box(L.PAINT, x, y - 0.44, z1 + 0.06, w - 0.1, 0.30, 0.05, C.ink, { bevel: 0.008 }); legs(P, x, z0, z1, y - 0.42, w);
}

// ---------- things to get past ----------
export function ribbed(P, pts, r, tint, o = {}) { const c = new THREE.CatmullRomCurve3(pts), n = Math.round(c.getLength() / (o.pitch ?? r * 0.42)), q = c.getSpacedPoints(n); P.tube(L.PLAIN, q, t => r * (1 + 0.13 * (Math.round(t * n) & 1)), tint, { seg: o.seg || 12, caps: false, dirt: 0.4 }); }
export function nozzle(P, x, y, z, w, d) { // a floor nozzle the size of a van: slide under its lip
  const clr = 0.23, D = P.det(); P.colBox(x, y + clr, z, w, 1.1, d, ME); for (const s of [-1, 1]) { P.colBox(x + s * (w / 2 - 0.15), y, z, 0.3, clr, d, ME); P.box(L.PLAIN, x + s * (w / 2 - 0.15), y, z, 0.3, clr + 0.02, d, C.inkHi, { bevel: 0.03 }); }
  P.box(L.PLAIN, x, y + clr + 0.07, z, w, 0.42, d, C.lilac, { bevel: 0.11 }); P.box(L.PLAIN, x, y + clr + 0.45, z - 0.1, w * 0.74, 0.40, d * 0.72, C.lilac, { bevel: 0.13 }); P.box(L.PLAIN, x, y + clr + 0.80, z - 0.15, w * 0.36, 0.3, d * 0.5, C.lilac, { bevel: 0.10 });
  for (const e of [1, -1]) P.box(L.PAINT, x, y + clr, z + e * (d / 2 - 0.05), w + 0.03, 0.10, 0.14, C.turq, { bevel: 0.02 }); glow(P, 2).box(L.PLAIN, x, y + clr + 0.005, z, w - 0.8, 0.05, 0.10, 0xe8fff0, { bevel: 0, dirt: 0 }); P.box(L.PLAIN, x, y + clr + 0.05, z, w - 0.6, 0.03, d - 0.2, C.ink, { bevel: 0 }); lamp(P, x, y + 0.2, z, MINT, 0.9, 2.2);
  ribbed(P, [v3(x, y + 1.3, z - 0.2), v3(x, y + 2.0, z - 0.3), v3(x + 0.5, y + 3.2, z - 0.4), v3(x + 2.4, y + 4.2, z - 0.8), v3(x + 4.4, y + 5.2, z - 1.4)], 0.30, C.pale, { seg: 14 });
  { const F = P.sub(x, y + clr + 0.30, z + d / 2 + 0.012); for (const s of [-1, 1]) { const p = []; for (let i = 0; i <= 8; i++) { const a = PI + i / 8 * PI; p.push(v3(s * 0.55 + Math.cos(a) * 0.17, Math.sin(a) * 0.10 + 0.05, 0)); } F.tube(L.PLAIN, p, 0.017, C.ink, { seg: 6 }); } } // it sleeps too
}
export function cucumbers(P, x, y, z0, z1, w) { // plastic ones on both sides of the lane. The real one is a gadget
  const g = new THREE.CapsuleGeometry(0.036, 0.20, 3, 8), n = Math.round((z0 - z1) / 0.155), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const s of [-1, 1]) { const cx = x + s * (w / 2 - 0.36); P.box(L.PAINT, cx, y, mid(z0, z1), 0.62, 0.05, z0 - z1, C.mint, { bevel: 0.012 }); P.colBox(cx, y, mid(z0, z1), 0.62, 0.06, z0 - z1, ME); for (let i = 0; i < n; i++) for (const k of [-0.145, 0.145]) { const z = z0 - (i + 0.5) * 0.155; m.compose(v3(cx + k, y + 0.082, z), q.setFromEuler(e.set(0, P.r.sgn(0.10), PI / 2)), v3(1, 1, 1)); P.geo(g, m, L.PLAIN, P.r.pick([0x2f9e46, 0x38b050, 0x258a3e]), { vary: 0.08, dirt: 0 }); } }
}
export function hurdle(P, x, y, z, w) { const n = 5, s = w / n; P.colBox(x, y, z, w, 0.42, 0.5, SURF.WOOD); for (let i = 0; i < n; i++) { const X = x - w / 2 + (i + 0.5) * s; parcel(P, X, y, z + P.r.sgn(0.015), s - 0.05, 0.42, 0.48, P.r.sgn(0.03), i & 1 ? C.lilac : C.mint); } }
export function parcel(P, x, y, z, w, h, d, ry, tint) { const Q = P.sub(x, y, z, ry); Q.box(L.PLAIN, 0, 0, 0, w, h, d, tint, { bevel: 0.014, vary: 0.06 }); Q.box(L.PLAIN, 0, 0.002, 0, 0.09, h + 0.002, d + 0.006, C.white, { bevel: 0.002 }); Q.box(L.PLAIN, 0, h * 0.42, 0, w + 0.006, 0.05, d + 0.004, C.white, { bevel: 0.002 }); }
export function cabinet(P, x, y, z, w, h, d, o = {}) { // switchgear: climb it
  P.colBox(x, y, z, w, h, d, ME); P.box(L.PAINT, x, y, z, w - 0.04, h - 0.05, d - 0.04, C.petrolHi, { bevel: 0.03 }); tread(P, x, y + h, z, w, d); for (const e of [1, -1]) { P.box(L.PAINT, x, y + h - 0.13, z + e * d / 2, w + 0.04, 0.08, 0.04, C.turq, { bevel: 0.01 }); P.box(L.PAINT, x + e * w / 2, y + h - 0.13, z, 0.04, 0.08, d, C.turq, { bevel: 0.01 }); }
  const n = Math.max(1, Math.round(w / 0.85)), s = (w - 0.12) / n, D = P.det(); for (let i = 0; i < n; i++) { const X = x - w / 2 + 0.06 + (i + 0.5) * s, Z = z + d / 2 - 0.012; P.box(L.PAINT, X, y + 0.12, Z, s - 0.05, h - 0.36, 0.03, C.petrol, { bevel: 0.01 }); for (let k = 0; k < 6; k++) D.box(L.PAINT, X, y + 0.22 + k * 0.05, Z + 0.02, s * 0.6, 0.018, 0.012, C.ink, { bevel: 0.003 }); D.box(L.PAINT, X + s * 0.34, y + h * 0.5, Z + 0.03, 0.03, 0.16, 0.03, C.steel, { bevel: 0.006 }); glow(D, 2).lathe(L.PLAIN, X - s * 0.28, y + h - 0.42, Z + 0.015, [[0.022, 0], [0.016, 0.012], [0, 0.014]], i % 2 ? 0x60ffd0 : 0xeaff3b, { rx: PI / 2, seg: 8, dirt: 0 }); }
  if (o.lamp) pendant(P, x, y + h, z + d / 2 - 1.0, false);
}
export function duct(P, x, y, z0, z1) { // white tread on a round duct, narrower and narrower
  const r = 0.17, D = P.det(), W = [[0, 1.3, 0.80], [1.3, 2.7, 0.60], [2.7, 4.2, 0.46], [4.2, z0 - z1, 0.36]];
  for (const [a, b, w] of W) { P.colBox(x, y - 0.2, z0 - mid(a, b), w, 0.2, b - a, ME); tread(P, x, y, z0 - mid(a, b), w, b - a - 0.012); for (const s of [-1, 1]) P.box(L.PAINT, x + s * w / 2, y - 0.10, z0 - mid(a, b), 0.03, 0.07, b - a - 0.012, C.turq, { bevel: 0.008 }); }
  P.lathe(L.PAINT, x, y - 0.26, z0, [[r, 0], [r, z0 - z1]], C.steel, { rx: -PI / 2, seg: 16 }); for (let z = z0 - 1.2; z > z1; z -= 1.25) D.lathe(L.PAINT, x, y - 0.26, z, [[r, -0.03], [r + 0.03, -0.02], [r + 0.03, 0.02], [r, 0.03]], C.steelDk, { rx: -PI / 2, seg: 16 }); }
export function hose(P, a, b, sag) { // ribbed vacuum hose, tight as a cable: grind it
  const r = 0.049, pts = catenary(a, b, sag, 24); P.tubeCol(pts, r, SURF.ROPE); P.out.ropes.push({ pts: pts.map(p => p.clone().add(v3(0, r, 0)).applyMatrix4(P.m)), radius: 0.05, zip: true }); ribbed(P, pts, 0.046, C.turq, { pitch: 0.055, seg: 8 });
  for (const [p, h] of [[a, 1.5], [b, 0.5]]) { P.lathe(L.PAINT, p.x, p.y, p.z, [[0.06, -0.1], [0.085, -0.08], [0.085, 0.08], [0.06, 0.1]], C.cobalt, { rx: PI / 2, seg: 12 }); for (const s of [-1, 1]) P.tube(L.PAINT, [v3(p.x + s * 0.42, p.y - h * 0.3, p.z), v3(p.x, p.y, p.z)], 0.018, C.steel, { seg: 5 }); }
}
export function swingBar(P, x, y, z, w, top, big) { // hangs from the hook rail on two rods
  const h = big ? 4.9 : 3.2, D = P.det(); P.out.bars.push({ a: P.at(x - w / 2 + 0.05, y, z), b: P.at(x + w / 2 - 0.05, y, z) }); P.tube(L.PAINT, [v3(x - w / 2, y, z), v3(x + w / 2, y, z)], 0.02, C.turq, { seg: 9 }); glow(P, 1).tube(L.PLAIN, [v3(x - w / 2 + 0.12, y, z), v3(x + w / 2 - 0.12, y, z)], 0.0215, 0x9ffff0, { seg: 9, dirt: 0 });
  for (const s of [-1, 1]) { P.tube(L.PAINT, [v3(x + s * w / 2, y - 0.03, z), v3(x + s * w / 2, y + h, z)], 0.016, C.pale, { seg: 6 }); D.lathe(L.PAINT, x + s * w / 2, y, z, [[0.02, -0.035], [0.038, -0.02], [0.038, 0.02], [0.02, 0.035]], C.white, { rz: PI / 2, seg: 10 }); } P.over.box(L.PAINT, x, y + h, z, w + 1.6, 0.16, 0.10, C.steelDk, {}); for (const s of [-1, 1]) P.over.tube(L.PAINT, [v3(x + s * (w / 2 + 0.6), y + h + 0.1, z), v3(x + s * (w / 2 + 0.6), P.roofY ?? y + h + 3, z)], 0.02, C.steelDk, { seg: 4 }); lamp(P, x, y + 0.75, z + 0.2, MINT, 3.4, 3.4);
}

// ---------- vacuum cleaners, asleep ----------
export function sleepVac(P, o = {}) { // hook at the origin, hangs below it. About 0.75 m wide, 1.3 m with the hose. Face towards +z
  const s = 14, by = -0.62; P.tube(L.PAINT, [v3(0, 0.02, 0), v3(0.05, 0.06, 0), v3(0.06, -0.02, 0), v3(0, -0.10, 0), v3(0, -0.26, 0)], 0.012, C.steel, { seg: 3, caps: false }); P.geo(new THREE.SphereGeometry(1, 12, 7), new THREE.Matrix4().compose(v3(0, by, 0), new THREE.Quaternion(), v3(0.34, 0.33, 0.28)), L.PLAIN, 0xffffff, {});
  P.lathe(L.PLAIN, 0, by - 0.045, 0, [[0.335, 0], [0.365, 0.015], [0.365, 0.075], [0.335, 0.09]], C.ink, { seg: 12, sz: 0.84 }); for (const e of [-1, 1]) { P.lathe(L.PLAIN, e * 0.31, by - 0.14, -0.05, [[0, -0.03], [0.11, -0.03], [0.13, 0], [0.11, 0.03], [0, 0.03]], C.ink, { rz: PI / 2, seg: 9 }); const p = []; for (let i = 0; i <= 4; i++) { const a = PI + i / 4 * PI, x = e * 0.125 + Math.cos(a) * 0.06, y = 0.105 + Math.sin(a) * 0.035; p.push(v3(x, by + y, 0.285 * Math.sqrt(Math.max(0, 1 - (x / 0.34) ** 2 - (y / 0.33) ** 2)))); } P.tube(L.PLAIN, p, 0.0095, C.ink, { seg: 3, caps: false }); }
  P.tube(L.PLAIN, [v3(0, by - 0.13, 0.25), v3(0, by - 0.17, 0.37), v3(0.02, by - 0.32, 0.42), v3(0.05, by - 0.52, 0.34), v3(0.03, by - 0.70, 0.30)], 0.045, 0x9aa8c0, { seg: 6, caps: false }); P.box(L.PLAIN, 0.03, by - 0.80, 0.30, 0.30, 0.10, 0.10, C.ink, { bevel: 0 });
}
export function sleeper(P, x, y, z) { // one that hangs low enough to stand on
  P.colBox(x, y - 0.45, z, 1.2, 0.45, 1.0, ME); rideTop(P.sub(x, y, z), 1.2, 1.0, false); for (const s of [-1, 1]) P.tube(L.FABRIC, [v3(x + s * 0.5, y - 0.02, z), v3(x + s * 0.4, y + 4, z)], 0.016, C.pale, { seg: 5 }); lamp(P, x, y + 1.6, z, MINT, 5, 4);
}
function rideTop(P, w, d, move) { // broad-backed canister, flat enough for paws
  P.box(L.PLAIN, 0, -0.52, 0, w - 0.10, 0.40, d - 0.10, C.lilac, { bevel: 0.13 }); P.box(L.PLAIN, 0, -0.14, 0, w, 0.10, d, C.turq, { bevel: 0.03 }); tread(P, 0, 0, 0, w - 0.05, d - 0.05);
  for (const s of [-1, 1]) { P.lathe(L.PLAIN, s * (w / 2 - 0.02), -0.50, 0, [[0, -0.05], [0.18, -0.05], [0.21, 0], [0.18, 0.05], [0, 0.05]], C.ink, { rz: PI / 2, seg: 16 }); const p = []; for (let i = 0; i <= 8; i++) { const a = PI + i / 8 * PI; p.push(v3(s * 0.26 + Math.cos(a) * 0.10, -0.27 + Math.sin(a) * 0.06, d / 2 - 0.045)); } P.tube(L.PLAIN, p, 0.013, C.ink, { seg: 5 }); } if (move) haz(P.sub(0, -0.52, d / 2 - 0.046), w - 0.44, 0.10);
}
export function hookRide(P) { rideTop(P, 1.7, 1.45, true); for (const s of [-1, 1]) { P.tube(L.FABRIC, [v3(s * 0.78, -0.05, 0.5), v3(s * 0.72, 1.6, 0), v3(s * 0.78, -0.05, -0.5)], 0.018, C.pale, { seg: 5 }); P.tube(L.PAINT, [v3(s * 0.72, 1.6, 0), v3(s * 0.72, 2.7, 0)], 0.02, C.steel, { seg: 6 }); P.box(L.PAINT, s * 0.72, 2.64, 0, 0.22, 0.14, 0.16, C.lemon, { bevel: 0.02 }); } }
export function hookRail(P, y, z) { P.over.box(L.PAINT, 0, y + 2.78, z, 5.4, 0.16, 0.12, C.steelDk, { bevel: 0.01 }); for (const s of [-1, 1]) P.over.tube(L.PAINT, [v3(s * 2.5, y + 2.9, z), v3(s * 2.5, P.roofY, z)], 0.025, C.steelDk, { seg: 4 }); pendant(P, 0, y + 0.6, z, false, { c: LEMON }); }
export function hangRow(P, x, y, z0, z1, step, face) { const n = Math.floor((z0 - z1) / step), a = []; for (let i = 0; i < n; i++) { const z = z0 - (i + 0.5) * step; a.push({ m: P.m.clone().multiply(new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(P.r.sgn(0.05), face + P.r.sgn(0.25), P.r.sgn(0.05))), v3(1.25, 1.25, 1.25))), c: P.r.pick([0xdfe9ff, 0xb8a6ff, 0x9fe8dc, 0x8fb4e8, 0xf2f7ff, 0x6c86c8]) }); }
  P.out.hang.push(a); P.over.box(L.PAINT, x, y + 0.05, mid(z0, z1), 0.10, 0.14, z0 - z1, C.steelDk, { bevel: 0.01 }); for (let z = z0 - 1; z > z1; z -= 6) P.over.tube(L.PAINT, [v3(x, y + 0.15, z), v3(x, P.roofY, z)], 0.02, C.steelDk, { seg: 4, caps: false }); }

// ---------- machines ----------
export function pressPlate(P) { // the top of a stamping press; the die is underneath
  tread(P, 0, 0, 0, 1.98, 1.88); P.box(L.PAINT, 0, -0.12, 0, 2.04, 0.075, 1.94, C.turq, { bevel: 0.014 }); P.box(L.PAINT, 0, -0.42, 0, 1.9, 0.30, 1.8, C.ink, { bevel: 0.02 }); for (const [ry, l, d] of [[0, 1.86, 0.902], [PI, 1.86, 0.902], [PI / 2, 1.76, 0.952], [-PI / 2, 1.76, 0.952]]) haz(P.sub(Math.sin(ry) * d, -0.37, Math.cos(ry) * d, ry), l, 0.2);
  P.cyl(L.PAINT, 0, -1.5, 0, 0.22, 1.1, 0xdfe9ff, { seg: 16 }); P.cyl(L.PAINT, 0, -1.78, 0, 0.62, 0.3, C.steel, { seg: 20 }); for (const s of [-1, 1]) P.box(L.PAINT, s * 0.96, -0.62, 0, 0.18, 0.34, 0.5, C.steel, { bevel: 0.02 });
}
export function pressFrame(P, z, y) { // y = lowest place of the plate
  for (const s of [-1, 1]) { P.box(L.PAINT, s * 1.32, -0.4, z, 0.34, y + 2.2, 0.62, C.petrolHi, { bevel: 0.03 }); P.box(L.PAINT, s * 1.32, y + 1.8, z, 0.40, 0.10, 0.68, C.turq, { bevel: 0.02 }); P.box(L.PAINT, s * 1.14, y - 1.6, z, 0.05, 3.2, 0.16, C.pale, { bevel: 0.01 }); }
  P.box(L.PAINT, 0, -0.4, z, 2.4, y - 1.7, 1.5, C.petrol, { bevel: 0.05 }); P.box(L.PAINT, 0, y - 2.1, z, 1.7, 0.2, 1.3, C.steel, { bevel: 0.03 }); P.lathe(L.PLAIN, 0, y - 1.9, z, [[0.5, 0], [0.46, 0.07], [0.3, 0.10], [0, 0.11]], C.mint, { seg: 20 }); pendant(P, 0, y + 1.5, z, false); P.out.puffs = P.out.puffs || []; P.out.puffs.push(P.at(0, y - 1.7, z));
}
export function platter(P) { tread(P, 0, 0, 0, 1.52, 1.52); P.box(L.PAINT, 0, -0.12, 0, 1.58, 0.075, 1.58, C.turq, { bevel: 0.014 }); P.box(L.PAINT, 0, -0.32, 0, 1.44, 0.2, 1.44, C.ink, { bevel: 0.02 }); for (const ry of [0, PI / 2, PI, -PI / 2]) haz(P.sub(Math.sin(ry) * 0.722, -0.30, Math.cos(ry) * 0.722, ry), 1.40, 0.15); P.cyl(L.PAINT, 0, -0.62, 0, 0.16, 0.32, C.steel, { seg: 14 }); }
export function rotor(P, R) { // three arms; origin = hub at platter height
  for (let i = 0; i < 3; i++) { const Q = P.sub(0, 0, 0, i * 2 * PI / 3); Q.box(L.PAINT, 0, -0.92, R / 2, 0.30, 0.30, R - 0.3, C.pale, { bevel: 0.05 }); Q.box(L.PAINT, 0, -0.86, R * 0.52, 0.34, 0.18, R * 0.42, C.cobalt, { bevel: 0.04 }); Q.cyl(L.PAINT, 0, -1.0, R, 0.24, 0.42, C.cobalt, { seg: 16 }); Q.tube(L.PLAIN, [v3(0.18, -0.6, 0.4), v3(0.24, -0.45, 1.0), v3(0.2, -0.62, 1.7), v3(0.1, -0.75, R - 0.2)], 0.028, C.ink, { seg: 6 }); }
  P.cyl(L.PAINT, 0, -1.05, 0, 0.62, 0.55, C.cobalt, { seg: 24, bevel: 0.04 });
}
export function robotBase(P, y, z) { // a sorting robot with a very calm face
  P.colBox(0, y - 0.5, z, 0.9, 1.6, 0.9, ME); P.cyl(L.PAINT, 0, -0.4, z, 0.95, 1.0, C.petrol, { seg: 24 }); P.cyl(L.PAINT, 0, 0.6, z, 0.42, y - 1.65, C.pale, { seg: 20 }); P.lathe(L.PLAIN, 0, y - 0.5, z, [[0.50, 0], [0.54, 0.1], [0.54, 1.0], [0.50, 1.30], [0.44, 1.56]], C.white, { seg: 26 }); P.lathe(L.PAINT, 0, y + 1.04, z, [[0.47, 0], [0.47, 0.055], [0, 0.06]], C.white, { seg: 26 }); P.lathe(L.PAINT, 0, y + 0.98, z, [[0.47, 0], [0.51, 0.01], [0.51, 0.07], [0.47, 0.08]], C.turq, { seg: 26 });
  const F = P.sub(0, y + 0.45, z); F.box(L.PLAIN, 0, -0.16, 0.46, 0.66, 0.34, 0.12, C.ink, { bevel: 0.05 }); const G = glow(F, 2); for (const s of [-1, 1]) G.box(L.PLAIN, s * 0.15, -0.005, 0.525, 0.13, 0.035, 0.01, 0x9ffff0, { bevel: 0.002, dirt: 0 }); G.box(L.PLAIN, 0, -0.095, 0.525, 0.10, 0.012, 0.01, 0x9ffff0, { bevel: 0.002, dirt: 0 }); lamp(P, 0, y + 3.2, z, LEMON, 34, 6.5, { pool: 1 }); P.over.tube(L.PLAIN, [v3(0, y + 3.3, z), v3(0, P.roofY, z)], 0.012, C.ink, { seg: 4 }); P.over.lathe(L.PAINT, 0, y + 3.3, z, [[0.5, 0], [0.4, 0.14], [0.1, 0.3], [0, 0.32]], C.cobalt, { seg: 18 });
}
export function fan(P, x, y, z, r) { // extractor blowing the wrong way
  const D = P.det(); P.lathe(L.PAINT, x, y, z, [[r - 0.05, 0.002], [r - 0.05, 0.012], [r + 0.09, 0.012], [r + 0.12, 0.002]].reverse(), C.lemon, { seg: 36 }); P.lathe(L.PLAIN, x, y + 0.003, z, [[r - 0.05, 0], [0, 0.001]], 0x050a18, { seg: 30 }); for (let i = 1; i < 6; i++) D.lathe(L.PAINT, x, y + 0.008, z, [[r * i / 6 + 0.012, 0], [r * i / 6, 0.012], [r * i / 6 - 0.012, 0]], C.pale, { seg: 28 }); for (let i = 0; i < 4; i++) D.box(L.PAINT, x, y + 0.006, z, r * 2 - 0.1, 0.012, 0.03, C.pale, { ry: i * PI / 4, bevel: 0.002 });
  for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, h = PI / 20; P.quad(L.PAINT, v3(x + Math.cos(a) * (r - 0.045), y + 0.0135, z - Math.sin(a) * (r - 0.045)), v3(x + Math.cos(a) * (r + 0.085), y + 0.0135, z - Math.sin(a) * (r + 0.085)), v3(x + Math.cos(a + h) * (r + 0.085), y + 0.0135, z - Math.sin(a + h) * (r + 0.085)), v3(x + Math.cos(a + h) * (r - 0.045), y + 0.0135, z - Math.sin(a + h) * (r - 0.045)), C.ink, {}); }
  P.out.fans.push({ pos: P.at(x, y - 0.12, z), r: r - 0.1 }); lamp(P, x, y + 0.5, z, MINT, 5, 5); lamp(P, x, y + 4.5, z, MINT, 9, 5);
}
export function tubePost(P, x, y, z) { // the pneumatic post: parcels in, parcels gone
  const X = x + 1.15; P.lathe(L.PAINT, X, y, z - 0.25, [[0.40, 0], [0.42, 0.06], [0.32, 0.2], [0.30, 1.0], [0.34, 1.02], [0.34, 1.12], [0.29, 1.14]], C.cobalt, { seg: 20 }); P.colBox(X, y, z - 0.25, 0.6, 1.2, 0.6, ME); P.lathe(L.PLAIN, X, y + 1.14, z - 0.25, [[0.26, 0], [0.26, 5.2]], 0xffb4a6, { seg: 18 }); for (let i = 0; i < 6; i++) P.lathe(L.PAINT, X, y + 1.5 + i * 0.95, z - 0.25, [[0.26, -0.04], [0.30, -0.03], [0.30, 0.03], [0.26, 0.04]], C.white, { seg: 18 }); ribbed(P, [v3(X, y + 6.3, z - 0.25), v3(X, y + 7.4, z - 0.6), v3(X + 0.4, y + 8.2, z - 3), v3(X + 0.8, y + 8.3, z - 7), v3(X + 1.2, y + 7.4, z - 10.5)], 0.27, 0x7fd6e8, { pitch: 0.22, seg: 14 });
  for (const [dx, dz, h, w, c] of [[-1.15, 0.3, 0, 0.5, C.mint], [-1.2, -0.35, 0, 0.42, C.lilac], [-1.15, 0.0, 0.42, 0.44, C.white]]) { parcel(P, x + dx, y + h, z + dz, w, 0.42, 0.44, P.r.sgn(0.2), c); } P.colBox(x - 1.17, y, z, 0.5, 0.84, 0.95, SURF.WOOD); pendant(P, x, y, z, false, { c: MINT });
}
export function bag(P, x, y, z, r) { // full dust bag on a cradle; the skin itself is drawn in bigred-look.js so it can squash
  P.colBox(x, y - 0.5, z, r * 1.75, 0.5, r * 1.75, SURF.CLOTH); P.out.bags.push({ pos: P.at(x, y, z), r, yaw: P.yaw() }); for (const a of [-1, 1]) for (const b of [-1, 1]) P.box(L.PAINT, x + a * r * 0.92, -0.4, z + b * r * 0.92, 0.12, y - 0.55, 0.12, C.steelDk, { bevel: 0.01 }); for (const a of [-1, 1]) { P.box(L.PAINT, x + a * r * 0.92, y - 1.1, z, 0.10, 0.10, r * 1.84, C.cobalt, { bevel: 0.01 }); P.box(L.PAINT, x, y - 1.1, z + a * r * 0.92, r * 1.84, 0.10, 0.10, C.cobalt, { bevel: 0.01 }); }
  pendant(P, x, y + 0.6, z, false, { c: MINT });
}
export function socket(P, x, y, z, i) { // Big Red's mains supply: a post, a ring on the floor, one fat plug (drawn in bigred-look.js)
  P.colBox(x + 0.13, y, z, 0.24, 0.62, 0.34, ME); P.box(L.PAINT, x + 0.13, y, z, 0.24, 0.62, 0.34, C.white, { bevel: 0.03 }); P.box(L.PLAIN, x + 0.005, y + 0.13, z, 0.02, 0.27, 0.27, C.ink, { bevel: 0.006 }); P.lathe(L.PAINT, x - 0.14, y + 0.002, z, [[0.62, 0], [0.62, 0.006], [0.52, 0.006], [0.52, 0]], C.tulip, { seg: 36, dirt: 0 }); P.box(L.PAINT, x + 0.13, y + 0.62, z, 0.30, 0.06, 0.40, C.turq, { bevel: 0.015 });
  P.out.plugs[i] = P.at(x - 0.16, y + 0.26, z); (P.out.plugAt ||= [])[i] = { m: P.m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y + 0.26, z)), zone: P.zone };
}

// ---------- the building ----------
export const HW = 8.5, BAY = 6;
export function hall(P, z0, z1, o = {}) {
  const T = o.tall ? 21 : 15, dado = o.tall ? 8.2 : 5.2, sill = o.tall ? 9.4 : 6.2, spr = o.tall ? 15.6 : 10.6, plum = P.zone === 1, lowC = plum ? C.plum : C.petrol, upC = plum ? 0xc8362a : 0xffd8b8, S = P.soft(), n = Math.round((z0 - z1) / BAY), s = (z0 - z1) / n, wr = 1.75, G = P.out.glass ||= []; P.roofY = P.over.roofY = T;
  const open = (list, z) => (list || []).some(([a, b]) => z > a && z < b);
  P.out.dust.push({ m: P.m.clone(), z0, z1, w: HW });
  const wall = (W, w, win, blank) => { const h = w / 2, face = (x0, x1, a, b, c) => S_(W).quad(L.BRICK, v3(x0, a, 0), v3(x1, a, 0), v3(x1, b, 0), v3(x0, b, 0), c, { ou: 0, ov: 0, dirt: 0 }), band = (y, hh, c, d = 0.05) => W.box(L.PAINT, 0, y, d / 2, w, hh, d, c, { bevel: 0.008 });
    face(-h, h, -0.6, dado, lowC); if (blank) face(-h, h, dado, T, upC); else { face(-h, h, dado, sill, upC); face(-h, -wr, sill, T, upC); face(wr, h, sill, T, upC); const N = 8; let px = -wr, py = spr; for (let i = 1; i <= N; i++) { const a = PI - i / N * PI, x = Math.cos(a) * wr, y = spr + Math.sin(a) * wr; S_(W).quad(L.BRICK, v3(px, py, 0), v3(x, y, 0), v3(x, T, 0), v3(px, T, 0), upC, { ou: 0, ov: 0, dirt: 0 }); S_(W).quad(L.BRICK, v3(px, py, -0.4), v3(x, y, -0.4), v3(x, y, 0), v3(px, py, 0), lowC, { dirt: 0 }); px = x; py = y; }
      for (const e of [-1, 1]) { const a = v3(e * wr, sill, -0.4), b = v3(e * wr, sill, 0), c = v3(e * wr, spr, 0), d = v3(e * wr, spr, -0.4); e < 0 ? S_(W).quad(L.BRICK, a, b, c, d, lowC, { dirt: 0 }) : S_(W).quad(L.BRICK, b, a, d, c, lowC, { dirt: 0 }); } W.box(L.PAINT, 0, sill - 0.12, 0.02, wr * 2 + 0.3, 0.12, 0.5, C.pale, { bevel: 0.02 });
      for (let i = -1; i <= 1; i++) W.box(L.PAINT, i * wr * 0.5, sill, -0.2, 0.06, spr + Math.sqrt(1 - i * i * 0.25) * wr - sill, 0.06, C.ink, { bevel: 0 }); for (let y = sill + 1.05; y < spr + wr * 0.7; y += 1.05) W.box(L.PAINT, 0, y, -0.2, wr * 2 * (y > spr ? Math.sqrt(1 - ((y - spr) / wr) ** 2) : 1), 0.05, 0.05, C.ink, { bevel: 0 }); G.push({ m: W.m.clone(), w: wr, a: sill, b: spr + wr, zone: P.zone, dawn: o.door ? 1 : 0 }); }
    band(dado - 0.02, 0.16, C.turq); band(-0.2, 0.9, C.ink, 0.10); };
  const S_ = W => W.soft();
  for (let i = 0; i < n; i++) { const z = z0 - (i + 0.5) * s; for (const e of [-1, 1]) { if (open(e < 0 ? o.left : o.right, z)) continue; wall(P.sub(e * HW, 0, z, -e * PI / 2), s, true, open(e < 0 ? o.blankL : o.blankR, z)); } }
  if (o.sign) sign(P.sub(o.sign[1] * HW, 0, o.sign[2], -o.sign[1] * PI / 2), o.sign[0], 0, T, dado);
  // columns, trusses, sawtooth roof
  for (let i = 0; i <= n; i++) { const z = z0 - i * s, O = P.over; for (const e of [-1, 1]) { if (open(e < 0 ? o.left : o.right, z - 0.01) && open(e < 0 ? o.left : o.right, z + 0.01)) continue; P.box(L.PAINT, e * (HW - 0.32), -0.5, z, 0.34, T + 0.3, 0.05, C.steel, { bevel: 0 }); P.box(L.PAINT, e * (HW - 0.48), -0.5, z, 0.05, T + 0.3, 0.34, C.steel, { bevel: 0 }); P.box(L.PAINT, e * (HW - 0.16), -0.5, z, 0.05, T + 0.3, 0.34, C.steel, { bevel: 0 }); }
    if (i === n && !o.door) continue; const bar = (a, b, r = 0.07) => O.tube(L.PAINT, [a, b], r, C.steelDk, { seg: 4, caps: false }); bar(v3(-HW, T, z), v3(HW, T, z), 0.11); bar(v3(-HW, T + 1.5, z), v3(HW, T + 1.5, z), 0.09); for (let k = 0; k < 8; k++) { const a = -HW + k * HW / 4, b = a + HW / 4; bar(v3(a, T + (k & 1 ? 1.5 : 0), z), v3(b, T + (k & 1 ? 0 : 1.5), z)); }
    if (i < n) { O.quad(L.PAINT, v3(-HW, T + 1.4, z - s), v3(HW, T + 1.4, z - s), v3(HW, T + 3.6, z - s * 0.12), v3(-HW, T + 3.6, z - s * 0.12), C.steelDk, { }); G.push({ m: P.m.clone().multiply(new THREE.Matrix4().compose(v3(0, 0, z - s * 0.06), new THREE.Quaternion(), v3(1, 1, 1))), w: HW, a: T + 1.4, b: T + 3.6, zone: P.zone, roof: 1, dawn: o.door ? 1 : 0 }); } }
  // ends
  const endW = (z, ry) => { for (let i = 0; i < 3; i++) wall(P.sub((i - 1) * HW * 2 / 3 * (ry ? -1 : 1), 0, z, ry), HW * 2 / 3, false, true); };
  if (o.endA) endW(z0, PI);
  if (o.door) doorWall(P, z1, T, upC, lowC);
  // side rows of sleeping stock
  const y = o.tall ? 11.4 : 6.3; for (const e of [-1, 1]) for (const [k, yy] of [[0, y], [1, y + 2.7]]) { if (o.chase && !k) continue; const free = []; let a = null; for (let z = z0; z >= z1; z -= 1) { const bad = open(e < 0 ? o.left : o.right, z) || open(e < 0 ? o.clearL : o.clearR, z) || z < z1 + 1 || z > z0 - 1; if (!bad && a === null) a = z; if (bad && a !== null) { if (a - z > 3) free.push([a, z + 1]); a = null; } } for (const [p, q] of free) hangRow(P, e * (6.4 + k * 0.5), yy, p, q, 1.5, -e * PI / 2 + e * 0.5); }
  if (o.chase) for (let i = 1; i < n; i += 2) for (const e of [-1, 1]) alarm(P, e * (HW - 0.75), (o.tall ? 14.5 : 9.6), z0 - i * s);
}
// neon on the end walls: letters are drawn as tubes on a 4 x 6 grid
const GLYPH = { T: [[0, 6, 4, 6], [2, 6, 2, 0]], O: [[1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0]], Z: [[0, 6, 4, 6, 0, 0, 4, 0]], M: [[0, 0, 0, 6, 2, 3, 4, 6, 4, 0]], I: [[2, 0, 2, 6]], N: [[0, 0, 0, 6, 4, 0, 4, 6]], D: [[0, 0, 0, 6, 2.6, 6, 4, 4.6, 4, 1.4, 2.6, 0, 0, 0]], F: [[0, 0, 0, 6, 4, 6], [0, 3, 3, 3]], R: [[0, 0, 0, 6, 3, 6, 4, 5, 4, 4, 3, 3, 0, 3], [2, 3, 4, 0]], A: [[0, 0, 0, 4, 2, 6, 4, 4, 4, 0], [0, 2.4, 4, 2.4]], G: [[4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 3, 0, 4, 1, 4, 3, 2.4, 3]], L: [[0, 6, 0, 0, 4, 0]], E: [[4, 6, 0, 6, 0, 0, 4, 0], [0, 3, 3, 3]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]] };
export function neon(P, text, x, y, z, h, color, k = 2) { const u = h / 6, w = text.length * 5.6 * u - 1.6 * u; let X = x - w / 2; const G = glow(P, k); for (const ch of text) { for (const s of GLYPH[ch] || []) { const p = []; for (let i = 0; i < s.length; i += 2) p.push(v3(X + s[i] * u, y + s[i + 1] * u, z)); for (let i = 1; i < p.length; i++) { G.tube(L.PLAIN, [p[i - 1], p[i]], h * 0.028, color, { seg: 6, dirt: 0 }); } } X += 5.6 * u; } }
function sign(P, t, z, T, dado) { const big = t === 'TOZ', h = big ? 4.2 : 2.6, y = big ? dado + 2.2 : dado + 3.4; neon(P, t, 0, y, z + 0.16, h, big ? 0x3ff5ea : 0xeaff6a, 2); lamp(P, 0, y + h / 2, z + 1.8, big ? [0.2, 1, 0.95] : [0.95, 1, 0.45], 9, 8); }
function doorWall(P, z, T, upC, lowC) { // wide opening 6.4 x 5.4 above y = 9.8, the roller door itself moves
  const S = P.soft(), y0 = 9.8, w = 3.2, h = 5.6, q = (x0, x1, a, b, c) => S.quad(L.BRICK, v3(x0, a, z), v3(x1, a, z), v3(x1, b, z), v3(x0, b, z), c, { ou: 0, ov: 0, dirt: 0 }); q(-HW, -w, -0.6, 8.2, lowC); q(-HW, -w, 8.2, T, upC); q(w, HW, -0.6, 8.2, lowC); q(w, HW, 8.2, T, upC); q(-w, w, -0.6, y0 - 0.4, lowC); q(-w, w, y0 + h, T, upC); q(-HW, HW, T, T + 4, upC);
  for (const e of [-1, 1]) P.box(L.PAINT, e * (w + 0.12), y0, z + 0.06, 0.26, h + 0.1, 0.4, C.cobalt, { bevel: 0.02 }); P.box(L.PAINT, 0, y0 + h, z + 0.1, w * 2 + 0.5, 0.75, 0.75, C.cobalt, { bevel: 0.05 }); haz(P.sub(0, y0 + h + 0.12, z + 0.48), w * 2, 0.3);
}
export function quay(P, y, z0, z1) { // outside: pale stone, bollards, a crate or two, and the water
  P.colBox(0, y - 0.6, mid(z0, z1), 11, 0.6, z0 - z1, SURF.STONE); const n = 6, s = (z0 - z1) / n; const X = [-5.5, -3.2, -1.6, 0, 1.6, 3.2, 5.5]; for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const c = !i && (k === 0 || k === 5) ? 0.46 : 0; P.soft().box(L.CONCRETE, mid(X[k], X[k + 1]), y - 0.6, z0 - (i + 0.5) * s - c / 2, X[k + 1] - X[k] - 0.012, 0.6, s - 0.012 - c, (i + k) % 2 ? 0xe9e4ff : 0xd6e6ff, { bevel: 0.02, vary: 0.05 }); }
  for (const x of [-4, 4]) { P.lathe(L.PAINT, x, y, z1 + 0.8, [[0.26, 0], [0.24, 0.06], [0.15, 0.12], [0.14, 0.42], [0.24, 0.50], [0.24, 0.58], [0, 0.62]], C.ink, { seg: 18 }); P.colBox(x, y, z1 + 0.8, 0.4, 0.6, 0.4, ME); } for (const [x, z, w, h, c] of [[3.6, z0 - 1.6, 0.9, 0.7, C.mint], [4.3, z0 - 2.6, 0.8, 0.6, C.lilac], [3.7, z0 - 1.7, 0.6, 1.25, C.white]]) { if (h < 1) { parcel(P, x, y, z, w, h, w, 0.2, c); P.colBox(x, y, z, w, h, w, SURF.WOOD); } else parcel(P, x, y + 0.7, z, w, 0.5, w, -0.1, c); }
}
