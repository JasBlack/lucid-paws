// Endless Roofs: one course a day, the same for everybody, with Big Red behind you. Route: endless-course.js, pieces: endless-chunks.js, parts: endless-kit.js, sky and city: endless-look.js
import * as THREE from 'three';
import { buildEndless } from './endless-course.js';
import { look, city, SUN } from './endless-look.js';
const V = THREE.Vector3;
export const SEEDS = 7;
// the local day decides; ?seed=3 overrides it
export const dayNumber = (t = new Date()) => Math.floor((t.getTime() - t.getTimezoneOffset() * 6e4) / 864e5);
export const mapOfDay = () => ((dayNumber() % SEEDS) + SEEDS) % SEEDS;
export function seedNow() { if (Number.isInteger(globalThis.LP_MAP)) return globalThis.LP_MAP; let q = null; try { q = new URLSearchParams(location.search).get('seed'); } catch { } const n = q !== null && q !== '' ? Math.floor(+q) : NaN; return ((Number.isFinite(n) ? n : dayNumber()) % SEEDS + SEEDS) % SEEDS; }
export function endless(seed = seedNow()) {
  let segs = [], at = 0, kill = 18; const d = new V(), q = new V();
  const lv = {
    id: 'endless', nip: H => { const o = []; let s = 0, want = 240; for (let i = 0; i < H.length - 1; i++) { s += H[i].a.distanceTo(H[i].b); const a = H[i].b, b = H[i + 1].a, L = a.distanceTo(b); if (s > want && L > 3 && Math.abs(a.y - b.y) < .1 && !H[i].ma && !H[i + 1].ma) { o.push({ a, b }); want = s + 380; } s += L; } return o; }, seed, track: 'endless' + seed, endless: true, name: 'Endless Roofs', accent: '#ff2f5e', tag: 'He is awake. Go.', blurb: 'Big Red has one job today and it is you.', medals: { time: 60, flow: 9000 },
    build(quality) { const c = lv.course = buildEndless(seed); segs = c.hops.filter(h => h.b).flatMap(h => { const p = h.path || [h.a, h.b]; return p.slice(1).map((b, i) => [p[i], b, Math.max(1e-6, (b.x - p[i].x) ** 2 + (b.z - p[i].z) ** 2)]); }); at = 0; const bx = new THREE.Box3().setFromPoints(c.route).expandByScalar(26), s = bx.getSize(new V()), m = bx.getCenter(new V()), R = Math.hypot(s.x, s.z) / 2; lv.bake.hgt = [bx.min.x, bx.min.z, s.x, s.z]; lv.bake.near = [m.x, 26, m.z, R]; lv.bake.far = [m.x, 10, m.z, R + 60]; void quality; return c; },
    city, water: true, mirror: false, ferries: false, statue: null, sun: { dir: SUN, color: [1, 0.95, 0.93], intensity: 6.2 }, sky: {}, fog: [1.20, 1.16, 0.62, 0.0004], env: 1, ambient: [[0.72, 0.82, 1.12], [0.42, 0.44, 0.80]],
    grade: { exposure: 1.27, bloom: 0.14, bloomThreshold: 1.35, shafts: 0.12, haze: 0.02, saturation: 1.42, contrast: 1.36, vignette: 0.14, sunColor: [1, 0.92, 0.98], shadowTint: [0.88, 0.96, 1.18], highlightTint: [1.0, 1.0, 1.02] },
    paint: { PLASTER: [1.02, 1.04, 1.1, 0.9], CONCRETE: [1.04, 1.07, 1.14, 0.95], PAINT: [1, 1, 1.02, 0.6], WOOD: [1.0, 1.04, 1.16, 0.95], FABRIC: [1, 1.02, 1.06, 0.6], METAL: [0.95, 1, 1.12, 0.8] },
    bake: { hgt: [-20, -260, 300, 300], base: 8, near: [0, 26, 0, 200], far: [0, 10, 0, 260] },
    // six metres under the way counts as a fall. Looks near the last answer first: this runs every frame
    killY(p) { let lo = 1e9, best = at, bd = 1e9; const n = segs.length, scan = (a, b) => { for (let i = Math.max(0, a); i < Math.min(n, b); i++) { const [A, E, l] = segs[i]; d.subVectors(E, A); const t = Math.min(1, Math.max(0, ((p.x - A.x) * d.x + (p.z - A.z) * d.z) / l)); q.copy(A).addScaledVector(d, t); const D = Math.hypot(q.x - p.x, q.z - p.z); if (D < bd) { bd = D; best = i; } if (D < 9) lo = Math.min(lo, A.y, E.y); } }; scan(at - 14, at + 20); if (bd > 9) scan(0, n); at = best; if (lo < 1e9) kill = lo - 5.4; return kill; },
    play: [], extra: look,
  };
  return lv;
}
export default () => endless();
