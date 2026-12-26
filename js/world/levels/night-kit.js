// Parts that only exist after dark: lamps, lit glass, bazaar vaults, hammam domes, shutters, ropes, swing bars, the clock tower.
import * as THREE from 'three';
import { L, SURF, v3, lerp, vnoise, catenary } from '../util.js';
import * as K from '../kit.js';
import { alem, latheCol } from '../course.js';
import { glow } from './night-light.js';
export { glow };
const PI = Math.PI, V = THREE.Vector3;
export const WARM = [1, 0.84, 0.42], AMBER = [1, 0.34, 0.62], PINK = [1, 0.24, 0.52], TEAL = [0.16, 0.85, 0.85], FIRE = [1, 0.42, 0.30], CREAM = [0.88, 0.92, 1.0];
export const mul = (c, k) => c.map(v => v * k);

// ---------- light sources ----------
export const lamp = (P, x, y, z, c, k, r, o = {}) => { const l = { pos: P.at(x, y, z), c: mul(c, k), r, ...o }; if (o.wall !== undefined) { const n = new V(0, 0, 1).transformDirection(P.m); l.n = [n.x, n.z, n.x * (l.pos.x - n.x * o.wall) + n.z * (l.pos.z - n.z * o.wall)]; } /* o.wall: distance to the wall behind it, nothing beyond is lit */ P.out.lamps.push(l); return l; };
// Turkish mosaic globe: the shell is one instanced mesh (night.js), here the brass, the chain and the pool of light. x,y,z = centre
export function mosaic(P, x, y, z, s = 1, o = {}) {
  const r = 0.115 * s, D = P.det(), b = 0x94982a; P.out.globes.push({ pos: P.at(x, y, z), s: r, seed: P.r() * 100, hue: o.hue ?? P.r() });
  D.lathe(L.PAINT, x, y + r * 0.80, z, [[r * 0.62, 0], [r * 0.60, r * 0.12], [r * 0.30, r * 0.35], [r * 0.32, r * 0.5], [r * 0.12, r * 0.75], [0.004, r * 0.95]], b, { seg: 12 }); D.lathe(L.PAINT, x, y - r * 1.28, z, [[0, 0], [r * 0.10, r * 0.10], [r * 0.05, r * 0.2], [r * 0.42, r * 0.42]], b, { seg: 10 });
  if (o.chain) D.tube(L.PAINT, [v3(x, y + r * 1.7, z), v3(x, y + r * 1.7 + o.chain, z)], 0.0045, 0x5a4a30, { seg: 4, caps: false });
  if (o.light !== 0) lamp(P, x, y - r * 0.4, z, o.c || WARM, (o.light ?? 1) * 2.6 * s, o.reach ?? 5.2, { mosaic: 0.8, flick: 0.12, lead: o.lead });
}
export function globes(P, pts, chainTo, o = {}) { for (const [x, y, z, s] of pts) mosaic(P, x, y, z, s ?? 1, { chain: Math.max(0.05, chainTo - y - 0.2 * (s ?? 1)), ...o }); }
// iron arm on a wall (z=0, facing +z) with a small caged lamp
export function wallLamp(P, x, y, o = {}) {
  const D = P.det(), c = 0x35302a, d = o.d ?? 0.34; D.box(L.RUST, x, y - 0.12, 0.012, 0.07, 0.24, 0.024, c, { bevel: 0.004 }); D.tube(L.RUST, [v3(x, y - 0.08, 0.02), v3(x, y + 0.10, d * 0.45), v3(x, y + 0.12, d * 0.8), v3(x, y + 0.06, d)], 0.009, c, { seg: 6 });
  D.lathe(L.RUST, x, y, d === 0 ? 0 : d, [[0.085, -0.02], [0.03, 0.05], [0.01, 0.08]], c, { seg: 10 }); glow(D, 3).lathe(L.PLAIN, x, y - 0.135, d, [[0, 0], [0.030, 0.012], [0.040, 0.045], [0.032, 0.10], [0, 0.115]], o.tint ?? 0xf0e4ff, { seg: 8 });
  lamp(P, x, y - 0.16, d + 0.05, o.c || WARM, o.k ?? 2.4, o.r ?? 5.0, { flick: o.flick ?? 0, wall: d + 0.05 });
}
// free standing lantern: stone foot, iron frame, glass on four sides. h = height of the glass box centre
export function standLamp(P, x, y, z, o = {}) {
  const h = o.h ?? 0.34, s = o.s ?? 0.085, c = 0x3a332b, Q = P.sub(x, y, z, o.ry ?? 0.4); Q.box(L.STONE, 0, 0, 0, s * 2.7, h - s * 1.45, s * 2.7, 0xa9adbb, { bevel: 0.012 }); const y0 = h - s * 1.45; Q.box(L.RUST, 0, y0, 0, s * 2.3, 0.016, s * 2.3, c, {});
  glow(Q, 2).box(L.GLASS, 0, y0 + 0.02, 0, s * 1.75, s * 2.5, s * 1.75, o.tint ?? 0xf0e4ff, { bevel: 0.002 }); for (const a of [-1, 1]) for (const b of [-1, 1]) Q.box(L.RUST, a * s * 0.92, y0 + 0.01, b * s * 0.92, 0.012, s * 2.65, 0.012, c, { bevel: 0.002 }); Q.box(L.RUST, 0, y0 + s * 2.6, 0, s * 2.3, 0.014, s * 2.3, c, {}); Q.lathe(L.RUST, 0, y0 + s * 2.6 + 0.012, 0, [[s * 1.25, 0], [s * 0.5, s * 0.75], [s * 0.2, s * 0.85], [s * 0.2, s * 1.1], [0, s * 1.2]], c, { seg: 4, ry: PI / 4 });
  P.colBox(x, y, z, s * 2.4, h + s * 1.4, s * 2.4, SURF.METAL); lamp(P, x, y + h + 0.05, z, o.c || WARM, o.k ?? 1.7, o.r ?? 4.6, { flick: 0.5 });
}
// bulbs on a wire with one soft pool per few bulbs
export function bulbs(P, a, b, sag, n, o = {}) { K.stringLights(P, a, b, sag, n, P.out.lights); const p = catenary(a, b, sag, 8), len = a.distanceTo(b), k = Math.max(1, Math.round(len / (o.every ?? 4.6))); for (let i = 0; i < k; i++) { const q = p[Math.round((i + 0.5) / k * 8)]; lamp(P, q.x, q.y - 0.16, q.z, CREAM, (o.k ?? 1.5), o.r ?? 4.6); } }
export function litWindow(P, x, y, w, h, o = {}) { // on a wall z=0 facing +z
  K.windowUnit(P, x, y, w, h, o); const c = o.glow ?? P.r.pick([0xf0e4ff, 0xf0e4ff, 0xafb332]); const G = glow(P, o.lit ?? 1); G.quad(L.PLASTER, v3(x - w / 2 + 0.04, y + 0.04, 0.008), v3(x + w / 2 - 0.04, y + 0.04, 0.008), v3(x + w / 2 - 0.04, y + h - 0.04, 0.008), v3(x - w / 2 + 0.04, y + h - 0.04, 0.008), c, { n1: 4, n2: 5, shade: (u, v) => 0.24 + 0.76 * Math.exp(-((u - 0.45) ** 2 * 5 + (v - 0.68) ** 2 * 4)), dirt: 0 });
  for (const s of [-1, 1]) if (o.curtain !== false) G.quad(L.FABRIC, ...[[0, 0.05], [0.24, 0.05], [0.13, 0.55], [0, 0.94]].map(([a, b]) => v3(x + s * (w / 2 - 0.05 - a * w), y + b * h, 0.014)), 0x8691be, { two: true, dirt: 0 });
  if (o.spill !== 0) lamp(P, x, y + h * 0.55, 0.45, WARM, o.spill ?? 0.9, o.r ?? 3.4, { wall: 0.45 });
}

