// Side roads. Every level gets a secret spur that ends at a relic, and most get a short cut that is quicker and easier to miss.
// The main route is never touched: everything here is added after the level has been built. Pure geometry, also runs in node.
// Stones were laid by a finder that keeps them clear of walls, moving things, the main line and the kill plane; bot.mjs plays them (SPUR=secret or SPUR=fast)
import * as THREE from 'three';
import { L, SURF, Pen, v3 } from './util.js';
import { section } from './course.js';
import * as K from './kit.js';

// relic: which stone it stands on. at: [x, top, z, what it stands on]. from, to: the main route where the spur begins and ends
const SPURS = {
  golden: {
    secret: { from: 'broken ridge', to: 'AC 1', a: [-5.3, 20.17, -36.61], z: [-6.23, 21.6, -45.5], relic: 3, at: [[-8.73, 20.62, -37.33, 10.36], [-12.18, 21.24, -38.21, 17.59], [-15.64, 21.86, -39.63, 17.59], [-15.84, 22.48, -42.38, 17.59], [-12.32, 23.1, -43.87, 17.59], [-8.55, 22.58, -44.92, 10.04]] },
    fast: { from: 'onto the tiles', to: 'AC right 2', a: [3.82, 20.18, -29.4], z: [1.45, 22.82, -47.09], at: [[4.54, 20.63, -32.16, 10.79], [5.43, 21.25, -36.65, 10.6], [4.84, 21.87, -41.14, 10.4], [2.98, 22.49, -45.29, 21.6]] },
  },
  domes: {
    secret: { from: 'third cap', to: 'blue awning', a: [-121.71, 14.1, -200.6], z: [-129.36, 14.14, -197.04], relic: 3, at: [[-121.91, 14.55, -197.71, 1.98], [-122.37, 15.17, -194.11, 2.12], [-122.98, 15.79, -190.75, 2.24], [-124.08, 16.41, -187.3, 11.16], [-126.49, 16.42, -187.72, 10.61], [-127.78, 15.63, -191.05, 11.31], [-128.73, 14.91, -194.51, 2.1]] },
  },
  market: {
    secret: { from: 'wheel to wheel', to: 'soft landing', a: [61.93, 21.7, -26.62], z: [61.49, 17, -4.79], relic: 2, at: [[60.45, 21.64, -24.37, 10], [58.93, 21.47, -20.94, 10], [58.13, 21.09, -17.52, 10], [58.08, 20.41, -13.89, 10], [58.8, 19.48, -10.46, 10], [60.23, 18.34, -7.03, 10]] },
    fast: { from: 'what cucumber', to: 'the last carpet', a: [64.4, 15.4, -67.59], z: [64.4, 15.4, -50.51], at: [[64.98, 15.4, -65.03, 10], [65.71, 15.4, -60.98, 10], [65.7, 15.4, -56.94, 10], [64.93, 15.4, -52.9, 10]] },
  },
  tower: {
    secret: { from: 'spiral hop 3', to: 'spiral 5', a: [129.67, 24.37, -193.56], z: [135.88, 26.82, -185.28], relic: 3, at: [[132.31, 24.82, -195.12, 3.66], [135.44, 25.44, -196.59, 3.56], [138.86, 26.06, -197.74, 3.48], [142.02, 26.68, -197.04, 3.47], [141.37, 27.3, -193.56, 3.61], [139.56, 27.53, -190.24, 3.77], [137.6, 27.09, -187.36, 3.92]] },
    fast: { from: 'ledge 2', to: 'onto scaffold', a: [29.73, 20.74, -147.51], z: [48.26, 22.6, -160.3], at: [[33.79, 21.19, -148.74, 20.7], [36.4, 21.59, -151.84, 5.36], [39.4, 21.81, -154.55, 18.4], [42.77, 22.03, -156.86, 18.4], [46.23, 22.24, -158.66, 18.4]] },
  },
  harbour: {
    secret: { from: 'up the nets', to: 'crate one', a: [-71.48, 3, -234.15], z: [-55.89, 3.4, -234.19], relic: 3, at: [[-70.32, 3.45, -231.65, -1.6], [-68.4, 4.07, -228.3, -1.12], [-66.08, 4.69, -225.19, 2.1], [-62.88, 5.31, -222.93, 2.1], [-59.49, 5.58, -224.51, 4.49], [-57.69, 4.95, -228.06, 2.1], [-56.61, 4.34, -231.66, -1.43]] },
    fast: { from: 'sorted by size', to: 'all aboard', a: [43.29, 2.3, -256.04], z: [58.27, 1.9, -258.16], at: [[45.29, 2.22, -257.55, -1.6], [48.57, 2.14, -259.53, -1.6], [52.37, 2.06, -260.04, -1.6], [56.09, 1.98, -258.98, -1.6]] },
  },
  night: {
    secret: { from: 'first glowing lane', to: 'half-shut shutter', a: [32.16, 24.82, 42.81], z: [34.64, 26.2, 26.88], relic: 2, at: [[30.08, 25.27, 40.35, 22.45], [28.2, 25.89, 37.42, 22.45], [28.1, 26.51, 33.83, 22.45], [29.92, 27.13, 30.64, 22.45], [32.53, 26.96, 28.17, 24.97]] },
    fast: { from: 'rope down to the spice market', to: 'swing to the silk roofs', a: [57.11, 21.4, -83.76], z: [53.51, 19.45, -110.08], at: [[56.96, 21.48, -86.29, 20], [56.88, 21.45, -90.56, 18.1], [56.55, 21.3, -95.06, 19.7], [55.99, 21.01, -99.27, 13.4], [55.15, 20.56, -103.71, 13.4], [54.11, 20.04, -107.86, 13.4]] },
  },
  snow: {
    secret: { from: 'under the warm pipe', to: 'frozen carpet', a: [-38.41, 59.16, -180.42], z: [-41.95, 60.66, -190.15], relic: 2, at: [[-36.11, 59.61, -182.05, 51.58], [-33.21, 60.23, -184.64, 51.82], [-31.91, 60.85, -188.2, 56.88], [-35.43, 61.47, -189.91, 52.51], [-39.3, 61.31, -190.24, 52.61]] },
    fast: { from: 'the nose', to: 'all three awnings', a: [-45.51, 60.66, -187.73], z: [-53.7, 55.96, -209.55], at: [[-47.19, 60.21, -189.63, 52.59], [-50.2, 59.17, -193.33, 52.53], [-52.36, 58.39, -197.57, 51.93], [-53.48, 57.57, -202.41, 49.49], [-53.5, 56.82, -207.13, 48.22]] },
  },
  tram: {
    secret: { from: 'wet start', to: 'under the neon fish', a: [-3.87, 12.6, -7.98], z: [-3.87, 13, -16.32], relic: 2, at: [[-1.2, 12.75, -8.6, 10], [2.13, 12.96, -9.83, 10], [4.6, 13.2, -12.15, 10], [1.97, 13.17, -14.54, 10], [-1.45, 13.07, -15.77, 10]] },
    fast: { from: 'marquee leap', to: 'under the title', a: [-3.82, 15, -100.05], z: [-3.82, 15, -108.45], at: [[-3.27, 15.45, -102.52, 10], [-3.28, 15.69, -106.07, 10]] },
  },
  balloons: {
    secret: { from: 'big burner', to: 'second post', a: [-49.06, 62.95, -164.31], z: [-50.58, 64.25, -173.9], relic: 2, at: [[-51.87, 63.4, -164.58, 52.37], [-55.11, 64.02, -165.35, 51.38], [-57.18, 64.64, -167.6, 47.81], [-55.46, 65.26, -170.39, 53.14], [-52.82, 64.92, -172.53, 52.82]] },
    fast: { from: 'air mail', to: 'soft landing', a: [0.91, 59.9, -65.11], z: [-1.21, 60.1, -89.62], at: [[1.56, 59.93, -67.54, 42.52], [2.26, 59.95, -71.48, 38.33], [2.45, 59.98, -75.6, 27.42], [2.04, 60.01, -79.65, 13.58], [1.06, 60.04, -83.62, 20.73], [-0.39, 60.07, -87.3, 41.57]] },
  },
  dream: {
    secret: { from: 'second tin', to: 'up a shelf', a: [-2.72, 41.2, -50.15], z: [-2.83, 41.1, -64.97], relic: 2, at: [[-5.39, 41.65, -51.31], [-8.21, 42.27, -53.18], [-10.64, 42.89, -55.95], [-10.7, 43.51, -59.32], [-8.21, 42.76, -62.13], [-5.16, 41.85, -64.01]] },
    fast: { from: 'crooked ridge', to: 'first tin', a: [0.21, 39.74, -12.46], z: [-4.46, 41.8, -32.33], at: [[-1.56, 40.14, -14.3], [-3.63, 40.44, -17.81], [-4.98, 40.78, -21.8], [-5.35, 41.12, -25.93], [-4.8, 41.45, -30.01]] },
  },
  bigred: {
    secret: { from: 'bag to bag', to: 'three fat pigeons', a: [92.93, 16.6, -37.13], z: [93.18, 21, -11.92], relic: 2, at: [[95.19, 17.05, -35.44, 10], [97.3, 17.67, -32.42, 10], [98.08, 18.29, -28.7, 10], [97.86, 18.91, -25.05, 10], [96.98, 19.53, -21.11, 10], [95.84, 20.15, -17.7, 10], [94.29, 20.77, -14.1, 10]] },
    fast: { from: 'quality control', to: 'robot, please', a: [2.12, 14.6, -45.17], z: [17.27, 16.6, -47.53], at: [[4.65, 15.07, -44.95, 10], [10.05, 15.63, -44.97, 10], [15.07, 16.18, -46.55, 10]] },
  },
};
export const HALF = { secret: 0.8, fast: 0.5, relic: 1.25 };

