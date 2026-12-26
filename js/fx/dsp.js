// Sample-level synthesis of every one-shot sound. Pure functions: (sampleRate, seed) -> Float32Array. No assets, no worklets.
const TAU = Math.PI * 2;
export const rng = seed => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// piecewise curve through [t,v] points, smooth between them
const curve = (pts, t) => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t < pts[i][0]) { const [a, x] = pts[i - 1], [b, y] = pts[i]; const f = (t - a) / (b - a); return x + (y - x) * f * f * (3 - 2 * f); } return pts[pts.length - 1][1]; };

// Long sounds are generators (names ending in _) that yield now and then, so the mixer can spread one sound over several idle slices.
export const sync = g => { let r; do r = g.next(); while (!r.done); return r.value; };

export class Biquad {
  constructor() { this.x1 = this.x2 = this.y1 = this.y2 = 0; this.b0 = 1; this.b1 = this.b2 = this.a1 = this.a2 = 0; }
  bp(sr, f, q) { const w = TAU * Math.min(f, sr * 0.45) / sr, a = Math.sin(w) / (2 * q), k = 1 / (1 + a); this.b0 = a * k; this.b1 = 0; this.b2 = -a * k; this.a1 = -2 * Math.cos(w) * k; this.a2 = (1 - a) * k; return this; }
  lp(sr, f, q = 0.707) { const w = TAU * Math.min(f, sr * 0.45) / sr, c = Math.cos(w), a = Math.sin(w) / (2 * q), k = 1 / (1 + a); this.b0 = (1 - c) / 2 * k; this.b1 = (1 - c) * k; this.b2 = this.b0; this.a1 = -2 * c * k; this.a2 = (1 - a) * k; return this; }
  hp(sr, f, q = 0.707) { const w = TAU * Math.min(f, sr * 0.45) / sr, c = Math.cos(w), a = Math.sin(w) / (2 * q), k = 1 / (1 + a); this.b0 = (1 + c) / 2 * k; this.b1 = -(1 + c) * k; this.b2 = this.b0; this.a1 = -2 * c * k; this.a2 = (1 - a) * k; return this; }
  run(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
}
const buf = (sr, s) => new Float32Array(Math.ceil(sr * s));
export function finish(b, sr, peak = 0.9, fadeIn = 0.001, fadeOut = 0.012) {
  const hp = new Biquad().hp(sr, 28); let m = 0; for (let i = 0; i < b.length; i++) { b[i] = hp.run(b[i]); }
  const a = Math.max(1, Math.floor(fadeIn * sr)), z = Math.max(1, Math.floor(fadeOut * sr)), n = b.length;
  for (let i = 0; i < a; i++) b[i] *= i / a; for (let i = 0; i < z && i < n; i++) b[n - 1 - i] *= i / z;
  for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(b[i])); const g = m > 0 ? peak / m : 0; for (let i = 0; i < n; i++) b[i] *= g; return b;
}
// ringing body: modes = [[hz, amp, decaySeconds]...], hit with a contact pulse of width w seconds
function modal(b, sr, t0, modes, gain, w = 0.0008, r = Math.random) {
  const s = Math.floor(t0 * sr);
  for (const [f, a, d] of modes) { if (f > sr * 0.42) continue; const ph = r() * 0.6, k = Math.exp(-1 / (d * sr)), cut = Math.exp(-Math.pow(f * w * 2.2, 2)); let e = gain * a * cut; const c = 2 * Math.cos(TAU * f / sr); let y1 = Math.sin(ph - TAU * f / sr), y2 = Math.sin(ph - 2 * TAU * f / sr); const at = Math.max(1, w * sr); const n = Math.min(b.length, s + Math.floor(d * sr * 7));
    for (let i = s; i < n; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; const u = (i - s) / at; b[i] += y * e * (u < 1 ? u * u * (3 - 2 * u) : 1); e *= k; } }
}
function noiseHit(b, sr, t0, { f = 2000, q = 1, d = 0.02, g = 1, at = 0.001, lp = 0 }, r) {
  const s = Math.floor(t0 * sr), F = new Biquad().bp(sr, f, q), G = lp ? new Biquad().lp(sr, lp) : null, n = Math.min(b.length, s + Math.floor((d * 7 + at) * sr)), norm = Math.sqrt(q) * Math.sqrt(2000 / f) * 1.2;
  for (let i = s; i < n; i++) { const t = (i - s) / sr; let x = F.run(r() * 2 - 1) * norm; if (G) x = G.run(x); b[i] += x * g * (t < at ? t / at : Math.exp(-(t - at) / d)); }
}
function thump(b, sr, t0, f0, f1, d, g, at = 0.003) { const s = Math.floor(t0 * sr); let p = 0; const n = Math.min(b.length, s + Math.floor(d * 7 * sr)); for (let i = s; i < n; i++) { const t = (i - s) / sr; p += TAU * (f1 + (f0 - f1) * Math.exp(-t / (d * 0.35))) / sr; b[i] += Math.sin(p) * g * Math.min(1, t / at) * Math.exp(-t / d); } }

// --- voice -------------------------------------------------------------------------------------------------------------
// Glottal source (band-limited, asymmetric pulse with jitter and breath) through five moving formants plus a nasal branch.
export const catVoice = (...a) => sync(catVoice_(...a));
export function* catVoice_(sr, seed, o) {
  const r = rng(seed), D = o.dur, b = buf(sr, D + 0.12), F = Array.from({ length: 5 }, () => new Biquad()), nz = new Biquad().bp(sr, 280, 2.2), br = new Biquad().hp(sr, 2500), rad = { x: 0 }, blip = new Biquad().lp(sr, 9500);
  let ph = 0, jit = 0, shim = 0, drift = 0; const Nh = 60, L = o.scale || 1;
  for (let i = 0; i < b.length; i++) {
    const t = i / sr, u = clamp(t / D); if (!(i & 4095)) yield;
    if (i % 24 === 0) { jit += (r() * 2 - 1 - jit) * 0.10; drift += (r() * 2 - 1 - drift) * 0.004; shim += (r() * 2 - 1 - shim) * 0.12;
      const open = curve(o.open, u); o._open = open;
      const f = [mix(330, 1150, open), curve(o.f2, u), curve(o.f3 || [[0, 3300], [1, 3100]], u), 5200, 7300], q = [mix(3.2, 4.5, open), 6.5, 7, 7, 6]; for (let k = 0; k < 5; k++) F[k].bp(sr, f[k] * L, q[k]); }
    const vib = o.vib ? Math.sin(TAU * o.vib[0] * t) * o.vib[1] * smooth(0.35, 0.8, u) : 0, trl = o.trill ? 0.5 + 0.5 * Math.sin(TAU * o.trill[0] * t + 1.2 * Math.sin(TAU * 3 * t)) : 0;
    const f0 = curve(o.f0, u) * (1 + jit * (o.jit || 0.02) + drift * 0.05 + vib + (o.trill ? (trl - 0.5) * o.trill[1] : 0)); ph += f0 / sr; if (ph >= 1) { ph -= 1; }
    // asymmetric pulse: DSF-style harmonic sum, tilt gets brighter with effort
    const eff = curve(o.effort, u), a = mix(0.60, 0.865, eff), th = TAU * ph, c = Math.cos(th), nmax = Math.min(Nh, Math.floor(sr * 0.42 / f0)), aN = Math.pow(a, nmax + 1);
    let src = (Math.sin(th) * a - aN * Math.sin((nmax + 1) * th) + aN * a * Math.sin(nmax * th)) / (1 + a * a - 2 * a * c);
    if (o.sub) src *= 1 + o.sub * eff * Math.sin(th * 0.5 + TAU * 0.5 * 0) * Math.sin(TAU * f0 * 0.5 * t);     // rasp at full effort
    const n = r() * 2 - 1; src = src * (1 + shim * 0.12) + br.run(n) * (o.breath || 0.05) * (0.35 + 0.65 * Math.max(0, c)) * 1.2;
    const op = o._open; let y = F[0].run(src) * 1.0 + F[1].run(src) * mix(0.10, 0.95, op) + F[2].run(src) * mix(0.05, 0.75, op) + F[3].run(src) * mix(0.02, 0.42, op) + F[4].run(src) * mix(0.01, 0.22, op);
    y = y * mix(0.45, 1, op) + nz.run(src) * mix(0.75, 0.08, op);
    const amp = curve(o.amp, u) * (o.trill ? mix(1, 0.25 + 0.75 * trl, o.trill[2]) : 1);
    const out = y * amp; b[i] = blip.run(out + 0.35 * (out - rad.x)); rad.x = out;
  }
  return finish(b, sr, 0.85, 0.008, 0.08);
}
export const MEOWS = [
  // classic "mrr-iaow"
  { dur: 0.78, scale: 1.0, f0: [[0, 430], [0.18, 560], [0.42, 690], [0.7, 560], [1, 380]], open: [[0, 0.02], [0.14, 0.12], [0.34, 1], [0.6, 0.85], [0.88, 0.25], [1, 0.05]], f2: [[0, 1500], [0.28, 2700], [0.5, 2100], [0.8, 1250], [1, 950]], amp: [[0, 0], [0.07, 0.35], [0.3, 1], [0.6, 0.85], [0.88, 0.35], [1, 0]], effort: [[0, 0.2], [0.35, 1], [0.7, 0.7], [1, 0.1]], breath: 0.07, sub: 0.25, vib: [7, 0.012] },
  // short, asking "mew?"
  { dur: 0.42, scale: 1.12, f0: [[0, 620], [0.35, 760], [0.7, 820], [1, 900]], open: [[0, 0.05], [0.3, 0.85], [0.65, 0.7], [1, 0.12]], f2: [[0, 2100], [0.4, 3000], [1, 2300]], amp: [[0, 0], [0.12, 0.6], [0.35, 1], [0.75, 0.6], [1, 0]], effort: [[0, 0.3], [0.4, 0.8], [1, 0.3]], breath: 0.08, vib: [9, 0.01] },
  // long, complaining, drops at the end
  { dur: 1.15, scale: 0.95, f0: [[0, 390], [0.12, 520], [0.35, 610], [0.55, 640], [0.8, 500], [1, 330]], open: [[0, 0.02], [0.1, 0.1], [0.26, 0.9], [0.55, 1], [0.8, 0.5], [1, 0.06]], f2: [[0, 1400], [0.2, 2500], [0.5, 2250], [0.8, 1300], [1, 900]], amp: [[0, 0], [0.06, 0.3], [0.25, 0.9], [0.55, 1], [0.85, 0.45], [1, 0]], effort: [[0, 0.2], [0.4, 0.95], [0.6, 1], [1, 0.15]], breath: 0.06, sub: 0.45, vib: [6, 0.018] },
];
export const CHIRPS = [
  { dur: 0.34, scale: 1.08, f0: [[0, 420], [0.5, 560], [1, 860]], open: [[0, 0.04], [0.6, 0.12], [0.85, 0.5], [1, 0.3]], f2: [[0, 1600], [0.7, 2000], [1, 2700]], amp: [[0, 0], [0.1, 0.8], [0.7, 1], [0.92, 0.7], [1, 0]], effort: [[0, 0.45], [1, 0.7]], breath: 0.06, trill: [27, 0.10, 0.85] },
  { dur: 0.26, scale: 1.15, f0: [[0, 520], [0.6, 700], [1, 620]], open: [[0, 0.05], [0.5, 0.3], [1, 0.08]], f2: [[0, 1800], [1, 2300]], amp: [[0, 0], [0.15, 1], [0.7, 0.8], [1, 0]], effort: [[0, 0.4], [1, 0.4]], breath: 0.08, trill: [31, 0.07, 0.7] },
];
// startled yowl for falls: falls away in pitch and distance
export const YOWL = { dur: 0.95, scale: 1.0, f0: [[0, 700], [0.15, 980], [0.5, 860], [1, 430]], open: [[0, 0.3], [0.15, 1], [0.7, 0.9], [1, 0.3]], f2: [[0, 2300], [0.3, 2700], [1, 1500]], amp: [[0, 0], [0.05, 0.9], [0.4, 0.9], [0.75, 0.4], [1, 0]], effort: [[0, 0.8], [0.3, 1], [1, 0.3]], breath: 0.1, sub: 0.7, vib: [11, 0.03] };

// purr: ~25 Hz laryngeal pulses, one breath out and one in; loops seamlessly
export const purr = (...a) => sync(purr_(...a)), ferry = sr => sync(ferry_(sr)), gull = (...a) => sync(gull_(...a)), noiseLoop = (...a) => sync(noiseLoop_(...a));
export function* purr_(sr, seed) {
  const r = rng(seed), out = 1.44, inn = 1.12, T = out + inn, b = buf(sr, T), n = b.length, half = Math.floor(out * sr), pulses = []; let t = 0;
  while (t < T) { const ex = t < out, rate = ex ? 25.5 : 23; pulses.push([t, ex]); t += 1 / rate * (1 + (r() - 0.5) * 0.05); }
  let np = 0; for (const [t0, ex] of pulses) { if (t0 > T - 0.045) continue; if (!(++np & 15)) yield; const g = (ex ? smooth(0, 0.18, t0) * smooth(out, out - 0.22, t0) : 0.75 * smooth(out, out + 0.15, t0) * smooth(T, T - 0.2, t0)) * (0.85 + 0.3 * r());
    thump(b, sr, t0, ex ? 175 : 205, ex ? 82 : 96, 0.0095, g, 0.0016); modal(b, sr, t0, [[238 + r() * 14, 0.55, 0.010], [415 + r() * 24, 0.34, 0.007], [690 + r() * 40, 0.18, 0.005], [1240, 0.07, 0.003]], g, 0.0004, r); noiseHit(b, sr, t0, { f: ex ? 520 : 760, q: 0.7, d: 0.007, g: g * 0.28, at: 0.002 }, r); }
  const br = new Biquad().bp(sr, 1500, 0.5); for (let i = 0; i < n; i++) { const t0 = i / sr, ex = i < half; b[i] += br.run(r() * 2 - 1) * 0.045 * (ex ? Math.sin(Math.PI * t0 / out) : 1.5 * Math.sin(Math.PI * (t0 - out) / inn)); }
  return finish(b, sr, 0.8, 0.006, 0.006);
}

