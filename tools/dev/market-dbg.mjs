// node market-dbg.mjs level "hop name" : how the recorder's mover hop goes, step by step
import { makeSim, V } from './sim.mjs'; import { driver } from './drive.mjs';
const [, , lv, name] = process.argv, S = await makeSim(lv), D = driver(S), P = S.P, h = S.course.hops.find(q => q.name === name); const col = S.col;
P.spawn(D.a(h).add(V(0, .02, 0)), 0); if (h.ma) P.ride = col.movers.find(m => m.name === h.ma); let w = 0, last = '';
const flat = q => Math.hypot(P.P.x - q.x, P.P.z - q.z), to = q => { const d = V(q.x - P.P.x, 0, q.z - P.P.z), l = d.length(); return l > .01 ? d.divideScalar(l) : V(); };
for (let i = 0; i < 60 * 14; i++) { const b = D.b(h), a = D.a(h), r = D.ready(h); if (i % 12 === 0) console.log(P.clock.toFixed(1), P.mode, P.P.toArray().map(v => v.toFixed(2)).join(','), 'a', a.toArray().map(v => v.toFixed(1)).join(','), 'b', b.toArray().map(v => v.toFixed(1)).join(','), r ? 'READY' : '', P.ride?.name || ''); S.step({ wish: process.argv[4] ? to(b) : V(), sprint: true }); }