// ---------- bazaar vault: flat lead crest a cat can run on, tiled slopes, glass lanterns that let light into the shops below ----------
export function vault(P, zA, zB, y, o = {}) { // zA > zB, crest top at y
  const c = 0.85, hx = o.hx ?? 4.1, sl = 0.47, D = zA - zB, k = Math.tan(sl), drop = (hx - c) * k, eave = y - 0.13 - drop, len = (hx - c) / Math.cos(sl), tint = new THREE.Color(o.tint ?? 0xc9cfe5), quick = o.quick;
  K.slab(P, L.LEAD, 0, y, (zA + zB) / 2, c * 2 + 0.04, D, 0xd8dee2, SURF.METAL); for (const s of [-1, 1]) P.tube(L.LEAD, [v3(s * (c + 0.02), y - 0.012, zA), v3(s * (c + 0.02), y - 0.012, zB)], 0.035, 0xdfe5e8, { seg: 6 });
  const n = Math.round(D / 1.9); for (let i = 1; i < n; i++) P.box(L.LEAD, 0, y - 0.004, zA - i * D / n, c * 2, 0.022, 0.05, 0xe6ecef, { bevel: 0.01 });
  for (const s of [-1, 1]) { const e = v3(s * hx, eave, s > 0 ? zA : zB), ax = v3(0, 0, s > 0 ? -1 : 1), up = v3(-s * Math.cos(sl), Math.sin(sl), 0); if (quick) { const S = P.w, Q = Object.create(P); Q.w = { ...S, covers: [], pans: [], chips: [], farRoof: P.vis }; K.tilePatch(Q, e, ax, up, D, len, { quick: true }); } else K.tilePatch(P, e, ax, up, D, len, { missing: 0.008 }); K.gutter(P, v3(s * (hx + 0.07), eave + 0.02, zA), v3(s * (hx + 0.07), eave, zB)); }
  for (const [z, s] of [[zA, 1], [zB, -1]]) { const q = [v3(-hx * s, eave - 0.1, z), v3(hx * s, eave - 0.1, z), v3(c * s, y - 0.03, z), v3(-c * s, y - 0.03, z)]; P.quad(L.BRICKED, ...q, tint, { n1: 6, n2: 2 }); P.colQuad(...q, SURF.CONCRETE); P.box(L.STONE, 0, y - 0.13, z - s * 0.10, c * 2 + 0.26, 0.145, 0.26, 0xcacedc, { bevel: 0.02, col: SURF.STONE }); // graspable lip
    for (const e of [-1, 1]) P.box(L.STONE, e * (hx + c) / 2, (eave + y) / 2 - 0.06, z - s * 0.06, len + 0.02, 0.24, 0.2, 0xc1c5d3, { rz: -e * sl, bevel: 0.02 }); }
  return eave;
}
// glass lantern turret on a slope: x,y = where its base sits on the crest side
export function turret(P, x, y, z, o = {}) {
  const r = o.r ?? 0.34, h = o.h ?? 0.44; P.lathe(L.STONE, x, y - 0.75, z, [[r + 0.12, 0], [r + 0.12, 0.78], [r + 0.05, 0.84]], 0xb7c1c9, { seg: 8 }); glow(P, 1).lathe(L.GLASS, x, y + 0.07, z, [[r - 0.03, 0], [r - 0.03, h]], o.tint ?? 0xf0e4ff, { seg: 8, dirt: 0 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, D = P.det(); P.box(L.WOOD, x + Math.cos(a) * r, y + 0.06, z + Math.sin(a) * r, 0.05, h, 0.05, 0x7a5a40, { ry: -a, bevel: 0.006 }); const b = a + PI / 8; D.box(L.WOOD, x + Math.cos(b) * (r - 0.02) * 0.96, y + 0.07, z + Math.sin(b) * (r - 0.02) * 0.96, 0.02, h, 0.02, 0x7a5a40, { ry: -b, bevel: 0.003 }); D.box(L.WOOD, x + Math.cos(b) * (r - 0.02) * 0.96, y + h * 0.62, z + Math.sin(b) * (r - 0.02) * 0.96, 0.02, 0.025, r * 0.72, 0x7a5a40, { ry: -b, bevel: 0.003 }); }
  P.lathe(L.LEAD, x, y + h + 0.05, z, [[r + 0.13, 0], [r + 0.13, 0.03], [r * 0.8, 0.13], [r * 0.45, 0.24], [0.03, 0.31], [0, 0.31]], 0xdde4e8, { seg: 16 }); alem(P, x, y + h + 0.35, z, 0.26); latheCol(P, x, y - 0.75, z, [[r + 0.12, 0], [r + 0.13, 0.84 + h], [0.05, 1.12 + h]], 8, SURF.STONE);
  if (o.k !== 0) lamp(P, x + (o.dx ?? 0), y + 0.34, z, AMBER, o.k ?? 1.5, o.reach ?? 4.2);
}
export function smallDome(P, x, y, z, r, h, o = {}) { // little lead dome with a crown of round glass eyes
  const n = o.seg || 20, dr = o.drum ?? 0.14, prof = [[r + 0.07, 0], [r + 0.07, dr * 0.7], [r, dr]]; for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2; prof.push([r * Math.cos(a) + 1e-4, dr + h * Math.sin(a)]); } P.lathe(L.LEAD, x, y, z, prof, o.tint ?? 0xdde4e8, { seg: n }); if (o.alem !== false) alem(P, x, y + dr + h - 0.02, z, o.alem ?? 0.4);
  if (o.col !== false) latheCol(P, x, y, z, prof, 14, SURF.METAL); const e = o.eyes ?? 6; for (let i = 0; i < e; i++) eye(P, x, y + dr, z, r, h, i / e * PI * 2 + 0.3, 0.62, o.er ?? 0.085, o); 
}
// bull's-eye: a thick glass bulb set in a lead collar on a dome (ellipsoid r,h with its centre at x,y,z), at azimuth a and elevation e
function eye(P, x, y, z, r, h, a, e, s, o) { const ce = Math.cos(e), se = Math.sin(e), p = v3(x + Math.cos(a) * r * ce, y + h * se, z + Math.sin(a) * r * ce), n = v3(Math.cos(a) * ce / r, se / h, Math.sin(a) * ce / r).normalize(), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), n), E = new THREE.Euler().setFromQuaternion(q, 'YXZ'), S = P.sub(p.x, p.y, p.z, E.y, E.x, E.z);
  S.lathe(L.LEAD, 0, -0.03, 0, [[s * 1.38, 0], [s * 1.32, 0.045], [s * 1.02, 0.055]], 0xcfd6da, { seg: 8 }); glow(S, o.lit ?? 2).lathe(L.GLASS, 0, 0.012, 0, [[s, 0], [s * 0.8, s * 0.38], [s * 0.35, s * 0.62], [0, s * 0.66]], P.r.pick(o.cols || [0xf0e4ff, 0xf0e4ff, 0xabaf31, 0xf0e4ff, 0x7fd8c0]), { seg: 8, dirt: 0 }); }
