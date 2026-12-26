// A baking tray, borrowed. Black enamel with chips, a steel rim, two handles; sparks on stone and tiles, spray on snow.
import * as THREE from 'three';
import { Geo, V, lerp, sat, damp, TAU, hex, rng, curve } from './lib.js';
import { Inst, PATTERNS } from './gad.js';
export function trayGeo(lo) { // 0.44 wide (x), 0.64 long (z), runs towards -z, bottom at y = 0
  const g = new Geo(), n = lo ? 28 : 52, X = .215, Z = .315, rr = (a, k) => { const c = Math.cos(a), s = Math.sin(a), e = .26, x = Math.sign(c) * Math.pow(Math.abs(c), e), z = Math.sign(s) * Math.pow(Math.abs(s), e); return [x * (X + k), z * (Z + k)]; };
  const ring = (k, y) => (v, o) => { const [x, z] = rr(v * TAU, k); return o.set(x, y + (z < -Z * .7 ? .020 * Math.pow((-z - Z * .7) / (Z * .3 + k), 2) : 0), z); }, a = V(), b = V();
  const band = (f0, f1, o, nu = 1) => g.surf(nu, n, (u, v, q) => { f0(v, a); f1(v, b); return q.copy(a).lerp(b, u); }, o); const E = { col: [.020, .022, .026], m: [.1, .20, 0, 0], x: (u, v) => [u, v, 0, 48] }, S = { col: [.72, .73, .75], m: [1, .28, 0, 0], x: [0, 0, 0, 0] }, mid = (v, o) => o.set(0, .004, 0);
  band(mid, ring(-.035, .004), { ...E, flip: undefined, center: V(0, -1, 0), x: (u, v) => [u, v, 1, 48] }, 3); band(ring(-.035, .004), ring(-.004, .036), { ...E, center: V(0, .3, 0), inside: true }); band((v, o) => o.set(0, 0, 0), ring(-.033, 0), { ...E, center: V(0, 1, 0) }, 2); band(ring(-.033, 0), ring(.001, .036), { ...E, center: V(0, .02, 0) });
  const rim = []; for (let i = 0; i <= n; i++) rim.push(ring(.001, .038)(i / n, V())); g.tube(rim, .0055, lo ? 5 : 7, { ...S, closed: true });
  for (const s of [1, -1]) { const p = []; for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI; p.push(V(Math.cos(t) * .062, .040 + .010 * Math.sin(t) + (s < 0 ? .020 : 0), s * (Z + Math.sin(t) * .036))); } g.tube(p, .0055, 6, S); }
  return g.build();
}
PATTERNS.push(/* glsl */`if(id==48.){ float sp=crN(vLp*vec3(70.,40.,70.)); float ch=smoothstep(.74,.78,crN(vLp*vec3(34.,30.,34.)+3.)*.7+.3*sp); col+=vec3(.05,.055,.065)*smoothstep(.70,.76,crN(vLp*260.)); if(vX.z>.5){ float bk=crN(vLp*vec3(15.,1.,11.)); col=mix(col,vec3(.030,.034,.055),smoothstep(.55,.85,bk)*.7); rough+=.25*smoothstep(.5,.8,bk); float sc=smoothstep(.93,.99,crN(vec3(vLp.x*260.+vLp.z*30.,vLp.z*5.,2.))); col+=vec3(.25)*sc; } col=mix(col,vec3(.16,.12,.10),ch*.8); metal=mix(metal,.8,ch); rough=mix(rough,.5,ch); }`);
export function createTray(env) {
  let I = null, on = false, acc = 0, T = 0; const M = new THREE.Matrix4(), P = V(), Q = new THREE.Quaternion(), one = V(1, 1, 1), S = { speed: 0, snow: false, air: false }, a = V(), b = V(), c = V(), R = rng(15), last = V(), D = V();
  return { get active() { return on || !!I?.m.visible; }, get visible() { return on; }, show(v) { on = !!v; last.set(1e9, 0, 0); }, clear() { on = false; },
    // snow: spray instead of sparks (default: true in a level whose id or `ground` says snow); air: true while it flies
    set(o) { if (o.pos) P.copy(o.pos); if (o.quat) Q.copy(o.quat); if (o.speed !== undefined) S.speed = o.speed; if (o.snow !== undefined) S.snow = o.snow; if (o.air !== undefined) S.air = o.air; }, get snow() { return S.snow; }, set snow(v) { S.snow = v; },
    update(dt) { I ||= (S.snow ||= /snow/.test(env.world?.level?.id || ''), new Inst(env, trayGeo(env.lo), 1, { name: 'tray' })); T += dt; I.begin(); if (on) { const j = .0016 * Math.min(1, S.speed / 6) * (S.air ? 0 : 1); a.copy(P); a.y += j * Math.sin(T * 97); I.put(M.compose(a, Q, one));
        if (last.x < 1e8) D.copy(P).sub(last).multiplyScalar(1 / Math.max(dt, 1e-3)); else D.set(0, 0, 0); last.copy(P); const v = S.speed; if (v > 2 && !S.air) { acc += dt * v * (S.snow ? 3.0 : 4.5) * (env.lo ? .5 : 1); while (acc > 1) { acc--; const s = R() < .5 ? 1 : -1; b.set(s * .20, .006, .10 + .20 * R()).applyQuaternion(Q).add(P); c.set(s * (.5 + R()), 0, 0).applyQuaternion(Q).multiplyScalar(.14 * v).addScaledVector(D, .45); if (S.snow) env.burst.puffs(b, 1, { color: 0xf4f8ff, size: .085, speed: .5, up: .12 * v + .5, life: .62, a: .62, dir: c, grav: 4 }); else { c.multiplyScalar(.6); env.burst.sparks(b, 1, 0xeaff3b, .30 + .03 * v, c); if (R() < .22) env.burst.puffs(b, 1, { color: 0xd5e0ee, size: .07, speed: .3, up: .5, life: .6, a: .20, dir: c }); } } } } I.end(); } };
}