// --- contact ------------------------------------------------------------------------------------------------------------
// SURF: 0 tile 1 concrete 2 metal 3 wood 4 cloth 5 stone 6 glass 7 plant 8 rope
const BODY = {
  0: r => [[820, 0.5, 0.018], [1460, 0.8, 0.014], [2380, 0.6, 0.010], [3720, 0.35, 0.007], [5100, 0.2, 0.005]].map(m => [m[0] * (0.9 + r() * 0.2), m[1], m[2]]),
  1: r => [[210, 0.5, 0.012], [480, 0.25, 0.007]],
  2: r => [[186, 0.7, 0.16], [331, 0.55, 0.13], [522, 0.5, 0.10], [847, 0.4, 0.08], [1290, 0.3, 0.06], [2110, 0.2, 0.045], [3350, 0.12, 0.03]].map(m => [m[0] * (0.96 + r() * 0.08), m[1], m[2]]),
  3: r => [[172, 0.9, 0.032], [318, 0.7, 0.024], [560, 0.45, 0.016], [930, 0.25, 0.010]].map(m => [m[0] * (0.93 + r() * 0.14), m[1], m[2]]),
  4: r => [[95, 0.5, 0.03]], 5: r => [[260, 0.4, 0.010], [690, 0.22, 0.006], [1900, 0.1, 0.004]],
  6: r => [[1240, 0.4, 0.05], [2650, 0.5, 0.045], [4380, 0.35, 0.03], [6700, 0.2, 0.02]].map(m => [m[0] * (0.95 + r() * 0.1), m[1], m[2]]),
  7: r => [[140, 0.3, 0.015]], 8: r => [[118, 0.7, 0.06], [237, 0.4, 0.04], [356, 0.2, 0.03]],
};
const NOISE = { 0: [2600, 0.9, 0.010, 0.30], 1: [1300, 0.6, 0.016, 0.50], 2: [3000, 0.8, 0.008, 0.18], 3: [950, 0.8, 0.012, 0.30], 4: [520, 0.5, 0.045, 0.75], 5: [1700, 0.7, 0.011, 0.42], 6: [4200, 1.0, 0.006, 0.20], 7: [3400, 0.5, 0.060, 0.80], 8: [700, 0.8, 0.02, 0.35] };
export function step(sr, seed, surf) { // four soft pads: rounded contact, very little click, the surface answers quietly
  const r = rng(seed * 31 + surf * 7 + 1), b = buf(sr, surf === 2 ? 0.45 : 0.22), n = NOISE[surf] || NOISE[1], g = 0.8 + r() * 0.4;
  thump(b, sr, 0.001, 150 + r() * 40, 78, 0.020, 0.55, 0.004); noiseHit(b, sr, 0, { f: 420, q: 0.6, d: 0.014, g: 0.42, at: 0.004 }, r);
  noiseHit(b, sr, 0.002, { f: n[0] * (0.85 + r() * 0.3), q: n[1], d: n[2], g: n[3] * 0.7 * g, at: 0.003 }, r); modal(b, sr, 0.001, (BODY[surf] || BODY[1])(r), 0.16 * g, 0.0011, r);
  const c = 0.026 + r() * 0.02; noiseHit(b, sr, c, { f: n[0] * 1.15, q: n[1], d: n[2] * 0.7, g: n[3] * 0.35, at: 0.002 }, r); modal(b, sr, c, (BODY[surf] || BODY[1])(r), 0.07, 0.001, r);   // toes roll off
  if (surf === 0 && r() > 0.4) modal(b, sr, 0.045 + r() * 0.03, BODY[0](r), 0.05, 0.0005, r);        // loose tile settles
  return finish(b, sr, 0.8);
}
export function land(sr, seed, surf) {
  const r = rng(seed * 57 + surf * 13 + 3), b = buf(sr, surf === 2 ? 1.1 : 0.55), n = NOISE[surf] || NOISE[1], off = [0, 0.012 + r() * 0.01, 0.05 + r() * 0.02, 0.062 + r() * 0.02];
  off.forEach((t, i) => { const g = i < 2 ? 1 : 0.62; thump(b, sr, t, 170, 62, 0.042, 0.8 * g, 0.004); noiseHit(b, sr, t, { f: 340, q: 0.6, d: 0.03, g: 0.6 * g, at: 0.003 }, r); noiseHit(b, sr, t, { f: n[0], q: n[1], d: n[2] * 1.6, g: n[3] * 0.8 * g, at: 0.002 }, r); modal(b, sr, t, (BODY[surf] || BODY[1])(r).map(m => [m[0] * 0.92, m[1], m[2] * 1.5]), 0.30 * g, 0.0008, r); });
  if (surf === 0) for (let i = 0; i < 5; i++) modal(b, sr, 0.09 + r() * 0.2, BODY[0](r), 0.10 * r(), 0.0005, r);
  return finish(b, sr, 0.9);
}
export function claw(sr, seed, surf = 1) {
  const r = rng(seed * 91 + 5), b = buf(sr, 0.5), k = surf === 2 ? 1.5 : surf === 3 ? 0.62 : 1; let t = 0;
  while (t < 0.36) { const len = 0.022 + r() * 0.035, s = Math.floor(t * sr), f = (2600 + r() * 2200) * k, F = new Biquad(), G = new Biquad().bp(sr, f * 1.9, 2), g = (0.5 + 0.5 * r()) * (1 - t * 1.4); let grit = 0;
    for (let i = 0; i < len * sr && s + i < b.length; i++) { const u = i / (len * sr); if (i % 16 === 0) { F.bp(sr, f * (1.15 - 0.35 * u), 2.4); grit = r() < 0.4 ? 1 : 0.35; } const x = (r() * 2 - 1) * grit; b[s + i] += (F.run(x) + 0.5 * G.run(x)) * g * Math.sin(Math.PI * Math.pow(u, 0.6)); }
    modal(b, sr, t, [[3100 * k, 0.5, 0.004], [5200 * k, 0.4, 0.003]], 0.25 * g, 0.0002, r); if (surf === 2) modal(b, sr, t, BODY[2](r), 0.05, 0.0006, r); if (surf === 3) modal(b, sr, t, BODY[3](r), 0.10, 0.0008, r); t += 0.030 + r() * 0.045; }
  return finish(b, sr, 0.75);
}
export function jump(sr, seed) { const r = rng(seed * 17 + 9), b = buf(sr, 0.4), F = new Biquad(); thump(b, sr, 0, 140, 70, 0.022, 0.35, 0.004); noiseHit(b, sr, 0, { f: 700, q: 0.6, d: 0.02, g: 0.35, at: 0.004 }, r);
  for (let i = 0; i < b.length; i++) { const t = i / sr; if (i % 32 === 0) F.bp(sr, 380 + 900 * smooth(0, 0.16, t) - 500 * smooth(0.16, 0.36, t), 0.9); b[i] += F.run(r() * 2 - 1) * 0.42 * smooth(0, 0.08, t) * smooth(0.36, 0.12, t); } return finish(b, sr, 0.7); }
export function eat(sr, seed) { // dry leaves torn and crunched: clusters of tiny snaps, wet jaw between them
  const r = rng(seed * 23 + 11), b = buf(sr, 1.75);
  for (let k = 0; k < 6; k++) { const t0 = 0.03 + k * 0.265 + r() * 0.03, g = 0.75 + r() * 0.35, n = 26 + Math.floor(r() * 16); for (let i = 0; i < n; i++) { const u = Math.pow(r(), 1.6); noiseHit(b, sr, t0 + u * 0.105, { f: 1500 + r() * 5200, q: 1.8 + r() * 3, d: 0.0011 + r() * 0.0032, g: g * (0.25 + 0.75 * r()) * (1 - u * 0.6), at: 0.0002 }, r); }
    noiseHit(b, sr, t0, { f: 2600, q: 0.5, d: 0.035, g: 0.20 * g, at: 0.01 }, r); thump(b, sr, t0 + 0.02, 210, 120, 0.018, 0.22 * g, 0.006);
    const m = t0 + 0.15; noiseHit(b, sr, m, { f: 900 + r() * 300, q: 3.5, d: 0.016, g: 0.15, at: 0.012 }, r); }
  return finish(b, sr, 0.8);
}
const ring = (sr, dur, hits, pk = 0.75) => { const b = buf(sr, dur), r = rng(3); for (const [t, f, g, parts, w] of hits) modal(b, sr, t, parts.map(p => [p[0] * f, p[1], p[2]]), g, w || 0.0004, r); return finish(b, sr, pk, 0.001, 0.05); };
const GLASS = [[1, 1, 0.34], [2.01, 0.28, 0.20], [2.76, 0.35, 0.14], [5.40, 0.16, 0.07], [8.93, 0.06, 0.03]], BRONZE = [[0.5, 0.55, 1.7], [1, 0.8, 1.35], [1.183, 0.6, 1.1], [1.506, 0.35, 0.8], [2, 0.6, 0.75], [2.514, 0.25, 0.5], [2.662, 0.22, 0.42], [3.011, 0.25, 0.36], [4.166, 0.16, 0.22], [5.43, 0.10, 0.14]];
export function fishChime(sr, k) { const s = [880, 987.8, 1174.7, 1318.5, 1480][k % 5]; const b = ring(sr, 1.1, [[0, s, 0.8, GLASS], [0.07, s * 1.5, 0.9, GLASS], [0.072, s * 3.003, 0.18, GLASS]], 0.7); let p = 0; for (let i = 0; i < 0.05 * sr; i++) { const u = i / (0.05 * sr); p += TAU * (500 + 1500 * u * u) / sr; b[i] += Math.sin(p) * 0.16 * Math.sin(Math.PI * u); } return b; }
export const bell = (sr) => ring(sr, 5.2, [[0, 587.3, 0.8, BRONZE, 0.0005], [0.34, 587.3 * 1.4983, 0.55, BRONZE, 0.0005]], 0.75);
export function prop(sr, seed, surf) {
  const r = rng(seed * 41 + surf * 19 + 7), b = buf(sr, surf === 2 ? 1.3 : surf === 6 ? 1.2 : 0.8), j = (f, a = 0.06) => f * (1 - a + 2 * a * r());
  const clay = k => [[j(410), 0.7, 0.045], [j(745), 1, 0.038], [j(1330), 0.6, 0.026], [j(2210), 0.35, 0.016], [j(3480), 0.2, 0.010]].map(m => [m[0] * k, m[1], m[2]]);
  if (surf === 0 || surf === 5) { const k = surf === 5 ? 0.6 : 1; modal(b, sr, 0, clay(k), 0.8, 0.0005, r); noiseHit(b, sr, 0, { f: 1800 * k, q: 0.6, d: 0.014, g: 0.6, at: 0.0006 }, r); thump(b, sr, 0, 170, 90, 0.03, 0.4); for (let i = 0; i < 9; i++) { const t = 0.03 + Math.pow(r(), 1.7) * 0.4; modal(b, sr, t, clay(k * (1.5 + r() * 1.8)), 0.26 * (1 - t * 1.6) * r(), 0.0003, r); } }
  else if (surf === 2) { let t = 0, g = 0.8; for (let i = 0; i < 5; i++) { modal(b, sr, t, [[j(612), 0.7, 0.10], [j(1034), 0.9, 0.12], [j(1717), 0.8, 0.09], [j(2590), 0.55, 0.07], [j(3890), 0.4, 0.05], [j(5620), 0.25, 0.03]], g, 0.0002, r); noiseHit(b, sr, t, { f: 3600, q: 0.8, d: 0.006, g: g * 0.35, at: 0.0004 }, r); t += 0.21 * Math.pow(0.68, i) + 0.02; g *= 0.55; } }
  else if (surf === 3) { let t = 0, g = 0.8; for (let i = 0; i < 4; i++) { modal(b, sr, t, [[j(196), 1, 0.05], [j(342), 0.9, 0.04], [j(588), 0.7, 0.028], [j(905), 0.5, 0.018], [j(1510), 0.25, 0.010]], g, 0.0007, r); noiseHit(b, sr, t, { f: 1200, q: 0.7, d: 0.008, g: g * 0.4, at: 0.0008 }, r); t += 0.14 * Math.pow(0.7, i) + 0.02; g *= 0.5; } }
  else if (surf === 6) { modal(b, sr, 0, [[j(1890), 0.8, 0.09], [j(3120), 0.9, 0.08], [j(4960), 0.6, 0.06], [j(7400), 0.4, 0.04]], 0.7, 0.0001, r); noiseHit(b, sr, 0, { f: 6000, q: 0.6, d: 0.02, g: 0.6, at: 0.0003 }, r); for (let i = 0; i < 22; i++) { const t = 0.02 + Math.pow(r(), 1.5) * 0.65, f = 2400 + r() * 5600; modal(b, sr, t, [[f, 1, 0.02 + r() * 0.05], [f * 1.61, 0.5, 0.02]], 0.22 * r() * (1.1 - t), 0.0001, r); } }
  else { thump(b, sr, 0, 150, 70, 0.045, 0.7, 0.005); noiseHit(b, sr, 0, { f: surf === 7 ? 3000 : 480, q: 0.5, d: surf === 7 ? 0.09 : 0.05, g: 0.8, at: 0.004 }, r); }
  return finish(b, sr, 0.85);
}
export function bounce(sr, seed) { // taut canvas: a slack "whump" whose pitch tightens, then the flap of the cloth
  const r = rng(seed * 13 + 2), b = buf(sr, 0.75); let p = 0; const F = new Biquad().lp(sr, 700);
  for (let i = 0; i < b.length; i++) { const t = i / sr, f = 74 + 95 * Math.exp(-t / 0.05) + 60 * smooth(0.05, 0.22, t); p += TAU * f / sr; b[i] = (Math.sin(p) + 0.35 * Math.sin(2 * p + 0.4)) * Math.min(1, t / 0.005) * Math.exp(-t / 0.13) + F.run(r() * 2 - 1) * 1.2 * Math.min(1, t / 0.006) * Math.exp(-t / 0.05); }
  for (let i = 0; i < 6; i++) noiseHit(b, sr, 0.16 + i * 0.055 + r() * 0.01, { f: 900 + r() * 500, q: 0.6, d: 0.014, g: 0.30 * Math.pow(0.72, i), at: 0.005 }, r);
  return finish(b, sr, 0.85);
}
export function whoosh(sr, dur, up, seed = 4) { const r = rng(seed), b = buf(sr, dur), F = new Biquad(), G = new Biquad(); for (let i = 0; i < b.length; i++) { const u = i / b.length; if (i % 32 === 0) { const f = up ? 160 * Math.pow(26, u * u) : 2600 * Math.pow(0.06, u); F.bp(sr, f, 1.6); G.bp(sr, f * 2.4, 3); } const n = r() * 2 - 1; b[i] = (F.run(n) + 0.5 * G.run(n)) * (up ? Math.pow(u, 2.2) : Math.sin(Math.PI * Math.pow(u, 0.35))); } return finish(b, sr, 0.8, 0.01, up ? 0.02 : 0.1); }

