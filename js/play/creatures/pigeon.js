// The Istanbul pigeon: mostly bread. Hangs in the air on wings that are far too small, stares, gets bopped flat, leaves offended.
import * as THREE from 'three';
import { Geo, V, at, curve, lerp, sat, smooth, damp, TAU, hex, rng, clamp } from './lib.js';
import { Inst, FAR, BENDS, PATTERNS } from './gad.js';
const PI = Math.PI;
// +z forward, origin at the belly's middle; body radius about 0.17 m
function pigeonGeo(lo) {
  const g = new Geo(), n = k => Math.max(4, Math.round(k * (lo ? .62 : 1))), GR = hex(0x7d8797), X = id => ({ x: (u, v) => [u, v, 0, id] });
  const b = curve([[0, -.235, .030, .004, .004], [.10, -.200, .020, .055, .042], [.30, -.105, -.004, .142, .132], [.55, .015, -.012, .172, .168], [.78, .110, .012, .140, .145], [.93, .146, .050, .078, .080], [1, .158, .072, .002, .002]]);
  g.surf(n(12), n(16), (u, v, o) => { const [z, y, w, h] = b(u), a = v * TAU; return o.set(w * Math.sin(a), y + h * Math.cos(a) * (Math.cos(a) < 0 ? .94 : 1), z); }, { col: GR, m: [0, .62, 0, 0], ...X(20) });
  // neck and head in one egg, tiny on that body
  g.surf(n(10), n(12), (u, v, o) => { const a = v * TAU, t = u * PI, r = .062 * Math.sin(t) * (1 + .75 * smooth(.45, .95, u)); return o.set(r * Math.sin(a), .200 + .088 * Math.cos(t) - .02 * u, .150 + r * Math.cos(a) * 1.05 - .030 * smooth(.5, 1, u)); }, { col: hex(0x5d6878), m: [0, .5, 0, 0], ...X(23) });
  g.surf(n(4), n(7), (u, v, o) => o.set(.0165 * (1 - u * .86) * Math.sin(v * TAU), .212 - .010 * u * u + .0125 * (1 - u * .8) * Math.cos(v * TAU), .204 + .050 * u), { col: hex(0x3a3232), m: [0, .4, 0, 0], ...X(24) });
  g.surf(n(3), n(6), (u, v, o) => o.set(.0125 * (1 - u * .8) * Math.sin(v * TAU), .200 - .006 * u + .006 * (1 - u * .7) * Math.cos(v * TAU), .202 + .040 * u), { col: hex(0x4a3634), m: [0, .4, 0, 0], ...X(25) });
  for (const s of [1, -1]) { g.ball(s * .0085, .2265, .214, .0095, .0085, .0110, { nu: 4, nv: 6, col: hex(0xe9e4da), m: [0, .7, 0, 0], ...X(24) });
    // the eyes: large, orange, one looks slightly elsewhere
    g.ball(s * .0440, .238, .188, .0215, .0265, .0265, { nu: n(7), nv: n(10), col: [1, .30, .015], m: [0, .06, 0, 0], x: (u, v, p) => [(p.x - s * .044) / .0215, (p.y - .238) / .0265, (p.z - .188) / .0265, 26] }); }
  // wings: one small paddle each, three feather steps at the tip
  for (const s of [1, -1]) g.surf(n(8), 3, (u, v, o) => { const w = .078 * Math.pow(Math.sin(PI * lerp(.16, .93, u)), .7) * (1 + .10 * Math.sin(u * 40) * smooth(.45, 1, u)); return o.set(s * (.128 + u * .155), .062 + .010 * Math.sin(v * PI) - .012 * u, .030 - u * .035 + (.5 - v) * 2 * w * (v > .5 ? 1.15 : .7)); }, { col: hex(0x8b95a5), m: [0, .6, 0, 0], x: (u, v) => [u, v, s, s > 0 ? 21 : 22], flip: undefined, center: V(s * .2, -1, 0) });
  // tail fan
  g.surf(3, n(8), (u, v, o) => { const a = (v - .5) * 1.05, r = u * .125; return o.set(Math.sin(a) * r, .028 - .012 * u - .010 * Math.abs(v - .5) * u, -.205 - Math.cos(a) * r); }, { col: hex(0x7d8797), m: [0, .62, 0, 0], ...X(28), center: V(0, -1, -.25) });
  // legs: two pink twigs with toes
  const PK = { col: hex(0xff2f5e), m: [0, .5, 0, 0] }; for (const s of [1, -1]) { g.tube([V(s * .055, -.150, .010), V(s * .060, -.212, .006)], .0085, 4, { ...PK, ...X(27) }); for (const a of [-.5, 0, .5, PI]) { const l = a === PI ? .028 : .048; g.tube([V(s * .060, -.212, .006), V(s * .060 + Math.sin(a) * l, -.216, .006 + Math.cos(a) * l)], u => .0075 * (1 - .5 * u), 3, { ...PK, ...X(27) }); } }
  return g.build();
}
// aS: flap angle, wings folded 0..1, squash 0..1, outrage 0..1;  aT: head yaw, head forward bob, feet dangle, beak
BENDS.push(/* glsl */`if(id>19.5&&id<28.5){ if(id<22.5&&id>20.5){ float s=aX.z; vec3 o=vec3(s*.125,.062,.02); p-=o; n*=1.; float fo=aS.y; float a=s*(aS.x*(1.-fo)+.35*aX.x*aS.x*(1.-fo)); RZ(p,a); RZ(n,a); float b=s*1.62*fo; RY(p,b); RY(n,b); float c=-s*1.12*fo; vec3 q=p; RZ(q,c); p=mix(p,q,fo); RZ(n,c); p+=o; p+=vec3(s*.034,.028,-.004)*fo; }
  if(id>22.5&&id<26.5){ if(id>24.5&&id<25.5){ vec3 o=vec3(0.,.204,.200); p-=o; float a=aT.w*.75; RX(p,a); p+=o; } if(id>25.5){ vec3 e=vec3(sign(position.x)*.0440,.238,.188); p=e+(p-e)*(1.+.34*aS.w+.10*aS.z); } vec3 o=vec3(0.,.12,.13); p-=o; float a=aT.x; RY(p,a); RY(n,a); p+=o; p.z+=aT.y; p.y-=abs(aT.y)*.25; }
  if(id>26.5&&id<27.5){ vec3 o=vec3(0.,-.150,.010); p-=o; float a=aT.z; RX(p,a); RX(n,a); p+=o; p.y+=.03*aS.z; }
  float k=aS.z; float yy=p.y; p.y=mix(p.y,-.12+(p.y+.12)*.26,k); p.xz*=1.+.62*k*smoothstep(.34,.0,abs(yy)); n=normalize(n*vec3(1.-.4*k,1.+2.*k,1.-.4*k)); }`);
