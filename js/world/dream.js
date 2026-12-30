// Dream roads: ways through a level that exist only on catnip. A rug unrolls into the air, a wall runs down into a ramp, painted storks leave their wall and
// hang in the air as stepping stones. Every part has a place on one long scale (s, metres from the catnip); the road grows ahead of the cat and falls away behind it.
// Pure logic and shapes, no graphics: the test bots run on exactly the same road. The look is in dreamview.js.
//   course.dreams = [{ id, nip: V, parts: [{ type: 'rug' | 'melt', pts, w, wall? } | { type: 'birds', at: [V...], from: [...] } | { type: 'gap', len }], end: V, r, on: name of the checkpoint it leads to, goal? }]
import * as THREE from 'three';
import { SURF } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const STEP = .3, CHUNK = 12, BACK = 11, AHEAD = 13, LAST = 3.2;   // metres between ribs, ribs per solid piece, how much of the road stays behind the cat, how much is always ready in front of it, seconds of warning
export const TURN = 6;   // how many metres of rug are wound up in the roll that the player sees

// a ribbon: ribs with centre, direction, side and up. It leans into its bends
export function ribbon(pts, w = 2.6, { bank = 3.2 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = c.getLength(), n = Math.max(4, Math.ceil(L / STEP)), P = c.getSpacedPoints(n), T = P.map((p, i) => V().copy(P[Math.min(n, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize());
  let B = T.map((t, i) => { const a = T[Math.max(0, i - 3)], b = T[Math.min(n, i + 3)], l = STEP * (Math.min(n, i + 3) - Math.max(0, i - 3)); return clamp((a.x * b.z - a.z * b.x) / l * bank, -.3, .3) * Math.min(1, Math.min(i, n - i) / 9); });
  for (let k = 0; k < 6; k++) B = B.map((b, i) => (B[Math.max(0, i - 1)] + b * 2 + B[Math.min(n, i + 1)]) / 4);
  const R = P.map((p, i) => { const t = T[i], s = V().crossVectors(t, UP).normalize(), u = V().crossVectors(s, t).normalize(); s.applyAxisAngle(t, B[i]); u.applyAxisAngle(t, B[i]); return { p, t, s, u, d: L * i / n }; });
  return { R, L, w, n };
}
// flat in the middle, the rims turned up a little: a paw feels them before it goes over
export const lift = x => .13 * ss(.80, 1, Math.abs(x));
const PROFILE = [-1, -.8, -.27, .27, .8, 1];

export function createDreams({ course, col, player, onEvent = () => { } }) {
  const list = (course.dreams || []).map((d, i) => { let s = 0; const D = { ...d, i, parts: [], len: 0, hops: [], smp: [] };
    for (const q of d.parts) { const p = { ...q, s0: s, k: 0 };
      if (p.type === 'rug' || p.type === 'melt') { p.rib = ribbon(p.pts, p.w); p.s1 = s + p.rib.L; p.bits = []; const R = p.rib.R, hw = p.rib.w / 2;
        for (let a = 0; a < R.length - 1; a += CHUNK) { const b = Math.min(R.length - 1, a + CHUNK), pos = [], ix = [], m = PROFILE.length; for (let k = a; k <= b; k++) for (const x of PROFILE) pos.push(...V().copy(R[k].p).addScaledVector(R[k].s, x * hw).addScaledVector(R[k].u, lift(x)).toArray()); for (let k = 0; k < b - a; k++) for (let x = 0; x < m - 1; x++) { const o = k * m + x; ix.push(o, o + 1, o + m, o + 1, o + m + 1, o + m); }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(ix); p.bits.push({ l: col.add(g, new Uint8Array(ix.length / 3).fill(SURF.WOOD)), s0: s + R[a].d, s1: s + R[b].d }); }
        for (const r of R) D.smp.push([r.p, s + r.d]); }
      else if (p.type === 'birds') { p.bits = []; let last = D.smp.at(-1)?.[0] || p.at[0], t = s; p.set = p.at.map((at, k) => { t += Math.hypot(at.x - last.x, at.z - last.z); last = at; const nx = p.at[k + 1] || d.end, yaw = Math.atan2(-(nx.x - at.x), -(nx.z - at.z)), g = new THREE.CylinderGeometry(1, 1, .05, 10).scale(1.55, 1, 1.0).translate(0, -.025, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(yaw).setPosition(at)), b = { at, yaw, s: t, k: 0, away: 0, l: col.add(g, new Uint8Array(g.index.count / 3).fill(SURF.CLOTH + 1)) }; D.smp.push([at, t]); return b; }); p.s1 = t; }
      else p.s1 = s + p.len;                                        // a stretch of the real city in between
      s = p.s1; D.parts.push(p); }
    D.len = s; { const J = D.smp.filter((q, k) => k && q[0].distanceTo(D.smp[k - 1][0]) > 2 && q[1] - D.smp[k - 1][1] < 9).map(q => D.smp.indexOf(q)); for (const k of J) D.hops.push({ name: `${d.id} ${D.hops.length + 1}`, kind: 'hop', a: V().copy(D.smp[k - 1][0]), b: V().copy(D.smp[k][0]) }); const e = D.smp.at(-1)[0]; if (D.parts.at(-1).type === 'birds') D.hops.push({ name: `${d.id} home`, kind: 'hop', a: V().copy(e), b: V().copy(d.end) }); }
    return D; });
  const S = { list, now: null, s: 0, front: 0, tail: 0, off: 9, warn: 0, t: 0, hops0: null, onRoad: false };
  const solid = (l, on) => { l.on = on; };
  const close = D => { for (const p of D.parts) { p.k = 0; for (const b of p.bits || []) solid(b.l, false); for (const b of p.set || []) { b.k = b.away = 0; solid(b.l, false); } } };
  list.forEach(close);
  // which road starts at this catnip
  S.at = p => list.find(d => d.nip.distanceToSquared(p) < 1) || null;
  S.begin = D => { if (S.now) S.end(false); S.now = D; Object.assign(S, { s: 0, best: 0, front: 0, tail: -1, off: 0, warn: 0, t: 0, lost: 0, landed: false }); if (player.hops) { S.hops0 = player.hops; player.hops = S.hops0.concat(D.hops); } onEvent('begin', D); };
  S.end = won => { const D = S.now; if (!D) return; S.now = null; close(D); S.onRoad = false; player.dream = 0; player.perch = false; if (S.hops0) { player.hops = S.hops0; S.hops0 = null; } onEvent(won ? 'home' : 'gone', D); };
  // left: seconds of catnip that remain
  S.update = (dt, { trip = 0, left = 9 } = {}) => { const D = S.now; if (!D) return; S.t += dt; const P = player.P;
    // where on the road is the cat? Only near where it was, so that a road that bends back never jumps
    let b = 9e9, bs = S.s; for (const [p, s] of D.smp) { if (s < S.s - 9 || s > S.s + 16) continue; const d = p.distanceToSquared(P); if (d < b) { b = d; bs = s; } } S.off = Math.sqrt(b); if (S.off < 3.4) S.s = bs; if (S.s > S.best) S.best = S.s;
    { let k = false; for (const p of D.parts) for (const q of p.set || []) if (Math.abs(q.s - S.s) < .1 && player.onTrip) k = true; player.perch = k && player.mode === 'ground'; }
    S.onRoad = !!player.onTrip && player.mode === 'ground' && S.off < 3; player.dream = clamp((player.dream || 0) + (S.onRoad ? 3 : -1.2) * dt, 0, 1);
    // growth: it runs out ahead by itself, and is never closer than AHEAD to a cat that keeps going
    S.front = Math.min(D.len + 9, Math.max(S.front + 10.5 * dt, (S.s + 3 + (AHEAD - 3) * ss(.25, 1.1, S.t)) * ss(0, .3, S.t))); S.warn = ss(LAST + 1.6, .4, left); const run = left < LAST ? (LAST - left) * 14 : 0; S.tail = Math.max(S.tail, S.best - BACK + run);
    for (const p of D.parts) { if (p.type === 'melt') p.k = clamp(p.k + (S.front > p.s0 - 15 ? dt / 1.7 : 0), 0, 1);
      for (const q of p.bits || []) solid(q.l, trip > .12 && q.s0 > S.tail && (p.type === 'melt' ? p.k > .9 : q.s1 < S.front + .5));
      (p.set || []).forEach((q, k) => { if (S.front > p.s0 - 17 + k * 1.6) q.k = Math.min(1, q.k + dt / 1.9); if (q.s < S.tail) q.away += dt; solid(q.l, trip > .12 && q.k > .97 && q.away < .1); }); }
    // home: on a real roof at the far end
    const e = D.end; if (S.t > 2 && Math.hypot(P.x - e.x, P.z - e.z) < (D.r || 4) && Math.abs(P.y - e.y) < .7 && player.mode === 'ground' && !player.onTrip) return S.end(true);
    // fell off it, or walked away: the road waits a little, then lets go
    S.lost = S.off > 6 ? (S.lost || 0) + dt : 0; if (S.lost > 5 || trip < .05 && S.t > 2.5 && left <= 0) S.end(false); };
  // a point on the road so many metres ahead of the cat
  const at_ = V(); S.ahead = m => { const D = S.now, w = S.s + m; if (!D) return at_.copy(player.P); let a = D.smp[0], b = a; for (const q of D.smp) { b = q; if (q[1] >= w) break; a = q; } return V().copy(a[0]).lerp(b[0], b[1] > a[1] ? clamp((w - a[1]) / (b[1] - a[1]), 0, 1) : 1); };
  S.reset = () => { if (S.now) S.end(false); };
  return S;
}
