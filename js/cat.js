// The cat you see: skinned body, shell fur, eyes, whiskers, collar. Motion lives in catrig.js.
import * as THREE from 'three';
import { reshape, rebone, warpHead, eyeScale, lidOf } from './breeds.js';
import { gfx } from './gfx.js';
import { sunU, SOFTSUN } from './world/softsun.js';

const ONE = new THREE.Vector3(1, 1, 1), WIDE = new THREE.Vector3(), V3 = THREE.Vector3, C = (h) => new THREE.Color(h); // sRGB hex -> linear
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// ---- small value noise for coat painting -------------------------------------------------
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t, h = (a, b, c) => hash(i + a, j + b, k + c);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * .6 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * .27 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * .13;

// ---- coats ------------------------------------------------------------------------------
// each painter gets p (rest pos, f = forward), reg {tail,head,ear,inner} and writes out.rgb (linear) + out.a (agouti ticking)
const lerpC = (o, a, b, t) => { o.r = mix(a.r, b.r, t); o.g = mix(a.g, b.g, t); o.b = mix(a.b, b.b, t); };
function stripes(x, y, f, reg) { // 0..1 dark tabby markings
  const n = fbm(x * 22 + 5, y * 22, f * 22) - .5, ax = Math.abs(x); let s = 0;
  const band = (v, w) => ss(1 - w * .8, 1 - w * .2, Math.sin(v) * .5 + .5);
  if (reg.tail > .02) s = band(reg.tail * 46 + n * 2, .62) + ss(.9, .95, reg.tail);
  else if (reg.head > .5) {
    const up = ss(.318, .332, y), m = band(ax * 520 + n * 2.5 + .6, .5) * up * ss(.268, .25, f);                 // forehead M
    const ck = band((y - .30) * 330 - (f - .235) * 120 + n * 2, .42) * ss(.018, .027, ax) * ss(.262, .24, f) * (1 - up); // cheek lines
    s = Math.max(m, ck * .85);
  } else {
    const leg = ss(.155, .12, y), body = band(f * 250 + Math.sin(y * 32) * 1.1 + n * 9 + ax * 26, .55) * ss(.05, .35, fbm(x * 30, y * 26, f * 60 + 9) + .02);
    const rings = band(y * 330 + n * 4 + f * 40, .5); s = mix(body * ss(.165, .195, y), rings * .9, leg);
    s = Math.max(s, ss(.011, .004, ax + n * .008) * ss(.225, .245, y));                                             // spine line
  }
  return Math.min(1, s);
}
function whiteMask(x, y, f, reg, k) { // bicolour bib, belly, socks, blaze. k = how high the white climbs
  const n = (fbm(x * 26 + 3, y * 26, f * 26) - .5) * .05, ax = Math.abs(x);
  if (reg.tail > .03) return 0;
  if (reg.head > .5) { const blaze = ss(.0165, .0105, ax * (1 + 0 * f) - (.3245 - y) * .55 + n * .25) * ss(.338, .322, y + n * .2); const muzzle = ss(.3065, .3015, y + ax * .12 + n * .25); return Math.max(blaze * ss(.21, .245, f), muzzle * ss(.20, .222, f)); }
  const chest = ss(.215, .195, y - (f - .09) * .62 + ax * .95 + n) * (k < 0 ? ss(.034, .026, ax + (y < .15 ? .02 : 0)) : 1), belly = ss(.182, .168, y + ax * .35 + n) * ss(.037, .029, ax + (y < .125 ? .02 : 0)), sock = ss(.085 + k, .073 + k, y + n);
  return Math.max(chest * ss(.03, .08, f), belly, sock);
}
const mixC = (o, c, t) => lerpC(o, { r: o.r, g: o.g, b: o.b }, c, Math.min(1, Math.max(0, t))), K = Object.fromEntries(Object.entries({
  snowA: '#dbd3c5', snowB: '#f0ebe2', vanA: '#dcd9d3', vanB: '#efece7', van: '#a2683f', vanD: '#7d4a2c', blueA: '#7f8794', blueB: '#656c7a', white: '#e8e5df', oliveA: '#8f9288', oliveB: '#7a7c70', ink: '#17171a', gingerA: '#b67843', gingerB: '#cb925a', gingerD: '#75391c', gingerP: '#e8cda6',
  siamA: '#ece3d4', siamB: '#d3c3ab', seal: '#33261f', silkA: '#cfc6b8', silkB: '#ebe2d2', silver: '#85858c', coal: '#060507', coalB: '#0b0a0e', smokeA: '#645e58', smokeB: '#8a8177', smokeD: '#2c2420', rust: '#7d6148', ash: '#aaa7a5', goldA: '#b8925f', goldB: '#cdab78', goldP: '#efe2c8', choc: '#1c100a', rose: '#96683e', tulip: '#c5813f', tulipD: '#a8642c', night: '#0e0c0e' }).map(([k, v]) => [k, C(v)]));
const line = (v, w) => ss(1 - w * .8, 1 - w * .2, Math.sin(v) * .5 + .5), blob = (x, y, f, a, b, c, r) => Math.hypot(x - a, y - b, f - c) / r;
// forehead M, cheek lines and the thin line from the corner of the eye
function facelines(x, y, f, n) { const ax = Math.abs(x), up = ss(.319, .327, y), m = Math.max(ss(.0030, .0014, Math.abs(ax - .0042 - (y - .322) * .10 + n * .003)), ss(.0034, .0016, Math.abs(ax - .0125 - (y - .322) * .22 + n * .003))) * up * ss(.180, .200, f), v = ss(.0030, .0014, Math.abs(y - .322 - ax * .55 + n * .003)) * ss(.0135, .0115, ax) * ss(.225, .240, f) * .8;
  const side = ss(.020, .026, ax) * ss(.262, .252, f), c = Math.max(ss(.0030, .0014, Math.abs(y - .3115 + (f - .245) * .32 + n * .004)), ss(.0030, .0014, Math.abs(y - .3000 + (f - .245) * .42 + n * .004))) * side * ss(.190, .210, f); return Math.max(m, v, c); }
// mackerel: narrow upright stripes on the flanks, bars on the legs, rings on the tail, a dark line along the back
function mackerel(x, y, f, reg) { const n = fbm(x * 20 + 5, y * 20, f * 20) - .5, ax = Math.abs(x); if (reg.tail > .02) return Math.max(line(reg.tail * 50 + n, .62), ss(.88, .93, reg.tail)); if (reg.head > .5) return Math.max(facelines(x, y, f, n), line(f * 330 + n * 3, .45) * ss(.205, .190, f) * ss(.30, .315, y) * .8);
  const leg = ss(.150, .125, y), v = f * 262 + Math.sin(y * 26 + f * 9) * .9 + n * 6.5 + (y - .2) * 14, top = ss(.150, .172, y), body = line(v, .56 * ss(.135, .20, y) + .10) * top, rings = line(y * 300 + n * 2.4, .52) * ss(.035, .055, y); return Math.max(body * (1 - leg), rings * leg, ss(.0085, .0045, ax + n * .006) * ss(.225, .245, y)); }
// Bengal: a jittered lattice of cells cut by the skin. Large cuts are rosettes (dark broken ring, warm middle), small cuts are plain spots
function rosettes(x, y, f, reg) { const s = reg.head > .5 ? 95 : y < .13 ? 62 : 46, wx = fbm(x * 40, y * 40, f * 40) - .5, X = x * s * .7 + wx * .35, Y = y * s + wx * .3, F = f * s * .74; let b = 9, id = 0; const i = Math.floor(X), j = Math.floor(Y), k = Math.floor(F);
  for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (let d = -1; d < 2; d++) { const u = i + a, v = j + c, w = k + d, h = hash(u, v, w), q = Math.hypot(u + .5 + (h - .5) * .5 - X, v + .5 + (hash(v, w, u) - .5) * .5 - Y, w + .5 + (hash(w, u, v) - .5) * .5 - F); if (q < b) { b = q; id = h; } }
  const big = s < 50, gap = big ? ss(.42, .52, noise(X * 1.7 + 3, Y * 1.7, F * 1.7 + id * 9)) : 0, ring = big ? ss(.19, .27, b) * ss(.56, .49, b) * (1 - gap * .75) : ss(.42, .34, b); return [ring, big ? ss(.30, .20, b) : 0]; }
