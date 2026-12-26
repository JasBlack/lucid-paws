// The things that make a run silly: box cannons, cucumbers, pigeons to bounce off, zoom strips, rising air, baking trays, golden sardines.
// Pure logic. The looks (C) and the sounds (ev) are optional, so the test bot plays exactly the same game.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), BACK = 3;
export function createGadgets({ course, player, col, C = null, ev = {}, prey = () => null }) {
  const L = (course.gadgets || []).map((d, i) => { const g = { ...d, i, cd: 0, t: 0, st: 'sit' }; if (d.a) { g.dir = V().copy(d.b).sub(d.a); g.len = g.dir.length(); g.dir.divideScalar(g.len); } g.at = V().copy(d.pos || d.a); return g; });
  const gold = (course.gold || []).slice(0, 3).map((p, i) => ({ i, pos: V().copy(p), got: false })), S = { list: L, gold, boxes: 0 };
  const birds = L.filter(g => g.type === 'pigeon'), at = (g, t) => { if (g.move) { const k = Math.sin(t * 2 * Math.PI / (g.period || 4)); g.at.set(g.pos.x + g.move[0] * k, g.pos.y + g.move[1] * k, g.pos.z + g.move[2] * k); } return g.at; };
  const cat = V(), d = V(), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // what would a pounce hit from here? the best pigeon in front, or whatever the chase offers
  S.aim = P => { const p = prey(P); let best = p ? p.distanceTo(P.P) : 9e9, out = p; const w = P.I?.wish, F = w && w.length() > .3 ? V(w.x, 0, w.z).normalize() : P.F(); cat.copy(P.P).addScaledVector(UP, .16);
    for (const g of birds) { if (g.cd > 0) continue; d.copy(g.at).sub(cat); const l = d.length(); if (l > 4.1 || l < .1) continue; d.y = 0; const c = d.normalize().dot(F); if (c < .45 && l > .7) continue; const k = l * (1.6 - c * .6); if (k < best && !col.ray(cat, V().copy(g.at).sub(cat), l - .3)) { best = k; out = V().copy(g.at).addScaledVector(UP, .05); S.lock = g; } } return out; };
  S.update = (dt, I) => { const P = player, on = P.mode, ok = P.locked <= 0 && !P.flop; cat.copy(P.P).addScaledVector(UP, .16); S.lock = null;
    if (birds.length && (on === 'air' && !P.pounced || on === 'ground')) S.aim(P);
    for (const g of L) { g.t += dt; g.cd = Math.max(0, g.cd - dt); if (g.type === 'pigeon') at(g, P.clock); if (g.at.distanceToSquared(P.P) > (g.type === 'strip' ? 64 : g.type === 'wind' || g.type === 'belt' ? 400 : 36)) continue;
      const near = g.pos ? flat(g.pos, P.P) : 9, dy = g.pos ? P.P.y - g.pos.y : 9;
      switch (g.type) {
        case 'box': if (g.cd <= 0 && ok && near < .34 && dy > -.15 && dy < .5 && (on === 'ground' || on === 'air' && P.v.y < 1 && !P.arc)) { g.cd = 1.2; P.enterBox(g); g.t = 0; S.boxes++; } break;
        case 'cuke': if (g.cd <= 0 && ok && near < .62 && Math.abs(dy) < .4 && (on === 'ground' || on === 'air' && P.v.y < 0) && !P.arc) { g.cd = 2.5; g.t = 0; P.launch(g.to, g.h ?? .9); ev.cuke?.(g); } break;
        case 'pigeon': { const l = d.copy(g.at).sub(cat).length(); if (g.cd > 0 || on !== 'air') break; if (l < .52 && P.pounceT > 0 || l < .36 && P.v.y < -.5 || l < .95 && P.pounceT > 0 && d.dot(P.v) < 0) { g.cd = BACK; g.t = 0; P.bop(g.up || 1.15); S.lock = null; ev.bop?.(g, ++S.chain); } break; }
        case 'strip': { if (on !== 'ground' || P.low) break; d.copy(P.P).sub(g.a); const s = d.dot(g.dir), o = d.addScaledVector(g.dir, -s); if (s > -.1 && s < g.len && Math.hypot(o.x, o.z) < (g.w || .6) / 2 + .1 && Math.abs(o.y) < .4) { if (g.cd <= 0) { g.cd = 1; g.t = 0; P.zoomAdd(.4); ev.strip?.(g); } P.stripT = .5; if (P.v.x * g.dir.x + P.v.z * g.dir.z > -.5) { P.speed = Math.max(P.speed, Math.min(9, P.speed + 26 * dt)); } } break; }
        case 'belt': { if (on !== 'ground') break; d.copy(P.P).sub(g.a); const s = d.dot(g.dir), o = d.addScaledVector(g.dir, -s); if (s > 0 && s < g.len && Math.hypot(o.x, o.z) < (g.w || 1) / 2 && Math.abs(o.y) < .3) { const q = V().copy(g.dir).multiplyScalar((g.v || 2) * dt); if (!col.ray(cat, q, q.length() + .16)) { P.P.add(q); P.rig?.shift?.(q); } } break; }
        case 'wind': if (near < g.r && dy > -.3 && dy < g.h) { const top = clamp((g.h - dy) / .9, 0, 1); if (on === 'ground' && P.speed >= 0 && !P.low) { P.v.y = 2; P.mode = 'air'; P.airTime = .2; P.tgt = null; P.topY = P.P.y; P.upright = 0; P.wantUp = false; } if (P.mode === 'air' && !P.arc) { P.lift = (g.up || 5) * top + .001; if (P.lift > 0) P.tgt = null; if (!g.in) { g.in = true; ev.wind?.(g); } } } else g.in = false; break;
        case 'sled': if (g.cd <= 0 && ok && near < .5 && Math.abs(dy) < .5 && (on === 'ground' || on === 'air')) { g.cd = 3; P.P.x = g.pos.x; P.P.z = g.pos.z; P.mount(g); } break;
      } }
    if (on === 'ground' || on === 'rope') S.chain = 0; for (const g of gold) if (!g.got && g.pos.distanceTo(cat) < .46) { g.got = true; ev.gold?.(g); } };
  Object.defineProperty(S, 'ev', { set: v => { ev = v; } }); S.chain = 0; S.reset = all => { for (const g of L) { g.cd = 0; g.st = 'sit'; g.in = false; } S.chain = 0; if (all) for (const g of gold) g.got = false; };
  S.save = () => L.map(g => [g.cd, g.t]).concat(gold.map(g => g.got)); S.load = a => { L.forEach((g, i) => { [g.cd, g.t] = a[i]; }); gold.forEach((g, i) => { g.got = a[L.length + i]; }); };
  return S;
}
