// White storks (Balloon Dawn): white with black wing tips, long red legs and a long red bill. They soar with splayed fingers and hardly ever beat; they have no voice, so they clap the bill.
// One instanced mesh. The wing is the gull's (three bones, every feather a card), longer and broader; neck, head and legs are their own. Bird space: +z bill, +y up. Span about 2.1 m.
import * as THREE from 'three';
import { Geo, V, lit, mesh, curve, hex, lerp, clamp, smooth, damp, sat, rng, TAU } from './lib.js';
import { BEND } from './gulls.js';
const PI = Math.PI, D = PI / 180, RED = hex(0xdc3a1e), WHITE = hex(0xf3f0ea);
export const BACK = .085;                  // how high above its middle one stands on a stork
// aX = part, a, b, side.  Parts 1 to 5 as in gulls.js, 20 body, 21 neck, 22 head and upper bill, 23 lower bill, 25 thigh, 26 shin, 27 foot
// aM = along, roughness, across, pattern: 1 primary, 2 secondary, 3 covert, 4 tail, 5 body, 6 bill, 7 leg, 8 eye
export function storkGeo(lo) {
  const g = new Geo(), R = rng(12), q = lo ? .55 : 1, n = k => Math.max(2, Math.round(k * q));
  const feather = ({ len, w, c, al, side, pat, z = 0, lead = .5, nu, blunt = 0, part = 1, finger = 0 }) => { const prof = v => Math.min(1, .42 + v * 2.2) * Math.pow(Math.max(0, 1 - Math.pow(v, blunt ? 9 : 5)), .5) * (1 - finger * smooth(.36, .56, v)); g.surf(nu, 2, (u, v, o) => { const a = (v - .5) * 2, W = w * prof(u) * (a < 0 ? lead : 1 - lead) * 2; return o.set(a * W, z - .10 * w * a * a + .02 * len * Math.sin(u * PI), u * len); }, { col: [1, 1, 1], m: (u, v) => [u, .6, v, pat], x: [part, c, al, side], flip: undefined, center: V(0, -9, 0), ao: u => pat === 3 ? 1 : lerp(.7, 1, smooth(0, .5, u)) }); };
  for (const s of [1, -1]) {
    for (let k = 0; k < 9; k++) { const t = k / 8; feather({ len: lerp(.33, .475, Math.pow(t, .7)) - (k === 8 ? .05 : 0), w: lerp(.046, .036, t), c: 2.05 + .93 * t, al: t, side: s, pat: 1, z: -.0018 * k, lead: .36, nu: n(8), blunt: 1, finger: .52 * smooth(.25, .6, t) }); }
    for (let k = 0; k < 13; k++) { const t = k / 12; feather({ len: lerp(.27, .305, Math.sin(t * PI)), w: .046, c: .95 + 1.05 * t, al: t, side: s, pat: 2, z: -.0018 * (k % 3), lead: .42, nu: n(4), blunt: 1, part: 2 }); }
    for (let k = 0; k < 5; k++) feather({ len: .285 + .006 * k, w: .052, c: .12 + .2 * k, al: 0, side: s, pat: 2, z: .003 + .0016 * k, nu: n(4), blunt: 1, part: 2 });
    for (const [N, len, w, z] of [[13, .185, .044, .008], [13, .115, .040, .014]]) for (let k = 0; k < N; k++) { const c = .06 + 2.78 * k / (N - 1); feather({ len, w, c, al: Math.max(0, c - 2) / .8, side: s, pat: 3, z: z + .0014 * (k % 2), nu: 2, part: c > 1.95 ? 4 : 2 }); }
    for (let k = 0; k < 12; k++) { const c = .06 + 2.75 * k / 11; feather({ len: .15, w: .046, c, al: Math.max(0, c - 2) / .8, side: s, pat: 3, z: -.012 - .0014 * (k % 2), nu: 2, part: c > 1.95 ? 4 : 2 }); }
    g.surf(n(14), n(8), (u, v, o) => { const a = v * TAU, k = lerp(1, .34, Math.pow(u, 1.1)); return o.set(Math.sin(a) * .024 * k + .002, Math.cos(a) * .042 * k + .016 * k, 0); }, { col: WHITE, m: [.5, .7, .5, 3], x: u => [3, u * 2.98, 0, s], flip: s < 0 });
  }
  const b = curve([[0, .245, .050, .012, .012], [.06, .232, .046, .050, .052], [.18, .185, .024, .082, .086], [.36, .095, .004, .100, .104], [.56, -.02, .000, .098, .096], [.76, -.14, .010, .072, .064], [.92, -.235, .022, .040, .030], [1, -.285, .026, .012, .010]]);
  g.surf(n(24), n(16), (u, v, o) => { const [z, y, w, h] = b(u), a = v * TAU, c = Math.cos(a); return o.set(w * Math.sin(a), y + h * c, z); }, { col: WHITE, m: [.5, .8, .5, 5], x: [20, 0, 0, 0], ao: (u, v, p) => .70 + .30 * smooth(-.09, .03, p.y) });
  for (let k = 0; k < 11; k++) feather({ len: .20 - .02 * Math.abs(k - 5) / 5, w: .027, c: 0, al: (k - 5) / 5, side: 1, pat: 4, z: .0014 * (5 - Math.abs(k - 5)), nu: n(4), blunt: 1, part: 5 });
  // neck: x and y are the way out from its middle, a is the place along it. Loose plumes at the foot of it
  g.surf(n(18), n(12), (u, v, o) => { const a = v * TAU, r = lerp(.047, .0185, Math.pow(u, .5)) * (1 + .10 * Math.sin(v * TAU * 5) * smooth(.45, 0, u)); return o.set(Math.sin(a) * r, Math.cos(a) * r * 1.06, 0); }, { col: WHITE, m: u => [u, .85, .5, 5], x: u => [21, u, 0, 0], flip: true, ao: u => .82 + .18 * u });
  const up = curve([[0, -.036, .010, .009, .010], [.10, -.020, .012, .026, .030], [.26, .012, .013, .033, .037], [.40, .042, .010, .027, .029], [.50, .066, .006, .0165, .0165], [.75, .185, .003, .0085, .0095], [1, .318, -.002, .0014, .0014]]);
  g.surf(n(22), n(12), (u, v, o) => { const [z, y, w, h] = up(u), a = v * TAU, c = Math.cos(a), bill = smooth(.06, .075, z); return o.set(w * Math.sin(a), y + h * (c < 0 ? c * lerp(1, .15, bill) : c), z); }, { col: (u, v, p) => p.z > .060 ? RED : WHITE, m: (u, v, p) => p.z > .060 ? [u, .30, .5, 6] : [u, .8, .5, 5], x: [22, 1, 0, 0] });
  const dn = curve([[0, .058, -.004, .0150, .0095], [.5, .185, -.003, .0080, .0070], [1, .312, -.004, .0012, .0012]]);
  g.surf(n(10), n(8), (u, v, o) => { const [z, y, w, h] = dn(u), a = v * TAU, c = Math.cos(a); return o.set(w * Math.sin(a), y + h * (c > 0 ? c * .2 : c), z); }, { col: RED, m: [0, .30, .5, 6], x: [23, 1, 0, 0] });
  for (const s of [-1, 1]) g.ball(s * .0285, .019, .022, .0068, .0088, .0088, { nu: lo ? 5 : 8, nv: lo ? 8 : 12, col: [.01, .01, .012], m: [0, .06, .5, 8], x: [22, 1, 0, s] });
  for (const s of [-1, 1]) { const o = { col: RED, m: [0, .5, .5, 7] }; g.surf(n(6), 7, (u, v, p) => { const a = v * TAU, r = lerp(.030, .0085, Math.pow(u, .55)); return p.set(s * .036 + Math.sin(a) * r, -.055 - .17 * u, -.09 + Math.cos(a) * r); }, { ...o, col: u => u < .55 ? WHITE : RED, m: u => u < .55 ? [0, .8, .5, 5] : [0, .5, .5, 7], x: [25, 0, 0, s] }); g.tube([V(s * .036, -.225, -.09), V(s * .036, -.235, -.09), V(s * .036, -.34, -.09), V(s * .036, -.462, -.09)], u => .0072 + .004 * Math.exp(-((u / .06) ** 2)), 6, { ...o, x: [26, 0, 0, s] });
    for (const a of [-.42, 0, .42, PI]) g.tube([V(s * .036, -.462, -.09), V(s * .036 + Math.sin(a) * .035, -.466, -.09 + Math.cos(a) * .035), V(s * .036 + Math.sin(a) * (a > 3 ? .04 : .075), -.470, -.09 + Math.cos(a) * (a > 3 ? .04 : .075))], u => .0055 - .003 * u, 5, { ...o, x: [27, 0, 0, s] }); }
  return g.build();
}
const wing = BEND.replace('vec3(.128,.178,.112)', 'vec3(.215,.290,.175)').replace('p+=vec3(.034,.026,.070)', 'p+=vec3(.062+.028*aN.w,.052+.028*aN.w,.105)').replace('p+=vec3(0.,.020,-.205)', 'p+=vec3(0.,.026,-.235)');
const RX = 'p.yz=vec2(cos(a)*p.y-sin(a)*p.z,sin(a)*p.y+cos(a)*p.z); n.yz=vec2(cos(a)*n.y-sin(a)*n.z,sin(a)*n.y+cos(a)*n.z);';
// aN: head joint y and z, head pitch, how much it stands. aD: bill, legs down, yaw of the neck, -
const BEND2 = /* glsl */`if(aX.x>19.5){ float pt=floor(aX.x+.5); vAl=0.;
    if(pt>24.5){ vec3 hip=vec3(0.,-.055,-.09), kn=vec3(0.,-.225,-.09), ft=vec3(0.,-.462,-.09); float st=aD.y; float sw=aE.w*aX.w; if(pt==27.){ float a=mix(1.25,.10,st); p-=ft; ${RX} p+=ft; } if(pt>25.5){ float a=mix(.05,.34,st)-sw*.4; p-=kn; ${RX} p+=kn; } { float a=mix(1.52,-.24,st)+sw*.3; p-=hip; ${RX} p+=hip; } }
    else if(pt>20.5){ vec2 B0=vec2(.052,.175), B3=aN.xy, hd=vec2(sin(aN.z),cos(aN.z)); float L_=length(B3-B0); vec2 B1=B0+mix(vec2(.02,1.),vec2(.55,.80),aN.w)*L_*mix(.40,.52,aN.w), B2=B3+mix(-hd*L_*.30,vec2(-.13,-.045),aN.w); float k=pt==21.?aX.y:1., j=1.-k; vec2 c=j*j*j*B0+3.*j*j*k*B1+3.*j*k*k*B2+k*k*k*B3, t=normalize(3.*j*j*(B1-B0)+6.*j*k*(B2-B1)+3.*k*k*(B3-B2)); 
      if(pt==21.){ vec2 up=vec2(t.y,-t.x); vec3 nn=normalize(vec3(position.x,0.,0.)+vec3(0.,up.x,up.y)*position.y); p=vec3(position.x,c.x+up.x*position.y,c.y+up.y*position.y); n=nn; }
      else { if(pt==23.){ float a=aD.x*.42; vec3 o=vec3(0.,-.002,.050); p-=o; ${RX} p+=o; } else if(p.z>.05&&aM.w<.85){ float a=-aD.x*.16; vec3 o=vec3(0.,.002,.050); p-=o; ${RX} p+=o; } float a=-aN.z; ${RX} p+=vec3(0.,c.x,c.y); }
      float w=k*k, b=aD.z*w; p.z-=.175; p.xz=vec2(cos(b)*p.x+sin(b)*p.z,-sin(b)*p.x+cos(b)*p.z); n.xz=vec2(cos(b)*n.x+sin(b)*n.z,-sin(b)*n.x+cos(b)*n.z); p.z+=.175; } } else {${wing}}`;
