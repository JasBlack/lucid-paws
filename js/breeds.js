// Breeds: every cat starts from the same sculpt and is reshaped here, in rest pose, before it is painted.
// Rest frame: x right, y up, f forward (metres). Bones do not move, so every breed shares one skeleton and one set of motions.
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const g3 = (x, y, z, s) => Math.exp(-(x * x + y * y + z * z) / (2 * s * s));
const HC = [0, .312, .222], EYE = [.0172, .3130, .2478], EB = [.0245, .3400, .2190], EA = (() => { const a = [.0140, .0420, -.0045], l = Math.hypot(...a); return a.map(v => v / l); })();

// girth [x,y] torso, leg = limb thickness, neck, tail = tail thickness, head = [x,y,f] size, muz = shorten muzzle (m, + is shorter), muzW width, muzY lift,
// cheek = jowl (m), dome = forehead (m), eye = eye size, ear = [length, width, spread m, tilt out rad]
// brow = [skin over the eye pulled down (m), ridge pushed forward (m), more of it towards the nose 0..1], lid = [how far the lid always hangs 0..1, slant (rad)],
// frown = mouth corners pulled down (m), jowl = loose cheeks beside the mouth (m), chin = lower jaw forward (m), nick = a bite out of one ear, bob = length of the tail 0..1
// belly = how far it hangs between the legs (m)
// hair: all, ruff (neck and chest), tail, belly, legs (feathering), cheek, tuft (ear tips)
const D = { girth: [1, 1], leg: 1, neck: 1, tail: 1, head: [1, 1, 1], muz: 0, muzW: 1, muzY: 0, cheek: 0, dome: 0, eye: 1, ear: [1, 1, 0, 0], brow: null, lid: null, frown: 0, jowl: 0, chin: 0, nick: 0, bob: 1, belly: 0, hair: {} };
export const SHAPES = {
  pamuk: { girth: [.93, .95], leg: .92, neck: .95, head: [.96, 1, 1.0], muz: -.001, ear: [1.18, 1.06, -.001, -.05], hair: { all: 1.25, ruff: 1.9, tail: 4.6, belly: 1.9, legs: 1.9, cheek: 1.2, tuft: 1.8 } },
  boncuk: { girth: [1.08, 1.03], leg: 1.08, neck: 1.06, head: [1.05, 1, 1.0], cheek: .002, ear: [.96, 1.04, .001, .05], hair: { all: 1, ruff: 1.35, tail: 3.8, belly: 1.2, legs: 1.25 } },
  duman: { girth: [1.22, 1.16], leg: 1.2, neck: 1.2, tail: 1.3, head: [1.13, 1.05, 1.0], cheek: .0065, muz: .003, dome: .0015, eye: 1.05, ear: [.82, 1, .0025, .12], hair: { all: .95, ruff: 1.0, tail: 1.35, cheek: 1.1 } },
  zeytin: { girth: [.90, .92], leg: .90, neck: .90, tail: .9, head: [.95, .98, 1.02], muz: -.002, ear: [1.12, 1.05, 0, .02], hair: { all: .55, ruff: .5, tail: .7, cheek: .8 } },
  aslan: { girth: [1.18, 1.14], leg: 1.24, neck: 1.18, tail: 1.15, head: [1.07, 1.05, 1.08], muz: -.0055, muzW: 1.25, muzY: -.0006, cheek: .003, eye: .95, ear: [1.30, 1.08, .0005, .02], hair: { all: 1.5, ruff: 2.9, tail: 3.6, belly: 2.1, legs: 2.2, cheek: 2.0, tuft: 2.8 } },
  ipek: { girth: [.86, .88], leg: .80, neck: .84, tail: .80, head: [.90, .97, 1.06], muz: -.0055, muzW: .84, cheek: -.0025, ear: [1.30, 1.26, .0025, .17], hair: { all: .55, ruff: .42, tail: .5, belly: .6, legs: .6, cheek: .5 } },
  lokum: { girth: [1.0, 1.08], leg: .92, neck: .84, tail: .72, head: [.95, .98, 1.0], muz: -.001, cheek: .0030, dome: .001, eye: 1.08, ear: [1.42, 1.42, .0030, .16], hair: { none: 1 } },
  sultan: { girth: [1.22, 1.14], leg: 1.26, neck: 1.16, tail: 1.12, head: [1.12, 1.06, .98], muz: .0125, muzW: 1.12, muzY: .0025, cheek: .0060, dome: .0030, eye: 1.17, ear: [.70, .90, .0045, .26], hair: { all: 1.75, ruff: 2.3, tail: 3.4, belly: 2.2, legs: 2.5, cheek: 1.6, tuft: 1.8 } },
  komur: { girth: [1.02, .98], leg: 1.0, neck: .98, tail: .92, head: [1.04, 1.02, .99], muz: .002, cheek: .0035, dome: .001, eye: 1.12, ear: [1.0, 1.06, .001, .08], hair: { all: .68, ruff: .62, tail: .8, belly: .7, legs: .8, cheek: .7 } },
  huysuz: { girth: [1.42, 1.22], belly: .030, leg: 1.46, neck: 1.34, tail: 1.5, head: [1.27, 1.06, .97], muz: .0135, muzW: 1.14, muzY: .0030, cheek: .0085, dome: .0030, eye: 1.04, ear: [.62, .92, .0060, .30], brow: [.0045, .0045, .7], lid: [-.07, -.34], frown: .0045, jowl: .0045, chin: .0040, nick: 1, bob: .6, hair: { all: .95, ruff: .85, tail: 1.5, belly: 1.0, legs: .9, cheek: 1.25, tuft: 1.6, chin: .0017 } },
  benek: { girth: [.98, .92], leg: 1.06, neck: 1.02, tail: 1.18, head: [.94, .96, 1.05], muz: -.0035, muzW: 1.14, cheek: .001, ear: [.84, .98, .0008, .10], hair: { all: .32, ruff: .3, tail: .45, belly: .4, legs: .4, cheek: .4 } },
  lale: { girth: [1.04, 1.02], leg: 1.0, neck: 1.0, tail: 1.25, head: [1.03, 1, 1.0], cheek: .003, ear: [1.02, 1.06, .001, .06], bob: .17, hair: { all: .8, ruff: .8, tail: 2.8, cheek: .9 } },
};

