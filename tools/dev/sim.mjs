// The real cat (player + rig + collider) without graphics, for fast tests in node. import { makeSim } from './sim.mjs'
import * as THREE from 'three'; import fs from 'fs';
globalThis.performance ??= { now: () => Date.now() };
const { Collider } = await import('../../js/collide.js'), { Player } = await import('../../js/player.js'), { CatRig } = await import('../../js/catrig.js'), { createGadgets } = await import('../../js/play/gadgets.js');
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 1; export const srand = s => { seed = s >>> 0 || 1; }; export const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
Math.random = rnd;
export async function makeSim(level = 'golden', { city = true } = {}) {
  let lv, course, b; if (level === 'gym') { const g = (await import('./gym.js')).gym(); const c = new THREE.BufferGeometry(); c.setAttribute('position', g.geo.attributes.position); c.setIndex(g.geo.index); b = { geometry: c, surf: g.sf }; course = g; }
  else { const { loadLevel } = await import('../../js/world/levels.js'); lv = await loadLevel(level); course = lv.build('high'); if (city && lv.city) lv.city(course, 'high'); b = course.collider.build(); }
  const col = new Collider(b.geometry, b.surf); for (const m of course.movers || []) col.addMover(m); col.setTime(0); const data = JSON.parse(fs.readFileSync(new URL('../../assets/cat.json', import.meta.url)));
  const model = { data, index: Object.fromEntries(data.bones.map((q, i) => [q.name, i])), skel: { boneMatrices: new Float32Array(data.bones.length * 16) }, eyeU: { uPupil: { value: 0 } }, uniforms: { uWind: { value: V() }, uRuffle: { value: 0 } }, basePupil: .3, blink() { }, look() { }, apply() { } };
  const cloths = (course.cloths || []).filter(() => false);
  const rig = new CatRig(model, (o, d, f) => col.ray(o, d, f)), world = { ropes: course.ropes, bars: course.bars || [], cloths }, P = new Player(world, col, rig, { speed: 1, jump: 1 });
  if (!process.env.NOGUIDE) P.hops = course.hops; P.guideK = +(process.env.GUIDEK ?? lv?.help ?? 1); P.gadgets = createGadgets({ course, player: P, col }); const wind = V(), sim = { lv, course, col, rig, P, t: 0, step(I, dt = 1 / 60) { const w = I.wish || V(); P.update(dt, { jump: false, jumpHit: false, sprint: false, stand: false, ...I, wish: w }); rig.swipe = P.swipe; rig.swipeSide = P.sSide; rig.update(dt, P.rigInput(I.look || P.F(), P.trip, wind)); sim.t += dt; sim.rec?.push(dt, sim.t, P); } };
  if (process.env.GHOST) { const { createGhost } = await import('../../js/play/ghost.js'); sim.rec = createGhost({ scene: null, saved: null }); process.on('exit', () => fs.writeFileSync(process.env.GHOST, JSON.stringify({ level: level.replace(/\d$/, ''), map: +level.match(/\d$/)?.[0] || 0, t: sim.t, track: sim.rec.save() }))); }   // GHOST=file: what the game itself would have recorded of this run
  // ---- what is wrong with the picture right now?
  const seg = (a, b, pad = 0) => { const d = V().copy(b).sub(a), L = d.length(); if (L < 1e-4) return null; const h = col.ray(a, d, L + pad); return h ? L + pad - h.distance : null; };
  sim.audit = () => { const T = rig.T, out = { float: 0, body: 0, legs: 0, tail: 0, gap: 0 }, N = V(0, 1, 0).applyQuaternion(P.q); const q = n => T[n].p;
    if (P.mode === 'ground' && P.upright < .1) for (const l of rig.legs) { if (l.swinging || !l.tip) continue; const h = col.ray(V().copy(l.tip).addScaledVector(N, .05), V().copy(N).negate(), .30), g = h ? h.distance - .05 : .25; if (g > .040) { out.float++; out.gap = Math.max(out.gap, g); } }
    const nose = V(0, -.012, -.078).applyQuaternion(T.head.q).add(q('head')), mid = V().copy(q('spine2')); let m = 0; for (const [a, c, nm] of [[mid, q('chest'), 'chest'], [q('chest'), q('neck2'), 'neck'], [q('neck2'), q('head'), 'head'], [q('head'), nose, 'nose'], [mid, q('root'), 'back'], [q('root'), q('tail0'), 'rump']]) { const s = seg(a, c); if (s !== null && s > m) { m = s; out.part = nm; } } out.body = m;
    for (const l of rig.legs) { const [a, b2, c] = l.nm; for (const [x, y] of [[a, b2], [b2, c]]) { const s = seg(q(x), q(y)); if (s !== null && s > .01) out.legs = Math.max(out.legs, s); } }
    let pr = q('tail0'); for (let i = 2; i <= 10; i += 2) { const c = rig.tail[i].p, s = seg(pr, c); if (s !== null && s > .015) { out.tail = Math.max(out.tail, s); break; } pr = c; } return out; };
  return sim;
}