// ---------- parts ----------
const N0 = { dirt: 0 }, C = { cobalt: 0x1233d6, turq: 0x1fd6d2, tulip: 0xff2f5e, lemon: 0xeaff3b, white: 0xf4f8ff, ink: 0x141a52, pink: 0xff8ac8, violet: 0x5a2fd0 };
const TRIM = { secret: C.turq, relic: C.tulip, fast: C.lemon };
// a tread: a pale top on a coloured edge. The edge says which road it is: turquoise for the secret, lemon for the short cut
const tread = (P, y, w, kind, o = {}) => { P.box(o.layer ?? L.PLASTER, 0, y - 0.06, 0, w * 2, 0.06, w * 2, o.top ?? C.white, { bevel: 0.015, dirt: o.dirt ?? 0 }); P.box(L.PAINT, 0, y - 0.17, 0, w * 2 + 0.06, 0.12, w * 2 + 0.06, o.edge ?? TRIM[kind], { bevel: 0.02, dirt: 0 }); P.colBox(0, y - 0.3, 0, w * 2, 0.3, w * 2, o.surf ?? SURF.STONE); };
const shaft = (P, layer, y0, y1, w, tint, band, o = {}) => { const h = y1 - y0; if (h <= 0) return; P.box(layer, 0, y0, 0, w, h, w, tint, { bevel: 0.03, col: SURF.STONE, dirt: o.dirt }); for (let y = y1 - 0.42; y > y0 + 0.4; y -= o.step ?? 2.2) P.box(L.PLASTER, 0, y, 0, w + 0.07, 0.14, w + 0.07, band, { bevel: 0.02, dirt: 0 }); };
const legs = (P, y0, y1, w, r, tint, o = {}) => { const e = w - r, h = y1 - y0; for (const a of [-1, 1]) for (const b of [-1, 1]) { P.box(L.PAINT, a * e, y0, b * e, r * 2, h, r * 2, tint, { bevel: 0.01, dirt: 0 }); P.colBox(a * e, y0, b * e, r * 2, h, r * 2, SURF.METAL); } const D = P.det(), n = Math.max(1, Math.round(h / (w * 2.2))), s = h / n; for (let i = 0; i < n; i++) for (const a of [-1, 1]) { const y = y0 + i * s, f = i % 2 ? 1 : -1; D.tube(L.PAINT, [v3(a * e, y + 0.05, -f * e), v3(a * e, y + s - 0.05, f * e)], r * 0.55, o.brace ?? tint, { seg: 5, dirt: 0 }); D.tube(L.PAINT, [v3(-f * e, y + 0.05, a * e), v3(f * e, y + s - 0.05, a * e)], r * 0.55, o.brace ?? tint, { seg: 5, dirt: 0 }); } };
const planks = (P, y, w, kind, tints, o = {}) => { const n = Math.max(4, Math.round(w * 2 / 0.27)), s = w * 2 / n; for (let i = 0; i < n; i++) P.box(L.PAINT, 0, y - 0.06, -w + (i + 0.5) * s, w * 2, 0.06, s - 0.016, tints[i % tints.length], { bevel: 0.008, vary: 0.06, dirt: 0 }); P.box(L.PAINT, 0, y - 0.17, 0, w * 2 + 0.04, 0.1, w * 2 + 0.04, TRIM[kind], { bevel: 0.02, dirt: 0 }); P.colBox(0, y - 0.3, 0, w * 2, 0.3, w * 2, o.surf ?? SURF.WOOD); };
const scaffold = (P, y, w, foot, kind) => { planks(P, y, w, kind, [0xf3dfc0, 0xfaeed8, 0xe2c69c]); legs(P, foot, y - 0.17, w, 0.04, 0xc0603c, { brace: 0xf6e6cc }); };

