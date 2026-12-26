// Level 3: Grand Bazaar. Geometry: market-course.js + market-kit.js. Painted vaults, sun shafts, lamps: market-look.js
import { buildMarket, SUN, FLOOR } from './market-course.js';
import { roof } from './market-kit.js';
import { extra } from './market-look.js';
export default {
  id: 'market', nip: ['double bounce > lamp leap'], name: 'Grand Bazaar', accent: '#d6168a', build: buildMarket, city: c => ({ chunks: roof(c) }), water: false, ferries: false, statue: null,
  blurb: 'Nine hundred carpets, four hundred lamps and one cucumber nobody warned you about', medals: { time: 67, flow: 8500 },
  sun: { dir: SUN, color: [0.80, 0.93, 1.0], intensity: 13 }, sky: {}, fog: [0.03, 0.12, 0.17, 0.004], env: 0.35,
  night: { wet: 0, windows: 0, spill: [0, 0, 0], haze: [140, 1.0] },
  bake: { hgt: [-20, -104, 104, 116], base: 5, near: [32, 13, -45, 66], far: [32, 13, -45, 66] },
  killY: p => FLOOR + (p.x > 48 && p.z > -42 && p.z < -8 ? 3.4 : 1.0),
  play: [{ type: 'dot', from: 'under the pile', to: 'down the red carpet' }, { type: 'thief', from: 'lamp leap', to: 'last lamp', name: 'Mercan' }, { type: 'smash', n: 6 }],
  extra,
};
