// Level 10: Big Red. The night shift at the TOZ vacuum works, and the biggest machine they ever built has just woken up.
import * as THREE from 'three';
import { buildBigred, FLOOR } from './bigred-course.js';
import { extra } from './bigred-look.js';
const V = THREE.Vector3, MOON = new V(0.42, 0.74, 0.50).normalize(), q = new V(), d = new V();
let kill = FLOOR + 1;
const level = {
  id: 'bigred', nip: ['to the second plug'], fly: .3, name: 'Big Red', accent: '#ff2f5e', tag: 'Pull all three plugs',
  blurb: 'Nine hundred vacuum cleaners are asleep, and the big one is a very light sleeper.', medals: { time: 104, flow: 16000 },
  build(quality) { const c = buildBigred(quality); level.route = c.hops.map(h => [h, c]); level.play.find(p => p.type === 'plugs').pts = c.plugs; return c; },
  water: false, ferries: false, statue: null,
  sun: { dir: MOON, color: [1.0, 0.86, 0.80], intensity: 1.7 }, sky: { night: { moon: MOON, moonR: 0.046, moonL: 2.3, ground: [0.050, 0.020, 0.016] } }, fog: [0.090, 0.020, 0.014, 0.002], env: 0.7,
  night: { moon: MOON, wet: 0, windows: 0, spill: [0, 0, 0], haze: [420, 1.0] },
  bake: { hgt: [-14, -64, 248, 128], base: FLOOR - 1, near: [105, 16, 0, 136], far: [105, 16, 0, 136] },
  // the dust is a long way down in the high halls: call it a fall five metres below the nearest piece of the way
  killY(p) { let lo = 1e9; for (const [h, c] of level.route) { const a = h.ma ? null : h.a, b = h.m ? null : h.b; const A = a || b, B = b || a; if (!A) continue; d.subVectors(B, A); const l = d.x * d.x + d.z * d.z || 1, t = Math.min(1, Math.max(0, ((p.x - A.x) * d.x + (p.z - A.z) * d.z) / l)); q.copy(A).addScaledVector(d, t); if (Math.hypot(q.x - p.x, q.z - p.z) < 9) lo = Math.min(lo, A.y, B.y); } if (lo < 1e9) kill = Math.max(FLOOR + 0.6, lo - 4.6); return kill; },
  play: [
    { type: 'vac', big: true, from: 'wide awake', to: 'to the first plug' },
    { type: 'vac', big: true, from: 'special delivery', to: 'to the second plug' },
    { type: 'vac', big: true, from: 'he is behind you', to: 'to the last plug' },
    { type: 'plugs', from: 'wide awake', to: 'to the last plug', pts: [] },
    { type: 'smash', n: 8 },
  ],
  extra,
};
export default level;