// one way to stand a stone per level: (pen at the middle of the stone, top, half width, foot, kind, number)
const STAND = {
  golden(P, y, w, foot, kind, i) { shaft(P, L.BRICK, foot, y - 0.17, w * 1.62, [0xffe2c4, 0xffcfa6, 0xfff0d8][i % 3], 0xf8ead0); tread(P, y, w, kind, { top: 0xfbf0da }); if (kind === 'relic') { K.rug(P, 0, y, 0, w * 1.5, w * 1.5, 0); K.clayPot(P, -w + 0.24, y, -w + 0.24); } },
  domes(P, y, w, foot, kind, i) { P.cyl(L.PLASTER, 0, foot, 0, w * 0.86, y - 0.17 - foot, 0xefd3a0, { seg: 14, dirt: 0.3 }); P.colBox(0, foot, 0, w * 1.4, y - 0.17 - foot, w * 1.4, SURF.STONE); P.cyl(L.IZNIK, 0, y - 0.86, 0, w * 0.89, 0.5, C.turq, { seg: 14, dirt: 0 }); tread(P, y, w, kind, { layer: L.LEAD, top: 0xb9d3b4 }); },
  market(P, y, w, foot, kind, i) { planks(P, y, w, kind, [0x8a4f2a, 0xa9683a]); K.rug(P, 0, y, 0, w * 1.7, w * 1.5, 0); legs(P, foot, y - 0.17, w, 0.05, 0x6b3b22, { brace: 0xb98a4a }); for (const s of [-1, 1]) P.det().box(L.KILIM, 0, y - 0.72, s * (w + 0.015), w * 1.5, 0.55, 0.02, [0xffa37e, 0xffd27a, 0x9fe6dc][i % 3], { bevel: 0, dirt: 0 }); },
  tower: (P, y, w, foot, kind) => scaffold(P, y, w, foot, kind),
  harbour(P, y, w, foot, kind, i) { planks(P, y, w, kind, [[0xecb588, 0xb8744a], [0xfff6e2, 0xe0a126], [0xe2a07c, 0xfff6e2]][i % 3]); const e = w - 0.12; for (const a of [-1, 1]) for (const b of [-1, 1]) { P.cyl(L.PAINT, a * e, foot, b * e, 0.11, y - 0.12 - foot, 0x8e5a34, { seg: 9 }); P.colBox(a * e, foot, b * e, 0.2, y - 0.15 - foot, 0.2, SURF.WOOD); } if (y - foot > 2.4) for (const s of [-1, 1]) { P.det().tube(L.PAINT, [v3(-e, Math.max(foot, 0) + 0.5, s * e), v3(e, y - 0.5, s * e)], 0.05, C.white, { seg: 6, dirt: 0 }); } if (kind === 'relic') K.crate(P, -w + 0.3, y, -w + 0.3, 0.5, 0.3, 0.4, 0, { tint: 0x1fd6d2 }); },
  night(P, y, w, foot, kind, i) { shaft(P, L.BRICK, foot, y - 0.17, w * 1.62, [0xb98cf0, 0x8f9cf4, 0xe07ab0][i % 3], 0xdde6ff); tread(P, y, w, kind); if (kind === 'relic') K.rug(P, 0, y, 0, w * 1.5, w * 1.5, 0); },
  snow(P, y, w, foot, kind, i, X) { shaft(P, L.BRICK, foot, y - 0.2, w * 1.6, [0xff4f93, 0x3f9cf0, 0x9c84f0][i % 3], X.LEMON); P.box(L.PAINT, 0, y - 0.36, 0, w * 2 + 0.1, 0.12, w * 2 + 0.1, TRIM[kind], { bevel: 0.02, dirt: 0 }); X.cap(P, 0, y, 0, w * 2, w * 2, { t: 0.24 }); },
  tram(P, y, w, foot, kind, i) { const c = [C.tulip, C.cobalt, C.violet, 0x176a86][i % 4]; P.box(L.PAINT, 0, foot, 0, w * 1.8, y - 0.17 - foot, w * 1.8, c, { bevel: 0.03, dirt: 0 }); P.colBox(0, foot, 0, w * 1.8, y - 0.17 - foot, w * 1.8, SURF.METAL); P.box(L.PAINT, 0, foot, 0, w * 1.9, 0.3, w * 1.9, 0x11173f, { bevel: 0, dirt: 0 }); const D = P.det(); for (let k = 0; k < 4; k++) { const Q = D.sub(0, 0, 0, k * Math.PI / 2); for (let j = 0; j < 5; j++) Q.box(L.PAINT, (j - 2) * w * 0.34, y - 0.62, w * 0.93, w * 0.34, 0.42, 0.05, j % 2 ? C.white : c, { bevel: 0, dirt: 0, rx: 0.25 }); if (y - foot < 4) Q.box(L.PAINT, 0, foot + 0.7, w * 0.905, w * 1.2, 1.2, 0.02, C.white, { bevel: 0, dirt: 0 }); } tread(P, y, w, kind); },
  balloons(P, y, w, foot, kind, i, X) { X.hat(P, 0, y, 0, w * 1.08, w * 1.08, foot - 1, { h: 0.6, wob: 0.05 }); },
  dream(P, y, w, foot, kind, i, X) { X.pad(P, 0, y, 0, w * 2, w * 2, { pal: (i * 3 + (kind === 'fast' ? 1 : 0)) % 8, trim: TRIM[kind] }); if (kind !== 'fast') X.drips(P, 0, y - 0.3, 0, w * 1.8, w * 1.8, 0.7, C.white, i % 4); },
  bigred(P, y, w, foot, kind, i) { P.box(L.PAINT, 0, foot, 0, w * 0.7, y - 0.3 - foot, w * 0.7, 0x31415f, { bevel: 0.03, dirt: 0 }); P.colBox(0, foot, 0, w * 0.7, y - 0.3 - foot, w * 0.7, SURF.METAL); P.box(L.PAINT, 0, foot, 0, w * 1.5, 0.25, w * 1.5, 0x0c1240, { bevel: 0.02, dirt: 0 }); P.box(L.PAINT, 0, y - 0.34, 0, w * 1.5, 0.18, w * 1.5, 0x0c1240, { bevel: 0.02, dirt: 0 }); for (let k = 0; k < 4; k++) P.det().sub(0, 0, 0, k * Math.PI / 2).box(L.PAINT, 0, foot + 0.6 + k * 0.4, w * 0.36, w * 0.4, 0.2, 0.02, k % 2 ? C.white : TRIM[kind], { bevel: 0, dirt: 0 }); tread(P, y, w, kind, { surf: SURF.METAL, layer: L.PAINT }); },
};
const EXTRA = { snow: () => import('./levels/snow-kit.js'), balloons: () => import('./levels/balloons-kit.js'), dream: () => import('./levels/dream-kit.js') };