export function hammamDome(P, x, y, z, r, h, drum, rings, o = {}) {
  const prof = [[r + 0.16, 0], [r + 0.16, drum * 0.72], [r + 0.02, drum]]; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI / 2; prof.push([r * Math.cos(a) + 1e-4, drum + h * Math.sin(a)]); } P.lathe(L.PLASTER, x, y, z, prof.slice(0, 3), 0xc2c7dd, { seg: 40 }); P.lathe(L.LEAD, x, y, z, prof.slice(2), 0xd4dce0, { seg: 40 }); latheCol(P, x, y, z, prof, 24, SURF.METAL);
  rings.forEach(([e, n, s], k) => { for (let i = 0; i < n; i++) eye(P, x, y + drum, z, r, h, (i + (k % 2) * 0.5) / n * PI * 2, e, s, o); });
  // glass lantern on top
  const ty = y + drum + h - 0.05, tr = r * 0.17; P.lathe(L.STONE, x, ty, z, [[tr * 1.25, 0], [tr * 1.25, 0.12], [tr, 0.15]], 0xc8cddd, { seg: 8 }); glow(P, 1).lathe(L.GLASS, x, ty + 0.14, z, [[tr * 0.9, 0], [tr * 0.9, tr * 1.1]], 0xf0e4ff, { seg: 8, dirt: 0 }); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; P.box(L.STONE, x + Math.cos(a) * tr * 0.95, ty + 0.13, z + Math.sin(a) * tr * 0.95, 0.07, tr * 1.1, 0.07, 0xc8cddd, { ry: -a, bevel: 0.01 }); } P.lathe(L.LEAD, x, ty + 0.13 + tr * 1.1, z, [[tr * 1.3, 0], [tr * 1.3, 0.04], [tr * 0.9, tr * 0.5], [tr * 0.3, tr * 0.85], [0.02, tr * 0.95]], 0xdde4e8, { seg: 16 }); alem(P, x, ty + 0.12 + tr * 2.0, z, 0.7);
}