// --- city ----------------------------------------------------------------------------------------------------------------
export function* gull_(sr, seed) { // a herring gull's long call: three to six descending "kyow"s
  const r = rng(seed * 71 + 1), n = 3 + Math.floor(r() * 4), b = buf(sr, n * 0.42 + 0.5); let t0 = 0.02;
  for (let k = 0; k < n; k++) { yield; const d = 0.24 + r() * 0.12, base = (980 + r() * 120) * (1 - k * 0.02); let p = 0; const F = new Biquad(), G = new Biquad().bp(sr, 3900, 3); for (let i = 0; i < d * sr; i++) { const u = i / (d * sr); if (i % 24 === 0) F.bp(sr, 2500 - 900 * u, 2.5); const f = base * curve([[0, 0.75], [0.16, 1.45], [0.4, 1.22], [1, 0.72]], u) * (1 + 0.012 * Math.sin(TAU * 38 * u * d)); p += TAU * f / sr; const s = Math.sin(p) + 0.55 * Math.sin(2 * p) + 0.42 * Math.sin(3 * p + 0.5) + 0.2 * Math.sin(4 * p); b[Math.floor(t0 * sr) + i] += (0.4 * s + F.run(s) * 1.5 + 0.6 * G.run(s + (r() - 0.5))) * smooth(0, 0.08, u) * smooth(1, 0.55, u) * (1 - k * 0.08); } t0 += d + 0.06 + r() * 0.12; }
  const lp = new Biquad().lp(sr, 4200); for (let i = 0; i < b.length; i++) b[i] = lp.run(b[i]); return finish(b, sr, 0.7, 0.005, 0.1);
}
export function* ferry_(sr) { const D = 4.6, b = buf(sr, D), lp = new Biquad().lp(sr, 620), lp2 = new Biquad().lp(sr, 900), P = [0, 0, 0], fs = [92.5, 116.8, 139.4], r = rng(8); for (let i = 0; i < b.length; i++) { const t = i / sr, e = smooth(0, 0.35, t) * smooth(D, D - 1.1, t), bend = 1 - 0.035 * Math.exp(-t / 0.12) - 0.02 * smooth(D - 0.9, D, t); let s = 0; if (!(i & 16383)) yield; for (let k = 0; k < 3; k++) { P[k] += fs[k] * bend / sr; const x = P[k] % 1; s += Math.tanh(3 * (x < 0.42 ? Math.sin(Math.PI * x / 0.42) : -0.45)) * [1, 0.7, 0.5][k]; } b[i] = lp2.run(lp.run(s + (r() - 0.5) * 0.3)) * e; } return finish(b, sr, 0.8, 0.02, 0.2); }
export function* noiseLoop_(sr, dur, kind, seed) { // seamless: tail cross-faded into the head
  const r = rng(seed), n = Math.floor(sr * dur), x = Math.floor(sr * 0.5), a = new Float32Array(n + x); let p0 = 0, p1 = 0, p2 = 0, br = 0;
  for (let i = 0; i < a.length; i++) { if (!(i & 65535)) yield; const w = r() * 2 - 1; if (kind === 'brown') { br = br * 0.997 + w * 0.05; a[i] = br; } else { p0 = 0.99765 * p0 + w * 0.099046; p1 = 0.963 * p1 + w * 0.2965164; p2 = 0.57 * p2 + w * 1.0526913; a[i] = (p0 + p1 + p2 + w * 0.1848) * 0.2; } }
  yield; const b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = a[i]; for (let i = 0; i < x; i++) { const f = i / x; b[i] = a[i] * Math.sqrt(f) + a[n + i] * Math.sqrt(1 - f); }
  let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) b[i] *= 0.9 / m; return b;
}
export function impulse(sr, dur, bright, seed) { const r = rng(seed), b = buf(sr, dur), lp = new Biquad(); for (let i = 0; i < b.length; i++) { const t = i / sr; if (i % 64 === 0) lp.lp(sr, bright * Math.exp(-t * 2.2 / dur) + 400); b[i] = lp.run(r() * 2 - 1) * Math.exp(-t * 6.2 / dur) * smooth(0, 0.012, t); } for (const [t, g] of [[0.013, 0.5], [0.029, 0.4], [0.047, 0.34], [0.083, 0.22]]) b[Math.floor((t + r() * 0.004) * sr)] += g; let e = 0; for (const v of b) e += v * v; const k = 1 / Math.sqrt(e); for (let i = 0; i < b.length; i++) b[i] *= k; return b; }

// --- instruments -----------------------------------------------------------------------------------------------------------
// Oud: a double course of Karplus-Strong gut strings, plucked with a long plectrum near the bridge, in a pear-shaped body.
export const oud = (...a) => sync(oud_(...a));
export function* oud_(sr, f0, seed, { dur = 2.6, bright = 0.5, saz = false } = {}) {
  const r = rng(seed), b = buf(sr, dur);
  for (const [det, off, g] of saz ? [[1, 0, 1], [1.0035, 0.004, 0.8], [2.004, 0.007, 0.5]] : [[1, 0, 1], [1.0022, 0.006, 0.75]]) {
    const f = f0 * det, S = 0.5, N = sr / f - S, M = Math.floor(N - 0.2), fr = N - M, C = (1 - fr) / (1 + fr), line = new Float32Array(M), pl = Math.max(2, Math.floor(M * (saz ? 0.11 : 0.17))), tmp = new Float32Array(M); let l = 0;
    for (let i = 0; i < M; i++) { l += (r() * 2 - 1 - l) * mix(0.25, 0.85, bright); tmp[i] = l; } for (let i = 0; i < M; i++) line[i] = tmp[i] - tmp[(i - pl + M) % M];     // pluck position comb
    const t60 = (saz ? 5.0 : 2.8) * Math.pow(196 / f0, 0.55), loss = Math.pow(0.001, 1 / (f * t60)), s0 = Math.floor(off * sr); let k = 0, y1 = 0, a1 = 0, ax = 0; const damp = saz ? 0.27 : 0.40;
    yield; for (let i = s0; i < b.length; i++) { const x = line[k], lpv = (1 - damp) * x + damp * y1; y1 = x; const v = lpv * loss, ap = C * v + ax - C * a1; ax = v; a1 = ap; line[k] = ap; b[i] += x * g; k = k + 1 === M ? 0 : k + 1; }
  }
  const m = [[108, 3, 0.9], [205, 4, 0.8], [390, 5, 0.45], [820, 4, 0.25]].map(([f, q, g]) => [new Biquad().bp(sr, f, q), g]), lp = new Biquad().lp(sr, saz ? 6500 : 4200);
  for (let i = 0; i < b.length; i++) { if (!(i & 32767)) yield; const x = b[i]; let y = x * 0.55; for (const [F, g] of m) y += F.run(x) * g; b[i] = lp.run(y); }
  noiseHit(b, sr, 0, { f: saz ? 3200 : 1900, q: 1.2, d: 0.004, g: 0.10, at: 0.0006 }, r); return finish(b, sr, 0.8, 0.0008, 0.25);
}
export function drum(sr, kind, seed) { // bendir: goatskin with a snare gut buzz
  const r = rng(seed * 5 + kind.length), b = buf(sr, kind === 'dum' ? 0.9 : 0.35);
  if (kind === 'dum') { thump(b, sr, 0, 128, 73, 0.20, 1, 0.003); modal(b, sr, 0, [[116, 0.4, 0.12], [168, 0.35, 0.09], [226, 0.2, 0.06]], 0.6, 0.0016, r); noiseHit(b, sr, 0, { f: 380, q: 0.6, d: 0.022, g: 0.4, at: 0.002 }, r); noiseHit(b, sr, 0.004, { f: 1500, q: 0.8, d: 0.09, g: 0.07, at: 0.01 }, r); }
  else if (kind === 'tek') { modal(b, sr, 0, [[324, 0.8, 0.035], [512, 0.8, 0.028], [768, 0.6, 0.02], [1240, 0.4, 0.012]], 0.7, 0.0004, r); noiseHit(b, sr, 0, { f: 2300, q: 0.7, d: 0.016, g: 0.55, at: 0.0006 }, r); }
  else { modal(b, sr, 0, [[410, 0.6, 0.018], [690, 0.5, 0.013]], 0.6, 0.0006, r); noiseHit(b, sr, 0, { f: 1700, q: 0.7, d: 0.012, g: 0.4, at: 0.0015 }, r); }
  return finish(b, sr, 0.85);
}
export function zil(sr, seed) { const r = rng(seed), b = buf(sr, 0.5); modal(b, sr, 0, [[4310, 0.5, 0.09], [5930, 0.6, 0.08], [7420, 0.5, 0.06], [9150, 0.4, 0.05], [11200, 0.3, 0.03]].map(m => [m[0] * (0.98 + r() * 0.04), m[1], m[2]]), 0.5, 0.00005, r); noiseHit(b, sr, 0, { f: 8200, q: 0.8, d: 0.03, g: 0.4, at: 0.0004 }, r); return finish(b, sr, 0.6); }
export function reverse(a) { const b = new Float32Array(a.length); for (let i = 0; i < a.length; i++) b[i] = a[a.length - 1 - i]; const n = Math.min(400, b.length); for (let i = 0; i < n; i++) b[i] *= i / n; return b; }

// === v3: chases, new moves, creatures, moods ================================================================================
const TBL = 2048, table = amps => { const t = new Float32Array(TBL + 1); let m = 0; for (let i = 0; i <= TBL; i++) { let s = 0; for (let h = 0; h < amps.length; h++) s += amps[h] * Math.sin(TAU * (h + 1) * i / TBL + h * 0.7); t[i] = s; m = Math.max(m, Math.abs(s)); } for (let i = 0; i <= TBL; i++) t[i] /= m; return t; };
const look = (t, ph) => { const x = (ph - Math.floor(ph)) * TBL, i = x | 0; return t[i] + (t[i + 1] - t[i]) * (x - i); };
const saw = (n, tilt = 1) => Array.from({ length: n }, (_, h) => Math.pow(h + 1, -tilt));
const add = (b, sr, t0, a, g = 1) => { const s = Math.floor(t0 * sr), n = Math.min(b.length - s, a.length); for (let i = 0; i < n; i++) b[s + i] += a[i] * g; };
// noise through a band whose centre and gain follow curves over [0..dur]
function swish(b, sr, t0, dur, fc, q, amp, g, r) { const s = Math.floor(t0 * sr), n = Math.min(b.length - s, Math.floor(dur * sr)), F = new Biquad(), H = new Biquad(); let a = 0, da = 0; for (let i = 0; i < n; i++) { if (i % 32 === 0) { const u = i / n, f = curve(fc, u), v = Math.min(1, (i + 32) / n); F.bp(sr, f, q); H.lp(sr, f * 2.6); const k = g * Math.sqrt(q * 1500 / f); a = curve(amp, u) * k; da = (curve(amp, v) * k - a) / 32; } b[s + i] += H.run(F.run(r() * 2 - 1)) * (a += da); } }
const lowpass = (b, sr, f, q) => { const F = new Biquad().lp(sr, f, q); for (let i = 0; i < b.length; i++) b[i] = F.run(b[i]); return b; }, highpass = (b, sr, f) => { const F = new Biquad().hp(sr, f); for (let i = 0; i < b.length; i++) b[i] = F.run(b[i]); return b; };
// A loop that is periodic by construction: noise repeats with the loop, oscillators complete whole cycles, filters are warmed up before the first sample.
function* periodic(sr, dur, seed, voice, peak = 0.8) {
  const n = Math.floor(sr * dur), r = rng(seed), W = Math.min(n, Math.floor(sr * 0.3)), nz = new Float32Array(n), b = new Float32Array(n); for (let i = 0; i < n; i++) nz[i] = r() * 2 - 1; const f = voice(n, r, nz); let m = 0, dc = 0;
  for (let i = -W; i < n; i++) { if (!(i & 8191)) yield; const k = i < 0 ? i + n : i, y = f(k / n, k); if (i >= 0) b[i] = y; }
  for (const v of b) dc += v / n; for (let i = 0; i < n; i++) { b[i] -= dc; m = Math.max(m, Math.abs(b[i])); } for (let i = 0; i < n; i++) b[i] *= peak / m; return b;
}

