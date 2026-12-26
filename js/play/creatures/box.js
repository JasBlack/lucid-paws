// The fish box. Every cat knows what to do. Ears and two lit eyes over the rim, a wiggle, a squash, and out.
import * as THREE from 'three';
import { Geo, V, at, lerp, sat, smooth, damp, TAU, hex, rng } from './lib.js';
import { Inst, FAR, BENDS, PATTERNS } from './gad.js';
const PI = Math.PI, W = .21, H = .36, T_ = .006, KR = hex(0xb4824f);
function boxGeo(lo) {
  const g = new Geo(), quad = (a, b, c, d, n, id, z, ao = 1) => { const k = g.verts, U = [[0, 0], [1, 0], [1, 1], [0, 1]]; [a, b, c, d].forEach((p, i) => g.vert(p, n, { col: KR, m: [0, .88, 0, 0], ao: typeof ao === 'number' ? ao : ao[i], x: [U[i][0], U[i][1], z, id] })); g.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const ND = lo ? 1 : 4;   // the walls bow a little when squashed
  for (let f = 0; f < 4; f++) { const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), f * PI / 2), r = (x, y, z) => V(x, y, z).applyQuaternion(q), out = r(0, 0, 1), inn = r(0, 0, -1), i = W - T_;
    for (let k = 0; k < ND; k++) { const y0 = H * k / ND, y1 = H * (k + 1) / ND, base = g.verts; for (const [x, y] of [[-W, y0], [W, y0], [W, y1], [-W, y1]]) g.vert(r(x, y, W), out, { col: KR, m: [0, .88, 0, 0], ao: .55 + .45 * smooth(0, .12, y), x: [(x + W) / (2 * W), y / H, f, 5] }); g.i.push(base, base + 1, base + 2, base, base + 2, base + 3); const b2 = g.verts; for (const [x, y] of [[i, y0], [-i, y0], [-i, y1], [i, y1]]) g.vert(r(x, y, i), inn, { col: KR, m: [0, .92, 0, 0], ao: .10 + .75 * smooth(.05, H, y), x: [(x + W) / (2 * W), y / H, f, 6] }); g.i.push(b2, b2 + 1, b2 + 2, b2, b2 + 2, b2 + 3); }
    quad(r(-W, H, W), r(W, H, W), r(i, H, i), r(-i, H, i), V(0, 1, 0), 6, 9);
    // flap f, hinged at the rim; aX.z = side, id 8..11
    const fl = (y0, s) => { const k = g.verts, l = W * .98; for (const [x, y] of [[-W + .003, 0], [W - .003, 0], [W - .010, l], [-W + .010, l]]) g.vert(r(x, H + y, W - (s > 0 ? 0 : T_)), s > 0 ? out : inn, { col: KR, m: [0, .88, 0, 0], ao: .95, x: [(x + W) / (2 * W), y / l, s, 8 + f] }); g.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }; fl(0, 1); fl(0, -1); }
  quad(V(-W, .003, W), V(W, .003, W), V(W, .003, -W), V(-W, .003, -W), V(0, 1, 0), 6, 9, .12);
  // tape down two sides
  for (const s of [1, -1]) quad(V(-.030, H * .60, s * (W + .0012)), V(.030, H * .60, s * (W + .0012)), V(.030, H, s * (W + .0012)), V(-.030, H, s * (W + .0012)), V(0, 0, s), 7, 0);
  // the tenant: a dark crown with ears and eyes, below the rim until wanted
  const FU = [.030, .026, .026]; g.ball(0, .30, 0, .092, .078, .092, { nu: lo ? 5 : 8, nv: lo ? 8 : 14, col: FU, m: [0, .8, 0, 0], x: [0, 0, 0, 12] });
  for (const s of [1, -1]) { g.surf(3, lo ? 6 : 9, (u, v, o) => { const a = v * TAU, r = .044 * (1 - u * u * .55 - u * .45) + .002; return o.set(s * (.050 + .022 * u) + r * Math.cos(a), .350 + u * .080, .002 + r * .45 * Math.sin(a) - .008 * u); }, { col: (u, v) => v > .08 && v < .42 && u < .8 ? [.42, .16, .13] : FU, m: [0, .8, 0, 0], x: [s, 0, 0, 12] });
    g.ball(s * .036, .328, .074, .0185, .0190, .0130, { nu: lo ? 4 : 6, nv: lo ? 7 : 12, col: [.70, .95, .16], m: [0, .1, 0, 0], x: (u, v, p) => [(p.x - s * .036) / .0185, (p.y - .328) / .019, s, 13] }); }
  return g.build();
}
// aS: tenant 0..1, flap angle (0 shut .. 1 hanging out), squash, blink;  aT: eyes left/right, lid (anticipation), seed, jolt
BENDS.push(/* glsl */`if(id>4.5&&id<13.5){ if(id>7.5&&id<11.5){ float f=id-8.; float a=f*1.5707963; float c=cos(a), s=sin(a); vec3 o=vec3(s*.21,.36,c*.21), ax=vec3(c,0.,-s); vec3 q=p-o; float ang=-1.5+aS.y*(3.1+.35*sin(aT.z*20.+f*2.4))+.10*sin(uT*31.+f*2.)*aT.w; float cc=cos(ang), ss=sin(ang); p=o+q*cc+cross(ax,q)*ss+ax*dot(ax,q)*(1.-cc); n=n*cc+cross(ax,n)*ss+ax*dot(ax,n)*(1.-cc); }
  if(id>11.5){ if(aX.w<12.5&&abs(aX.x)>.5){ p.x+=aX.x*.004*sin(uT*23.)*aT.w; } RY(p,aT.x); RY(n,aT.x); p.y+=mix(-.30,.125,aS.x)-.055*aT.y; p*=vec3(smoothstep(.0,.12,aS.x)); }
  float k=aS.z; float b=1.+.30*k*sin(clamp(p.y/.36,0.,1.)*3.14159); p.y*=1.-.42*k; p.xz*=b; }`);
