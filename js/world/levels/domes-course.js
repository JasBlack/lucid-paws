// Level 2 geometry: over the bath houses and covered markets, west along the shore, the sea on the right all the way. About 255 m.
import * as THREE from 'three';
import { L, SURF, v3 } from '../util.js';
import * as D from './domes-kit.js';
import { latheCol } from '../course.js';
const { C, K } = D, PI = Math.PI, W = PI / 2;

export function buildDomes() {
  const T = D.stage(), { out, place, occupy, cp, fish, arc, hop, prop, gadget, cloth, low } = T, F = out.frames;
  const pigeon = (P, x, y, z, o = {}) => gadget({ type: 'pigeon', pos: P.at(x, y, z), ...o }), strip = (P, x0, z0, x1, z1, y, w = 0.9) => gadget({ type: 'strip', a: P.at(x0, y, z0), b: P.at(x1, y, z1), w });
  const pots = (P, l) => { const Q = P.det(); for (const [x, y, z, k, s] of l) D.pot(Q, x, y, z, 0.16 * s, 0.26 * s, k, s); };
  const mast = (P, x, y, z, h, r = 0.03) => { P.cyl(L.WOOD, x, y, z, r, h, 0xffffff, { seg: 8 }); P.colBox(x, y, z, r * 2, h, r * 2, SURF.WOOD); };

  // ================= 1 SOAP STREET =================
  { const P = place('Soap Street', null, 40, -203, W + 0.05), y = 15, X = 4.6; occupy(P, -X, X, 3, -11); occupy(P, X, 34, 6, -11); D.hall(P, -X, X, 3, -11, y, low(P, -X, X, 3, -11));
    D.kerb(P, -X + 0.12, 3, -X + 0.12, -11, y, 0.5); D.kerb(P, X - 0.12, 3, X - 0.12, -11, y, 0.22);
    P.box(L.PLASTER, 0, y, 2.3, 3.4, 2.3, 1.5, C.stone, { bevel: 0.03, col: SURF.STONE }); D.arch(P.sub(0, 0, 1.55, PI), 0, y + 0.02, 0.95, 1.8, { sill: false, glass: 0x7a4422 }); D.bubble(P, 0, y + 2.3, 2.3, 0.85, { eyes: 5 });
    D.soap(P, 0, y, -5.9, 2.6, 0.3, 1.3); for (const [x, z, h] of [[-3.3, -6.2, 0.9], [-3.4, -8.4, 0.6], [3.3, -8.2, 0.5]]) D.soap(P, x, y, z, 1.0, h, 0.7);
    D.towelRack(P, -3.5, y, -2.6, 1.2, [C.coral, 0xffffff, C.turq]); D.clogs(P, 1.1, y, 0.6, 0.4); pots(P, [[-4.0, y, -10.2, 1, 1.3], [4.0, y, -10.3, 2, 1.2], [3.9, y, -1.2, 0, 1.3]]);
    out.spawn = { pos: P.at(0, y, -0.9), yaw: P.yaw() }; cp(P, 0, y, -0.9, 'Soap Street'); hop(P, 'soap stack', 'hop', [0, y, -4.7], [0, y + 0.3, -5.8]); hop(P, 'first gap', 'run', [0, y, -10.65], [0, 14.6, -14.9]);
    for (const z of [-3.2, -7.6, -9.2]) fish(P, 0, y + 0.2, z); arc(P, [0, y, -10.6], [0, 14.6, -14.9], 3, 0.6); prop(P, 'bucket', 1.7, y, -7.6); prop(P, 'basket', -1.8, y, -9.4);
    D.bubbleRow(T, P, 8, 14, 5, -11, y - 4.6, 4, 1.7); }

  // ================= 2 PIGEON LANE =================
  { const P = place('Pigeon Lane', F['Soap Street'], 0, -14.2, W - 0.02), X = 4.2, y = 14.6, y2 = 14.4; occupy(P, -X, X, 0, -26.4); occupy(P, X, 34, 3, -26.4);
    D.hall(P, -X, X, 0, -7.6, y, low(P, -X, X, 0, -7)); D.hall(P, -X, X, -11.6, -18.6, y2, low(P, -X, X, -11, -18)); D.hall(P, -2.2, 2.2, -7.6, -11.6, y - 1.0, low(P, -2, 2, -7, -11), { sides: 'lr', top: C.shade, nose: true });
    for (const s of [-1, 1]) { D.kerb(P, s * (X - 0.12), 0, s * (X - 0.12), -7.6, y); D.kerb(P, s * (X - 0.12), -11.6, s * (X - 0.12), -18.6, y2); }
    const a = pigeon(P, 0, y + 0.8, -9.5); hop(P, 'good morning, pigeon', 'pigeon', [0, y, -7.25], [0, y2, -12.7], P, { via: [a] }); cp(P, 0, y2, -13.4, 'Pigeon Lane');
    const b = [pigeon(P, 0, y2 + 0.8, -21.0), pigeon(P, 0, y2 + 0.95, -23.8)]; hop(P, 'two for breakfast', 'pigeon', [0, y2, -18.25], [0, 14.1, -27.4], P, { via: b });
    fish(P, 0, y + 0.2, -3.6); fish(P, 0, y + 0.2, -5.4); fish(P, 0, y2 + 0.2, -15.4); fish(P, 0, y2 + 0.2, -17); for (const [z, h] of [[-9.5, 1.75], [-22.4, 1.85], [-25.4, 1.35]]) fish(P, 0, y2 + h, z);
    for (const [x, z] of [[-3.1, -2.2], [3.1, -5.0]]) D.bubble(P, x, y, z, 0.8, { eyes: 5 }); for (const x of [-3.1, 3.1]) D.bubble(P, x, y2, -16.2, 0.8, { eyes: 5 }); D.copperBowl(P, 1.9, y2, -13, 1.4); prop(P, 'bottle', -1.6, y, -6.4); prop(P, 'bottle', 1.9, y2, -17.9);
    D.bubbleRow(T, P, 7.4, 13.4, -1, -13, y - 4.4, 3, 1.6); D.bubbleRow(T, P, 7.0, 13.2, -15.5, -27, y - 5.2, 3, 1.6); out.birds.push({ pos: P.at(-3.6, y2 + 0.26, -13), n: 3, kind: 'gull' }); }

  // ================= 3 BUBBLE BATH =================
  { const P = place('Bubble Bath', F['Pigeon Lane'], 0, -26.4, W + 0.02), X = 7, y = 14.1, yb = y - 0.42; occupy(P, -X, X, 0, -28.5); occupy(P, X, 34, 0, -28.5); D.hall(P, -X, X, 0, -28.5, y, low(P, -X, X, 0, -28), { floor: false, col: false }); const bot = low(P, -X, X, 0, -28);
    const bx = 5.0, z0 = -3.6, z1 = -18.4; for (const [a, b, c, d] of [[-X, X, 0, z0], [-X, X, z1, -28.5], [-X, -bx, z0, z1], [bx, X, z0, z1]]) { K.slab(P, L.PLASTER, (a + b) / 2, y, (c + d) / 2, b - a, c - d, C.lime, SURF.STONE); if (b - a > 6) { D.joints(P, a, b, c, d, y); D.inlay(P, a, b, c, d, y); } } P.colBox(0, bot, -14.25, X * 2, yb - bot - 0.02, 28.5, SURF.STONE); for (const [a, b, c, d] of [[-X, X, 0, z0], [-X, X, z1, -28.5], [-X, -bx, z0, z1], [bx, X, z0, z1]]) P.colBox((a + b) / 2, yb - 0.03, (c + d) / 2, b - a, 0.38, c - d, SURF.STONE); D.basin(P, -bx, bx, z0, z1, y, 0.42);
    const dm = [[-0.5, -7.1], [0.55, -11.3], [-0.45, -15.5]], r = 1.5, h = 0.55, yt = yb + 0.34 + h; dm.forEach(([x, z], i) => { P.lathe(L.PLASTER, x, yb, z, [[r + 0.1, 0], [r + 0.1, 0.34]], C.lime, { seg: 24 }); P.lathe(L.IZNIK, x, yb, z, [[r + 0.112, 0.14], [r + 0.112, 0.27]], C.turq, { seg: 24, dirt: 0 }); latheCol(P, x, yb - 0.02, z, [[r + 0.1, 0], [r + 0.1, 0.36]], 18, SURF.STONE); D.cap(P, x, yb + 0.30, z, r, h, { drum: 0.04, tint: 0xe2ead0 }); });
    const pt = (i, dz) => [dm[i][0], yt, dm[i][1] + dz]; hop(P, 'first bubble', 'run', [0, y, -3.25], pt(0, 0.1)); hop(P, 'second bubble', 'run', pt(0, -0.5), pt(1, 0.1)); hop(P, 'third bubble', 'run', pt(1, -0.5), pt(2, 0.1)); hop(P, 'out of the bath', 'run', pt(2, -0.5), [0, y, -19.7]);
    arc(P, [0, y, -3.2], pt(0, 0), 2, 0.55); arc(P, pt(0, -0.5), pt(1, 0), 2, 0.55); arc(P, pt(1, -0.5), pt(2, 0), 2, 0.55); arc(P, pt(2, -0.5), [0, y, -19.7], 2, 0.6);
    for (const [x, z, s, a] of [[-3.1, -6.0, 1.5, 0.6], [2.9, -8.2, 1.9, -0.7], [-2.8, -12.6, 1.1, 2.2], [3.1, -15.4, 1.35, 0.2]]) out.bob.push({ pos: P.at(x, y - 0.20, z), s, yaw: P.yaw() + a });
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) D.bubble(P, s * 6.05, y, -4.8 - i * 3.0, 0.72, { eyes: 4 });
    // the star that sneezes: a warm grate in the floor under the wall of the upper hall
    const zs = -24.6; cp(P, 0, y, -20.4, 'Bubble Bath'); D.star(P, 0, y - 0.01, zs, 0.95, { glass: 0x3ff0e6, rim: C.sun }); P.lathe(L.IZNIK, 0, y, zs, [[1.42, 0], [1.40, 0.014], [1.18, 0.014]], C.turq, { seg: 32, dirt: 0 }); const w = gadget({ type: 'wind', pos: P.at(0, y, zs), r: 1.15, h: 7.6, up: 5.6 }); out.steam.push({ pos: P.at(0, y, zs), r: 0.62, h: 7.2, k: 1.5, main: 1 }); out.wind = w; out.gold.push(P.at(0, y + 6.9, zs)); for (const hh of [1.3, 2.4, 3.5]) fish(P, 0, y + hh, zs);
    for (const s of [-1, 1]) { D.bubble(P, s * 4.4, y, -24.4, 1.5, { eyes: 7 }); out.steam.push({ pos: P.at(s * 4.4, y + 1.6, -24.4), r: 0.16, h: 2.4, k: 0.55 }); } D.clogs(P, -1.9, y, -21.4, 2.6); D.copperBowl(P, 1.7, y, -21.2, 1.3); prop(P, 'ball', 1.3, y, -22.6); prop(P, 'bucket', -2.3, y, -19.6);
    D.bubbleRow(T, P, 10, 16, -4, -26, y - 5.4, 5, 1.75); }

  // ================= 4 LEAD HILL =================
  { const P = place('Lead Hill', F['Bubble Bath'], 0, -28.5, W + 0.02), X = 7, y = 18.0, zc = -9.8, r = 6.1, h = 1.8; occupy(P, -X, X, 0, -16.4); occupy(P, X, 30, 0, -16.4); D.hall(P, -X, X, 0, -16.4, y, low(P, -X, X, 0, -16), { rows: 3 }); D.cap(P, 0, y, zc, r, h, { big: true, drum: 0 });
    hop(F['Bubble Bath'], 'the star that sneezes', 'wind', [0, 14.1, -23.0], [0, y, -1.5], P, { g: out.wind }); hop(P, 'up the lead hill', 'walk', [0, y, -2.4], [0, y + h, zc]); hop(P, 'down the lead hill', 'walk', [0, y + h, zc - 0.3], [0, y, -15.6]); hop(P, 'flying start', 'run', [0, y, -16.05], [0, 16.8, -21.3]);
    for (const z of [-4.4, -6.6, -8.8, -11, -13.2, -15]) fish(P, 0, y + D.capY(r, h, Math.abs(z - zc)) + 0.2, z); arc(P, [0, y, -16.05], [0, 16.8, -21.3], 3, 0.6);
    for (const [a, e] of [[0.55, 0], [2.59, 0], [3.7, 0], [5.72, 0]]) { const d = 4.3, x = Math.cos(a) * d, z = zc - Math.sin(a) * d; D.star(P, x, y + D.capY(r, h, d) - 0.01, z, 0.36); } for (const s of [-1, 1]) for (const z of [-1.4, -15.2]) D.bubble(P, s * 5.9, y, z, 0.75, { eyes: 5 }); prop(P, 'bottle', -2.6, y, -1.0); prop(P, 'can', 2.2, y, -1.1); out.birds.push({ pos: P.at(5.9, y + 0.0, -4.2), n: 2, kind: 'gull' }); }

  // ================= 5 DOME COURT =================
  { const P = place('Dome Court', F['Lead Hill'], 0, -20.6, W - 0.05), X = 4.8, y = 16.8, c = [-2.2, -16.8], R = 8.7; occupy(P, -X - 5, X + 4, 0, -23.4); occupy(P, X, 32, 2, -23.4); D.hall(P, -X, X, 0, -6, y, low(P, -X, X, 0, -6)); cp(P, 0, y, -1.7, 'Dome Court', 2);
    D.bigDome(P, c[0], c[1], 5.3, y - 1.6, y + 1.9, 4.1, low(P, -8, 4, -11, -22)); for (const s of [-1, 1]) D.kerb(P, s * (X - 0.12), 0, s * (X - 0.12), -6, y); D.bubble(P, -3.4, y, -3.6, 0.95, { eyes: 6 });
    const v = [[2.9, 0.75, -8.2], [4.35, 0.95, -10.7]]; for (const t of [66, 84.5, 103, 121]) v.push([c[0] + R * Math.sin(t * PI / 180), t < 100 ? 1.1 : 1.0, c[1] + R * Math.cos(t * PI / 180)]); const via = v.map(([x, h, z]) => pigeon(P, x, y + h, z)); hop(P, 'round the big dome', 'pigeon', [2.5, y, -5.65], [3.5, 16.6, -24.6], P, { via }); for (let i = 0; i < v.length; i++) { const n = v[i + 1] || [3.5, 0.2, -24.6]; fish(P, (v[i][0] + n[0]) / 2, y + Math.max(v[i][1], n[1]) + 0.95, (v[i][2] + n[2]) / 2); }
    pigeon(P, 8.0, y + 1.4, -18.6); out.gold.push(P.at(8.0, y + 2.55, -18.6)); fish(P, 1.2, y + 0.2, -3.4); fish(P, 2.0, y + 0.2, -4.8); prop(P, 'basket', -1.4, y, -5.2); out.birds.push({ pos: P.at(4.68, y + 0.22, -1.6), n: 3, kind: 'pigeon' }); }

  // ================= 6 MARKET HALLS =================
  { const P = place('Market Halls', F['Dome Court'], 0, -23.4, W + 0.03), X = 5, y = 16.6, y2 = 16.1; occupy(P, -X, X, 0, -52); occupy(P, X, 32, 2, -52); D.hall(P, -X, X, 0, -16.5, y, low(P, -X, X, 0, -16));
    cp(P, 2.6, y, -2.2, 'Market Halls', 2.4); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) D.bubble(P, s * 4.0, y, -5.4 - i * 2.9, 0.82, { eyes: 5 });
    hop(P, 'market dash', 'walk', [2.6, y, -2.6], [0, y, -7.2]); strip(P, 0, -7.6, 0, -11.0, y); hop(P, 'catnip lane', 'walk', [0, y, -7.4], [0, y, -12.4]); hop(P, 'zoom leap', 'run', [0, y, -16.15], [0, y2, -21.7]); for (const z of [-8.6, -10.4, -12.2, -14]) fish(P, 0, y + 0.2, z); arc(P, [0, y, -16.1], [0, y2, -21.7], 3, 0.7); for (const [k, x, z] of [['teapot', 1.7, -14.9], ['bottle', -1.9, -15.4]]) prop(P, k, x, y, z); D.bubbleRow(T, P, 8.5, 14.5, -2, -18, y - 6, 4, 1.7); D.bubbleRow(T, P, -14, -8, -2, -18, y - 5, 4, 1.7); }

  // ================= 6b DRYING HALL =================
  { const P = place('Drying Hall', F['Market Halls'], 0, 2.5, W + 0.03), X = 5, y2 = 16.1; D.hall(P, -X, X, -23, -38, y2, low(P, -X, X, -23, -38)); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) if (i !== 1 && (s > 0 || i !== 3)) D.bubble(P, s * 4.0, y2, -24.6 - i * 2.9, 0.82, { eyes: 5 });
    // a low bench of towels right across: under it is quicker
    { const z = -28.6, g = 0.225; P.box(L.PLASTER, 0, y2 + g, z, 3.0, 0.14, 0.8, C.lime, { bevel: 0.02, col: SURF.STONE }); for (const s of [-1, 1]) P.box(L.PLASTER, s * 2.6, y2, z, 2.3, 0.75, 0.8, C.stone, { bevel: 0.03, col: SURF.STONE }); const c = [C.coral, 0xffffff, C.turq, C.sun, 0xffffff, C.deep]; for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) P.box(L.FABRIC, -1.18 + i * 0.47, y2 + g + 0.14 + k * 0.09, z, 0.42, 0.085, 0.6, c[(i + k * 2) % 6], { bevel: 0.03, dirt: 0 }); P.colBox(0, y2 + g + 0.14, z, 2.9, 0.27, 0.62, SURF.STONE); P.box(L.IZNIK, 0, y2 + g + 0.02, z + 0.405, 2.9, 0.1, 0.012, C.turq, { bevel: 0, dirt: 0 }); hop(P, 'under the towels', 'slide', [0, y2, z + 1.2], [0, y2, z - 1.3]); fish(P, 0, y2 + 0.12, z - 0.9); }
    // boiler house: two big jumps for a golden one
    P.box(L.PLASTER, -2.6, y2, -34.4, 1.3, 1.0, 1.4, C.stone, { bevel: 0.03, col: SURF.STONE }); P.box(L.PLASTER, -3.9, y2, -34.4, 1.4, 2.1, 1.5, C.stone, { bevel: 0.03, col: SURF.STONE }); P.box(L.IZNIK, -3.9, y2 + 1.75, -34.4, 1.42, 0.2, 1.52, C.turq, { bevel: 0 }); out.gold.push(P.at(-3.9, y2 + 2.55, -34.4));
    for (const z of [-31.6, -33.6, -35.6]) fish(P, 0, y2 + 0.2, z); for (const [k, x, z] of [['crate', 1.9, -31.2], ['tin', 2.1, -36.2]]) prop(P, k, x, y2, z);
    // three caps on towers
    const cs = [[0.6, -42.4, 15.7], [-0.6, -46.8, 15.15], [0.5, -51.2, 14.6]], r = 1.55, h = 0.5; cs.forEach(([x, z, yt]) => { const b = low(P, x - 1, x + 1, z + 1, z - 1), y1 = yt - h - 0.14; P.lathe(L.PLASTER, x, 0, z, [[r + 0.05, b], [r - 0.1, y1 - 1.1], [r - 0.1, y1 - 0.4], [r + 0.12, y1 - 0.12], [r + 0.12, y1 + 0.1]], C.stone, { seg: 24 }); P.lathe(L.IZNIK, x, 0, z, [[r - 0.085, y1 - 0.8], [r - 0.085, y1 - 0.5]], C.turq, { seg: 24, dirt: 0 }); P.colBox(x, b, z, 1.9, y1 - b - 0.05, 1.9, SURF.STONE); D.cap(P, x, y1 + 0.08, z, r, h, { tint: 0xe2ead0 }); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; D.arch(P.sub(x + Math.sin(a) * (r - 0.02), 0, z + Math.cos(a) * (r - 0.02), a), 0, y1 - 3.4, 0.55, 1.5, { sill: false }); } });
    const q = (i, d) => [cs[i][0], cs[i][2], cs[i][1] + d]; hop(P, 'first cap', 'run', [0, y2, -37.65], q(0, 0.1)); hop(P, 'second cap', 'run', q(0, -0.5), q(1, 0.1)); hop(P, 'third cap', 'run', q(1, -0.5), q(2, 0.1)); hop(P, 'down to the towels', 'run', q(2, -0.5), [0, 13.9, -55.6]); arc(P, [0, y2, -37.6], q(0, 0), 2, 0.6); arc(P, q(0, -0.5), q(1, 0), 2, 0.6); arc(P, q(1, -0.5), q(2, 0), 2, 0.6);
    D.bubbleRow(T, P, 8.0, 14.0, -24, -50, y2 - 6, 6, 1.8); }

  // ================= 7 TOWEL TERRACE =================
  { const P = place('Towel Terrace', F['Drying Hall'], 0, -54.7, W - 0.04), X = 4.8, y = 13.9, e = -5.2, yl = y - 3.3, ye = y - 1.6, zE = e - 3.6; occupy(P, -X, X, 0, zE); occupy(P, X, 30, 2, zE - 16); D.hall(P, -X, X, 0, e, y, low(P, -X, X, 0, e)); D.hall(P, -X, X, e, zE, yl, low(P, -X, X, e, zE), { sides: 'lr', top: C.shade }); cp(P, 0, y, -1.7, 'Towel Terrace');
    for (const s of [-1, 1]) { D.kerb(P, s * (X - 0.12), 0, s * (X - 0.12), e, y); D.kerb(P, s * (X - 0.12), e, s * (X - 0.12), zE, yl, 0.6); } D.towelRack(P, -3.5, y, -2.6, 1.3, [C.turq, 0xffffff, C.coral, C.sun]); D.towelRack(P, 3.6, y, -3.4, -1.3, [C.sun, C.coral, 0xffffff]);
    const st = [[e - 0.02, y - 1.05, 0x1233d6, 0xffffff, 2.6]], drop = 0.4, w = 3.2; st.forEach(([z, yy, c1, c2, dep], i) => { K.awning(P.sub(0, 0, z, PI), 0, yy, 0, w, dep, drop, c1, c2); if (i) { for (const x of [-1, 1]) { mast(P, x * (w / 2 - 0.04), yl, z, yy - yl); mast(P, x * (w / 2 - 0.04), yl, z - dep, yy - drop - yl); } } D.soap(P, 0, yl, z - 1.1, 1.9, 0.4, 0.7); });
    const mid = i => [0, st[i][1] - drop * 0.52 - 0.03, st[i][0] - st[i][4] * 0.5]; hop(P, 'blue awning', 'drop', [0, y, e + 0.35], mid(0)); hop(P, 'boing', 'bounce', mid(0), [0, ye, zE - 0.6]); st.forEach((s, i) => { fish(P, 0, mid(i)[1] + 1.0, mid(i)[2]); if (i < 0) fish(P, 0, mid(i)[1] + 1.35, mid(i)[2] - 1.4); });
    D.soap(P, 3.4, yl, zE + 0.7, 1.2, 0.6, 0.9); D.soap(P, 3.6, yl + 0.6, zE + 0.6, 0.8, 0.5, 0.7); // way back up
    prop(P, 'basket', 1.8, y, -1.2); prop(P, 'bottle', -1.6, y, -4.5);
    // ---- the quiet corner: cushions, sunshine, a box ----
    const zq = zE - 7.4; occupy(P, -X, X, zE, zq); D.hall(P, -X, X, zE, zq, ye, low(P, -X, X, zE, zq)); for (const s of [-1, 1]) D.kerb(P, s * (X - 0.12), zE, s * (X - 0.12), zq, ye, 0.5); D.kerb(P, -X, zq + 0.12, X, zq + 0.12, ye, 0.5); D.mat(P, 0, ye, zE - 4.9, 2.4, 2.4, 0.1); for (const [x, z, a, c] of [[-1.7, -4.2, 0.4, C.coral], [1.8, -5.4, -0.3, 0x1fd6d2], [-1.6, -5.9, 0.2, 0xe2a02c]]) K.cushion(P, x, ye, zE + z, 0.6, 0.55, 0.17, a, c, L.FABRIC); pots(P, [[-4.0, ye, zE - 6.6, 1, 1.5], [4.0, ye, zE - 6.6, 0, 1.5], [3.9, ye, zE - 1, 2, 1.2]]);
    out.box = { P, y: ye, z: zE - 5.0 }; fish(P, 0, ye + 0.2, zE - 2.2); fish(P, 0, ye + 0.2, zE - 3.5); D.bubbleRow(T, P, 7.6, 13.6, -1, -20, y - 6, 4, 1.8); D.bubbleRow(T, P, -13.4, -7.6, -6, -24, y - 5.4, 4, 1.7); cloth(P, [-4.5, ye + 1.9, zE - 5.9], [-2.6, ye + 1.9, zE - 6.4], 1.2, C.turq); cloth(P, [2.6, ye + 1.9, zE - 6.4], [4.5, ye + 1.9, zE - 5.9], 1.2, C.coral); for (const s of [-1, 1]) { mast(P, s * 4.5, ye, zE - 5.9, 1.95); mast(P, s * 2.6, ye, zE - 6.4, 1.95); }
    out.next = zq; }

  // ================= 8 GRAND HALL =================
  { const B = out.box, P = place('Grand Hall', B.P, 0, out.next - 8.6, W), X = 8, y = 17.4, zc = -10.9, r = 7.2, h = 2.3; occupy(P, -X, X, 0, -20); occupy(P, X, 30, 8, -20); D.hall(P, -X, X, 0, -20, y, low(P, -X, X, 0, -20), { rows: 3 }); D.cap(P, 0, y, zc, r, h, { big: true, drum: 0 });
    const g = gadget({ type: 'box', pos: B.P.at(0, B.y, B.z), to: P.at(0, y, -1.8), h: 2.0 }); hop(B.P, 'just a box', 'box', [0, B.y, B.z + 1.6], [0, y, -1.8], P, { g }); { const A = B.P.at(0, B.y, B.z), Z = P.at(0, y, -1.8); for (let i = 1; i < 6; i++) { const t = i / 6, p = A.clone().lerp(Z, t); p.y = A.y + (Z.y - A.y) * t + (4 * 3.6) * t * (1 - t) + 0.2; out.fish.push({ pos: p }); } }
    cp(P, 0, y, -1.9, 'Grand Hall', 2.4); hop(P, 'up the grand dome', 'walk', [0, y, -2.9], [0, y + h, zc]); hop(P, 'down the grand dome', 'walk', [0, y + h, zc - 0.3], [0, y, -18.4]); hop(P, 'sea leap', 'run', [0, y, -19.65], [0, 16.0, -25.2]);
    for (const z of [-4.6, -6.7, -8.8, -10.9, -13, -15.1, -17.2]) fish(P, 0, y + D.capY(r, h, Math.abs(z - zc)) + 0.2, z); arc(P, [0, y, -19.6], [0, 16.0, -25.2], 3, 0.7); for (let i = 0; i < 6; i++) { const a = 0.5 + i * PI / 3 + (i > 2 ? 0 : 0), d = 5.2, x = Math.cos(a) * d; if (Math.abs(x) > 1.4) D.star(P, x, y + D.capY(r, h, d) - 0.01, zc - Math.sin(a) * d, 0.42); }
    for (const s of [-1, 1]) for (const z of [-1.6, -18.2]) D.bubble(P, s * 6.7, y, z, 0.85, { eyes: 5 }); out.birds.push({ pos: P.at(-6.7, y, -5.4), n: 3, kind: 'gull' }); prop(P, 'ball', 2.4, y, -1.4); }

  // ================= 9 BREAKFAST TERRACE =================
  { const P = place('Breakfast Terrace', F['Grand Hall'], 0, -24.4, W - 0.03), X = 3.4, y1 = 16.0, y2 = 15.4, y3 = 14.6; occupy(P, -X - 3, X + 3, 0, -38); occupy(P, X, 26, 0, -42); D.hall(P, -X, X, 0, -5.6, y1, low(P, -X, X, 0, -5)); D.hall(P, -X, X, -9.6, -15.2, y2, low(P, -X, X, -9, -15)); strip(P, 0, -1.6, 0, -4.4, y1); hop(P, 'gull steps', 'run', [0, y1, -5.25], [0, y2, -10.6]); arc(P, [0, y1, -5.2], [0, y2, -10.6], 3, 0.7);
    const via = [pigeon(P, 0, y2 + 0.8, -17.6), pigeon(P, 0.3, y2 + 0.95, -20.4)]; hop(P, 'last pigeons', 'pigeon', [0, y2, -14.85], [0, y3, -24.4], P, { via }); fish(P, 0.1, y2 + 1.95, -19); fish(P, 0.2, y2 + 1.7, -22);
    const E = 6; D.hall(P, -E, E, -23.4, -37, y3, low(P, -E, E, -23, -37)); for (const s of [-1, 1]) { D.kerb(P, s * (E - 0.12), -23.4, s * (E - 0.12), -37, y3); for (let i = 0; i < 3; i++) D.bubble(P, s * 4.7, y3, -26.4 - i * 3.6, 0.95, { eyes: 6 }); } D.kerb(P, -E, -36.88, E, -36.88, y3); D.mat(P, 0, y3, -31.2, 2.6, 2.6, 0.78); hop(P, 'breakfast', 'walk', [0, y3, -25.2], [0, y3, -30.6]); for (const z of [-26.2, -27.6, -29]) fish(P, 0, y3 + 0.2, z); out.goal = { pos: P.at(0, y3, -31.2), radius: 1.2 };
    for (const [x, z, a, c] of [[-2.2, -31.6, 0.4, C.coral], [2.3, -30.8, -0.3, 0x1fd6d2]]) K.cushion(P, x, y3, z, 0.6, 0.55, 0.17, a, c, L.FABRIC); pots(P, [[-5.2, y3, -24.4, 1, 1.5], [5.2, y3, -24.4, 0, 1.5], [-2.8, y3, -35.8, 2, 1.4], [2.8, y3, -35.8, 1, 1.4]]); prop(P, 'teapot', -2.4, y3, -29.4); prop(P, 'tea', -2.1, y3, -29.7); out.birds.push({ pos: P.at(-3, y3 + 0.24, -36.88), n: 4, kind: 'gull', line: P.yaw() + PI / 2 }); }
  // enough is enough: thin the sardine lines and the bric-a-brac evenly
  out.fish = out.fish.filter((_, i) => i % 4 !== 3); out.props = out.props.filter((_, i) => i % 3 !== 2); return out;
}