// ---------- low gaps ----------
export function shutter(P, x, y, z, w, h, open, o = {}) { // roller shutter in the plane z, facing +z; hangs `open` metres above the sill
  const c = o.tint ?? 0x7fa09a, n = Math.round((h - open - 0.06) / 0.075), s = (h - open - 0.06) / n; for (let i = 0; i < n; i++) { P.box(L.PAINT, x, y + open + 0.06 + i * s, z + 0.006 * Math.sin(i * 1.9), w, s - 0.004, 0.022, c, { bevel: 0.009, vary: 0.05, seg: 0.6 }); }
  P.box(L.RUST, x, y + open, z, w + 0.02, 0.062, 0.05, 0x6a5a4c, { bevel: 0.01, seg: 0.6 }); for (const e of [-1, 1]) { P.box(L.RUST, x + e * (w / 2 + 0.025), y, z, 0.06, h + 0.1, 0.075, 0x6f655a, { bevel: 0.008 }); P.det().cyl(L.RUST, x + e * w * 0.3, y + open + 0.02, z + 0.025, 0.012, 0.07, 0x4a4038, { rx: 1.2, seg: 6 }); } P.box(L.PAINT, x, y + h, z + 0.05, w + 0.28, 0.34, 0.32, c, { bevel: 0.02, vary: 0.05 });
  P.colBox(x, y + open, z, w + 0.06, h - open + 0.34, 0.06, SURF.METAL);
}
export function kafes(P, x0, x1, y0, y1, z, o = {}) { // carved lattice screen
  const w = x1 - x0, h = y1 - y0, st = 0.115, c = o.tint ?? 0x757822, D = P; for (const [a, b, ww, hh] of [[(x0 + x1) / 2, y0, w, 0.05], [(x0 + x1) / 2, y1 - 0.05, w, 0.05], [x0 + 0.03, y0, 0.06, h], [x1 - 0.03, y0, 0.06, h]]) D.box(L.WOOD, a, b, z, ww, hh, 0.055, c, { bevel: 0.008 });
  const n = Math.ceil((w + h) / (st * 1.414)); const seg = (ax, ay, bx, by) => { const len = Math.hypot(bx - ax, by - ay); if (len < 0.05) return; D.box(L.WOOD, (ax + bx) / 2, (ay + by) / 2 - 0.009, z, len, 0.018, 0.016, c, { rz: Math.atan2(by - ay, bx - ax), bevel: 0, vary: 0.1 }); }; const S = st * 1.414;
  for (let i = 1; i < n; i++) { const t = i * S; { const ax = x0 + Math.max(0, t - h), ay = y0 + Math.min(h, t), bx = x0 + Math.min(w, t), by = y0 + Math.max(0, t - w); seg(ax, ay, bx, by); } { const ax = x1 - Math.max(0, t - h), ay = y0 + Math.min(h, t), bx = x1 - Math.min(w, t), by = y0 + Math.max(0, t - w); seg(bx, by, ax, ay); } }
  if (o.col !== false) P.colBox((x0 + x1) / 2, y0, z, w, h, 0.06, SURF.WOOD);
}