// every cat there ever was: race codes, ghosts and boards still know the three that are away. CATS are the nine you can choose
export const ALL_CATS = [
  { id: 'pamuk', name: 'Pamuk', breed: 'Turkish Angora', blurb: 'Silk coat, plume tail. Steady paws, never misses a ledge.', eye: ['#c08a2c', '#6a4712'], pupil: .62, fur: 1.15, skin: '#d8b3aa', white: 1, stat: { speed: 1, jump: 1, balance: 1.25 },
    paint(o, x, y, f, reg) { const n = fbm(x * 14, y * 14, f * 14); lerpC(o, K.snowA, K.snowB, n); o.a = .04; } },
  { id: 'komur', name: 'K\u00f6m\u00fcr', breed: 'Bombay', blurb: 'Black as the bottom of a stove. Mostly a pair of eyes.', eye: ['#d67a24', '#8a3f0c'], pupil: .44, fur: 1, skin: '#1b1618', whisk: '#1a171b', gloss: .3, stat: { speed: 1.02, jump: 1.02, balance: 1.05 },
    paint(o, x, y, f, reg) { lerpC(o, K.coal, K.coalB, fbm(x * 18, y * 18, f * 18)); o.a = 0; } },
  { id: 'boncuk', name: 'Boncuk', breed: 'Turkish Van', blurb: 'One green eye, one blue, a borrowed red tail. Stands taller than anyone.', eye: ['#93b86a', '#446a38'], eyeL: ['#6fb0e8', '#2a62ad'], pupil: .42, fur: .95, skin: '#dcb4ab', white: 1, stat: { speed: 1, jump: 1.08, balance: 1 },
    paint(o, x, y, f, reg) { const n = fbm(x * 14, y * 14, f * 14), e = fbm(x * 45 + 2, y * 45, f * 45) - .5, ax = Math.abs(x); lerpC(o, K.vanA, K.vanB, n); o.a = .03; let d = 0;
      if (reg.head > .5) d = ss(.3275, .3325, y + e * .010 - Math.max(0, .236 - f) * .25) * ss(.0050, .0085, ax + e * .006) * ss(.262, .254, f + e * .012) * ss(.178, .192, f); d = Math.max(d, reg.ear * (1 - reg.inner)); if (reg.head <= .5) d = Math.max(ss(-.176, -.190, f + e * .02) * ss(.205, .222, y + e * .02), ss(.0, .02, reg.tail)); if (d > 0) { mixC(o, K.van, d); mixC(o, K.vanD, d * (reg.tail > .02 ? line(reg.tail * 42 + e * 2, .55) * .55 : n * .3)); o.a = d * .35; } } },
  { id: 'duman', name: 'Duman', breed: 'Harbour cat', blurb: 'Smoke blue and white. Fluffy, heavy, lands like a cushion.', eye: ['#c9952f', '#7a5214'], pupil: .6, fur: 1.25, skin: '#a08a8c', stat: { speed: .96, jump: 1, balance: 1.1 },
    paint(o, x, y, f, reg) { const w = whiteMask(x, y, f, reg, .012), n = fbm(x * 20, y * 20, f * 20); lerpC(o, K.blueA, K.blueB, n); mixC(o, K.white, ss(.3, .7, w)); o.a = (1 - w) * .12; } },
  { id: 'aslan', name: 'Aslan', breed: 'Maine Coon', blurb: 'A small lion in a winter coat. Big paws, long jumps.', eye: ['#d0b040', '#7d7a24'], pupil: .5, fur: 1, skin: '#b0665a', stat: { speed: .98, jump: 1.06, balance: 1.05 },
    paint(o, x, y, f, reg) { const n = fbm(x * 16, y * 16, f * 16), ax = Math.abs(x), e = n - .5; lerpC(o, K.gingerA, K.gingerB, n); let s; if (reg.tail > .02) s = line(reg.tail * 34 + e * 2, .6); else if (reg.head > .5) s = facelines(x, y, f, e) * .9; else { const sw = f * 88 + (noise(x * 9 + 3, y * 15, f * 12) - .5) * 17 + (y - .2) * 22, leg = ss(.15, .125, y); s = Math.max(line(sw, .66) * ss(.150, .175, y) * (1 - leg), line(y * 260 + e * 4, .5) * leg * .8, ss(.010, .005, ax) * ss(.22, .24, y)) * ss(.115, .075, f); }
      const pale = reg.tail > .02 ? 0 : reg.head > .5 ? ss(.306, .299, y + ax * .1) * ss(.215, .24, f) : Math.max(ss(.165, .145, y + ax * .3) * ss(.14, .155, y), ss(.045, .03, y), ss(.1, .15, f) * ss(.215, .19, y) * .7); mixC(o, K.gingerD, s * .78 * (1 - pale)); mixC(o, K.gingerP, pale * .85); o.a = .35; } },
  { id: 'huysuz', name: 'Huysuz', breed: 'Exotic Shorthair', blurb: 'Woke up like this, nine years ago. Likes you, probably.', eye: ['#d9a81c', '#8a5a08'], pupil: .5, fur: 1, skin: '#4a332e', whisk: '#cfc4b4', sulk: { line: [[0, .2948], [.005, .2940], [.010, .2918], [.0145, .2885], [.0185, .2842], [.0205, .2805]], tooth: [-.0072, .2928] }, stat: { speed: .97, jump: 1, balance: 1.15 },
    paint(o, x, y, f, reg) { const n = fbm(x * 26, y * 26, f * 26), e = fbm(x * 70, y * 70, f * 70) - .5, r = ss(.50, .55, fbm(x * 15 + 9, y * 15 + 2, f * 15 + 4) + e * .06); lerpC(o, K.smokeA, K.smokeB, ss(.25, .75, n)); let s = reg.tail > .02 ? line(reg.tail * 30 + e * 4, .6) : reg.head > .5 ? facelines(x, y, f, e) * .9 : line(f * 190 + n * 7 + y * 12, .5) * ss(.15, .19, y) + line(y * 250 + e * 5, .5) * ss(.14, .12, y); mixC(o, K.rust, r * .85); mixC(o, K.smokeD, Math.min(1, s) * (reg.head > .5 ? .55 : .62 * ss(.40, .60, fbm(x * 22, y * 22 + 5, f * 22)))); if (reg.head > .5) { mixC(o, K.rust, ss(.002, -.004, x + e * .012) * ss(.3185, .324, y + e * .01) * ss(.012, .016, -x + .02) * .9); mixC(o, K.ash, ss(.2995, .294, y + e * .008) * ss(.235, .255, f) * .75); } else mixC(o, K.ash, ss(.150, .125, y) * ss(.055, .035, Math.abs(x)) * .4); o.a = .55; } },
  { id: 'ipek', name: '\u0130pek', breed: 'Siamese', blurb: 'All legs and opinions. Jumps higher than anyone.', eye: ['#7fb4e6', '#2f62ad'], pupil: .34, fur: 1, skin: '#5a4038', stat: { speed: 1.02, jump: 1.12, balance: 1.1 },
    paint(o, x, y, f, reg) { const n = fbm(x * 20, y * 20, f * 20), ax = Math.abs(x); lerpC(o, K.siamA, K.siamB, Math.min(1, n * .5 + ss(.2, .26, y) * .45)); let d = 0;
      if (reg.head > .5) d = Math.max(ss(.245, .268, f + (n - .5) * .012 - ax * .22), ss(.022, .012, Math.hypot(ax - .0172, y - .313) - .004) * ss(.226, .246, f)) * ss(.352, .325, y) ; d = Math.max(d, reg.ear); if (reg.head <= .5) d = Math.max(d, ss(.135, .055, y + (n - .5) * .03) * (reg.tail > 0 ? 0 : 1), ss(.0, .10, reg.tail)); mixC(o, K.seal, d * .96); o.a = .08; } },
  { id: 'lale', name: 'Lale', breed: 'Bobtail calico', blurb: 'Three colours, half a tail, all the luck.', eye: ['#b9b04a', '#6f7a2a'], pupil: .5, fur: 1, skin: '#d9a79c', white: .85, stat: { speed: 1.03, jump: 1.02, balance: 1.05 },
    paint(o, x, y, f, reg) { const n = fbm(x * 14, y * 14, f * 14), e = (fbm(x * 38 + 2, y * 38, f * 38) - .5) * .5; lerpC(o, K.vanA, K.vanB, n); o.a = .03; let a = 0, b = 0; const P = (...q) => ss(1.05, .97, blob(x, y, f, ...q) + e);
      if (reg.head > .5) { const t = ss(.0045, .0065, Math.abs(x) - Math.max(0, .326 - y) * .55 + e * .010) * ss(.2985, .3025, y - Math.abs(x) * .10 + e * .010) * ss(.170, .178, f); if (x > 0) a = t; else b = t; }
      else if (reg.tail > .0) { b = ss(-.215, -.235, f + e * .03); a = ss(-.33, -.35, f + e * .05) * 0; } else { a = Math.max(P(.045, .225, .050, .048), P(-.040, .215, -.120, .052), P(.02, .265, .135, .030)); b = Math.max(P(-.040, .225, .035, .042), P(.045, .215, -.105, .055), P(.05, .075, .11, .022), P(0, .25, -.20, .036)); }
      if (a > 0) { mixC(o, K.tulip, a); mixC(o, K.tulipD, a * n * .5); } if (b > 0) mixC(o, K.night, b); o.a = Math.max(a * .25, .03) * (1 - b); } },
  { id: 'zeytin', name: 'Zeytin', breed: 'Istanbul tabby', blurb: 'Pink collar, no owner. Quick on every roof.', eye: ['#a7c45a', '#5f8a35'], pupil: .5, fur: 1.0, skin: '#a9807a', collar: '#e79aa6', stat: { speed: 1.06, jump: 1, balance: 1 },
    paint(o, x, y, f, reg) { const n = fbm(x * 18, y * 18, f * 18), s = mackerel(x, y, f, reg), ax = Math.abs(x), w = reg.tail > .02 ? 0 : reg.head > .5 ? ss(.3025, .2965, y + ax * .12) * ss(.225, .245, f) : Math.max(ss(.036, .026, y), ss(.152, .140, y + ax * .3) * ss(.13, .145, y) * .6); lerpC(o, K.oliveA, K.oliveB, n); mixC(o, K.white, w * .85); mixC(o, K.ink, s * .93 * (1 - w)); o.a = .22 * (1 - s); } },
  { id: 'sultan', name: 'Sultan', breed: 'Persian', blurb: 'Flat nose, big trousers. Falls off nothing, ever.', eye: ['#e08a2c', '#9a4c12'], pupil: .5, fur: 1, skin: '#c08d88', white: .2, stat: { speed: .97, jump: 1.02, balance: 1.4 },
    paint(o, x, y, f, reg) { const n = fbm(x * 15, y * 15, f * 15), top = reg.tail > .02 ? .35 + .65 * ss(.55, .95, reg.tail) : reg.head > .5 ? Math.max(ss(.322, .345, y) * .7, facelines(x, y, f, n - .5) * .45) : ss(.185, .245, y) * .95 * ss(.17, .08, f); lerpC(o, K.silkB, K.silkA, n * .8); mixC(o, K.silver, top * (.6 + n * .6)); o.a = .22; } },
  { id: 'benek', name: 'Benek', breed: 'Bengal', blurb: 'Leopard on his mother\u2019s side. First off the mark, every time.', eye: ['#a9c25a', '#6f7a1c'], pupil: .38, fur: 1, skin: '#8a4a3c', stat: { speed: 1.04, jump: 1.04, balance: 1.05 },
    paint(o, x, y, f, reg) { const n = fbm(x * 18, y * 18, f * 18), ax = Math.abs(x), e = n - .5; lerpC(o, K.goldA, K.goldB, n); const pale = reg.tail > .02 ? 0 : reg.head > .5 ? ss(.303, .297, y + ax * .1) * ss(.225, .245, f) : ss(.165, .140, y + ax * .35) * ss(.120, .140, y); mixC(o, K.goldP, pale * .9);
      let s, m = 0; if (reg.tail > .02) s = Math.max(line(reg.tail * 40 + e, .55), ss(.86, .9, reg.tail)); else if (reg.head > .5) s = Math.max(facelines(x, y, f, e), rosettes(x, y, f, reg)[0] * ss(.225, .205, f) * .9); else { [s, m] = rosettes(x, y, f, reg); s = Math.max(s, ss(.0065, .0035, ax + e * .008) * ss(.225, .245, y)) * ss(.018, .03, y); } mixC(o, K.rose, m * .75 * (1 - pale)); mixC(o, K.choc, s * .96); o.a = .10 * (1 - s); } },
  { id: 'lokum', name: 'Lokum', breed: 'Sphynx', blurb: 'No coat, no fear. Quickest thing on the skyline.', eye: ['#a9c9b4', '#4f8a86'], pupil: .4, fur: 1, skin: '#c9a3a0', bare: 1, stat: { speed: 1.08, jump: 1, balance: 1 },
    paint(o, x, y, f, reg) { const n = fbm(x * 24, y * 24, f * 24), m = ss(.50, .58, fbm(x * 9 + 4, y * 9 + 1, f * 9)); lerpC(o, C('#e3d6d5'), C('#d3c3c2'), n); mixC(o, C('#85808c'), m * .7 * (reg.head > .5 ? ss(.318, .336, y) : ss(.18, .22, y))); mixC(o, C('#d6b0ae'), Math.max(reg.ear * .6, ss(.05, .02, y) * .7)); o.a = 0; } },
];
// an eyelid: half a ball in the colour of the coat, with a dark curved line where the lashes meet once it is shut
const lidGeo = r => { const g = new THREE.SphereGeometry(r, 28, 36, 0, Math.PI), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r + .14 - .34 * x * x, l = Math.exp(-((y / .10) ** 2)), k = (y < 0 ? .90 : 1) * (1 - .90 * l); c.fill(k, i * 3, i * 3 + 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
export const AWAY = ['pamuk', 'huysuz', 'benek'], CATS = ALL_CATS.filter(c => !AWAY.includes(c.id));

// ---- the coat as a picture ---------------------------------------------------------------------
// The fur layers use few, large triangles: stripes and spots painted on their corners would blur. So trunk, legs and tail get a picture as well, seen from the side, one half
// for each flank. A map of which point of the skin lies behind each texel is worked out once; painting it costs about as much as painting the corners.
const CW = 384, CH = 142, F0 = -.54, FS = .84, YS = .31, coats = new Map(); let _side;
const sideOf = (x, y, f, nx, ny, reg) => [(f - F0) / FS * .5, y / YS, (1 - ss(.25, .6, reg.head)) * (reg.tail > .01 ? 1 : Math.max(ss(.16, .13, y), ss(.12, .42, nx * Math.sign(x)), ss(.15, .45, ny)))];
function sideMap(g) { if (_side) return _side; const N = CW * CH * 2, D = new Float32Array(N).fill(-9), A = new Float32Array(N * 6), P = g.pos, Q = g.reg, from = new Int32Array(N).fill(-1);
  for (let t = 0; t < g.idx.length; t += 3) { const I = [g.idx[t], g.idx[t + 1], g.idx[t + 2]]; const far = Q[I[0] * 4 + 1] + Q[I[1] * 4 + 1] + Q[I[2] * 4 + 1] > 400 ? 1 : 0, sx = P[I[0] * 3] + P[I[1] * 3] + P[I[2] * 3] < 0 ? 1 : 0, u = I.map(i => (-P[i * 3 + 2] - F0) / FS * CW), v = I.map(i => P[i * 3 + 1] / YS * CH), d = (v[1] - v[2]) * (u[0] - u[2]) + (u[2] - u[1]) * (v[0] - v[2]); if (Math.abs(d) < 1e-9) continue;
    for (let j = Math.max(0, Math.floor(Math.min(...v) - .5)); j <= Math.min(CH - 1, Math.ceil(Math.max(...v))); j++) for (let i = Math.max(0, Math.floor(Math.min(...u) - .5)); i <= Math.min(CW - 1, Math.ceil(Math.max(...u))); i++) { const a = ((v[1] - v[2]) * (i + .5 - u[2]) + (u[2] - u[1]) * (j + .5 - v[2])) / d, b = ((v[2] - v[0]) * (i + .5 - u[2]) + (u[0] - u[2]) * (j + .5 - v[2])) / d, c = 1 - a - b; if (a < -.02 || b < -.02 || c < -.02) continue;
      const w = [a, b, c], x = w.reduce((s, k, n) => s + k * P[I[n] * 3], 0), o = j * CW * 2 + i + sx * CW; if (Math.abs(x) - far <= D[o]) continue; /* the head hangs in front of the throat: skin of the trunk wins */ D[o] = Math.abs(x) - far; from[o] = o; A[o * 6] = x; A[o * 6 + 1] = (j + .5) / CH * YS; A[o * 6 + 2] = F0 + (i + .5) / CW * FS; for (let r = 0; r < 3; r++) A[o * 6 + 3 + r] = w.reduce((s, k, n) => s + k * Q[I[n] * 4 + r], 0) / 255; } }
  for (let k = 0; k < 5; k++) { const last = from.slice(); for (let o = 0; o < N; o++) if (last[o] < 0) { const i = o % CW, e = i > 0 && last[o - 1] >= 0 ? last[o - 1] : i < CW - 1 && last[o + 1] >= 0 ? last[o + 1] : o >= CW * 2 && last[o - CW * 2] >= 0 ? last[o - CW * 2] : o + CW * 2 < N ? last[o + CW * 2] : -1; from[o] = e; } }
  return _side = { A, from }; }
function coatTexture(def, g) { if (coats.has(def.id)) return coats.get(def.id); const { A, from } = sideMap(g), N = from.length, d = new Uint8Array(N * 4), o = new THREE.Color(), reg = { inner: 0 }, q = v => Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255);
  for (let i = 0; i < N; i++) if (from[i] === i) { const k = i * 6; reg.tail = A[k + 3]; reg.head = A[k + 4]; reg.ear = A[k + 5]; def.paint(o, A[k], A[k + 1], A[k + 2], reg); d[i * 4] = q(o.r); d[i * 4 + 1] = q(o.g); d[i * 4 + 2] = q(o.b); d[i * 4 + 3] = Math.min(1, o.a) * 255; }
  for (let i = 0; i < N; i++) if (from[i] >= 0 && from[i] !== i) for (let c = 0; c < 4; c++) d[i * 4 + c] = d[from[i] * 4 + c];
  const t = new THREE.DataTexture(d, CW * 2, CH); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; coats.set(def.id, t); return t; }

// ---- 3D strand texture: R strand profile, G per-strand random, B clump, A length -------------------------
let strandTex;
export function strandTexture(N = 96, cells = 30) {
  if (strandTex) return strandTex;
  const d = new Uint8Array(N * N * N * 4), P = new Float32Array(cells ** 3 * 5), s = N / cells; let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < cells ** 3; i++) { const o = i * 5; P[o] = R(); P[o + 1] = R(); P[o + 2] = R(); P[o + 3] = R(); P[o + 4] = R(); }
  let k = 0; const m = (a) => (a + cells) % cells;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const cx = x / s, cy = y / s, cz = z / s, ix = cx | 0, iy = cy | 0, iz = cz | 0; let b = 9, id = 0;
    // nearest of the 2x2x2 neighbourhood on the closer side: good enough and fast
    const ox = cx - ix < .5 ? -1 : 0, oy = cy - iy < .5 ? -1 : 0, oz = cz - iz < .5 ? -1 : 0;
    for (let c = 0; c < 8; c++) { const jx = ix + ox + (c & 1), jy = iy + oy + (c >> 1 & 1), jz = iz + oz + (c >> 2), o = (m(jx) + m(jy) * cells + m(jz) * cells * cells) * 5;
      const dx = jx + .5 + (P[o] - .5) * .85 - cx, dy = jy + .5 + (P[o + 1] - .5) * .85 - cy, dz = jz + .5 + (P[o + 2] - .5) * .85 - cz, q = dx * dx + dy * dy + dz * dz; if (q < b) { b = q; id = o; } }
    d[k++] = Math.max(0, 1 - Math.sqrt(b) / .72) * 255; d[k++] = P[id + 3] * 255;
    const tau = Math.PI * 2 / N; d[k++] = (.5 + .17 * (Math.sin(x * tau * 3 + 2 * Math.sin(y * tau * 2)) + Math.sin(y * tau * 4 + 2 * Math.sin(z * tau * 3)) + Math.sin(z * tau * 3 + 2 * Math.sin(x * tau * 2)))) * 255; d[k++] = (.62 + .38 * P[id + 4]) * 255;
  }
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return strandTex = t;
}