// the sculpt has a tail like a string of beads, one per bone: this evens it out. TK holds how much to swell or shrink at each place
let TK = null; const T0 = -.225, T1 = -.515, TN = 97, tailK = f => { if (!TK || f > T0 || f < T1) return 1; const u = (T0 - f) / (T0 - T1) * (TN - 1), i = Math.min(TN - 2, Math.floor(u)); return TK[i] + (TK[i + 1] - TK[i]) * (u - i); }, tailY = f => .243 - .010 * ss(-.4, -.52, f) - .009 * ss(-.42, -.53, f);
function evenTail(g) { if (TK) return; const V = []; for (let i = 0; i < g.nv; i++) if (g.reg[i * 4]) V.push([-g.pos[i * 3 + 2], g.pos[i * 3], g.pos[i * 3 + 1]]); const at = i => T0 + (T1 - T0) * i / (TN - 1), mean = (f, w) => { let a = 0, b = 0, lo = 9, hi = -9; for (const v of V) if (Math.abs(v[0] - f) < .004) { lo = Math.min(lo, v[2]); hi = Math.max(hi, v[2]); } const cy = (lo + hi) / 2; for (const v of V) { const k = Math.max(0, 1 - Math.abs(v[0] - f) / w); if (k) { a += k * Math.hypot(v[1], v[2] - cy); b += k; } } return a / b; };
  const R = Array.from({ length: TN }, (_, i) => mean(at(i), .0045)), n = Math.round(.0315 / ((T0 - T1) / (TN - 1)) / 2); TK = R.map((r, i) => { let s = 0, c = 0; for (let k = -n; k <= n; k++) { const j = i + k; if (j >= 0 && j < TN) { s += R[j]; c++; } } return 1 + (s / c / r - 1) * ss(0, 6, i) * ss(TN - 1, TN - 7, i); }); }