// ---------- ropes and bars ----------
export function zip(P, a, b, sag, o = {}) { // thick hemp rope from a to b (local, centre line)
  const pts = catenary(a, b, sag, 24), r = o.r ?? 0.045; P.tube(L.FABRIC, pts, r, o.tint ?? 0x8992b9, { seg: 8 }); const D = P.det(); for (let i = 0; i < 2; i++) { const tw = [], N = Math.round(a.distanceTo(b) * 9); for (let k = 0; k <= N; k++) { const t = k / N * 24, j = Math.min(23, Math.floor(t)), p = pts[j].clone().lerp(pts[j + 1], t - j), ph = i * PI + k * 0.75; p.x += Math.cos(ph) * r * 0.62; p.y += Math.sin(ph) * r * 0.62; tw.push(p); } D.tube(L.FABRIC, tw, r * 0.5, i ? 0xa0aad3 : 0x8078a8, { seg: 4, caps: false }); }
  P.tubeCol(pts, r + 0.004, SURF.ROPE); P.out.ropes.push({ pts: pts.map(p => p.clone().add(v3(0, r + 0.004, 0)).applyMatrix4(P.m)), radius: 0.05, zip: true });
  for (const p of [a, b]) { const q = v3(p.x, p.y, p.z); D.lathe(L.FABRIC, q.x, q.y, q.z, [[r * 1.3, -0.05], [r * 1.9, -0.02], [r * 1.9, 0.02], [r * 1.3, 0.05]], 0x8e85bc, { rx: PI / 2, seg: 10 }); }
  return pts;
}
export function gantry(P, x, y, z, barY, barZ, w = 1.0, o = {}) { // iron arms from two posts at (x±, z) reach out to a swing bar at barZ (< z)
  const c = 0x57483c, r = 0.02, hw = w / 2 + 0.06; for (const s of [-1, 1]) { P.cyl(L.RUST, x + s * hw, y, z, 0.034, barY - y + 0.55, c, { seg: 9 }); P.colBox(x + s * hw, y, z, 0.07, barY - y + 0.5, 0.07, SURF.METAL); P.lathe(L.RUST, x + s * hw, y + (barY - y) + 0.55, z, [[0.045, 0], [0.05, 0.03], [0.02, 0.07], [0, 0.08]], c, { seg: 9 });
    P.tube(L.RUST, [v3(x + s * hw, barY, z), v3(x + s * hw, barY, barZ - 0.05)], r, c, { seg: 7 }); P.tube(L.RUST, [v3(x + s * hw, barY + 0.5, z), v3(x + s * hw, barY + 0.02, barZ)], 0.009, c, { seg: 5 }); const sp = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI * 2.4, q = 0.12 * (1 - i / 17); sp.push(v3(x + s * hw, barY - 0.13 + Math.cos(a) * q, z - 0.16 + Math.sin(a) * q)); } P.det().tube(L.RUST, sp, 0.007, c, { seg: 5 }); }
  bar(P, x, barY, barZ, w + 0.12);
}
export function bar(P, x, y, z, w) { P.tube(L.PAINT, [v3(x - w / 2, y, z), v3(x + w / 2, y, z)], 0.0135, 0xacb031, { seg: 9 }); const D = P.det(); for (const s of [-1, 1]) D.lathe(L.PAINT, x + s * (w / 2 - 0.01), y, z, [[0.02, -0.02], [0.03, 0], [0.02, 0.02]], 0x909429, { rz: PI / 2, seg: 8 }); for (let i = -2; i <= 2; i++) D.lathe(L.FABRIC, x + i * 0.07, y, z, [[0.016, -0.03], [0.018, 0], [0.016, 0.03]], 0x5c5e1a, { rz: PI / 2, seg: 8 }); P.out.bars.push({ a: P.at(x - w / 2 + 0.06, y, z), b: P.at(x + w / 2 - 0.06, y, z) }); }
export const steam = (P, x, y, z, r = 0.3, h = 2.4, k = 1, c = WARM) => P.out.steam.push({ pos: P.at(x, y, z), r, h, k, c });

