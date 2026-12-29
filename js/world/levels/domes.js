// Duckling Domes. Bright windy morning over the bath houses, the pigeons do half of the work.
import * as THREE from 'three';
import { buildDomes } from './domes-course.js';
import { buildCity } from '../backdrop.js';
import { killPlane, duck, repaint } from './domes-kit.js';
import { Pen, Collider } from '../util.js';
import { section } from '../course.js';
import * as X from './domes-look.js';
// the town behind the baths: fired-clay roofs over sand, ochre, rose and cream houses
const CITY = { tiles: true, roof: [[1.0, 0.62, 0.42], [1.0, 0.74, 0.52], [0.82, 0.46, 0.32], [0.92, 0.56, 0.40]], wall: [[1.08, 0.90, 0.62], [1.10, 0.74, 0.36], [1.08, 0.97, 0.74], [1.05, 0.58, 0.44], [1.06, 0.82, 0.50]] };
const SUN = new THREE.Vector3(0.42, 0.86, 0.72).normalize(), level = {
  id: 'domes', nip: ['catnip lane'], accent: '#1fd6d2', name: 'Duckling Domes', blurb: 'The pigeons are awake, the baths are hot, and somebody left a box out.', medals: { time: 85, flow: 6000 },
  build(q) { const c = buildDomes(q); level.route = c.hops; return c; },
  city: (c, q) => { const r = buildCity(c, q, { seed: 31, sun: SUN, mosque: [-20, -40, 0.4, 0.8, 2] }); repaint(r.chunks, CITY); for (const o of c.off || []) c.roofs.push({ i: o.P.m.clone().multiply(new THREE.Matrix4().makeTranslation((o.x0 + o.x1) / 2, 0, (o.z0 + o.z1) / 2)).invert(), w: o.x1 - o.x0, d: o.z0 - o.z1 }); return r; },
  paint: { STONE: [1.16, 1.06, .90, .35], PLASTER: [1.04, 1, .92, .1], LEAD: [.92, 1.04, .96, .1] },
  water: true, ferries: true, statue: null, sun: { dir: SUN, color: [1, 0.93, 0.78], intensity: 4.5 }, sky: {}, fog: [0.7, 0.86, 0.95, 0.0002], env: 1,
  bake: { hgt: [-235, -245, 300, 96], base: 6, near: [-85, 14, -203, 150], far: [-80, 10, -170, 300] },
  play: [{ type: 'ducklings', n: 7, need: 4, spots: [[1.6, 1.1], [4.4, -1.2], [7.0, 1.2], [15.3, -1.1], [20.2, 1.3], [32.3, -2.4], [44.9, 1.2]], herons: [[29.4, 1.15], [53.6, -1.15]], bubbles: [9.9, 36.5, 48.7] }],
  extra(c) {
    const { course, world, trip } = c; X.paintSky({ ...c, sunDir: SUN, fs: X.SKY_DAY, ground: [0.62, 0.55, 0.44] }); X.paintSea(c, 'sd', X.SEA_DAY); X.poolWater(c, course.pools); c.M.U.uFog.value.set(1 / 2600, 1);
    const S = section('duck', new Collider()); duck(new Pen(S, new THREE.Matrix4(), 5)); const ducks = X.bobbers(c, course.bob, S.vis.build()), st = X.puffs(c, course.steam, [1.5, 1.6, 1.62]);
    X.grade(trip, { exposure: 0.86, bloom: 0.12, shafts: 0.18, haze: 0.05, saturation: 1.32, contrast: 1.26, vignette: 0.20, sunColor: [1, 0.95, 0.82], shadowTint: [0.97, 1.0, 1.05], highlightTint: [1.02, 1.0, 0.97] }); world.skyAmbient = [0.72, 0.80, 0.90]; world.groundAmbient = [0.64, 0.56, 0.46];
    return { update(dt, t) { st.uT.value = t; ducks(t); } };
  },
};
level.killY = killPlane(level, 5.2);
export default level;
