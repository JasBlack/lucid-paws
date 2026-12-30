// The Ninth Life: your own shadow peels off the ground, gets up and does everything you did, a few seconds later. It never cheats. Stand still or run back into your own path and it walks into you; keep moving and it never will.
// 3 s behind at first, then 2.2, then two of them, then one runs ahead and turns round, then 3 again over the keys that move, and on the moon it lies down under your paws again.
import * as THREE from 'three'; import { createEcho } from '../creatures/echo.js'; import { CatRig } from '../../catrig.js';
export const TASK = () => 'Get your shadow back', PUNCH = ['It only wanted to know what it is like'], NEED = () => 1, GOAL = () => 'Get your shadow back', END = p => !p.done ? 'came home without a shadow' : p.hits ? 'got the shadow back' : 'got the shadow back and was not touched once';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const NUM = ['low', 'slide', 'tuck', 'pounce', 'sit', 'idleT', 'grind', 'crouch', 'balance', 'reach', 'meow', 'star', 'loaf', 'curl', 'limp', 'chin'], BIT = ['upright'], BOOL = ['grounded', 'wall', 'touch'], HZ = 31, N = 640;
const blank = () => { const s = { t: 0, P: V(), q: Q(), v: V(), L: V(), lq: Q(), mv: null, c: V(), g: false, look: V(0, 0, -1), wind: V(.4, 0, .3), grip: null, trip: 0, solid: true }; for (const n of NUM) s[n] = 0; for (const n of BIT) s[n] = 0; for (const n of BOOL) s[n] = n === 'grounded'; return s; };
const FALL = ['You walked into yourself', 'Trodden on by your own shadow', 'Beaten by your own outline'];

// ---------------------------------------------------------------- what the cat did, live
export function createTape(player, where = () => 0) {
  const A = Array.from({ length: N }, blank), last = V(), home = V(), wind = V(.4, 0, .3), look = V(0, 0, -1), a1 = V(), b1 = V(), qa = Q(), qb = Q(); let n = 0, first = 0, acc = 9, fresh = true; const T = { now: 0, get from() { return n > first ? A[first % N].t : T.now; }, get size() { return n - first; } };
  const push = () => { const s = A[n % N], I = player.rigInput(look.set(0, 0, -1).applyQuaternion(player.q), 0, wind), r = player.ride; s.t = T.now; s.run = where(); s.P.copy(I.P); s.q.copy(I.q); s.v.copy(I.v); for (const k of NUM) s[k] = +I[k] || 0; for (const k of BIT) s[k] = +I[k] || 0; for (const k of BOOL) s[k] = !!I[k]; s.g = !!I.grip?.c; if (s.g) s.c.copy(I.grip.c); s.solid = !/box|swing|sled/.test(player.mode);
    s.mv = r?.iq ? r : null; if (s.mv) { s.L.copy(s.P).sub(r.pos).applyQuaternion(r.iq); s.lq.copy(r.iq).multiply(s.q); } n++; first = Math.max(first, n - N + 2); };
  T.clear = () => { first = n; fresh = true; home.copy(player.P); last.copy(player.P); acc = 9; };
  // true when the cat was put somewhere else. Nothing is kept until it has left the spot where it was put
  T.rec = dt => { T.now += dt; const jump = last.distanceToSquared(player.P) > 6.2; last.copy(player.P); if (jump) T.clear(); if (fresh) { if (home.distanceToSquared(player.P) > .5) fresh = false; else first = n; } if ((acc += dt) >= 1 / HZ) { acc = acc > 1 ? 0 : acc - 1 / HZ; push(); } return jump; };
  const place = (s, p, q) => { if (s.mv) { p.copy(s.L).applyQuaternion(s.mv.quat).add(s.mv.pos); q.copy(s.mv.quat).multiply(s.lq); } else { p.copy(s.P); q.copy(s.q); } };
  const find = t => { let a = first, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (A[m % N].t <= t) a = m; else b = m; } return a; };
  T.view = (t, o) => { if (n - first < 2) return null; const i = find(t), a = A[i % N], b = A[(i + 1) % N], f = clamp((t - a.t) / Math.max(1e-4, b.t - a.t), 0, 1.5); place(a, a1, qa); place(b, b1, qb); o.P.lerpVectors(a1, b1, f); o.q.slerpQuaternions(qa, qb, Math.min(1, f)); o.v.lerpVectors(a.v, b.v, Math.min(1, f)); for (const k of NUM) o[k] = a[k] + (b[k] - a[k]) * Math.min(1, f); for (const k of BIT) o[k] = a[k]; for (const k of BOOL) o[k] = a[k]; o.grip = a.g ? o.gp ||= { c: V() } : null; if (a.g) o.gp.c.copy(a.c); o.look.set(0, 0, -1).applyQuaternion(o.q); o.solid = a.solid; o.mv = a.mv; o.t = t; o.run = a.run; return o; };
  // has the cat got on since then? A run that turns round on the spot is not standing still
  T.on = (run, t) => T.now - t > .4 && where() - run > .4 * (T.now - t);
  // when does somebody who is at time t on the tape get to the place P?
  T.meets = (t, P, r = .42) => { if (n - first < 2) return 9; for (let i = find(t); i < n; i++) { const s = A[i % N]; if (T.on(s.run, s.t)) continue; place(s, a1, qa); const dx = a1.x - P.x, dz = a1.z - P.z; if (dx * dx + dz * dz < r * r && Math.abs(a1.y - P.y) < .4) return Math.max(0, s.t - t); } return T.now - t; };
  return T;
}

