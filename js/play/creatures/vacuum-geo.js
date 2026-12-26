// Shapes of the monster: a 1960s canister with a Buick grin, tail fins and sled runners, and a wide power head that is its face.
// Local axes: +z forward, +y up. aM.w * 8 = pattern: 1 enamel, 2 chrome, 3 rubber, 4 bag cloth, 5 dark inside, 6 bristle.
import * as THREE from 'three';
import { Geo, V, at, mirrorX, curve, hex, lerp, smooth, sat, TAU, rng } from './lib.js';
export const RED = hex(0xa30630), CREAM = hex(0xe6eef8), CHROME = [.74, .73, .71], BLACK = [.012, .011, .012], RUBBER = [.028, .026, .027], BRIS = hex(0xeaf4ff);
const EN = (c, ao) => ({ col: c, m: [0, .13, 0, 1], ao }), CH = { col: CHROME, m: [1, .09, 0, 2] }, RU = { col: RUBBER, m: [0, .55, 0, 3] }, IN = { col: [.03, .012, .012], m: [0, .8, 0, 5] };
const sp = (v, n) => Math.sign(v) * Math.pow(Math.abs(v), n), PI = Math.PI;

export const PORT = V(0, .47, .36), PORT_D = V(0, .88, .475).normalize(), TAIL = V(0, .02, -1.12), BAG = { base: V(0, .40, -.30), top: V(0, 1.42, -.80) };
const sec = curve([[-1.10, .17, .16, .07], [-.98, .28, .26, .055], [-.6, .44, .41, .02], [-.1, .535, .48, 0], [.35, .54, .47, -.01], [.68, .485, .395, -.035], [.87, .42, .315, -.055], [.96, .385, .275, -.06]]);
const skin = (z, th, k, o) => { const [rx, ry, cy] = sec(z), c = Math.cos(th), s = Math.sin(th); return o.set(rx * k * sp(c, .86), cy + ry * k * sp(s, .86), z); };
const belt = z => lerp(-.42, .30, smooth(.95, -1.0, z)) + .10 * Math.sin(z * 2.6);

