// Joins the gadget logic to what you see and hear, and lays the trail of sardines along the recorded run.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export function createLooks({ C, world, course, player, rig, col, gad, audio, ui, play, G, model }) {
  const T = play.track, goal = world.goal, yawTo = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z)), H = new Map(), cat = V();
  for (const g of gad.list) { let h = null; if (g.type === 'box') h = C.box?.add(g.pos, yawTo(g.pos, g.to)); else if (g.type === 'cuke') h = C.cuke?.add(g.pos, g.yaw ?? 1.1); else if (g.type === 'pigeon') h = C.pigeon?.add(g.pos); else if (g.type === 'strip') h = C.strip?.add(g.a, g.b, g.w || .6); else if (g.type === 'wind') h = C.wind?.add(g.pos, g.r, g.h); H.set(g, h); }
  const gold = gad.gold.map(g => C.gold?.add(g.pos)), bowl = goal && C.bowl ? C.bowl.add(goal.pos, goal.yaw || 0) : null; let fire = 0, inBox = false, tray = null;
  // ---- the trail: evenly spaced along the run, closer together in the air so every jump shows its arc
  const pts = [], dirs = []; if (T) { let last = -9; const taken = gad.gold.map(g => g.pos); for (let t = 1.2; t < T.len - .4; t += .04) { const m = T.mode(t), s = T.dist(t), gap = m === 'air' || m === 'swing' ? 1.05 : m === 'sled' ? 3.2 : 1.9; if (s - last < gap || m === 'climb' || m === 'mantle' || m === 'wallrun' || m === 'box' || m === 'cloth') continue; const p = T.pos(t).add(V(0, m === 'swing' ? .3 : .2, 0)); if (goal && p.distanceTo(goal.pos) < 1.4) continue; if (m !== 'air') { const h = col.ray(p, V(0, -1, 0), .5); if (h?.mv) { last = s; continue; } } if (taken.some(q => q.distanceTo(p) < .5)) continue; last = s; pts.push(p); const d = T.dir(t).clone(); d.y = clamp((T.pos(t + .1).y - T.pos(t).y) / .3, -.7, .7); dirs.push(d.normalize()); } }
  const cap = world.level?.endless ? 480 : 190; if (pts.length > cap) { const k = pts.length / cap; for (let i = 0; i < cap; i++) { pts[i] = pts[Math.floor(i * k)]; dirs[i] = dirs[Math.floor(i * k)]; } pts.length = dirs.length = cap; }
  const trail = C.trail && pts.length ? C.trail : null, got = pts.map(() => 0); trail?.build(pts, dirs); for (const f of world.fish || []) if (!f.tripOnly && trail) { f.off = true; f.object.visible = false; }
  const L = { trail: pts, get total() { return pts.length; },
    ev: {
      cuke: g => { play.S.did?.('cuke'); audio.play('cuke', { vol: .9 }); H.get(g)?.set({ scare: 1 }); g.scare = 1; play.S.hitT = .34; play.S.hitK = .1; play.say('Cucumber', 140, 'cuke'); ui.pop('CUCUMBER'); rig.fright = 1; ui.shake(.5); },
      bop: (g, n) => { if (n >= 3) play.S.did?.('bop3'); audio.play('bop', { vol: .8, n }); g.bopT = 0; play.S.hitT = .05; play.S.hitK = .2; play.say(n > 1 ? `Pigeon x${n}` : 'Pigeon bop', 110 + 45 * n, 'bop' + n); C.burst.feathers(g.at, 10); },
      strip: g => { audio.play('strip', { vol: .6 }); g.hot = 1; }, wind: () => audio.play('wind_in', { vol: .6 }),
      gold: g => { const n = gad.gold.filter(x => x.got).length; audio.play('gold', { vol: .9, n }); play.say('Golden sardine', 500, 'gold' + g.i); ui.gold(n); ui.pop(`Golden sardine ${n}/3`); },
    },
    reset(all) { inBox = false; fire = 0; if (all) { got.fill(0); trail?.reset(); } model.group.visible = true; for (const g of gad.list) g.scare = g.hot = 0; bowl?.set({ done: 0, near: 0, eaten: false }); },
    win(eaten) { bowl?.set({ done: eaten ? 0 : 1, eaten: !!eaten }); },
    update(dt, time) { cat.copy(player.P).addScaledVector(UP, .16);
      if (trail) for (let i = 0; i < pts.length; i++) { if (got[i] >= 1) continue; const d = pts[i].distanceToSquared(cat), r = player.boost > .3 ? 1.9 : .95; if (got[i] > 0 || G.on && d < r) { got[i] = Math.min(1, got[i] + dt / .16); trail.pull(i, cat, got[i] * got[i]); if (got[i] >= 1) { trail.take(i); G.fish++; G.fishScore = (G.fishScore || 0) + 1; player.zoomAdd(.014); play.S.did?.('eat'); audio.play('fish', { vol: .5 }); ui.fish(); } } }
      const inn = player.mode === 'box'; if (inn !== inBox) { inBox = inn; model.group.visible = !inn; if (!inn) { fire = 1; } }
      for (const g of gad.list) { const h = H.get(g); if (!h) continue; if (g.type === 'box') { const me = inn && player.box.i === g.i; if (me) h.set({ in: 1, aim: player.F(), sweep: g.spin ? 1 : 0, fire: 0 }); else if (g.was) { g.fk = 1; } if (g.fk > 0) { g.fk = Math.max(0, g.fk - dt * 1.6); h.set({ in: 0, fire: g.fk }); } g.was = me; }
        else if (g.type === 'cuke') { if (g.scare > 0) { g.scare = Math.max(0, g.scare - dt * .8); h.set({ scare: g.scare }); } }
        else if (g.type === 'pigeon') { g.bopT = g.cd > 0 ? (g.bopT || 0) + dt : 0; h.set({ pos: g.at, yaw: yawTo(g.at, player.P), st: g.cd > 0 ? (g.bopT < .45 ? 'bop' : 'away') : g.sit ? 'sit' : 'hover', t: g.bopT, lock: gad.lock === g ? 1 : 0 }); }
        else if (g.type === 'strip') { g.hot = damp(g.hot || 0, 0, 2.5, dt); h.set({ hot: g.hot }); } }
      gad.gold.forEach((g, i) => { g.k = g.got ? Math.min(1, (g.k || 0) + dt * 1.6) : 0; gold[i]?.set({ got: g.k }); });
      if (bowl) { const d = goal.pos.distanceTo(player.P); bowl.set({ near: clamp(1 - d / 7, 0, 1) }); }
      const sl = player.mode === 'sled'; if (C.tray) { if (sl !== tray) { tray = sl; C.tray.show(sl); } if (sl) { const s = player.spun(); C.tray.set({ pos: s.P.clone().addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(s.q), player.trayUp || 0), quat: s.q, speed: player.speed }); } else if (gad.list.some(g => g.type === 'sled')) { const g = gad.list.filter(g => g.type === 'sled').sort((a, b) => a.pos.distanceTo(player.P) - b.pos.distanceTo(player.P))[0]; if (g.pos.distanceTo(player.P) < 40) { C.tray.show(true); C.tray.set({ pos: g.pos, quat: new THREE.Quaternion().setFromAxisAngle(UP, g.yaw), speed: 0 }); tray = null; } } }
      if (C.zoom) { const t = rig.T; C.zoom.set({ paws: rig.legs.map(l => l.tip || l.pos), vel: player.v, k: player.boost }); } if (C.dizzy) { const k = player.flop ? clamp(Math.min(player.flop * 5, (1 - player.flop) * 4), 0, 1) : 0; if (k > 0 || L.dz) C.dizzy.set({ pos: rig.T.head.p, k }); L.dz = k > 0; }
    } };
  return L;
}