// --- moves -----------------------------------------------------------------------------------------------------------------
export function slide(sr, seed, surf) { // belly fur hushing over the surface, claws catching now and then, slowing to a stop
  const r = rng(seed * 37 + surf * 11 + 5), b = buf(sr, 0.62), n = NOISE[surf] || NOISE[1], f0 = Math.min(2900, n[0]);
  thump(b, sr, 0, 150, 80, 0.03, 0.30, 0.006);
  swish(b, sr, 0, 0.6, [[0, 520], [0.15, 900], [1, 420]], 0.5, [[0, 0], [0.07, 1], [0.45, 0.62], [1, 0]], 0.55, r);
  swish(b, sr, 0.01, 0.55, [[0, f0 * 0.8], [0.2, f0 * 1.15], [1, f0 * 0.55]], 0.8, [[0, 0], [0.08, 1], [0.5, 0.5], [1, 0]], surf === 4 || surf === 7 ? 0.5 : 0.34, r);
  if (surf !== 4) { let t = 0.02; while (t < 0.46) { const u = t / 0.5, g = (1 - u) * (0.35 + 0.65 * r()); noiseHit(b, sr, t, { f: f0 * (0.9 + r() * 0.5), q: 2.2, d: 0.007 + r() * 0.010, g: 0.30 * g, at: 0.003 }, r); modal(b, sr, t, (BODY[surf] || BODY[1])(r), 0.055 * g, 0.0009, r); t += (0.014 + r() * 0.03) * (1 + 1.6 * u); } }   // stick-slip spreads out as the slide slows
  return finish(lowpass(b, sr, 6500), sr, 0.8, 0.004, 0.06);
}
const LUNGE = [
  { dur: 0.24, scale: 1.05, f0: [[0, 260], [0.45, 380], [1, 640]], open: [[0, 0.1], [0.5, 0.35], [0.8, 0.6], [1, 0.2]], f2: [[0, 1500], [1, 2500]], amp: [[0, 0], [0.15, 0.7], [0.7, 1], [1, 0]], effort: [[0, 0.7], [0.5, 0.75], [1, 0.4]], breath: 0.22, sub: 0.6, trill: [39, 0.10, 0.75] },
  { dur: 0.19, scale: 1.1, f0: [[0, 330], [0.5, 430], [1, 560]], open: [[0, 0.08], [0.6, 0.4], [1, 0.12]], f2: [[0, 1700], [1, 2300]], amp: [[0, 0], [0.2, 0.9], [0.7, 0.9], [1, 0]], effort: [[0, 0.6], [1, 0.4]], breath: 0.26, sub: 0.5, trill: [44, 0.08, 0.7] },
];
export function* pounce_(sr, seed) { // a sharp breath out, the push, a tiny growl that turns into a chirp
  const r = rng(seed * 43 + 1), b = buf(sr, 0.46); thump(b, sr, 0, 165, 74, 0.028, 0.55, 0.004); noiseHit(b, sr, 0, { f: 620, q: 0.6, d: 0.02, g: 0.35, at: 0.004 }, r);
  swish(b, sr, 0.005, 0.30, [[0, 900], [0.25, 2100], [1, 700]], 1.0, [[0, 0], [0.16, 1], [0.4, 0.45], [1, 0]], 0.42, r); swish(b, sr, 0, 0.2, [[0, 2600], [1, 1700]], 2.2, [[0, 0], [0.2, 1], [1, 0]], 0.13, r);
  yield; const v = yield* catVoice_(sr, seed + 20, LUNGE[(seed - 1) % 2]); add(b, sr, 0.05, v, 0.25); return finish(b, sr, 0.8, 0.002, 0.06);
}
export function roll(sr, seed) { // shoulder, back, hip, paws: rounded and soft, with fur brushing round
  const r = rng(seed * 29 + 3), b = buf(sr, 0.62); [[0, 1, 150, 72], [0.085, 0.62, 120, 60], [0.175, 0.7, 135, 66], [0.285, 0.45, 170, 84], [0.31, 0.32, 180, 90]].forEach(([t, g, a, z]) => { t += r() * 0.012; thump(b, sr, t, a, z, 0.036, 0.75 * g, 0.007); noiseHit(b, sr, t, { f: 360, q: 0.6, d: 0.028, g: 0.55 * g, at: 0.006 }, r); noiseHit(b, sr, t + 0.004, { f: 1100, q: 0.7, d: 0.012, g: 0.10 * g, at: 0.004 }, r); });
  swish(b, sr, 0, 0.42, [[0, 700], [0.5, 1100], [1, 620]], 0.6, [[0, 0], [0.2, 0.7], [0.45, 0.35], [0.65, 0.7], [1, 0]], 0.30, r); return finish(b, sr, 0.8, 0.002, 0.08);
}
export function grindStart(sr, seed) { // paws clap round the rope, it sags and hums, then the strands start to run
  const r = rng(seed * 19 + 7), b = buf(sr, 0.7); for (const [t, g] of [[0, 1], [0.022, 0.8]]) { thump(b, sr, t, 160, 82, 0.035, 0.6 * g, 0.004); modal(b, sr, t, [[96, 0.9, 0.16], [191, 0.6, 0.11], [288, 0.35, 0.08], [402, 0.18, 0.05]], 0.5 * g, 0.0018, r); noiseHit(b, sr, t, { f: 850, q: 0.8, d: 0.02, g: 0.42 * g, at: 0.003 }, r); }
  let t = 0.05, k = 0; while (t < 0.6) { const u = t / 0.6, g = Math.sin(Math.PI * Math.pow(u, 0.7)); noiseHit(b, sr, t, { f: 900 + 700 * u, q: 1.4, d: 0.006, g: 0.55 * g * (0.7 + 0.5 * r()), at: 0.002 }, r); t += 1 / (24 + 90 * u); k++; }
  swish(b, sr, 0.04, 0.62, [[0, 500], [1, 1500]], 0.9, [[0, 0], [0.6, 1], [1, 0]], 0.50, r); return finish(b, sr, 0.8, 0.002, 0.1);
}
export function* swing_(sr, seed) { // the arc through the air, and an old iron bar complaining in its sockets
  const r = rng(seed * 61 + 5), b = buf(sr, 0.95); thump(b, sr, 0, 190, 110, 0.03, 0.35, 0.004); modal(b, sr, 0, [[312, 0.5, 0.06], [704, 0.4, 0.05], [1180, 0.25, 0.03]], 0.25, 0.0012, r);
  swish(b, sr, 0.03, 0.86, [[0, 320], [0.45, 1350], [0.6, 1200], [1, 380]], 1.1, [[0, 0], [0.42, 1], [0.6, 0.7], [1, 0]], 0.62, r); swish(b, sr, 0.1, 0.6, [[0, 700], [0.5, 2300], [1, 800]], 2.4, [[0, 0], [0.5, 1], [1, 0]], 0.16, r); yield;
  for (const [t0, d, f0, f1, g] of [[0.05, 0.24, 46, 92, 0.5], [0.46 + r() * 0.05, 0.27, 104, 52, 0.34]]) { let t = t0; const res = [[388 + r() * 50, 0.8, 0.012], [742 + r() * 80, 0.9, 0.010], [1275 + r() * 90, 0.55, 0.008], [1910, 0.2, 0.005]]; while (t < t0 + d) { const u = (t - t0) / d; modal(b, sr, t, res.map(m => [m[0] * (1 + 0.10 * u), m[1], m[2]]), 0.42 * g * Math.sin(Math.PI * u) * (0.75 + 0.5 * r()), 0.0006, r); t += (1 + (r() - 0.5) * 0.10) / mix(f0, f1, u); } yield; }
  return finish(b, sr, 0.8, 0.003, 0.12);
}
export function twist(sr, seed) { // two quick turns of air, the second lighter
  const r = rng(seed * 83 + 3), b = buf(sr, 0.36); swish(b, sr, 0, 0.17, [[0, 620], [0.5, 2000], [1, 900]], 1.3, [[0, 0], [0.45, 1], [1, 0]], 0.6, r); swish(b, sr, 0.12, 0.2, [[0, 800], [0.45, 2500], [1, 1000]], 1.5, [[0, 0], [0.4, 1], [1, 0]], 0.38, r); swish(b, sr, 0, 0.34, [[0, 300], [0.4, 480], [1, 260]], 0.7, [[0, 0], [0.4, 1], [1, 0]], 0.4, r); return finish(b, sr, 0.75, 0.003, 0.05);
}
const FELT = [[1, 1, 0.16], [2.0, 0.22, 0.09], [3.93, 0.16, 0.05], [6.8, 0.04, 0.02]];
export function perfect(sr) { // two felted kalimba tines, a fifth apart
  const b = ring(sr, 0.75, [[0, 880, 0.7, FELT, 0.0003], [0.062, 1318.5, 0.6, FELT, 0.0003], [0.062, 440, 0.22, FELT, 0.0006]], 0.7), r = rng(5); noiseHit(b, sr, 0, { f: 1500, q: 0.8, d: 0.008, g: 0.05, at: 0.002 }, r); return finish(b, sr, 0.7, 0.001, 0.1);
}
export function* pluck_(sr) { // combo note: a bright saz course with a breath of glass, tuned to A4
  const a = yield* oud_(sr, 440, 77, { dur: 1.1, bright: 0.65, saz: true }), b = new Float32Array(a); modal(b, sr, 0.004, [[440, 0.8, 0.30], [880, 0.5, 0.20], [1766, 0.10, 0.10]], 0.20, 0.0004, rng(4)); return finish(lowpass(b, sr, 5200), sr, 0.8, 0.0008, 0.3);
}
export function nearMiss(sr, seed) { // something tears past an ear; the heart answers
  const r = rng(seed * 101 + 9), b = buf(sr, 0.62); swish(b, sr, 0, 0.34, [[0, 1500], [0.42, 1900], [0.62, 900], [1, 420]], 1.6, [[0, 0], [0.4, 1], [0.55, 0.8], [1, 0]], 0.7, r); swish(b, sr, 0, 0.4, [[0, 420], [0.45, 520], [1, 180]], 0.8, [[0, 0], [0.45, 1], [1, 0]], 0.5, r); thump(b, sr, 0.2, 120, 74, 0.04, 0.40, 0.008); thump(b, sr, 0.36, 112, 70, 0.045, 0.28, 0.008); return finish(b, sr, 0.8, 0.004, 0.06);
}

