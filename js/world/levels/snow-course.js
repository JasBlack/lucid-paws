// Snow Day: the route. Two sled runs down the hill, short parkour between them, a jump over seven taxis at the end.
import * as THREE from 'three';
import { Pen, Collider, SURF, L, v3, rng, lerp, clamp, catenary, smooth, vnoise } from '../util.js';
import * as K from '../kit.js';
import { section } from '../course.js';
import * as S from './snow-kit.js';
const { COAT, SNOW, BARE, GLOW, WHITE } = S, PI = Math.PI;

export function buildSnow() {
  const collider = new Collider(), sections = [], frames = {}, out = { sections, frames, collider, tripCollider: new Collider(), cloths: [], lights: [], ropes: [], checkpoints: [], catnip: [], fish: [], props: [], trip: [], birds: [], hops: [], bars: [], obb: [], windowsLit: [], gadgets: [], gold: [], movers: [], smoke: [], route: [] };
  const place = (name, prev, dx, dz, yaw) => { const p = prev ? v3(dx, 0, dz).applyMatrix4(prev.m) : v3(dx, 0, dz), w = (prev?.yawW || 0) + yaw, m = new THREE.Matrix4().makeRotationY(w).setPosition(p.x, 0, p.z), s = section(name, collider); sections.push(s); const P = new Pen(s, m, 77 + sections.length * 131); P.yawW = w; P.out = out; frames[name] = P; return P; };
  const also = (name, P) => { const s = section(name, collider); sections.push(s); const Q = new Pen(s, P.m, 11 + sections.length * 17); Q.yawW = P.yawW; Q.out = out; return Q; };          // same frame, separate mesh
  const cp = (P, x, y, z, name, o = {}) => out.checkpoints.push({ pos: P.at(x, y, z), yaw: P.yawW + (o.yaw || 0), radius: o.r ?? 1.7, name, ...(o.sled !== undefined ? { sled: o.sled } : {}) });
  const fish = (P, x, y, z, o = {}) => out.fish.push({ pos: P.at(x, y, z), ...o }), line = (P, a, b, n, up = 0) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; fish(P, lerp(a[0], b[0], t), lerp(a[1], b[1], t) + 0.22 + up * 4 * t * (1 - t), lerp(a[2], b[2], t)); } };
  const hop = (P, name, kind, a, b, o = {}) => out.hops.push({ name, kind, a: P.at(...a), b: (o.Q || P).at(...b), ...(o.x || {}) }), prop = (P, kind, x, y, z, ry = 0) => out.props.push({ kind, pos: P.at(x, y, z), yaw: P.yawW + ry, sec: P.w.name }), gad = (P, g) => { for (const k of ['pos', 'to', 'a', 'b', 'off']) if (g[k]) g[k] = P.at(...g[k]); return out.gadgets.push(g) - 1; };
  const base = (P, x, y, z, down) => { const p = P.at(x, y - down, z); out.route.push([p.x, p.y, p.z]); };       // the ground under this place
  // a sled run: draws the strips, returns rows and the end frame. Fish hang over the ramps
  const run = (P, segs, st, o) => { const pl = S.plot(st, segs); pl.strips.forEach((rows, i) => { const Q = also(P.w.name + ' run ' + i, P); S.channel(Q, rows, { ...o, ...(o.each?.[i] || {}) }); rows.P = Q; for (let j = 0; j < rows.length; j += 6) base(P, rows[j].p.x, rows[j].p.y, rows[j].p.z, o.above ?? 0.9); }); return pl; };
  const arcFish = (P, r, vx, up, n, t0 = 0.16, dt = 0.15) => { const f = v3(-Math.sin(r.yaw), 0, -Math.cos(r.yaw)); for (let i = 0; i < n; i++) { const t = t0 + i * dt; fish(P, r.p.x + f.x * vx * t, r.p.y + 0.3 + up * t - 4.9 * t * t, r.p.z + f.z * vx * t); } };
  const rowFish = (P, rows, i0, i1, step, x = 0) => { for (let i = i0; i <= i1; i += step) { const p = S.spot(rows[i], typeof x === 'function' ? x(i) : x, 0.24); fish(P, p.x, p.y, p.z); } };

  // ================= 1 TOP OF THE HILL =================
  const A = place('Top of the Hill', null, 0, 0, 0); let yA = 80; { const P = A, y = yA;
    S.block(P, 0, 0, 6, 7, y, y - 9, COAT.berry); base(P, 0, y, 0, 9); cp(P, 0, y, 1.9, 'Top of the Hill');
    line(P, [0, y, -0.8], [0, y, -2.6], 3);
    hop(P, 'out of the warm', 'run', [0, y, -3.1], [0.5, y - 0.3, -7.5]);
    S.block(P, 0.6, -9.2, 4.2, 4.4, y - 0.3, y - 9, COAT.teal); base(P, 0.6, y, -9, 9);
    hop(P, 'icicle ledge', 'run', [0.75, y - 0.3, -11.0], [0.8, y - 0.6, -15.7]); hop(P, 'along the ice', 'walk', [0.8, y - 0.6, -15.7], [0.8, y - 0.6, -18.2]);
    { const h = place('ledge house', P, 3.6, -16.6, 0); S.block(h, 0, 0, 4.6, 5.2, y + 2.6, y - 9, COAT.ochre); S.cap(h, -2.75, y - 0.6, 0, 0.95, 4.6, { t: 0.2 }); S.icicles(h, v3(-3.25, y - 0.8, 2.3), v3(-3.25, y - 0.8, -2.3), 0.55); base(P, 3.6, y, -16.6, 9); }
    line(P, [0.8, y - 0.6, -15.4], [0.8, y - 0.6, -17.8], 3);
    const wx = 2.0; { const F = P.sub(wx, 0, -21.5, -PI / 2); S.awning(F, y - 1.75, 4.0, 2.9, 0.75, COAT.berry); }
    { const h = place('awning house', P, wx + 2.3, -22.1, 0); S.block(h, 0, 0, 4.6, 4.8, y + 0.7, y - 10, COAT.sky); base(P, wx + 2, y, -22, 10); }
    hop(P, 'powder awning', 'drop', [0.75, y - 0.6, -18.5], [0.5, y - 2.13, -21.0]); hop(P, 'bounce to the tray', 'bounce', [0.5, y - 2.13, -22.9], [0.2, y - 1.9, -26.8]);
    const y2 = y - 1.9; S.block(P, 0, -28.6, 5.4, 6, y2, y - 11, COAT.lilac); base(P, 0, y, -28.6, 11); cp(P, 0.2, y2, -27.6, 'Tray Hire', { sled: 0 });
    const tray = [0, y2, -29.4]; gad(P, { type: 'sled', pos: tray, yaw: P.yawW });
    out.A2 = { tray, y: y2 };
  }
  // ================= 2 THE STEEP LANE =================
  { const P = A, { tray, y } = out.A2, rows = run(P, [{ len: 14, slope: 12, w: 1.8 }, { len: 25, turn: 72, slope: 6 }, { len: 11, slope: 10, kick: { up: 13, len: 4, gap: 5.6, fall: 0.8 } }, { len: 13, slope: 11, w: 2.1 }, { len: 29, turn: -104, slope: 5.5 }, { len: 16, slope: 7, tag: 'tunnel' }, { len: 21, slope: 7, w: 2.7, tag: 'split' }, { len: 19, turn: 48, slope: 5 }, { len: 9, slope: 2, w: 1.25 }], { x: 0, y: y + 0.005, z: -31.3, yaw: 0 }, { foot: 1.4 });
    out.run1 = rows; const e = rows.end, B = rows.strips[1], ti = B.findIndex(r => r.tag === 'tunnel'), si = B.findIndex(r => r.tag === 'split'); S.tunnel(also('lane tunnel', P), B, ti + 2, si - 3, { face: 0xb8402e });
    S.shelf(also('lane shelf', P), B, si + 5, si + 23, -1, 1.35); { const r = B[si + 23], q = S.spot(r, -1.7, 1.35 + 0.2), f = v3(-Math.sin(r.yaw), 0, -Math.cos(r.yaw)); q.addScaledVector(f, 0.3); out.gold.push(P.at(q.x, q.y, q.z)); }
    const off = rows.strips[1].at(-3); out.gadgets[0].off = P.at(off.p.x, off.p.y, off.p.z);
    rowFish(P, rows.strips[0], 10, 60, 10); arcFish(P, rows.strips[0].at(-1), 9.5, 2.0, 4); rowFish(P, B, 24, 70, 9); rowFish(P, B, si + 4, si + 28, 8, 1.2);
    out.hops.push({ name: 'the steep lane', kind: 'sled', a: P.at(...tray), b: null, g: 0, path: rows.path.map(p => P.at(p.x, p.y, p.z)) });
    out.next = place('Frozen Fountain', P, e.x, e.z, e.yaw); out.yB = e.y; out.hops.at(-1).b = out.next.at(0, e.y, -2.2);
  }
  // ================= 3 FROZEN FOUNTAIN, and the roofs above the bakery =================
  const B = out.next; let zE; { const P = B, y = out.yB; const pad = (x, z, w, d, dy, tint, o = {}) => { S.block(P, x, z, w, d, y + dy, y + dy - (o.h ?? 8), tint, o); base(P, x, y + dy, z, o.h ?? 8); };
    pad(0, -3.2, 6.6, 6.6, 0, COAT.rose); cp(P, 0, y, -2.6, 'Frozen Fountain');
    hop(P, 'first chimney', 'run', [0.2, y, -6.1], [0.6, y + 0.35, -10.0]); hop(P, 'second chimney', 'run', [0.6, y + 0.35, -10.4], [-0.5, y + 0.7, -13.7]); hop(P, 'third chimney', 'run', [-0.5, y + 0.7, -14.3], [0.3, y + 0.9, -17.5]);
    for (const [x, z, dy] of [[0.6, -10.2, 0.35], [-0.5, -13.9, 0.7], [0.3, -17.6, 0.9]]) { P.box(L.BRICK, x, y + dy - 8, z, 1.3, 7.75, 1.3, S.REDBRICK, { bevel: 0.02, seg: 1.2 }); P.box(L.PLAIN, x, y + dy - 0.42, z, 1.5, 0.16, 1.5, S.LEMONGLOW, { bevel: 0.02, dirt: GLOW }); S.cap(P, x, y + dy, z, 1.36, 1.36); P.colBox(x, y + dy - 8, z, 1.3, 7.8, 1.3, SURF.STONE); base(P, x, y + dy, z, 8); fish(P, x, y + dy + 0.24, z); }
    pad(0, -23.8, 5.2, 7.2, 0.55, COAT.teal); const y1 = y + 0.55; hop(P, 'on to the bakery', 'run', [0.3, y + 0.9, -18.0], [0, y1, -21.0]);
    // warm pipes: slide under
    for (const s of [-1, 1]) P.box(L.STONE, s * 1.75, y1 - 0.1, -23.6, 0.5, 0.9, 0.9, 0xe8dccb, { bevel: 0.03, col: SURF.STONE }); P.box(L.RUST, 0, y1 + 0.23, -23.6, 3.4, 0.34, 0.62, 0xc83a34, { bevel: 0.14, dirt: 0, col: SURF.METAL }); S.cap(P, 0, y1 + 0.66, -23.6, 3.0, 0.5, { t: 0.12, ov: 0.02 }); S.icicles(P, v3(-1.4, y1 + 0.25, -23.28), v3(1.4, y1 + 0.25, -23.28), 0.10, 0.2);
    hop(P, 'under the warm pipe', 'slide', [0, y1, -22.6], [0, y1, -24.7]);
    // somebody's nose fell off
    S.snowCat(P, -1.5, y1, -26.3, PI - 0.6, 0.85, { nose: false, scarf: 0xd8383c, hat: 'pot' }); const cz = -26.6, y2 = y1 + 1.5; gad(P, { type: 'cuke', pos: [0.1, y1, cz], to: [0.1, y2, -32.2], h: 0.9 }); hop(P, 'the nose', 'cuke', [0.1, y1, -25.4], [0.1, y2, -32.2], { x: { g: 1 } });
    pad(0, -33.8, 4.6, 5.0, 0.55 + 1.5, COAT.ochre);
    // a rug left out overnight
    const rz = -39.6, y3 = y2 - 0.1; hop(P, 'frozen carpet', 'run', [0, y2, -35.9], [0, y3, -39.0]); P.quad(L.KILIM, v3(-0.55, y3 + 0.004, rz + 1.5), v3(0.55, y3 + 0.004, rz + 1.5), v3(0.55, y3 + 0.004, rz - 1.5), v3(-0.55, y3 + 0.004, rz - 1.5), 0xf6d8b8, { uv: [0, 0, 1, 3], dirt: 0 }); P.box(L.FABRIC, 0, y3 - 0.05, rz, 1.1, 0.045, 3.0, 0xb03030, { dirt: 0, col: SURF.WOOD }); S.icicles(P, v3(0.55, y3 - 0.03, rz + 1.4), v3(0.55, y3 - 0.03, rz - 1.4), 0.5); S.icicles(P, v3(-0.55, y3 - 0.03, rz + 1.4), v3(-0.55, y3 - 0.03, rz - 1.4), 0.5);
    { const h = place('carpet house', P, 3.2, rz, 0); S.block(h, 0, 0, 4.6, 5, y3 + 2.8, y3 - 8, COAT.plum); h.box(L.WOOD, -2.5, y3 - 0.10, 0, 0.5, 0.05, 3.2, S.TIMBER, { dirt: 0, col: SURF.WOOD }); base(P, 3.2, y3, rz, 8); base(P, 0, y3, rz, 8); }
    // cable down to the bath house
    const a = v3(0, y3 + 0.0, rz - 1.55), zc = rz - 15.2, y4 = y3 - 4.6, b_ = v3(-0.4, y4 + 0.55, zc); { const pts = catenary(a, b_, 0.35, 24); P.tube(L.PLAIN, pts, 0.014, 0x2a2430, { seg: 6, dirt: 0, caps: false }); out.ropes.push({ pts: pts.map(p => P.at(p.x, p.y, p.z)), radius: 0.014 }); P.tubeCol(pts, 0.014, SURF.ROPE); P.tube(L.WOOD, [v3(0, y3 - 0.5, rz - 1.5), v3(0, y3 - 0.02, rz - 1.5)], 0.03, S.TIMBER, { dirt: 0 }); }
    hop(P, 'cable to the bath house', 'grind', [0, y3, rz - 1.3], [-0.45, y4, zc - 1.4]); for (let i = 1; i < 5; i++) { const q = catenary(a, b_, 0.35, 20)[i * 4]; fish(P, q.x, q.y + 0.25, q.z); }
    pad(-0.4, zc - 3.2, 6, 5.6, y4 - y, COAT.mint); cp(P, -0.4, y4, zc - 2.4, 'Bath House Roof');
    // three awnings down the side of a tall house
    const aw = zc - 9.2, ax = -0.4, ad = [y4 - 0.75, y4 - 1.45, y4 - 2.15]; const TA = [COAT.berry, COAT.sky, COAT.ochre]; { const h = place('awning wall', P, ax + 1.5 + 2.4, aw - 5, 0); S.block(h, 0, 0, 4.8, 15.5, y4 + 2.4, y4 - 9, COAT.butter); base(P, 3.5, y4, aw - 5, 9); base(P, 0, y4, aw - 5, 9); }
    ad.forEach((yy, k) => { S.awning(P.sub(ax + 1.5, 0, aw - k * 5.3, -PI / 2), yy + 0.4, 3.7, 2.8, 0.75, TA[k]); fish(P, ax, yy + 0.3, aw - k * 5.3); });
    hop(P, 'awning one', 'drop', [ax, y4, zc - 5.65], [ax, ad[0], aw + 0.9]); hop(P, 'awning two', 'bounce', [ax, ad[0], aw - 1.6], [ax, ad[1], aw - 5.3 + 1.4]); hop(P, 'awning three', 'bounce', [ax, ad[1], aw - 6.9], [ax, ad[2], aw - 10.6 + 1.4]);
    // the long roofs: something is awake behind you
    const z5 = aw - 15.4, y5 = y4 - 2.0; hop(P, 'on to the long roofs', 'bounce', [ax, ad[2], aw - 12.2], [ax, y5, z5 - 0.4]); hop(P, 'all three awnings', 'bounce', [ax, y4, zc - 5.65], [ax, y5, z5 - 0.6]); pad(ax, z5 - 5, 4.6, 10.5, y5 - y, COAT.brick); hop(P, 'dash', 'walk', [ax, y5, z5 - 0.6], [ax, y5, z5 - 9.6]); line(P, [ax, y5, z5 - 2], [ax, y5, z5 - 8.5], 4);
    const z6 = z5 - 14.1; hop(P, 'gap one', 'run', [ax, y5, z5 - 9.95], [ax + 0.4, y5, z6 - 0.3]); pad(ax + 0.4, z6 - 3.2, 4.4, 7, y5 - y, COAT.lilac); P.box(L.WOOD, ax + 0.4, y5 + 0.225, z6 - 3.6, 4.0, 0.12, 0.7, S.TIMBER, { bevel: 0.01, dirt: 0, col: SURF.WOOD }); S.cap(P, ax + 0.4, y5 + 0.5, z6 - 3.6, 3.9, 0.62, { t: 0.18, ov: 0.03 }); for (const s of [-1, 1]) P.box(L.WOOD, ax + 0.4 + s * 1.9, y5 - 0.1, z6 - 3.6, 0.14, 0.4, 0.6, S.TIMBER2, { dirt: 0, col: SURF.WOOD });
    hop(P, 'under the woodpile', 'slide', [ax + 0.4, y5, z6 - 2.6], [ax + 0.4, y5, z6 - 4.7]);
    const z7 = z6 - 10.4, y7 = y5 - 0.3; hop(P, 'gap two', 'run', [ax + 0.4, y5, z6 - 6.35], [ax - 0.2, y7, z7 - 0.3]); pad(ax - 0.2, z7 - 2.6, 4.4, 5.8, y7 - y, COAT.teal); hop(P, 'short roof', 'walk', [ax - 0.2, y7, z7 - 0.5], [ax - 0.2, y7, z7 - 4.8]);
    // a swing bar between two chimneys
    const z8 = z7 - 5.15, bz = z8 - 1.85, zl = z8 - 5.6; { const by = y7 + 0.9; P.tube(L.RUST, [v3(ax - 0.75, by, bz), v3(ax + 0.35, by, bz)], 0.0125, S.LEMON, { seg: 9, dirt: 0 }); out.bars.push({ a: P.at(ax - 0.75, by, bz), b: P.at(ax + 0.35, by, bz) }); for (const s of [-1, 1]) { const x = ax - 0.2 + s * 1.05; P.box(L.BRICK, x, y7 - 8, bz, 0.8, 9.3, 0.8, S.REDBRICK, { bevel: 0.02, seg: 1.2 }); S.cap(P, x, y7 + 1.55, bz, 0.9, 0.9, { col: false }); P.box(L.RUST, x - s * 0.44, by - 0.05, bz, 0.12, 0.1, 0.1, S.TIMBER2, { dirt: 0 }); } base(P, ax, y7, bz, 8); }
    hop(P, 'swing between the chimneys', 'swing', [ax - 0.2, y7, z8], [ax - 0.2, y7 - 0.25, zl]); const y9 = y7 - 0.25; pad(ax - 0.2, zl - 3.4, 6, 8, y9 - y, COAT.berry); fish(P, ax - 0.2, y7 + 0.35, bz - 1.6);
    hop(P, 'across the drying roof', 'walk', [ax - 0.2, y9, zl - 0.6], [ax - 0.2, y9, zl - 6.7]); line(P, [ax - 0.2, y9, zl - 1.4], [ax - 0.2, y9, zl - 5.4], 3);
    const zt = zl - 11.2; hop(P, 'last gap', 'run', [ax - 0.2, y9, zl - 7.05], [ax - 0.2, y9 - 0.2, zt - 0.3]); const yt = y9 - 0.2; pad(ax - 0.2, zt - 3, 5.6, 6.4, yt - y, COAT.sky); cp(P, ax - 0.2, yt, zt - 1.6, 'Second Tray', { sled: 2 }); const tray = [ax - 0.2, yt, zt - 4]; gad(P, { type: 'sled', pos: tray, yaw: P.yawW }); out.B2 = { tray, y: yt, x: ax - 0.2, z: zt - 6 };
    // gold: hangs over the second awning, only a high bounce reaches it
    out.gold.push(P.at(ax - 1.0, ad[1] + 1.75, aw - 5.3));
  }
  // ================= 4 THE TOBOGGAN =================
  { const P = place('Toboggan', B, 0, 0, 0), { tray, y, x, z } = out.B2; const rows = run(P, [{ len: 12, slope: 12, w: 1.8 }, { len: 27, turn: -106, slope: 7 }, { len: 11, slope: 10, kick: { up: 14, len: 4, gap: 5.6, fall: 2.2 } }, { len: 14, slope: 13, w: 2.3 }, { len: 24, turn: 96, slope: 5.5 }, { len: 15, turn: -22, slope: 6, tag: 'tunnel' }, { len: 20, slope: 7, w: 2.7, tag: 'split' }, { len: 15, turn: 42, slope: 6 }, { len: 24, slope: 14, w: 1.9, kick: { up: 22, len: 5, gap: 13.2, fall: 7.4 } }, { len: 21, slope: 17, w: 3.9 }, { len: 16, slope: 3, w: 1.25 }], { x, y: y + 0.005, z, yaw: 0 }, { foot: 0.8, above: 6, skirt: 0x8f5a38, skirtL: L.WOOD, skirtA: 0 });
    out.run2 = rows; const e = rows.end, M = rows.strips[1], ti = M.findIndex(r => r.tag === 'tunnel'), si = M.findIndex(r => r.tag === 'split'); S.tunnel(also('ice tunnel', P), M, ti + 2, si - 3, { face: 0x2f918c, inside: 0xb4d4ec, layer: L.PLASTER, inA: S.ICE, lamp: 0xffdf9a });
    S.shelf(also('toboggan shelf', P), M, si + 5, si + 22, 1, 1.35); { const r = M[si + 22], q = S.spot(r, 1.7, 1.35 + 0.2), f = v3(-Math.sin(r.yaw), 0, -Math.cos(r.yaw)); q.addScaledVector(f, 0.3); out.gold.push(P.at(q.x, q.y, q.z)); }
    const Z = rows.strips[2], off = Z.at(-3); out.gadgets[2].off = P.at(off.p.x, off.p.y, off.p.z);
    const lip = M.at(-1), f = v3(-Math.sin(lip.yaw), 0, -Math.cos(lip.yaw)), T = place('taxi rank', P, lip.p.x, lip.p.z, lip.yaw), ty = Z[0].p.y - 1.6; for (let i = 0; i < 7; i++) S.taxi(T, 0, ty, -1.5 - i * 1.8, PI / 2 + T.r.sgn(0.05), { cat: i % 2 ? null : { arms: 0.55, ry: 0, hat: ['fez', 'pot', null, 'fez'][i / 2] } });
    out.taxi = { P: T, y: ty, lip }; base(P, Z[4].p.x, Z[4].p.y, Z[4].p.z, 1.6); base(T, 0, ty, -8, 0);
    rowFish(P, rows.strips[0], 10, 62, 10); arcFish(P, rows.strips[0].at(-1), 10.5, 1.9, 4, 0.18, 0.18); rowFish(P, M, 26, 60, 9); rowFish(P, M, si + 4, si + 28, 8, -1.2); arcFish(P, lip, 11.5, 3.0, 6, 0.2, 0.2);
    { const r = M[si + 38]; cp(P, r.p.x, r.p.y, r.p.z, 'Run-up', { sled: 2, yaw: r.yaw, r: 3.4 }); }          // half-way back up: enough road for the taxis
    out.hops.push({ name: 'seven taxis', kind: 'sled', a: P.at(...tray), b: null, g: 2, path: rows.path.map(p => P.at(p.x, p.y, p.z)) });
    out.next = place('Snow Cat Square', P, e.x, e.z, e.yaw); out.yE = e.y; out.hops.at(-1).b = out.next.at(0, e.y, -2.4);
  }
  // ================= 5 SNOW CAT SQUARE =================
  { const P = out.next, y = out.yE; S.cap(P, 0, y, -8, 13, 17, { t: 0.5 }); P.colBox(0, y - 3, -8, 13, 2.6, 17, SURF.CONCRETE); base(P, 0, y, -4, 0.35); base(P, 0, y, -12, 0.35); cp(P, 0, y, -2.6, 'Snow Cat Square');
    hop(P, 'one step', 'run', [0, y, -4.4], [0, y + 0.45, -7.4]); S.cap(P, 0, y + 0.45, -9.6, 5.4, 5.4, { t: 0.45, ov: 0.02 }); hop(P, 'dinner', 'walk', [0, y + 0.45, -7.8], [0, y + 0.45, -9.9]); fish(P, 0, y + 0.9, -5.8); out.goal = { pos: P.at(0, y + 0.45, -10.2), radius: 1.0 };
    out.square = { P, y }; }
  decorate(out, also, prop, fish);
  out.spawn = { pos: out.checkpoints[0].pos.clone(), yaw: out.checkpoints[0].yaw }; delete out.next; return out;
}