PATTERNS.push(/* glsl */`if(id>=20.&&id<=28.){ vec3 nk=mix(vec3(.05,.22,.15),vec3(.21,.09,.25),smoothstep(.25,.75,.5+.5*sin(dot(N,V)*7.+vLp.y*30.))); float sc=crN(vLp*vec3(60.,46.,60.));
  if(id==20.){ float up=vLp.y; col=mix(col,vec3(.30,.33,.40),smoothstep(-.02,-.14,up)); col*=.82+.30*sc; float chest=smoothstep(.06,.15,vLp.z+.4*up); col=mix(col,nk,chest*.55); rough=mix(rough,.34,chest); col=mix(col,vec3(.60,.63,.68),smoothstep(-.10,-.19,vLp.z)*smoothstep(-.03,.03,up)); }
  else if(id==23.){ float t=smoothstep(.215,.165,vLp.y); col=mix(col*(.85+.2*sc),nk*1.15,t); rough=mix(rough,.30,t); col=mix(col,vec3(.60,.02,.07),vS.w*.45*(1.-t)); }
  else if(id==21.||id==22.){ float u=vX.x, v=vX.y; float bar=smoothstep(.05,.03,abs(v-.62))+smoothstep(.05,.03,abs(v-.86)); bar*=smoothstep(.02,.10,u)*smoothstep(.80,.66,u); col=mix(col,vec3(.018,.020,.028),clamp(bar,0.,1.)*.95); float tip=smoothstep(.62,.80,u); col=mix(col,vec3(.045,.05,.065),tip); float ft=abs(fract(u*9.+v*.6)-.5); col*=.80+.35*smoothstep(.0,.12,ft); }
  else if(id==28.){ col=mix(col,vec3(.02,.022,.03),smoothstep(.62,.70,vX.x)*smoothstep(.97,.93,vX.x)); col*=.75+.4*smoothstep(0.,.14,abs(fract(vX.y*7.)-.5)); }
  else if(id==26.){ float side=sign(vLp.x); vec3 q=normalize(vX.xyz); vec3 c=normalize(vec3(side*(side>0.?.30:.66),side>0.?.20:-.12,.80)); c=normalize(mix(c,vec3(side*.34,-.05,.94),vS.w)); vec2 e=vec2(q.x*side*.8-q.z*.5,q.y); float d=distance(q,c); float pu=mix(.50,.24,vS.w); col=mix(col,vec3(.82,1.,.045),smoothstep(.30,.0,abs(d-pu-.12))*.6); col=mix(col,vec3(.004),smoothstep(pu+.05,pu-.02,d)); float hi=smoothstep(.17,.11,distance(q,normalize(c+vec3(.16,.26,0.)))); glow+=vec3(.9)*hi; float lid=q.y+.75*(.62-abs(q.x+side*.1))*0.-.62*(q.z*.8-side*q.x)*vS.w*.0+.55*(side*q.x)*0.; float cut=mix(1.10,.42,vS.w); float L_=smoothstep(cut-.03,cut+.03,lid); col=mix(col,vec3(.10,.115,.14),L_); glow*=1.-L_; rough=mix(rough,.6,L_); float rim=smoothstep(.55,.95,-dot(q,normalize(vec3(side*.55,.05,.83)))+.55); col=mix(col,vec3(.50,.02,.07),rim*(1.-L_)); } }`);