// --- creatures --------------------------------------------------------------------------------------------------------------
export function dot(sr, seed) { // a bead on wood, half heard
  const r = rng(seed * 53 + 1), b = buf(sr, 0.14), k = 0.92 + r() * 0.18; modal(b, sr, 0.001, [[1120 * k, 0.8, 0.010], [1890 * k, 0.6, 0.007], [2930 * k, 0.25, 0.004]], 0.5, 0.0005, r); noiseHit(b, sr, 0, { f: 1900, q: 0.8, d: 0.005, g: 0.25, at: 0.001 }, r); swish(b, sr, 0.004, 0.08, [[0, 1500], [1, 2600]], 1.6, [[0, 0], [0.3, 1], [1, 0]], 0.13, r); return finish(b, sr, 0.7, 0.0006, 0.03);
}
export function dotCatch(sr) { // breath drawn in, a pat of the paw, a pinch of light let out between the toes
  const r = rng(12), b = buf(sr, 1.15); swish(b, sr, 0, 0.11, [[0, 700], [1, 2400]], 1.2, [[0, 0], [0.9, 1], [1, 0]], 0.35, r); const t = 0.10; thump(b, sr, t, 170, 80, 0.03, 0.8, 0.004); noiseHit(b, sr, t, { f: 520, q: 0.6, d: 0.03, g: 0.6, at: 0.003 }, r);
  for (const [dt, f, g] of [[0.05, 880, 0.30], [0.10, 1318.5, 0.28], [0.15, 1760, 0.22], [0.21, 2637, 0.10]]) modal(b, sr, t + dt, [[f, 1, 0.24], [f * 1.004, 0.7, 0.26], [f * 2.76, 0.12, 0.06]], g, 0.0002, r); return finish(lowpass(b, sr, 6500), sr, 0.8, 0.003, 0.2);
}
export const TOM = [ // the rival: a big street tom, chin up. "mrra-OW-ow-wow"
  { dur: 1.12, scale: 0.84, f0: [[0, 250], [0.12, 330], [0.30, 470], [0.44, 360], [0.58, 500], [0.72, 370], [0.84, 440], [1, 270]], open: [[0, 0.04], [0.14, 0.25], [0.30, 1], [0.44, 0.35], [0.58, 0.95], [0.72, 0.3], [0.85, 0.7], [1, 0.08]], f2: [[0, 1200], [0.3, 2200], [0.44, 1200], [0.58, 2050], [0.72, 1100], [0.85, 1800], [1, 900]], amp: [[0, 0], [0.06, 0.45], [0.30, 1], [0.44, 0.5], [0.58, 0.95], [0.72, 0.42], [0.85, 0.7], [1, 0]], effort: [[0, 0.5], [0.3, 1], [0.6, 0.95], [1, 0.3]], breath: 0.09, sub: 0.75, vib: [8, 0.02], jit: 0.03 },
  { dur: 0.74, scale: 0.86, f0: [[0, 290], [0.25, 360], [0.55, 520], [0.8, 600], [1, 430]], open: [[0, 0.05], [0.3, 0.4], [0.6, 1], [0.85, 0.6], [1, 0.1]], f2: [[0, 1100], [0.55, 2150], [1, 1400]], amp: [[0, 0], [0.1, 0.6], [0.55, 1], [0.85, 0.7], [1, 0]], effort: [[0, 0.6], [0.5, 1], [1, 0.4]], breath: 0.1, sub: 0.7, trill: [21, 0.07, 0.35], jit: 0.03 },
];
export const TOM_CAUGHT = { dur: 0.36, scale: 0.88, f0: [[0, 420], [0.2, 700], [0.55, 560], [1, 300]], open: [[0, 0.3], [0.2, 0.95], [0.6, 0.5], [1, 0.05]], f2: [[0, 1700], [0.25, 2300], [1, 1000]], amp: [[0, 0], [0.08, 1], [0.5, 0.7], [1, 0]], effort: [[0, 0.8], [0.3, 0.9], [1, 0.2]], breath: 0.14, sub: 0.6 };
export function* lamp_(sr) { // a wick catches, then the glass takes up the note and blooms (A4)
  const r = rng(21), b = buf(sr, 2.7), P = [[0.5, 0.26, 0.10, 1.1], [1, 1, 0.07, 0.95], [1.003, 0.7, 0.11, 1.0], [2.002, 0.30, 0.16, 0.6], [2.76, 0.24, 0.04, 0.34], [4.01, 0.06, 0.20, 0.30], [5.4, 0.08, 0.010, 0.12]];
  swish(b, sr, 0, 0.22, [[0, 300], [0.3, 760], [1, 340]], 0.7, [[0, 0], [0.25, 1], [1, 0]], 0.30, r); noiseHit(b, sr, 0.006, { f: 1700, q: 1.2, d: 0.005, g: 0.10, at: 0.001 }, r);
  for (const [k, a, at, d] of P) { const w = TAU * 440 * k / sr, c = 2 * Math.cos(w); let y1 = 0, y2 = -Math.sin(w); for (let i = 0; i < b.length; i++) { const t = i / sr, y = c * y1 - y2; y2 = y1; y1 = y; b[i] += y * a * 0.5 * (1 - Math.exp(-t / at)) * Math.exp(-t / d) * (1 + 0.05 * Math.sin(TAU * (3.1 + k) * t)); } yield; }
  return finish(b, sr, 0.75, 0.002, 0.5);
}
export function* gullDive_(sr, seed) { // one raw cry coming straight at you, passing, dropping away
  const r = rng(seed * 67 + 2), D = 1.15, b = buf(sr, D + 0.1), F = new Biquad(), G = new Biquad().bp(sr, 3300, 2.5), lp = new Biquad(); let p = 0, f = 900, env = 0;
  for (let i = 0; i < D * sr; i++) { const u = i / (D * sr), t = i / sr; if (!(i & 8191)) yield; if (i % 32 === 0) { const dop = mix(1.20, 0.76, smooth(0.42, 0.66, u)); F.bp(sr, (2300 - 700 * u) * dop, 2.2); lp.lp(sr, curve([[0, 1500], [0.5, 4200], [0.7, 2600], [1, 900]], u)); f = (890 + 40 * seed) * dop * curve([[0, 0.78], [0.10, 1.22], [0.30, 1.12], [0.42, 1.24], [0.8, 1.02], [1, 0.8]], u); env = curve([[0, 0], [0.12, 0.35], [0.36, 0.55], [0.54, 1], [0.66, 0.6], [1, 0]], u) * (1 - 0.35 * smooth(0.30, 0.34, u) * smooth(0.40, 0.36, u)); }
    p += TAU * f * (1 + 0.016 * Math.sin(TAU * 41 * t) + 0.01 * (r() - 0.5)) / sr; const s = Math.sin(p) + 0.6 * Math.sin(2 * p) + 0.45 * Math.sin(3 * p + 0.5) + 0.2 * Math.sin(4 * p) + 0.3 * Math.sin(p * 0.5) * Math.sin(p); b[i] = lp.run(0.4 * s + F.run(s) * 1.3 + 0.5 * G.run(s + r() - 0.5)) * env; }
  swish(b, sr, 0.1, 1.0, [[0, 350], [0.48, 1300], [0.6, 900], [1, 260]], 0.8, [[0, 0], [0.5, 1], [0.65, 0.6], [1, 0]], 0.62, r); return finish(b, sr, 0.8, 0.01, 0.1);
}
export function gullHit(sr) { // a startled squawk, a muffled bump, loose feathers
  const r = rng(33), b = buf(sr, 0.7), F = new Biquad(), lp = new Biquad().lp(sr, 3800); let p = 0; const n = 0.26 * sr;
  for (let i = 0; i < n; i++) { const u = i / n; if (i % 32 === 0) F.bp(sr, 2100 - 800 * u, 2); p += TAU * 760 * curve([[0, 0.8], [0.2, 1.35], [0.5, 0.95], [1, 0.6]], u) * (1 + 0.07 * Math.sin(TAU * 58 * i / sr)) / sr; const s = Math.sin(p) + 0.6 * Math.sin(2 * p) + 0.4 * Math.sin(3 * p) + 0.5 * (r() - 0.5); b[i + Math.floor(0.012 * sr)] = lp.run(0.5 * s + 1.1 * F.run(s)) * smooth(0, 0.08, u) * smooth(1, 0.5, u) * 0.55; }
  thump(b, sr, 0, 190, 78, 0.04, 0.95, 0.003); noiseHit(b, sr, 0, { f: 460, q: 0.6, d: 0.04, g: 0.8, at: 0.004 }, r); for (let i = 0; i < 9; i++) swish(b, sr, 0.05 + i * 0.05 + r() * 0.02, 0.07, [[0, 900], [0.5, 1700 + 500 * r()], [1, 900]], 0.8, [[0, 0], [0.4, 1], [1, 0]], 0.22 * Math.pow(0.8, i), r); return finish(b, sr, 0.85, 0.001, 0.08);
}
export function* vacGulp_(sr) { // the hose finds something: suction climbs, chokes, swallows, burps dust
  const r = rng(44), b = buf(sr, 1.35); swish(b, sr, 0, 0.42, [[0, 380], [0.8, 1500], [1, 2000]], 2.0, [[0, 0], [0.3, 0.5], [0.9, 1], [1, 0]], 0.75, r); yield;
  const tb = table(saw(24, 0.9)); let p = 0, F = new Biquad(), H = new Biquad(); const n = 1.2 * sr; for (let i = 0; i < n; i++) { const u = i / n; if (i % 32 === 0) { F.bp(sr, curve([[0, 420], [0.33, 1100], [0.40, 240], [0.5, 520], [0.62, 230], [1, 360]], u), 2.4); H.lp(sr, curve([[0, 700], [0.33, 1900], [0.4, 420], [0.6, 700], [1, 300]], u)); } p += curve([[0, 74], [0.33, 128], [0.40, 58], [0.52, 92], [0.62, 62], [1, 78]], u) / sr; const s = look(tb, p) + 0.25 * (r() - 0.5); b[i] += H.run(s * 0.35 + F.run(s) * 1.5) * curve([[0, 0], [0.1, 0.6], [0.33, 1], [0.39, 0.25], [0.45, 0.6], [0.6, 0.35], [0.8, 0.3], [1, 0]], u) * 0.55; } yield;
  let q = 0; const g0 = Math.floor(0.44 * sr); for (const [t0, a, f0, f1, d] of [[0, 1, 95, 270, 0.12], [0.15, 0.6, 85, 190, 0.10]]) { const s = g0 + Math.floor(t0 * sr), m = Math.floor(d * sr); for (let i = 0; i < m; i++) { const u = i / m; q += TAU * (f0 + (f1 - f0) * u * u) / sr; b[s + i] += Math.sin(q) * Math.sin(Math.PI * Math.pow(u, 0.7)) * a * 0.9; } }   // the "gulp" itself: a closing cavity rises in pitch
  thump(b, sr, 0.43, 120, 48, 0.09, 0.7, 0.006); for (let i = 0; i < 7; i++) modal(b, sr, 0.5 + r() * 0.35, [[230 + r() * 60, 0.6, 0.02], [410 + r() * 120, 0.6, 0.015], [820, 0.2, 0.008]], 0.20 * r(), 0.001, r); return finish(lowpass(b, sr, 4200), sr, 0.85, 0.01, 0.12);
}
export function burp(sr) { // a bag full of cat finds its voice: low, wet, proud, with a little question at the end
  const r = rng(47), D = 0.62, b = buf(sr, D + 0.05), tb = table(saw(30, 0.8)), A = new Biquad(), B = new Biquad(), L = new Biquad().lp(sr, 2600); let p = 0, g = 0, w = 0; for (let i = 0; i < D * sr; i++) { const u = i / (D * sr); if (i % 32 === 0) { w += (r() * 2 - 1 - w) * 0.25; const o = curve([[0, 0], [0.2, 1], [0.65, 0.75], [1, 0.1]], u); A.bp(sr, mix(300, 690, o), 3); B.bp(sr, mix(780, 1180, o), 4); } p += curve([[0, 62], [0.16, 104], [0.6, 78], [0.85, 66], [1, 96]], u) * (1 + 0.10 * w) / sr; g += (27 - 9 * u) / sr; const x = look(tb, p) + 0.35 * (r() - 0.5), fl = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(TAU * g), 1.6); b[i] = L.run(Math.tanh((A.run(x) * 1.7 + B.run(x) * 0.9 + x * 0.22) * 1.6)) * fl * curve([[0, 0], [0.05, 1], [0.7, 0.85], [1, 0]], u); }
  for (let i = 0; i < 5; i++) modal(b, sr, 0.04 + r() * 0.4, [[260 + r() * 90, 0.6, 0.02], [520 + r() * 160, 0.4, 0.012]], 0.16 * r(), 0.001, r); return finish(b, sr, 0.85, 0.004, 0.05);
}
export function spit(sr) { // p-too: lips, a cork, and something furry leaving at speed
  const r = rng(48), b = buf(sr, 0.7), t = table([1, 0.35, 0.16]); noiseHit(b, sr, 0, { f: 760, q: 0.7, d: 0.020, g: 0.8, at: 0.001 }, r); thump(b, sr, 0.028, 330, 74, 0.075, 1, 0.002); noiseHit(b, sr, 0.03, { f: 2300, q: 0.8, d: 0.026, g: 0.6, at: 0.001 }, r); let p = 0; const n = 0.19 * sr, s0 = Math.floor(0.035 * sr); for (let i = 0; i < n; i++) { const u = i / n; p += (980 - 640 * Math.pow(u, 0.6)) / sr; b[s0 + i] += look(t, p) * Math.sin(Math.PI * Math.pow(u, 0.45)) * 0.5; } swish(b, sr, 0.05, 0.55, [[0, 900], [0.35, 2300], [1, 600]], 1.1, [[0, 0], [0.12, 1], [1, 0]], 0.55, r); return finish(b, sr, 0.9, 0.001, 0.08);
}
export function* vacRoar_(sr) { // cord snaps taut, the motor winds itself up into a throat
  const r = rng(55), D = 2.3, b = buf(sr, D), tb = table(saw(40, 0.75)), F = [0, 1, 2].map(() => new Biquad()), H = new Biquad(), N = new Biquad(), hp = new Biquad().hp(sr, 38); let p = 0, p2 = 0, pg = 0, pw = 0, amp = 0, f = 40, jit = 0;
  for (let i = 0; i < b.length; i++) { const u = i / b.length; if (!(i & 8191)) yield; if (i % 32 === 0) { jit += (r() * 2 - 1 - jit) * 0.08; const o = curve([[0, 0], [0.32, 0.35], [0.5, 1], [0.72, 0.8], [1, 0.1]], u); f = curve([[0, 34], [0.30, 72], [0.46, 118], [0.70, 104], [1, 66]], u) * (1 + 0.03 * jit); F[0].bp(sr, mix(240, 640, o), 2.6); F[1].bp(sr, mix(620, 1250, o), 4); F[2].bp(sr, 2350, 4); H.lp(sr, mix(420, 3000, o)); N.bp(sr, mix(400, 1500, o), 0.8); amp = curve([[0, 0], [0.10, 0.35], [0.30, 0.6], [0.47, 1], [0.72, 0.8], [1, 0]], u); }
    p += f / sr; p2 += f * 1.013 / sr; pg += (17 + 9 * u) / sr; pw += f * 8.02 / sr; const gr = 0.62 + 0.38 * Math.sin(TAU * pg + Math.sin(TAU * p * 0.5)), s = (look(tb, p) + 0.8 * look(tb, p2)) * gr, n = r() * 2 - 1; let y = s * 0.28 + F[0].run(s) * 1.5 + F[1].run(s) * 1.0 + F[2].run(s) * 0.5 + N.run(n) * 0.55 * gr + Math.sin(TAU * pw) * 0.07; b[i] = hp.run(H.run(Math.tanh(y * 1.5 * (0.4 + amp)))) * amp; }
  yield; thump(b, sr, 0, 150, 46, 0.12, 0.6, 0.004); modal(b, sr, 0.0, BODY[2](r), 0.16, 0.0009, r); for (let i = 0; i < 6; i++) modal(b, sr, 0.10 + i * 0.07 + r() * 0.03, BODY[2](r), 0.05, 0.0009, r); return finish(b, sr, 0.85, 0.003, 0.25);
}
export function hiss(sr, seed) { // air forced past a curled tongue: a spit at the front, then a long ragged breath
  const r = rng(seed * 73 + 5), D = 0.62 + 0.12 * (seed % 2), b = buf(sr, D + 0.05), F = [[1450, 2.2, 0.55], [2700, 1.8, 1], [4300, 2.2, 0.5]].map(([f, q, g]) => [new Biquad(), f * (0.95 + 0.1 * r()), q, g]), lp = new Biquad().lp(sr, 5600), hp = new Biquad().hp(sr, 420); let fl = 0, a = 0;
  for (let i = 0; i < D * sr; i++) { const u = i / (D * sr); if (i % 32 === 0) { fl += (r() * 2 - 1 - fl) * 0.10; a = curve([[0, 0], [0.05, 1], [0.14, 0.72], [0.5, 0.8], [0.8, 0.4], [1, 0]], u) * (1 + 0.8 * fl); for (const m of F) m[0].bp(sr, m[1] * curve([[0, 0.85], [0.3, 1.05], [1, 0.82]], u), m[2]); } const n = r() * 2 - 1; let y = 0; for (const m of F) y += m[0].run(n) * m[3]; b[i] = hp.run(lp.run(y)) * a; }
  noiseHit(b, sr, 0.002, { f: 1150, q: 1.4, d: 0.012, g: 0.30, at: 0.001 }, r); return finish(b, sr, 0.75, 0.004, 0.08);
}
export function owl(sr) { // scops owl, the metronome of an Istanbul summer night: one soft whistled "tyoo"
  const r = rng(66), b = buf(sr, 0.42), F = new Biquad().bp(sr, 1290, 6); let p = 0; for (let i = 0; i < 0.30 * sr; i++) { const u = i / (0.30 * sr); p += TAU * 1290 * curve([[0, 0.955], [0.2, 1.01], [0.7, 1], [1, 0.965]], u) / sr; b[i] = (Math.sin(p) + 0.05 * Math.sin(2 * p) + F.run(r() * 2 - 1) * 0.25) * smooth(0, 0.18, u) * smooth(1, 0.55, u); } return finish(b, sr, 0.7, 0.004, 0.05);
}

