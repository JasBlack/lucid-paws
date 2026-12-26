// Breeds: every cat starts from the same sculpt and is reshaped here, in rest pose, before it is painted.
// Rest frame: x right, y up, f forward (metres). Bones do not move, so every breed shares one skeleton and one set of motions.
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const g3 = (x, y, z, s) => Math.exp(-(x * x + y * y + z * z) / (2 * s * s));
const HC = [0, .312, .222], EYE = [.0172, .3130, .2478], EB = [.0245, .3400, .2190], EA = (() => { const a = [.0140, .0420, -.0045], l = Math.hypot(...a); return a.map(v => v / l); })();

// girth [x,y] torso, leg = limb thickness, neck, tail = tail thickness, head = [x,y,f] size, muz = shorten muzzle (m, + is shorter), muzW width, muzY lift,
// cheek = jowl (m), dome = forehead (m), eye = eye size, ear = [length, width, spread m, tilt out rad]
// hair: all, ruff (neck and chest), tail, belly, legs (feathering), cheek, tuft (ear tips)
const D = { girth: [1, 1], leg: 1, neck: 1, tail: 1, head: [1, 1, 1], muz: 0, muzW: 1, muzY: 0, cheek: 0, dome: 0, eye: 1, ear: [1, 1, 0, 0], hair: {} };
export const SHAPES = {
  pamuk: { girth: [.95, .97], leg: .94, neck: .96, head: [.97, 1, 1.0], muz: -.001, ear: [1.14, 1.05, -.001, -.05], hair: { all: 1.1, ruff: 1.75, tail: 2.5, belly: 1.6, legs: 1.7, cheek: 1.15, tuft: 1.8 } },
  boncuk: { girth: [1.02, 1], leg: 1.03, neck: 1.03, head: [1.02, 1, 1.0], hair: { all: 1, ruff: 1.25, tail: 1.9, belly: 1.2, legs: 1.2 } },
  duman: { girth: [1.12, 1.08], leg: 1.1, neck: 1.08, head: [1.07, 1.02, 1.0], cheek: .0045, muz: .0015, ear: [.93, 1, .001, .05], hair: { ruff: 1.1 } },
  zeytin: { girth: [.97, .97], leg: .97, hair: {} },
  aslan: { girth: [1.12, 1.1], leg: 1.16, neck: 1.1, tail: 1.1, head: [1.03, 1.03, 1.05], muz: -.0045, muzW: 1.2, muzY: -.0006, cheek: .002, eye: .97, ear: [1.24, 1.08, .0005, .02], hair: { all: 1.35, ruff: 2.35, tail: 2.7, belly: 1.9, legs: 2.1, cheek: 1.55, tuft: 2.4 } },
  ipek: { girth: [.86, .90], leg: .84, neck: .86, tail: .8, head: [.90, .97, 1.03], muz: -.0065, muzW: .84, cheek: -.004, eye: .98, ear: [1.32, 1.38, .0035, .20], hair: { all: .55, ruff: .8, tail: .6, belly: .8, cheek: .6 } },
  lokum: { girth: [1.0, 1.08], leg: .92, neck: .84, tail: .72, head: [.95, .98, 1.0], muz: -.001, cheek: .0030, dome: .001, eye: 1.08, ear: [1.42, 1.42, .0030, .16], hair: { none: 1 } },
  sultan: { girth: [1.22, 1.14], leg: 1.26, neck: 1.16, tail: 1.12, head: [1.12, 1.06, .98], muz: .0125, muzW: 1.12, muzY: .0025, cheek: .0060, dome: .0030, eye: 1.17, ear: [.70, .90, .0045, .26], hair: { all: 1.75, ruff: 2.3, tail: 2.6, belly: 2.0, legs: 2.5, cheek: 1.6, tuft: 1.8 } },
};

