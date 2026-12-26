// One big landmark per level, all modelled with Hyper3D Rodin Gen-2.5 (packed by tools/pack_relic.mjs, places found with tools/dev/place.mjs).
// The solid part goes into the level when it is built, the picture loads in the background.
import * as THREE from 'three';
import { SURF } from './util.js';
import { HULLS } from './landmark-hulls.js';
import { loadRelic } from './relic-model.js';
// at: the foot of it, yaw 0 looks towards -z, h: height in metres, far: seen from anywhere, always sharp, never dissolves in a trip. bob: floats
export const PLACES = {
  golden: { shape: 'fountain', at: [27.44, 20.7, -138.76], yaw: -2.43, h: 1.75 },
  domes: { shape: 'gull', at: [-126.8, 13.9, -199.38], yaw: -.35, h: 2.8 },
  market: { shape: 'spice', at: [-1.68, 15.6, -83.95], yaw: -2.82, h: 1.9 },
  tower: { shape: 'scope', at: [51.58, 22.6, -161.55], yaw: 2.77, h: 1.6 },
  harbour: { shape: 'boat', at: [86.79, -.6, -264.43], yaw: 1.4, h: 4.4, bob: .05 },
  night: { shape: 'teller', at: [52.12, 19.7, -97.21], yaw: -2.48, h: 2.2, glow: .25 },
  snow: { shape: 'snowcat', at: [-49.61, 58.36, -216.12], yaw: 2.57, h: 2.4 },
  tram: { shape: 'lucky', at: [-2.61, 15.2, -90.47], yaw: 1.96, h: 3, glow: .35 },
  balloons: { shape: 'rockcat', at: [-88, 8, -178], yaw: -2.05, h: 46, far: true, air: true },
  dream: { shape: 'moon', at: [5.3, 28.5, -234.7], yaw: 1.2, h: 17, far: true, air: true, bob: .5, glow: .5 },
  bigred: { shape: 'king', at: [93.85, 20.3, 47.45], yaw: 1.1, h: 3.4, glow: .8 },
};
// slices with ten sides each: enough to stand on a head or a plinth
export function solid(course, id) {
  const p = PLACES[id]; if (!p || p.air || !course.collider) return course; const c = course.collider, s = Math.sin(p.yaw), k = Math.cos(p.yaw), at = (x, y, z) => c.v(p.at[0] + (x * k + z * s) * p.h, p.at[1] + y * p.h, p.at[2] + (z * k - x * s) * p.h), F = p.shape === 'spice' || p.shape === 'boat' || p.shape === 'teller' ? SURF.WOOD : p.shape === 'king' || p.shape === 'lucky' || p.shape === 'scope' ? SURF.METAL : SURF.STONE;
  for (const [y0, y1, o] of HULLS[p.shape]) { const n = o.length / 2, lo = [], hi = []; for (let i = 0; i < n; i++) { lo.push(at(o[i * 2], y0, o[i * 2 + 1])); hi.push(at(o[i * 2], y1, o[i * 2 + 1])); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; c.tri(lo[i], hi[i], hi[j], F); c.tri(lo[i], hi[j], lo[j], F); } for (let i = 1; i < n - 1; i++) { c.tri(hi[0], hi[i + 1], hi[i], F); c.tri(lo[0], lo[i], lo[i + 1], F); } }
  return course;
}
export function createLandmark({ id, trip, quality }) {
  const p = PLACES[id]; if (!p) return null; const root = new THREE.Group(), lo = quality === 'low'; root.name = 'landmark'; root.position.fromArray(p.at); root.rotation.y = p.yaw; root.scale.setScalar(p.h);
  const ready = loadRelic(p.shape, { lo, glow: p.glow || 0 }).then(g => { g.traverse(q => { if (!q.isMesh) return; q.castShadow = !p.far && !lo; q.receiveShadow = !p.far; const m = q.material; trip.patch?.(m); if (p.far) { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = .25;'); }; } /* see `solid` in fx/post.js */ m.needsUpdate = true; }); root.add(g); }).catch(e => console.warn('landmark', e));
  return { group: root, ready, update(time) { if (p.bob) { root.position.y = p.at[1] + p.bob * Math.sin(time * .55); root.rotation.z = .02 * Math.sin(time * .43); } } };
}