const spine = f => .236 + .004 * ss(.03, .1, f);
// one point through the reshaping. m = per-vertex masks {head, neck, tail, ear, leg, ax:[x,f] limb axis}
function warp(p, S, m) {
  let [x, y, f] = p; const sx = x < 0 ? -1 : 1, torso = Math.max(0, 1 - m.head - m.neck - m.tail - m.leg);
  if (torso > 0) { x *= 1 + (S.girth[0] - 1) * torso * (S.belly ? 1 - .75 * ss(.030, .044, Math.abs(x)) * ss(.045, .075, f) * ss(.205, .165, y) : 1); if (y < spine(f)) y = spine(f) + (y - spine(f)) * (1 + (S.girth[1] - 1) * torso * ss(-.21, -.12, f)); if (S.belly) y -= S.belly * torso * ss(-.125, -.045, f) * ss(.095, .035, f) * ss(.225, .165, p[1]); }
  if (m.neck > 0) { const k = 1 + (S.neck - 1) * m.neck, a = Math.min(1, Math.max(0, ((f - .112) * .084 + (y - .24) * .066) / (.084 * .084 + .066 * .066))), cy = .24 + .066 * a, cf = .112 + .084 * a; x *= k; y = cy + (y - cy) * k; f = cf + (f - cf) * k; }
  if (m.tailed) { const k = tailK(f), cy = tailY(f); x *= k; y = cy + (y - cy) * k; }
  if (S.bob < 1 && m.tailed && f < -.2) f = -.2 + (f + .2) * S.bob;
  if (m.tail > 0) { const k = 1 + (S.tail - 1) * m.tail, cy = .243 - .010 * ss(-.4, -.52, f); x *= k; y = cy + (y - cy) * k; }
  if (m.leg > 0) { const k = 1 + (S.leg - 1) * m.leg; x = m.ax[0] + (x - m.ax[0]) * k; f = m.ax[1] + (f - m.ax[1]) * k; }
  if (m.head > 0) {
    let X = x, Y = y, F = f; const e = m.ear;
    if (e > 0) { const [el, ew, sp, tl] = S.ear, q = [X - sx * EB[0], Y - EB[1], F - EB[2]], a = [sx * EA[0], EA[1], EA[2]], h = q[0] * a[0] + q[1] * a[1] + q[2] * a[2], hp = Math.max(0, h); let u = q.map((v, i) => a[i] * (h + hp * (el - 1)) + (v - a[i] * h) * ew);
      const c = Math.cos(tl), s = Math.sin(tl) * sx; u = [u[0] * c + u[1] * s, u[1] * c - u[0] * s, u[2]]; if (S.nick && sx < 0) { const d = Math.hypot((h - .027) / .0070, (-q[0] - .0125) / .0125), k = ss(1, .45, d); u[0] += .0150 * k; u[1] -= .0040 * k; } const n = [EB[0] * sx + u[0], EB[1] + u[1], EB[2] + u[2]]; X += (n[0] - X) * e; Y += (n[1] - Y) * e; F += (n[2] - F) * e; }
    X += sx * S.ear[2] * ss(.330, .345, Y) * Math.min(1, Math.abs(X) / .012);
    if (S.brow) { const [bd, bf, bi] = S.brow, ax = Math.abs(X), r0 = Math.hypot(ax - EYE[0], Y - EYE[1], F - EYE[2]), ball = ss(.003, .008, r0), up = ss(.3115, .3175, Y) * ss(.027, .0125, r0) * (1 - e) * ball, inn = (1 - bi * .5 + bi * ss(.028, .010, ax)) * ball; Y -= bd * up * inn; F += bf * g3(ax - .015, Y - .3225, F - .257, .0075) * inn * (1 - e);
      if (up > 0) { const d = [ax - EYE[0], Y - EYE[1], F - EYE[2]], r = Math.hypot(...d), lo = Math.min(r0, .0112); if (r < lo + .0004) { const k = 1 + ((lo + .0004) / r - 1) * Math.min(1, up * 3); X = sx * (EYE[0] + d[0] * k); Y = EYE[1] + d[1] * k; F = EYE[2] + d[2] * k; } } }
    if (S.frown || S.jowl || S.chin) { const ax = Math.abs(X), c = g3(ax - .0145, (Y - .2935) * .8, F - .266, .0062), j = g3(ax - .0175, Y - .2905, F - .258, .0085), h = g3(ax * .7, Y - .2870, F - .270, .0070); Y -= S.frown * c + S.jowl * .8 * j; X += sx * S.jowl * j * Math.min(1, ax / .008); F += S.chin * h; Y += S.chin * .25 * h; }
    const er = Math.hypot(Math.abs(X) - EYE[0], Y - EYE[1], F - EYE[2]), ek = (S.eye - 1) * ss(.024, .0125, er) * (1 - e); X += (X - sx * EYE[0]) * ek; Y += (Y - EYE[1]) * ek; F += (F - EYE[2]) * ek;
    const ed = ss(.011, .021, er), mk = ss(.2575, .284, F) * ed, mz = ss(.250, .270, F) * ss(.320, .306, Y) * ed; F -= S.muz * mk; if (S.muz > .013) F -= mk * (11 * X * X + .0045 * ss(.293, .281, Y));  Y += S.muzY * mk; X *= 1 + (S.muzW - 1) * mz;
    const ck = g3(Math.abs(X) - .031, Y - .299, F - .226, .0135) * ed; X += sx * S.cheek * ck; Y -= Math.abs(S.cheek) * .25 * ck; const dk = g3(X * .7, Y - .343, F - .238, .014) * ed; F += S.dome * dk; Y += S.dome * .7 * dk;
    X = HC[0] + (X - HC[0]) * S.head[0]; Y = HC[1] + (Y - HC[1]) * S.head[1]; F = HC[2] + (F - HC[2]) * S.head[2]; const h = m.head; x += (X - x) * h; y += (Y - y) * h; f += (F - f) * h;
  }
  return [x, y, f];
}
const HEAD = { head: 1, neck: 0, tail: 0, leg: 0, ear: 0, ax: [0, 0] };
export const shapeOf = id => ({ ...D, ...(SHAPES[id] || {}) });
export const warpHead = (p, id) => { const q = warp([p[0], p[1], -p[2]], shapeOf(id), HEAD); return [q[0], q[1], -q[2]]; };
export const eyeScale = id => { const S = shapeOf(id); return [S.eye * S.head[0], S.eye * S.head[1], S.eye * S.head[2]]; };

