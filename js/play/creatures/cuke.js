// A cucumber. That is all it is. It just lies there.
import * as THREE from 'three';
import { Geo, V, lerp, sat, smooth, damp, TAU, hex, rng } from './lib.js';
import { Inst, FAR, BENDS, PATTERNS } from './gad.js';
const PI = Math.PI;
function cukeGeo(lo) { // lies along x, resting on y = 0, 0.34 m
  const g = new Geo(), nu = lo ? 14 : 26, nv = lo ? 10 : 18, c = u => V((u - .5) * .34, .034 + .012 * Math.pow((u - .5) * 2, 2), .020 * Math.cos((u - .5) * 2.6) - .012);
  g.surf(nu, nv, (u, v, o) => { const e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 4.2)), .5), r = .0335 * e * (1 + .05 * Math.sin(u * 9 + 1)), a = v * TAU, q = c(u); return o.set(q.x, q.y + r * Math.cos(a), q.z + r * Math.sin(a)); }, { col: [.028, .125, .018], m: [0, .16, 0, 0], x: (u, v) => [u, v, 0, 14] });
  g.tube([V(.166, .046, -.010), V(.184, .052, -.012), V(.194, .062, -.010)], u => lerp(.0065, .0085, u), 6, { col: hex(0x5e8a2a), m: [0, .7, 0, 0], x: [0, 0, 0, 0] }); g.ball(-.168, .046, -.010, .006, .009, .009, { nu: 4, nv: 7, col: hex(0xa8c42a), m: [0, .8, 0, 0], x: [0, 0, 0, 0] });
  return g.build();
}
PATTERNS.push(/* glsl */`if(id==14.){ float u=vX.x, v=vX.y; float wob=.10*sin(u*31.+v*9.)+.06*sin(u*67.); float st=abs(fract(v*9.+wob*.6)-.5)*2.; float l=smoothstep(.62,.95,st)*smoothstep(.04,.30,min(u,1.-u)+.1*crN(vec3(v*40.,u*9.,1.))); col=mix(col,vec3(.14,.30,.045),l*.75); col=mix(col,vec3(.30,.36,.09),smoothstep(.13,.02,u)*.8); vec2 q=vec2(u*17.,v*11.+.5*mod(floor(u*17.),2.)); vec2 j=vec2(crH(vec3(floor(q),2.)),crH(vec3(floor(q),5.)))-.5; vec2 f=fract(q)-.5-j*.45; float d=length(f*vec2(1.,1.)); float px=smoothstep(1.2,.3,fwidth(u)*17.); float w=smoothstep(.17,.05,d)*px; N=normalize(N+vec3(f*(-4.)*smoothstep(.24,.08,d)*px*.35,0.)); col=mix(col,vec3(.34,.42,.16),smoothstep(.07,.03,d)*px); rough=mix(.13,.34,w); rough+=.10*crN(vLp*60.); float dew=smoothstep(.80,.86,crN(vLp*210.))*px; rough*=1.-.6*dew; col*=1.+.5*dew; glow+=vec3(.03,.10,.015)*fres*.35; }`);
export function createCuke(env) {
  const list = []; let I = null, T = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), p = V(), s = V(1, 1, 1);
  return { list, get active() { return list.length > 0; }, clear() { list.length = 0; if (I) { I.begin(); I.end(); } },
    add(pos, yaw = 0) { I ||= new Inst(env, cukeGeo(env.lo), 4, { name: 'cuke' }); const h = { pos: V().copy(pos), yaw, scare: 0, was: 0, sp: 0, an: 0, y: 0, vy: 0, set(o) { if (o.pos) h.pos.copy(o.pos); if (o.yaw !== undefined) h.yaw = o.yaw; if (o.scare !== undefined) h.scare = sat(o.scare); } }; list.push(h); return h; },
    update(dt, time, ctx) { T += dt; I.begin(); const cam = ctx.camera?.position; for (const h of list) { const d = cam ? cam.distanceTo(h.pos) : 5; if (d > FAR) continue; if (h.scare > .01 && h.was <= .01) { h.sp = 17; h.vy = 1.25; } h.was = h.scare; h.sp *= Math.exp(-2.1 * dt); h.an += h.sp * dt; h.vy -= 9.8 * dt; h.y += h.vy * dt; if (h.y <= 0) { h.y = 0; h.vy = h.vy < -.5 ? -h.vy * .35 : 0; }
        // now and then, when nobody is sure, it rolls two centimetres
        const tw = Math.pow(Math.max(0, Math.sin(T * .73 + h.pos.x)), 60), j = Math.min(1, h.sp / 8); p.copy(h.pos); p.y += h.y + .001; E.set(.24 * tw * Math.sin(T * 9) + .12 * j * Math.sin(T * 61), h.yaw + h.an, .10 * j * Math.sin(T * 47)); I.put(M.compose(p, Q.setFromEuler(E), s)); }
      I.end(); } };
}
