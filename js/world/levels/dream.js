// Level 3, The Ninth Life. The cat's last dream: the city has come apart over a sea of milk.
// This file holds the route and everything solid. js/world/levels/dream-kit.js builds the pieces, dream-look.js paints them, dream-scene.js moves the scenery.
import * as THREE from 'three';
import { Pen, Batch, Collider, SURF, L, v3, lerp, smooth } from '../util.js';
import * as K from '../kit.js';
import { gable, tripPlatform } from '../course.js';
import * as D from './dream-kit.js';
import { PAT, PAT2, PALS, code } from './dream-look.js';
import { createDream } from './dream-scene.js';
const PI = Math.PI, W = 0xffffff;
export const SUN = new THREE.Vector3(-0.62, 0.70, -0.36).normalize();

export function buildDream() {
  const collider = new Collider(), chunks = [], frames = {}, out = { sections: [], chunks, frames, collider, tripCollider: new Collider(), cloths: [], lights: [], ropes: [], bars: [], gadgets: [], movers: [], gold: [], checkpoints: [], catnip: [], fish: [], props: [], trip: [], birds: [], hops: [], obb: [], windowsLit: [], marks: {} };
  const place = (name, prev, dx, dz, yaw) => { const p = prev ? v3(dx, 0, dz).applyMatrix4(prev.m) : v3(dx, 0, dz), m = new THREE.Matrix4().makeRotationY(yaw).setPosition(p.x, 0, p.z); const S = { name, vis: new Batch(name), two: new Batch(name + '.c'), covers: [], chips: [], pans: [], collider }; S.det = S.soft = S.farRoof = S.vis; chunks.push(S); const P = new Pen(S, m, 91 + chunks.length * 137); frames[name] = P; return P; };
  const cp = (P, x, y, z, name, radius = 1.6) => out.checkpoints.push({ pos: P.at(x, y, z), yaw: P.yaw(), radius, name });
  const fish = (P, x, y, z, o = {}) => out.fish.push({ pos: P.at(x, y, z), ...o });
  // m / ma: the hop lands on / leaves a moving piece, that end is in the piece's own frame. A, B: where both ends are in the world when the piece rests
  const hop = (P, name, kind, a, b, Q = P, o = {}) => { const e = (R, p, n) => n ? v3(...p) : R.at(...p), w = (p, n) => n ? p.clone().applyMatrix4(out.movers.find(m => m.name === n).rest) : p, h = { name, kind, a: e(P, a, o.ma), b: e(Q, b, o.m), ...o }; h.A = w(h.a, o.ma); h.B = w(h.b, o.m); out.hops.push(h); };
  const gad = (type, o) => out.gadgets.push({ type, ...o }) - 1, V = (P, x, y, z) => P.at(x, y, z);
  // a piece of floor with its own mind. Top at y = 0 in its own frame; f(t, o) fills o.x/y/z (metres, in P's frame) and o.a (turn)
  const mover = (P, name, x, y, z, [w, h, d, dz = 0], f, draw, surf = SURF.STONE) => { const g = new THREE.BoxGeometry(w, h, d).translate(0, -h / 2, dz); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const p0 = P.at(x, y, z), yaw = P.yaw(), c = Math.cos(yaw), s = Math.sin(yaw), o = { x: 0, y: 0, z: 0, a: 0 }, S = { name, vis: new Batch(name), two: new Batch(name + '.c'), covers: [], chips: [], pans: [], collider: new Collider() }; S.det = S.soft = S.farRoof = S.vis; if (draw) draw(new Pen(S, new THREE.Matrix4(), 7));
    out.movers.push({ name, geo: g, surf, sec: S, vis: new THREE.Group(), rest: new THREE.Matrix4().makeRotationY(yaw).setPosition(p0), at(t, p, q) { f(t, o); p.set(p0.x + o.x * c + o.z * s, p0.y + o.y, p0.z - o.x * s + o.z * c); const a = (yaw + o.a) / 2; q.set(0, Math.sin(a), 0, Math.cos(a)); } }); };
  const prop = (P, kind, x, y, z, ry = 0) => out.props.push({ kind, pos: P.at(x, y, z), yaw: P.yaw() + ry, sec: P.w.name });
  const two = P => { const q = Object.create(P); q.vis = P.w.two; return q; };                                                  // draws with the creature / milk / piano material
  const real = (P, pal, f) => { const b = P.vis, v0 = b.verts; f(); const c = Math.floor(code(PAT.REAL, pal) * 255); for (let i = v0; i < b.verts; i++) b.c.a[i * 4 + 3] = c; };   // plain kit parts keep their photographic look

  // ================= 1 UNMOORED: a roof that has let go of its street =================
  const A = place('Unmoored', null, 0, 0, 0); { const P = A, y = 40;
    D.pad(P, 0, y, -1.8, 5.8, 7.6, { pal: PALS.bone, sideTint: 0xb3bad8 }); D.house(P, 0, y - 0.34, -1.8, 5.5, 7.3, { floors: 2, tint: 0xf0a898, pal: PALS.rose, root: 5 }); D.drips(P, 0, y - 0.045, -1.8, 5.82, 7.62, 0.75, 0xf2eeff, PALS.rose);
    real(P, 0, () => { K.chimney(P, -2.2, y, 0.9, 0.62, 0.62, 1.5, { brick: 1 }); K.chimney(P, 2.3, y, -4.4, 0.5, 0.5, 1.1, {}); K.stringLights(P, v3(-2.2, y + 1.55, 0.9), v3(2.3, y + 1.45, -4.4), 0.55, 14, out.lights); });
    prop(P, 'ball', 2.3, y, 0.9); prop(P, 'teapot', -2.2, y, -0.6); prop(P, 'ball', 1.5, y, -2.6); prop(P, 'ball', -2.35, y, -3.9);
    cp(P, 0, y, -0.4, 'Unmoored', 2); fish(P, 0.1, y + 0.35, -2.9); fish(P, 0.35, y + 1.05, -6.6, { air: true });
    hop(P, 'first gap', 'hop', [0.3, y, -5.4], [0.4, 39.95, -7.7]);
    let ry = 0; const v0 = P.vis.verts; real(P, 0, () => { ry = gable(P, 0.4, -7.4, -12.6, 38.93, 1.7, 0.46, { tint: 0xe8a0a0 }); }); P.tube(L.PLAIN, [v3(0.4, 39.965, -7.45), v3(0.4, 39.965, -12.55)], 0.03, 0xf0f4ff, { seg: 6, dirt: code(PAT.TRIM, 0) }); D.house(P, 0.4, 38.9, -10, 3.2, 5.0, { floors: 2, tint: 0x9fd0c8, pal: PALS.mint, root: 4 }); out.marks.ridge = ry;
    hop(P, 'crooked ridge', 'balance', [0.4, 39.95, -7.7], [0.4, 39.95, -12.3]); fish(P, 0.4, 40.3, -9.2); fish(P, 0.4, 40.3, -11.0);
    // the first piece that breathes: big, slow and forgiving
    mover(P, 'chimney', 1.1, 40.3, -15.45, [2.5, 3, 2.4], (t, o) => { o.y = 0.26 * Math.sin(t * 1.35); }, Q => { D.pad(Q, 0, 0, 0, 2.5, 2.4, { pal: PALS.ember }); for (let i = 0; i < 4; i++) Q.box(L.BRICK, 0, -0.34 - 1.5 * (i + 1), 0, 2.3 - i * 0.34, 1.47, 2.2 - i * 0.34, 0xb2bbdf, { bevel: 0.05, seg: 0.5, ry: i * 0.10 }); D.root(Q, 0, -6.3, 0, 1.2, 1.1, 3, { tint: 0xe0988a }); });
    hop(P, 'chimney stack', 'run', [0.4, 39.95, -12.35], [0, 0, 0.35], P, { m: 'chimney' }); out.gold.push(P.at(2.3, y + 1.52, -4.4));
  }
  // ================= 2 THE FOLDED HOUSE: stairs that forgot which way is down =================
  const B = place('The Folded House', A, 0.6, -19.3, 0.22); { const P = B, y = 40.2, t = 42.2, u = 41.8;
    hop(A, 'into the fold', 'run', [0, 0, -1.05], [0, y, -0.6], P, { ma: 'chimney', reach: 3.9 });
    D.pad(P, 0, y, -2.5, 5.6, 5.0, { pal: PALS.violet, sideTint: 0xc8b0f0 }); D.house(P, 0, y - 0.34, -2.5, 5.3, 4.7, { floors: 1, tint: 0xb8a0f0, pal: PALS.violet, root: 4 }); D.drips(P, 0, y - 0.045, -2.5, 5.62, 5.02, 0.6, 0xf2eeff, PALS.violet);
    cp(P, 0, y, -1.6, 'The Folded House'); fish(P, -1.8, y + 0.35, -2.6); fish(P, 1.8, y + 0.35, -2.6); prop(P, 'ball', -2.3, y, -4.4); prop(P, 'ball', 2.35, y, -4.4); prop(P, 'book', 2.2, y, -0.7, 0.4);
    hop(P, 'melting wall', 'climb', [0, y, -4.55], [0, t, -5.6]);
    D.pad(P, 0, t, -7.0, 4.6, 4.0, { pal: PALS.violet, h: 0.34 }); P.colBox(0, y - 0.3, -7.0, 4.6, 2.1, 4.0, SURF.STONE); // the wall itself: enamel that runs down it
    for (const [cx, cz, ry, l, pal] of [[0, -5.0, 0, 4.6, PALS.coral], [2.3, -7, PI / 2, 4, PALS.violet], [-2.3, -7, -PI / 2, 4, PALS.violet], [0, -9, PI, 4.6, PALS.violet]]) { const Q = P.sub(cx, 0, cz, ry); Q.quad(L.PLAIN, v3(-l / 2, y - 0.34, 0), v3(l / 2, y - 0.34, 0), v3(l / 2, t - 0.05, 0), v3(-l / 2, t - 0.05, 0), W, { uv: [-l / 2.4, 0, l / 2.4, 2.1 / 1.2], n1: 4, n2: 3, dirt: code(cz === -5 ? PAT.FLOW : PAT.WAVES, pal) }); } D.drip(P, v3(-2.3, t - 0.04, -4.99), v3(2.3, t - 0.04, -4.99), 1.7, 0xff7f9c, PALS.coral); D.house(P, 0, y - 0.34, -7.0, 4.5, 3.9, { floors: 1, tint: 0xd890c8, pal: PALS.rose, root: 5 });
    fish(P, 1.15, 42.95, -10.8, { air: true });
    hop(P, 'along the wallpaper', 'run', [1.15, t, -8.75], [1.15, u, -12.95]);
    { const x = 1.62, z = -10.9, l = 4.6; P.box(L.PLASTER, x + 0.12, 40.7, z, 0.22, 3.9, l, 0xe8c8f0, { bevel: 0.04, dirt: code(PAT.REAL), col: SURF.STONE }); const Q = P.sub(x, 0, z, -PI / 2); Q.quad(L.PLAIN, v3(-l / 2 + 0.05, 40.75, 0), v3(l / 2 - 0.05, 40.75, 0), v3(l / 2 - 0.05, 44.55, 0), v3(-l / 2 + 0.05, 44.55, 0), W, { uv: [-l / 2.4, 0, l / 2.4, 3.2], n1: 3, n2: 3, dirt: code(PAT.HEADS, PALS.wine) }); D.drip(P, v3(x + 0.005, 44.57, z + l / 2), v3(x + 0.005, 44.57, z - l / 2), 0.7, 0xf2eeff, 0); D.root(P, x + 0.12, 40.72, z, 0.3, l, 2.2, { tint: 0xe0b8e8 }); P.box(L.PLAIN, x + 0.12, 44.56, z, 0.34, 0.09, l + 0.12, 0xf2eeff, { bevel: 0.02, dirt: code(PAT.TRIM) }); }
    D.pad(P, 0, u, -14.3, 4.6, 3.4, { pal: PALS.violet }); D.house(P, 0, u - 0.34, -14.3, 4.4, 3.2, { floors: 2, tint: 0xa8b8f0, pal: PALS.night, root: 4 }); D.drips(P, 0, u - 0.045, -14.3, 4.62, 3.42, 0.6, 0xf2eeff, PALS.violet); prop(P, 'teapot', -1.9, u, -13.1); prop(P, 'can', -1.9, u, -15.3);
  }
  // ================= 3 SARDINE STREET =================
  const C = place('Sardine Street', B, 0.3, -18.9, -0.10); { const P = C;
    hop(B, 'first tin', 'run', [0, 41.8, -15.75], [0, 41.6, -0.9], P); cp(P, 0, 41.6, -0.95, 'Sardine Street');
    D.tin(P, 0, 41.6, -3.7, 2.6, 7.4, {}); D.lidBand(P, 0, 41.6, -3.9, 2.6, 1.7, 0.22); D.tin(P, 0.05, 41.6 + 0.265 + 1.17 + 0.54, -3.9, 1.5, 2.2, { shut: true, ry: PI / 2 + 0.08, tint: 0x3fb8b0, top: PAT.HEADS }); P.colBox(0, 41.6 + 0.265, -3.9, 2.0, 0.6, 1.2, SURF.METAL);
    hop(P, 'under the lid', 'slide', [0, 41.6, -2.3], [0, 41.6, -5.6]); fish(P, 0, 41.72, -3.9);
    gad('cuke', { pos: V(P, 0, 41.6, -6.55), to: V(P, 0.3, 41.2, -12.1), h: 1.5 }); hop(P, 'second tin', 'cuke', [0, 41.6, -5.7], [0.3, 41.2, -12.1]); D.tin(P, 0.3, 41.2, -12.8, 2.6, 5.0, { tint: 0xa5a92f, pal: PALS.ember }); for (const [z, h] of [[-8.3, 1.45], [-9.4, 1.62], [-10.5, 1.4]]) fish(P, 0.15, 41.6 + h, z, { air: true }); fish(P, 0.3, 41.55, -13.4);
    hop(P, 'onto the bones', 'hop', [0.3, 41.2, -15.05], [0.3, 41.15, -16.9]); real(P, 0, () => tripPlatform(P.sub(0.3, 41.15, -18.9), { kind: 'bone' })); hop(P, 'fishbone', 'walk', [0.3, 41.15, -16.9], [0.3, 41.15, -21.9]); fish(P, 0.3, 41.5, -18.4); fish(P, 0.3, 41.5, -20.2);
  }
  // ================= 4 LIBRARY OF NAPS =================
  const N = place('Library of Naps', C, -0.2, -24.6, 0.15); { const P = N, a = 41.1, b = 41.65, c = 41.7, d = 44.0;
    hop(C, 'library card', 'run', [0.3, 41.15, -22.0], [0, a, -0.7], P); cp(P, 0, a, -1.5, 'Library of Naps');
    D.book(P, 0, a, -1.7, 3.2, 0.5, 3.4, 0, D.COVERS[0], { pal: PALS.gold }); D.pile(P, 0, a - 0.505, -1.7, 3.0, 3.1, 9, {}); prop(P, 'book', -1.2, a, -0.8, 0.3); prop(P, 'tea', 1.2, a, -1.0) ;
    hop(P, 'up a shelf', 'hop', [0, a, -3.1], [0, b, -4.85]); D.book(P, 0, b, -5.475, 3.2, 0.5, 2.75, 0, D.COVERS[1], { pal: PALS.gold }); D.book(P, 0, b, -8.2, 3.2, 0.5, 2.7, 0, D.COVERS[3], { pal: PALS.gold }); D.pile(P, 0, b - 0.505, -6.8, 3.0, 5.2, 10, {});
    { const z = -6.85; for (const s of [-1, 1]) D.book(P, s * 1.52, b + 0.22, z, 0.62, 0.215, 1.5, 0, D.COVERS[s > 0 ? 4 : 6], {}); D.book(P, 0, b + 0.72, z, 3.8, 0.498, 1.55, 0, D.COVERS[2], {}); D.book(P, -0.1, b + 1.15, z, 2.9, 0.42, 1.5, 0.06, D.COVERS[5], {}); D.book(P, 0.1, b + 1.52, z, 1.9, 0.36, 0.72, -0.04, D.COVERS[7], {}); hop(P, 'between the lines', 'slide', [0, b, -5.7], [0, b, -8.3]); fish(P, 0, b + 0.12, z); }
    hop(P, 'first ribbon', 'swing', [0, b, -9.35], [0, c, -14.4]); D.bar(P, 0, b + 0.92, -11.2, 0.95, out, { tint: 0xe03a6a }); fish(P, 0, b + 0.55, -12.6, { air: true });
    D.book(P, 0, c, -15.4, 3.0, 0.5, 3.2, 0, D.COVERS[6], { pal: PALS.gold }); D.pile(P, 0, c - 0.505, -15.4, 2.8, 2.9, 8, {}); 
    gad('wind', { pos: V(P, 0, c, -16.2), r: 0.95, h: 5.6, up: 5 }); out.marks.wind = P.at(0, c, -16.2); hop(P, 'turning pages', 'wind', [0, c, -14.9], [0, d, -19.9]); for (const h of [1.2, 2.3, 3.4]) fish(P, 0, c + h, -16.2, { air: true });
    D.book(P, 0, d, -20.6, 3.0, 0.5, 3.4, 0, D.COVERS[4], { pal: PALS.gold }); D.pile(P, 0, d - 0.505, -20.6, 2.8, 3.1, 13, {}); out.gold.push(P.at(0, b + 1.92, -6.85));
  }
  // ================= 5 yarn: threads to ride =================
  const Y = place('Loose Ends', N, 0, -22.25, 0.02); { const P = Y, y0 = 44.0, y1 = 39.45, m = 38.3, y2 = 38.9, y3 = 36.6;
    const z1 = -14.2, z2 = z1 - 4.0, z3 = z2 - 3.0; hop(P, 'red thread', 'grind', [0, y0 + 0.02, -0.05], [0, y1, z1]); D.thread(P, v3(0, y0 + 0.03, 0.05), v3(0, y1 + 0.03, z1), 0xe8324a, out); D.needle(P, 0, y0, 0.42, 0xd1dcff, 0.06); for (const t of [0.4, 0.75]) fish(P, 0, lerp(y0, y1, t) + 0.45, lerp(0, z1, t), { air: true });
    D.yarnBall(P, 0, y1, z1, 3.0, 0xff9aa8, { pal: PALS.wool }); hop(P, 'pincushion', 'drop', [0, 39.33, z1 - 0.85], [0, m, z1 - 3.7]);
    D.disc(P, 0, m, z2, 1.55, 0.7, PAT.TOP, PALS.wool, { surf: SURF.CLOTH, trim: 0xd1d73c }); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + 0.3; const x = Math.cos(a) * 1.38, z = z2 + Math.sin(a) * 1.38; if (Math.abs(x) < 0.9) continue; P.tube(L.PAINT, [v3(x, m, z), v3(x * 1.12, m + 0.42, z2 + (z - z2) * 1.12)], 0.012, 0xebf0ff, { seg: 6, dirt: code(PAT.TRIM) }); P.geo(new THREE.SphereGeometry(0.06, 12, 8), new THREE.Matrix4().makeTranslation(x * 1.12, m + 0.45, z2 + (z - z2) * 1.12), L.PAINT, D.DOORS[i % 7], { dirt: code(PAT.TRIM) }); }
    hop(P, 'second ball', 'bounce', [0, m, z2 - 0.8], [0, 38.87, z3 + 0.25]); D.yarnBall(P, 0, y2, z3, 2.2, 0x9ae8dc, { pal: PALS.mint }); fish(P, 0, m + 1.3, z2, { air: true });
    hop(P, 'blue thread', 'grind', [0, y2, z3 - 0.1], [0, y3, z3 - 13.2]); D.thread(P, v3(0, y2 + 0.03, z3 + 0.1), v3(0, y3 + 0.03, z3 - 13.2), 0x2ab8c8, out); D.needle(P, 0, y2 - 0.03, z3 + 0.42, 0xd8f0ff, -0.05); for (const t of [0.35, 0.7]) fish(P, 0, lerp(y2, y3, t) + 0.45, z3 - 13.2 * t, { air: true }); out.marks.yarn = [P.at(0, y1 - 3, z1), P.at(0, y2 - 2.2, z3)];
  }
  let pig;
  // ================= 6 MILK MOON =================
  const M = place('Milk Moon', Y, 0, -33.8, -0.12); { const P = M, r = 36.6, m = 36.25, k = 36.36, cz = -7.6, R = 6.7; // bowl centre and radius
    { const prof = [[0.9, -3.6], [1.8, -3.55], [2.0, -3.2], [2.1, -2.9], [4.0, -2.3], [5.6, -1.2], [6.5, -0.1], [R + 0.05, 0.16], [R + 0.02, 0.24], [R - 0.12, 0.2], [R - 0.2, -0.02]].map(([a, b]) => [a, b]); P.lathe(L.PLAIN, 0, m, cz, prof, 0xf8f6ff, { seg: 64, dirt: code(PAT.FLOW, PALS.milk) }); P.lathe(L.PAINT, 0, m, cz, [[R + 0.06, 0.15], [R + 0.03, 0.25], [R - 0.13, 0.21]], 0xd1d73c, { seg: 64, dirt: code(PAT.TRIM) });
      const g = new THREE.CylinderGeometry(R + 0.02, 2.4, 3.2, 40, 1, false), mm = new THREE.Matrix4().multiplyMatrices(P.m, new THREE.Matrix4().makeTranslation(0, m - 1.6, cz)); P.collide.geo(g, mm, SURF.CLOTH); }
    { const T = two(P), b = T.batch(), n = 64, rs = [0.02, 0.8, 1.6, 2.4, 3.2, 4.0, 4.8, 5.6, R - 0.16], id = rs.map(q => { const a = []; for (let i = 0; i <= n; i++) { const t = i / n * PI * 2, x = Math.cos(t) * q, z = -Math.sin(t) * q, p = P.at(x, m + 0.004, cz + z); a.push(b.vert(p.x, p.y, p.z, 0, 1, 0, x, z, L.PLAIN, 255, 255, 255, code(PAT2.MILK, PALS.milk) * 255)); } return a; }); for (let j = 0; j < rs.length - 1; j++) for (let i = 0; i < n; i++) { b.tri(id[j][i], id[j + 1][i], id[j + 1][i + 1]); b.tri(id[j][i], id[j + 1][i + 1], id[j][i + 1]); } }
    D.disc(P, 0, r, -1.15, 1.35, 0.28, PAT.TOP, PALS.ember, { tint: 0xffb8e8, trim: 0xebf0ff, surf: SURF.STONE }); D.disc(P, 0, k, cz, 2.2, 0.3, PAT.TOP, PALS.wine, { tint: 0xffb8e8, trim: 0xebf0ff, surf: SURF.STONE });
    cp(P, 0, k, cz + 0.9, 'Milk Moon', 1.9); fish(P, 0, m + 1.0, -3.9, { air: true }); out.gold.push(P.at(3.9, m + 1.2, cz + 0.4));
    hop(P, 'dunk', 'drop', [0, r, -2.2], [0, m, -4.0]); hop(P, 'milk bounce', 'bounce', [0, m, -4.0], [0, k, -6.0]); const via = [[0.1, 0.72, -12.0], [-0.1, 0.95, -14.5], [0, 1.02, -17.0]].map(([x, h, z], i) => gad('pigeon', { pos: V(P, x, k + h, z), move: [0.22 * (i % 2 ? -1 : 1), 0, 0], period: 3.4 })); pig = { P, a: [0, k, -9.6], via }; out.marks.bowl = P.at(0, m, cz); out.marks.bowlYaw = -0.12;
  }
  // ================= 7 NINE DOORS: something behind you is switched on =================
  const E = place('Nine Doors', M, 0, -18.7, 0.16); { const P = E, a = 36.55, b = 36.35, c = 35.95, d = 33.85, e = 33.65, w = 2.6;
    const run = (y, z0, z1, pal, pat) => { const zc = (z0 + z1) / 2, l = z0 - z1; D.pad(P, 0, y, zc, w, l, { pat, pal, sideTint: 0xe0a0a0, h: 0.4 }); D.drips(P, 0, y - 0.045, zc, w + 0.02, l + 0.02, 0.5, 0xf2eeff, pal); hungKeel(P, y - 0.4, zc, w * 0.8, l, pal); };
    const hungKeel = (P2, y, zc, w2, l, pal) => { P2.box(L.WOOD, 0, y - 0.18, zc, w2, 0.2, l - 0.5, 0x9098b6, { bevel: 0.04, dirt: code(PAT.REAL) }); for (let i = 0; i < 3; i++) D.root(P2, (i - 1) * 0.2, y - 0.16, zc + (i - 1) * l * 0.3, w2 * 0.7, l * 0.26, 1.3 + P2.r() * 1.6, { tint: 0xe0a8a0, pal: 0, rings: 5 }); };
    run(a, 0, -7, PALS.ember, PAT.FLOW); run(b, -10.2, -15.45, PALS.ember, PAT.FLOW); run(c, -18.5, -23.4, PALS.ember, PAT.FLOW); run(d, -34.0, -40.7, PALS.coral, PAT.FLOW); run(e, -43.55, -48.6, PALS.coral, PAT.FLOW);
    const shut = (y, z, tint) => { D.doorFrame(P, 0, y, z, w - 0.2, 2.9, tint, { pal: 6 }); P.box(L.PAINT, 0, y + 0.22, z, w - 0.2, 2.68, 0.62, tint, { bevel: 0.03, dirt: code(PAT.REAL), col: SURF.WOOD }); for (const s of [-1, 1]) { const Q = P.sub(0, 0, z + s * 0.315, s > 0 ? 0 : PI); Q.quad(L.PLAIN, v3(-0.86, y + 0.42, 0), v3(0.86, y + 0.42, 0), v3(0.86, y + 2.7, 0), v3(-0.86, y + 2.7, 0), W, { uv: [-0.72, 0, 0.72, 1.9], dirt: code(PAT.HEADS, PALS.ember) }); Q.geo(new THREE.SphereGeometry(0.09, 16, 10), new THREE.Matrix4().makeTranslation(1.02, y + 1.3, 0.1), L.PAINT, 0xd3d93d, { dirt: code(PAT.TRIM) }); } for (const s of [-1, 1]) P.box(L.PLAIN, 0, y + 0.205, z + s * 0.29, w - 0.26, 0.02, 0.03, 0xcfd43b, { dirt: code(PAT.GLOW), bevel: 0.004 }); };
    hop(M, 'over the milk', 'pigeon', pig.a, [0, a, -0.9], P, { via: pig.via }); cp(P, 0, a, -1.4, 'Nine Doors'); fish(P, 0, a + 0.35, -4.2); hop(P, 'first threshold', 'run', [0, a, -6.8], [0, b, -10.88]); fish(P, 0, b + 1.2, -8.8, { air: true });
    shut(b, -12.9, 0x1f8f8a); hop(P, 'under the green door', 'slide', [0, b, -11.9], [0, b, -14.0]); hop(P, 'second threshold', 'run', [0, b, -15.4], [0, c, -19.2]); fish(P, 0, b + 1.0, -17.2, { air: true }); gad('strip', { a: V(P, 0, e, -44.5), b: V(P, 0, e, -46.6), w: 1.0 }); fish(P, 0.6, c + 0.35, -21.4);
    hop(P, 'gold thread', 'grind', [0, c, -23.35], [0, d, -34.4]); D.thread(P, v3(0, c + 0.03, -23.25), v3(0, d + 0.03, -34.4), 0xc2c638, out); D.needle(P, 0, c, -22.95, 0xd1dcff, 0.05); for (const t of [0.3, 0.6]) fish(P, 0, lerp(c, d, t) + 0.45, lerp(-23.35, -34.4, t), { air: true });
    shut(d, -38.5, 0xc8387a); hop(P, 'under the pink door', 'slide', [0, d, -37.5], [0, d, -39.6]); hop(P, 'last threshold', 'run', [0, d, -40.4], [0, e, -44.15]); out.marks.doors = [P.at(0, 36, 1), P.at(0, 34, -50)];
  }
  // ================= 8 THE LONG PLAY =================
  const H = place('The Long Play', E, 0, -63.2, 0.02); { const P = H, y = 33.5, R = 5.6;
    gad('box', { pos: V(E, 0, 33.65, -47.5), to: V(P, 0, y, 3.4), h: 2.3 }); out.marks.yawn = E.at(0, 35.75, -53.6); out.marks.yawnYaw = E.yaw(); hop(E, 'needle drop', 'box', [0, 33.65, -45.4], [0, y, 3.4], P); { const g = new THREE.CylinderGeometry(R, R, 0.3, 40); P.collide.geo(g, new THREE.Matrix4().multiplyMatrices(P.m, new THREE.Matrix4().makeTranslation(0, y - 0.15, 0)), SURF.METAL); } out.marks.record = P.at(0, y, 0); out.marks.recordR = R;
    cp(P, 0, y, 3.4, 'The Long Play', 2); for (let i = 0; i < 5; i++) { const t = -0.6 + i * 0.55; fish(P, Math.sin(t) * -3.0, y + 0.35, Math.cos(t) * 3.0 - 0.6); }
    out.keys = []; let pz = -R - 1.1, py = y, prev = null; const key = (name, x, yy, z, white, f) => { const w = white ? 2.8 : 1.6; mover(P, name, x, yy, z, [w, 0.44, 1.78], f); out.keys.push({ pos: P.at(x, yy, z), yaw: P.yaw(), white, m: out.movers.at(-1) }); hop(P, name, 'hop', prev ? [0, 0, -0.6] : [0, y, -R + 0.4], [0, 0, 0.35], P, prev ? { ma: prev, m: name } : { m: name }); prev = name; };
    ['do', 're', 'mi', 'fa'].forEach((n, i) => { py = y + 0.12 + 0.17 * i; key(n, 0, py, pz, true, (t, o) => { o.y = 0.15 * Math.sin(t * 1.7 - i * 0.9); }); pz -= 2.35; }); fish(P, 0, y + 1.35, pz + 5.9, { air: true }); // a scale that will not lie still
    ['do sharp', 'fa sharp', 'la sharp'].forEach((n, i) => { py += 0.38; pz -= i ? 0.3 : 0.05; key(n, i % 2 ? 0.4 : -0.4, py, pz, false, (t, o) => { o.y = 0.10 * Math.sin(t * 1.5 + i * 2); o.x = 0.42 * Math.sin(t * 1.1 + i * 1.6); }); pz -= 2.35; });
    const HL = 6.3, g1 = { y: py + 0.2, z: pz + 0.3 - HL, r: 1.75 }; D.disc(P, 0, g1.y, g1.z, g1.r, 0.42, PAT.TOP, PALS.gold, { surf: SURF.METAL }); out.gears = [{ pos: P.at(0, g1.y, g1.z), r: g1.r }];
    mover(P, 'hand', 0, g1.y - 0.03, g1.z, [1.1, 0.2, HL - 1.72, (HL + 1.72) / 2], (t, o) => { o.a = 0.30 * Math.sin(t * 1.05); }, Q => { const l = HL - 1.72, z = (HL + 1.72) / 2; D.pad(Q, 0, 0, z, 1.1, l, { h: 0.2, pal: PALS.gold, trim: 0xe0d4ff }); for (const e of [-1, 1]) Q.tube(L.PAINT, [v3(e * 0.55, -0.12, 2.2), v3(e * 1.0, -0.14, 3.2), v3(e * 0.95, -0.14, 4.0), v3(e * 0.5, -0.12, 4.8)], 0.05, 0xd1d73c, { seg: 8, dirt: code(PAT.REAL, PALS.gold) }); }, SURF.METAL); // the long hand of a clock that cannot decide
    hop(P, 'clock hand', 'run', [0, 0, -0.65], [0, 0, HL - 0.7], P, { ma: prev, m: 'hand' }); hop(P, 'clockwork', 'walk', [0, 0, HL - 0.7], [0, g1.y, g1.z + 0.9], P, { ma: 'hand', reach: 9 }); const g2 = g1;
    out.last = { P, g: g2 };
  }
  // ================= 9 MARBLE MOON =================
  { const { P: Q, g } = out.last, P = place('Marble Moon', Q, 0, g.z - 7.2, 0.02), y0 = g.y - 0.05, y1 = y0 + 1.75; // a crescent to walk up, tail to nose
    hop(Q, 'second hand', 'swing', [0, g.y, g.z - 1.55], [0, y0 + 0.01, 0.15], P); D.bar(Q, 0, g.y + 0.92, g.z - 3.4, 0.95, out, { tint: 0xe03a6a }); fish(Q, 0, g.y + 0.5, g.z - 4.7, { air: true });
    const Rm = 8.5, A0 = -0.12, A1 = 1.62, cx = -Rm, n = 40, at = (t, s) => { const a = lerp(A0, A1, t), w = 0.75 + 1.25 * Math.sin(PI * (0.10 + 0.80 * t)) ** 1.2, rr = Rm + s * w * (s > 0 ? 1.0 : 0.62); return v3(cx + Math.cos(a) * rr, lerp(y0, y1, smooth(0, 1, t)), -Math.sin(a) * rr); };
    const rows = []; for (let j = 0; j <= n; j++) rows.push([-1, -0.5, 0, 0.5, 1].map(s => at(j / n, s))); // surface, lip, belly, collider
    { const b = P.batch(), put = (p, N, u, v, c, d) => { const w = p.clone().applyMatrix4(P.m), q = N.clone().transformDirection(P.m); return b.vert(w.x, w.y, w.z, q.x, q.y, q.z, u, v, L.STONE, c[0], c[1], c[2], d * 255); }; const ids = rows.map((r, j) => r.map((p, i) => put(p.clone().lerp(r[2], 0.05), v3(0, 1, 0), (i - 2) * 0.45 * TILEF, j / n * 15 * TILEF, [255, 255, 255], code(PAT.TOP, PALS.bone)))); for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const q = [ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]]; b.tri(q[0], q[1], q[2]); b.tri(q[0], q[2], q[3]); }
      const C2 = P.collide; for (let j = 0; j < n; j++) { const f = (p, d = 0) => { const w = p.clone(); w.y -= d; return w.applyMatrix4(P.m); }; const a = rows[j], c = rows[j + 1]; C2.quad(f(a[0]), f(a[4]), f(c[4]), f(c[0]), SURF.STONE); C2.quad(f(a[4]), f(a[4], 0.6), f(c[4], 0.6), f(c[4]), SURF.STONE); C2.quad(f(c[0]), f(c[0], 0.6), f(a[0], 0.6), f(a[0]), SURF.STONE); if (!j) C2.quad(f(a[0], 0.6), f(a[4], 0.6), f(a[4]), f(a[0]), SURF.STONE); if (j === n - 1) C2.quad(f(c[4], 0.6), f(c[0], 0.6), f(c[0]), f(c[4]), SURF.STONE); }
      const ring = t => u => { const a = u * PI * 2, c = Math.cos(a), s = Math.sin(a), e = at(t, -1), f = at(t, 1), m = e.clone().lerp(f, 0.5), h = e.distanceTo(f) / 2, x = f.clone().sub(e).normalize(); const p = m.addScaledVector(x, -c * h * (1 + (s < 0 ? 0 : 0))); p.y += s > 0 ? Math.min(0.012, s * 0.03) - 0.012 * (1 - s) : s * h * 1.15; return [p.x, p.y, p.z]; }; const rg = [], m = 36; for (let j = 0; j <= m; j++) rg.push(ring(j / m)); const cap = (t, k) => u => { const p = ring(t)(u), c = at(t, 0); return [lerp(c.x, p[0], k), Math.min(p[1], lerp(c.y - 0.2, p[1], k)), lerp(c.z, p[2], k)]; }; D.loft(P, L.STONE, [cap(0, 0.02), cap(0, 0.6), ...rg, cap(1, 0.6), cap(1, 0.02)], 26, 0xeff3ff, { dirt: code(PAT.TRIM, PALS.bone), flip: true }); }
    const E2 = at(0.94, 0), dir = at(1, 0).sub(at(0.96, 0)).setY(0).normalize(); cp(P, E2.x, y1, E2.z, 'Marble Moon', 1.6); out.goal = { pos: P.at(E2.x, y1, E2.z), radius: 1.1 }; for (const t of [0.25, 0.45, 0.65]) { const p = at(t, 0); fish(P, p.x, p.y + 0.35, p.z); }
    let pt = 0.02; const wn = ['tail of the moon', 'belly of the moon', 'nose to nose']; [0.34, 0.66, 0.94].forEach((t, i) => { const a = at(pt, 0), b = at(t, 0); hop(P, wn[i], 'walk', [a.x, a.y, a.z], [b.x, b.y, b.z]); pt = t; });
    const e = P.at(E2.x, y1, E2.z), f = dir.clone().transformDirection(P.m); out.checkpoints[out.checkpoints.length - 1].yaw = Math.atan2(-f.x, -f.z); out.marks.end = e; out.marks.endDir = f; out.marks.moon = P.at(cx, y0, 0);
  }
  out.spawn = { pos: out.checkpoints[0].pos.clone(), yaw: out.checkpoints[0].yaw }; return out;
}
const TILEF = 1 / 3.6;

