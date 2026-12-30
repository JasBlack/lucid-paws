// Level 1: Istanbul rooftops at golden hour.
import * as THREE from 'three';
import { buildCourse, SUN, shoreDist } from '../course.js';
import { buildCity } from '../backdrop.js';
import { SPOTS } from '../statue.js';
import { warm, ROOF } from './golden-warm.js'; import { dreams } from './golden-dream.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z); export const SPIRAL = ['onto the tower scaffold', 'spiral 1', 'spiral hop 2', 'spiral 2', 'spiral hop 3', 'spiral 3', 'spiral hop 4', 'spiral 4', 'spiral hop 5', 'spiral 5', 'spiral hop 6', 'spiral 6', 'spiral hop 7', 'spiral 7', 'spiral hop 8', 'over the railing gap'];
// the tower has stairs all the way round. Nobody has time for that: there is a cardboard box
// one long street of roofs, two levels: this one runs to the roof behind the mosque, tower.js goes on from the courtyard
export const cut = (c, first, last) => { const H = c.hops, i0 = first ? H.findIndex(h => h.name === first) : 0, i1 = last ? H.findIndex(h => h.name === last) : H.length - 1, at = p => { let b = 1e9, k = 0; H.forEach((h, i) => { const d = Math.min(h.a.distanceToSquared(p), h.b.distanceToSquared(p)); if (d < b) { b = d; k = i; } }); return k; }, keep = p => { const k = at(p); return k >= i0 && k <= i1; };
  c.fish = c.fish.filter(f => keep(f.pos)); c.gold = (c.gold || []).filter(keep); c.catnip = c.catnip.filter(f => keep(f.pos)); c.gadgets = (c.gadgets || []).filter(g => keep(g.pos || g.a)); c.checkpoints = c.checkpoints.filter(f => keep(f.pos)); c.hops = H.slice(i0, i1 + 1); return c; };
export const build = q => { const c = buildCourse(q); c.gadgets = [{ type: 'strip', a: V(87, 22.6, -177.25), b: V(89.8, 22.6, -178.35), w: .7 }, { type: 'box', pos: V(115, 21.2, -186.3), to: V(121, 32.4, -182.5), h: 2.4 }];
  c.gold = [V(1.1, 26.35, -62.9), V(10.1, 22.05, -104.5), V(84, 24.95, -176.3)]; c.hops.push({ name: 'special delivery', kind: 'box', a: V(113.6, 21.2, -186.6), b: V(121, 32.4, -182.5) }); return c; };
const first = q => { const c = cut(build(q), null, 'to the scaffold roof'); c.gold.push(V(34.2, 23.5, -143.4)); c.goal = { pos: V(52.9, 22.6, -160.2), radius: 1 }; c.catnip = c.catnip.filter(n => n.pos.z < -110 && n.pos.z > -130); c.checkpoints = c.checkpoints.filter(k => k.name !== 'Scaffold Lane'); return c; };
export const golden = {
  id: 'golden', name: 'Painted Roofs', alt: ['out of the attic', 'AC right 1', 'AC right 2', 'over the lip right', 'loft swing', 'stack in', 'stack out', 'first awning', 'awning 2', 'awning 3', 'awning 4', 'into the courtyard'], tag: 'Beat Haydut to the bowl over the mosque', nipAt: 'Blue Courtyard', build: first, city: buildCity, water: true, landAt: shoreDist, ferries: true, statue: SPOTS,
  grade: { exposure: 1.12, bloom: .2, bloomThreshold: 1.2, shafts: .3, haze: .035, saturation: 1.4, contrast: 1.3, vignette: .2, sunColor: [1, .66, .86], shadowTint: [.90, .96, 1.14], highlightTint: [1.02, 1, 1.0] },
  sun: { dir: SUN, color: [1, 0.86, 0.82], intensity: 4.8 }, sky: { day: { haze: [.80, .50, .92], glow: [2.2, .86, 1.15], hazeK: .42, zenith: [.42, .74, 1.55], cloud: [1.15, .74, .92], disc: [1, .78, .72], ground: [.40, .33, .44] } }, fog: [0.80, 0.68, 0.95, 0.00045],
  ambient: [[.86, .90, 1.12], [.56, .50, .66]], paint: { CLAY: [.74, .40, .56, .5], ROOF: [.80, .42, .60, .5], WOOD: [.70, .92, 1.40, .75], STONE: [.92, .98, 1.12, .85], PAVE: [.42, 1.32, 1.36, .9], CONCRETE: [1.02, 1.04, 1.14, .8], LEAD: [.42, 1.05, 1.02, .7], STREET: [.8, .85, 1.1, .7], PLASTER: [.97, 1, 1.07, .85], BRICKED: [.97, 1, 1.07, .75], FACADE: [.97, 1, 1.06, .5], FACADE2: [.97, 1, 1.06, .5], FACADE3: [.97, 1, 1.06, .5], BRICK: [1, .62, .82, .45], RUBBLE: [.9, .95, 1.1, .6], FELT: [.80, .72, 1.30, .8], RUST: [.8, .85, 1.05, .4] }, env: 1,
  bake: { hgt: [-22, -236, 176, 256], near: [60, 18, -100, 128], far: [40, 10, -90, 330] },
  medals: { time: 90, flow: 9000 },
  play: [{ type: 'dot', from: 'plank', to: 'broken ridge' }, { type: 'thief', from: 'under the duct', to: 'off the mosque', name: 'Haydut' }],
};
// tower.js builds on the plain description above; level 1 itself adds the warm houses, fired-clay tiles and a warmer sun
// The catnip here opens roads (golden-dream.js), so the old stepping stones in the air and the old basket go
const awake = c => { c.trip = []; c.fish = c.fish.filter(f => !f.tripOnly); c.dreams = dreams(c); c.catnip = c.dreams.map(d => ({ pos: d.nip.clone(), yaw: Math.PI / 2, hook: .82, r: 1.35 })); return c; };
export default { ...golden, build: q => warm(awake(first(q))), sun: { ...golden.sun, color: [1, .80, .56], intensity: 5 },
  paint: { ...golden.paint, ROOF, BRICK: [1.05, .62, .44, .5], PAVE: [2.05, .78, .40, 1], WOOD: [1.10, 1.02, .52, .85], STREET: [1.05, .92, .78, .7], FELT: [1.55, .80, .46, .9], STONE: [1.10, 1, .86, .8], CONCRETE: [1.12, 1.03, .88, .8], PLASTER: [1.07, 1, .90, .8] },
  sky: { day: { haze: [1.30, .80, .46], glow: [2.8, 1.45, .45], hazeK: .34, zenith: [.26, .98, 1.62], cloud: [1.30, 1.02, .76], disc: [1, .84, .52], ground: [.52, .38, .24] } }, fog: [1.04, .76, .50, .00036], ambient: [[1.0, .94, .88], [.70, .54, .40]],
  grade: { ...golden.grade, saturation: 1.52, sunColor: [1, .82, .52], shadowTint: [.95, .98, 1.06], highlightTint: [1.04, 1.0, .92] } };
