// Level 4: Morning Catch. Ferry docks in the fog, nearly everything floats, falling in is a comic splash.
import * as THREE from 'three';
import { buildHarbour } from './harbour-course.js';
import { buildCity } from '../backdrop.js';
import { repaint } from './domes-kit.js';
import { look } from './harbour-look.js';
const SUN = new THREE.Vector3(0.733, 0.545, -0.408).normalize();
// the houses along the quay: faded clay roofs, ochre, cream, brick and dusty rose plaster
const CITY = { tiles: true, roof: [[1.0, 0.58, 0.40], [1.0, 0.68, 0.48], [0.82, 0.46, 0.34], [0.96, 0.56, 0.40]], wall: [[1.05, 0.84, 0.56], [1.05, 0.66, 0.26], [1.0, 0.56, 0.46], [0.86, 0.36, 0.24], [1.10, 0.94, 0.72]] };
export default {
  id: 'harbour', nip: ['sun deck dash'], name: 'Morning Catch', accent: '#ff2f5e', blurb: 'Fresh fish, wet paws, and a cucumber at the worst possible moment.', medals: { time: 90, flow: 7000 },
  build: q => buildHarbour(q), splash: true,
  city: (c, q) => { const r = buildCity(c, q, { seed: 58, sun: SUN, mosque: [-30, -60, 0.4, 0.8, 2] }); repaint(r.chunks, CITY); return r; },
  // everything ashore leans a little to red against the green light off the sea
  paint: { STONE: [1.10, .94, .84, .25], PLASTER: [1.12, .96, .86, .1], PAVE: [1.12, .94, .80, .3], STREET: [1.10, .94, .80, .3], CONCRETE: [1.10, .96, .84, .2], FACADE: [1.14, .95, .82, 0], FACADE2: [1.14, .95, .82, 0], FACADE3: [1.12, .95, .84, 0], BRICKED: [1.12, .95, .84, 0], ROOF: [1.12, .92, .82, 0], PAINT: [1.06, .97, .92, 0] },
  water: true, ferries: true, statue: null, sun: { dir: SUN, color: [1, 0.87, 0.66], intensity: 4.8 }, sky: { day: { disc: [.006, 0, .001] } }, fog: [0.74, 0.98, 0.80, 0.0034], env: 1,
  bake: { hgt: [-130, -300, 290, 90], base: 0, near: [5, 3, -248, 150], far: [10, 3, -230, 280] },
  killY: () => 0.02,
  play: [{ type: 'gulls', from: 'up the nets', to: 'crate one', n: 2 }, { type: 'gulls', from: 'mooring rope', to: 'sun deck dash', n: 4 }, { type: 'king', from: 'sorted by size', to: 'breakfast' }],
  extra: c => look(c, SUN),
};
