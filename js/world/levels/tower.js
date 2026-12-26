// Level 4: the same roofs at dusk, from the mosque courtyard up to the balcony of the Galata Tower.
import * as THREE from 'three';
import { golden, build, cut, SPIRAL } from './golden.js';
import { look } from './tower-look.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const second = q => { const all = build(q), s = all.checkpoints.find(k => k.name === 'Blue Courtyard'), c = cut(all, 'ledge 1', null); c.gold = [V(34.2, 23.5, -143.4), V(84, 24.95, -176.3), V(128.9, 25.7, -193.1)]; c.spawn = { pos: s.pos.clone(), yaw: s.yaw }; c.checkpoints = [s, ...c.checkpoints.filter(k => k !== s)]; c.catnip = c.catnip.filter(n => n.pos.z < -130); return c; };
export default {
  ...golden, id: 'tower', fly: .68, name: 'Galata at Dusk', alt: ['long run 1', ...SPIRAL], tag: 'Home is the big tower', nipAt: null, build: second, water: false, ferries: false, statue: null, killY: () => 12.4,   // the streets are under a sea of clouds (cloudsea.js)
  grade: { exposure: 1.02, bloom: .24, bloomThreshold: 1.3, shafts: .32, haze: .05, saturation: 1.45, contrast: 1.3, vignette: .28, sunColor: [1, .38, .62], shadowTint: [.94, .84, 1.16], highlightTint: [1.04, .96, 1.02] },
  sun: { dir: golden.sun.dir, color: [1, .56, .66], intensity: 4.2 }, sky: { day: { haze: [.95, .26, .62], glow: [2.4, .55, .75], hazeK: .50, zenith: [.20, .17, .92], cloud: [1.25, .40, .74], disc: [1, .50, .52], ground: [.20, .16, .40] } }, fog: [.62, .34, .80, .0007],
  ambient: [[.88, .74, 1.24], [.62, .38, .74]], extra: look,
  paint: { ...golden.paint, FELT: [1.10, .62, 1.10, .8], WOOD: [.92, .78, 1.30, .75], PAVE: [.78, .86, 1.36, .9] },
  medals: { time: 58, flow: 9000 },
  play: [{ type: 'gulls', from: 'ledge 1', to: 'tank 1', n: 4 }, { type: 'vac', from: 'long run swing', to: 'last gap' }, { type: 'smash', n: 5 }],
};
