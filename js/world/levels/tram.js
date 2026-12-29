// Level 7: The Last Tram. Street and trams: tram-course.js + tram-kit.js. Rain, neon and evening light: tram-look.js
import * as THREE from 'three';
import { buildTram, FLOOR, GATES } from './tram-course.js';
import { extra } from './tram-look.js';
import { swapPaint } from './snow-look.js';
import { L } from '../util.js';
export default {
  id: 'tram', nip: ['gate climb > marquee leap'], name: 'The Last Tram', accent: '#ff2f5e', build: buildTram, water: false, ferries: false, statue: null,
  blurb: 'It is raining, the last tram has left, and nobody has ever asked a cat for a ticket.', medals: { time: 72, flow: 6000 },
  sun: { dir: new THREE.Vector3(-0.45, 0.78, 0.42).normalize(), color: [0.72, 0.82, 0.88], intensity: 0.9 }, sky: {}, fog: [0.045, 0.110, 0.120, 0.004], env: 0.5,
  night: { wet: 1, windows: 1, spill: [0.34, 0.19, 0.09], haze: [150, 1.0] },
  bake: { hgt: [-75, -232, 150, 244], base: 5, near: [0, 14, -110, 125], far: [0, 14, -110, 125] },
  // parts shared with other levels (side roads, painted floors) in the colours of this street
  city: c => { swapPaint(c, [[0xff2f5e, 0xd23a34, [L.PAINT]], [0x1233d6, 0x8c2c24], [0x5a2fd0, 0xc98a34, [L.PAINT]], [0x176a86, 0x2c6a66, [L.PAINT]], [0x11173f, 0x241619, [L.PAINT]], [0x46b8ff, 0xd9a24a], [0xffffff, 0xc87a48, [L.IZNIK], L.KILIM]]); return { chunks: [] }; },
  killY: p => { for (const [a, b] of GATES) if (p.z < a - 0.6 && p.z > b + 0.6 && Math.abs(p.x) < 3.2) return FLOOR + 4.8; return FLOOR + 0.8; }, // on the street, or carried into a gate
  alt: ['missed it anyway', 'second umbrella', 'shop roof leap'],
  play: [{ type: 'pack', games: [
    { from: 'down to the stop', to: 'off at the cinema', waves: [{ on: 'down to the stop', dogs: [1, 4], how: 'sit' }] },
    { from: 17.4, to: 'letter swing', waves: [{ on: 17.4, dogs: [1, 3], how: 'climb' }, { on: 'marquee leap', dogs: [2, 0], how: 'sit' }] },
    { from: 36.2, to: 'the last tram', waves: [{ on: 36.2, dogs: [1, 3], how: 'climb' }, { on: 'overhead cable', dogs: [2, 0], how: 'sit' }, { on: 'tram', dogs: [1, 3, 2, 0], how: 'climb' }] }] }],
  extra,
};