export const lidOf = id => shapeOf(id).lid;
// a bobbed tail: the skin that moved up the tail listens to the bones it now lies next to
export function rebone(data, g, id, si, sw) {
  si.set(g.si); sw.set(g.sw); const S = shapeOf(id); if (S.bob >= 1) return; const B = data.bones, T = B.map((b, i) => [b, i]).filter(([b]) => /^tail/.test(b.name)).map(([b, i]) => [i, b.pos[2]]);
  for (let i = 0; i < g.nv; i++) { const z = g.pos[i * 3 + 2]; if (!g.reg[i * 4] || z < .2) continue; const q = .2 + (z - .2) * S.bob, k = ss(.205, .245, z), w = {}; for (let c = 0; c < 4; c++) w[g.si[i * 4 + c]] = (w[g.si[i * 4 + c]] || 0) + g.sw[i * 4 + c] / 255 * (1 - k); let a = 0; while (a < T.length - 2 && T[a + 1][1] < q) a++; const t = Math.min(1, Math.max(0, (q - T[a][1]) / (T[a + 1][1] - T[a][1]))); w[T[a][0]] = (w[T[a][0]] || 0) + k * (1 - t); w[T[a + 1][0]] = (w[T[a + 1][0]] || 0) + k * t;
    const L = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = L.reduce((a, v) => a + v[1], 0); let left = 255; for (let c = 3; c >= 0; c--) { const [b, v] = L[c] || [0, 0], u = c ? Math.min(left, Math.round(v / sum * 255)) : left; left -= u; si[i * 4 + c] = +b; sw[i * 4 + c] = u; } }
}

