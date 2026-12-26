// Level 4: Morning Catch. Ferry docks in the fog, nearly everything floats, falling in is a comic splash.
import * as THREE from 'three';
import { buildHarbour } from './harbour-course.js';
import { buildCity } from '../backdrop.js';
import { repaint } from './domes-kit.js';
import { look } from './harbour-look.js';
const SUN = new THREE.Vector3(0.733, 0.545, -0.408).normalize();
export default {
  id: 'harbour', nip: ['sun deck dash'], name: 'Morning Catch', accent: '#ff2f5e', blurb: 'Fresh fish, wet paws, and a cucumber at the worst possible moment.', medals: { time: 90, flow: 7000 },
  build: q => buildHarbour(q), splash: true,
  city: (c, q) => { const r = buildCity(c, q, { seed: 58, sun: SUN, mosque: [-30, -60, 0.4, 0.8, 2] }); repaint(r.chunks); return r; },
  water: true, ferries: true, statue: null, sun: { dir: SUN, color: [1, 0.92, 0.70], intensity: 4.6 }, sky: { day: { disc: [.006, 0, .001] } }, fog: [0.74, 0.98, 0.80, 0.0034], env: 1,
  bake: { hgt: [-130, -300, 290, 90], base: 0, near: [5, 3, -248, 150], far: [10, 3, -230, 280] },
  killY: () => 0.02,
  play: [{ type: 'dot', from: 'permission to board', to: 'dry paws' }, { type: 'gulls', from: 'up the nets', to: 'crate one', n: 2 }, { type: 'dot', from: 'crate two', to: 'a tight line' }, { type: 'thief', from: 'mooring rope', to: 'sun deck dash', name: 'Kaptan' }, { type: 'king', from: 'sorted by size', to: 'breakfast' }, { type: 'smash', n: 6 }],
  extra: c => look(c, SUN),
};
