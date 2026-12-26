// One big landmark per level, all modelled with Hyper3D Rodin Gen-2.5 (packed by tools/pack_relic.mjs, places found with tools/dev/place.mjs).
// The solid part goes into the level when it is built, the picture loads in the background.
import * as THREE from 'three';
import { SURF } from './util.js';
import { HULLS } from './landmark-hulls.js';
import { loadRelic, live } from './relic-model.js';
// at: the foot of it, yaw 0 looks towards -z, h: height in metres, far: seen from anywhere, always sharp, never dissolves in a trip. bob: floats
export const PLACES = {
  golden: { shape: 'fountain', at: [27.44, 20.7, -138.76], yaw: -2.43, h: 1.75 },
  domes: { shape: 'gull', at: [-126.8, 13.9, -199.38], yaw: -.35, h: 2.8 },
  market: { shape: 'spice', at: [-1.68, 15.6, -83.95], yaw: -2.82, h: 1.9, glow: .4 },
  tower: { shape: 'scope', at: [51.58, 22.6, -161.55], yaw: 2.77, h: 1.6 },
  harbour: { shape: 'boat', at: [86.79, -.6, -264.43], yaw: 1.4, h: 4.4, bob: .05, glow: .2 },
  night: { shape: 'teller', at: [52.12, 19.7, -97.21], yaw: -2.48, h: 2.2, glow: .25 },
  snow: { shape: 'snowcat', at: [-49.61, 58.36, -216.12], yaw: 2.57, h: 2.4 },
  tram: { shape: 'lucky', at: [-2.61, 15.2, -90.47], yaw: 1.96, h: 3, glow: .35 },
  balloons: { shape: 'rockcat', at: [-88, 8, -178], yaw: -2.05, h: 46, far: true, air: true },
  dream: { shape: 'moon', at: [5.3, 28.5, -234.7], yaw: 1.2, h: 17, far: true, air: true, bob: .5, glow: .5 },
  bigred: { shape: 'king', at: [93.85, 20.3, 47.45], yaw: 1.1, h: 3.4, glow: .8 },
};
// The neighbours: smaller, met on the way. path: swims round an ellipse [cx, cz, rx, rz, seconds, y, rise and fall]
export const NEIGHBOURS = {
  golden: [{ shape: 'dog', at: [1.25, 22, -4.42], yaw: 2.04, h: 1.15 }],
  domes: [{ shape: 'stork', at: [-25.83, 14.1, -204.03], yaw: -2.67, h: 1.5 }, { shape: 'bather', at: [-101.57, 16.1, -203.79], yaw: -2.63, h: 1.05 }],
  market: [{ shape: 'octopus', at: [64.67, 14.2, -85.82], yaw: 1.98, h: 1.05, glow: .4 }],
  harbour: [{ shape: 'pelican', at: [6.45, 6.1, -249.76], yaw: 3.13, h: 1.25 }],
  tower: [{ shape: 'whale', path: [95, -315, 135, 50, 110, 21, 9], h: 58, far: true, air: true, glow: .45 }],
  night: [{ shape: 'crows', at: [54.39, 21.4, -81.63], yaw: -1.56, h: 1.5, glow: .25 }],
  tram: [{ shape: 'waiter', at: [-3.33, 15.2, -26.21], yaw: 1.76, h: 1.4, glow: .25 }],
  balloons: [{ shape: 'camel', at: [-65.02, 60.15, -246.09], yaw: 2.66, h: 1.05 }],
  dream: [{ shape: 'sphinx', at: [-25.5, 31.2, -230], yaw: -2.2, h: 10, far: true, air: true, bob: .35, glow: .35 }, { shape: 'koi', at: [-14.8, 33, -254], yaw: -1.6, h: 10, far: true, air: true, bob: .6, glow: .4 }],
  bigred: [{ shape: 'dust', at: [-1.15, 14.6, -48.16], yaw: -2.59, h: 1.3, glow: .5 }],
};
const WOOD = new Set(['spice', 'boat', 'teller', 'octopus', 'crows', 'waiter', 'pelican', 'stork']), METAL = new Set(['king', 'lucky', 'scope', 'bather']), all = id => [PLACES[id], ...(NEIGHBOURS[id] || [])].filter(Boolean);
// slices with ten sides each: enough to stand on a head or a plinth
export function solid(course, id) {
  const c = course.collider; if (!c) return course;
  for (const p of all(id)) { if (p.air) continue; const s = Math.sin(p.yaw), k = Math.cos(p.yaw), at = (x, y, z) => c.v(p.at[0] + (x * k + z * s) * p.h, p.at[1] + y * p.h, p.at[2] + (z * k - x * s) * p.h), F = WOOD.has(p.shape) ? SURF.WOOD : METAL.has(p.shape) ? SURF.METAL : SURF.STONE;
    for (const [y0, y1, o] of HULLS[p.shape]) { const n = o.length / 2, lo = [], hi = []; for (let i = 0; i < n; i++) { lo.push(at(o[i * 2], y0, o[i * 2 + 1])); hi.push(at(o[i * 2], y1, o[i * 2 + 1])); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; c.tri(lo[i], hi[i], hi[j], F); c.tri(lo[i], hi[j], lo[j], F); } for (let i = 1; i < n - 1; i++) { c.tri(hi[0], hi[i + 1], hi[i], F); c.tri(lo[0], lo[i], lo[i + 1], F); } } }
  return course;
}
export function createLandmark({ id, trip, quality }) {
  const list = all(id), group = new THREE.Group(), lo = quality === 'low'; group.name = 'landmarks'; if (!list.length) return null;
  const items = list.map(p => { const root = new THREE.Group(); root.name = 'landmark-' + p.shape; if (p.at) root.position.fromArray(p.at); root.rotation.y = p.yaw || 0; root.scale.setScalar(p.h); group.add(root);
    const ready = loadRelic(p.shape, { lo: lo && !p.far, glow: p.glow || 0 }).then(g => { g.traverse(q => { if (!q.isMesh) return; q.castShadow = !p.far && !lo; q.receiveShadow = !p.far; const m = q.material; trip.patch?.(m); if (p.far) { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = .25;'); }; } /* see `solid` in fx/post.js */ m.needsUpdate = true; }); root.add(g); }).catch(e => console.warn('landmark', p.shape, e)); return { p, root, ready }; });
  return { group, items, ready: Promise.all(items.map(i => i.ready)), update(time, eye) { live(time); for (const { p, root } of items) {
    if (!p.far && eye) root.visible = eye.distanceTo(root.position) < 60 * p.h; if (p.bob) { root.position.y = p.at[1] + p.bob * Math.sin(time * .55); root.rotation.z = .02 * Math.sin(time * .43); }
    if (p.path) { const [cx, cz, rx, rz, T, y, up] = p.path, a = time / T * Math.PI * 2 + 3.6, w = Math.cos(a * 3); root.position.set(cx + Math.cos(a) * rx, y + up * Math.sin(a * 3), cz + Math.sin(a) * rz); const dx = -Math.sin(a) * rx, dz = Math.cos(a) * rz, L = Math.hypot(dx, dz); root.rotation.set(Math.atan2(up * 3 * w, L), Math.atan2(-dx, -dz), 0, 'YXZ'); } } } };
}