export function create(p, K) {
  const { S, G, C, track, player, audio, ui } = K, env = C.env, E = env ? createEcho(env, K.data, 2) : null, tape = createTape(player, () => S.t), waits = [], u = K.trip?.look?.saturation, sun = K.world?.sunDir;
  const at = (n, d) => track.start(n) || d, tB = at('library card', p.a + 15), tC = at('first threshold', p.a + 40), tD = at('needle drop', p.a + 50), tL = at('do', p.a + 52), tE = at('tail of the moon', track.len - 2);
  // where the run waits for something or turns round on the spot, meeting yourself is not your fault: nobody is touched there
  { const a = new THREE.Vector3(), b = new THREE.Vector3(); for (let t = 0; t < track.len - 1; t += .1) { track.pos(t, a); let w = 3.2; while (w >= .9 && track.pos(Math.min(track.len, t + w), b).distanceTo(a) >= .5) w -= .1; if (w >= .9) { const z = waits[waits.length - 1]; if (z && t - z[1] < .4) z[1] = Math.max(z[1], t + w); else waits.push([t, t + w]); } } } // ... for as long as it can reasonably take. Seconds of patience left:
  let zone = null, zoneT = 0; const wait = () => zone ? 1.5 + 3 * (zone[1] - zone[0]) - zoneT : 0, waiting = dt => { const z = waits.find(z => S.t > z[0] - .25 && S.t < z[1] + .35) || null; if (z !== zone) { zone = z; zoneT = 0; } zoneT += dt; }; p.waits = waits;
  const shear = new THREE.Vector2(.9, .5); if (sun && sun.y > .02) { shear.set(-sun.x / sun.y, -sun.z / sun.y); if (shear.length() > .95) shear.setLength(.95); if (shear.length() < .5) shear.setLength(.5); } const sh = new THREE.Vector2();
  // ---- voices: no throat of its own, only what was left over of yours
  const noise = (sr, dur, f0, f1, q, env2, seed, D) => { const r = D.rng(seed), b = new Float32Array(Math.ceil(sr * dur)), F = new D.Biquad(); for (let i = 0; i < b.length; i++) { const x = i / b.length; if (i % 32 === 0) F.bp(sr, f0 + (f1 - f0) * x, q); b[i] = F.run(r() * 2 - 1) * env2(x); } return b; }, mix = (a, b, g = 1, o = 0) => { for (let i = 0; i < b.length && i + o < a.length; i++) a[i + o] += b[i] * g; return a; };
  audio.add?.('echo_peel', (sr, D) => { const b = noise(sr, 1.5, 260, 900, .8, x => Math.sin(Math.PI * Math.min(1, x * 1.05)) ** 1.5, 5, D), r = D.rng(9); for (let k = 0; k < 46; k++) mix(b, noise(sr, .02 + .03 * r(), 700 + 900 * r(), 500, 1.4, x => (1 - x) ** 2, 20 + k, D), .5, Math.floor(sr * (.15 + 1.05 * Math.sqrt(k / 46)) + r() * 300)); return D.finish(b, sr, .8, .05, .2); }, { vol: .55 });
  audio.add?.('echo_touch', (sr, D) => { const b = noise(sr, 1.1, 1500, 240, .7, x => Math.min(1, x * 14) * Math.exp(-x * 4.6), 7, D); for (let i = 0, ph = 0; i < sr * .4; i++) { const t = i / sr; ph += 6.283 * (52 + 60 * Math.exp(-t * 16)) / sr; b[i] += Math.sin(ph) * Math.exp(-t * 9) * .9 * Math.min(1, t * 300); } return D.finish(b, sr, .85, .002, .2); }, { vol: .6, duck: [.3, .7] });
  audio.add?.('echo_near', (sr, D) => { const L = Math.floor(sr * 2.4), X = Math.floor(sr * .3), b = noise(sr, 2.7, 420, 420, .9, () => 1, 13, D), o = new Float32Array(L); for (let i = 0; i < L; i++) { const k = i < X ? i / X : 1, e = .25 + .75 * Math.sin(Math.PI * ((i / L * 2) % 1)) ** 2; o[i] = (b[i] * k + (i < X ? b[L + i] * (1 - k) : 0)) * e; } let m = 0; for (const x of o) m = Math.max(m, Math.abs(x)); for (let i = 0; i < L; i++) o[i] *= .6 / (m || 1); return o; }, { vol: .5, loop: true });
  audio.add?.('echo_voice', (sr, D) => { const v = D.reverse(D.catVoice(sr, 31, D.CHIRPS[0])), F = new D.Biquad().lp(sr, 1500), b = new Float32Array(v.length + Math.floor(sr * .25)); for (let i = 0; i < v.length; i++) b[i] += F.run(v[i]); for (let i = Math.floor(sr * .09); i < b.length; i++) b[i] += b[i - Math.floor(sr * .09)] * .4; return D.finish(b, sr, .7, .01, .1); }, { vol: .4 });

  const F = [0, 1].map(i => { const f = { i, st: 'off', t: 0, u: 0, k: 0, flat: 0, sh: 1, want: 3, extra: 0, o: blank(), ground: 0, rig: null, warm: false, print: 0 }; if (E) { f.rig = new CatRig(E.bones(i), (o, d, m) => K.col.ray(o, d, m)); f.rig.onStep = l => { if (f.k > .5 && f.flat < .3) E.print(l.pos, l.n, Math.atan2(-f.fx, -f.fz)); }; } return f; }), [A, B] = F, tmp = V(), at2 = V(), dir = V(), me = V();
  let stage = 0, lead = null, dip = 0, sat0 = null, live = 0, shadowOff = false, cp = 0, nearK = 0, voiced = 0;
  const shadow = on => { const b = K.rig.model?.body; if (b && shadowOff === on) { b.castShadow = on; shadowOff = !on; } }, colour = () => { if (!u) return; const k = Math.max(.88 * smooth(0, .5, dip), p.st === 'on' ? .42 * nearK * nearK : 0); if (k > .004) { sat0 ??= u.value; u.value = sat0 * (1 - k); } else if (sat0 !== null) { u.value = sat0; sat0 = null; } };
  const hide = () => { for (const f of F) { f.st = 'off'; f.k = f.flat = f.u = 0; f.extra = 0; } lead = null; dip = nearK = 0; colour(); shadow(true); E?.clear(); };
  C.add?.({ active: true, update(dt, time, ctx) { if (++live > 3 && E?.group.visible) hide(); if (live < 900) E?.update(dt, time, ctx); } });      // the menu, the replay and the end card have ordinary shadows
  p.F = F; p.E = E;

  // ---- the body, from a pose
  const wear = (f, dt) => { const o = f.o; dir.set(0, 0, -1).applyQuaternion(o.q); f.fx = dir.x; f.fz = dir.z; if (o.grounded && !o.wall) f.ground = o.P.y; else if (o.P.y < f.ground) f.ground = o.P.y - .02; if (!E) return; if (f.k > .002) { if (!f.warm) f.rig.reset(o.P, o.q); f.warm = true; f.rig.update(Math.max(dt, 1e-3), o); } else f.warm = false;
    sh.copy(shear).multiplyScalar(f.sh); E.set(f.i, { k: f.k, flat: f.flat, shear: sh, ground: f.ground, vel: o.v, at: o.P, yaw: Math.atan2(-dir.x, -dir.z), air: clamp((o.P.y - f.ground) * 3 + (o.grounded && !o.wall ? 0 : .5), 0, 1) }); };
  const start = (f, want) => { if (f.st !== 'off') return; f.st = 'wait'; f.want = want; f.u = 0; f.k = 0; };
  const sink = (f, then = 'off') => { if (f.st === 'off' || f.st === 'sink') return; if (f.st === 'wait') { f.st = then; return; } f.st = 'sink'; f.then = then; if (f.k > .3) E?.puff(f.i, 14, 1); };
  const firm = (P, d) => { for (const k of [-.3, .22]) { const g = K.floor(at2.copy(P).addScaledVector(d, k)); if (!g || Math.abs(g.point.y - P.y) > .12) return false; } return true; };
  const follow = (f, dt) => { const lag = tape.now - f.t, want = f.want + f.extra;
    if (f.st === 'off') return;
    if (f.st === 'wait') { const t = Math.max(tape.from, tape.now - want + .9); if (tape.now - tape.from < want - .9 || !tape.view(t, f.o)) return; if (!f.o.grounded || f.o.wall || !f.o.solid || f.o.low > .3 || f.o.P.distanceTo(player.P) < 1.3 || !f.o.mv && !firm(f.o.P, tmp.set(0, 0, -1).applyQuaternion(f.o.q))) return; f.t = t; f.st = 'rise'; f.u = 0; f.flat = 1; f.sh = .6; f.ground = f.o.P.y; f.print = 0; }
    if (f.st === 'rise') { f.u += dt / .9; f.k = smooth(0, .3, f.u); f.flat = 1 - smooth(.25, 1, f.u); tape.view(f.t, f.o); f.o.v.set(0, 0, 0); if (f.u >= 1) { f.st = 'run'; f.flat = 0; } }
    // the first time: it hangs on to the paws, grows long, comes loose and stays behind
    else if (f.st === 'stretch') { f.u += dt; f.k = smooth(0, .25, f.u); f.flat = 1; f.sh = 1 + .95 * smooth(.2, 1.5, f.u) + .12 * Math.sin(f.u * 9) * smooth(.4, 1.2, f.u); f.t = tape.now; tape.view(f.t, f.o); if (f.u > 1.5 && player.mode === 'ground' && !player.ride && !player.low && firm(player.P, K.fwd())) { f.st = 'loose'; f.u = 0; audio.play('echo_peel', { vol: .9 }); } }
    else if (f.st === 'loose') { tape.view(f.t, f.o); f.o.v.set(0, 0, 0); f.o.grounded = true; const d = f.o.P.distanceTo(player.P); if (f.u > 0 || d > 2) f.u += dt / 1.15 * (S.peek > 0 ? 3.2 : 1); f.flat = 1 - smooth(.1, .85, f.u); f.sh = 1.95 - 1.1 * smooth(0, .8, f.u); if (d > 2 && !p.told) { p.told = true; ui.toast('Your shadow got up', 'It does what you did. Keep moving'); if (G.on) { S.peek = 1.5; tmp.copy(f.o.P).sub(player.P); S.peekAt = V(player.P.x + tmp.x * .88 - tmp.z * .47, player.P.y, player.P.z + tmp.x * .47 + tmp.z * .88); } audio.play('echo_voice', { vol: .8, pan: K.pan(f.o.P) }); } f.o.look.copy(player.P).sub(f.o.P).normalize(); if (f.u >= 1) { f.flat = 0; if (lag >= f.want) f.st = 'run'; } }
    else if (f.st === 'run') { f.k = Math.min(1, f.k + dt * 3); f.t += dt * (lag > want + .06 ? 1.2 : lag < want - .3 ? .9 : 1); f.t = Math.max(f.t, tape.from); if (!tape.view(f.t, f.o)) { sink(f, 'wait'); return; } f.extra = Math.max(0, f.extra - dt * .22); }
    else if (f.st === 'sink') { f.k -= dt * 3.2; f.t += dt; tape.view(f.t, f.o); if (f.k <= 0) { f.k = 0; f.st = f.then; f.warm = false; } }
    else if (f.st === 'home') { f.u += dt; const rem = Math.max(.03, 1.25 - f.u); f.k = Math.min(1, f.k + dt * 4); f.t = Math.min(tape.now, f.t + dt * (1 + lag / rem)); tape.view(f.t, f.o); f.flat = smooth(.8, 1.25, f.u); f.sh = 1; } };

  // ---- cold paws
  const away = d => { for (const a of [0, .8, -.8, 1.57, -1.57, 2.4, -2.4, 3.14]) { const x = V(d.x * Math.cos(a) - d.z * Math.sin(a), 0, d.x * Math.sin(a) + d.z * Math.cos(a)); if ([.45, .9].every(s => { const g = K.floor(tmp.copy(player.P).addScaledVector(x, s)); return g && Math.abs(g.point.y - player.P.y) < .35; })) return x; } return null; };
  const touch = (o, f) => { p.hits = (p.hits || 0) + 1; p.strike++; p.clean = 0; p.safe = tape.now + 1.7; dip = .85; tmp.copy(player.P); E?.ripple(tmp.setY(tmp.y + .03), player.mode === 'ground' ? player.N : UP); audio.play('echo_touch', { vol: .9 }); for (const g of F) if (g.st === 'run' || g.st === 'rise') { g.extra += 2.5; sink(g, 'wait'); }
    if (p.strike >= 3) { p.tries++; p.strike = 0; K.fall(FALL[(p.tries - 1) % FALL.length]); return; }
    dir.copy(o.v).setY(0); if (dir.lengthSq() < .3) dir.copy(K.fwd()).setY(0); dir.normalize(); const d = player.mode === 'ground' ? away(dir) : null; if (d) K.knock(d); else { K.flow.nick(); K.freeze(.12, .1); audio.play('hiss', { vol: .5 }); if (player.mode === 'ground') { player.v.multiplyScalar(.4); player.speed *= .4; } if (G.fish > 0) ui.steal(); ui.shake(.5); }
    ui.pop(p.strike === 1 ? 'Cold paws' : 'Once more and you are out'); };
  const free = () => player.locked <= 0 && tape.now > p.safe && !/box|swing|sled/.test(player.mode);

  // ---- the one that runs ahead
  const LP = () => ({ st: 'fly', T: tL - 1.05, end: tL + 1.02, u: 0, high: p.runs % 2 === 1 || p.tries % 2 === 1, y: 0, q: Q(), q1: Q(), d: V(), from: V(), s: 0 });
  const ahead = dt => { const L = lead, f = A, o = f.o; L.u += dt; for (const k of NUM) o[k] = 0; for (const k of BIT) o[k] = 0; o.grounded = true; o.wall = o.touch = false; o.grip = null; o.solid = true;
    if (L.st === 'fly') { f.k = Math.min(1, f.k + dt * 4); f.flat = 0; L.T = Math.min(L.end, L.T + dt * 1.85); track.pos(L.T, o.P); track.quat(L.T, o.q); track.vel(L.T, o.v).multiplyScalar(1.7); const m = track.mode(L.T); o.grounded = m === 'ground' || L.T > tL; if (L.T >= L.end) { L.st = 'turn'; L.u = 0; L.q.copy(o.q); L.from.copy(o.P); audio.play('echo_voice', { vol: .9, rate: L.high ? 1.15 : .9, pan: K.pan(o.P) }); ui.toast('It got there first', L.high ? 'Slide under it, or go round' : 'Jump over it, or go round'); } }
    else { L.d.copy(player.P).sub(o.P).setY(0); const d = L.d.length(); if (d > .2) o.look.copy(L.d).divideScalar(d); if (d > .2 && L.st !== 'rush' && L.st !== 'past') { L.d.divideScalar(d); L.q1.setFromAxisAngle(UP, Math.atan2(-L.d.x, -L.d.z)); }
      if (L.st === 'turn') { o.q.slerpQuaternions(L.q, L.q1, smooth(0, .38, L.u)); o.v.set(0, 0, 0); if (L.u > .4) { L.st = 'pose'; L.u = 0; } }
      else if (L.st === 'pose') { o.q.slerp(L.q1, 1 - Math.exp(-9 * dt)); o.v.set(0, 0, 0); if (L.high) o.upright = 1; else { o.low = .8 * smooth(0, .25, L.u); o.crouch = .5; } if (L.u > .7 && d < 4.6 || L.u > 3) { L.st = 'rush'; L.u = 0; L.s = 0; L.from.copy(o.P); L.dir = L.d.clone(); L.len = d; } }
      else { const v = L.high ? 3.6 : 3.4; L.s += v * dt; o.P.copy(L.from).addScaledVector(L.dir, L.s); const g = K.floor(o.P, .5, 1.4); if (g) L.y = g.point.y; else if (L.st === 'rush') { L.st = 'past'; L.u = 0; } o.P.y = L.y; o.q.setFromAxisAngle(UP, Math.atan2(-L.dir.x, -L.dir.z)); o.v.copy(L.dir).multiplyScalar(v); if (L.high) { const h = smooth(0, .26, L.u) * smooth(1.75, 1.25, L.u); o.P.y += .62 * h; o.grounded = h < .05; o.pounce = h; } else { o.low = 1; o.slide = 1; } o.look.copy(L.dir);
        const e = tmp.copy(player.P).sub(o.P), dy = e.y, w = Math.hypot(e.x, e.z), by = e.x * L.dir.x + e.z * L.dir.z;
        if (L.st === 'rush') { if (free() && w < .40 && (L.high ? dy < .3 && dy > -.75 && !(player.slideT > 0 || player.low || player.roll) : dy < .24 && dy > -.3)) { L.st = 'past'; L.u = 0; L.hit = true; touch(o, f); if (!lead) return; } else if (by < -.55 || L.s > 9) { L.st = 'past'; L.u = 0; if (!L.hit && w < 2.4) { audio.play('near_miss', { vol: .6 }); K.say(L.high ? 'Under yourself' : dy > .1 ? 'Over yourself' : 'Round yourself', 320, 'echo'); ui.pop('Got past yourself'); } } }
        else { f.k -= dt * 2.2; if (f.k <= 0) { f.k = 0; lead = null; f.st = 'off'; f.warm = false; p.led = true; return; } } } }
    if (lead && Math.random() < dt * 6) E?.puff(f.i, 1, .5); };

  const act = {
    update(dt) {
      live = 0; const jump = tape.rec(dt); if (p.st === 'gone') { if (dip > 0) { dip -= dt; colour(); } return; } if ((G.cp || 0) !== cp) { cp = G.cp || 0; p.strike = 0; } if (p.strike && (p.clean = (p.clean || 0) + dt) > 14) { p.strike--; p.clean = 0; }
      if (jump && p.st === 'on') { for (const f of F) { f.st = 'off'; f.k = 0; f.extra = 0; f.warm = false; } lead = null; p.safe = tape.now + 1; }
      E?.cat(player.P); if (p.st === 'wait') { if (!(S.near && S.t > p.a && player.mode === 'ground' && !player.ride && tape.size > 8)) return; p.st = 'on'; E?.breed(K.rig.model?.def?.id || 'duman'); A.st = p.told ? 'wait' : 'stretch'; A.u = 0; A.want = 3; if (S.t > tE) A.st = 'off'; }
      shadow(false); const ease = Math.min(1.2, (p.tries || 0) * .4 + (player.stat?.perk?.shadow ? .4 : 0)), t = S.t, two = t > tC && t < tD, scene = A.st === 'stretch' || A.st === 'loose';
      // how far along are we: 3 s, 2.2 s, two of them, one ahead, 2.4 s, home
      if (!lead && !scene && A.st !== 'home') {
        if (t >= tE && player.mode === 'ground') { sink(B); if (A.st === 'run' || A.st === 'rise') { A.st = 'home'; A.u = 0; A.flat = 0; } else if (A.st !== 'sink') { A.st = 'home'; A.u = .85; A.t = tape.now; A.k = 0; } }
        else if (t >= tD + .3 && t < tL + .2 && !p.led) { sink(A); sink(B); if (t > tL - 1.5 && player.mode !== 'box' && A.st === 'off' && t < tL) { lead = LP(); A.u = 0; } }
        else { start(A, 3 + ease); A.want = (t < tB ? 3 : t < tC || two ? 2.2 : 3.2) + ease; if (two) start(B, 4 + ease); else sink(B); B.want = 4 + ease; }
        if (t > tB && t < tC && !p.sB) { p.sB = true; if (A.st === 'run') ui.toast('It knows the way now', 'A little closer than before'); } if (two && B.k > .8 && !p.sC) { p.sC = true; ui.toast('Now there are two', 'Nobody knows whose the other one is'); } }
      if (lead && t > tL + 1.4 && lead.st !== 'past' && lead.st !== 'rush') { lead.st = 'past'; lead.u = 0; lead.dir ||= V(0, 0, 1); lead.from.copy(A.o.P); lead.s = 0; }      // he took another way round
      if (lead) ahead(dt); else follow(A, dt); follow(B, dt); if (p.st !== 'on') return;
      if (A.st === 'home' && (A.u > 1.25 || A.u > .2 && K.world.goal?.pos && K.world.goal.pos.distanceTo(player.P) < 1.9)) { p.n = 1; E?.ripple(tmp.copy(player.P).setY(player.P.y + .03), player.N); E?.puff(0, 12, .7); for (const f of F) { f.st = 'off'; f.k = 0; f.warm = false; wear(f, dt); } E?.ring(player.P, null, 0); p.st = 'gone'; shadow(true); nearK = 0; audio.play('echo_voice', { vol: .7, rate: 1.1 }); K.win(p, p.hits ? 'Your shadow is back' : 'Back without one touch', p.hits ? 900 : 1600); dip = 0; colour(); return; }
      // how long until it is here
      let sec = 9; waiting(dt); for (const f of F) if (f.st === 'run' && !(lead && f === A)) { const pat = wait(); sec = Math.min(sec, Math.max(pat, tape.meets(f.t, player.P))); if (pat > 0) continue; const o = f.o; me.copy(player.P).sub(o.P); if (free() && o.solid && f.k > .8 && !tape.on(o.run, o.t) && Math.abs(me.y) < (player.slideT > 0 ? .22 : .34) && Math.hypot(me.x, me.z) < .33) { touch(o, f); if (p.st !== 'on') return; break; } }
      const w = free() || player.locked > 0 ? smooth(1.7, .35, sec) : 0; nearK += (w - nearK) * (1 - Math.exp(-9 * dt)); if (lead) E?.ring(tmp.copy(A.o.P).setY(A.o.P.y + .012), UP, lead.st === 'pose' ? .9 * smooth(0, .25, lead.u) : 0); else if (nearK > .02) { const g = K.floor(player.P, .3, 1); E?.ring(g ? tmp.copy(g.point).setY(g.point.y + .012) : player.P, g?.normal, g ? nearK : 0); audio.hold?.('echo_near', { vol: .75 * nearK, rate: .85 + .5 * nearK, pan: A.k > 0 ? K.pan(A.o.P) : 0 }); } else E?.ring(player.P, null, 0);
      if (sec < .95 && voiced <= 0) { voiced = 4; audio.play('echo_voice', { vol: .55, rate: .82, pan: K.pan(A.o.P) }); } voiced -= dt; S.chase = Math.max(S.chase, lead ? .75 : sec < 9 ? .25 + .55 * smooth(3, .6, sec) : scene ? .2 : 0);
      if (dip > 0) dip -= dt; colour(); for (const f of F) wear(f, dt);
      if (A.st === 'home') ui.task('Your shadow', 0, 'coming home'); else if (lead) ui.task('Your shadow', .5, lead.st === 'fly' ? 'ahead of you' : lead.high ? 'slide' : 'jump'); else if (sec < 9) ui.task('Your shadow', clamp(1 - (sec - .3) / 2.7, 0, 1), `${sec.toFixed(1)} s behind`); else if (scene || F.some(f => f.st === 'wait' || f.st === 'rise' || f.st === 'sink')) ui.task('Your shadow', 0, scene && A.u <= 0 | A.st === 'stretch' ? 'coming loose' : 'getting up');
    },
    reset(all) { hide(); tape.clear(); p.strike = 0; p.safe = 0; nearK = 0; cp = G.cp || 0; if (all) { p.hits = 0; p.tries = 0; p.told = p.led = p.sB = p.sC = false; p.runs = (p.runs ?? -1) + 1; }
      if (p.st === 'on') { p.st = 'wait'; p.back = !all; } },
  };
  return act;
}
