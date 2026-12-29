// Level 4: the same roofs at dusk, from the mosque courtyard up to the balcony of the Galata Tower.
import * as THREE from 'three';
import { golden, build, cut, SPIRAL } from './golden.js';
import { look, dusk } from './tower-look.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const second = q => { const all = build(q), s = all.checkpoints.find(k => k.name === 'Blue Courtyard'), c = cut(all, 'ledge 1', null); c.gold = [V(34.2, 23.5, -143.4), V(84, 24.95, -176.3), V(128.9, 25.7, -193.1)]; c.spawn = { pos: s.pos.clone(), yaw: s.yaw }; c.checkpoints = [s, ...c.checkpoints.filter(k => k !== s)]; c.catnip = c.catnip.filter(n => n.pos.z < -130); return c; };
export default {
  ...golden, id: 'tower', fly: .68, name: 'Galata at Dusk', alt: ['long run 1', ...SPIRAL], tag: 'Home is the big tower', nipAt: null, build: second, water: false, ferries: false, statue: null, killY: () => 12.4,   // the streets are under a sea of clouds (cloudsea.js)
  city: (c, q) => { dusk(c); return golden.city(c, q); },
  grade: { exposure: 1.04, bloom: .24, bloomThreshold: 1.3, shafts: .34, haze: .05, saturation: 1.12, contrast: 1.26, vignette: .28, sunColor: [1, .66, .40], shadowTint: [1.0, .90, 1.10], highlightTint: [1.05, .99, .92] },
  sun: { dir: golden.sun.dir, color: [1, .74, .49], intensity: 4.5 }, sky: { day: { haze: [1.24, .66, .50], glow: [2.8, 1.18, .42], hazeK: .62, zenith: [.66, .40, .58], cloud: [1.40, .62, .42], disc: [1, .66, .34], ground: [.42, .24, .22] } }, fog: [.96, .48, .42, .0007],
  ambient: [[.92, .82, .86], [.72, .54, .44]], extra: look,
  // apricot and honey in the light, plum in the shade: the building materials keep their own warmth, only lead stays cool
  paint: { CLAY: [1.18, .70, .50, .6], ROOF: [1.20, .70, .50, .6], WOOD: [1.16, .95, .56, .7], STONE: [1.12, .94, .74, .8], PAVE: [1.10, .84, .66, .9], CONCRETE: [1.06, .92, .80, .8], LEAD: [1.08, .98, .82, .85], STREET: [.9, .74, .68, .7], PLASTER: [1.06, .98, .88, .8], BRICKED: [1.06, .98, .88, .75], FACADE: [1.06, .98, .88, .72], FACADE2: [1.06, .98, .88, .72], FACADE3: [1.06, .98, .88, .72], BRICK: [1.05, .70, .52, .45], RUBBLE: [1, .86, .74, .6], FELT: [1.12, .74, .62, .9], RUST: [.95, .82, .74, .4] },
  medals: { time: 58, flow: 9000 },
  play: [{ type: 'flood' }],
};