PATTERNS.push(/* glsl */`if(id>=5.&&id<=11.){ float fz=vX.z; vec2 q=vX.xy; float fib=crN(vec3(q*vec2(26.,190.),fz*7.+id)); float cor=.5+.5*sin(q.x*300.); float flute=smoothstep(1.4,.3,fwidth(q.x)*300.); col*=.93+.13*fib; col*=1.-.07*cor*flute; float st=0.; bool face=id==5.;
  if(id==7.){ col=vec3(.85,.016,.075)*(.9+.2*fib); rough=.28; col=mix(col,vec3(.012,.50,.48),smoothstep(.42,.5,abs(q.x-.5))*.5); }
  else { if(face){ if(fz==0.||fz==2.) st=ink(vec2((q.x-.10)/.80,1.-(q.y-.10)/.46),vec4(0.,0.,256.,128.)); else st=ink(vec2((q.x-.30)/.40,1.-(q.y-.22)/.46),vec4(258.,8.,124.,116.)); float worn=smoothstep(.10,.30,crN(vec3(q*21.,fz+4.))+.12*fib); vec3 dye=fz==0.||fz==2.?vec3(.004,.022,.42):vec3(.80,.012,.06); col=mix(col,dye,st*worn*.92); if(fz==1.||fz==3.){ float nr=length((q-vec2(.82,.80))*vec2(.42,.36))/.040; float nk=smoothstep(1.03,.97,nr); col=mix(col,nazar(nr),nk); rough=mix(rough,.35,nk); } float ed=min(min(q.x,1.-q.x)*.42,(1.-q.y)*.36); col*=1.+.30*smoothstep(.008,.0,ed); float wet=smoothstep(.12,.0,q.y+.10*crN(vec3(q.x*9.,fz,2.))-.05); col*=1.-.38*wet; } else { col*=.92; } if(id>7.5){ float ed=min(min(q.x,1.-q.x)*.42,(1.-q.y)*.2); col*=1.+.30*smoothstep(.007,.0,ed); col*=1.-.25*smoothstep(.10,.0,q.y); } } }
  if(id==13.){ vec2 e=vX.xy; e.x-=vX.z*0.+vS.w*0.; float sl=mix(.16,.34,smoothstep(.0,1.,abs(e.y)))*0.+.20; float d=length(vec2(e.x/sl,e.y/.80)); float iris=smoothstep(.75,.2,length(e)); vec3 ic=mix(vec3(.60,1.,.06),vec3(.86,1.,.10),iris); float pu=smoothstep(1.08,.92,d); float lid=smoothstep(vS.w-.05,vS.w+.05,abs(e.y)); col=ic*(1.-pu); float op=1.-lid; glow+=ic*(1.-pu)*(1.1+1.2*iris)*op; col=mix(vec3(.02),col,op); glow+=vec3(1.4)*smoothstep(.16,.10,length(e-vec2(-.28,.36)))*op; }`);