// --- loops --------------------------------------------------------------------------------------------------------------------
export const ropeLoop_ = sr => periodic(sr, 1.3, 71, (n, r, nz) => { // twisted strands running under the pads: about ninety a second, no two alike
  const K = 118, a = Float32Array.from({ length: K }, () => 0.45 + 0.55 * r()), F = new Biquad().bp(sr, 780, 1.1), G = new Biquad().bp(sr, 1750, 1.3), H = new Biquad().bp(sr, 230, 1.6), L = new Biquad().lp(sr, 4200); return (u, k) => { const c = u * K + 0.6 * Math.sin(TAU * 2 * u) + 0.15 * Math.sin(TAU * 7 * u + 2) + 0.75, j = Math.floor(c) % K, x = c - Math.floor(c), g = a[j] * Math.exp(-x * 5) * Math.min(1, x * 14), z = nz[k]; return L.run((F.run(z) * 1.6 + G.run(z) * 0.7) * (0.22 + g) + H.run(g - 0.12) * 1.2) * (1 + 0.18 * Math.sin(TAU * 3 * u) + 0.10 * Math.sin(TAU * 7 * u + 1)); }; });
export const scrapeLoop_ = sr => periodic(sr, 1.5, 72, (n, r, nz) => { // fur and claw on stone, irregular grit
  const K = 64, a = Float32Array.from({ length: K }, () => Math.pow(r(), 2.2)), F = new Biquad().bp(sr, 820, 0.5), G = new Biquad().bp(sr, 2100, 1.6), L = new Biquad().lp(sr, 5200); return (u, k) => { const c = u * K, j = Math.floor(c), x = c - j, e = x * x * (3 - 2 * x), g = mix(a[j % K], a[(j + 1) % K], e), z = nz[k]; return L.run(F.run(z) * (0.8 + 0.3 * g) + G.run(z) * 1.3 * g); }; });
export const vacLoop_ = sr => periodic(sr, 2.0, 73, (n, r, nz) => { // the motor: 96 Hz with a limp, brush roll rattling, air howling in the hose
  const t = table(saw(36, 0.95)), A = new Biquad().bp(sr, 330, 1.6), B = new Biquad().bp(sr, 1080, 2.2), N = new Biquad().bp(sr, 1300, 0.7), L = new Biquad().lp(sr, 4200); return (u, k) => { const w = 0.35 * Math.sin(TAU * 3 * u) + 0.16 * Math.sin(TAU * 11 * u), p = 192 * u + w, s = look(t, p) + 0.75 * look(t, 194 * u + w * 0.9 + 0.3), lim = 0.78 + 0.22 * Math.sin(TAU * (24 * u) + 1.5 * Math.sin(TAU * 4 * u)); return L.run((s * 0.32 + A.run(s) * 1.1 + B.run(s) * 0.55) * lim + N.run(nz[k]) * (0.30 + 0.25 * (1 - lim)) + 0.05 * Math.sin(TAU * (1546 * u + 6 * w))); }; });
export const growlLoop_ = sr => periodic(sr, 2.6, 74, (n, r, nz) => { // what lives inside it: a slow throat opening and closing
  const t = table(saw(44, 0.7)), A = new Biquad(), B = new Biquad(), C = new Biquad().bp(sr, 2300, 3), N = new Biquad().bp(sr, 700, 0.9), L = new Biquad().lp(sr, 3400), P = new Biquad().hp(sr, 62); let q = 99; return (u, k) => { if (++q >= 32) { q = 0; const o = 0.5 + 0.5 * Math.sin(TAU * 2 * u + 0.8 * Math.sin(TAU * u)); A.bp(sr, 290 + 330 * o, 3); B.bp(sr, 760 + 620 * o, 4); } const w = 0.9 * Math.sin(TAU * 2 * u) + 0.22 * Math.sin(TAU * 13 * u), gr = 0.5 + 0.5 * Math.sin(TAU * 58 * u + 1.2 * Math.sin(TAU * 5 * u)), s = look(t, 140 * u + w) * (0.35 + 0.65 * gr) + 0.6 * look(t, 70 * u + w * 0.5); return P.run(L.run(Math.tanh(1.4 * (s * 0.2 + A.run(s) * 1.5 + B.run(s) * 0.9 + C.run(s) * 0.35 + N.run(nz[k]) * 0.6 * gr)))) * (0.75 + 0.25 * Math.sin(TAU * 2 * u + 0.4)); }; });
export const stringsLoop_ = sr => periodic(sr, 2.4, 75, (n, r, nz) => { // six bowed players on A3, close mic'd and dark
  const t = table(saw(22, 1.05)), V = [525, 527, 528, 529, 530, 532].map((k, i) => [k, 11 + i, 0.05 + 0.02 * r(), r(), 0.8 + 0.3 * r()]), B = [[290, 2, 0.8], [520, 2.5, 0.7], [1050, 2, 0.55], [2300, 1.6, 0.30]].map(([f, q, g]) => [new Biquad().bp(sr, f, q), g]), N = new Biquad().bp(sr, 2500, 0.8), L = new Biquad().lp(sr, 4600); return (u, k) => { let s = 0; for (const [c, m, d, ph, g] of V) s += look(t, c * u + d * Math.sin(TAU * (m * u + ph)) + ph) * g; let y = s * 0.45; for (const [F, g] of B) y += F.run(s) * g; return L.run(y + N.run(nz[k]) * 0.35); }; });

// --- more instruments ------------------------------------------------------------------------------------------------------------
export function* ney_(sr, f0, seed, dur = 4.4) { // reed flute: as much breath as note; it scoops up into pitch, and the vibrato arrives late
  const r = rng(seed), b = buf(sr, dur), t = table([1, 0.42, 0.26, 0.07, 0.035]), F = [[1, 9, 0.9], [2, 11, 0.8], [3, 12, 0.45]].map(([k, q, g]) => [new Biquad().bp(sr, f0 * k, q), g]), W = new Biquad().bp(sr, 1500, 0.6), L = new Biquad().lp(sr, 4200); let p = r(), wob = 0, shim = 0;
  for (let i = 0; i < b.length; i++) { const s = i / sr; if (!(i & 8191)) yield; if (i % 32 === 0) { wob += (r() * 2 - 1 - wob) * 0.012; shim += (r() * 2 - 1 - shim) * 0.05; } const v = smooth(0.5, 1.7, s), cents = -70 * Math.exp(-s / 0.07) + v * 13 * Math.sin(TAU * 4.7 * s) + wob * 30, on = 1 - Math.exp(-s / 0.075), n = r() * 2 - 1, chiff = Math.exp(-s / 0.09); p += f0 * Math.pow(2, cents / 1200) / sr;
    let y = look(t, p) * 0.50 * on * (1 + 0.14 * v * Math.sin(TAU * 4.7 * s + 0.6) + 0.5 * shim), h = 0; for (const [B, g] of F) h += B.run(n) * g; b[i] = L.run(y + h * (0.60 + 1.2 * chiff) * Math.min(1, s / 0.02) + W.run(n) * (0.10 + 0.34 * chiff) * Math.min(1, s / 0.012)); }
  return finish(b, sr, 0.7, 0.006, 0.8);
}
export function* bass_(sr) { // a low gut string pushed until the wood answers (A1, with enough upper partials for small speakers)
  const a = yield* oud_(sr, 55, 91, { dur: 1.5, bright: 0.45 }); for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * 2.2); thump(a, sr, 0, 112, 55, 0.10, 0.5, 0.005); return finish(lowpass(highpass(a, sr, 34), sr, 1900), sr, 0.85, 0.002, 0.3);
}
export function drum2(sr, kind, seed) { // darbuka (goblet, tight, a ring from the clay) and davul (two-headed, struck with a club)
  const r = rng(seed * 7 + kind.charCodeAt(1)), b = buf(sr, { davul: 1.1, ddum: 0.55, dtek: 0.26, dka: 0.18 }[kind]);
  if (kind === 'davul') { thump(b, sr, 0, 105, 52, 0.24, 1, 0.004); thump(b, sr, 0, 210, 96, 0.07, 0.5, 0.003); modal(b, sr, 0, [[83, 0.5, 0.18], [131, 0.4, 0.12], [187, 0.3, 0.08], [274, 0.2, 0.05]], 0.6, 0.0022, r); noiseHit(b, sr, 0, { f: 520, q: 0.6, d: 0.02, g: 0.55, at: 0.002 }, r); lowpass(b, sr, 2600); }
  else if (kind === 'ddum') { thump(b, sr, 0, 176, 98, 0.11, 0.95, 0.0025); modal(b, sr, 0, [[196, 0.5, 0.09], [297, 0.25, 0.05]], 0.6, 0.0012, r); noiseHit(b, sr, 0, { f: 760, q: 0.7, d: 0.012, g: 0.42, at: 0.001 }, r); }
  else if (kind === 'dtek') { modal(b, sr, 0, [[588, 0.8, 0.030], [874, 0.9, 0.034], [1312, 0.6, 0.022], [2050, 0.3, 0.012]], 0.7, 0.0003, r); noiseHit(b, sr, 0, { f: 2700, q: 0.8, d: 0.010, g: 0.5, at: 0.0005 }, r); lowpass(b, sr, 6000); }
  else { modal(b, sr, 0, [[640, 0.6, 0.016], [960, 0.6, 0.015]], 0.6, 0.0005, r); noiseHit(b, sr, 0, { f: 2100, q: 0.8, d: 0.008, g: 0.4, at: 0.001 }, r); lowpass(b, sr, 5200); }
  return finish(b, sr, 0.85, 0.0006, 0.04);
}

// === v4: tricks, gadgets, the end card, and a kit of voices per level ============================================================
// Everything here is short, and dark sounds are written to be rendered at half rate (22 kHz).

