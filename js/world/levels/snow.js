// Level 6: Snow Day. Two baking-tray runs down a snowed-in Istanbul hill.
// Route: snow-course.js. Parts: snow-kit.js. Houses and hill: snow-town.js. Sky, snow, smoke: snow-look.js
import * as THREE from 'three';
import { buildSnow } from './snow-course.js';
import { town } from './snow-town.js';
import { paintSky, coat, flakes, smoke, swapPaint, WINTER } from './snow-look.js';
import { L } from '../util.js';
import { COAT } from './snow-kit.js';
const V = THREE.Vector3, SUN = new V(-0.66, 0.36, -0.40).normalize(), q = new V(), d = new V(); let route = null, kill = 60;
function killY(cat) { let lo = 1e9; for (const [a, b, l] of route) { d.subVectors(b, a); const t = Math.min(1, Math.max(0, q.subVectors(cat, a).dot(d) / l)); q.copy(a).addScaledVector(d, t); if (Math.hypot(q.x - cat.x, q.z - cat.z) < 12) lo = Math.min(lo, q.y); } if (lo < 1e9) kill = lo - 6.5; return kill; }
export default {
  id: 'snow', nip: ['short roof'], name: 'Snow Day', accent: '#3f9cf0', water: true, mirror: false, ferries: false, statue: null, blurb: 'School is closed, the hill is open, and the kitchen is missing two baking trays.',
  build(quality) { const c = buildSnow(quality); route = c.hops.flatMap(h => { const p = h.path || [h.a, h.b]; return p.slice(1).map((b, i) => [p[i], b, Math.max(1e-6, b.distanceToSquared(p[i]))]); }); return c; },
  // the brick feet of the side roads come in the colours of the houses, and the painted floors are woven rugs instead of blue tiles
  city: (course, quality) => { swapPaint(course, [[0xff4f93, COAT.berry, [L.BRICK]], [0x3f9cf0, COAT.ochre, [L.BRICK]], [0x9c84f0, COAT.rose, [L.BRICK]], [0xffffff, 0xffbc80, [L.IZNIK], L.KILIM]]); return town(course, quality, SUN); }, killY, alt: ['awning one', 'awning two', 'awning three', 'on to the long roofs'],
  sun: { dir: SUN, color: [1, 0.87, 0.70], intensity: 6.0 }, sky: {}, fog: [0.96, 0.86, 0.94, 0.0010], env: 1, medals: { time: 103, flow: 9500 },
  bake: { hgt: [-150, -470, 260, 480], base: 0, near: [-25, 45, -225, 250], far: [-25, 30, -230, 330] },
  play: [{ type: 'snowmen', n: 5 }, { type: 'snowball', from: 'seven taxis', to: 'seven taxis', rows: 'run2', frame: 'Toboggan' }],
  extra({ world, root, M, trip, course, quality, scene, renderer, sky }) {
    paintSky({ renderer, scene, M, sky, trip, sunDir: SUN, quality, body: WINTER, ground: [0.86, 0.78, 0.86] }); coat(M, root); M.U.uFog.value.set(1 / 640, 0.9);
    const fl = flakes(root, quality === 'low' ? 350 : 900), sm = smoke(root, course.smoke, { n: quality === 'low' ? 6 : 12 }), K = trip.look; if (K) { K.exposure.value = 1.0; K.bloom.value = 0.2; K.bloomThreshold.value = 1.5; K.shafts.value = 0.5; K.haze.value = 0.05; K.saturation.value = 1.2; K.contrast.value = 1.2; K.vignette.value = 0.26; K.sunColor.value.setRGB(1, 0.88, 0.68); K.shadowTint.value.setRGB(0.98, 0.96, 1.08); K.highlightTint.value.setRGB(1.02, 1.0, 0.97); }
    world.skyAmbient = [0.98, 0.95, 1.16]; world.groundAmbient = [0.92, 0.86, 0.94];
    return { update(dt, time, { camera }) { fl(time, camera); sm(time); } };
  },
};