export function createBox(env) {
  const list = []; let I = null, T = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), UP = V(0, 1, 0), p = V(), s = V(), a = V(), ax = V(), R = rng(61);
  return { list, get active() { return list.length > 0; }, clear() { list.length = 0; if (I) { I.begin(); I.end(); } },
    add(pos, yaw = 0) { I ||= new Inst(env, boxGeo(env.lo), 6, { name: 'box' }); const h = { pos: V().copy(pos), yaw, in: 0, fire: 0, sweep: 0, aim: V(), k: 0, pop: 0, popV: 0, sq: 0, was: 0, tilt: 0, face: yaw, age: 0, seed: R(), fl: .62, flv: 0, ty: 0, hop: 0, hv: 0,
      set(o) { if (o.pos) h.pos.copy(o.pos); if (o.yaw !== undefined) h.yaw = o.yaw; if (o.in !== undefined) h.in = sat(o.in); if (o.aim) h.aim.copy(o.aim); if (o.sweep !== undefined) h.sweep = o.sweep; if (o.fire !== undefined) h.fire = sat(o.fire); } }; list.push(h); return h; },
    update(dt, time, ctx) { T += dt; I.begin(); const cam = ctx.camera?.position; for (const h of list) { const d = cam ? cam.distanceTo(h.pos) : 5; if (d > FAR) continue; const inn = h.in > .5;
        if (h.fire > .01 && h.was <= .01) { h.flv = 26; h.k = 0; h.hv = 1.5; h.sqv = -9; p.copy(h.pos).y += .36; env.burst.puffs(p, env.lo ? 6 : 12, { color: 0xdce6f2, size: .13, speed: 1.4, up: 1.1, life: .8, a: .42 }); a.copy(h.aim).setY(0); env.burst.card(p, 9); } h.was = h.fire;
        const jumped = inn && h.wasIn !== inn; if (jumped) { h.age = 0; h.sqv = 7; h.flv = 9; } h.wasIn = inn; h.age += dt; h.k = damp(h.k, inn ? smooth(.16, .42, h.age) : 0, inn ? 14 : 40, dt);
        // anticipation: it crouches deeper the longer it waits
        const wait = inn ? smooth(.5, 1.6, h.age) : 0, want = inn ? .10 + .34 * wait + .05 * Math.sin(T * 9) * h.k : 0; h.sqv = (h.sqv || 0) + ((want - h.sq) * 420 - (h.sqv || 0) * 17) * dt; h.sq += h.sqv * dt; const fw = inn ? 1.12 : .62 + .02 * Math.sin(T * 1.1 + h.seed * 9); h.flv += ((fw - h.fl) * 260 - h.flv * 9) * dt; h.fl = Math.min(1.16, h.fl + h.flv * dt); h.hv -= 9.8 * dt; h.hop = Math.max(0, h.hop + h.hv * dt); if (h.hop <= 0) h.hv = Math.max(0, h.hv);
        // turn and lean towards the aim
        a.copy(h.aim).setY(0); const has = inn && a.lengthSq() > .01; if (has) { a.normalize(); h.tilt = damp(h.tilt, .30, 9, dt); ax.lerp(p.crossVectors(UP, a), 1 - Math.exp(-dt * 16)); } else h.tilt = damp(h.tilt, 0, 9, dt);
        const wig = inn ? smooth(.2, .5, h.age) * (.04 + .06 * wait) : 0, y = h.yaw + wig * Math.sin(T * 27) + (inn ? 0 : 0); Q.setFromAxisAngle(UP, y); if (h.tilt > .001) Q.premultiply(Q2.setFromAxisAngle(ax.lengthSq() > .01 ? s.copy(ax).normalize() : s.set(1, 0, 0), h.tilt)); p.copy(h.pos); p.y += .004 + h.hop + W * Math.sin(h.tilt) * .9;
        // the tenant stares at the player, then, just before the shot, turns to where it is going
        const wy = has && h.age > 1.05 ? Math.atan2(a.x, a.z) : cam ? Math.atan2(cam.x - h.pos.x, cam.z - h.pos.z) : 0, dy = Math.atan2(Math.sin(wy - h.yaw - h.ty), Math.cos(wy - h.yaw - h.ty)); h.ty += dy * (1 - Math.exp(-dt * 13));
        const bl = (T * .31 + h.seed) % 1 < .035 ? .06 : lerp(1.15, .52, wait); I.put(M.compose(p, Q, s.set(1, 1, 1)), h.k, h.fl, Math.max(-.35, h.sq), bl, h.ty, wait, h.seed, inn ? .3 + wait : 0); }
      I.end(); } };
}