// ---------- stalls and stock ----------
export function rolledRug(P, x, y, z, len, r, ry, tint) { P.lathe(L.KILIM, x, y + r, z, [[0, -len / 2], [r * 0.5, -len / 2 - 0.004], [r, -len / 2 + 0.01], [r, len / 2 - 0.01], [r * 0.5, len / 2 + 0.004], [0, len / 2]], tint, { rz: PI / 2, ry, seg: 14, dirt: 0 }); }
export function rugStack(P, x, y, z, w, d, n, ry = 0) { const Q = P.sub(x, y, z, ry), c = [0xffffff, 0xc8cde2, 0xd8d8f0, 0xdae2ff, 0xb3bad8]; let h = 0; for (let i = 0; i < n; i++) { const t = P.r.range(0.035, 0.06); Q.box(L.KILIM, P.r.sgn(0.04), h, P.r.sgn(0.04), w * P.r.range(0.9, 1), t, d * P.r.range(0.92, 1), P.r.pick(c), { bevel: 0.015, ry: P.r.sgn(0.05), dirt: 0 }); h += t; } Q.colBox(0, 0, 0, w * 0.95, h, d * 0.96, SURF.CLOTH === undefined ? 1 : SURF.WOOD); return h; }
export function copper(P, x, y, z, s = 1, k = 0) { // tinned copper: ewer, pot or tray
  const c = P.r.pick([0x9da12d, 0x8f9229, 0xb2b733]), D = P.det(); if (k === 0) D.lathe(L.PAINT, x, y, z, [[0, 0.002], [0.075 * s, 0], [0.12 * s, 0.05 * s], [0.13 * s, 0.10 * s], [0.10 * s, 0.17 * s], [0.045 * s, 0.22 * s], [0.04 * s, 0.30 * s], [0.06 * s, 0.33 * s], [0.052 * s, 0.33 * s], [0.03 * s, 0.29 * s]], c, { seg: 18, dirt: 0 }); else if (k === 1) D.lathe(L.PAINT, x, y, z, [[0, 0.002], [0.13 * s, 0], [0.17 * s, 0.04 * s], [0.17 * s, 0.16 * s], [0.185 * s, 0.17 * s], [0.175 * s, 0.175 * s], [0.155 * s, 0.05 * s], [0, 0.03 * s]], c, { seg: 20, dirt: 0 }); else D.lathe(L.PAINT, x, y, z, [[0, 0.004], [0.2 * s, 0.004], [0.24 * s, 0.03 * s], [0.25 * s, 0.03 * s], [0.21 * s, -0.004], [0, -0.004]].reverse(), c, { seg: 24, dirt: 0 });
}
export function spice(P, x, y, z, s = 1) { const c = P.r.pick([0x7a7d23, 0xb8bc35, 0xa82a1a, 0x7a8a2a, 0x585a19, 0xd2d8f2]); P.lathe(L.FABRIC, x, y, z, [[0, 0], [0.15 * s, 0], [0.18 * s, 0.08 * s], [0.17 * s, 0.24 * s], [0.19 * s, 0.27 * s], [0.155 * s, 0.27 * s], [0.15 * s, 0.24 * s]], 0xaab2cf, { seg: 14, dirt: 0 }); P.lathe(L.CLAY, x, y + 0.235 * s, z, [[0.155 * s, 0], [0.09 * s, 0.08 * s], [0, 0.15 * s]], c, { seg: 14, dirt: 0 }); P.colBox(x, y, z, 0.32 * s, 0.27 * s, 0.32 * s, SURF.CLOTH === 4 ? SURF.WOOD : 1); }
export function crenel(P, x0, x1, y, z, t, tint) { const n = Math.round((x1 - x0) / 0.62), s = (x1 - x0) / n; for (let i = 0; i < n; i++) P.box(L.STONE, x0 + (i + 0.5) * s, y, z, s * 0.62, 0.26, t, tint, { bevel: 0.02 }); }
// upright of flames seen through an oven mouth
export function ovenMouth(P, x, y, z, w, h) { const n = 9; P.box(L.PLAIN, x, y, z - 0.02, w, h, 0.03, 0x0c0705, { bevel: 0 }); const G = glow(P, 2), G3 = glow(P, 3); for (let i = 0; i < 7; i++) { const xx = x - w * 0.36 + i * w * 0.12, hh = h * (0.35 + 0.4 * vnoise(i * 1.7, 3)); G.lathe(L.PLAIN, xx, y + 0.02, z + 0.004, [[w * 0.10, 0], [w * 0.09, hh * 0.35], [w * 0.04, hh * 0.75], [0, hh]], 0x7c7f24, { seg: 6, sz: 0.12, dirt: 0 }); if (i % 2) G3.lathe(L.PLAIN, xx + 0.02, y + 0.02, z + 0.012, [[w * 0.05, 0], [w * 0.045, hh * 0.25], [0, hh * 0.6]], 0xf0e4ff, { seg: 5, sz: 0.12, dirt: 0 }); }
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * PI; P.box(L.BRICK, x + Math.cos(a) * (w / 2 + 0.07), y + h - w / 2 + Math.sin(a) * (w / 2 + 0.07) - 0.08, z + 0.02, PI * (w / 2 + 0.07) / n - 0.01, 0.16, 0.12, 0xa8b0ce, { rz: a - PI / 2, bevel: 0.01 }); } for (const s of [-1, 1]) P.box(L.BRICK, x + s * (w / 2 + 0.07), y, z + 0.02, 0.14, h - w / 2, 0.12, 0xa8b0ce, { bevel: 0.01 }); }

