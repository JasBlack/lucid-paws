// Level 3: Grand Bazaar. Geometry: market-course.js + market-kit.js. Painted vaults, sun shafts, lamps: market-look.js
import { buildMarket, SUN, FLOOR } from './market-course.js';
import { roof } from './market-kit.js';
import { extra } from './market-look.js';
export default {
  id: 'market', nip: ['double bounce > lamp leap'], name: 'Grand Bazaar', accent: '#d6168a', build: buildMarket, city: c => ({ chunks: roof(c) }), water: false, ferries: false, statue: null,
  blurb: 'Nine hundred carpets, four hundred lamps and one cucumber nobody warned you about', medals: { time: 67, flow: 8500 },
  sun: { dir: SUN, color: [1.0, 0.80, 0.50], intensity: 13 }, sky: {}, fog: [0.16, 0.10, 0.05, 0.004], env: 0.35,
  night: { wet: 0, windows: 0, spill: [0, 0, 0], haze: [140, 1.0] },
  bake: { hgt: [-20, -104, 104, 116], base: 5, near: [32, 13, -45, 66], far: [32, 13, -45, 66] },
  killY: p => FLOOR + (p.x > 48 && p.z > -42 && p.z < -8 ? 3.4 : 1.0),
  play: [{ type: 'mice', n: 8, need: 5, cast: [{ hop: 'stretched carpet', side: .5, until: 'lamp chain swing' }, { hop: 'down the red carpet', side: -.6, until: 'first pulley' }, { hop: 'double bounce', side: .6, two: true, until: 'lamp gap' }, { hop: 'under the lamp rack', at: 1.1, side: .4, pot: true, until: 'big lamp swing' }, { hop: 'last lamp', at: 1, side: .7, two: true, until: 'lamp trolley' }, { hop: 'the last carpet', side: .5, king: true, until: 'dinner' }] }, { type: 'smash', n: 6 }],
  extra,
};