// masks per vertex never change: worked out once per level of detail
function masks(data, g) {
  if (g.masks) return g.masks; const B = data.bones, ix = Object.fromEntries(B.map((b, i) => [b.name, i])), n = g.nv, out = new Array(n);
  evenTail(data.geo[0]); const chain = s => [['hum', 'rad', 'paw', 'toe'], ['tib', 'met', 'ptoe']].map(c => c.map(k => { const p = B[ix[k + s]].pos; return [p[0], p[1], -p[2]]; })), CH = { R: chain('R'), L: chain('L') };
  const leg = new Set(), neck = new Set(); B.forEach((b, i) => { if (/^(rad|paw|toe|tib|met|ptoe)[RL]$/.test(b.name)) leg.add(i); if (/^neck/.test(b.name)) neck.add(i); });
  for (let i = 0; i < n; i++) { const x = g.pos[i * 3], y = g.pos[i * 3 + 1], f = -g.pos[i * 3 + 2], tail = g.reg[i * 4] ? 1 : 0, head = g.reg[i * 4 + 1] / 255, ear = g.reg[i * 4 + 2] / 255; let l = 0, nk = 0, tw = 0;
    for (let k = 0; k < 4; k++) { const b = g.si[i * 4 + k], w = g.sw[i * 4 + k] / 255; if (leg.has(b)) l += w; else if (neck.has(b)) nk += w; else if (/^tail/.test(B[b].name)) tw += w; }
    let ax = [0, 0]; if (l > .01) { const c = CH[x > 0 ? 'R' : 'L'][f > -.03 ? 0 : 1]; let best = 9; for (let j = 0; j < c.length - 1; j++) { const a = c[j], b = c[j + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = Math.min(1, Math.max(0, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (f - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))), q = [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t], r = Math.hypot(x - q[0], y - q[1], f - q[2]); if (r < best) { best = r; ax = [q[0], q[2]]; } } }
    out[i] = { head, ear, tail: tw, neck: Math.max(0, Math.min(1 - head, nk)), leg: Math.min(1, l), ax, tailed: tail }; }
  return g.masks = out;
}

// writes reshaped positions, normals and hair length into the arrays given; returns the hair scale to use
export function reshape(data, g, id, pos, nrm, fur) {
  const S = shapeOf(id), M = masks(data, g), h = S.hair, n = g.nv, e = 6e-4, len = new Float32Array(n); let max = 0;
  for (let i = 0; i < n; i++) {
    const x = g.pos[i * 3], y = g.pos[i * 3 + 1], f = -g.pos[i * 3 + 2], m = M[i], a = warp([x, y, f], S, m); pos[i * 3] = a[0]; pos[i * 3 + 1] = a[1]; pos[i * 3 + 2] = -a[2];
    let nx = g.nrm[i * 4] / 127, ny = g.nrm[i * 4 + 1] / 127, nf = -g.nrm[i * 4 + 2] / 127; const t = Math.abs(ny) < .8 ? [nf, 0, -nx] : [0, -nf, ny], tl = Math.hypot(...t) || 1; t[0] /= tl; t[1] /= tl; t[2] /= tl; const b = [ny * t[2] - nf * t[1], nf * t[0] - nx * t[2], nx * t[1] - ny * t[0]];
    const p1 = warp([x + t[0] * e, y + t[1] * e, f + t[2] * e], S, m), p2 = warp([x + b[0] * e, y + b[1] * e, f + b[2] * e], S, m), u = p1.map((v, k) => v - a[k]), v = p2.map((w, k) => w - a[k]); let q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...q); if (l > 1e-12) { const s = (q[0] * nx + q[1] * ny + q[2] * nf < 0 ? -1 : 1) / l; nx = q[0] * s; ny = q[1] * s; nf = q[2] * s; }
    nrm[i * 4] = nx * 127; nrm[i * 4 + 1] = ny * 127; nrm[i * 4 + 2] = -nf * 127; nrm[i * 4 + 3] = 0;
    let L = g.fur[i * 4] / 255 * .016; const ax = Math.abs(x), up = (k, w) => { L *= 1 + ((h[k] ?? 1) - 1) * w; }; const face = m.head * ss(.236, .252, f), paw = ss(.060, .030, y);
    if (h.none) L = 0; else {
      L *= 1 + ((h.all ?? 1) - 1) * (1 - face) * (1 - paw * .7) * (1 - m.ear);
      const ruff = Math.max(m.neck, ss(.055, .115, f) * (1 - m.leg) * ss(.268, .235, y)) * (1 - m.head) + m.head * ss(.224, .206, f) * ss(.318, .295, y); up('ruff', Math.min(1, ruff) * (ax < .05 || m.neck ? 1 : .6));
      up('tail', m.tail * ss(0, .16, g.reg[i * 4] / 255)); up('belly', ss(.19, .16, y) * (1 - m.leg) * (1 - m.head) * ss(.10, .06, f)); up('legs', m.leg * (1 - paw * .8) * (1 - m.ax[1] + f < 1 ? 1 : .55)); up('legs', .55 * ss(-.15, -.19, f) * ss(.23, .20, y) * (1 - m.tail) * (1 - m.leg));
      up('cheek', m.head * (1 - m.ear) * ss(.022, .032, ax) * ss(.326, .306, y) * ss(.248, .232, f)); if (m.ear > .3) up('tuft', ss(.366, .380, y) + g.reg[i * 4 + 3] / 255 * .45);
      if (S.nick && x < 0 && m.ear > .3) L *= ss(.007, .013, Math.hypot(x + .046, y - .364));
      if (h.chin) L = Math.max(L, h.chin * m.head * ss(.240, .252, f) * ss(.302, .298, y) * (1 - Math.max(g.fur[i * 4 + 2], g.fur[i * 4 + 3]) / 255));
    }
    len[i] = L; if (L > max) max = L; }
  const top = Math.max(.016, max); for (let i = 0; i < n; i++) { fur[i * 4] = Math.round(Math.max(len[i] / top, !h.none && g.fur[i * 4] > 13 ? .034 : 0) * 255); fur[i * 4 + 1] = g.fur[i * 4 + 1]; fur[i * 4 + 2] = g.fur[i * 4 + 2]; fur[i * 4 + 3] = g.fur[i * 4 + 3]; }
  return top / .016;
}
