// Level 7 geometry: one long wet shopping street, heading -z. Static roofs on both sides, four gates across the street, three tram lines between them.
import * as THREE from 'three';
import { SURF, Pen, Collider, v3 } from '../util.js';
import { section } from '../course.js';
import * as B from './tram-kit.js';
export const FLOOR = 10, ROOF = 3.3, GATES = [[-24, -34], [-84, -94], [-150, -160], [-214, -224]], CAR = 9, PITCH = 10.3, X = 1.7;

// a tram line: the front car runs from the middle of one gate to the middle of the next, slowing down where told. Both cars wait inside the gates, out of sight
export function line({ from, to, v = 6, slow = [], n = 2, phase = 0 }) {
  const dir = Math.sign(to - from), D = Math.abs(to - from) + PITCH, N = 600, T = [0]; for (let i = 0; i < N; i++) { const z = from + dir * D * (i + 0.5) / N; let q = v; for (const [c, w, s] of slow) q = Math.min(q, v - (v - s) * Math.exp(-(((z - c) / w) ** 2))); T.push(T[i] + D / N / q); }
  const per = T[N], pos = s => { let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; T[m] <= s ? a = m : b = m; } return D * (a + (s - T[a]) / (T[b] - T[a])) / N; };
  return { per, dir, z(t, k, rear) { const d = pos((((t + phase) / per + k / n) % 1 + 1) % 1 * per) - (rear ? PITCH : 0); return from + dir * Math.min(Math.max(0, d), Math.abs(to - from)); } };
}
export function buildTram() {
  const collider = new Collider(), sections = [], out = { sections, collider, tripCollider: new Collider(), cloths: [], lights: [], ropes: [], bars: [], checkpoints: [], catnip: [], fish: [], props: [], trip: [], birds: [], hops: [], obb: [], gadgets: [], movers: [], gold: [], lamps: [], globes: [], steam: [], roofs: [], neon: [] };
  const place = name => { const S = section(name, collider); sections.push(S); const P = new Pen(S, new THREE.Matrix4().makeTranslation(0, FLOOR, 0), 77 + sections.length * 31); P.out = out; return P; };
  const cp = (P, x, y, z, name, radius = 1.7) => out.checkpoints.push({ pos: P.at(x, y, z), yaw: 0, radius, name });
  const fish = (P, ...l) => { for (const [x, y, z] of l) out.fish.push({ pos: P.at(x, y + 0.2, z) }); };
  const arc = (P, a, b, h, n) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; fish(P, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * t * (1 - t) * h, a[2] + (b[2] - a[2]) * t]); } };
  const hop = (P, name, kind, a, b, o = {}) => out.hops.push({ name, kind, a: o.ma ? v3(...a) : P.at(...a), b: o.m ? v3(...b) : P.at(...b), m: o.m, ma: o.ma, reach: o.reach, g: o.g });
  const prop = (P, kind, x, y, z) => out.props.push({ kind, pos: P.at(x, y, z), yaw: 0, sec: P.w.name }), gold = (P, ...p) => out.gold.push(P.at(...p));
  const G = i => GATES[i], mid = i => (G(i)[0] + G(i)[1]) / 2;
  const cars = (name, x, o) => { const L = line(o), g = new THREE.BoxGeometry(2.0, 3.0, CAR); g.translate(0, -1.5, 0); for (const k of ['uv', 'normal']) g.deleteAttribute(k); for (let k = 0; k < 2; k++) for (const rear of [false, true]) { const nm = name + (k + 1) + (rear ? 'r' : 'f'), V = section(nm, new Collider()), Q = new Pen(V, new THREE.Matrix4(), 5 + k); B.carVis(Q, CAR, { front: !rear, dir: L.dir, no: name, k }); out.movers.push({ name: nm, geo: g, surf: new Uint8Array(12).fill(SURF.METAL), vis: V, at: (t, p, q) => { q.identity(); p.set(x, FLOOR + ROOF, L.z(t, k, rear)); } }); } return L; };

  // ================= 1 KIOSK ROW =================
  { const P = place('Kiosk Row'), x = -4.9; B.block(P, 6, -24); B.gate(P, ...G(0), 5.2, 0);
    B.kiosk(P, x, 2.4, -3.0, 2.6, 2.6, 0); out.spawn = { pos: P.at(x, 2.6, 0.8), yaw: 0 }; cp(P, x, 2.6, 0.8, 'Kiosk Row');
    B.kiosk(P, x, -7.1, -10.9, 2.6, 2.6, 1); hop(P, 'wet start', 'run', [x, 2.6, -2.7], [x, 2.6, -7.8]); arc(P, [x, 2.6, -3], [x, 2.6, -7.2], 0.8, 3);
    B.umbrella(P, x, 2.05, -13.0, 2.3, 2.2); B.kiosk(P, x, -15.0, -20.2, 3.0, 2.6, 2); hop(P, 'umbrella bounce', 'bounce', [x, 2.6, -10.7], [x, 3.0, -15.7]); arc(P, [x, 2.1, -13.1], [x, 3.0, -15.2], 0.9, 3);
    B.lowSign(P, x, 3.0, -17.6, 2.6, 0.23, 0); hop(P, 'under the neon fish', 'slide', [x, 3.0, -16.5], [x, 3.0, -18.8]); hop(P, 'shutter climb', 'climb', [x, 3.0, -23.3], [x, 5.2, -24.7]); B.ledge(P, x, -20.2, -24, 3.0, 2.6); fish(P, [x, 4.0, -23.6], [x, 5.2, -26], [x, 5.2, -29], [x, 5.2, -32]);
    prop(P, 'can', x + 0.9, 2.6, -1.4); prop(P, 'tea', x - 0.9, 3.0, -21.2); prop(P, 'teapot', x - 1, 5.2, -30); gold(P, 0, 6.4, -29); }

  // ================= 2 LINE ONE =================
  { const P = place('Line One'), x = -4.75, r = ROOF; B.block(P, -34, -84); B.stop(P, x, -37.6, -44.0, 3.1, 2.5, 0); hop(P, 'down to the stop', 'run', [x, 5.2, -33.8], [x, 3.1, -39.4]); cp(P, x, 3.1, -40.6, 'First Stop'); arc(P, [x, 5.2, -34], [x, 3.1, -38.6], 0.5, 3);
    cars('A', -X, { from: mid(0), to: mid(1), slow: [[-51.5, 5, 1.5]], phase: 9 });
    hop(P, 'all aboard', 'jump', [x + 0.7, 3.1, -41.2], [0, 0, 0], { m: 'A1r', reach: 3.6 }); hop(P, 'mind the gap', 'jump', [0, 0, -3.7], [0, 0, 3.2], { ma: 'A1r', m: 'A1f', reach: 9 });
    B.wireSign(P, -X, r, -62.5, 2.6, 0.23, 1); hop(P, 'duck the sale', 'walk', [0, 0, 2.6], [0, 0, -2.6], { ma: 'A1f', m: 'A1f', reach: 9 }); fish(P, ...[-50, -53, -56, -59, -62.5, -66].map(z => [-X, r, z]));
    B.kiosk(P, x, -70.0, -83.9, 3.2, 2.5, 3); hop(P, 'off at the cinema', 'jump', [-0.3, 0, -2.6], [x, 3.2, -77.5], { ma: 'A1f', reach: 6.5 }); cp(P, x, 3.2, -80.4, 'Cinema');
    // the dry way: awnings along the shops, for cats who missed the tram
    B.kiosk(P, x, -48.0, -52.6, 3.1, 2.5, 4); hop(P, 'missed it anyway', 'run', [x, 3.1, -43.3], [x, 3.1, -48.7]); B.umbrella(P, x, 2.5, -54.9, 2.3, 2.3); B.kiosk(P, x, -57.2, -65.8, 3.2, 2.5, 5); hop(P, 'second umbrella', 'bounce', [x, 3.1, -52.4], [x, 3.2, -57.9]); hop(P, 'shop roof leap', 'run', [x, 3.2, -65.6], [x, 3.2, -70.7]); gold(P, x, 4.4, -63); prop(P, 'crate', x - 0.9, 3.2, -60); prop(P, 'bottle', x - 0.9, 3.2, -73); }

  // ================= 3 THE CINEMA: gulls =================
  { const P = place('Cinema'), x = -4.9; B.block(P, -94, -150); B.gate(P, ...G(1), 5.2, 1); hop(P, 'gate climb', 'climb', [x, 3.2, -83.3], [x, 5.2, -84.7]); fish(P, [x, 4.2, -83.6], [x, 5.2, -87], [x, 5.2, -90]);
    B.marquee(P, x, -98.1, -102.4, 5.0, 2.6, 0); hop(P, 'marquee leap', 'run', [x, 5.2, -93.8], [x, 5.0, -98.8]); arc(P, [x, 5.2, -94], [x, 5, -98.2], 0.8, 3);
    B.tube(P, x, 5.0, -102.4, -107.6); B.marquee(P, x, -107.6, -114.0, 5.0, 2.6, 1); hop(P, 'neon tube', 'balance', [x, 5.0, -102.0], [x, 5.0, -108.1]); fish(P, [x, 5.0, -104], [x, 5.0, -105.4]);
    B.lowSign(P, x, 5.0, -110.8, 2.6, 0.23, 1); hop(P, 'under the title', 'slide', [x, 5.0, -109.7], [x, 5.0, -112.0]); B.lampBar(P, x, 5.95, -115.8, 1.1); B.marquee(P, x, -118.9, -122.6, 4.6, 2.6, 2); hop(P, 'letter swing', 'swing', [x, 5.0, -113.8], [x, 4.6, -119.6]); arc(P, [x, 5.4, -116.4], [x, 4.6, -119.2], 0.5, 2);
    B.umbrella(P, x, 3.7, -124.9, 2.4, 2.3, 1); B.marquee(P, x, -127.2, -131.2, 4.4, 2.6, 3); hop(P, 'popcorn bounce', 'bounce', [x, 4.6, -122.4], [x, 4.4, -127.9]); arc(P, [x, 3.8, -125], [x, 4.4, -127.4], 1.1, 3);
    B.stop(P, x + 0.15, -134.8, -141.4, 3.1, 2.5, 1); hop(P, 'end credits', 'run', [x, 4.4, -131.0], [x + 0.15, 3.1, -136.2]); arc(P, [x, 4.4, -131.4], [x, 3.1, -135.4], 0.7, 2); cp(P, x + 0.15, 3.1, -137.2, 'Both Ways');
    for (const [k, dx, y, z] of [['ball', 0.9, 5.0, -100], ['basket', -0.9, 4.6, -121], ['book', 0.9, 4.4, -129]]) prop(P, k, x + dx, y, z); }

  // ================= 4 BOTH WAYS =================
  { const P = place('Both Ways'), xr = 4.75; const b = { from: mid(1), to: mid(2), slow: [[-138, 6, 1.2]] }, c = { from: mid(2), to: mid(1), slow: [[-138, 6, 1.2]] }, L1 = line(b), L2 = line(c); // both fronts pass z = -138 at the same moment
    const when = L => { let k = 0, d = 9e9; for (let t = 0; t < L.per; t += 0.02) { const e = Math.abs(L.z(t, 0) + 138); if (e < d) { d = e; k = t; } } return k; }, PB = 11, cc = when(L2) - when(L1) + PB; cars('B', -X, { ...b, phase: PB }); cars('C', X, { ...c, phase: cc });
    hop(P, 'near tram', 'jump', [-4.0, 3.1, -138], [0, 0, 0], { m: 'B1f', reach: 3.4 }); hop(P, 'far tram', 'jump', [0.4, 0, 0], [0, 0, 0], { ma: 'B1f', m: 'C1f', reach: 5.2 });
    B.kiosk(P, xr, -124.0, -142.0, 3.2, 2.5, 6); hop(P, 'right pavement', 'jump', [0.3, 0, 0], [xr, 3.2, -134.5], { ma: 'C1f', reach: 5.6 }); cp(P, xr, 3.2, -139.0, 'Right Pavement'); fish(P, [-X, ROOF, -138], [0, ROOF + 0.7, -138], [X, ROOF, -138], [xr, 3.2, -137], [xr, 3.2, -140]);
    B.kiosk(P, xr, -142.0, -146.2, 5.3, 2.5, 7, true); hop(P, 'music shop climb', 'climb', [xr, 3.2, -141.3], [xr, 5.3, -142.7]); B.gate(P, ...G(2), 5.2, 2); hop(P, 'gate leap', 'run', [xr, 5.3, -146.0], [xr, 5.2, -150.8]); arc(P, [xr, 5.3, -146.4], [xr, 5.2, -150.2], 0.8, 3); prop(P, 'tin', xr + 0.9, 3.2, -127); prop(P, 'bucket', xr + 0.9, 5.3, -145); }

  // ================= 5 LAST SERVICE =================
  { const P = place('Last Service'), x = 4.75, r = ROOF; B.block(P, -160, -214); B.gate(P, ...G(3), 6.6, 3); cp(P, x, 5.2, -153.4, 'Gate House'); B.zip(P, v3(x - 0.05, 5.45, -158.7), v3(x, 3.12, -175.2), 0.35); hop(P, 'overhead cable', 'grind', [x, 5.2, -158.8], [x, 3.0, -177.0]); arc(P, [x, 5.2, -161.5], [x, 3.4, -173], -0.35, 5);
    B.stop(P, x, -176.0, -182.2, 3.0, 2.5, 2); cp(P, x, 3.0, -178.4, 'Last Service'); cars('D', X, { from: mid(2), to: mid(3), slow: [[-189.4, 4.5, 1.5], [-207, 5, 2.6]], phase: 9 });
    hop(P, 'last service', 'jump', [x - 0.7, 3.0, -179.4], [0, 0, 0], { m: 'D1r', reach: 3.6 }); hop(P, 'mind the last gap', 'jump', [0, 0, -3.7], [0, 0, 3.2], { ma: 'D1r', m: 'D1f', reach: 9 }); B.wireSign(P, X, r, -196.6, 2.6, 0.23, 2); fish(P, ...[-187, -190, -193, -196.6].map(z => [X, r, z]));
    B.lastTram(P, -X, r, -199.0, -213.4); hop(P, 'the last tram', 'jump', [-0.4, 0, -1.5], [-X, r, -207.0], { ma: 'D1f', reach: 4.6 }); hop(P, 'ring the bell', 'walk', [-X, r, -208], [-X, r, -211.4]); out.goal = { pos: P.at(-X, r, -211.8), radius: 0.95 }; fish(P, [-X, r, -203], [-X, r, -205], [-X, r, -209]); gold(P, -X, r + 1.0, -200.2); prop(P, 'pot', x + 0.9, 3.0, -181); }
  return out;
}