// everything that is only there to be liked: spectators, bunting, a jury, a frozen fountain, the big one
function decorate(out, also, prop, fish) {
  const F = out.frames, FL = [0xe03a3a, 0xffc93c, 0x2fb0a8, 0xf2e2c4, 0xd9743c];
  const bunting = (P, a, b, sag, n) => { const pts = catenary(a, b, sag, 20); P.det().tube(L.PLAIN, pts, 0.008, 0x4a3428, { seg: 4, dirt: 0, caps: false }); const Q = P.soft(), d = b.clone().sub(a).setY(0).normalize().multiplyScalar(0.16); for (let i = 0; i < n; i++) { const k = (i + 0.7) / (n + 0.4) * 20, j = Math.floor(k), p = pts[j].clone().lerp(pts[Math.min(20, j + 1)], k - j), l = p.clone().sub(d), r = p.clone().add(d), t = p.clone().add(v3(0, -0.42, 0)); Q.quad(L.FABRIC, t, t.clone().addScaledVector(d, 0.05), r, l, FL[i % 5], { two: true, n1: 2, dirt: 0.8, su: 1 }); } };
  const gate = (P, r, h = 3.4) => { const a = S.spot(r, -r.w - 0.95, 1.05), b = S.spot(r, r.w + 0.95, 1.05); for (const [q, c] of [[a, FL[0]], [b, FL[2]]]) { P.tube(L.WOOD, [q, q.clone().setY(r.p.y + h)], 0.035, S.POLE, { seg: 6, dirt: 0 }); P.lathe(L.PLAIN, q.x, r.p.y + h, q.z, [[0, 0], [0.08, 0.05], [0.08, 0.11], [0, 0.16]], c, { seg: 8, dirt: 0 }); } bunting(P, a.setY(r.p.y + h - 0.05), b.setY(r.p.y + h - 0.05), 0.5, 11); };
  // the slalom: pairs of short poles in the lane, some on the easy line, some you have to steer for. No collision; js/play/gates.js draws and scores them. [rows, index, metres right of the middle]
  const slalom = (P, run, list) => list.forEach(([rows, k, x], i) => { const r = rows[k], w = 0.7, y = P.yawW + r.yaw, foot = s => { const q = S.spot(r, x + s * w, 0.15 * clamp((Math.abs(x + s * w) / r.w - 0.5) * 2, 0, 1)); return P.at(q.x, q.y, q.z); }, c = S.spot(r, x); (out.gates ||= []).push({ pos: P.at(c.x, c.y, c.z), dir: v3(-Math.sin(y), 0, -Math.cos(y)), w, run, i, n: list.length, feet: [foot(-1), foot(1)] }); });
  const crowd = (P, rows, list) => { for (const [f, s, n] of list) for (let k = 0; k < n; k++) { const r = rows[Math.min(rows.length - 2, Math.round(f * rows.length) + k * 3)], p = S.spot(r, s * (r.w + 0.96), 1.1), z = P.r.range(0.7, 1.0); S.snowCat(P, p.x, p.y, p.z, r.yaw - s * PI / 2 + P.r.sgn(0.4), z, { far: true, col: false, arms: P.r.chance(0.6) ? 0.6 : 0.2, hat: P.r.pick([null, null, 'fez', 'pot']) }); } };
  { const P0 = F['Top of the Hill'], D = also('decor lane', P0), R = out.run1.strips; crowd(D, R[0], [[0.32, 1, 3], [0.62, -1, 3]]); crowd(D, R[1], [[0.05, -1, 2], [0.2, 1, 3], [0.92, -1, 2]]); slalom(P0, 1, [[R[0], 14, 0.2], [R[0], 34, -0.35], [R[0], 50, 1.0], [R[0], 66, -0.15], [R[1], 20, 0.2], [R[1], 38, -1.0], [R[1], 56, 0.3], [R[1], 140, 1.0], [R[1], 157, -0.15]]); gate(D, R[0][3]); gate(D, R[0][34]); gate(D, R[1][20]); gate(D, R[1].at(-8)); const y = 80; S.snowCat(D, -2.1, y, -2.3, PI + 0.5, 1.0, { hat: 'fez' }); S.snowCat(D, 2.2, y - 1.9, -27, -PI / 2 - 0.3, 1.05, { hat: 'pot', arms: 0.6 }); for (let i = 0; i < 4; i++) D.box(L.PLAIN, -2.0, y - 1.88 + i * 0.05, -29.5, 0.5, 0.035, 0.7, 0x5a4030, { ry: i * 0.12, dirt: 0, bevel: 0.01 });
    const P = F['Top of the Hill']; prop(P, 'pot', 2.4, y, -2.6); prop(P, 'teapot', -2.4, y, 1.2); prop(P, 'bucket', -2.1, y - 1.9, -31); }
  { const P = F['Frozen Fountain'], D = also('decor roofs', P), y = out.yB; const fx = 2.1, fz = -4.3; for (const [h, r] of [[0, 0.85], [0.62, 0.5], [1.12, 0.26]]) { D.lathe(L.STONE, fx, y + h, fz, [[r * 0.35, 0], [r * 0.4, 0.2], [r * 0.95, 0.32], [r, 0.42], [r * 0.9, 0.42], [r * 0.85, 0.34]], 0xeadfce, { seg: 16, dirt: 0 }); D.lathe(L.PLASTER, fx, y + h + 0.36, fz, [[r * 0.9, 0], [r * 0.5, 0.03], [0, 0.04]], 0xa8dcff, { seg: 16, dirt: S.ICE }); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, b = (i + 1) / 10 * PI * 2; S.icicles(D, v3(fx + Math.cos(a) * r, y + h + 0.36, fz + Math.sin(a) * r), v3(fx + Math.cos(b) * r, y + h + 0.36, fz + Math.sin(b) * r), 0.3, 0.1); } } P.colBox(fx, y, fz, 1.3, 1.4, 1.3, SURF.STONE); S.snowCat(D, -2.4, y, -4.9, 0.9, 0.9, { arms: 0.5 });
    for (const n of ['Frozen Fountain']) { prop(P, 'can', -2.6, y, -1.2); prop(P, 'pot', 1.9, y + 0.55, -21.4); prop(P, 'pot', 1.9, y + 0.55, -25.6); } }
  { const D = also('decor toboggan', F.Toboggan), R = out.run2.strips; crowd(D, R[0], [[0.3, -1, 3], [0.7, 1, 2]]); crowd(D, R[1], [[0.12, 1, 2], [0.27, -1, 3], [0.7, -1, 2], [0.8, 1, 2]]); slalom(F.Toboggan, 2, [[R[0], 14, -0.2], [R[0], 32, -1.0], [R[0], 50, 0.3], [R[0], 72, 0.15], [R[1], 24, -0.2], [R[1], 39, 1.0], [R[1], 58, -0.1], [R[1], 136, 1.0], [R[1], 157, 0.2], [R[2], 53, 0]]); gate(D, R[0][4]); gate(D, R[0].at(-12)); gate(D, R[1][24]); gate(D, R[1].at(-30)); gate(D, R[2].at(-10));
    for (const s of [-1, 1]) { const r = R[1].at(-1), p = S.spot(r, s * (r.w + 1.0), 1.1); D.lathe(L.PLAIN, p.x, p.y, p.z, [[0.22, 0], [0.2, 1.3], [0.05, 1.4], [0, 1.4]], S.LEMON, { seg: 10, dirt: 0 }); }
    ['10', '10', '3'].forEach((t, i) => { const r = R[2][11 + i * 3], p = S.spot(r, -(r.w + 0.98), 1.1); S.snowCat(D, p.x, p.y, p.z, r.yaw + PI + 0.0 - 0.55, 1.15, { score: t, col: false, arms: 0.1, hat: i === 2 ? 'fez' : null, scarf: FL[i] }); }); }
  { const P = F['Snow Cat Square'], D = also('decor square', P), y = out.yE; S.snowCat(D, 0, y - 0.1, -15.4, 0, 3.3, { scarf: 0xd8383c, hat: 'fez', arms: 0.6 }); for (const s of [-1, 1]) { D.geo(new THREE.SphereGeometry(1, 16, 10), new THREE.Matrix4().compose(v3(s * 1.05, y + 0.62, -13.2), new THREE.Quaternion(), v3(0.5, 0.45, 1.0)), L.PLASTER, WHITE, { dirt: SNOW }); for (let i = 0; i < 3; i++) { const a = PI * (0.15 + 0.2 * i); S.snowCat(D, s * (5.3 - i * 0.25), y, -5.2 - i * 2.3, -s * PI / 2 + s * 0.2, 0.95 - i * 0.12, { far: true, arms: 0.6 }); } }
    const p0 = [[-6, -1.6], [6, -1.6], [6, -16], [-6, -16]].map(([x, z]) => { D.tube(L.WOOD, [v3(x, y - 0.4, z), v3(x, y + 4.4, z)], 0.05, S.POLE, { seg: 6, dirt: 0 }); return v3(x, y + 4.3, z); }); p0.forEach((a, i) => { const b = p0[(i + 1) % 4], n = 16, pts = catenary(a, b, 0.9, n); D.det().tube(L.PLAIN, pts, 0.01, 0x4a3428, { seg: 4, dirt: 0, caps: false }); for (let k = 1; k < n; k++) D.lathe(L.PLAIN, pts[k].x, pts[k].y - 0.16, pts[k].z, [[0, 0], [0.06, 0.05], [0.05, 0.13], [0, 0.15]], [0xb48a24, 0xb04a34, 0x2f8a80][k % 3], { seg: 6, dirt: GLOW }); });
    prop(P, 'ball', 3.8, y, -6.4); prop(P, 'pot', -3.6, y, -6.2); }
}
