// Level 2: Seagull Domes. Bright windy morning over the bath houses, the pigeons do half of the work.
import * as THREE from 'three';
import { buildDomes } from './domes-course.js';
import { buildCity } from '../backdrop.js';
import { killPlane, duck, repaint } from './domes-kit.js';
import { Pen, Collider } from '../util.js';
import { section } from '../course.js';
import * as X from './domes-look.js';
const SUN = new THREE.Vector3(0.42, 0.86, 0.72).normalize(), level = {
  id: 'domes', nip: ['catnip lane'], accent: '#1fd6d2', name: 'Seagull Domes', blurb: 'The pigeons are awake, the baths are hot, and somebody left a box out.', medals: { time: 85, flow: 6000 },
  build(q) { const c = buildDomes(q); level.route = c.hops; return c; },
  city: (c, q) => { const r = buildCity(c, q, { seed: 31, sun: SUN, mosque: [-20, -40, 0.4, 0.8, 2] }); repaint(r.chunks); for (const o of c.off || []) c.roofs.push({ i: o.P.m.clone().multiply(new THREE.Matrix4().makeTranslation((o.x0 + o.x1) / 2, 0, (o.z0 + o.z1) / 2)).invert(), w: o.x1 - o.x0, d: o.z0 - o.z1 }); return r; },
  water: true, ferries: true, statue: null, sun: { dir: SUN, color: [1, 1, 1], intensity: 4.4 }, sky: {}, fog: [0.7, 0.86, 0.95, 0.0002], env: 1,
  bake: { hgt: [-235, -245, 300, 96], base: 6, near: [-85, 14, -203, 150], far: [-80, 10, -170, 300] },
  play: [{ type: 'gulls', from: 'two for breakfast', to: 'out of the bath', n: 2 }, { type: 'thief', from: 'up the lead hill', to: 'market dash', name: 'Lokum' }, { type: 'dot', from: 'market dash', to: 'under the towels' }, { type: 'gulls', from: 'up the grand dome', to: 'down the grand dome', n: 3 }, { type: 'smash', n: 6 }],
  extra(c) {
    const { course, world, trip } = c; X.paintSky({ ...c, sunDir: SUN, fs: X.SKY_DAY, ground: [0.50, 0.60, 0.72] }); X.paintSea(c, 'sd', X.SEA_DAY); X.poolWater(c, course.pools); c.M.U.uFog.value.set(1 / 2600, 1);
    const S = section('duck', new Collider()); duck(new Pen(S, new THREE.Matrix4(), 5)); const ducks = X.bobbers(c, course.bob, S.vis.build()), st = X.puffs(c, course.steam, [1.5, 1.6, 1.62]);
    X.grade(trip, { exposure: 0.86, bloom: 0.12, shafts: 0.18, haze: 0.05, saturation: 1.32, contrast: 1.26, vignette: 0.20, sunColor: [0.92, 0.98, 1], shadowTint: [0.95, 1.0, 1.06], highlightTint: [1.0, 1.0, 1.02] }); world.skyAmbient = [0.62, 0.78, 0.95]; world.groundAmbient = [0.50, 0.58, 0.68];
    return { update(dt, t) { st.uT.value = t; ducks(t); } };
  },
};
level.killY = killPlane(level, 5.2);
export default level;