// boss: a fatter, taller bag and a handle that makes room for it
export function bodyGeo(lo, boss) {
  const g = new Geo(), q = lo ? .56 : .86, N = n => Math.max(4, Math.round(n * q)), zz = u => lerp(-1.10, .96, u), line = (z, side, k = 1.012) => { const p = skin(z, belt(z), k, V()); p.x *= side; return p; };
  // two-tone shell, split along a sweeping belt line
  const under = (u, v, p) => 1 - .62 * sat(-(p.y + .05) * 2.4);
  g.surf(N(44), N(26), (u, v, o) => { const z = zz(u), b = belt(z); return skin(z, lerp(b, PI - b, v), 1, o); }, { ...EN(RED), ao: (u, v, p) => 1 - .5 * smooth(.42, .1, Math.hypot(p.x, (p.z + .32))) * (p.y > .2 ? 1 : 0) });
  g.surf(N(44), N(16), (u, v, o) => { const z = zz(u), b = belt(z); return skin(z, lerp(-PI - b, b, v), 1, o); }, { ...EN(CREAM), ao: under });
  for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= N(40); i++) pts.push(line(lerp(.95, -1.08, i / N(40)), s)); g.tube(pts, u => .017 * (1 - .6 * u) + .004, 6, CH);
    // three portholes and a spear
    for (let k = 0; k < 3; k++) { const z = .52 - k * .17, p = skin(z, .20 + k * .015, .995, V()), r = .052 - k * .006; p.x *= s; const m = at(p.x, p.y, p.z, 0, 0, -s * (PI / 2 - .10)); g.lathe([[r * .74, .004], [r * .74, .018], [r, .022], [r * 1.12, .006], [r * 1.1, -.03]].reverse(), N(16), { ...CH, mat: m }); g.lathe([[r * .76, .002], [0, .004]], N(12), { ...IN, mat: m }); }
    { const pts = []; for (let i = 0; i <= N(16); i++) pts.push(((z) => { const p = skin(z, .13, 1.01, V()); p.x *= s; return p; })(lerp(.02, -.78, i / N(16)))); g.tube(pts, u => .003 + .013 * Math.sin(PI * Math.pow(u, .6)), 5, CH); }
    // tail fin and its bullet lamp
    const fin = curve([[0, -.18, 0], [.35, -.50, .10], [.7, -.86, .27], [1, -1.14, .37]]);
    g.surf(N(16), N(12), (u, v, o) => { const [z, h] = fin(u), a = 1 - Math.abs(2 * v - 1), sd = v < .5 ? 1 : -1, [rx, ry, cy] = sec(Math.max(z, -1.08)), b = skin(Math.max(z, -1.08), 1.02, .97, V()); const w = .062 * (1 - .55 * a) * Math.min(1, u * 4) * Math.sqrt(Math.max(0, 1 - Math.pow(a, 6))); return o.set(s * (b.x + .07 * a * h * 3) + sd * w, b.y - .03 + a * (h + .03), z - a * .06 * u); }, { ...EN(RED), center: V(s * .3, .3, -.7) });
    { const pts = []; for (let i = 0; i <= N(12); i++) { const [z, h] = fin(i / N(12)), b = skin(Math.max(z, -1.08), 1.02, .97, V()); pts.push(V(s * (b.x + .07 * h * 3), b.y + h + .004, z - .06 * i / N(12))); } g.tube(pts, .009, 5, CH); }
    { const b = skin(-1.08, 1.02, .97, V()), m = at(s * (b.x + .035), b.y + .17, -1.16, -PI / 2 - .08); g.lathe([[.030, -.06], [.066, -.02], [.070, .02], [.058, .028]], N(16), { ...CH, mat: m }); g.lathe([[.056, .018], [.050, .06], [.026, .135], [0, .16]], N(14), { col: [.80, .008, .006], m: [0, .1, .13, 0], mat: m }); g.surf(N(4), N(10), (u, v, o) => { const r = lerp(.055, .03, u); return o.set(s * (b.x + .035) + Math.cos(v * TAU) * r, b.y + .17 + Math.sin(v * TAU) * r * 1.6, lerp(-1.13, -.82, u)); }, EN(RED)); }
    // sled runners
    { const pts = [], k = N(26); for (let i = 0; i <= k; i++) { const u = i / k, z = lerp(-.86, .92, u), e = Math.pow(smooth(.62, 1, u), 1.5) * .26 + Math.pow(smooth(.16, 0, u), 1.5) * .10; pts.push(V(s * (.33 + .03 * Math.sin(u * PI)), -.665 + e, z)); } g.tube(pts, .021, 8, CH); for (const z of [-.5, .42]) g.tube([V(s * .335, -.66, z), V(s * .34, -.54, z * .96), V(s * .28, -.38, z * .9)], .015, 6, CH); }
  }
  // band, latches
  for (const [z, r] of [[.05, .016], [.085, .009]]) { const pts = []; for (let i = 0; i <= N(48); i++) pts.push(skin(z, i / N(48) * TAU, 1.006, V())); g.tube(pts, r, 5, { ...CH, closed: true }); }
  for (const s of [-1, 1]) for (const [h, y] of [[.10, .02], [.05, .075]]) { const p = skin(.07, .42, 1.02, V()); g.add(new THREE.BoxGeometry(.03, h, .06), { ...CH, mat: at(s * p.x, p.y + y - .03, .07, 0, 0, s * .25) }); }
  // the grin: a black oval with curved chrome teeth
  { const [rx, ry, cy] = sec(.96), z0 = .955, ov = (a, k, z) => V(rx * k * sp(Math.cos(a), .8), cy + ry * k * sp(Math.sin(a), .8), z); const ring = (k, z, r) => { const p = []; for (let i = 0; i <= N(44); i++) p.push(ov(i / N(44) * TAU, k, z)); g.tube(p, r, 7, { ...CH, closed: true }); }; ring(.985, z0 + .012, .030); ring(.80, z0 + .03, .014);
    g.surf(3, N(28), (u, v, o) => { const p = ov(v * TAU, Math.max(.001, u), z0 - .10 * (1 - u * u)); return o.copy(p); }, { col: (u) => [.09 - .08 * u, .006, .004], m: (u) => [0, .7, .16 * (1 - u) * (1 - u), 5], flip: false, center: V(0, 0, 0) });
    const n = 9; for (let i = 0; i < n; i++) { const x = lerp(-.76, .76, i / (n - 1)) * rx, yy = ry * .80 * Math.pow(1 - Math.pow(Math.abs(x / rx), 2.5), .4), pts = [], k = 7; for (let j = 0; j <= k; j++) { const t = j / k * 2 - 1; pts.push(V(x * (1 + .05 * (1 - t * t)), cy + t * yy, z0 + .015 + .085 * (1 - t * t) * (1 - .4 * (x / rx) ** 2))); } g.tube(pts, u => .012 + .017 * Math.pow(Math.sin(PI * u), .7), 8, CH); } }
  // hose port, tail exhaust, plug of the cord
  { const m = at(PORT.x, PORT.y - .07, PORT.z - .035, Math.acos(PORT_D.y)); g.lathe([[.20, -.02], [.205, .035], [.16, .055], [.15, .10], [.132, .115], [.128, .22]], N(26), { ...CH, mat: m }); }
  { const m = at(0, .07, -1.08, -PI / 2); g.lathe([[.175, -.02], [.18, .02], [.165, .035], [.15, .03]], N(22), { ...CH, mat: m }); g.lathe([[.15, .02], [.10, -.05], [0, -.06]], N(16), { ...IN, mat: m }); for (const r of [.118, .078, .038]) { const p = []; for (let i = 0; i <= N(22); i++) p.push(V(Math.cos(i / N(22) * TAU) * r, .07 + Math.sin(i / N(22) * TAU) * r, -1.10)); g.tube(p, .010, 5, { ...CH, closed: true }); } }
  // handle with a rubber grip, spring that holds the bag
  { const h = curve([[0, .30, -.93], [.25, .85, -1.16], [.55, 1.45, -1.18], [.75, 1.74, -1.02], [1, 1.80, -.72]]), pts = [], k = N(30); for (let i = 0; i <= k; i++) { const [y, z] = h(i / k); pts.push(V(0, y, z - (boss ? .40 * smooth(.1, .5, i / k) : 0))); } g.tube(pts.slice(0, Math.round(k * .82)), .020, 8, CH); g.tube(pts.slice(Math.round(k * .8)), u => .030 + .004 * Math.sin(u * 40), 8, RU); g.ball(0, 1.80, boss ? -1.12 : -.72, .032, .032, .032, { ...RU, nu: 6, nv: 8 });
    const a = V(0, 1.72, boss ? -1.26 : -.86), b = V(0, BAG.top.y + .05, BAG.top.z), sg = [], w = 7; for (let i = 0; i <= N(56); i++) { const t = i / N(56); sg.push(V().copy(a).lerp(b, t).add(V(Math.cos(t * w * TAU) * .018, 0, Math.sin(t * w * TAU) * .018))); } g.tube(sg, .0045, 4, CH); }
  // the bag. aX = swell weight, along 0..1, angle, 1
  { const fat = boss ? 1.42 : 1, r = curve([[0, .20], [.10, .30], [.34, .43], [.62, .37], [.84, .20], [.94, .085], [1, .075]]), ax = u => V(0, lerp(BAG.base.y, BAG.top.y, u), lerp(BAG.base.z, BAG.top.z, Math.pow(u, 1.25)) - .10 * Math.sin(u * PI)), nu = N(30), nv = N(36), P = (u, v, o) => { const c = ax(u), [R] = r(u), a = v * TAU; const f = lerp(1, fat, Math.sin(PI * Math.min(1, u * 1.02))); return o.set(c.x + Math.cos(a) * R * 1.02 * f, c.y, c.z + Math.sin(a) * R * .88 * f - (fat - 1) * .30 * Math.sin(PI * u)); };
    g.surf(nu, nv, P, { col: [1, 1, 1], m: [0, .92, 0, 4], x: (u, v) => [Math.sin(PI * sat(u * .97 + .02)), u, v, 1], ao: u => .45 + .55 * smooth(0, .22, u) });
    g.lathe([[.21, -.03], [.225, 0], [.205, .035], [.17, .03]], N(24), { ...CH, mat: at(0, BAG.base.y + .015, BAG.base.z - .01, -.12) }); g.add(new THREE.BoxGeometry(.21, .045, .05), { ...CH, mat: at(0, BAG.top.y + .01, BAG.top.z) }); }
  return g.build();
}