// --- tricks and falls -----------------------------------------------------------------------------------------------------------
export function clean(sr) { // four pads touch down in two soft pairs, then one bright tick, like a full stop
  const r = rng(301), b = buf(sr, 0.5); for (const [t, g] of [[0, 1], [0.014, 0.8], [0.040, 0.7], [0.052, 0.55]]) { thump(b, sr, t, 170, 80, 0.026, 0.55 * g, 0.005); noiseHit(b, sr, t, { f: 480, q: 0.6, d: 0.018, g: 0.40 * g, at: 0.004 }, r); }
  modal(b, sr, 0.070, [[1760, 0.8, 0.07], [1764, 0.4, 0.08], [3530, 0.16, 0.03], [4860, 0.06, 0.012]], 0.40, 0.0002, r); return finish(b, sr, 0.8, 0.002, 0.08);
}
export function flop(sr) { // belly first onto tiles: one enormous slap, the roof rattles, silence
  const r = rng(303), b = buf(sr, 0.75); thump(b, sr, 0, 150, 58, 0.075, 1, 0.003); noiseHit(b, sr, 0, { f: 900, q: 0.5, d: 0.022, g: 1.0, at: 0.001 }, r); noiseHit(b, sr, 0.004, { f: 330, q: 0.6, d: 0.055, g: 0.8, at: 0.003 }, r); for (const t of [0.012, 0.021]) noiseHit(b, sr, t, { f: 1500, q: 0.7, d: 0.010, g: 0.45, at: 0.001 }, r);
  for (let i = 0; i < 9; i++) modal(b, sr, 0.02 + Math.pow(r(), 1.6) * 0.30, BODY[0](r).map(m => [m[0] * 0.8, m[1], m[2] * 1.8]), 0.26 * r(), 0.0005, r); return finish(lowpass(b, sr, 6000), sr, 0.9, 0.001, 0.1);
}
// what is left of the cat's breath, let out through a closed mouth
export const WHEEZE = { dur: 0.62, scale: 1.2, f0: [[0, 760], [0.10, 1120], [0.24, 980], [0.55, 860], [0.8, 700], [1, 520]], open: [[0, 0.02], [0.2, 0.10], [1, 0.03]], f2: [[0, 2100], [1, 1500]], amp: [[0, 0], [0.08, 1], [0.35, 0.62], [0.42, 0.85], [0.75, 0.4], [1, 0]], effort: [[0, 0.5], [0.3, 0.3], [1, 0.05]], breath: 0.42, vib: [13, 0.045], jit: 0.05 };
export function shake(sr) { // ears slapping a wet head: starts slow, blurs, winds down, one last flick
  const r = rng(305), b = buf(sr, 1.05); let t = 0.02, i = 0; while (t < 0.86) { const u = t / 0.86, g = Math.sin(Math.PI * Math.pow(u, 0.8)) * 0.8 + 0.2, side = i++ % 2; noiseHit(b, sr, t, { f: (side ? 760 : 620) + r() * 160, q: 0.9, d: 0.011, g: 0.75 * g, at: 0.003 }, r); noiseHit(b, sr, t + 0.004, { f: 1900, q: 0.8, d: 0.006, g: 0.22 * g, at: 0.002 }, r); thump(b, sr, t, side ? 150 : 132, 90, 0.012, 0.30 * g, 0.003); t += 1 / (13 + 15 * Math.sin(Math.PI * u)); }
  noiseHit(b, sr, 0.95, { f: 900, q: 0.9, d: 0.012, g: 0.42, at: 0.003 }, r); swish(b, sr, 0, 0.88, [[0, 600], [0.5, 1300], [1, 600]], 0.7, [[0, 0], [0.5, 1], [1, 0]], 0.24, r); return finish(b, sr, 0.8, 0.002, 0.04);
}
export function skid(sr) { // four paws running on the spot before they find grip, then gone
  const r = rng(307), b = buf(sr, 0.95); let t = 0.0; while (t < 0.36) { const u = t / 0.36, f = 1500 + 900 * r(); noiseHit(b, sr, t, { f, q: 1.8, d: 0.010 + 0.006 * r(), g: 0.55 + 0.35 * r(), at: 0.002 }, r); noiseHit(b, sr, t, { f: 520, q: 0.8, d: 0.012, g: 0.4, at: 0.003 }, r); if (r() < 0.5) modal(b, sr, t, BODY[0](r), 0.06, 0.0006, r); t += 1 / (22 + 26 * u); }
  swish(b, sr, 0.16, 0.74, [[0, 380], [0.35, 1900], [0.55, 1500], [1, 420]], 1.0, [[0, 0], [0.33, 1], [0.6, 0.5], [1, 0]], 0.95, r); return finish(b, sr, 0.8, 0.002, 0.08);
}
export const MAD = { dur: 0.52, scale: 1.12, f0: [[0, 430], [0.25, 620], [0.5, 560], [0.78, 900], [1, 1180]], open: [[0, 0.06], [0.45, 0.25], [0.8, 0.75], [1, 0.3]], f2: [[0, 1700], [0.6, 2200], [1, 2800]], amp: [[0, 0], [0.08, 0.8], [0.85, 1], [1, 0]], effort: [[0, 0.5], [1, 0.8]], breath: 0.08, trill: [26, 0.16, 0.9] };

// --- tuned rewards ------------------------------------------------------------------------------------------------------------------
export function chime(sr) { // celesta: a felt hammer on a small steel bar over a wooden box (A5)
  const b = ring(sr, 1.3, [[0, 880, 0.8, [[1, 1, 0.34], [1.0028, 0.5, 0.38], [2.0, 0.24, 0.16], [3.98, 0.12, 0.06], [0.5, 0.18, 0.12]], 0.0003]], 0.75); noiseHit(b, sr, 0, { f: 900, q: 0.8, d: 0.006, g: 0.06, at: 0.002 }, rng(3)); return finish(b, sr, 0.75, 0.0008, 0.25);
}
export function sard(sr) { return finish(ring(sr, 0.42, [[0, 880, 0.8, [[1, 1, 0.085], [2.01, 0.16, 0.05], [2.76, 0.10, 0.03]], 0.0004]], 0.7), sr, 0.7, 0.0012, 0.1); }   // one sardine: short, round, made to be heard eight times a second
export function* brass_(sr) { // three horns and a street zurna, one short proud breath (A3)
  const r = rng(311), D = 1.15, b = buf(sr, D), t = table(saw(26, 0.85)), F = [[560, 1.6, 0.8], [1180, 1.8, 0.7], [2100, 2, 0.35]].map(([f, q, g]) => [new Biquad().bp(sr, f, q), g]), L = new Biquad(), P = [r(), r(), r()], det = [0.9975, 1.001, 1.0035]; let e = 0;
  for (let i = 0; i < b.length; i++) { const s = i / sr; if (!(i & 8191)) yield; if (i % 32 === 0) { e = Math.min(1, s / 0.028) * curve([[0, 1], [0.09, 0.78], [0.5, 0.72], [1, 0]], s / D); L.lp(sr, 320 + 3300 * Math.pow(e, 1.5), 0.9); } let x = 0; for (let k = 0; k < 3; k++) { P[k] += 220 * det[k] * (1 - 0.035 * Math.exp(-s / 0.022) + 0.004 * smooth(0.3, 0.7, s) * Math.sin(TAU * (5.1 + 0.3 * k) * s + k)) / sr; x += look(t, P[k]); } let y = x * 0.3; for (const [B, g] of F) y += B.run(x) * g * 0.6; b[i] = Math.tanh(L.run(y) * 1.3) * e; }
  return finish(b, sr, 0.8, 0.003, 0.2);
}
export function stamp(sr) { const r = rng(313), b = buf(sr, 0.4); thump(b, sr, 0, 150, 66, 0.05, 1, 0.002); modal(b, sr, 0, BODY[3](r).map(m => [m[0], m[1], m[2] * 1.7]), 0.7, 0.0009, r); noiseHit(b, sr, 0, { f: 1100, q: 0.6, d: 0.012, g: 0.55, at: 0.001 }, r); noiseHit(b, sr, 0.075, { f: 1700, q: 0.8, d: 0.010, g: 0.10, at: 0.004 }, r); return finish(b, sr, 0.85, 0.001, 0.06); }   // rubber stamp on a wooden desk
export function lock(sr) { // a stubborn little padlock: key, turn, and the shackle jumps
  const r = rng(315), b = buf(sr, 0.6), k = (t, f, g) => { modal(b, sr, t, [[f, 0.7, 0.014], [f * 1.71, 0.8, 0.012], [f * 2.63, 0.4, 0.008]], g, 0.0004, r); noiseHit(b, sr, t, { f: 2100, q: 0.8, d: 0.005, g: g * 0.6, at: 0.0008 }, r); }; k(0, 1250, 0.30); k(0.045, 1480, 0.22); k(0.13, 860, 0.55); thump(b, sr, 0.13, 210, 120, 0.018, 0.45); k(0.205, 1020, 0.8); thump(b, sr, 0.205, 180, 90, 0.03, 0.6); modal(b, sr, 0.205, [[2230, 0.4, 0.09], [3370, 0.2, 0.06]], 0.25, 0.0004, r); return finish(b, sr, 0.8, 0.001, 0.06); }
export function rewind(sr) { // a quarter of a second of tape running backwards past the head, and the key that stops it
  const r = rng(317), b = buf(sr, 0.36), t = table([1, 0.6, 0.4, 0.25, 0.12]), F = new Biquad().bp(sr, 1500, 0.7), L = new Biquad().lp(sr, 4200); let p = 0, q = 0, f = 500; for (let i = 0; i < 0.245 * sr; i++) { const u = i / (0.245 * sr); if (i % 64 === 0 && r() < 0.13) f = 380 + 900 * r(); const k = f * (0.7 + 1.5 * u); p += k / sr; q += k * 1.335 / sr; const gate = 0.45 + 0.55 * Math.abs(Math.sin(TAU * (13 + 20 * u) * u * 0.5)); b[i] = L.run((look(t, p) * 0.45 + look(t, q) * 0.3) * gate + F.run(r() * 2 - 1) * 0.55) * smooth(0, 0.06, u) * smooth(1, 0.94, u); }
  thump(b, sr, 0.243, 170, 95, 0.016, 0.7, 0.002); noiseHit(b, sr, 0.243, { f: 1500, q: 0.9, d: 0.006, g: 0.4, at: 0.001 }, r); return finish(b, sr, 0.75, 0.003, 0.03);
}