// ---------- clock tower ----------
export function clockFace(P, y, r, hour, minute) { // on a wall z=0 facing +z
  P.lathe(L.STONE, 0, y, 0.0, [[r + 0.22, 0], [r + 0.22, 0.09], [r + 0.10, 0.15], [r + 0.03, 0.15], [r, 0.06]], 0xe8e5f6, { rx: PI / 2, seg: 36 }); glow(P, 1).lathe(L.PLAIN, 0, y, 0.055, [[r + 0.02, 0], [r * 0.6, 0.004], [0, 0.006]], 0xd8e2ff, { rx: PI / 2, seg: 36, dirt: 0 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; P.box(L.PLAIN, Math.sin(a) * r * 0.84, y + Math.cos(a) * r * 0.84 - (i % 3 ? 0.055 : 0.085) * r, 0.07, i % 3 ? 0.035 * r : 0.06 * r, (i % 3 ? 0.11 : 0.17) * r, 0.012, 0x17120e, { rz: -a, bevel: 0.002 }); }
  for (const [a, l, w] of [[hour, 0.5, 0.075], [minute, 0.74, 0.05]]) { P.box(L.PLAIN, Math.sin(a) * l * r / 2, y + Math.cos(a) * l * r / 2 - l * r / 2, 0.085, w * r, l * r, 0.014, 0x17120e, { rz: -a, bevel: 0.003 }); } P.lathe(L.PAINT, 0, y, 0.08, [[0.07 * r, 0], [0.05 * r, 0.03], [0, 0.035]], 0x94982a, { rx: PI / 2, seg: 12 });
}
export function archWindow(P, x, y, w, h, o = {}) { // tall lit arch with stone surround on a wall z=0 facing +z
  const st = o.tint ?? 0xe1def0, r = w / 2, hs = h - r, G = glow(P, o.lit ?? 1), c = o.glow ?? 0xf0e4ff; G.quad(L.GLASS, v3(x - r, y, 0.012), v3(x + r, y, 0.012), v3(x + r, y + hs, 0.012), v3(x - r, y + hs, 0.012), c, { n2: 4, shade: (u, v) => 0.45 + 0.6 * v, dirt: 0 }); G.lathe(L.GLASS, x, y + hs, 0.012, [[r, 0], [0, 0.001]], c, { rx: PI / 2, seg: 16, dirt: 0 });
  const n = 9; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * PI; P.box(L.STONE, x + Math.cos(a) * (r + 0.08), y + hs + Math.sin(a) * (r + 0.08) - 0.08, 0.03, PI * (r + 0.08) / n - 0.008, 0.17, 0.13, i % 2 ? 0xb3b9d3 : st, { rz: a - PI / 2, bevel: 0.012 }); } for (const s of [-1, 1]) P.box(L.STONE, x + s * (r + 0.08), y, 0.03, 0.16, hs, 0.12, st, { bevel: 0.012 }); P.box(L.STONE, x, y - 0.1, 0.05, w + 0.44, 0.1, 0.2, st, { bevel: 0.016 });
  for (let i = 1; i < 3; i++) P.box(L.WOOD, x - r + i * w / 3, y, 0.03, 0.035, h - r * (i === 0 ? 1 : 0.22), 0.03, 0x4a3524, {}); for (let k = 1; k * 0.42 < hs + 0.1; k++) P.box(L.WOOD, x, y + k * 0.42, 0.03, w, 0.03, 0.03, 0x4a3524, {});
}
