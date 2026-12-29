// node tools/dev/flood-spots.mjs: where may the storm eel cross the route of the tower level? Free air over the roof, free air down both sides
import { makeSim, V } from './sim.mjs'; import { Track, PACE } from '../../js/play/track.js';
const S = await makeSim('tower'), d = (await import('../../js/play/tracks/tower.js')).default, T = new Track({ ...d, hz: d.hz * PACE }), col = S.col, UP = V(0, 1, 0), DN = V(0, -1, 0);
const ok = (a, r) => !col.sphere(a.clone(), r, null), H = .62, R = .34;
for (let t = .6; t < T.len - 1; t += .2) { const Q = T.pos(t), D = T.dir(t), m = T.mode(t), out = []; if (!/ground|air|slide/.test(m)) continue;
  for (let k = -2; k <= 2; k++) { const d0 = V().crossVectors(D, UP).applyAxisAngle(UP, k * .3), side = s => { const x = d0.clone().multiplyScalar(s); let e = 0; for (; e < 7; e += .3) { const p = Q.clone().addScaledVector(x, e).addScaledVector(UP, H); if (!ok(p, R)) return null; const h = col.ray(p, DN, 3.6); if (!h) break; } if (e >= 7) return null;
      for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2, p = Q.clone().addScaledVector(x, e + .1 + Math.sin(a) * 1.9).addScaledVector(UP, H - (1 - Math.cos(a)) * 4.2); if (!ok(p, R)) return null; } return +e.toFixed(1); }; const l = side(-1), r = side(1); if (l !== null && r !== null) out.push(`${k}:${l}/${r}`); }
  if (out.length) console.log(t.toFixed(1), m, Q.toArray().map(v => v.toFixed(1)).join(','), out.join('  ')); }