// ---- shaders ----------------------------------------------------------------------------------
const VERT = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>
attribute vec4 comb; attribute vec4 fur; attribute vec4 reg; attribute vec4 coat; attribute vec3 side;
uniform float uShells, uFurLen, uFurMax, uCollar; uniform vec3 uWind; uniform float uRuffle, uPuff;
centroid varying vec3 vN, vT; varying vec3 vRest, vW; centroid varying float vH, vNook; varying float vGape; centroid varying vec4 vFur, vCoat, vReg; centroid varying vec3 vSide;
void main(){
  vSide=side;
  #ifdef SHELLS
    float h=(float(gl_InstanceID)+1.)/uShells;
  #else
    float h=0.;
  #endif
  { float ax=abs(position.x), y=position.y, bod=1.-step(.02,reg.x); // where one part of a cat shades another: insides of the legs, belly and groin, armpits, throat
    float leg=smoothstep(.165,.12,y)*smoothstep(-.1,.75,-normal.x*sign(position.x))*smoothstep(.0,.05,y), bel=smoothstep(.15,-.75,normal.y)*smoothstep(.205,.15,y)*smoothstep(.085,.13,y)*smoothstep(.062,.036,ax);
    float thr=smoothstep(.062,.018,distance(position,vec3(0.,.268,-.196)))*smoothstep(.35,-.35,normal.y); vNook=bod*min(1.,(leg*.75+bel*.85)*smoothstep(.205,.165,position.z)+thr*.8); }
  vH=h; vFur=fur; vCoat=coat; vReg=reg; vRest=position; vGape=comb.w;
  float len=fur.x*uFurMax*uFurLen;
  if(uCollar>.5){ float cd=dot(position-vec3(0.,.272,-.163),vec3(0.,.622,-.783)); if(abs(position.z+.163)<.06) len*=mix(.28,1.,smoothstep(.004,.013,abs(cd))); }
  len*=1.+uPuff*(reg.x>.02?1.1*smoothstep(.02,.2,reg.x):.35*smoothstep(.20,.25,position.y)*(1.-reg.y));   // startled: tail like a bottle brush, hair up along the back
  mat4 bx=getBoneMatrix(skinIndex.x), by=getBoneMatrix(skinIndex.y), bz=getBoneMatrix(skinIndex.z), bw=getBoneMatrix(skinIndex.w);
  mat4 sm=skinWeight.x*bx+skinWeight.y*by+skinWeight.z*bz+skinWeight.w*bw;
  vec3 n=normalize((sm*vec4(normal,0.)).xyz), c=(sm*vec4(comb.xyz,0.)).xyz; { float cl=dot(c,c); c=cl>1e-12?c*inversesqrt(cl):n; }
  vec3 q=position*vec3(95.,95.,80.); vec3 tuft=vec3(sin(q.y+2.*sin(q.z*.7)),sin(q.z+2.*sin(q.x*.9)),sin(q.x+2.*sin(q.y*.8))); c=normalize(c+tuft*.20*smoothstep(.2,.6,fur.x)*(1.-step(.02,reg.x)*.7));
  len*=1.+.16*tuft.x*tuft.y*(1.-step(.02,reg.x)*.8); vec3 wd=uWind-n*dot(uWind,n); c=normalize(c+wd*(1.-reg.y*.6)*(.4+.6*sin(dot(position,vec3(60.,40.,50.))+uRuffle)*.5));
  float lift=mix(.80,.62,smoothstep(.2,.8,h));
  vec3 off=n*len*h*lift+c*len*(.35*h+.65*h*h)*mix(1.,2.4,smoothstep(.45,.12,fur.x));
  vec3 p=(sm*vec4(position,1.)).xyz+off;
  vN=n; vT=normalize(n*lift+c*(.35+1.3*h)); vW=p;
  vec4 worldPosition=vec4(p,1.); vec4 mvPosition=viewMatrix*worldPosition; gl_Position=projectionMatrix*mvPosition;
  vec3 transformedNormal=normalize((viewMatrix*vec4(n,0.)).xyz); vec3 objectNormal=normal; vec3 transformed=p;
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`;
const FRAG = /* glsl */`
precision highp sampler3D;
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <fog_pars_fragment>
uniform sampler3D uStrand; uniform float uJaw, uBare, uShells, uStrandScale, uTrip, uTime, uWhite, uGloss; uniform vec3 uSky, uGround, uSkin;
centroid varying vec3 vN, vT; varying vec3 vRest, vW; centroid varying float vH, vNook; varying float vGape; centroid varying vec4 vFur, vCoat, vReg; centroid varying vec3 vSide; uniform sampler2D uCoat;
FURTINT
SOFTSUN
float folds(vec3 p){ // loose skin: creases across the neck, shoulders and forehead, crepe everywhere else
  float n=texture(uStrand,p*2.3).b, n2=texture(uStrand,p.zxy*5.1+.3).b; float hd=smoothstep(.17,.21,-p.z)*step(.25,p.y);
  float body=pow(.5+.5*sin(p.z*330.+n*11.+p.y*70.),5.)*smoothstep(.42,.62,n2+.10*smoothstep(.04,.13,-p.z)); float brow=pow(.5+.5*sin(p.y*1150.+n*5.+abs(p.x)*260.),4.)*smoothstep(.322,.334,p.y)*smoothstep(.030,.016,abs(p.x));
  return mix(body,brow,hd)*.0011+texture(uStrand,p*31.).b*.00022; }
float sunShadow(){
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow s=directionalLightShadows[0];
    #if SOFT > 0
      vec3 L=cross(uSunX,uSunY); float v=softSun(directionalShadowMap[0],s.shadowBias,vDirectionalShadowCoord[0],L,L);   // no lean here: a leg is thinner than the blur is wide
      return v;
    #endif
    return getShadow(directionalShadowMap[0], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vDirectionalShadowCoord[0]);
  #else
    return 1.;
  #endif
}
void main(){
  vec4 st=texture(uStrand,vRest*uStrandScale);
  vec4 cl=texture(uStrand,vRest*uStrandScale*.21);
  float alpha=1.;
  #ifdef SHELLS
    if(vFur.x<.018) discard;
    float len=st.a*(.72+.5*cl.b);
    float thr=pow(vH/len,1.35)*.80+.05;
    float w=fwidth(st.r)+.02; alpha=smoothstep(-w,w,st.r-thr);
    float px=length(fwidth(vRest))*uStrandScale*30.;                      // strands smaller than a pixel: fade to coverage
    alpha=mix(alpha,1.-smoothstep(.45,1.05,vH/len),smoothstep(.9,2.,px));
    if(alpha<.06) discard;
  #endif
  vec3 V=normalize(cameraPosition-vW), N=normalize(vN+V*1e-5), T=normalize(vT+V*1e-5);
  vec3 gN=cross(dFdx(vW)*1e3,dFdy(vW)*1e3); { float gl=dot(gN,gN); gN=gl>1e-14?gN*inversesqrt(gl):N; } if(dot(gN,V)<0.) gN=-gN; N=normalize(mix(N,gN,smoothstep(.62,.12,dot(N,gN))*(1.-vReg.z)));
  vec4 ct=texture(uCoat,vec2(vSide.x+(vRest.x<0.?.5:0.),vSide.y)); ct=mix(vCoat,vec4(ct.rgb*ct.rgb,ct.a),vSide.z); vec3 col=ct.rgb; float ag=ct.a;
  #ifdef SHELLS
    float tip=vH/len; float band=smoothstep(.35,.6,tip)*(1.-smoothstep(.78,.95,tip));      // agouti: pale band, dark tip
    col*=mix(1.,mix(.74,1.32,band),ag); col*=1.+(st.g-.5)*.28*(.35+.65*smoothstep(.1,.5,vFur.x)); col*=.93+.14*cl.b;
    col=mix(col,col*vec3(.93,.96,1.03),st.g*.3);
  #endif
  // bare skin: nose leather, inner ear, pads; dark liner round the eyes and lips
  col=mix(col,uSkin*mix(1.,.85,cl.b)*(1.+.5*vReg.w),vFur.w*(1.-.6*vH)*mix(1.,.8,vReg.w)); col=mix(col,vec3(.8,.72,.64)*min(1.,.06+uSkin.r*2.8),vReg.w*smoothstep(.1,.5,vH)*.6); col=mix(col,vec3(.035,.022,.018),vFur.z*mix(.93,.55,uWhite)); { float gp=smoothstep(.25,.7,vGape)*smoothstep(.06,.3,uJaw); col=mix(col,mix(vec3(.30,.055,.05),vec3(.035,.008,.010),smoothstep(.35,.95,vGape)),gp); }   // an open mouth is dark inside, pink towards the lips
  float sh01=smoothstep(.10,.5,vFur.x); float ao=mix(.68+.32*vFur.y,1.,vReg.w*.55); float self=mix(.34,1.,pow(clamp(vH,0.,1.),.8)); self=mix(1.,self,sh01*.85+.15); if(vFur.x<.05) self=.95;
  #ifndef SHELLS
    self=.93; ao=mix(ao,1.,.6);
    if(uBare>.5){ float e=.0006, f0=folds(vRest); vec3 gr=vec3(folds(vRest+vec3(e,0.,0.)),folds(vRest+vec3(0.,e,0.)),folds(vRest+vec3(0.,0.,e)))-f0; vec3 dx=dFdx(vRest), dy=dFdy(vRest), wx=dFdx(vW), wy=dFdy(vW);
      vec3 r1=cross(wy,N), r2=cross(N,wx); float dt=dot(wx,r1); vec3 sg=(r1*dot(gr/e,dx)+r2*dot(gr/e,dy))*sign(dt)/max(abs(dt),1e-12); sg*=min(1.,.9/max(length(sg),1e-4)); N=normalize(N+sg*.9*(1.-smoothstep(.0008,.003,length(dx)))); self=1.; ao=mix(.45+.55*vFur.y,1.,.35); col*=mix(1.,.80,smoothstep(.0009,.0002,f0)*.5); }
  #endif
  #ifdef SHELLS
    // locks of fur: break the surface up so pale coats keep their form
    const mat3 R1=mat3(.64,.60,-.48,-.77,.48,-.42,-.02,.64,.77), R2=mat3(.36,-.80,.48,.93,.29,-.21,.03,.53,.85);   // rotated, unequal scales: no visible repeat
    vec3 q1=R1*vRest*uStrandScale, q2=R2*vRest*uStrandScale; vec4 s1=texture(uStrand,q1*.73), s2=texture(uStrand,q2*.41+.37);
    vec3 lk=vec3(mix(s1.b,s2.b,.5),mix(s1.a,s2.b,.4),st.g)-.5; N=normalize(N+(T*lk.x*.8+cross(N,T)*lk.y*.8+T*lk.z*.4)*smoothstep(.12,.55,vFur.x));
    self*=mix(1.,.8+.4*(lk.x+.5),sh01*.8);
  #endif
  if(uWhite>.05){ float ww=smoothstep(.35,.62,min(col.r,min(col.g,col.b)))*(1.-vFur.w); col=mix(col,vec3(dot(col,vec3(.3,.5,.2)))*vec3(1.0,1.045,1.13),ww*.92*uWhite); }   // a white cat is snow, not cream
  float nv0=clamp(dot(N,V),0.,1.), pale=smoothstep(.30,.62,dot(col,vec3(.3,.5,.2))), nook=1.-.62*vNook, sunny=0.; vec3 light=vec3(0.), spec=vec3(0.);
  #if NUM_DIR_LIGHTS > 0
    DirectionalLight dl=directionalLights[0]; vec3 L=inverseTransformDirection(dl.direction,viewMatrix), S=dl.color*sunShadow();
    float nl=dot(N,L), tl=dot(T,L), sinT=sqrt(max(0.,1.-tl*tl));
    float wrap=clamp((nl+.38)/1.38,0.,1.); float dif=wrap*mix(.75,1.,sinT);
    sunny=smoothstep(-.05,.85,nl); dif*=mix(1.,mix(.48,.97,sunny),.35+.65*pale)*mix(1.,nook,.55); light+=S*dif*RECIPROCAL_PI;   // a pale coat needs its light and shade further apart, or it burns out to a cut-out
    vec3 Hh=normalize(L+V); float th=dot(T,Hh), sh=sqrt(max(0.,1.-th*th));
    spec+=S*(pow(sh,60.)*.05+pow(sh,14.)*.035)*clamp(nl*2.+.6,0.,1.)*(.4+.6*vH);
    float rim=pow(1.-abs(dot(N,V)),2.2), back=pow(clamp(dot(-V,L)*.5+.5,0.,1.),2.);        // light bleeding through the tips
    light+=S*rim*back*(.15+.85*vH)*1.15;
    if(uBare>.5){ light+=S*vec3(1.,.42,.32)*.05*smoothstep(-.45,.15,nl)*smoothstep(.45,.0,nl); spec+=S*(pow(max(dot(N,Hh),0.),34.)*.05*max(nl,0.)); }
    #if SSS > 0
      // light through thin parts: ears most, then nose leather and toe pads, a little at the tips of the paws and the tail. Blood makes it red, the nearer to the sun you look the stronger
      float thin=vReg.z*(.45+.55*vReg.w), leather=vFur.w*(1.-vReg.z), toes=smoothstep(.030,.008,vRest.y)*(1.-vReg.x);
      #if SSS > 1
        float fw=pow(clamp(dot(V,-normalize(L+N*.35)),0.,1.),4.), veil=mix(.72,1.12,smoothstep(.30,.62,cl.b)); vec3 deep=mix(vec3(1.,.34,.20),vec3(1.,.56,.40),fw);   // the thicker the tissue the redder
        light+=S*deep*thin*veil*(.34*clamp(-nl+.25,0.,1.)+1.25*fw*smoothstep(.45,-.25,nl)); light+=S*vec3(1.,.30,.20)*(leather*.55+toes*.22)*(.10*smoothstep(.45,-.1,nl)*smoothstep(-.7,-.1,nl)+.40*fw*smoothstep(.3,-.2,nl));
        light+=S*mix(vec3(1.),col/(max(col.r,max(col.g,col.b))+.02),.6)*.055*smoothstep(-.62,-.05,nl)*smoothstep(.40,-.05,nl)*(.4+.6*vH);   // fur lets the light creep round the edge of the shade
      #else
        light+=S*vec3(1.,.50,.36)*(thin*.32+leather*.05)*clamp(-nl+.25,0.,1.);
      #endif
    #else
    float thin=vReg.z*(.35+.65*vReg.w); light+=S*vec3(1.,.55,.42)*thin*clamp(-nl+.25,0.,1.)*.32;    // sun glowing through the ears
    #endif
  #endif
  vec3 amb=mix(uGround,uSky,N.y*.5+.5); light+=amb*ao*nook*mix(.76,1.16,smoothstep(-.75,.85,N.y))*(.9+.35*pow(1.-abs(dot(N,V)),3.));
  { float mx=max(light.r,max(light.g,light.b)), mn=min(light.r,min(light.g,light.b)), sat=1.-mn/max(mx,1e-4); light=mix(light,vec3(dot(light,vec3(.32,.50,.18))),.50*smoothstep(.22,.70,sat));   // under strong coloured light the coat keeps some of its own colour
    light*=1.-mix(.12,.30,pale)*smoothstep(.70,.25,nv0)*smoothstep(.02,.22,nv0); }                                  // the form turns away before the rim lights up
  #if RIM > 0
    { float nv=clamp(dot(N,V),0.,1.); spec+=mix(uGround,uSky,clamp(N.y*.6+.6,0.,1.))*pow(1.-nv,4.)*(.10+.10*pale)*ao*mix(1.,.45,sh01)*(.35+.65*vH); }   // the sky in the outermost edge
  #endif
  vec3 outc=(col*light*mix(vec3(1.),1.-(1.-self)*(1.-col*.32),1.)+spec*mix(vec3(1.),col,.4));
  if(uGloss>.0){ vec3 lk=vec3(st.g,cl.b,st.a)-.5; N=normalize(N+T*lk.x*.10+cross(N,T)*lk.y*.16); float gn=clamp(dot(N,V),0.,1.); vec3 R=reflect(-V,N), g=mix(uGround*.5,uSky*1.25,smoothstep(-.25,.75,R.y))*(.022+.60*pow(1.-gn,3.4));   // patent leather: the sky lies on it, and more of it where the form turns away
    #if NUM_DIR_LIGHTS > 0
      float gh=max(dot(N,Hh),0.); float gt=dot(T,Hh); g+=S*(pow(gh,14.)*.055+pow(gh,70.)*.12+pow(sqrt(max(0.,1.-gt*gt)),50.)*.030*gh)*max(nl,0.);
    #endif
    outc+=g*uGloss*ao*nook*(.35+.65*self); }
  if(uTrip>.001) outc=mix(outc,furTint(outc,vRest,vH,N,V),uTrip);
  if(!(outc.r+outc.g+outc.b<1e5)) outc=col*.35; // one bad pixel must not blink black
  gl_FragColor=vec4(outc,alpha);
  #include <fog_fragment>
}`;

const EYE_FRAG_PARS = /* glsl */`uniform vec3 uIris, uIris2, uPupilDir; uniform float uPupil, uTrip, uTime, uLid; varying vec3 vEp;`;
const EYE_FRAG = /* glsl */`
  vec3 e=normalize(vEp); float r=length(e.xy), a=atan(e.y,e.x);
  float open=mix(.12,.80,uPupil); vec2 pq=e.xy/vec2(mix(open*.9,open,uPupil),mix(.62,open,uPupil)); float pr=length(pq);
  // iris fibres
  float fib=sin(a*46.+sin(a*13.)*2.+r*18.)*.5+.5; fib=mix(fib,sin(a*97.+r*9.)*.5+.5,.4);
  vec3 iris=mix(uIris2,uIris,smoothstep(.2,.72,r))*(.62+.62*fib); iris+=uIris*.5*smoothstep(.25,.0,abs(pr-1.18))*(1.-uPupil);
  iris*=1.+.9*max(0.,-e.y)*.8;                                  // light pooling at the bottom of the iris
  if(uTrip>.001){ float s=sin(a*5.+r*26.-uTime*3.)*.5+.5; vec3 tc=.5+.5*cos(6.283*(vec3(.02,.36,.62)+r*.9-uTime*.12+s*.35)); iris=mix(iris,tc*tc*1.5,uTrip*.85); }
  float limb=smoothstep(.80,.93,r); vec3 col=mix(iris,vec3(.012),smoothstep(1.06,.96,pr)); col=mix(col,vec3(.03,.024,.02),limb);
  col*=smoothstep(.95,.35,e.y+.35)*.75+.25;                       // upper lid shadow
  diffuseColor.rgb=col; float gl2=smoothstep(.075,.05,length(e.xy-vec2(.26*uSide,.36)))+.35*smoothstep(.05,.02,length(e.xy-vec2(-.3*uSide,-.28))); totalEmissiveRadiance+=vec3(1.,.93,.82)*gl2*.9;`;

// ---- loader -------------------------------------------------------------------------------------
let _data;
export async function loadCatData() {
  if (_data) return _data;
  const u = (f) => new URL('../assets/' + f, import.meta.url);
  const [meta, buf, shell] = await Promise.all([fetch(u('cat.json')).then(r => r.json()), import('../assets/cat-data.js').then(m => { const t = atob(m.default), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b.buffer; }), import('../assets/cat-shell.js').then(m => m.default)]);
  const TA = { float32: Float32Array, int8: Int8Array, uint8: Uint8Array, uint32: Uint32Array };
  meta.geo = meta.lods.map(l => { const o = {}; for (const k in l.at) { const a = l.at[k]; o[k] = new TA[a.t](buf, a.off, a.n); } o.nv = l.nv; return o; });
  meta.shell = {}; for (const k in shell) { const t = atob(shell[k]), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); meta.shell[k] = new Uint16Array(b.buffer); }
  meta.geo.forEach(g => { relax(g, meta.bones.map(b => b.name)); gape(g, meta.bones.map(b => b.name)); });
  return _data = meta;
}
// Skin between the legs belongs to the trunk, but the sculpt hands it from bone to bone within a few millimetres. Standing upright swings the limbs far from the
// trunk and that skin tore. Here the limbs let go of the midline and every hand-over in the brisket, the armpits and the groin is spread out.
// The mouth. In the sculpt the jaw also took the lower half of the lips with it, so an open mouth was one long pulled lip. Here only what is under the line of the lips goes
// down with the chin. Between the two the skin is pulled open: how far inside the mouth a point lies is kept in the unused fourth number of the comb and painted dark
function gape(g, names) {
  const jaw = names.indexOf('jaw'), head = names.indexOf('head'), ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let i = 0; i < g.nv; i++) { let c = -1; for (let k = 0; k < 4; k++) if (g.si[i * 4 + k] === jaw && g.sw[i * 4 + k]) c = k; if (c < 0) continue;
    const x = Math.abs(g.pos[i * 3]), y = g.pos[i * 3 + 1], f = -g.pos[i * 3 + 2], front = ss(.256, .263, f), lip = x < .006 ? .2962 - x / .006 * .0032 : .2930 + (x - .006) / .0075 * .0015, under = ss(lip + .0002, lip - .0020, y) * (1 - ss(.0070, .0115, x)), was = g.sw[i * 4 + c] / 255, now = Math.min(was, was * (1 - front) + under * front);
    g.comb[i * 4 + 3] = Math.round(127 * front * Math.min(1, 4.5 * now * (1 - now)) * (1 - ss(.0060, .0095, x)));
    let h = -1; for (let k = 0; k < 4; k++) if (g.si[i * 4 + k] === head) h = k; const n = Math.round(now * 255), d = g.sw[i * 4 + c] - n; if (h < 0) { if (n * 2 < 255 && d) { for (let k = 0; k < 4; k++) if (!g.sw[i * 4 + k]) { h = k; g.si[i * 4 + k] = head; break; } } } if (h < 0) continue; g.sw[i * 4 + c] = n; g.sw[i * 4 + h] += d; }
}
function relax(g, names) {
  const n = g.nv, nb = names.length, at = s => names.indexOf(s), P = g.pos, limb = { [at('humR')]: at('chest'), [at('humL')]: at('chest'), [at('radR')]: at('chest'), [at('radL')]: at('chest'), [at('femR')]: at('spine1'), [at('femL')]: at('spine1') }, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const k = new Float32Array(n), id = new Int32Array(n).fill(-1), L = []; for (let i = 0; i < n; i++) { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2]; const m = ss(.100, .122, y) * (1 - ss(.215, .245, y)) * (1 - ss(.055, .07, x)) * ss(-.16, -.13, z) * (1 - ss(.13, .16, z)); if (m > .01) { k[i] = m; id[i] = L.length; L.push(i); } }
  const N = L.length, W = new Float32Array(N * nb), row = i => { const o = new Float32Array(nb); for (let c = 0; c < 4; c++) o[g.si[i * 4 + c]] += g.sw[i * 4 + c] / 255; return o; }; const nx = L.map(() => new Set()), rim = new Map();
  for (let t = 0; t < g.idx.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const i = g.idx[t + a], j = g.idx[t + b]; if (id[i] >= 0) nx[id[i]].add(j); if (id[j] >= 0) nx[id[j]].add(i); }
  L.forEach((i, r) => { const w = row(i), f = 1 - k[i] * (1 - ss(.008, .036, Math.abs(P[i * 3]))); for (const b in limb) { const m = w[b] * (1 - f); w[b] -= m; w[limb[b]] += m; } W.set(w, r * nb); }); nx.forEach(s => { for (const j of s) if (id[j] < 0 && !rim.has(j)) rim.set(j, row(j)); });
  let A = W, B = new Float32Array(W.length); const nl = nx.map(s => [...s]); for (let it = 0; it < 26; it++) { for (let r = 0; r < N; r++) { const q = k[L[r]] * .8, c = nx[r].size; for (let b = 0; b < nb; b++) B[r * nb + b] = 0; for (const j of nl[r]) { const s = id[j]; if (s >= 0) for (let b = 0; b < nb; b++) B[r * nb + b] += A[s * nb + b]; else { const w = rim.get(j); for (let b = 0; b < nb; b++) B[r * nb + b] += w[b]; } } for (let b = 0; b < nb; b++) B[r * nb + b] = A[r * nb + b] * (1 - q) + B[r * nb + b] / c * q; } [A, B] = [B, A]; }
  L.forEach((i, r) => { const w = [...A.subarray(r * nb, r * nb + nb)].map((v, b) => [v, b]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = w.reduce((a, v) => a + v[0], 0); let left = 255; w.forEach(([v, b], c) => { const u = c === 3 ? left : Math.min(left, Math.round(v / s * 255)); left -= u; g.si[i * 4 + c] = b; g.sw[i * 4 + c] = u; }); });
  for (let i = 0; i < n; i++) { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2], a = ss(.012, .022, x) * (1 - ss(.040, .050, x)) * ss(.095, .110, y) * (1 - ss(.150, .172, y)) * ss(-.125, -.105, z) * (1 - ss(-.055, -.030, z)); if (a > 0) g.fur[i * 4] = Math.round(g.fur[i * 4] * (1 - .6 * a)); } // short fur in the armpits
}

export class CatModel {
  constructor(data, def, { quality = 'high', furTint } = {}) {
    this.data = data; this.def = def; this.group = new THREE.Group(); this.group.name = 'cat';
    const lod = quality === 'low' ? 1 : 0, g = data.geo[lod], nb = data.bones.length;
    this.names = data.bones.map(b => b.name); this.index = Object.fromEntries(this.names.map((n, i) => [n, i]));
    // geometry
    const geo = this.geo = new THREE.BufferGeometry(), A = (n, a, w, norm) => geo.setAttribute(n, new THREE.BufferAttribute(a, w, norm));
    A('position', g.pos.slice(), 3); A('normal', g.nrm.slice(), 4, true); A('comb', g.comb, 4, true); A('skinIndex', g.si.slice(), 4); A('skinWeight', g.sw.slice(), 4, true); A('fur', g.fur.slice(), 4, true); this.src = g; A('reg', g.reg, 4, true);
    this.coat = new THREE.BufferAttribute(new Float32Array(g.nv * 4), 4); geo.setAttribute('coat', this.coat); if (!g.side) { g.side = new Float32Array(g.nv * 3); for (let i = 0; i < g.nv; i++) g.side.set(sideOf(g.pos[i * 3], g.pos[i * 3 + 1], -g.pos[i * 3 + 2], g.nrm[i * 4] / 127, g.nrm[i * 4 + 1] / 127, { tail: g.reg[i * 4] / 255, head: g.reg[i * 4 + 1] / 255 }), i * 3); } A('side', g.side, 3); { // skin: the full list up close; behind it a lighter one (same vertices) for the usual camera distance and one for the shadow
      const far = quality === 'low' ? null : data.shell.high, sh = quality === 'low' ? null : data.shell.med, n = g.idx.length; if (!far) geo.setIndex(new THREE.BufferAttribute(g.idx, 1)); else { const ix = new Uint16Array(n + far.length + sh.length); ix.set(g.idx); ix.set(far, n); ix.set(sh, n + far.length); geo.setIndex(new THREE.BufferAttribute(ix, 1)); this.skinLod = [n, far.length, sh.length]; geo.setDrawRange(0, n); } }
    // skeleton: matrices are written straight in world space by the rig
    const bones = data.bones.map(() => new THREE.Bone()); this.skel = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())); this.skel.computeBoneTexture();
    this.skel.update = () => { this.skel.boneTexture.needsUpdate = true; };
    const shells = this.shells = { low: 10, med: 18, high: 26 }[quality];
    const U = this.uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]);
    Object.assign(U, { uShells: { value: shells }, uFurLen: { value: def.fur }, uFurMax: { value: data.furMax }, uWind: { value: new V3() }, uRuffle: { value: 0 }, uPuff: { value: 0 }, uBare: { value: 0 }, uCollar: { value: 0 }, uJaw: { value: 0 }, uStrand: { value: strandTexture() }, uStrandScale: { value: 17 },
      uTrip: { value: 0 }, uTime: { value: 0 }, uWhite: { value: 0 }, uGloss: { value: 0 }, uCoat: { value: null }, uSky: { value: new THREE.Color(.55, .62, .78) }, uGround: { value: new THREE.Color(.42, .30, .22) }, uSkin: { value: C(def.skin) } });
    const tier = { SOFT: gfx.soft, SSS: gfx.sss, RIM: gfx.rim }, softGL = shell => gfx.soft ? '#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0\n' + SOFTSUN(...[0, shell ? [0, 5] : [0, 8], shell ? [4, 7] : [8, 12], shell ? [5, 9] : [12, 20]][gfx.soft], true) + '\n#endif' : ''; Object.assign(U, sunU);
    const frag = FRAG.replace('FURTINT', furTint || 'vec3 furTint(vec3 c,vec3 p,float h,vec3 n,vec3 v){ float q=1.-abs(dot(n,v)); return c*mix(vec3(1.),1.6*(.5+.5*cos(6.283*(vec3(0.,.33,.67)+q*1.2+dot(p,vec3(3.))+uTime*.2))),.8)+h*h*q*.4; }');
    const mk = (def2) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: frag.replace('SOFTSUN', softGL(def2.SHELLS)), lights: true, fog: true, defines: { ...def2, ...tier }, extensions: {} });
    this.skinMat = mk({}); this.furMat = mk({ SHELLS: 1 }); this.furMat.alphaToCoverage = true; this.furMat.side = THREE.FrontSide;
    const mesh = (gm, m) => { const s = new THREE.SkinnedMesh(gm, m); s.bindMode = THREE.DetachedBindMode; s.bind(this.skel, new THREE.Matrix4()); s.frustumCulled = false; s.matrixAutoUpdate = false; s.userData.noTrip = true; this.group.add(s); return s; };
    this.body = mesh(geo, this.skinMat); this.body.castShadow = true; this.body.receiveShadow = true; if (this.skinLod) { const [n, f, s] = this.skinLod; let a = 0, c = n; this.body.onBeforeShadow = () => { a = geo.drawRange.start; c = geo.drawRange.count; geo.setDrawRange(n + f, s); }; this.body.onAfterShadow = () => geo.setDrawRange(a, c); }
    const ig = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) ig.setAttribute(k, geo.attributes[k]); ig.setIndex(new THREE.BufferAttribute(data.shell[quality], 1)); ig.instanceCount = shells; this.furGeo = ig;
    this.fur = mesh(ig, this.furMat); this.fur.receiveShadow = true; this.fur.renderOrder = 1;
    this.att = []; this.#eyes(quality); this.#whiskers(); this.collarG = new THREE.Group(); this.group.add(this.collarG); this.setCoat(def);
  }
  restOf(n) { return this.data.bones[this.index[n]].pos; }
  #attach(obj, bone, m) { obj.matrixAutoUpdate = false; obj.frustumCulled = false; this.group.add(obj); this.att.push({ obj, bone: this.index[bone], m }); return obj; }
  #eyes(q) {
    const e = this.data.eye, g = new THREE.SphereGeometry(e.r, 40, 28); this.eyes = [];
    this.eyeU = { uIris: { value: C('#8a9a4a') }, uIris2: { value: C('#405020') }, uPupil: { value: .5 }, uTrip: this.uniforms.uTrip, uTime: this.uniforms.uTime, uPupilDir: { value: new V3() }, uLid: { value: 0 } }; this.eyeL = { ...this.eyeU, uIris: { value: C('#8a9a4a') }, uIris2: { value: C('#405020') } };   // each eye has its own colour, everything else is shared
    for (const s of [1, -1]) {
      const m = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .06, metalness: 0, specularIntensity: .22 }); m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, s > 0 ? this.eyeU : this.eyeL);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEp=position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + EYE_FRAG_PARS).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + EYE_FRAG.replaceAll('uSide', '1.')); };
      const o = new THREE.Mesh(g, m); o.receiveShadow = true; const base = new V3(s * e.pos[0], e.pos[1], e.pos[2]), dir = new V3(s * .16, e.dir[1] * .6, e.dir[2]).normalize();
      const at = { obj: o, bone: this.index.head, m: new THREE.Matrix4(), base, dir, side: s }; o.matrixAutoUpdate = false; o.frustumCulled = false; this.group.add(o); this.att.push(at); this.eyes.push(at); this.#aim(at, 0, 0);
      const lm = this.lidMat ||= new THREE.MeshStandardMaterial({ color: '#666', roughness: .9, side: THREE.DoubleSide, vertexColors: true }), lid = new THREE.Mesh(this.lidGeo ||= lidGeo(e.r + .0007), lm);
      const la = { obj: lid, bone: this.index.head, m: new THREE.Matrix4(), base, dir, side: s }; lid.matrixAutoUpdate = false; lid.frustumCulled = false; this.group.add(lid); this.att.push(la); (this.lids ||= []).push(la);
    }
  }
  #aim(at, yaw, pitch) { // sphere's +Z is the pupil
    const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), at.dir.clone().applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'))); at.m.compose(at.base, q, WIDE.copy(at.k || ONE).multiplyScalar(1 + .07 * (this.wide || 0))); }
  blink(k) { // 0 open .. 1 shut: a skin cap rolls down over the ball. Some breeds never open it all the way
    const [hang, slant] = this.lid0 || [0, -.2]; k = hang + (1 - hang) * k;
    for (const l of this.lids) { const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), l.dir).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.75 + k * 1.72, 0, l.side * slant * (1 - k * k), 'ZXY'))); l.m.compose(l.base, q, WIDE.copy(l.k || ONE).multiplyScalar(1 + .07 * (this.wide || 0))); l.obj.visible = k > .02 || hang !== 0; } }
  look(yaw, pitch, wide = 0) { this.wide = wide; for (const e of this.eyes) this.#aim(e, yaw, pitch); } // wide 0..1: eyes like saucers
  #whiskers() {
    const pos = [], idx = [], al = [], roots = []; let k = 0, seed = 3; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const add = (p, d, len, droop, r) => { const n = 9, dir = new V3(...d).normalize(), side = new V3(0, 1, 0).cross(dir).normalize(), up = new V3().crossVectors(dir, side);
      for (let ring = 0; ring < 2; ring++) { const s = ring ? side : up; for (let i = 0; i <= n; i++) { const t = i / n, c = new V3(...p).addScaledVector(dir, len * t).add(new V3(0, -droop * t * t * len, t * t * len * .25)), w = r * (1 - t * .92);
        pos.push(c.x - s.x * w, c.y - s.y * w, c.z - s.z * w, c.x + s.x * w, c.y + s.y * w, c.z + s.z * w); al.push(t, t); if (i < n) { const a = k + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } k += (n + 1) * 2; for (let i = 0; i < (n + 1) * 2; i++) roots.push(p); } };
    for (const s of [1, -1]) { for (let row = 0; row < 3; row++) for (let c = 0; c < 4; c++) add([s * (.0125 + c * .0014), .3015 - row * .0028, -(.2755 - c * .0032)], [s * (1 + R() * .1), .30 - row * .2 + R() * .08, -.42 + c * .20], .036 + c * .006 + R() * .008, .35 + R() * .3, .00021);
      for (let i = 0; i < 3; i++) add([s * (.012 + i * .003), .3315, -(.2545 - i * .003)], [s * (.5 + i * .25), .95, -.55], .024 + R() * .006, .4, .00016); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
    const m = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: .35, side: THREE.DoubleSide, emissive: '#fff4e4', emissiveIntensity: .06 }); this.whisk = this.#attach(new THREE.Mesh(g, m), 'head', new THREE.Matrix4()); this.whiskBase = { pos: Float32Array.from(pos), roots };
  }
  #breed(def) { if (this.shaped === def.id) return; this.shaped = def.id; const a = this.geo.attributes; this.hairK = reshape(this.data, this.src, def.id, a.position.array, a.normal.array, a.fur.array); rebone(this.data, this.src, def.id, a.skinIndex.array, a.skinWeight.array); a.skinIndex.needsUpdate = a.skinWeight.needsUpdate = a.position.needsUpdate = a.normal.needsUpdate = a.fur.needsUpdate = true;
    const e = this.data.eye, k = eyeScale(def.id); for (const t of [...this.eyes, ...this.lids]) { t.base.set(...warpHead([t.side * e.pos[0], e.pos[1], e.pos[2]], def.id)); (t.k ||= new V3()).set(...k); } this.look(0, 0); this.lid0 = lidOf(def.id); this.blink(0);
    const w = this.whiskBase, p = this.whisk.geometry.attributes.position; let last = null, d = null; for (let i = 0; i < w.roots.length; i++) { const r = w.roots[i]; if (r !== last) { last = r; const q = warpHead(r, def.id); d = [q[0] - r[0], q[1] - r[1], q[2] - r[2]]; } for (let c = 0; c < 3; c++) p.array[i * 3 + c] = w.pos[i * 3 + c] + d[c]; } p.needsUpdate = true; this.whisk.visible = !def.bare; this.whisk.material.color.set(def.whisk || '#fffaf0'); this.whisk.material.emissive.set(def.whisk || '#fff4e4'); this.whisk.material.roughness = def.whisk ? 1 : .35; this.whisk.material.envMapIntensity = def.whisk ? 0 : 1; this.#sulk(def); }
  setCoat(def) {
    this.def = def; this.#breed(def); const g = this.src, o = new THREE.Color(), a = this.coat.array, reg = {}; o.a = 0;
    for (let i = 0; i < g.nv; i++) { reg.tail = g.reg[i * 4] / 255; reg.head = g.reg[i * 4 + 1] / 255; reg.ear = g.reg[i * 4 + 2] / 255; reg.inner = g.reg[i * 4 + 3] / 255; def.paint(o, g.pos[i * 3], g.pos[i * 3 + 1], -g.pos[i * 3 + 2], reg); a[i * 4] = o.r; a[i * 4 + 1] = o.g; a[i * 4 + 2] = o.b; a[i * 4 + 3] = o.a; }
    this.coat.needsUpdate = true; this.uniforms.uCoat.value = coatTexture(def, this.data.geo[0]); this.uniforms.uFurLen.value = def.fur * this.hairK; this.uniforms.uBare.value = def.bare ? 1 : 0; this.uniforms.uSkin.value.copy(C(def.skin)); this.eyeU.uIris.value.copy(C(def.eye[0])); this.eyeU.uIris2.value.copy(C(def.eye[1])); this.eyeL.uIris.value.copy(C((def.eyeL || def.eye)[0])); this.eyeL.uIris2.value.copy(C((def.eyeL || def.eye)[1])); this.basePupil = def.pupil; def.paint(o, .022, .326, .25, { tail: 0, head: 1, ear: 0, inner: 0 }); { const k = def.sulk ? .5 : 1; this.lidMat.color.setRGB(o.r * .92 * k, o.g * .88 * k, o.b * .85 * k); }
    this.uniforms.uWhite.value = def.white || 0; this.uniforms.uGloss.value = def.gloss || 0;
    if (this.hat) this.wear(this.hat); this.att = this.att.filter(t => { if (t.collar) this.group.remove(t.obj); return !t.collar; }); this.uniforms.uCollar.value = def.collar ? 1 : 0; if (def.collar) this.#collar(def.collar);
  }
  // a sulking mouth: the line of the lips drawn as a thin cord on the skin, and one lower tooth that never made it back inside
  #skinAt(x, y) { const p = this.geo.attributes.position.array, r = this.src.reg, I = this.src.idx; let best = null; if (!this.faceTri) { this.faceTri = []; for (let i = 0; i < I.length; i += 3) if (r[I[i] * 4 + 1] > 200 && this.src.pos[I[i] * 3 + 1] < .315 && this.src.pos[I[i] * 3 + 2] < -.235) this.faceTri.push(i); }
    for (const i of this.faceTri) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, d = (p[b + 1] - p[c + 1]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 1] - p[c + 1]); if (Math.abs(d) < 1e-12) continue; const u = ((p[b + 1] - p[c + 1]) * (x - p[c]) + (p[c] - p[b]) * (y - p[c + 1])) / d, v = ((p[c + 1] - p[a + 1]) * (x - p[c]) + (p[a] - p[c]) * (y - p[c + 1])) / d, w = 1 - u - v; if (u < -.001 || v < -.001 || w < -.001) continue; const z = u * p[a + 2] + v * p[b + 2] + w * p[c + 2]; if (best === null || z < best) best = z; } return best; }
  #sulk(def) { this.att = this.att.filter(t => { if (t.sulk) { this.group.remove(t.obj); t.obj.geometry.dispose(); } return !t.sulk; }); if (!def.sulk) return; const { line, tooth } = def.sulk, add = (g, m) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; this.#attach(o, 'head', new THREE.Matrix4()); this.att[this.att.length - 1].sulk = true; return o; };
    const P = []; for (const s of [-1, 1]) for (const [x, y] of s < 0 ? [...line].reverse() : line.slice(1)) { const z = this.#skinAt(s * x, y); if (z !== null) P.push(new V3(s * x, y, z - .0006)); } if (P.length < 4) return;
    const c = new THREE.CatmullRomCurve3(P), n = 48, g = new THREE.TubeGeometry(c, n, 1, 6), q = g.attributes.position, o = new V3(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); const r = .0016 * (.35 + .65 * Math.sin(Math.PI * i / n) ** .5); for (let k = 0; k <= 6; k++) { const j = i * 7 + k; q.setXYZ(j, o.x + (q.getX(j) - o.x) * r, o.y + (q.getY(j) - o.y) * r, o.z + (q.getZ(j) - o.z) * r); } } add(g, this.lipMat ||= new THREE.MeshStandardMaterial({ color: '#0d0807', roughness: 1, envMapIntensity: .2 }));
    if (tooth) { const z = this.#skinAt(tooth[0], tooth[1]), t = new THREE.ConeGeometry(.0017, .0062, 10); t.scale(1, 1, .7); t.rotateX(.18); t.translate(tooth[0], tooth[1], z - .0009); add(t, this.toothMat ||= new THREE.MeshStandardMaterial({ color: '#fff6df', roughness: .3 })); } }
  #collar(hex) {
    const mat = new THREE.MeshStandardMaterial({ color: hex, roughness: .72 }), metal = new THREE.MeshStandardMaterial({ color: '#d8c48a', roughness: .25, metalness: 1 });
    // ring frame at the throat, tilted with the neck
    const c = new V3(0, .272, -.163), ax = new V3(0, .62, -.78).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), ax), M = new THREE.Matrix4().compose(c, q, new V3(1, 1, 1));
    const band = []; for (const [r, h] of [[.0475, -.0052], [.0488, -.0045], [.0492, 0], [.0488, .0045], [.0475, .0052], [.0460, 0], [.0475, -.0052]]) band.push(new THREE.Vector2(r, h));
    const add = (g, m, mm) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; this.#attach(o, 'neck2', M.clone().multiply(mm || new THREE.Matrix4())); this.att[this.att.length - 1].collar = true; };
    const T = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
    add(new THREE.LatheGeometry(band, 64), mat); add(new THREE.SphereGeometry(.0062, 20, 14), metal, T(0, -.010, -.0502)); add(new THREE.TorusGeometry(.0028, .0007, 8, 20), metal, T(0, -.0035, -.0507));
    const bow = new THREE.SphereGeometry(.0085, 20, 14); for (const s of [1, -1]) add(bow, mat, T(s * .0095, 0, .0523, 0, 0, s * .25, 1.05, .72, .42)); add(new THREE.SphereGeometry(.0038, 14, 10), mat, T(0, 0, .0555));
  }
  // a hat: origin sits on the crown between the ears
  wear(o) { this.att = this.att.filter(t => { if (t.hat) this.group.remove(t.obj); return !t.hat; }); this.hat = o; if (!o) return; const c = warpHead([0, .3475, -.2185], this.def.id), m = new THREE.Matrix4().makeRotationX(-.12).setPosition(c[0], c[1], c[2]); o.traverse(q => { q.frustumCulled = false; if (q.isMesh) q.castShadow = true; }); this.#attach(o, 'head', m); this.att[this.att.length - 1].hat = true; }
  // bm: Float32Array of world bone matrices relative to rest pose, written by the rig
  apply() { const m = new THREE.Matrix4(), b = this.skel.boneMatrices, e = m.elements; for (const t of this.att) {
    if (t.mix) { e.fill(0); for (const [k, w] of t.mix) for (let i = 0; i < 16; i++) e[i] += w * b[k * 16 + i];   // rides on the skin of several bones: their mean, made rigid again
      let l = 1 / Math.hypot(e[0], e[1], e[2]); e[0] *= l; e[1] *= l; e[2] *= l; const d = e[0] * e[4] + e[1] * e[5] + e[2] * e[6]; e[4] -= d * e[0]; e[5] -= d * e[1]; e[6] -= d * e[2]; l = 1 / Math.hypot(e[4], e[5], e[6]); e[4] *= l; e[5] *= l; e[6] *= l; const [px, py, pz] = t.c, x = b, X = [0, 0, 0]; for (const [k, w] of t.mix) for (let i = 0; i < 3; i++) X[i] += w * (x[k * 16 + i] * px + x[k * 16 + 4 + i] * py + x[k * 16 + 8 + i] * pz + x[k * 16 + 12 + i]);
      e[8] = e[1] * e[6] - e[2] * e[5]; e[9] = e[2] * e[4] - e[0] * e[6]; e[10] = e[0] * e[5] - e[1] * e[4]; for (let i = 0; i < 3; i++) e[12 + i] = X[i] - e[i] * px - e[4 + i] * py - e[8 + i] * pz; m.multiply(t.m); } else m.fromArray(b, t.bone * 16).multiply(t.m); t.obj.matrix.copy(m); t.obj.matrixWorldNeedsUpdate = true; } }
  lod(d) { const n = Math.round(this.shells * Math.min(1.3, Math.sqrt(this.hairK || 1)) * (this.eco || 1) * Math.min(1, Math.max(.3, 1 / d))); this.furGeo.instanceCount = n; this.uniforms.uShells.value = n; if (this.skinLod) { const [m, f] = this.skinLod; d > .9 ? this.geo.setDrawRange(m, f) : this.geo.setDrawRange(0, m); } }
}