const SURF = /* glsl */`
  float id=floor(vM.w*8.+.5), v=vM.x, u=vM.z*2.-1.; metal=0.; glow=vec3(0.); vec3 white=vec3(.90,.885,.86), blk=vec3(.014,.014,.018); float w=max(fwidth(v),fwidth(u)*.5);
  if(id>=1.&&id<=4.){ float barb=sin((v*1.6-abs(u)*.35)*150.), fine=smoothstep(.06,.01,w), shaft=smoothstep(.08+fwidth(u),.02,abs(u)); float nv=clamp(dot(N,V),0.,1.);
    if(id<=2.){ col=mix(blk,vec3(.045,.040,.065),pow(1.-nv,2.)); col+=vec3(.05,.055,.075)*smoothstep(.45,1.,abs(u))*.5; col=mix(col,vec3(.16,.15,.16),shaft*.35); rough=.46; }
    else { col=white*(.95+.05*smoothstep(.5,1.,v)); col*=1.-.16*smoothstep(.72,1.,abs(u))*smoothstep(.1,.6,v); col=mix(col,col*.72,shaft*.35); }
    col*=1.+.06*barb*fine; ao*=mix(.80,1.,smoothstep(1.,.55,abs(u))); }
  else if(id==5.){ vec3 q=vLp*vec3(46.,46.,24.); if(vX.x>20.5&&vX.x<21.5) q=vec3(vX.y*20.,atan(vLp.x,vLp.y)*2.5,3.); float cell=crN(q+2.5*crN(q*.4)), fine=smoothstep(2.2,.4,fwidth(q.x)+fwidth(q.z)); col=white*(.93+.12*(cell-.5)*fine); ao*=.92+.14*(cell-.5)*fine; if(vX.x>21.5){ vec2 e=vec2(vLp.z-.026,(vLp.y-.017)*1.25); float r=length(e-vec2(clamp(e.x,0.,.03),0.)); col=mix(col,blk*1.6,smoothstep(.0098,.0070,r)*step(.008,abs(vLp.x))); } }
  else if(id==6.){ col=vC.rgb*vC.rgb*(.80+.25*crN(vLp*vec3(90.,90.,30.))); float ln=smoothstep(.0016,.0004,abs(vLp.y+.0015)); col*=1.-.45*ln; ao*=.9; }
  else if(id==7.){ col=vC.rgb*vC.rgb*(.72+.36*step(.42,crN(vLp*vec3(200.,120.,200.)))); }
  else { col=vec3(.008); rough=.05; vec2 e=vec2(vLp.z-.0245,vLp.y-.0225); glow=vec3(1.3)*smoothstep(.0020,.0011,length(e)); col=mix(col,vec3(.20,.10,.05),smoothstep(.0058,.0070,length(vec2(vLp.z-.022,vLp.y-.019)))); }`;