const spine = f => .236 + .004 * ss(.03, .1, f);
// one point through the reshaping. m = per-vertex masks {head, neck, tail, ear, leg, ax:[x,f] limb axis}
function warp(p, S, m) {
  let [x, y, f] = p; const sx = x < 0 ? -1 : 1, torso = Math.max(0, 1 - m.head - m.neck - m.tail - m.leg);
  if (torso > 0) { x *= 1 + (S.girth[0] - 1) * torso; if (y < spine(f)) y = spine(f) + (y - spine(f)) * (1 + (S.girth[1] - 1) * torso * ss(-.21, -.12, f)); }
  if (m.neck > 0) { const k = 1 + (S.neck - 1) * m.neck, a = Math.min(1, Math.max(0, ((f - .112) * .084 + (y - .24) * .066) / (.084 * .084 + .066 * .066))), cy = .24 + .066 * a, cf = .112 + .084 * a; x *= k; y = cy + (y - cy) * k; f = cf + (f - cf) * k; }
  if (m.tail > 0) { const k = 1 + (S.tail - 1) * m.tail, cy = .243 - .010 * ss(-.4, -.52, f); x *= k; y = cy + (y - cy) * k; }
  if (m.leg > 0) { const k = 1 + (S.leg - 1) * m.leg; x = m.ax[0] + (x - m.ax[0]) * k; f = m.ax[1] + (f - m.ax[1]) * k; }
  if (m.head > 0) {
    let X = x, Y = y, F = f; const e = m.ear;
    if (e > 0) { const [el, ew, sp, tl] = S.ear, q = [X - sx * EB[0], Y - EB[1], F - EB[2]], a = [sx * EA[0], EA[1], EA[2]], h = q[0] * a[0] + q[1] * a[1] + q[2] * a[2], hp = Math.max(0, h); let u = q.map((v, i) => a[i] * (h + hp * (el - 1)) + (v - a[i] * h) * ew);
      const c = Math.cos(tl), s = Math.sin(tl) * sx; u = [u[0] * c + u[1] * s, u[1] * c - u[0] * s, u[2]]; const n = [EB[0] * sx + u[0], EB[1] + u[1], EB[2] + u[2]]; X += (n[0] - X) * e; Y += (n[1] - Y) * e; F += (n[2] - F) * e; }
    X += sx * S.ear[2] * ss(.330, .345, Y) * Math.min(1, Math.abs(X) / .012);
    const er = Math.hypot(Math.abs(X) - EYE[0], Y - EYE[1], F - EYE[2]), ek = (S.eye - 1) * ss(.024, .0125, er) * (1 - e); X += (X - sx * EYE[0]) * ek; Y += (Y - EYE[1]) * ek; F += (F - EYE[2]) * ek;
    const ed = ss(.011, .021, er), mk = ss(.2575, .284, F) * ed, mz = ss(.250, .270, F) * ss(.320, .306, Y) * ed; F -= S.muz * mk; Y += S.muzY * mk; X *= 1 + (S.muzW - 1) * mz;
    const ck = g3(Math.abs(X) - .031, Y - .299, F - .226, .0135) * ed; X += sx * S.cheek * ck; Y -= Math.abs(S.cheek) * .25 * ck; const dk = g3(X * .7, Y - .343, F - .238, .014) * ed; F += S.dome * dk; Y += S.dome * .7 * dk;
    X = HC[0] + (X - HC[0]) * S.head[0]; Y = HC[1] + (Y - HC[1]) * S.head[1]; F = HC[2] + (F - HC[2]) * S.head[2]; const h = m.head; x += (X - x) * h; y += (Y - y) * h; f += (F - f) * h;
  }
  return [x, y, f];
}
const HEAD = { head: 1, neck: 0, tail: 0, leg: 0, ear: 0, ax: [0, 0] };
export const shapeOf = id => ({ ...D, ...(SHAPES[id] || {}) });
export const warpHead = (p, id) => { const q = warp([p[0], p[1], -p[2]], shapeOf(id), HEAD); return [q[0], q[1], -q[2]]; };
export const eyeScale = id => { const S = shapeOf(id); return [S.eye * S.head[0], S.eye * S.head[1], S.eye * S.head[2]]; };

// masks per vertex never change: worked out once per level of detail
function masks(data, g) {
  if (g.masks) return g.masks; const B = data.bones, ix = Object.fromEntries(B.map((b, i) => [b.name, i])), n = g.nv, out = new Array(n);
  const chain = s => [['hum', 'rad', 'paw', 'toe'], ['tib', 'met', 'ptoe']].map(c => c.map(k => { const p = B[ix[k + s]].pos; return [p[0], p[1], -p[2]]; })), CH = { R: chain('R'), L: chain('L') };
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
    }
    len[i] = L; if (L > max) max = L; }
  const top = Math.max(.016, max); for (let i = 0; i < n; i++) { fur[i * 4] = Math.round(Math.max(len[i] / top, !h.none && g.fur[i * 4] > 13 ? .034 : 0) * 255); fur[i * 4 + 1] = g.fur[i * 4 + 1]; fur[i * 4 + 2] = g.fur[i * 4 + 2]; fur[i * 4 + 3] = g.fur[i * 4 + 3]; }
  return top / .016;
}
