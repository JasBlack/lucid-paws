// Big Red, the mother of all vacuums: 4 m tall, a fat bag, two exhaust stacks and three heads. Built from the vacuum's own parts, on the first show().
//   set({ pos, dir, speed, near, eat })  as the vacuum;  hurt 0..1 (jolts when it jumps up, trembles while > 0);
//   phase (if you never set it, every jolt wakes one more head) 0, 1, 2 = one, two, three heads awake and ever more smoke;  3 = beaten: it sighs, sags and falls asleep.
import * as THREE from 'three';
import { V, at, mesh, clamp, lerp, smooth, damp, sat, TAU } from './lib.js';
import { gadMaterial, PATTERNS } from './gad.js';
import { createVacuum } from './vacuum.js';
import { headGeo, bossGeo, PORT2, PORT2_D, STACK, SOCK, SOCK_D, EYE, MOUTH } from './vacuum-geo.js';
PATTERNS.push(`if(id==49.){ vec2 e=abs(vX.xy-.5); float bd=smoothstep(.485,.47,max(e.x,e.y)); float t=ink(vec2(vX.x,1.-vX.y),vec4(256.,128.,256.,128.)); float w=crN(vLp*24.)*.6+crN(vLp*90.)*.4; col*=.62+.6*w; rough+=.25*w; col=mix(col,vec3(.05,.012,.010),max(t*(.75+.4*w),1.-bd)); metal=mix(metal,.1,t); }`);
const K = 1.45, SLOW = .88, HS = .74, UP = V(0, 1, 0);
export function createBigred(env) {
  let vac = null, built = null; const mod = { shake: 0, droop: 0 }, S = { hurt: 0, phase: 0 }, mouths = [V(), V(), V()], group = new THREE.Group(), pc = new THREE.PerspectiveCamera(), pcat = V(), so = { pos: V(), dir: V() }, ctx2 = {};
  const { burst, lo } = env; let auto = true, jolt = 0, T = 0, smokeT = 0;
  function build() {
    if (vac) return; vac = createVacuum(env, { k: K, mod }); const k = vac.kit, extra = mesh(bossGeo(lo), gadMaterial(env.trip, env.world), { count: 1 }); extra.setMatrixAt(0, new THREE.Matrix4()); vac.body.add(extra); const hg = headGeo(true);
    built = [-1, 1].map((s, i) => { const U = { ...k.U, uJaw: { value: .2 }, uLid: { value: 1.2 }, uSpin: { value: 0 } }, uG = { uGaze: { value: V(0, 0, 1) }, uCamL: { value: V(0, 0, 5) }, uPup: { value: .4 }, uHot: { value: 0 } }, hU = k.mkHoseU(), head = mesh(hg, k.mkHead(U)), eye = mesh(k.eyeGeo, k.mkEye(uG), { cast: false }), hose = mesh(k.hoseGeo, k.mkHose(hU)); eye.position.copy(EYE); head.add(eye); head.scale.setScalar(HS); vac.group.add(head, hose);
      return { s, i, U, uG, hU, head, p: V(), v: V(), q: new THREE.Quaternion(), wake: 0, lunge: 9, next: 1.5 + i * 1.3, fresh: true }; });
  }
  const a = V(), b = V(), c = V(), d = V(), tgt = V(), port = V(), sock = V(), sd = V(), pd = V(), p1 = V(), p2 = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  function side(h, dt, cat) {
    const { bP, bQ, F, Rt, local, frames, NH } = vac.kit, want = S.phase >= h.i + 1 && S.phase < 3 ? 1 : 0; h.wake = damp(h.wake, want, 3.5, dt); const w = h.wake * (1 - mod.droop), P0 = PORT2_L[h.i], D0 = PORT2_DL[h.i];
    local(port, P0.x, P0.y, P0.z); pd.copy(D0).applyQuaternion(bQ);
    // awake: it sways above the shoulder and snaps now and then; asleep: chin on the flank, snoring
    h.next -= dt * w * (mod.shake > .1 ? 0 : 1); h.lunge += dt; if (h.next < 0 && w > .8) { h.next = 1.6 + 1.7 * Math.abs(Math.sin(T * 7.7 + h.i)); h.lunge = 0; }
    const l = h.lunge, coil = l < .34 ? smooth(0, .3, l) : 0, snap = l >= .34 && l < .62 ? 1 : 0, ph = T * 1.35 + h.i * 2.1;
    tgt.copy(bP).addScaledVector(Rt, h.s * (1.55 + .22 * Math.sin(ph))).addScaledVector(F, .75 + .3 * Math.sin(ph * 1.4)).addScaledVector(UP, .75 + .22 * Math.sin(ph * 2)); a.copy(cat).sub(tgt); const L = Math.max(.1, a.length()); if (coil) tgt.addScaledVector(a, -.5 * coil / L).y += .25 * coil; if (snap) tgt.addScaledVector(a, Math.min(1.5, L - .6) / L);
    if (mod.shake > 0) tgt.addScaledVector(Rt, Math.sin(T * 17 + h.i * 2) * .5 * mod.shake).y += .3 * mod.shake;
    b.copy(bP).addScaledVector(Rt, h.s * .98).addScaledVector(F, .42).addScaledVector(UP, -.34 + .035 * Math.sin(T * 1.9 + h.i)); if (mod.droop > 0) b.y = lerp(b.y, bP.y - .52, mod.droop); tgt.lerp(b, 1 - smooth(0, 1, w));
    if (h.fresh) { h.p.copy(tgt); h.v.set(0, 0, 0); } else h.p.add(d.copy(bP).sub(h.b0)); (h.b0 ||= V()).copy(bP); const om = snap ? 20 : 8; c.copy(tgt).sub(h.p); if (c.lengthSq() > 36) { h.p.copy(tgt); h.v.set(0, 0, 0); } h.v.addScaledVector(c, om * om * dt).multiplyScalar(Math.exp(-dt * om * 1.35)); h.p.addScaledVector(h.v, dt);
    a.copy(cat).sub(h.p).normalize(); b.copy(F).addScaledVector(Rt, h.s * .35).addScaledVector(UP, -.18); a.lerp(b, 1 - .9 * w).normalize(); b.crossVectors(UP, a).normalize(); c.crossVectors(a, b); M.makeBasis(b, c, a); Q.setFromRotationMatrix(M).multiply(q2.setFromAxisAngle(Z, h.s * lerp(-.45, .22 * Math.sin(ph + 1), w) + mod.shake * .8 * Math.sin(T * 21 + h.i))); if (h.fresh) h.q.copy(Q); else h.q.slerp(Q, 1 - Math.exp(-dt * 11)); h.fresh = false;
    h.head.position.copy(h.p); h.head.quaternion.copy(h.q); const nap = .10 + .10 * Math.sin(T * 1.9 + h.i); h.U.uJaw.value = damp(h.U.uJaw.value, lerp(nap, coil ? 1 : snap ? (l > .5 ? 0 : 1.1) : .18 + .1 * Math.sin(T * 3.3 + h.i), w) + mod.shake * .7, 16, dt); h.U.uLid.value = damp(h.U.uLid.value, lerp(1.25, .22 + (coil ? .2 : 0), w), 9, dt); h.U.uSpin.value = (h.U.uSpin.value + dt * 16 * w) % TAU; h.uG.uHot.value = lerp(.05, .8 + (coil ? .7 : 0), w); h.uG.uPup.value = damp(h.uG.uPup.value, coil ? .1 : .45 + mod.shake * .5, 9, dt);
    h.head.updateWorldMatrix(true, false); h.head.worldToLocal(a.copy(cat).multiplyScalar(K)).sub(EYE).normalize(); a.z = Math.max(a.z, .4); a.x = clamp(a.x, -.55, .55); a.y = clamp(a.y, -.45, .4); h.uG.uGaze.value.lerp(a.normalize(), 1 - Math.exp(-dt * 14)); if (ctx2.camera) h.head.worldToLocal(h.uG.uCamL.value.copy(pc.position).multiplyScalar(K)).sub(EYE);
    mouths[h.i + 1].copy(MOUTH).multiplyScalar(HS).applyQuaternion(h.q).add(h.p).multiplyScalar(K);
    // its hose
    sock.copy(SOCK).multiplyScalar(HS).applyQuaternion(h.q).add(h.p); sd.copy(SOCK_D).applyQuaternion(h.q); port.addScaledVector(pd, .10); const D = sock.distanceTo(port), sl = clamp(2.1 - D, 0, 1.5); p1.copy(port).addScaledVector(pd, .35 + sl * .45 + D * .1); p2.copy(sock).addScaledVector(sd, .25 + sl * .42 + D * .1).addScaledVector(Rt, h.s * .25 * sl); const P = h.hU.uP.value;
    for (let i = 0; i < NH; i++) { const t = i / (NH - 1), u = 1 - t, W = Math.sin(Math.PI * t) * .07 * (.3 + w); a.set(0, 0, 0).addScaledVector(port, u * u * u).addScaledVector(p1, 3 * u * u * t).addScaledVector(p2, 3 * u * t * t).addScaledVector(sock, t * t * t).addScaledVector(F, W * Math.sin(T * 2.7 - t * 6 + h.i)).addScaledVector(UP, W * .6 * Math.sin(T * 3.3 - t * 7)); P[i].set(a.x, a.y, a.z, .80); } frames(P, h.hU.uS.value, F);
  }
  const Z = V(0, 0, 1), q2 = new THREE.Quaternion(), PORT2_L = [PORT2(-1), PORT2(1)], PORT2_DL = [PORT2_D(-1), PORT2_D(1)], STACK_L = [STACK(-1), STACK(1)], puffO = { color: 0x474b5c, size: .30, speed: .25, up: 1.6, life: 1.6, a: .5, dir: V() };
  const api = { mouths, get mouth() { return mouths[0]; }, get group() { return vac?.group || group; }, get body() { return vac?.body; }, get head() { return vac?.head; }, get striking() { return !!vac?.striking; }, get active() { return !!vac?.active; }, get awake() { return S.phase >= 3 ? 0 : 1 + Math.min(2, S.phase); }, build,
    show(v) { if (!v) { vac?.show(false); return; } build(); if (!vac.active) { for (const h of built) h.fresh = true; S.hurt = mod.shake = mod.droop = 0; auto = true; S.phase = 0; } vac.show(true); },
    set(o) { build(); if (o.pos) so.pos.copy(o.pos).multiplyScalar(1 / K); if (o.dir) so.dir.copy(o.dir); vac.set({ ...(o.pos && { pos: so.pos }), ...(o.dir && { dir: so.dir }), ...(o.speed !== undefined && { speed: o.speed / K / SLOW }), ...(o.near !== undefined && { near: o.near }), ...(o.eat !== undefined && { eat: o.eat }), ...(o.belly !== undefined && { belly: o.belly }), ...(o.act !== undefined && { act: o.act && Object.assign(actK, o.act, { hold: holdK.copy(o.act.hold).multiplyScalar(1 / K), gaze: gazeK.copy(o.act.gaze).multiplyScalar(1 / K) }) }) });
      if (o.phase !== undefined) { S.phase = o.phase; auto = false; } if (o.hurt !== undefined) { const h = sat(o.hurt); if (h > S.hurt + .3) { jolt = 1; if (auto) S.phase = Math.min(2, S.phase + 1); } S.hurt = h; } },
    update(dt, time, ctx = {}) { const e = dt * SLOW; T += e; const cam = ctx.camera; ctx2.camera = null; if (cam) { pc.position.copy(cam.position).multiplyScalar(1 / K); pc.quaternion.copy(cam.quaternion); pc.fov = cam.fov; pc.aspect = cam.aspect; ctx2.camera = pc; } ctx2.cat = ctx.cat ? pcat.copy(ctx.cat).multiplyScalar(1 / K) : null;
      mod.shake = damp(mod.shake, S.hurt, S.hurt > mod.shake ? 30 : 6, dt); if (mod.shake < .004) mod.shake = 0; mod.droop = damp(mod.droop, S.phase >= 3 ? 1 : 0, S.phase >= 3 ? 1.6 : 4, dt); if (mod.droop < .004) mod.droop = 0;
      const k = vac.kit; if (jolt) { jolt = 0; k.kick(16); k.local(a, 0, .9, -.6).multiplyScalar(K); burst.sparks(a, 26, 0xeaff3b, 2.2); puffO.size = .42; puffO.color = 0xc9d4e4; puffO.speed = 2.4; puffO.up = 1.4; burst.puffs(a, 9, puffO); burst.feathers(a, 7, .3); burst.card(a, 10, 0x5f7392); }
      vac.update(e, time, ctx2); mouths[0].copy(vac.mouth).multiplyScalar(K); const cat = ctx2.cat || c.copy(k.bP).addScaledVector(k.F, 4); catK.copy(cat); for (const h of built) side(h, e, catK);
      // the stacks chug: grey while it works, black when furious or hit, white sighs when beaten
      smokeT -= dt; if (smokeT < 0) { const f = sat(S.phase / 2), done = S.phase >= 3; smokeT = done ? .34 : lerp(.24, .10, Math.max(f, mod.shake)) * (lo ? 1.8 : 1); const i = (T * 97 | 0) & 1, s = STACK_L[i]; k.local(a, s.x, s.y + .06, s.z).multiplyScalar(K); puffO.size = lerp(.17, .27, f); puffO.color = done ? 0xffffff : f > .6 || mod.shake > .2 ? 0x1c1f33 : 0x707a90; puffO.speed = .25; puffO.up = done ? .9 : 1.9 + f; puffO.life = 1.5; puffO.dir.set(0, .6, 0); burst.puffs(a, 1, puffO); puffO.dir.set(0, 0, 0); } } };
  const catK = V(), actK = {}, holdK = V(), gazeK = V(); return api;
}
