// The two dream roads of level 1. The real road underneath stays exactly as it was: nobody has to take the catnip.
//   1  Tea Garden: the rug beside the pergola unrolls into the sky, the cold wall runs down into a ramp, six painted storks carry the cat over the lofts to the Lantern Roof
//   2  Blue Courtyard: a rug winds round the minaret and up onto the great dome (that one is real), then the dome itself runs down to the bowl
import * as THREE from 'three'; import { ribbon } from '../dream.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), L = a => a.map(p => V(...p));
export function dreams(c) {
  const W = c.frames['Cold Wall'], zw = -2.4, wall = (x, y) => ({ p: W.at(x, y, zw + .035), n: W.at(0, 0, 1).sub(W.at(0, 0, 0)) });
  const A = { id: 'storks', nip: V(4.35, 21.92, -21.2), end: V(3.4, 23.4, -88.2), r: 4.2, on: 'Lantern Roof', parts: [
    { type: 'rug', w: 2.7, pts: L([[3.3, 21.48, -19.7], [3.3, 21.48, -21.6], [3.3, 21.52, -23.6], [3.2, 22.05, -26.2], [2.8, 23.3, -29.4], [1.9, 24.6, -32.8], [1.1, 24.8, -36], [.45, 23.8, -39], [.2, 23.1, -41.2]]) },
    { type: 'melt', skin: 'wall', w: 4.2, wall: (u, v) => wall(.2 + u * 2.2, 21.75 + v * 4.35).p, pts: L([[.2, 23.05, -41.2], [.15, 23.9, -43.6], [.1, 25.4, -45.6], [0, 27, -47.6], [-.1, 28.1, -49.6], [-.1, 28.6, -51.6]]) },
    { type: 'birds', at: L([[.5, 28.6, -56.7], [1.6, 28.7, -61.8], [.8, 28.6, -67], [-.6, 28.3, -72.1], [.8, 27.6, -77.2], [2.5, 26.4, -82]]), from: [[-3.1, 24.95, .5], [-2.6, 22.75, -.25], [-.45, 25.0, .15], [.95, 22.95, -.35], [2.35, 24.75, .3], [3.75, 25.05, -.2]].map(([x, y, a]) => ({ ...wall(x, y), a })) }] };
  const B = { id: 'dome', nip: V(18.2, 17.92, -119.6), end: V(52.9, 22.6, -160.2), r: 3.4, goal: true, parts: [
    { type: 'rug', w: 2.7, pal: 1, pts: L([[17.1, 17.47, -118.2], [19.2, 17.52, -118.05], [22, 18.15, -117.6], [28, 20, -116.2], [36, 22.4, -114.7], [44, 24.7, -114], [50.6, 26.6, -116.2], [53.7, 28.1, -121.2], [51.7, 29.6, -126.2], [48.9, 30.75, -129.1], [47.5, 31.45, -130.7]]) },
    { type: 'gap', len: 9 },
    { type: 'melt', skin: 'dome', w: 3.4, wall: (u, v) => { const r = 4.6 + v * 3.6, a = -1.246 + u * .3, k = r / 8.9; return V(44.3 + Math.cos(a) * r, 26.2 + 6.6 * Math.sqrt(1 - k * k) + .05, -134.5 + Math.sin(a) * r); }, pts: L([[45.6, 31.72, -138.3], [46.4, 31.2, -140.6], [47.4, 29.8, -143.8], [48.7, 27.6, -147.8], [50, 25.5, -151.6], [51.2, 23.7, -155], [52, 22.8, -157.4], [52.4, 22.63, -159]]) }] };
  // sardines down the middle, so that nobody needs a sign
  for (const D of [A, B]) for (const p of D.parts) { if (p.pts) { const R = ribbon(p.pts, p.w).R; for (let d = p === D.parts[0] ? 9 : 3, i = 0; i < R.length - 6; i++) if (R[i].d >= d) { c.fish.push({ pos: R[i].p.clone().addScaledVector(R[i].u, .26), tripOnly: true }); d += 4.2; } } if (p.at) for (const q of p.at) c.fish.push({ pos: q.clone().add(V(0, .42, 0)), tripOnly: true }); }
  return [A, B];
}
