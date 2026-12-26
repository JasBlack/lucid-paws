// How the body climbs: a wall, a curtain, anything straight up. The front paws reach up in turn and hold wide of the chest, the hind paws tuck up and push,
// the spine bends towards the paw that pulls. catrig.js asks for the pose (step) and hands over the legs (leg) while the claws are in.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => mix(b, a, Math.exp(-k * dt)), fr = x => x - Math.floor(x), TAU = Math.PI * 2;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pw = (x, xs, ys) => { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return mix(ys[i - 1], ys[i], (x - xs[i - 1]) / (xs[i] - xs[i - 1])); return ys[ys.length - 1]; };
const a = V(), b = V(), c = V(), e = V();
// legs in the rig's order: LH RH LF RF. off = beat, top = how far up the wall (from the middle of the body) a paw lands, hang = where it rests, x = how wide it holds
const OFF = [0, .5, .56, .06], TOP = [-.095, -.095, .250, .250], HANG = [-.135, -.225, .150, .232], WIDE = [.080, .080, .088, .088], CATCH = [.12, .09, .07, .045], REACH = .185;
const VS = [.2, 1.15, 2, 3.4], DS = [.72, .60, .50, .38];

export class Climb {
  constructor(probe) { this.probe = probe; this.on = false; this.k = 0; this.ph = 0; this.C = 0; this.go = 0; this.slip = 0; this.t = 0; this.still = 0; this.up = 0; this.freq = 0; this.duty = .6;
    this.rootP = this.chestP = this.rootY = this.chestY = this.rootR = this.chestR = this.h = this.surge = this.side = this.headP = this.headY = this.tail = 0; }
  reset() { this.on = false; this.k = 0; }
  step(dt, I, F, N, Rr, vT) {
    const on = !!I.wall && I.grounded && F.y > .35; if (on && !this.on) { this.fresh = true; this.ph = fr(.94 - .05); this.still = 0; } this.on = on; this.k = damp(this.k, on ? 1 : 0, 15, dt); if (this.k < .002) this.k = 0; if (!this.k) return; this.t += dt; const t = this.t;
    this.cloth = I.cloth?.it?.p ? I.cloth.it : null; const up = vT.dot(F), sd = vT.dot(Rr), v = on ? Math.hypot(up, sd) : 0; this.up = damp(this.up, on ? up : 0, 12, dt); this.moving = on && v > .12 && up > -.25; this.slip = damp(this.slip, on && up <= -.25 ? 1 : 0, 9, dt); this.still = this.moving ? 0 : this.still + dt;
    this.go = damp(this.go, this.moving ? 1 : 0, this.moving ? 14 : 7, dt);
    let duty = pw(v, VS, DS); this.freq = Math.min(5.2, v * duty / REACH); this.duty = Math.min(duty, REACH * this.freq / Math.max(v, .1)); if (this.moving) this.ph = fr(this.ph + this.freq * dt); this.stride = v * this.duty / Math.max(this.freq, .1);
    // C: +1 the right forepaw and the left hind paw are up, -1 the other two. Hanging still it breathes and shifts a little
    const w = TAU * (this.ph + .06), rest = .62 + .10 * Math.sin(t * .9), go = this.go, big = go * ss(.2, 1, v), C = this.C = damp(this.C, mix(rest, Math.cos(w), go), mix(5, 40, go), dt), g = Math.cos(2 * w - .5) * big; // g: +1 gathered, -1 pushed out long
    const br = Math.sin(t * 2.6) * .003, slip = this.slip, wide = ss(3.6, 1.6, v);
    this.rootY = -C * mix(.32, .42, wide) - sd * .10; this.chestY = C * mix(.30, .40, wide) - sd * .16; this.rootR = -C * .20; this.chestR = C * .22;
    const f = .05 + mix(.04, .17, wide) * g + slip * .08; this.rootP = f + .04 * (1 - go); this.chestP = -f * .85 + .07 + (1 - go) * .03; this.h = .108 + .010 * g * wide + br - slip * .012 + .26 * this.k * (1 - this.k); this.surge = .014 * Math.sin(2 * w - .9) * big * mix(.25, 1, wide) - .012 * (1 - go); this.side = -C * .010;
    this.headP = mix(.0 + .12 * Math.sin(t * .7), -.22, go) - slip * .10; this.headY = -sd * .25 + (1 - go) * (1 - slip) * .35 * Math.sin(t * .55) * ss(.5, 1.5, this.still); this.tail = damp(this.tail, -C * mix(.5, mix(.35, .8, wide), go), mix(5, 9, go), dt);
  }
  // the point of a hanging cloth nearest to p, moved along N only. Keeps where on the cloth that is, so a holding paw swings along with it
  #weave(it, p, N, l) { const T = b.copy(it.b).sub(it.a).divideScalar(it.W), o = e.copy(p).sub(it.a); l.cu = clamp(o.dot(T) / it.W, 0, 1); l.cv = clamp((-o.y - it.sag) / it.h, 0, 1); this.#hang(it, l, e); const d = e.sub(p).dot(N); if (Math.abs(d) > .2) return false; p.addScaledVector(N, d); return true; }
  #hang(it, l, out) { const x = l.cu * it.nx, y = l.cv * it.ny, i = Math.min(it.nx - 1, Math.floor(x)), j = Math.min(it.ny - 1, Math.floor(y)), w = it.nx + 1, u = x - i, v = y - j, q = it.p; out.set(0, 0, 0); for (let k = 0; k < 4; k++) { const n = ((j + (k >> 1)) * w + i + (k & 1)) * 3, m = (k & 1 ? u : 1 - u) * (k >> 1 ? v : 1 - v); out.x += q[n] * m; out.y += q[n + 1] * m; out.z += q[n + 2] * m; } return out; }
  // where the wall is under a paw. Where there is nothing to feel the plane through the body counts
  #touch(p, P, N, l, out) {
    if (this.cloth && this.#weave(this.cloth, p, N, l)) { out.copy(N); l.surf = 4; l.solid = false; return l.hit = true; } l.cu = -1;
    for (let j = 0; j < 3; j++) { a.copy(p); if (j) a.lerp(P, j * .28); const d = b.copy(a).sub(P).dot(N); a.addScaledVector(N, .13 - d); const h = this.probe(a, e.copy(N).negate(), .47); if (h && !h.back && h.normal.dot(N) > .35) { p.copy(h.point); out.copy(h.normal); l.surf = h.surf; return l.hit = l.solid = true; } }
    p.addScaledVector(N, -b.copy(p).sub(P).dot(N)); out.copy(N); l.solid = false; l.hit = true; return true; }
  leg(l, i, dt, P, F, N, Rr, vT, onStep) {
    if (l.cwOn !== this || this.fresh) { l.cwOn = this; l.swinging = true; l.sw = 0; l.dur = CATCH[i]; l.held = 0; l.ld = l.fix = l.drag = l.push = false; l.wasAir = l.airInit = l.wasDang = false; if (!l.init) { l.init = true; l.pos.copy(P).addScaledVector(F, HANG[i]); } l.rel.copy(l.pos).sub(P); l.first = true; }
    const p = fr(this.ph + OFF[i]), mv = this.moving, slip = this.slip > .4 && !mv, sd = vT.dot(Rr), zr = b.copy(l.pos).sub(P).dot(F);
    if (slip) { // losing the grip: paws stretched up, claws dragging along with the body
      const z = (i < 2 ? -.125 - (i ? .03 : 0) : .225 - (i === 2 ? .025 : 0)) + .006 * Math.sin(this.t * 37 + i * 2.1); c.copy(l.pos).sub(P); c.addScaledVector(N, -c.dot(N)); e.copy(F).multiplyScalar(z).addScaledVector(Rr, l.s * (WIDE[i] + .010)); c.lerp(e, 1 - Math.exp(-9 * dt)); l.pos.copy(P).add(c); this.#touch(l.pos, P, N, l, l.n); l.swinging = false; l.held = 0; l.first = false; return; }
    if (!l.swinging) { l.held += dt; if (this.cloth && l.cu >= 0) { this.#hang(this.cloth, l, e).sub(l.pos); l.pos.addScaledVector(N, e.dot(N)); } else if (!l.solid) l.pos.addScaledVector(N, -b.copy(l.pos).sub(P).dot(N) * (1 - Math.exp(-20 * dt))); // on cloth: along with the cloth
      const low = TOP[i] - REACH - .045, far = zr < low || zr > TOP[i] + .05 || Math.abs(b.dot(Rr)) > .15; let go = false; if (mv) go = p > this.duty && p < .92 && l.held > .03 || far;
      else if (far || Math.abs(zr - HANG[i]) > .055 && this.still > .05 + i * .06) go = !this.busy || far; if (go) { l.swinging = true; l.sw = 0; l.dur = mv ? clamp((1 - p) / Math.max(this.freq, .5), .07, .30) : .17; l.rel.copy(l.pos).sub(P); l.first = false; } }
    if (l.swinging) {
      l.sw += dt / l.dur; const s = clamp(l.sw, 0, 1), rem = (1 - s) * l.dur, z = mv ? TOP[i] - (l.first && (i === 0 || i === 2) ? .06 : 0) : HANG[i]; l.to.copy(P).addScaledVector(vT, rem).addScaledVector(F, z).addScaledVector(Rr, l.s * WIDE[i] + sd * .03); this.#touch(l.to, P, N, l, l.toN);
      const k = l.front ? 1 - Math.pow(1 - ss(0, .92, s), 1.4) : ss(.02, .95, s), lift = Math.sin(Math.PI * Math.pow(s, .75)) * (l.front ? .034 : .026); c.copy(l.to).addScaledVector(vT, -rem).sub(P); l.pos.copy(P).add(e.copy(l.rel).lerp(c, k)).addScaledVector(N, lift).addScaledVector(Rr, l.s * lift * .5); l.n.lerp(l.toN, .35).normalize();
      if (l.sw >= 1) { l.swinging = false; l.held = 0; l.first = false; l.done = true; l.pos.copy(l.to); l.n.copy(l.toN); onStep?.(l, clamp(.15 + this.up / 8, .1, .6)); }
    }
  }
  after(L) { this.fresh = false; this.busy = false; for (const l of L) if (l.swinging) this.busy = true; }
}
