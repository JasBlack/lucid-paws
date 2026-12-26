// Level 3 geometry: inside the covered bazaar, on top of the stalls. Four streets and halls folded round a square:
// Carpet Street (north), Dyers' Court, Lamp Street (east), Spice Street (south) and the Great Hall with its wheel lamps.
import * as THREE from 'three';
import { L, SURF, Pen, Collider, v3 } from '../util.js';
import { section } from '../course.js';
import * as K from '../kit.js';
import * as B from './market-kit.js';
const PI = Math.PI;
export const FLOOR = 10, SUN = v3(0.42, 0.80, -0.36).normalize();

// the red carpet: eight strips that lie down one after the other behind a fat roll. s = seconds into the cycle
export const ROAD = { n: 8, len: 11, y: 5.2, z0: -46.5, period: 11, phase: 3.0, roll: 1.5, stay: 7.6, back: 1.4 };
export const roadAt = t => { const R = ROAD, s = ((t + R.phase) % R.period + R.period) % R.period; return s < R.roll ? s / R.roll : s < R.roll + R.stay ? 1 : s < R.roll + R.stay + R.back ? 1 - (s - R.roll - R.stay) / R.back : 0; };

// how far strip i hangs below its place: out of the way before the roll has passed, and it falls away under a cat that dawdles
const roadDrop = (t, i) => { const R = ROAD, k = (i + 0.35) / R.n, s = ((t + R.phase) % R.period + R.period) % R.period, a = R.roll * k, b = R.roll + R.stay + R.back * (1 - k); return s < a ? 60 : s < b ? 0 : Math.min(60, 7 * (s - b) ** 2); };