// Big Red only: factory plates on the flanks, two exhaust stacks, ports of the extra hoses. Drawn with the shared gadget material (aX.w = pattern).
export const PORT2 = s => V(s * .40, .34, -.02), PORT2_D = s => V(s * .80, .58, .12).normalize(), STACK = s => V(s * .66, 1.22, -.74);
export function bossGeo(lo) {
  const g = new Geo(), N = n => Math.max(6, Math.round(n * (lo ? .6 : 1))), Cr = { col: CHROME, m: [1, .16, 0, 0], x: [0, 0, 0, 0] }, Bk = { col: BLACK, m: [0, .8, 0, 0], x: [0, 0, 0, 0] };
  for (const s of [-1, 1]) {
    g.surf(N(6), N(14), (u, v, o) => { skin(lerp(-.76, -.10, s > 0 ? 1 - v : v), lerp(-.62, -.17, u), 1.022, o); o.x *= s; return o; }, { col: [.80, .78, .16], m: [1, .28, 0, 0], x: (u, v) => [v, u, 0, 49], center: V(0, 0, -.3) });
    for (const [a, z] of [[-.58, -.73], [-.58, -.13], [-.21, -.73], [-.21, -.13]]) { const p = skin(z, a, 1.03, V()); g.ball(s * p.x, p.y, p.z, .014, .014, .014, { ...Cr, nu: 4, nv: 6 }); }
    const b = STACK(s), pts = [V(s * .34, .24, -.60), V(s * .58, .40, -.66), V(s * .66, .66, -.72), V(s * .66, .95, -.74), b]; g.tube(pts, .050, N(12), Cr); g.lathe([[.050, 0], [.062, .02], [.062, .06], [.046, .065], [.044, -.05]], N(14), { ...Cr, mat: at(b.x, b.y - .03, b.z) }); g.lathe([[.044, .02], [0, .02]], N(10), { ...Bk, mat: at(b.x, b.y - .03, b.z) });
    const p = PORT2(s), d = PORT2_D(s), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d); g.lathe([[.15, -.06], [.155, .03], [.125, .045], [.115, .14], [.10, .145]], N(20), { ...Cr, mat: new THREE.Matrix4().compose(p, q, V(1, 1, 1)) });
  }
  return g.build();
}

