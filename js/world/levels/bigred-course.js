// Level 10 geometry: the TOZ vacuum-cleaner works at night, four halls folded round a yard, 380 m from goods-in to the quay.
// Night Shift (north) > Press Hall + Long Gallery (east) > Dust Store + Dispatch (south) > Fan Room + Last Shift (east) > the water.
// Every hall is a frame of its own: x across, y above the dust, -z the way to run. Parts: bigred-kit.js. Light and power: bigred-look.js
import * as THREE from 'three';
import { SURF, Pen, Collider, v3 } from '../util.js';
import { section } from '../course.js';
import * as B from './bigred-kit.js';
const PI = Math.PI, V = THREE.Vector3, UP = new V(0, 1, 0);
export const FLOOR = 10;
const ease = t => t * t * (3 - 2 * t), frac = x => ((x % 1) + 1) % 1;
// the presses all count to the same beat: up, wait, down, STAMP. s = 0 low .. 1 high
export const BEAT = 3.2;
export const press = t => { const u = frac(t / BEAT) * BEAT; return u < 1.15 ? ease(u / 1.15) : u < 1.95 ? 1 : u < 2.75 ? 1 - ease((u - 1.95) / 0.8) : 0; };
export const SPIN = 1.0; // robot, rad/s

export function buildBigred() {
  const collider = new Collider(), sections = [], out = { sections, collider, tripCollider: new Collider(), cloths: [], lights: [], ropes: [], bars: [], checkpoints: [], catnip: [], fish: [], props: [], trip: [], birds: [], hops: [], obb: [], gadgets: [], movers: [], gold: [], roofs: [], lamps: [], over: [], belts: section('belts', collider), hang: [], bags: [], fans: [], cones: [], plugs: [], beacons: [], dust: [], glass: [], puffs: [], marks: {} };
  const base = (x, z, yaw) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, FLOOR, z);
  // zone: which plug (0, 1, 2) feeds the lamps and belts here
  const place = (name, m, zone) => { const S = section(name, collider), O = section(name + ' roof', new Collider()); sections.push(S); out.over.push(O); const P = new Pen(S, m, 331 + sections.length * 77); P.out = out; P.zone = zone; P.over = new Pen(O, m, 77 + sections.length * 31); P.over.out = out; P.over.zone = zone; return P; };
  const cp = (P, x, y, z, name, radius = 2.2) => out.checkpoints.push({ pos: P.at(x, y, z), yaw: P.yaw(), radius, name });
  const hop = (P, name, kind, a, b, o = {}) => out.hops.push({ name, kind, a: o.ma ? v3(...a) : P.at(...a), b: o.m ? v3(...b) : P.at(...b), ...o });
  const prop = (P, kind, x, y, z, ry = 0) => out.props.push({ kind, pos: P.at(x, y, z), yaw: P.yaw() + ry, sec: P.w.name });
  const gad = (P, o) => { for (const k of ['pos', 'to', 'a', 'b']) if (o[k]) o[k] = P.at(...o[k]); return out.gadgets.push(o) - 1; };
  const gold = (P, x, y, z) => out.gold.push(P.at(x, y, z));
  const slab = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, -h / 2, 0); for (const k of ['uv', 'normal']) g.deleteAttribute(k); return g; };
  const mover = (name, w, h, d, at, draw) => { const S = section(name, new Collider()); draw(new Pen(S, new THREE.Matrix4(), 9)); out.movers.push({ name, geo: slab(w, h, d), surf: new Uint8Array(12).fill(SURF.METAL), vis: S, at }); return out.movers.at(-1); };

  // ================= 1 NIGHT SHIFT =================
  { const P = place('Night Shift', base(0, 0, 0), 0); B.hall(P, 7, -57, { left: [], right: [[-57, -41]], endA: true });
    B.deck(P, 0, 2.6, -4, 3, 3.6, { lamp: 0.6 }); out.spawn = { pos: P.at(0, 3, 1.0), yaw: P.yaw() }; cp(P, 0, 3, 1.0, 'Night Shift');
    B.belt(P, 0, -4.05, -14, 3, 2.2, 3); hop(P, 'clock in', 'walk', [0, 3, -3.4], [0, 3, -13.0]);
    B.deck(P, 0, -17.7, -22, 3.2, 3.2, { lamp: -18.8 }); hop(P, 'first gap', 'run', [0, 3, -13.75], [0, 3.2, -18.5]);
    const hook = (name, z, y, ph) => { const c = P.at(0, y, z), q0 = new THREE.Quaternion().setFromAxisAngle(UP, P.yaw()), r = new V(1, 0, 0).applyQuaternion(q0); mover(name, 1.7, 0.3, 1.45, (t, p, q) => { q.copy(q0); p.copy(c).addScaledVector(r, 0.95 * Math.sin(t * 1.35 + ph)); }, Q => B.hookRide(Q)); B.hookRail(P, y, z); };
    hook('hook1', -24.8, 3.3, 0.4); hook('hook2', -28.3, 3.45, 2.3);
    hop(P, 'first sleeper', 'jump', [0, 3.2, -21.7], [0, 0, 0], { m: 'hook1', reach: 3.4 }); hop(P, 'second sleeper', 'jump', [0, 0, -0.5], [0, 0, 0.1], { ma: 'hook1', m: 'hook2', reach: 3.3 });
    B.deck(P, 0, -30.9, -42, 3.2, 3.2, { lamp: -31.9 }); hop(P, 'off the hooks', 'jump', [0, 0, -0.5], [0, 3.2, -31.6], { ma: 'hook2', reach: 3.2 });
    B.nozzle(P, 0, 3.2, -34.3, 3.2, 1.7); hop(P, 'under the nozzle', 'slide', [0, 3.2, -32.7], [0, 3.2, -36.2]);
    B.cucumbers(P, 0, 3.2, -37.2, -41.6, 3.2); gad(P, { type: 'cuke', pos: [0.05, 3.2, -40.4], to: [0, 4.6, -46.4], h: 1.0 }); hop(P, 'quality control', 'cuke', [0, 3.2, -38.6], [0, 4.6, -46.4], { g: out.gadgets.length - 1 });
    B.deck(P, 0.55, -45, -53, 4.6, 6.1, { lamp: -46.6, lx: 0 });
    for (const [k, x, yy, z] of [['can', 1.3, 3, -1.2], ['bucket', -1.3, 3, 0.4], ['tin', 1.25, 3.2, -20.6], ['bucket', -1.9, 4.6, -51.8]]) prop(P, k, x, yy, z); }

  // ================= 2 PRESS HALL =================
  let W2; { const P = W2 = place('Press Hall', base(0, -49, -PI / 2), 0); B.hall(P, 8, -34, { left: [], right: [[-8, 8]], endA: true, clearL: [[-8, 8]], blankL: [[-8, 7]], sign: ['TOZ', -1, 0] });
    cp(P, 0, 4.6, -0.6, 'Press Hall');
    [[-5.95, 4.3], [-9.05, 4.9], [-12.15, 5.5]].forEach(([z, y], i) => { const c = P.at(0, y, z), q0 = new THREE.Quaternion().setFromAxisAngle(UP, P.yaw()); mover('press' + i, 2.0, 0.3, 1.9, (t, p, q) => { q.copy(q0); p.copy(c); p.y += 1.4 * press(t - i * 0.85); }, Q => B.pressPlate(Q)); B.pressFrame(P, z, y); });
    hop(P, 'first press', 'jump', [0, 4.6, -3.3], [0, 0, 0.1], { m: 'press0', reach: 3.1 }); hop(P, 'second press', 'jump', [0, 0, -0.6], [0, 0, 0.1], { ma: 'press0', m: 'press1', reach: 3.0 }); hop(P, 'third press', 'jump', [0, 0, -0.6], [0, 0, 0.1], { ma: 'press1', m: 'press2', reach: 3.0 });
    B.deck(P, 0, -14.8, -19, 6.6, 3.2, { lamp: -15.8 }); hop(P, 'off the beat', 'jump', [0, 0, -0.6], [0, 6.6, -15.5], { ma: 'press2', reach: 3.2 });
    const cz = -23.4, R = 2.7, c = P.at(0, 6.6, cz), q0 = new THREE.Quaternion().setFromAxisAngle(UP, P.yaw()), f = new V(0, 0, -1).applyQuaternion(q0), r = new V(1, 0, 0).applyQuaternion(q0);
    for (let i = 0; i < 3; i++) mover('arm' + i, 1.55, 0.2, 1.55, (t, p, q) => { const a = t * SPIN + i * 2 * PI / 3 + 0.4; q.copy(q0); p.copy(c).addScaledVector(f, -Math.cos(a) * R).addScaledVector(r, Math.sin(a) * R); }, Q => B.platter(Q));
    out.robot = { pos: c, yaw: P.yaw(), R, ph: 0.4, spin: SPIN }; B.robotBase(P, 6.6, cz); gold(P, 0, 8.05, cz);
    hop(P, 'robot, please', 'jump', [0, 6.6, -18.7], [0, 0, 0], { m: 'arm0', reach: 2.5 }); hop(P, 'thank you, robot', 'jump', [0, 0, -0.4], [0, 6.6, -28.6], { ma: 'arm0', reach: 2.6 });
    B.deck(P, 0, -27.8, -32, 6.6, 3.4, { lamp: -28.8 });
    for (const [k, x, yy, z] of [['tin', 1.2, 6.6, -17.6], ['can', -1.2, 6.6, -30.6]]) prop(P, k, x, yy, z); }

  // ================= 3 LONG GALLERY: Big Red, first cord =================
  { const P = place('Long Gallery', base(0, -49, -PI / 2), 0), y = 6.4; B.hall(P, -34, -99, { left: [], right: [[-99, -84]], chase: true });
    B.deck(P, 0, -35.9, -49, y, 5, { lamp: -37.2, big: true }); hop(P, 'into the gallery', 'run', [0, 6.6, -31.75], [0, y, -36.8]); cp(P, 0, y, -37.4, 'Long Gallery', 2.6); hop(P, 'wide awake', 'walk', [0, y, -37.4], [0, y, -47.6]);
    out.marks.sheet = P.at(3.1, 0, -34.2);
    B.belt(P, 0, -53, -62, 6.3, 4, 3); hop(P, 'on to the belt', 'run', [0, y, -48.75], [0, 6.3, -53.8]); B.landing(P, 0, 6.3, -54.2, 3);
    B.deck(P, 0, -66, -75, 6.1, 5, { lamp: -67.2, big: true }); hop(P, 'belt speed', 'run', [0, 6.3, -61.7], [0, 6.1, -66.9]);
    B.hurdle(P, 0, 6.1, -71.2, 5); hop(P, 'over the crates', 'run', [0, 6.1, -69.7], [0, 6.1, -72.8]);
    B.belt(P, 0, -79.1, -87, 5.9, 4, 3); hop(P, 'last gallery gap', 'run', [0, 6.1, -74.75], [0, 5.9, -80]); B.landing(P, 0, 5.9, -80.4, 3);
    B.deck(P, 0, -87.05, -95.4, 5.9, 6.4, { lamp: -90.6, big: true }); hop(P, 'to the first plug', 'walk', [0, 5.9, -80.6], [0, 5.9, -91.6]); B.socket(P, 0.42, 5.9, -90.2, 0);
    for (const [k, x, yy, z] of [['tin', 1.9, y, -41], ['bucket', -1.9, y, -45], ['tin', -1.8, 6.1, -73.4]]) prop(P, k, x, yy, z); }

  // ================= 4 DUST STORE =================
  { const P = place('Dust Store', base(91.6, -49, PI), 1); B.hall(P, 7, -47, { left: [], right: [[-5, 7]], endA: true, tall: true, clearL: [[-7, 7]], blankL: [[-6, 7]], sign: ['MIND', -1, 0] });
    cp(P, 0, 5.9, -1.0, 'Dust Store');
    B.bag(P, 0, 4.8, -5.6, 1.5); B.bag(P, 0, 5.6, -8.6, 1.5); B.deck(P, 0, -10.4, -15.6, 6.6, 3.2, { lamp: -11.4 }); hop(P, 'bag to bag', 'bounce', [0, 5.9, -2.85], [0, 6.6, -11.3]);
    B.swingBar(P, 0, 7.6, -17.5, 1.1, 14); B.deck(P, 0, -20.4, -27.2, 6.4, 3.2, { lamp: -21.4 }); hop(P, 'hook swing', 'swing', [0, 6.6, -15.4], [0, 6.4, -21.2]);
    B.cabinet(P, 2.3, 6.4, -23.6, 1.1, 2.0, 1.4); gold(P, 2.3, 8.75, -23.6);
    B.tubePost(P, 0, 6.4, -25.7, [0, 11, -36.4]); gad(P, { type: 'box', pos: [0, 6.4, -25.7], to: [0, 11, -36.4], h: 1.7 }); hop(P, 'express parcel', 'box', [0, 6.4, -23.9], [0, 11, -36.4], { g: out.gadgets.length - 1 });
    B.deck(P, 0, -34.7, -39.2, 11, 3.4, { lamp: -36.2 }); const via = [[0, 11.75, -41.7], [0.25, 11.95, -44.2], [0, 11.8, -46.7]].map(p => gad(P, { type: 'pigeon', pos: p })); hop(P, 'three fat pigeons', 'pigeon', [0, 11, -38.95], [0, 10.8, -49.2], { via });
    for (const [k, x, yy, z] of [['tin', -1.2, 6.6, -14.4], ['ball', -1.2, 6.4, -22.4], ['bucket', 1.3, 11, -37.6]]) prop(P, k, x, yy, z); }

  // ================= 5 DISPATCH: Big Red, second cord =================
  { const P = place('Dispatch', base(91.6, -49, PI), 1), y = 10.8; B.hall(P, -47, -107, { left: [[-107, -92]], right: [], tall: true, chase: true });
    B.deck(P, 0, -48.1, -61, y, 5, { lamp: -49.6, big: true }); cp(P, 0, y, -49.8, 'Dispatch', 2.6); hop(P, 'special delivery', 'walk', [0, y, -49.8], [0, y, -59.6]);
    B.belt(P, 0, -65, -73, 10.6, 4, 3); hop(P, 'dispatch gap', 'run', [0, y, -60.75], [0, 10.6, -65.8]); B.landing(P, 0, 10.6, -66.2, 3);
    B.deck(P, 0, -77.2, -83, 9.7, 5, { lamp: -78.6, big: true }); hop(P, 'mind the drop', 'run', [0, 10.6, -72.7], [0, 9.7, -78.2]);
    B.deck(P, 0, -83, -90, 10.6, 5, { lamp: -84.4, big: true, solid: true }); hop(P, 'up the step', 'jump', [0, 9.7, -81.9], [0, 10.6, -84]);
    B.bag(P, 0, 9.3, -92.7, 1.7); B.deck(P, 0.3, -95, -104, 10.3, 8.2, { lamp: -96.2, lx: 0, big: true }); hop(P, 'one more bag', 'bounce', [0, 10.6, -89.7], [0, 10.3, -96.2]); hop(P, 'to the second plug', 'walk', [0, 10.3, -96.4], [0, 10.3, -100.2]); B.socket(P, 0.42, 10.3, -98.8, 1);
    for (const [k, x, yy, z] of [['tin', 1.9, y, -54], ['tin', -1.9, 10.6, -88]]) prop(P, k, x, yy, z); }

  // ================= 6 FAN ROOM =================
  { const P = place('Fan Room', base(91.6, 51, -PI / 2), 2); B.hall(P, 8, -51, { left: [[-8, 8]], right: [], endA: true, tall: true, clearR: [[-8, 8]], blankR: [[-8, 8]], sign: ['FRAGILE', 1, 0] });
    cp(P, 0, 10.3, -1.4, 'Fan Room');
    B.duct(P, 0, 10.3, -3.7, -10.5); hop(P, 'along the duct', 'balance', [0, 10.3, -3.2], [0, 10.3, -10.9]);
    B.deck(P, 0, -10.4, -13.4, 10.3, 3, {}); B.deck(P, 0, -14.4, -20, 7.7, 3.4, { lamp: -15.2 }); hop(P, 'down a floor', 'drop', [0, 10.3, -13.1], [0, 7.7, -15.3]);
    B.sleeper(P, -2.9, 10.5, -11.9); gold(P, -2.9, 10.85, -11.9);
    B.fan(P, 0, 7.7, -18.3, 1.25); const w = gad(P, { type: 'wind', pos: [0, 7.7, -18.3], r: 1.25, h: 8.6, up: 5.6 }); B.deck(P, 0, -21.4, -25.4, 13.6, 3.2, { lamp: -22.4 }); hop(P, 'mind your fur', 'wind', [0, 7.7, -16.6], [0, 13.6, -22.6], { g: w });
    B.hose(P, v3(0, 13.64, -25.2), v3(0, 9.95, -40.6), 0.45); B.deck(P, 0, -40.6, -46, 9.6, 3.4, { lamp: -42 }); hop(P, 'down the hose', 'grind', [0, 13.6, -25.0], [0, 9.6, -42.0]);
    B.cabinet(P, 0, 9.6, -47.75, 3.4, 2.1, 3.5, { lamp: true }); hop(P, 'up the cabinet', 'climb', [0, 9.6, -45.3], [0, 11.7, -46.8]);
    gad(P, { type: 'cuke', pos: [0, 11.7, -48.5], to: [0, 10.8, -54.6], h: 0.9 }); hop(P, 'the real one again', 'cuke', [0, 11.7, -47.2], [0, 10.8, -54.6], { g: out.gadgets.length - 1 });
    for (const [k, x, yy, z] of [['bucket', 1.3, 7.7, -15.2], ['can', -1.3, 13.6, -24.2], ['tin', 1.3, 9.6, -43.4]]) prop(P, k, x, yy, z); }

  // ================= 7 LAST SHIFT: Big Red, last cord =================
  { const P = place('Last Shift', base(91.6, 51, -PI / 2), 2), y = 10.8; B.hall(P, -51, -123, { left: [], right: [], tall: true, chase: true, door: true });
    B.deck(P, 0, -53.2, -67, y, 5, { lamp: -54.8, big: true }); cp(P, 0, y, -55.4, 'Last Shift', 2.6); hop(P, 'he is behind you', 'walk', [0, y, -55.4], [0, y, -65.6]);
    B.belt(P, 0, -71, -78, 10.6, 4, 3); hop(P, 'last shift gap', 'run', [0, y, -66.75], [0, 10.6, -71.8]); B.landing(P, 0, 10.6, -72.2, 3);
    B.deck(P, 0, -82.1, -88, 10.2, 5, { lamp: -83.4, big: true }); hop(P, 'long way down', 'run', [0, 10.6, -77.7], [0, 10.2, -83]);
    B.swingBar(P, 0, 11.2, -89.9, 1.2, 19, true); B.deck(P, 0, -92.8, -99, 10, 5, { lamp: -94, big: true }); hop(P, 'swing for it', 'swing', [0, 10.2, -87.8], [0, 10, -93.6]);
    B.belt(P, 0, -103, -111, 9.8, 4, 3); hop(P, 'one last gap', 'run', [0, 10, -98.75], [0, 9.8, -103.9]); B.landing(P, 0, 9.8, -104.3, 3);
    B.deck(P, 0, -111.05, -122.6, 9.8, 6, { lamp: -114.6, big: true }); hop(P, 'to the last plug', 'walk', [0, 9.8, -104.4], [0, 9.8, -117.2]); B.socket(P, 0.42, 9.8, -115.8, 2);
    out.door = { P, y: 9.8, z: -123 };
    for (const [k, x, yy, z] of [['tin', 1.9, y, -60], ['bucket', -1.9, 10.2, -86]]) prop(P, k, x, yy, z);
    const Q = place('Quay', base(91.6, 51, -PI / 2), 2); B.quay(Q, 9.8, -122.6, -134); hop(Q, 'breakfast', 'walk', [0, 9.8, -117.6], [0, 9.8, -128.6]); out.goal = { pos: Q.at(0, 9.8, -129.2), radius: 1.3 }; }
  return out;
}
