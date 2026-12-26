// Level 8: Balloon Dawn. Cappadocia before breakfast.
// Route: balloons-course.js. Parts: balloons-kit.js. Rocks: balloons-valley.js. Sky, stone, silk, mist: balloons-look.js
import * as THREE from 'three';
import { buildBalloons } from './balloons-course.js';
import { valley } from './balloons-valley.js';
import { paintSky } from './snow-look.js';
import { DAWN, dress, fleet, mist, burners } from './balloons-look.js';
import { HUE } from './balloons-kit.js';
import { rng } from '../util.js';
const V = THREE.Vector3, SUN = new V(0.52, 0.34, -0.72).normalize(), q = new V(), d = new V(); let route = null, kill = 40;
function killY(cat) { let lo = 1e9; for (const [a, b, l] of route) { d.subVectors(b, a); const t = Math.min(1, Math.max(0, q.subVectors(cat, a).dot(d) / l)); q.copy(a).addScaledVector(d, t); if (Math.hypot(q.x - cat.x, q.z - cat.z) < 12) lo = Math.min(lo, q.y); } if (lo < 1e9) kill = lo - 6.5; return kill; }
export default {
  id: 'balloons', nip: ['along the long rock'], name: 'Balloon Dawn', accent: '#ff5fae', water: false, ferries: false, statue: null, blurb: 'Forty balloons, no pilots, and one of them has ears.',
  build(quality) { const c = buildBalloons(quality), w = (p, n) => n ? p.clone().add(c.movers.find(m => m.name === n).home) : p; route = c.hops.map(h => { const a = w(h.a, h.ma), b = w(h.b, h.m); return [a, b, Math.max(1e-6, a.distanceToSquared(b))]; }); return c; },
  city: valley, killY,
  sun: { dir: SUN, color: [1, 0.86, 0.90], intensity: 6.2 }, sky: {}, fog: [0.95, 0.75, 1.0, 0.0010], env: 1, medals: { time: 80, flow: 6000 },
  bake: { hgt: [-170, -300, 270, 330], base: 0, near: [-33, 50, -122, 150], far: [-33, 30, -130, 300] },
  play: [{ type: 'dot', from: 'out of the cave', to: 'leg up' }, { type: 'thief', from: 'soft landing', to: 'needle two', name: 'Simit' }, { type: 'gulls', from: 'on to the long rock', to: 'last of the rim', n: 3 }, { type: 'smash', n: 6 }],
  extra({ world, root, M, trip, course, quality, scene, renderer, sky }) {
    paintSky({ renderer, scene, M, sky, trip, sunDir: SUN, quality, body: DAWN, ground: [0.95, 0.62, 0.95] }); dress(M, root); M.U.uFog.value.set(1 / 640, 1);
    const r = rng(77), C = [HUE.tulip, HUE.turq, HUE.cobalt, HUE.lemon, HUE.pink, HUE.violet, HUE.white, HUE.sky], P = route.map(s => s[0]), L = []; for (let t = 0; t < 900 && L.length < (quality === 'low' ? 26 : 58); t++) { const x = r.range(-330, 230), z = r.range(-560, 90), rr = r.range(6, 9.5); let e = 1e9; for (const p of P) e = Math.min(e, Math.hypot(p.x - x, p.z - z)); if (e < 30 || L.some(b => Math.hypot(b.x - x, b.z - z) < 24)) continue; const a = r.pick(C); let b = r.pick(C); if (a === b) b = a === HUE.white ? HUE.tulip : HUE.white; L.push({ x, z, y: e < 60 ? r.range(20, 48) : r.range(34, 128), r: rr, pat: r() * 6 | 0, ph: r() * 9, yaw: r() * 6.28, a, b }); }
    const up = [fleet(root, M, SUN, L), mist(root, M, [[13, 0.62], [20, 0.5], [28, 0.34]]), burners(root, course.flames)], K = trip.look; if (K) { K.exposure.value = 1.08; K.bloom.value = 0.22; K.bloomThreshold.value = 1.5; K.shafts.value = 0.6; K.haze.value = 0.05; K.saturation.value = 1.38; K.contrast.value = 1.27; K.vignette.value = 0.24; K.sunColor.value.setRGB(1, 0.84, 0.9); K.shadowTint.value.setRGB(0.97, 0.96, 1.1); K.highlightTint.value.setRGB(1.03, 0.98, 1.0); }
    world.skyAmbient = [1.05, 0.92, 1.3]; world.groundAmbient = [1.0, 0.72, 1.0]; return { update(dt, time) { for (const f of up) f(time); } };
  },
};
