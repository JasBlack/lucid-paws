// Level 4: Grand Bazaar, after closing time. Mice in the first streets, owls and dark lanterns in the later ones, the Mouse King under the dome. Geometry: market-course.js + market-kit.js. Painted vaults, sun shafts, lamps: market-look.js
import { buildMarket, SUN, FLOOR } from './market-course.js';
import { roof } from './market-kit.js';
import { extra } from './market-look.js';
import * as THREE from 'three';
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
// dark lanterns, each near an owl who will not like it
const WAKE = [[17.9, 15.0, -83.75], [37.6, 14.8, -85.45], [61.0, 14.2, -85.3], [62.2, 15.4, -51.4], [63.75, 17.4, -46.6]];
const level = {
  id: 'market', nip: ['double bounce > lamp leap'], name: 'Grand Bazaar', accent: '#d6168a', build(q) { const c = buildMarket(q); c.wake = WAKE.map(p => v3(...p)); level.play.find(p => p.type === 'lamps').pts = c.wake; return c; }, city: c => ({ chunks: roof(c) }), water: false, ferries: false, statue: null,
  blurb: 'Nine hundred carpets, four hundred lamps, four owls and one cucumber nobody warned you about', medals: { time: 76, flow: 14000 },
  sun: { dir: SUN, color: [0.42, 0.64, 1.0], intensity: 5 }, sky: {}, fog: [0.075, 0.050, 0.055, 0.004], env: 0.35,
  night: { wet: 0, windows: 0, spill: [0, 0, 0], haze: [140, 1.0] },
  bake: { hgt: [-20, -104, 104, 116], base: 5, near: [32, 13, -45, 66], far: [32, 13, -45, 66] },
  killY: p => FLOOR + (p.x > 48 && p.z > -42 && p.z < -8 ? 3.4 : 1.0),
  play: [{ type: 'mice', n: 8, need: 5, cast: [{ hop: 'stretched carpet', side: .5, until: 'lamp chain swing' }, { hop: 'down the red carpet', side: -.6, until: 'first pulley' }, { hop: 'double bounce', side: .6, two: true, until: 'second stall' }, { hop: 'silver gap', at: .9, side: .4, pot: true, until: 'last lamp' }, { hop: 'greengrocer', at: 1.2, side: .7, two: true, until: 'lamp trolley' }, { hop: 'the last carpet', at: 1.3, side: .5, king: true, until: 'dinner' }] },
    { type: 'lamps', pts: [] }, { type: 'owls', need: 3, owls: [   // look: [second of the run, metres to the right, pause]
      { at: [19.6, 15.0, -85.95], post: .9, from: 23.9, to: 24.8, r: 1.1, look: [[24.1, 0, 1.5], [24.15, 1.0, 1.0], [24.4, 0, 1.4], [24.2, -.9, .9]] },
      { at: [38.9, 14.8, -83.3], post: .8, from: 26.7, to: 28.3, r: 1.15, look: [[26.8, 0, 1.4], [27.5, 0, 1.2], [28.1, .3, 1.5], [27.5, 0, .8]] },
      { at: [60.6, 14.2, -82.8], post: 1.0, from: 32.3, to: 33.0, r: 1.3, look: [[32.5, 0, 1.5], [32.6, 1.7, 1.2], [32.85, 0, 1.3], [32.6, -1.6, 1.0]] },
      { at: [61.7, 15.4, -48.3], post: .9, from: 41.8, to: 42.8, r: 1.2, look: [[42.0, 0, 1.4], [42.2, -1.0, 1.1], [42.6, 0, 1.4], [42.3, 1.0, 1.1]] }] }],
  extra,
};
export default level;