// --- gadgets --------------------------------------------------------------------------------------------------------------------------
export function* stab_(sr) { // the shower-scene violins, one bow each, all of them wrong
  const r = rng(321), D = 0.46, b = buf(sr, D + 0.1), t = table(saw(9, 1.0)), V = [[1174.7, r()], [1244.5, r()], [1480, r()], [1568, r()], [622.3, r()]], B = new Biquad().bp(sr, 1500, 0.9), N = new Biquad().bp(sr, 3000, 0.8), L = new Biquad().lp(sr, 4600);
  for (let i = 0; i < b.length; i++) { const s = i / sr, u = Math.min(1, s / D); if (!(i & 4095)) yield; const e = Math.min(1, s / 0.010) * Math.pow(1 - u, 1.3), up = 1 - 0.16 * Math.exp(-s / 0.028) - 0.02 * u, sc = 1 + 0.012 * Math.sin(TAU * 27 * s); let x = 0; for (const v of V) { v[1] += v[0] * up * sc / sr; x += look(t, v[1]); } b[i] = L.run(x * 0.25 + B.run(x) * 0.5 + N.run(r() * 2 - 1) * (0.25 + Math.exp(-s / 0.02))) * e; } return finish(b, sr, 0.8, 0.002, 0.05);
}
export function boing(sr) { // a sofa spring with a sense of occasion
  const b = buf(sr, 1.15), t = table([1, 0.5, 0.34, 0.2, 0.12, 0.07]); let p = 0; for (let i = 0; i < b.length; i++) { const s = i / sr, w = 7.5 + 12 * s, f = 172 * (1 + 0.55 * s) * (1 + (0.42 * Math.exp(-s / 0.42)) * Math.sin(TAU * w * s - 0.8)); p += f / sr; b[i] = look(t, p) * Math.min(1, s / 0.003) * Math.exp(-s / 0.30) * (0.72 + 0.28 * Math.sin(TAU * w * s)); } modal(b, sr, 0, [[312, 0.6, 0.16], [688, 0.5, 0.11], [1105, 0.3, 0.07], [1690, 0.16, 0.04]], 0.26, 0.0006, rng(5)); return finish(lowpass(b, sr, 3600), sr, 0.8, 0.001, 0.2);
}
const CARTON = r => [[142, 0.9, 0.035], [236, 0.8, 0.028], [391, 0.5, 0.018], [640, 0.25, 0.010]].map(m => [m[0] * (0.92 + 0.16 * r()), m[1], m[2]]);
export function boxIn(sr) { // a cat pouring itself into a carton: scrape, bump, flap, bump
  const r = rng(323), b = buf(sr, 0.95); for (const [t, d, g] of [[0, 0.16, 0.8], [0.17, 0.10, 0.6], [0.31, 0.20, 0.9], [0.58, 0.12, 0.5]]) { swish(b, sr, t, d, [[0, 700], [0.5, 1500 + 500 * r()], [1, 800]], 0.9, [[0, 0], [0.3, 1], [0.6, 0.5], [1, 0]], g, r); for (let i = 0; i < 9 * d / 0.1; i++) { const s = t + r() * d; noiseHit(b, sr, s, { f: 1300 + r() * 1700, q: 2, d: 0.0025, g: 0.42 * g * r(), at: 0.0005 }, r); if (r() < 0.4) modal(b, sr, s, CARTON(r), 0.10 * g, 0.001, r); } }
  for (const [t, g] of [[0.10, 0.6], [0.28, 0.8], [0.52, 0.7], [0.70, 0.45]]) { modal(b, sr, t, CARTON(r), 0.8 * g, 0.002, r); thump(b, sr, t, 130, 74, 0.03, 0.6 * g, 0.005); } return finish(lowpass(b, sr, 5600), sr, 0.8, 0.003, 0.08);
}
export function boxPop(sr) { // the carton lets go: a hollow boom, a cork, flaps trembling
  const r = rng(325), b = buf(sr, 0.75); thump(b, sr, 0, 240, 62, 0.085, 1, 0.002); modal(b, sr, 0, CARTON(r).map(m => [m[0], m[1], m[2] * 1.6]), 0.9, 0.0008, r); noiseHit(b, sr, 0, { f: 800, q: 0.5, d: 0.030, g: 0.95, at: 0.0008 }, r); let q = 0; for (let i = 0; i < 0.05 * sr; i++) { const u = i / (0.05 * sr); q += TAU * (300 + 620 * u) / sr; b[i] += Math.sin(q) * 0.55 * Math.sin(Math.PI * u); } for (let i = 0; i < 7; i++) { const t = 0.09 + i * 0.042; noiseHit(b, sr, t, { f: 950, q: 0.8, d: 0.010, g: 0.34 * Math.pow(0.74, i), at: 0.003 }, r); modal(b, sr, t, CARTON(r), 0.18 * Math.pow(0.74, i), 0.0016, r); } swish(b, sr, 0.01, 0.6, [[0, 700], [0.3, 1500], [1, 420]], 0.9, [[0, 0], [0.15, 1], [1, 0]], 0.5, r); return finish(b, sr, 0.9, 0.0008, 0.08);
}
export function* kazoo_(sr) { // someone in the band could not resist: "ta-daa", bending away over the roofs
  const r = rng(327), D = 0.98, b = buf(sr, D + 0.05), t = table(saw(24, 0.35)), A = new Biquad().bp(sr, 820, 2.2), B = new Biquad().bp(sr, 1750, 2.6), C = new Biquad().bp(sr, 2900, 3), L = new Biquad().lp(sr, 4200); let p = 0, f = 300, e = 0;
  for (let i = 0; i < D * sr; i++) { const s = i / sr, u = s / D; if (!(i & 8191)) yield; if (i % 32 === 0) { f = curve([[0, 270], [0.05, 330], [0.12, 330], [0.15, 400], [0.20, 494], [0.62, 494], [1, 262]], u) * (1 + 0.026 * smooth(0.25, 0.5, u) * Math.sin(TAU * 7.2 * s)); e = curve([[0, 0], [0.03, 0.9], [0.115, 0.8], [0.135, 0.12], [0.16, 1], [0.6, 0.8], [1, 0]], u); } p += f / sr; const x = look(t, p) * (1 + 0.5 * Math.sin(TAU * p * 0.5)) + 0.2 * (r() - 0.5); b[i] = L.run(Math.tanh((A.run(x) * 1.6 + B.run(x) * 1.1 + C.run(x) * 0.35 + x * 0.12) * 1.8)) * e; } return finish(b, sr, 0.75, 0.004, 0.06);
}
export function rubber(sr) { // a bath toy stepped on: in, and out again a little lower
  const r = rng(329), b = buf(sr, 0.26), t = table([1, 0.42, 0.55, 0.16, 0.2]), F = new Biquad().bp(sr, 1900, 1.4), L = new Biquad().lp(sr, 5200); let p = 0; for (const [t0, d, a, z, g] of [[0, 0.085, 640, 1240, 1], [0.105, 0.11, 1010, 620, 0.55]]) for (let i = 0, s = Math.floor(t0 * sr), n = Math.floor(d * sr); i < n; i++) { const u = i / n; p += (a + (z - a) * Math.pow(u, 0.7)) * (1 + 0.02 * Math.sin(TAU * 70 * i / sr)) / sr; const x = look(t, p); b[s + i] += L.run(x * 0.5 + F.run(x + 0.6 * (r() - 0.5)) * 0.7) * Math.sin(Math.PI * Math.pow(u, 0.6)) * g; } thump(b, sr, 0, 190, 90, 0.022, 0.5, 0.003); return finish(b, sr, 0.8, 0.002, 0.03);
}
export function coo(sr, seed) { // a pigeon with a complaint: "hrooo-OO?"
  const r = rng(331 + seed), D = seed % 2 ? 0.50 : 0.42, b = buf(sr, D + 0.05), F = new Biquad().bp(sr, 520, 2.2), N = new Biquad().bp(sr, 900, 1); let p = 0, f = 300, e = 0; for (let i = 0; i < D * sr; i++) { const s = i / sr, u = s / D; if (i % 32 === 0) { f = curve(seed % 2 ? [[0, 300], [0.35, 345], [0.48, 300], [0.62, 470], [0.85, 520], [1, 430]] : [[0, 420], [0.25, 500], [0.5, 380], [1, 300]], u); e = curve(seed % 2 ? [[0, 0], [0.1, 0.7], [0.38, 0.6], [0.48, 0.12], [0.6, 1], [0.85, 0.7], [1, 0]] : [[0, 0], [0.08, 1], [0.6, 0.7], [1, 0]], u); } p += f / sr; const am = 1 - 0.55 * smooth(0.02, 0.12, u) * (0.5 + 0.5 * Math.sin(TAU * 27 * s)), x = Math.sin(TAU * p) + 0.30 * Math.sin(TAU * 2 * p) + 0.10 * Math.sin(TAU * 3 * p); b[i] = (x * 0.6 + F.run(x) * 0.6 + N.run(r() * 2 - 1) * 0.22) * am * e; } return finish(b, sr, 0.75, 0.005, 0.03);
}
export function fizz(sr) { // catnip under pressure: a hiss full of tiny climbing bubbles
  const r = rng(333), b = buf(sr, 0.85); swish(b, sr, 0, 0.8, [[0, 1300], [0.3, 2700], [1, 1700]], 0.8, [[0, 0], [0.08, 1], [0.4, 0.45], [1, 0]], 0.42, r); for (let k = 0; k < 30; k++) { const t0 = Math.pow(r(), 1.3) * 0.7, d = 0.014 + r() * 0.022, f = 700 + 1500 * r(), s = Math.floor(t0 * sr), n = Math.floor(d * sr); let p = 0; for (let i = 0; i < n && s + i < b.length; i++) { const u = i / n; p += TAU * f * (1 + 0.7 * u) / sr; b[s + i] += Math.sin(p) * Math.sin(Math.PI * u) * 0.24 * (1 - t0) * (0.4 + 0.6 * r()); } } return finish(lowpass(b, sr, 5400), sr, 0.75, 0.003, 0.1);
}
export function updraft(sr) { const r = rng(335), b = buf(sr, 1.3); swish(b, sr, 0, 1.25, [[0, 180], [0.55, 760], [1, 1150]], 0.8, [[0, 0], [0.5, 1], [1, 0]], 0.9, r); swish(b, sr, 0.1, 1.1, [[0, 440], [0.6, 660], [1, 880]], 9, [[0, 0], [0.6, 1], [1, 0]], 0.22, r); return finish(b, sr, 0.75, 0.01, 0.15); }
export function* splash_(sr) { // in: a slap and a cavity closing with a "ploonk"; up: a crown of water; then the drips
  const r = rng(337), b = buf(sr, 1.5); noiseHit(b, sr, 0, { f: 1100, q: 0.5, d: 0.018, g: 0.8, at: 0.001 }, r); thump(b, sr, 0, 130, 62, 0.05, 0.8, 0.003); yield; let p = 0; const s0 = Math.floor(0.05 * sr); for (let i = 0; i < 0.16 * sr; i++) { const u = i / (0.16 * sr); p += TAU * (150 + 330 * u * u) / sr; b[s0 + i] += Math.sin(p) * Math.sin(Math.PI * Math.pow(u, 0.6)) * 0.75; }
  swish(b, sr, 0.03, 0.75, [[0, 700], [0.2, 2100], [1, 1100]], 0.5, [[0, 0], [0.12, 1], [0.4, 0.4], [1, 0]], 0.95, r); yield; for (let k = 0; k < 15; k++) { const t0 = 0.28 + Math.pow(r(), 1.2) * 0.95, d = 0.018 + r() * 0.03, f = 520 + 1300 * r(), s = Math.floor(t0 * sr), n = Math.floor(d * sr); let q = 0; for (let i = 0; i < n && s + i < b.length; i++) { const u = i / n; q += TAU * f * (1 + 0.55 * u * u) / sr; b[s + i] += Math.sin(q) * Math.sin(Math.PI * Math.pow(u, 0.5)) * 0.30 * (1.35 - t0) * r(); } } return finish(lowpass(b, sr, 5600), sr, 0.85, 0.001, 0.12);
}
export const trayLoop_ = sr => periodic(sr, 1.7, 341, (n, r, nz) => { // a baking tray that was never meant for this: hollow rumble, corners chattering
  const K = 44, a = Float32Array.from({ length: K }, () => Math.pow(r(), 1.8)), ph = Float32Array.from({ length: K }, () => r() * 0.6), M = [[164, 14, 1.2], [297, 18, 1.1], [463, 20, 0.9], [731, 22, 0.7], [1190, 22, 0.4]].map(([f, q, g]) => [new Biquad().bp(sr, f, q), g]), N = new Biquad().bp(sr, 700, 0.6), L = new Biquad().lp(sr, 4200); return (u, k) => { const c = u * K, j = Math.floor(c) % K, x = c - Math.floor(c) - ph[j], z = nz[k], hit = x > 0 ? a[j] * Math.exp(-x * 9) * Math.min(1, x * 30) : 0, e = z * (0.05 + 1.8 * hit); let y = N.run(z) * (0.05 + 0.25 * hit); for (const [F, g] of M) y += F.run(e) * g; return L.run(y); }; });

// --- instruments for the levels -----------------------------------------------------------------------------------------------------------
export const kalim = (sr, f) => { const b = ring(sr, 0.95, [[0, f, 0.8, [[1, 1, 0.26], [2.0, 0.10, 0.10], [5.4, 0.14, 0.022], [8.9, 0.04, 0.010]], 0.0004]], 0.75); thump(b, sr, 0, 210, 160, 0.012, 0.14, 0.002); return finish(b, sr, 0.75, 0.001, 0.2); };   // thumb piano
export function mbox(sr, f) { const r = rng(351), b = buf(sr, 1.5); modal(b, sr, 0, [[f, 1, 0.42], [f * 1.0016, 0.5, 0.5], [f * 2.0, 0.10, 0.20], [f * 3.01, 0.12, 0.10], [f * 5.6, 0.05, 0.03]], 0.7, 0.0002, r); noiseHit(b, sr, 0, { f: 2400, q: 1, d: 0.003, g: 0.05, at: 0.0006 }, r); return finish(lowpass(b, sr, 5200), sr, 0.75, 0.0008, 0.4); }   // music box comb
export function sleigh(sr, seed) { const r = rng(353 + seed), b = buf(sr, 0.36); for (let i = 0; i < 9; i++) { const f = 2700 + 2300 * r(); modal(b, sr, r() * 0.022, [[f, 0.6, 0.035 + 0.03 * r()], [f * 1.47, 0.25, 0.02]], 0.22 * (0.5 + 0.5 * r()), 0.0001, r); } noiseHit(b, sr, 0, { f: 3600, q: 0.7, d: 0.016, g: 0.14, at: 0.004 }, r); return finish(lowpass(b, sr, 6000), sr, 0.7, 0.002, 0.08); }
export function vib(sr, f) { const b = buf(sr, 2.6), r = rng(355); modal(b, sr, 0, [[f, 1, 0.95], [f * 3.98, 0.12, 0.16], [f * 9.8, 0.03, 0.03]], 0.8, 0.0006, r); for (let i = 0; i < b.length; i++) b[i] *= 0.80 + 0.20 * Math.sin(TAU * 4.6 * i / sr + 1.2); noiseHit(b, sr, 0, { f: 800, q: 0.9, d: 0.006, g: 0.05, at: 0.002 }, r); return finish(b, sr, 0.75, 0.0015, 0.7); }   // vibraphone, motor turning slowly
export function brush(sr, seed) { const r = rng(357 + seed), b = buf(sr, seed ? 0.42 : 0.2); swish(b, sr, 0, seed ? 0.40 : 0.16, seed ? [[0, 1500], [0.5, 2600], [1, 1700]] : [[0, 2300], [1, 1500]], 0.6, seed ? [[0, 0], [0.55, 1], [1, 0]] : [[0, 0], [0.10, 1], [0.4, 0.3], [1, 0]], 0.6, r); if (!seed) thump(b, sr, 0.004, 210, 150, 0.018, 0.12, 0.003); return finish(lowpass(b, sr, 5200), sr, 0.7, 0.003, 0.03); }
export function puff(sr) { const r = rng(359), b = buf(sr, 0.3); swish(b, sr, 0, 0.24, [[0, 1900], [0.3, 1150], [1, 480]], 0.9, [[0, 0], [0.05, 1], [0.35, 0.4], [1, 0]], 0.9, r); thump(b, sr, 0, 230, 140, 0.030, 0.5, 0.002); modal(b, sr, 0, [[410, 0.5, 0.03], [835, 0.4, 0.02]], 0.35, 0.0008, r); return finish(b, sr, 0.8, 0.001, 0.04); }   // the hose used as a snare drum
export function burner(sr) { const r = rng(361), b = buf(sr, 2.2), F = new Biquad().lp(sr, 900), G = new Biquad().bp(sr, 170, 0.8); let a = 0; for (let i = 0; i < b.length; i++) { const u = i / b.length; if (i % 32 === 0) a = curve([[0, 0], [0.10, 1], [0.6, 0.8], [0.74, 0.25], [1, 0]], u) * (0.85 + 0.3 * r()); const n = r() * 2 - 1; b[i] = (F.run(n) * 0.7 + G.run(n) * 1.6) * a; } return finish(b, sr, 0.75, 0.02, 0.3); }   // a balloon taking a breath of fire
export function* clar_(sr, f0, seed, dur = 3.2) { // G clarinet, low and close: hollow odd partials, a slur into the note, a wide late vibrato
  const r = rng(seed), b = buf(sr, dur), t = table([1, 0.05, 0.62, 0.07, 0.36, 0.06, 0.20, 0.04, 0.10, 0.02, 0.05]), W = new Biquad().bp(sr, 1700, 0.6), H = new Biquad().bp(sr, 1250, 1.1), L = new Biquad().lp(sr, 3600); let p = r(), wob = 0;
  for (let i = 0; i < b.length; i++) { const s = i / sr; if (!(i & 8191)) yield; if (i % 32 === 0) wob += (r() * 2 - 1 - wob) * 0.012; const v = smooth(0.30, 1.1, s), c = -95 * Math.exp(-s / 0.055) + v * 20 * Math.sin(TAU * 5.4 * s) + wob * 24, on = 1 - Math.exp(-s / 0.030); p += f0 * Math.pow(2, c / 1200) / sr; const x = look(t, p); b[i] = L.run((x * 0.6 + H.run(x) * 0.35) * on * (1 + 0.10 * v * Math.sin(TAU * 5.4 * s + 0.8)) + W.run(r() * 2 - 1) * (0.05 + 0.16 * Math.exp(-s / 0.04))); } return finish(b, sr, 0.7, 0.004, 0.6);
}
export const reedLoop_ = (sr, f) => periodic(sr, 1.6, 363 + (f | 0), (n, r, nz) => { // a tired accordion: three reeds that no longer agree, bellows breathing
  const t = table(saw(24, 0.72)), k0 = Math.round(f * 1.6), V = [[k0 - 1, r()], [k0, r()], [k0 + 2, r()]], A = new Biquad().bp(sr, 560, 1.2), B = new Biquad().bp(sr, 1500, 1.6), L = new Biquad().lp(sr, 3400), N = new Biquad().bp(sr, 1200, 0.6); return (u, k) => { let x = 0; for (const [c, ph] of V) x += look(t, c * u + ph); return L.run(x * 0.22 + A.run(x) * 0.4 + B.run(x) * 0.22 + N.run(nz[k]) * 0.05) * (0.94 + 0.06 * Math.sin(TAU * 2 * u)); }; });