// ---------- description of the level ----------
let route = null;
const build = q => { const c = buildDream(q); route = c.hops.map(h => [h.A, h.B]); return c; };
const q_ = new THREE.Vector3(), d_ = new THREE.Vector3(); let kill = 26;
function killY(cat) { let lo = 1e9; for (const [a, b] of route) { d_.subVectors(b, a); const t = Math.min(1, Math.max(0, q_.subVectors(cat, a).dot(d_) / d_.lengthSq())); q_.copy(a).addScaledVector(d_, t); const r = Math.hypot(q_.x - cat.x, q_.z - cat.z); if (r < 11) lo = Math.min(lo, q_.y); } if (lo < 1e9) kill = lo - 13.5; return kill; }

export default {
  id: 'dream', name: 'The Ninth Life', build, water: false, ferries: false, statue: null, trip: 0, killY, medals: { time: 95, flow: 22000 }, blurb: 'The city comes apart, and the milk is awake.',
  sun: { dir: SUN, color: [1, 1, 1], intensity: 4.6 }, sky: {}, fog: [0.14, 0.07, 0.2, 0.000001], env: 1,
  bake: { hgt: [9000, 9000, 4, 4], base: 20, near: [9000, 0, 9000, 4], far: [9000, 0, 9000, 4] },
  play: [
    { type: 'dot', from: 'first gap', to: 'along the wallpaper' },
    { type: 'thief', from: 'second tin', to: 'turning pages', name: 'Professor Nap' },
    { type: 'vac', from: 'first threshold', to: 'needle drop' },
  ],
  extra: createDream,
};