// Head. aX: x = 1 jaw, 2 eyelid, 3 roller; for bristles y = 0 root .. 1 tip, z = phase; w = bristle length.
export const HW = .60, EYE = V(0, .335, .075), EYE_R = .150, SOCK = V(0, .20, -.27), SOCK_D = V(0, .62, -.785).normalize(), HINGE = V(0, .015, -.24), MOUTH = V(0, .07, .16);
const hood = curve([[0, .02, -.30], [.16, .15, -.325], [.34, .265, -.22], [.55, .275, .02], [.75, .225, .20], [.90, .155, .315], [1, .085, .352]]), taper = x => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 3.4)), .40);
const hoodP = (x, v, k, o) => { const [y, z] = hood(v), t = taper(x), z0 = -.02; return o.set(x * HW * (k > 1 ? k : 1), .02 + (y - .02) * lerp(.05, 1, t) * k, z0 + (z - z0) * lerp(.10, 1, t) * k); };
const xs = u => { const t = u * 2 - 1; return Math.sin(t * PI / 2) * .5 + t * .5; };
export function headGeo(lo) {
  const g = new Geo(), q = lo ? .6 : 1, N = n => Math.max(4, Math.round(n * q)), J = [1, 0, 0, 0], R = rng(12);
  g.surf(N(48), N(26), (u, v, o) => hoodP(xs(u), v, 1, o), { ...EN(RED), center: V(0, .05, 0), ao: (u, v, p) => 1 - .45 * smooth(.24, .12, Math.hypot(p.x - EYE.x, p.z - EYE.z)) });
  g.surf(N(28), N(12), (u, v, o) => hoodP(xs(u) * .97, lerp(.04, .985, v), .90, o), { ...IN, center: V(0, .05, 0), inside: true, col: (u, v) => { const k = Math.pow(v, 1.6); return [.02 + .22 * k, .006 + .02 * k, .008 + .025 * k]; }, m: [0, .42, 0, 5], ao: (u, v) => .15 + .7 * v });
  const lip = (v, k, dy, dz) => { const p = [], n = N(44); for (let i = 0; i <= n; i++) { const a = hoodP(xs(.012 + .976 * i / n), v, k, V()); a.y += dy; a.z += dz; p.push(a); } return p; };
  g.tube(lip(1, 1, -.004, .004), .024, 8, CH); g.tube(lip(.80, 1.012, 0, 0), .010, 6, CH); g.tube(lip(.02, 1, 0, 0), .014, 6, CH);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const p = []; for (let i = 0; i <= 8; i++) p.push(hoodP(s * (.34 + k * .085), lerp(.36 + k * .02, .70 - k * .03, i / 8), 1.012, V())); g.tube(p, u => .0095 * Math.sin(PI * lerp(.08, .92, u)), 5, CH); }   // speed lines
  // lower jaw: a shallow tray that repeats the hood's outline
  const jaw = (u, v, y, k, o) => { const x = xs(u), t = taper(x); return o.set(x * HW * k, y, -.02 + (lerp(-.27, .335 * k, v) + .02) * lerp(.10, 1, t)); };
  g.surf(N(36), 6, (u, v, o) => jaw(u, v, -.075 + .035 * Math.pow(Math.abs(v * 2 - 1), 3), 1, o), { ...EN(CREAM), flip: undefined, center: V(0, .3, 0), x: J, ao: .6 });
  g.surf(N(28), 5, (u, v, o) => jaw(u, v, -.028 - .02 * Math.sin(v * PI), .97, o), { ...IN, center: V(0, -.4, 0), x: J, col: (u, v) => [.02 + .20 * v * v, .008, .010], m: [0, .4, 0, 5], ao: (u, v) => .2 + .6 * v });
  { const p = [], n = N(44); for (let i = 0; i <= n; i++) { const a = jaw(.012 + .976 * i / n, 1, -.045, 1.005, V()); p.push(a); } g.tube(p, .030, 8, { ...RU, x: J }); const c = p.map(a => V(a.x * 1.012, a.y - .012, a.z + .026)); g.tube(c, .010, 5, { ...CH, x: J }); }
  // tongue: the beater bar with two spirals of brush
  { const n = N(20); g.surf(n, N(12), (u, v, o) => o.set(lerp(-.47, .47, u), .055 + Math.cos(v * TAU) * .052, -.03 + Math.sin(v * TAU) * .052), { col: hex(0x5b6a88), m: [0, .5, 0, 0], x: [3, 0, 0, 0], ao: .5, center: V(0, .055, -.03) });
    const rows = lo ? 20 : 24; for (let w = 0; w < 2; w++) for (let i = 0; i < rows; i++) { const u = i / (rows - 1), a = u * TAU * 1.5 + w * PI; tuft(g, V(lerp(-.45, .45, u), .055, -.03), V(0, Math.cos(a), Math.sin(a)), .05, .055, 2, R, [3, 0], hex(0x1c1a1a), .011); } }
  // teeth: bristle fangs, longest at the corners and in the middle
  const nT = lo ? 15 : 23; for (let i = 0; i < nT; i++) { const u = i / (nT - 1), x = lerp(-.93, .93, u), ax = Math.abs(x), L = .105 + .125 * smooth(.42, .70, ax) * (1 - .75 * smooth(.76, .95, ax)) + .035 * smooth(.25, 0, ax) + .025 * R(); const p = hoodP(x, .985, .955, V()); tuft(g, p, V(-x * .10, -1, -.16 - .1 * R()).normalize(), .004, L, lo ? 4 : 7, R, [0, 1], BRIS, .024); }
  for (let i = 0; i < nT - 3; i++) { const u = (i + .5) / (nT - 3), p = jaw(sat(.04 + .92 * u), .955, -.032, .97, V()), ax = Math.abs(p.x / HW), L = .075 + .085 * smooth(.25, .52, ax) * (1 - smooth(.60, .8, ax)) + .02 * R(); tuft(g, p, V(-p.x * .12, 1, -.14 - .1 * R()).normalize(), .004, L, lo ? 3 : 6, R, [1, 1], BRIS, .022); }
  // neck joint and the lamp's nacelle, with a visor for a brow
  { const m = at(SOCK.x, SOCK.y, SOCK.z, -Math.acos(SOCK_D.y)); g.lathe([[.17, -.10], [.165, .0], [.135, .02], [.13, .06], [.118, .075], [.115, .16]], N(24), { ...CH, mat: m }); }
  g.surf(N(18), N(20), (u, v, o) => { const a = v * TAU, r = lerp(EYE_R * 1.12, .02, Math.pow(u, 1.9)), z = lerp(EYE.z + .055, EYE.z - .40, u); return o.set(Math.cos(a) * r, EYE.y - .03 * u + Math.sin(a) * r * (1 - .1 * u) - u * u * .05, z); }, { ...EN(RED), center: V(0, EYE.y, 0) });
  { const m = at(EYE.x, EYE.y, EYE.z + .055, PI / 2); g.lathe([[EYE_R * 1.16, -.03], [EYE_R * 1.22, 0], [EYE_R * 1.16, .032], [EYE_R * 1.00, .036], [EYE_R * .98, .01]], N(30), { ...CH, mat: m }); }
  g.surf(N(12), N(22), (u, v, o) => { const a = lerp(.16, PI - .16, v), b = lerp(.02, 1.18, u), r = EYE_R * 1.24, k = r * Math.sin(b + .35); return o.set(EYE.x + Math.cos(a) * r * Math.sin(Math.PI / 2 - b * .0) * Math.cos(b * .0) * Math.pow(Math.cos(b * .78), .5), EYE.y + Math.sin(a) * r * Math.pow(Math.cos(b * .78), .5) + .012, EYE.z + .045 + Math.sin(b) * r * .72); }, { ...CH, x: [2, 0, 0, 0], center: EYE, m: [1, .12, 0, 2] });
  g.surf(N(12), N(22), (u, v, o) => { const a = lerp(.16, PI - .16, v), b = lerp(.02, 1.18, u), r = EYE_R * 1.21; return o.set(EYE.x + Math.cos(a) * r * Math.pow(Math.cos(b * .78), .5), EYE.y + Math.sin(a) * r * Math.pow(Math.cos(b * .78), .5) + .010, EYE.z + .045 + Math.sin(b) * r * .71); }, { ...EN(RED), x: [2, 0, 0, 0], center: EYE, inside: true });
  return g.build();
}
function tuft(g, p, d, w0, len, n, R, [part, bend], col, spread) {
  const s = V(1, 0, 0), f = V().crossVectors(d, s).normalize();
  for (let k = 0; k < n; k++) { const a = R() * TAU, r = Math.sqrt(R()) * spread, b = V().copy(p).addScaledVector(s, Math.cos(a) * r).addScaledVector(f, Math.sin(a) * r * .5).addScaledVector(d, w0), L = len * (.78 + .32 * R()) * (1 - .35 * r / spread), t = V().copy(p).addScaledVector(s, Math.cos(a) * r * .16).addScaledVector(d, w0 + L), ph = R(), c = .55 + .6 * R();
    g.tube([b, V().copy(b).lerp(t, .55), t], u => (bend ? .0090 : .005) * (1 - .93 * u) + .0004, 3, { col: u => col.map(q => q * c * (.45 + .65 * u)), m: [0, .38, 0, 6], x: (u) => [part, bend * u, ph, L], ao: u => .45 + .55 * u }); }
}

// Unit tube for the shader-driven hose and cord: position = (t, angle, 0). aX.x = 1 marks plug vertices, given as offsets in the end frame.
export function tubeGeo(rings, seg, plug) {
  const g = new Geo(), base = 0; for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { g.vert(V(i / rings, j / seg * TAU, 0), V(0, 1, 0), { col: [1, 1, 1], m: [0, .5, 0, 0], x: [0, 0, 0, 0] }); if (i && j < seg) { const a = base + (i - 1) * (seg + 1) + j, b = a + seg + 1; g.i.push(a, a + 1, b, b, a + 1, b + 1); } }
  if (plug) { const o = { x: [1, 0, 0, 0] }; g.lathe([[0, 0], [.028, .0], [.034, .02], [.030, .06], [.046, .075], [.050, .115], [.044, .13], [0, .132]], 14, { ...o, col: [.02, .018, .02], m: [0, .4, 0, 3] }); for (const s of [-1, 1]) g.lathe([[.0075, .125], [.0075, .185], [.004, .195], [0, .196]], 8, { ...o, col: [.9, .7, .35], m: [1, .15, 0, 2], mat: at(s * .02, 0, 0) }); }
  return g.build();
}