export const SCALE = 1.22;
export function createStorks(env, max = 3) {
  const { group: root, trip, burst, lo } = env, g = storkGeo(lo), at = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, aA = at('aA'), aB = at('aB'), aD = at('aD'), aE = at('aE'), aN = at('aN');
  const m = mesh(g, lit({ trip, key: 'stork', side: THREE.DoubleSide, film: .30, stay: 2.2, vp: 'attribute vec4 aA, aB, aD, aE, aN; varying float vAl;', bend: BEND2, fp: 'varying float vAl;', surf: SURF, sss: 'vM.w*8.>2.5&&vM.w*8.<4.5?vec3(1.5,1.35,1.2):vec3(0.)' }), { count: max }); m.name = 'storks'; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.visible = false; root.add(m);
  const R = rng(8), B = Array.from({ length: max }, () => ({ on: false, pos: V(), vel: V(0, 0, 1), f: V(0, 0, 1), stand: 0, load: 0, cross: 0, clap: 0, yaw: 0, seed: R(), ph: R() * TAU, amp: 0, bank: 0, cat: 0, hy: .1, hz: .42, hp: 0, hyaw: 0, leg: 0, bill: 0, dip: 0, dv: 0, st: 0, ex: 1, fresh: true, fly: 0 }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), X = V(), Y = V(), a = V(), O = V(), s3 = V(1, 1, 1).multiplyScalar(SCALE), pv = Array.from({ length: max }, () => V());
  return { mesh: m, birds: B, tris: g.index.count / 3, get active() { return m.visible; }, show(i, v) { if (v && !B[i].on) B[i].fresh = true; B[i].on = !!v; m.visible = B.some(b => b.on); },
    // cross 0..1: offended, turns to the cat and claps. clap 0..1: the great clatter, head thrown back. load 0..1: a cat stands on it. stand 0..1: on its own feet, facing yaw
    set(i, o) { const b = B[i]; if (o.pos) b.pos.copy(o.pos); if (o.vel) b.vel.copy(o.vel); for (const k of ['stand', 'load', 'cross', 'clap', 'yaw']) if (o[k] !== undefined) b[k] = o[k]; if (o.push) b.dv -= o.push; },
    update(dt, time, ctx) { let n = 0; B.forEach((b, i) => { if (!b.on) return; const st = b.st = b.fresh ? b.stand : damp(b.st, b.stand, 5, dt), sp = b.vel.length(); if (b.fresh) { b.f.copy(b.vel).normalize(); pv[i].copy(b.vel); b.dip = b.dv = 0; }
        a.copy(b.vel).sub(pv[i]).multiplyScalar(dt > 0 ? 1 / dt : 0); pv[i].copy(b.vel); X.crossVectors(Y.set(0, 1, 0), b.f).normalize(); const la = clamp(a.dot(X), -12, 12); if (b.stand > .5) b.f.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)); else if (sp > .3) b.f.lerp(a.copy(b.vel).divideScalar(sp), 1 - Math.exp(-6 * dt)).normalize();
        b.bank = damp(b.bank, (clamp(Math.atan2(la, 9.8), -.6, .6) + .05 * Math.sin(time * .5 + b.seed * 9)) * (1 - st), 3, dt); b.dv += (-b.dip * 70 - b.dv * 7) * dt; b.dip += b.dv * dt;
        // two or three slow beats, then a long glide
        const gust = smooth(.55, .9, Math.sin(time * .62 + b.seed * 12)), want = Math.max(gust * .75, b.load, b.cross * .8, sat(b.vel.y * .5)) * (1 - st); b.amp = damp(b.amp, want, 3, dt); b.ph += dt * TAU * lerp(1.25, 2.1, Math.max(b.load, b.cross * .7)) * smooth(.02, .2, b.amp); const c = Math.cos(b.ph), s = Math.sin(b.ph), dn = Math.max(0, s), us = Math.max(0, -s), A = b.amp;
        const clap = Math.max(b.clap, b.cross); b.ex = damp(b.ex, st > .5 ? .12 * b.clap : lerp(1, .72, us * A), 8, dt); const gl = (1 - A) * (1 - st);
        const f1 = lerp((5 + 34 * A * c) * D, -80 * D + b.clap * .25, st) + gl * Math.sin(time * 1.1 + b.seed * 20) * 1.6 * D - b.bank * .1, f2 = lerp((6 + 22 * A * Math.cos(b.ph - 1.1)) * D, 2 * D, st) + gl * Math.sin(time * 2.3 + b.seed * 9) * 2 * D;
        aA.setXYZW(n, f1, f2, b.ex, 1); aB.setXYZW(n, (3 + 8 * A * (dn - us)) * D * (1 - st), (5 + 14 * A * (dn - us)) * D * (1 - st), (.62 + A * (dn * .8 - us * .5) + .3 * b.load) * (1 - st), lerp(.42 + .3 * Math.abs(b.bank) + .3 * b.load, .10, st));
        // head: straight ahead in the air, on a tall neck on the ground; a cross stork looks round, a proud one throws the head on its own back
        let yw = 0; if (ctx?.cat) { a.copy(ctx.cat).sub(b.pos); const L = a.length(); a.divideScalar(L || 1); yw = clamp(Math.atan2(a.dot(X), a.dot(b.f)), -1.3, 1.3) * smooth(9, 4, L) * Math.max(b.cross, st * (1 - b.clap) * .8, .25); } b.hyaw = damp(b.hyaw, yw, 5, dt);
        const back = st * smooth(.0, 1, b.clap) * (.5 + .5 * Math.sin(time * 1.15 + 1)), hy = lerp(lerp(.060 + .02 * Math.sin(time * .9 + b.seed * 7) + b.cross * .09, .455, st), .36, back), hz = lerp(lerp(.545 - b.cross * .16, .255, st), -.02, back), hp = lerp(lerp(-.05 - b.load * .10 + b.cross * .15, -.22, st), 2.35, back); b.hy = b.fresh ? hy : damp(b.hy, hy, 6, dt); b.hz = b.fresh ? hz : damp(b.hz, hz, 6, dt); b.hp = b.fresh ? hp : damp(b.hp, hp, 6, dt);
        const beat = Math.abs(Math.sin(time * 27 + b.seed * 3)); b.bill = damp(b.bill, clap > .3 ? beat : .02, 60, dt); b.leg = b.fresh ? st : damp(b.leg, Math.max(st, b.load * .10), 5, dt);
        aD.setXYZW(n, b.bill, b.leg, b.hyaw, 0); aN.setXYZW(n, b.hy, b.hz, b.hp, st); aE.setXYZW(n, .04 + .10 * b.load, b.seed, 0, .18 * Math.sin(time * 1.3 + b.seed * 5) * (1 - st) * .4);
        M.lookAt(b.f, O, Y.set(0, 1, 0)); Q.setFromRotationMatrix(M).multiply(Q2.setFromEuler(E.set(-(b.dip * 1.1) + .04 * A * s, 0, -b.bank, 'YXZ'))); a.copy(b.pos); a.y += b.dip - A * .05 * c * (1 - st) + st * .47 * SCALE; M.compose(a, Q, s3); m.setMatrixAt(n, M); b.fresh = false; n++; });
      m.count = n; m.instanceMatrix.needsUpdate = aA.needsUpdate = aB.needsUpdate = aD.needsUpdate = aE.needsUpdate = aN.needsUpdate = true; } };
}
