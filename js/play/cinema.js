// The camera crew: the opening shots of a level, and a replay of the best moments for the finish.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 3;
const NUM = ['low', 'slide', 'tuck', 'pounce', 'sit', 'idleT', 'grind', 'upright', 'crouch', 'balance', 'reach', 'meow', 'star', 'loaf', 'curl', 'limp', 'chin'], BOOL = ['grounded', 'wall', 'touch'];

export function createCinema({ camera, col, track, world, player }) {
  const clear = (a, b) => { const d = V().subVectors(b, a), l = d.length(); return l < .05 || !col.ray(a, d.divideScalar(l), l); };
  const lens = f => { if (Math.abs(camera.fov - f) > .01) { camera.fov = f; camera.updateProjectionMatrix(); } };

  // ---------------------------------------------------------------- opening: the goal, a hard stretch on the way, then down to the cat
  const I = { on: false, t: 0, T: 0, shots: [] };
  const vantage = (at, dirs, r) => { let best = null, bs = -1; for (const [a, h, s = 1] of dirs) { const d = V(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h)), hit = col.ray(at, d, r * s + .4), l = hit ? Math.max(.8, hit.distance - .4) : r * s, sc = l / (r * s) - .02 * dirs.findIndex(q => q[0] === a && q[1] === h); if (sc > bs + .001) { bs = sc; best = { d, l, a, h }; } } return best; };
  const brisk = world.course?.dreams?.length > 0;   // the first level wastes no time: the goal, then the cat, then go
  I.start = (full, yaw, end) => { I.on = true; I.t = 0; I.end = end; I.shots.length = 0; const goal = world.goal?.pos;
    if (full && track && goal) {
      const from = track.pos(track.len * .8), g = V().copy(goal).add(V(0, .7, 0)), back = Math.atan2(from.x - g.x, from.z - g.z), v = vantage(g, [[back + .5, .22], [back - .5, .22], [back + .9, .3], [back - .9, .3], [back, .35], [back, .7]], 7.5);
      I.shots.push({ T: brisk ? 1.6 : 2.3, f: k => { const a = v.a + (k - .5) * .16, l = v.l * (1 - .10 * k); camera.position.set(g.x + Math.sin(a) * Math.cos(v.h) * l, g.y + Math.sin(v.h) * l, g.z + Math.cos(a) * Math.cos(v.h) * l); camera.lookAt(g.x, g.y + .5, g.z); lens(46 - 4 * k); } });
      if (brisk) { } else if (!world.level?.play?.some(p => p.type === 'thief')) { // nobody to follow: fly along the road ahead, with home in sight
        const t0 = track.len * (world.level.fly ?? .42), e = V(), l = V(), up = V(), sm = V(), sl = V(); let was = false;
        I.shots.push({ T: 2.3, f: k => { const t = t0 + k * 5; track.pos(t, e, true); up.copy(e).add(V(0, .4, 0)); const h = col.ray(up, UP, 3.2); e.y += Math.min(2.7, h ? .3 + h.distance * .7 : 2.7); track.pos(Math.min(track.len, t + 2.6), l, true); l.lerp(goal, .22); if (!was) { sm.copy(e); sl.copy(l); was = true; } sm.lerp(e, .12); sl.lerp(l, .1); camera.position.copy(sm); camera.lookAt(sl); lens(52); } });
      } else {
      let bt = track.len * .5, bv = null, bq = -1; for (let t = track.len * .25; t < track.len * .8; t += .35) { const p = track.pos(t, V()).add(V(0, .4, 0)), f = track.dir(t), y = Math.atan2(f.x, f.z), q = vantage(p, [[y + 1.1, .12], [y - 1.1, .12], [y + .7, .22], [y - .7, .22], [y + 1.4, .3], [y - 1.4, .3]], 4.2), m = track.mode(t), a = track.pos(t - .5, V()), b = track.pos(t + .5, V()), eye = V().copy(p).addScaledVector(q.d, q.l * .92), s = q.l + (m === 'swing' ? 3 : m === 'air' ? 1.5 + a.distanceTo(b) * .5 : 0) - (clear(eye, a.add(V(0, .3, 0))) ? 0 : 3) - (clear(eye, b.add(V(0, .3, 0))) ? 0 : 3); if (s > bq) { bq = s; bt = t; bv = q; } }
      const p = track.pos(bt, V()).add(V(0, .3, 0)), dr = track.dir(bt, V()).setY(0).normalize(); const cast = { t: bt - 1.05, on: false, P: null }, look = V().copy(p); I.shots.push({ T: 2.1, cast, f: k => { camera.position.copy(p).addScaledVector(bv.d, bv.l * .92).addScaledVector(dr, (k - .5) * .5); if (cast.P) { const a = V().copy(cast.P).add(V(0, .15, 0)); if (k < .04) look.copy(a); else look.lerp(a, .16); } camera.lookAt(look); lens(clamp(2 * Math.atan(.85 / camera.position.distanceTo(look)) * 57.3, 17, 44)); } }); } }
    const c = V().copy(player.P).add(V(0, .3, 0)), v = vantage(c, [[yaw + .9, .62], [yaw - .9, .62], [yaw + .5, .8], [yaw - .5, .8], [yaw, 1.0]], full ? 9 : 4.5); I.shots.push({ T: full ? brisk ? 1.9 : 2.4 : 1.1, last: true, f: k => { const e = ease(k), d = end(), a = v.a + Math.atan2(Math.sin(yaw - v.a), Math.cos(yaw - v.a)) * e; const h = v.h + (d.h - v.h) * e, l = v.l + (d.l - v.l) * out(k); camera.position.set(d.t.x + Math.sin(a) * Math.cos(h) * l, d.t.y + Math.sin(h) * l, d.t.z + Math.cos(a) * Math.cos(h) * l); camera.lookAt(d.t.x, d.t.y + .05, d.t.z); lens(50 + (d.fov - 50) * e); } });
    I.cast = null; I.T = I.shots.reduce((s, q) => s + q.T, 0); };
  I.skip = () => { const l = I.shots[I.shots.length - 1], s = I.T - l.T; if (I.t < I.T - .45) I.t = Math.max(I.t, s + l.T * .55); };
  I.update = dt => { if (!I.on) return false; I.t += dt; let t = I.t; for (const s of I.shots) { if (t < s.T || s.last) { I.cast = s.cast || null; s.f(clamp(t / s.T, 0, 1)); break; } t -= s.T; } if (I.t >= I.T) { I.on = false; I.cast = null; } return I.on; };

  // ---------------------------------------------------------------- replay: every body pose of the run is kept, the best few are filmed again
  const R = { log: [], marks: [], clips: [], on: false, k: -1, t: 0, name: '' }; let acc = 0, now = 0, seg = 0;
  R.clear = () => { R.log.length = R.marks.length = R.clips.length = 0; R.on = false; now = acc = 0; R.k = -1; };
  R.cut = () => { seg++; };                                       // the cat was put somewhere else: nothing may be filmed across this
  R.push = (dt, a) => { now += dt; if ((acc += dt) < 1 / 31) return; acc = 0; const s = { t: now, seg, P: V().copy(a.P), q: a.q.clone(), v: V().copy(a.v), c: a.grip?.c ? V().copy(a.grip.c) : null, clock: player.clock, trip: player.trip }; for (const n of NUM) s[n] = +a[n] || 0; for (const n of BOOL) s[n] = !!a[n]; R.log.push(s); if (R.log.length > 9000) R.log.splice(0, 1500); };
  R.mark = (name, pts, m = 1) => { R.marks.push({ t: now, name, pts, m, seg }); };
  const at = t => { let a = 0, b = R.log.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (R.log[m].t <= t) a = m; else b = m; } return a; };
  const DIRS = [[1.35, .16], [-1.35, .16], [2.3, .12], [-2.3, .12], [.9, .35], [-.9, .35], [2.9, .3], [1.5, .75], [-1.5, .75]];
  R.build = (n = 5) => { R.clips.length = 0; if (R.log.length < 60) return 0; const m = [...R.marks].sort((a, b) => b.pts - a.pts), used = {};
    for (const q of m) { if (R.clips.length >= n) break; const a = q.t - 1.15, b = q.t + .85; if (a < R.log[0].t || b > R.log[R.log.length - 1].t || (used[q.name] || 0) > 1 || R.clips.some(c => Math.abs(c.at - q.t) < 3.2)) continue; const v = view(a, b, q.t, q.seg, R.clips.length); if (v) { R.clips.push({ a, b, at: q.t, name: q.name, cam: v.p }); used[q.name] = (used[q.name] || 0) + 1; } }
    R.clips.sort((a, b) => a.at - b.at); R.on = R.clips.length > 1; R.k = -1; return R.clips.length; };
  // where to put the camera for the seconds a to b: it has to see the cat all the way. null: nowhere
  const view = (a, b, t, seg, n = 0) => { const s = [a, t - .45, t, b].map(t => R.log[at(t)]); if (s.some(e => e.seg !== seg)) return null;
      const see = Array.from({ length: 8 }, (_, i) => R.log[at(a + (b - a) * i / 7)]);
      const mid = V().copy(s[1].P).lerp(s[2].P, .5).add(V(0, .3, 0)), run = V().subVectors(s[3].P, s[0].P).setY(0), y = run.lengthSq() > .04 ? Math.atan2(run.x, run.z) : 0, span = Math.min(3.4, 1.5 + run.length() * .30); let best = null, bs = -1;
      for (let i = 0; i < DIRS.length; i++) for (const r of [span, span * .7]) { const [da, h] = DIRS[(i + n * 2) % DIRS.length], o = V(Math.sin(y + da) * Math.cos(h), Math.sin(h), Math.cos(y + da) * Math.cos(h)), p = V().copy(mid).addScaledVector(o, r); if (!clear(mid, V().copy(mid).addScaledVector(o, r + .25))) continue; let sc = 0; for (const e of see) sc += clear(p, V().copy(e.P).add(V(0, .18, 0))) ? .5 : 0; sc += (r === span ? .15 : 0) - i * .01; if (sc > bs) { bs = sc; best = p; } }
      return best && bs >= 3.4 ? { p: best, score: bs } : null; };
  const o = { P: V(), q: new THREE.Quaternion(), v: V(), look: V(), wind: V() }, aim = V();
  // the body at second t of the run
  R.pose = t => { const i = at(t), a = R.log[i], b = R.log[Math.min(R.log.length - 1, i + 1)], f = clamp((t - a.t) / Math.max(1e-3, b.t - a.t), 0, 1);
    o.P.lerpVectors(a.P, b.P, f); o.q.slerpQuaternions(a.q, b.q, f); o.v.lerpVectors(a.v, b.v, f); for (const n of NUM) o[n] = a[n] + (b[n] - a[n]) * f; for (const n of BOOL) o[n] = a[n]; o.upright = a.upright; o.grip = a.c ? { c: a.c } : null; o.trip = 0; o.look.copy(o.v.lengthSq() > .1 ? o.v : V(0, 0, -1).applyQuaternion(o.q)); o.clock = a.clock + (b.seg === a.seg ? (b.clock - a.clock) * f : 0); o.tr = a.trip; return o; }; R.view = view; Object.defineProperty(R, 'now', { get: () => now });
  // one frame of the replay; returns the pose to give to the rig, and whether this frame is the first of a new shot
  R.frame = (dt, side = 0) => { let first = false, c = R.clips[R.k]; if (!c || R.t > c.b) { R.k = (R.k + 1) % R.clips.length; c = R.clips[R.k]; R.t = c.a; first = true; R.name = c.name; }
    const k = (R.t - c.a) / (c.b - c.a), slow = Math.abs(R.t - c.at + .15) < .42 ? .34 : .85; R.t += dt * slow; R.dt = dt * slow; R.pose(R.t);
    const t = V().copy(o.P).add(V(0, .16, 0)); if (first) aim.copy(t); else aim.lerp(t, 1 - Math.exp(-9 * dt)); camera.position.copy(c.cam).addScaledVector(UP, .06 * k); const d = camera.position.distanceTo(aim), fv = clamp(2 * Math.atan(.62 / d) * 57.3 * 1.25, 16, 58); lens(first ? fv : camera.fov + (fv - camera.fov) * (1 - Math.exp(-3 * dt))); camera.lookAt(aim);
    if (side) { const r = V(1, 0, 0).applyQuaternion(camera.quaternion); camera.lookAt(V().copy(aim).addScaledVector(r, -side * d * Math.tan(camera.fov * Math.PI / 360) * camera.aspect)); } return { pose: o, first }; };
  return { intro: I, replay: R };
}