export function createPigeon(env) {
  const list = []; let I = null, T = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), p = V(), a = V(), s = V(), R = rng(41);
  const ST = { sit: 0, hover: 1, bop: 2, away: 3 };
  return { list, get active() { return list.length > 0; }, clear() { list.length = 0; if (I) { I.begin(); I.end(); } },
    add(pos, yaw = 0) { I ||= new Inst(env, pigeonGeo(env.lo), 6, { name: 'pigeon' }); const h = { pos: V().copy(pos), yaw, st: 'hover', t: 0, lock: 0, seed: R(), age: 9, last: 'hover', lk: 0, fold: 0, sq: 0, rage: 0, puffed: false, back: 1, vis: 1,
      set(o) { if (o.pos) h.pos.copy(o.pos); if (o.yaw !== undefined) h.yaw = o.yaw; if (o.t !== undefined) h.t = o.t; if (o.lock !== undefined) h.lock = sat(o.lock); if (o.st && o.st !== h.st) { h.last = h.st; h.st = o.st; h.age = 0; h.puffed = false; if (h.last === 'away') h.back = 0; } } }; list.push(h); return h; },
    update(dt, time, ctx) { T += dt; I.begin(); const cam = ctx.camera?.position, cat = ctx.cat; for (const h of list) { h.age += dt; const d = cam ? cam.distanceTo(h.pos) : 5; if (d > FAR) continue; const k = ST[h.st], sd = h.seed, far = d > 22;
        p.copy(h.pos); let yaw = h.yaw, pitch = 0, roll = 0, sc = 1, flap = 0, dang = .25, bob = 0, hy = 0, beak = 0; h.fold = damp(h.fold, k === 0 ? 1 : 0, 12, dt); h.rage = damp(h.rage, k > 1 ? 1 : 0, k > 1 ? 40 : 3, dt); h.back = Math.min(1, h.back + dt * 1.1);
        if (k === 0) { const u = (T * .8 + sd * 7) % 1; bob = .022 * (u < .15 ? u / .15 : u < .75 ? 1 : 1 - (u - .75) / .25) - .01; hy = .8 * Math.sin(Math.floor(T * .7 + sd * 9) * 2.4); p.y += .215; sc = 1 + .012 * Math.sin(T * 3 + sd * 9); }
        else if (k === 1) { flap = .25 + .95 * Math.sin(T * 47 + sd * 40); const w = T * 1.7 + sd * 20; p.y += .035 * Math.sin(w) + .008 * Math.sin(T * 47 + sd * 40 + 1.2); p.x += .02 * Math.sin(w * .7); pitch = -.30 + .06 * Math.sin(w * 1.3); roll = .09 * Math.sin(w * .8 + 1); dang = .55 + .35 * Math.sin(T * 9 + sd * 5); hy = .5 * Math.sin(T * .9 + sd * 11); bob = .006 * Math.sin(T * 6); if (h.back < 1) { const b = 1 - smooth(0, 1, h.back); p.y += b * b * 1.6; p.x += b * Math.sin(sd * 30) * .7; roll += b * .5; sc = .5 + .5 * smooth(0, .3, h.back); } }
        else if (k === 2) { const t = h.age; flap = -.5 + .4 * Math.sin(t * 60); pitch = -.05; beak = 1; dang = 1.3; p.y -= .20 * Math.sin(Math.min(1, t / .30) * PI * .5) * smooth(.9, .2, t); if (!h.puffed) { h.puffed = true; env.burst.feathers(p, env.lo ? 7 : 12, .55); } }
        else { const t = h.age; flap = .1 + 1.15 * Math.sin(t * 38 + sd * 9); const g = sd > .5 ? 1 : -1; a.set(Math.cos(yaw) * g, 0, -Math.sin(yaw) * g); p.addScaledVector(a, t * t * 1.5 + t * .4); p.y += -.12 * Math.sin(Math.min(1, t * 2) * PI) + t * t * .9; yaw += g * 1.35 * smooth(0, .5, t); pitch = -.35; roll = .25 * Math.sin(t * 13); beak = Math.sin(t * 17) > .2 ? .8 : .1; sc = 1 - smooth(1.7, 2.3, t); hy = -g * .8 * smooth(.2, .5, t); dang = .9 + .4 * Math.sin(t * 21); }
        const sq = k === 2 ? (h.age < .07 ? h.age / .07 : .62 + .38 * Math.exp(-(h.age - .07) * 9) * Math.cos((h.age - .07) * 34)) * smooth(1.0, .5, h.age) : 0; h.sq = k === 2 ? sq : damp(h.sq, 0, 14, dt); if (sc < .02) continue;
        E.set(pitch, yaw, roll); I.put(M.compose(p, Q.setFromEuler(E), s.setScalar(sc * (1 + .010 * Math.max(0, d - 6)))), flap, h.fold, h.sq, h.rage, hy, bob, dang * (1 - h.fold), beak);
        // the pounce's promise: four soft arcs that close round the fattest bird
        h.lk = damp(h.lk, k < 2 ? h.lock : 0, h.lock > h.lk ? 12 : 45, dt); if (h.lk > .02) { const q = h.lk, r = lerp(.62, .285, smooth(0, 1, q)) * (1 + .03 * Math.sin(T * 7) * q) + .010 * d; p.y += .02; env.sprites.put(p, r / .86, .82, 1, .045, .95 * q * q, 2, (1 - q) * 1.6 + T * .5, .022 + .0008 * d, .35); } }
      I.end(); } };
}
