// Level 7: The Last Tram. Street and trams: tram-course.js + tram-kit.js. Rain, neon and evening light: tram-look.js
import * as THREE from 'three';
import { buildTram, FLOOR, GATES } from './tram-course.js';
import { extra } from './tram-look.js';
export default {
  id: 'tram', nip: ['gate climb > marquee leap'], name: 'The Last Tram', accent: '#ff2f5e', build: buildTram, water: false, ferries: false, statue: null,
  blurb: 'It is raining, the last tram has left, and nobody has ever asked a cat for a ticket.', medals: { time: 72, flow: 6000 },
  sun: { dir: new THREE.Vector3(-0.45, 0.78, 0.42).normalize(), color: [0.52, 0.86, 0.96], intensity: 0.9 }, sky: {}, fog: [0.035, 0.150, 0.165, 0.004], env: 0.5,
  night: { wet: 1, windows: 1, spill: [0.10, 0.16, 0.24], haze: [150, 1.0] },
  bake: { hgt: [-75, -232, 150, 244], base: 5, near: [0, 14, -110, 125], far: [0, 14, -110, 125] },
  killY: p => { for (const [a, b] of GATES) if (p.z < a - 0.6 && p.z > b + 0.6 && Math.abs(p.x) < 3.2) return FLOOR + 4.8; return FLOOR + 0.8; }, // on the street, or carried into a gate
  alt: ['missed it anyway', 'second umbrella', 'shop roof leap'],
  play: [{ type: 'dot', from: 'wet start', to: 'down to the stop' }, { type: 'thief', from: 'gate climb', to: 'under the title', name: 'Biletçi' }, { type: 'gulls', from: 'under the title', to: 'end credits', n: 3 }, { type: 'smash', n: 6 }],
  extra,
};