export function buildMarket() {
  const collider = new Collider(), sections = [], F = {}, out = { sections, frames: F, collider, tripCollider: new Collider(), cloths: [], lights: [], ropes: [], bars: [], checkpoints: [], catnip: [], fish: [], props: [], trip: [], birds: [], hops: [], obb: [], gadgets: [], movers: [], gold: [], lamps: [], globes: [], steam: [], roofs: [], shafts: [], vis: [] };
  const base = (x, z, yaw) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, FLOOR, z);
  const place = (name, m) => { const S = section(name, collider); sections.push(S); const P = new Pen(S, m, 331 + sections.length * 77); P.out = out; F[name] = P; S.pen = P; return P; };
  const cp = (P, x, y, z, name, radius = 1.9, dy = 0) => out.checkpoints.push({ pos: P.at(x, y, z), yaw: P.yaw() + dy, radius, name });
  const fish = (P, ...l) => { for (const [x, y, z] of l) out.fish.push({ pos: P.at(x, y + 0.2, z) }); };
  // sardines along a jump: n of them on the arc from a to b, h above the higher end
  const arc = (P, a, b, h, n) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = a[1] + (b[1] - a[1]) * t + 4 * t * (1 - t) * h; fish(P, [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]); } };
  const hop = (P, name, kind, a, b, o = {}) => out.hops.push({ name, kind, a: o.ma ? v3(...a) : P.at(...a), b: o.m ? v3(...b) : (o.Q || P).at(...b), m: o.m, ma: o.ma, reach: o.reach, g: o.g });
  const prop = (P, kind, x, y, z, ry = 0) => out.props.push({ kind, pos: P.at(x, y, z), yaw: P.yaw() + ry, sec: P.w.name });
  const gad = (P, o) => { out.gadgets.push({ ...o, ...(o.pos ? { pos: P.at(...o.pos) } : {}), ...(o.to ? { to: P.at(...o.to) } : {}) }); return out.gadgets.length - 1; };
  const gold = (P, x, y, z) => out.gold.push(P.at(x, y, z));
  const NORTH = base(0, 0, 0);

  // ================= 1 CARPET STREET =================
  { const P = place('Carpet Street', NORTH), y = 3; B.street(P, 5, -46.5, { kind: 'carpet' });
    B.deck(P, 0, 2.6, -3.6, y, 3.2, { style: 0 }); out.spawn = { pos: P.at(0, y, 1.0), yaw: P.yaw() }; cp(P, 0, y, 1.0, 'Carpet Street');
    B.roll(P, v3(0, y + 0.05, -3.5), v3(0, y + 0.05, -8.8), 0.2, 0); hop(P, 'along the roll', 'walk', [0, y, -3.2], [0, y + 0.05, -8.3]); fish(P, [0, y + 0.05, -4.4], [0, y + 0.05, -5.8], [0, y + 0.05, -7.2]);
    B.deck(P, 0, -12.8, -17.2, y, 3.0, { style: 1 }); hop(P, 'off the roll', 'run', [0, y + 0.05, -8.6], [0, y, -13.5]); arc(P, [0, y, -8.8], [0, y, -12.9], 0.8, 2);
    B.stretch(P, 0, 2.45, -19.4, 2.4, 2.3); B.deck(P, 0, -21.5, -31.6, 3.4, 3.2, { style: 2 }); hop(P, 'stretched carpet', 'bounce', [0, y, -17.0], [0, 3.4, -22.1]); arc(P, [0, 2.5, -19.5], [0, 3.4, -21.7], 0.9, 3);
    B.pile(P, 0, 3.4, -27.2, 3.2, 1.1, 0.23); hop(P, 'under the pile', 'slide', [0, 3.4, -26.0], [0, 3.4, -28.4]); fish(P, [0, 3.35, -27.2]);
    B.deck(P, 0, -31.6, -36.3, 5.5, 3.2, { style: 0, tall: true }); hop(P, 'woollen wall', 'climb', [0, 3.4, -30.9], [0, 5.5, -32.3]); fish(P, [0, 4.4, -31.2], [0, 5.5, -33.2]);
    B.lampBar(P, 0, 6.45, -38.1, 1.1); B.deck(P, 0, -41.2, -46.5, 5.2, 3.4, { style: 3 }); hop(P, 'lamp chain swing', 'swing', [0, 5.5, -36.1], [0, 5.2, -41.9]); arc(P, [0, 5.8, -38.6], [0, 5.2, -41.6], 0.6, 3);
    gold(P, 0.75, 4.35, -20.1); for (const [k, x, yy, z] of [['tea', 0.9, y, -1.4], ['teapot', 1.1, y, -14.6], ['basket', -1.0, 3.4, -24.6], ['ball', -1.0, 5.5, -34.6], ['tin', 1.25, 5.2, -43.2]]) prop(P, k, x, yy, z); }

  // ================= 2 THE CROSSING and the red carpet =================
  { const P = place('Crossing', NORTH), R = ROAD, s = R.len / R.n; B.crossing(P, -46.5, -57.5);
    const g = new THREE.BoxGeometry(2.0, 0.08, s + 0.01); g.translate(0, -0.04, 0); for (const k of ['uv', 'normal']) g.deleteAttribute(k); const a = P.at(0, R.y, R.z0);
    for (let i = 0; i < R.n; i++) out.movers.push({ name: 'road' + i, geo: g, surf: new Uint8Array(12).fill(SURF.WOOD), vis: new THREE.Object3D(), at: (t, p, q) => { q.identity(); p.set(a.x, a.y - roadDrop(t, i), a.z - (i + 0.5) * s); } });
    hop(P, 'down the red carpet', 'run', [0, 5.2, -45.9], [0, 0, 0.2], { m: 'road7', reach: 13 }); fish(P, ...[0, 1, 2, 3, 4, 5].map(i => [0, 5.2, -47.6 - i * 1.7])); }

  // ================= 3 DYERS' COURT =================
  { const P = place("Dyers' Court", NORTH); B.court(P, -57.5, -89.2, -13, 9);
    B.deck(P, 0, -57.5, -61.0, 5.2, 4.0, { style: 1, court: true }); cp(P, 0, 5.2, -58.8, "Dyers' Court");
    const lift = (name, x, y, z, amp) => { const c = P.at(x, y, z), V = section(name, new Collider()), Q = new Pen(V, new THREE.Matrix4(), 9); B.liftVis(Q, 1.8); const g = new THREE.BoxGeometry(1.8, 0.14, 1.8); g.translate(0, -0.07, 0); for (const k of ['uv', 'normal']) g.deleteAttribute(k); out.movers.push({ name, geo: g, surf: new Uint8Array(12).fill(SURF.WOOD), vis: V, at: (t, p, q) => { q.identity(); p.set(c.x, c.y + amp * Math.sin(t * 2 * PI / 5 + 0.6), c.z); } }); };
    lift('lift1', 0, 5.3, -63.7, 0.5); lift('lift2', 0, 5.75, -67.5, -0.5); B.pulleys(P, -63.7, -67.5, 5.5);
    hop(P, 'first pulley', 'jump', [0, 5.2, -60.8], [0, 0, 0], { m: 'lift1', reach: 3.6 }); hop(P, 'second pulley', 'jump', [0, 0, -0.65], [0, 0, 0.2], { ma: 'lift1', m: 'lift2', reach: 3.6 });
    B.deck(P, 0, -70.4, -75.2, 6.0, 3.0, { style: 2, court: true }); hop(P, 'drying loft', 'jump', [0, 0, -0.65], [0, 6.0, -71.1], { ma: 'lift2', reach: 3.6 });
    B.stretch(P, 0, 4.9, -77.5, 2.5, 2.4, 1); B.stretch(P, 0, 5.15, -80.3, 2.5, 2.2, 1); B.deck(P, 0.6, -81.8, -86.6, 5.6, 6.8, { style: 3, court: true }); hop(P, 'double bounce', 'bounce', [0, 6.0, -75.0], [0, 5.6, -82.5]);
    arc(P, [0, 5.4, -61.2], [0, 5.5, -63.4], 0.7, 2); arc(P, [0, 5.6, -65.0], [0, 6, -67.4], 0.7, 2); arc(P, [0, 5.1, -77.6], [0, 5.3, -80.4], 1.3, 3); arc(P, [0, 5.3, -80.8], [0, 5.6, -82.9], 0.9, 2);
    for (const [k, x, yy, z] of [['bucket', 1.5, 5.2, -58.4], ['bucket', 1.1, 6.0, -74.2]]) prop(P, k, x, yy, z); }

  // ================= 4 LAMP STREET: the thief's line =================
  { const P = place('Lamp Street', base(0, -84.6, -PI / 2)); B.street(P, -9, -58.8, { kind: 'lamp' }); let y = 5.6; cp(P, 0, y, -1.2, 'Lamp Street', 1.9);
    B.deck(P, 0, -8.2, -12.4, 5.2, 3.0, { style: 0 }); hop(P, 'lamp leap', 'run', [0, y, -3.9], [0, 5.2, -8.9]); arc(P, [0, y, -4.1], [0, 5.2, -8.4], 0.8, 2);
    B.deck(P, 0, -16.6, -24.2, 5.0, 3.0, { style: 1 }); hop(P, 'second stall', 'run', [0, 5.2, -12.2], [0, 5.0, -17.3]); arc(P, [0, 5.2, -12.5], [0, 5, -16.8], 0.8, 2); B.lampRack(P, 0, 5.0, -20.6, 3.0, 0.23); hop(P, 'under the lamp rack', 'slide', [0, 5.0, -19.5], [0, 5.0, -21.8]);
    B.deck(P, 0, -28.3, -31.4, 4.8, 3.0, { style: 2 }); hop(P, 'lamp gap', 'run', [0, 5.0, -24.0], [0, 4.8, -28.9]); arc(P, [0, 5, -24.4], [0, 4.8, -28.4], 0.8, 2);
    B.beam(P, 0, 4.8, -31.4, -36.4); B.deck(P, 0, -36.4, -39.8, 4.8, 3.0, { style: 3 }); hop(P, 'silver beam', 'balance', [0, 4.8, -31.0], [0, 4.8, -36.9]); fish(P, [0, 4.8, -32.6], [0, 4.8, -34.0], [0, 4.8, -35.4]);
    B.deck(P, 0, -43.9, -47.3, 4.6, 3.0, { style: 0 }); hop(P, 'silver gap', 'run', [0, 4.8, -39.6], [0, 4.6, -44.6]); arc(P, [0, 4.8, -40], [0, 4.6, -44], 0.8, 2);
    B.lampBar(P, 0, 5.55, -49.2, 1.1); B.deck(P, 0, -52.2, -55.8, 4.4, 3.0, { style: 1 }); hop(P, 'big lamp swing', 'swing', [0, 4.6, -47.1], [0, 4.4, -52.9]); arc(P, [0, 5, -49.8], [0, 4.4, -52.6], 0.5, 2);
    B.deck(P, 0, -60, -66, 4.2, 4.2, { style: 2, corner: true }); B.corner(P, -4.4, 4.4, -58.8, -67.6, 9.5); hop(P, 'last lamp', 'run', [0, 4.4, -55.6], [0, 4.2, -60.7]); arc(P, [0, 4.4, -56], [0, 4.2, -60.2], 0.8, 2);
    B.perch(P, 2.5, 5.0, -33.9); gold(P, 2.5, 5.75, -33.9); for (const [k, x, yy, z] of [['can', -1.1, 5.2, -11.2], ['bottle', 1.0, 4.8, -30.4], ['teapot', -1.0, 4.6, -46.0]]) prop(P, k, x, yy, z); }

  // ================= 5 SPICE STREET =================
  { const P = place('Spice Street', base(63, -84.6, PI)); B.street(P, -2.2, -41.5, { kind: 'spice' }); cp(P, 0, 4.2, -0.2, 'Spice Street', 1.9);
    B.deck(P, 0, -6.1, -11.0, 4.4, 3.2, { style: 0 }); B.vegetables(P, 4.4, -6.1, -11.0); hop(P, 'greengrocer', 'run', [0, 4.2, -1.8], [0, 4.4, -6.8]); arc(P, [0, 4.2, -2.1], [0, 4.4, -6.2], 0.8, 2);
    B.deck(P, 0, -14.2, -18.6, 5.4, 3.0, { style: 1 }); const c = gad(P, { type: 'cuke', pos: [0, 4.4, -9.4], to: [0, 5.4, -15.0], h: 0.9 }); hop(P, 'what cucumber', 'cuke', [0, 4.4, -7.9], [0, 5.4, -15.0], { g: c }); cp(P, 0, 5.4, -15.6, 'What Cucumber');
    { const V = section('trolley', new Collider()), Q = new Pen(V, new THREE.Matrix4(), 9), o = P.at(0, 5.25, -25.0), d = v3(0, 0, -1).transformDirection(P.m); B.trolleyVis(Q, 1.9, 1.7, 3.4); const g = new THREE.BoxGeometry(1.9, 0.12, 1.7); g.translate(0, -0.06, 0); for (const k of ['uv', 'normal']) g.deleteAttribute(k); const q0 = new THREE.Quaternion().setFromRotationMatrix(P.m); B.rail(P, 8.6, -19.5, -31);
      out.movers.push({ name: 'trolley', geo: g, surf: new Uint8Array(12).fill(SURF.WOOD), vis: V, at: (t, p, q) => { q.copy(q0); p.copy(o).addScaledVector(d, -4.1 * Math.cos(t * 2 * PI / 6.4 + 2.9)); } }); }
    hop(P, 'lamp trolley', 'jump', [0, 5.4, -17.5], [0, 0, 0.1], { m: 'trolley', reach: 3.9 }); B.deck(P, 0, -32.6, -36.8, 5.4, 3.2, { style: 2 }); hop(P, 'off the trolley', 'jump', [0, 0, -0.6], [0, 5.4, -33.3], { ma: 'trolley', reach: 4.6 }); fish(P, ...[0, 1, 2, 3, 4].map(i => [0, 5.25, -21.4 - i * 1.9]));
    B.deck(P, 0, -36.8, -41.5, 7.4, 3.6, { style: 3, tall: true }); hop(P, 'the last carpet', 'climb', [0, 5.4, -36.1], [0, 7.4, -37.5]); fish(P, [0, 6.4, -36.4]); cp(P, 0, 7.4, -38.0, 'Under the Great Dome'); for (const [k, x, yy, z] of [['crate', -1.05, 5.4, -17.4], ['basket', 1.1, 5.4, -35.4]]) prop(P, k, x, yy, z);
    const b = gad(P, { type: 'box', pos: [0, 7.4, -40.4], to: [0, 12.0, -50.6], h: 1.3 }); hop(P, 'cardboard cannon', 'box', [0, 7.4, -39.0], [0, 12.0, -50.6], { g: b }); arc(P, [0, 7.8, -41.5], [0, 12, -50], 2.2, 5); }

  // ================= 6 THE GREAT HALL =================
  { const P = place('Great Hall', base(63, -84.6, PI)); B.hall(P, -41.5, -94, 13); B.wheel(P, 0, 12.0, -50.8, 1.5); B.wheel(P, 0, 11.7, -57.4, 1.5); hop(P, 'wheel to wheel', 'run', [0, 12.0, -51.9], [0, 11.7, -57.0]); arc(P, [0, 12, -52.4], [0, 11.7, -56], 0.8, 2);
    const e = [0, 7.25, -77.2]; B.zip(P, v3(0, 11.76, -58.2), v3(...e), 0.5); hop(P, 'ride the garland', 'grind', [0, 11.7, -58.4], [0, 7.0, -78.8]); arc(P, [0, 11.5, -61], [0, 7.6, -75], -0.45, 6);
    B.deck(P, 0, -78.0, -81.4, 7.0, 3.4, { style: 0, tall: true }); B.stretch(P, 0, 5.9, -83.7, 2.6, 2.4, 1); B.throne(P, 0, 6.4, -86.4, -91.2); hop(P, 'soft landing', 'bounce', [0, 7.0, -81.2], [0, 6.4, -87.0]); arc(P, [0, 6.1, -84], [0, 6.4, -86.6], 1.1, 3); hop(P, 'dinner', 'walk', [0, 6.4, -87.2], [0, 6.4, -88.9]);
    out.goal = { pos: P.at(0, 6.4, -89.4), radius: 0.95 }; cp(P, 0, 7.0, -79.2, 'The Great Hall'); B.perch(P, 2.9, 11.9, -54.1); gold(P, 2.9, 12.65, -54.1); }
  return out;
}