// ---------- building ----------
const yawTo = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
function lay(course, id, kind, S, X) {
  const pen = m => { if (!course.chunks) { const s = section('spur ' + kind, course.collider); course.sections.push(s); return new Pen(s, m, 7070); } const f = course.chunks[0], s = { ...f, name: 'spur ' + kind, vis: new f.vis.constructor('spur'), two: new f.vis.constructor('spur.c'), covers: [], chips: [], pans: [], collider: course.collider, hang: null }; s.det = s.soft = s.farRoof = s.vis; course.chunks.push(s); return new Pen(s, m, 7070); };
  const R = pen(new THREE.Matrix4()); R.out = course; const P = S.at.map(q => v3(q[0], q[1], q[2])), A = v3(...S.a), Z = v3(...S.z), all = [A, ...P, Z], H = P.map((_, i) => i === S.relic ? HALF.relic : HALF[kind]), hops = [];
  P.forEach((p, i) => { const foot = S.at[i][3] ?? p.y - 0.4, yaw = yawTo(all[i], all[i + 2]); STAND[id](R.sub(p.x, 0, p.z, yaw), p.y, H[i], foot, i === S.relic ? 'relic' : kind, i, X); });
  // the hops, written like those of the main route: from the edge of one stone to just past the edge of the next
  for (let i = 0; i < all.length - 1; i++) { const a = all[i], b = all[i + 1], d = v3().copy(b).sub(a).setY(0), l = d.length(); d.divideScalar(l); const h0 = i ? H[i - 1] - 0.12 : 0, h1 = i < P.length ? H[i] - 0.3 : -0.55, p = a.clone().addScaledVector(d, h0), q = b.clone().addScaledVector(d, -h1), gap = l - (i ? H[i - 1] : 0) - (i < P.length ? H[i] : 0); if (i === P.length) q.y = b.y; hops.push({ name: `${kind} ${i + 1}`, kind: gap > 2.7 ? 'run' : 'hop', a: p, b: q }); }
  const spur = { kind, from: S.from, to: S.to, stones: P, half: H, hops };
  if (S.relic !== undefined) { // the relic stands at the back of its stone, away from the line the cat runs
    const i = S.relic, p = P[i], u = v3().copy(all[i + 2]).sub(all[i]).setY(0).normalize(), n = v3(-u.z, 0, u.x), m = v3().copy(A).add(Z).multiplyScalar(0.5).sub(p); if (n.dot(m) > 0) n.negate(); const c = p.clone().addScaledVector(n, 0.62), Q = R.sub(c.x, 0, c.z, yawTo(all[i], all[i + 2]));
    Q.box(L.PLASTER, 0, p.y, 0, 0.62, 0.08, 0.62, C.white, { bevel: 0.02, dirt: 0 }); Q.box(L.PAINT, 0, p.y + 0.08, 0, 0.5, 0.2, 0.5, C.cobalt, { bevel: 0.015, dirt: 0 }); Q.box(L.PLASTER, 0, p.y + 0.28, 0, 0.56, 0.05, 0.56, C.white, { bevel: 0.015, dirt: 0 }); Q.colBox(0, p.y, 0, 0.56, 0.33, 0.56, SURF.STONE);
    course.relic = { pos: v3(c.x, p.y + 0.33, c.z), yaw: Math.atan2(-n.x, -n.z) }; }
  return spur;
}
export function addRoutes(course, id, X) { const S = SPURS[id]; course.spurs = []; if (!S || globalThis.NOROUTES) return course; for (const kind of ['secret', 'fast']) if (S[kind]) course.spurs.push(lay(course, id, kind, S[kind], X)); return course; }
// wraps the build function of a level once
export async function withRoutes(id, v) { if (!SPURS[id] || v.routed) return v; const X = EXTRA[id] ? await EXTRA[id]() : null, build = v.build; v.build = function (...a) { return addRoutes(build.apply(this, a), id, X); }; v.routed = true; return v; }
