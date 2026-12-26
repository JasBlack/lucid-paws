// Yellow-legged gulls of the Bosphorus. One instanced mesh for all six: every feather hangs on a three-bone wing (humerus, forearm, hand)
// that is posed in the vertex shader from a few numbers per bird: beat, fold, twist, tail, legs, beak.
// Bird space: +z beak, +y up, wings along x; body about 0.6 m, span about 1.35 m.
import * as THREE from 'three';
import { Geo, V, lit, mesh, curve, hex, lerp, clamp, smooth, damp, sat, rng, TAU } from './lib.js';
import { sardineGeo, goldMaterial } from './sardine.js';
const PI = Math.PI, MAX = 6, D = PI / 180;
const WHITE = hex(0xeef2f8), GREY = hex(0x848f9c), YEL = hex(0xf4e21c), LEG = hex(0xf0e02c);

// aX = part, chain position c (0 shoulder, 1 elbow, 2 wrist, 3 finger tip), spread angle or index, side
// aM = along 0..1, roughness, across 0..1, pattern: 1 primary, 2 secondary, 3 covert, 4 tail, 5 body, 6 beak, 7 leg, 8 eye
export function gullGeo(lo, more) {   // more: { fat(z), add(geo, feather) } for a relative with a bigger dinner (gullking.js)
  const g = new Geo(), R = rng(5);
  const feather = (o) => { const { len, w, c, al, side, pat, z = 0, lead = .5, nu, blunt = 0, part = 1 } = o; // length along +z of the feather's own frame
    const prof = v => Math.min(1, .42 + v * 2.2) * Math.pow(Math.max(0, 1 - Math.pow(v, blunt ? 9 : 5)), .5);
    g.surf(nu, 2, (u, v, q) => { const a = (v - .5) * 2, W = w * prof(u) * (a < 0 ? lead : 1 - lead) * 2; return q.set(a * W, z - .10 * w * a * a + .02 * len * Math.sin(u * PI), u * len); }, { col: [1, 1, 1], m: (u, v) => [u, .62, v, pat], x: [part, c, al, side], flip: undefined, center: V(0, -9, 0), ao: u => pat === 3 ? 1 : lerp(.72, 1, smooth(0, .5, u)) }); };
  for (const s of [1, -1]) {
    const nP = 10, q = lo ? .6 : 1, n = k => Math.max(2, Math.round(k * q));
    for (let k = 0; k < nP; k++) { const t = k / (nP - 1); feather({ len: lerp(.20, .325, Math.pow(t, .8)) - (k === 9 ? .012 : 0), w: lerp(.028, .021, t), c: 2.05 + .93 * t, al: t, side: s, pat: 1, z: -.0012 * k, lead: .34, nu: n(6), blunt: t < .4 }); }   // primaries
    for (let k = 0; k < 11; k++) { const t = k / 10; feather({ len: lerp(.172, .192, Math.sin(t * PI)), w: .031, c: 1.06 + .92 * t, al: t, side: s, pat: 2, z: -.0012 * (k % 3), lead: .42, nu: n(4), blunt: 1, part: 2 }); }
    for (let k = 0; k < 4; k++) feather({ len: .188 + .008 * k, w: .034, c: .18 + .25 * k, al: 0, side: s, pat: 2, z: .002 + .0012 * k, nu: n(4), blunt: 1, part: 2 });
    for (let k = 0; k < 14; k++) feather({ len: .108, w: .025, c: .1 + 2.75 * (k / 13), al: Math.max(0, k / 13 * 2.75 - 1.95) / .8, side: s, pat: 3, z: .0055 + .001 * (k % 2), nu: n(3), part: k / 13 * 2.75 > 1.95 ? 4 : 2 });       // greater coverts
    for (let k = 0; k < 14; k++) feather({ len: .062, w: .024, c: .05 + 2.8 * (k / 13), al: Math.max(0, k / 13 * 2.8 - 1.95) / .8, side: s, pat: 3, z: .0095 + .001 * (k % 2), nu: 2, part: k / 13 * 2.8 > 1.95 ? 4 : 2 });
    for (let k = 0; k < 12; k++) feather({ len: .088, w: .029, c: .1 + 2.7 * (k / 11), al: Math.max(0, k / 11 * 2.7 - 1.95) / .8, side: s, pat: 5, z: -.009 - .001 * (k % 2), nu: 2, part: k / 11 * 2.7 > 1.95 ? 4 : 2 });      // under wing, white
    // muscle and skin along the bones
    g.surf(lo ? 8 : 15, lo ? 5 : 7, (u, v, o) => { const a = v * TAU, k = lerp(1, .32, Math.pow(u, 1.2)); return o.set(Math.sin(a) * .0135 * k + .001, Math.cos(a) * .026 * k + .010 * k, 0); }, { col: (u, v) => Math.sin(v * TAU) > -.35 ? GREY.map(c => c * 1.02) : WHITE, m: (u, v) => [.5, .7, .5, 3], x: (u) => [3, u * 2.98, 0, s], flip: s < 0 });
  }
  // body, neck and head in one loft: z, y, half width, half height
  const b = curve([[0, .262, .030, .011, .010], [.05, .250, .034, .025, .024], [.13, .218, .041, .0345, .036], [.22, .180, .036, .035, .037], [.32, .132, .020, .043, .045], [.46, .055, .004, .066, .068], [.60, -.03, .000, .071, .070], [.75, -.12, .008, .054, .050], [.90, -.205, .016, .028, .023], [1, -.262, .018, .010, .008]]);
  g.surf(lo ? 16 : 27, lo ? 10 : 16, (u, v, o) => { const [z, y, w0, h0] = b(u), k = more?.fat(z) ?? 1, w = w0 * k, h = h0 * k, a = v * TAU, c = Math.cos(a), s = Math.sin(a); return o.set(w * s, y + h * c - (c < 0 ? .006 * Math.sin(u * PI) : 0), z); }, { col: (u, v, p) => WHITE, m: [.5, .78, .5, 5], x: (u, v, p) => [0, smooth(.10, .20, p.z), smooth(-.015, .032, p.y - .004) * smooth(.095, .055, p.z) * smooth(-.20, -.13, p.z), 0], ao: (u, v, p) => .72 + .28 * smooth(-.06, .02, p.y) });
  // tail fan
  for (let k = 0; k < 12; k++) feather({ len: .152 - .010 * Math.abs(k - 5.5) / 5.5, w: .017, c: 0, al: (k - 5.5) / 5.5, side: 1, pat: 4, z: .0011 * (5.5 - Math.abs(k - 5.5)), nu: lo ? 2 : 4, blunt: 1, part: 5 });
  // beak: hooked upper half, lower half with the red spot
  const up = curve([[0, .250, .0125, .0125, .0110], [.35, .280, .0085, .0145, .0085], [.7, .303, .0030, .0145, .0052], [.92, .314, -.0040, .0085, .0024], [1, .3155, -.0090, .0030, .0008]]);
  g.surf(lo ? 5 : 9, 8, (u, v, o) => { const [z, , h, w] = up(u), a = v * TAU; return o.set(w * Math.sin(a), .029 + (up(u)[1] - .0085) + h * .5 * Math.cos(a) + .003, z); }, { col: YEL, m: (u) => [u, .28, .5, 6], x: [6, 1, 0, 0] });
  const dn = curve([[0, .250, .0200, .0090, .0098], [.45, .284, .0185, .0095, .0072], [.75, .302, .0190, .0075, .0045], [1, .311, .0215, .0015, .0010]]);
  g.surf(lo ? 4 : 8, 8, (u, v, o) => { const [z, y, h, w] = dn(u), a = v * TAU; return o.set(w * Math.sin(a), y + h * .5 * Math.cos(a) - .001, z); }, { col: (u, v, p) => smooth(.0125, .0085, Math.hypot(p.z - .298, (p.y - .0155) * 1.2)) > .5 ? hex(0xff2f5e) : YEL, m: [0, .28, .5, 6], x: [7, 1, 0, 0] });
  g.surf(3, 8, (u, v, o) => o.set(.0088 * Math.sin(v * TAU) * u, .0235 + .0030 * Math.cos(v * TAU) * u, .256 + .020 * (1 - u)), { col: hex(0xff2f5e), m: [0, .4, .5, 6], x: [7, 1, 0, 0] });
  for (const s of [-1, 1]) g.ball(s * .0262, .0465, .228, .0085, .0098, .0098, { nu: lo ? 5 : 8, nv: lo ? 8 : 12, col: YEL, m: [0, .08, .5, 8], x: [6, 1, 0, s] });
  // legs and webbed feet, hinged at the hip
  for (const s of [-1, 1]) { const o = { col: LEG, m: [0, .5, .5, 7], x: (u) => [8, 0, 0, s] }; g.tube([V(s * .026, -.045, -.045), V(s * .028, -.085, -.052), V(s * .028, -.135, -.040)], u => .0062 - .002 * u, 5, o); g.surf(4, 4, (u, v, q) => { const a = (v - .5) * 1.25, l = .062 * u * (.86 + .14 * Math.cos(a * 9.5)); return q.set(s * .028 + Math.sin(a) * l, -.137 - .010 * u - .003 * Math.cos(a * 9.5) * u, -.040 + Math.cos(a) * l); }, { ...o, flip: false, x: [9, 0, 0, s], center: V(0, 9, 0) }); }
  more?.add(g, feather);
  return g.build();
}

export const BEND = /* glsl */`
  float part=floor(aX.x+.5), sd=aX.w; vAl=aX.z;
  if(part>=1.&&part<4.5){
    float ex=aA.z, f1=aA.x, f2=aA.y, hs=aA.w; vec3 L=vec3(.128,.178,.112);
    float th=mix(1.50,.30,ex), tu=mix(-1.32,-.20,ex), tm=mix(1.62,.16,ex);                    // folded .. spread, angles back from the wing axis
    vec2 e0=vec2(cos(th),-sin(th))*L.x, e1=e0+vec2(cos(tu),-sin(tu))*L.y, em=vec2(cos(tm),-sin(tm))*L.z; float c=aX.y; vec2 r; vec2 h=vec2(0.);
    if(c<1.) r=e0*c; else if(c<2.) r=mix(e0,e1,c-1.); else { r=e1; h=em*(c-2.); }
    float hand=smoothstep(1.75,2.15,c), fa=f1, fh=f1+f2, f=mix(fa,fh,hand);
    vec3 root=vec3(r.x*cos(fa),r.x*sin(fa),r.y)+vec3(h.x*cos(fh),h.x*sin(fh),h.y); vec3 X=vec3(cos(f),sin(f),0.), Y=vec3(-sin(f),cos(f),0.), Z=vec3(0.,0.,1.);
    float al; if(part==1.||part==4.) { float k=aX.z; al=tm+mix(.10*(1.-k),mix(1.30,.02,pow(k,.85)),ex*hs); al=mix(al,1.52,part==4.?.25:0.); } else al=mix(1.50,1.56-.10*(c-1.5),ex);
    vec3 dir=X*cos(al)-Z*sin(al); float tw=mix(aB.x,aB.y,hand); vec3 up=Y; vec3 d2=dir*cos(tw)+up*sin(tw), u2=up*cos(tw)-dir*sin(tw); vec3 ac=cross(d2,u2);
    if(part==3.){ p=root+u2*position.x+(X*sin(al)*0.+Z)*position.y*cos(tw)+up*position.y*-sin(tw); n=normalize(u2*normal.x+Z*normal.y+X*normal.z*.2); }
    else { float v=position.z; float fl=aB.z*v*v*(part==1.?.50+.75*aX.z:.25); p=root+ac*position.x+u2*(position.y+fl)+d2*v; n=normalize(ac*normal.x+u2*normal.y+d2*(normal.z-fl*0.-2.*aB.z*v*(part==1.?.9:.25))); }
    p+=vec3(.034,.026,.070); if(sd<0.){ p.x=-p.x; n.x=-n.x; }
    p.y+=aE.z*.3;
  } else if(part==5.){ float a=aX.z*mix(.10,.92,aB.w); vec3 d=vec3(sin(a),0.,-cos(a)), ac=vec3(cos(a),0.,sin(a)); float cp=cos(aE.x), sp=sin(aE.x); p=d*(position.z+.0)+ac*position.x+vec3(0.,position.y-.22*aX.z*aX.z*.05,0.); n=d*normal.z+ac*normal.x+vec3(0.,normal.y,0.); p.yz=vec2(p.y*cp-p.z*sp,p.y*sp+p.z*cp); n.yz=vec2(n.y*cp-n.z*sp,n.y*sp+n.z*cp); p+=vec3(0.,.020,-.205); }
  else if(part>=8.){ float a=mix(1.75,-.25,aD.y)+aX.w*aE.w*.5; vec3 o=vec3(0.,-.045,-.045); if(part==9.) { vec3 k=vec3(0.,-.137,-.040); float b=mix(-1.5,.55,aD.y); p-=k; p.yz=vec2(cos(b)*p.y-sin(b)*p.z,sin(b)*p.y+cos(b)*p.z); p.x=aX.w*.028+(p.x-aX.w*.028)*mix(.35,1.,aD.y); p+=k; n.yz=vec2(cos(b)*n.y-sin(b)*n.z,sin(b)*n.y+cos(b)*n.z); } p-=o; p.yz=vec2(cos(a)*p.y-sin(a)*p.z,sin(a)*p.y+cos(a)*p.z); n.yz=vec2(cos(a)*n.y-sin(a)*n.z,sin(a)*n.y+cos(a)*n.z); p+=o; }
  if(part==0.||(part>=6.&&part<8.)){ float w=aX.y; if(part==7.){ float a=aD.x*.62; vec3 o=vec3(0.,.022,.243); p-=o; p.yz=vec2(cos(a)*p.y-sin(a)*p.z,sin(a)*p.y+cos(a)*p.z); n.yz=vec2(cos(a)*n.y-sin(a)*n.z,sin(a)*n.y+cos(a)*n.z); p+=o; } if(part==6.&&aM.w<.9){ float a=-aD.x*.16; vec3 o=vec3(0.,.034,.243); p-=o; p.yz=vec2(cos(a)*p.y-sin(a)*p.z,sin(a)*p.y+cos(a)*p.z); p+=o; }
    if(w>0.){ vec3 o=vec3(0.,.024,.130); float a=aD.z*w, b=aD.w*w; p-=o; p.yz=vec2(cos(a)*p.y-sin(a)*p.z,sin(a)*p.y+cos(a)*p.z); n.yz=vec2(cos(a)*n.y-sin(a)*n.z,sin(a)*n.y+cos(a)*n.z); p.xz=vec2(cos(b)*p.x+sin(b)*p.z,-sin(b)*p.x+cos(b)*p.z); n.xz=vec2(cos(b)*n.x+sin(b)*n.z,-sin(b)*n.x+cos(b)*n.z); p+=o; } }`;

export const SURF = /* glsl */`
  float id=floor(vM.w*8.+.5), v=vM.x, u=vM.z*2.-1.; metal=0.; glow=vec3(0.); vec3 grey=vec3(${GREY.map(c => (c * .92).toFixed(3))}), white=vec3(.83,.86,.90); float w=max(fwidth(v),fwidth(u)*.5);
  if(id>=1.&&id<=4.){ float barb=sin((v*1.6-abs(u)*.35)*150.); float fine=smoothstep(.06,.01,w); float shaft=smoothstep(.07+fwidth(u),.02,abs(u));
    if(id==1.){ float k=vAl; float bl=mix(1.0,.20,smoothstep(.10,.85,k)); float b=smoothstep(bl-.03,bl+.03,v+.05*u); col=mix(grey,vec3(.012,.012,.014),b); float tip=smoothstep(.965,.985,v)*step(.05,k); float mir=k>.86?smoothstep(.085,.055,abs(v-.84))*smoothstep(1.,.8,abs(u)):0.; float mir2=(k>.74&&k<.86)?smoothstep(.045,.02,abs(v-.88))*.9:0.; float inn=(1.-b)*smoothstep(bl-.22,bl-.05,v)*.7; col=mix(col,white,max(max(tip,inn),max(mir,mir2))); rough=.55; }
    else if(id==2.){ col=mix(grey,white,smoothstep(.70,.76,v+.02*abs(u))); }
    else if(id==3.){ col=vC.rgb*vC.rgb; if(vM.x!=.5) col=grey*(.97+.06*smoothstep(.6,1.,v)); col=mix(col,white,smoothstep(.90,1.,v)*.10); }
    else col=white;
    col*=1.+.07*barb*fine; col=mix(col,col*.55+.05,shaft*.45*smoothstep(1.,.7,v)); ao*=mix(.80,1.,smoothstep(1.,.55,abs(u))); rough+=.05*barb*fine; }
  else if(id==5.){ vec3 q=vLp*vec3(60.,60.,34.); float cell=crN(q+3.*crN(q*.4)); float fine=smoothstep(2.2,.4,fwidth(q.x)+fwidth(q.z)); col=mix(white,grey,smoothstep(.25,.75,vX.z+.35*(cell-.5))*step(abs(vX.x),.5)); col*=.94+.10*(cell-.5)*fine; ao*=.93+.12*(cell-.5)*fine; if(vX.x<.5){ float e=crN(q+vec3(.6,0.,0.))-crN(q-vec3(.6,0.,0.)); N=normalize(N+V.yxz*.0+vec3(e,crN(q+vec3(0.,0.,.7))-crN(q-vec3(0.,0.,.7)),0.)*.16*fine); vec2 ey=vec2(vLp.z-.228,vLp.y-.0465); float el=length(ey*vec2(1.,1.1)); if(vLp.z>.2&&abs(vLp.x)>.018){ col=mix(col,vec3(.42,.06,.02),smoothstep(.0112,.0100,el)); col*=mix(1.,.55,smoothstep(.030,.012,length(ey+vec2(-.012,-.006)))*.35); } } }
  else if(id==6.){ col=vC.rgb*vC.rgb*(.85+.2*crN(vLp*300.)); }
  else if(id==7.){ col=vC.rgb*vC.rgb*(.75+.35*step(.45,crN(vLp*vec3(260.)))); if(vX.x>8.5) col*=.8+.3*smoothstep(.2,.9,vM.x); }
  else { vec2 e=vec2(vLp.z-.2285,vLp.y-.0470); float r=length(e); col=mix(vec3(.72,.86,.10),vec3(.005),smoothstep(.0040,.0035,r)); col=mix(col,vec3(.40,.05,.02),smoothstep(.0090,.0096,r)); glow=vec3(1.4)*smoothstep(.0014,.0008,length(e-vec2(.0025,.003))); }`;

export function createGulls({ group: root, trip, burst, lo }) {
  const g = gullGeo(lo), at = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, aA = at('aA'), aB = at('aB'), aD = at('aD'), aE = at('aE');
  const mat = lit({ trip, key: 'gull', side: THREE.DoubleSide, film: .30, stay: 2.2, vp: 'attribute vec4 aA, aB, aD, aE; varying float vAl;', bend: BEND, fp: 'varying float vAl;', surf: SURF, sss: 'vM.w*8.<4.5?vec3(1.35,1.5,1.65):vec3(0.)' });
  const m = mesh(g, mat, { count: MAX }); m.name = 'gulls'; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.visible = false; root.add(m);
  const fish = mesh(sardineGeo(true), goldMaterial(trip), { count: MAX }); fish.name = 'gulls'; fish.visible = false; root.add(fish);
  const R = rng(31), B = Array.from({ length: MAX }, (_, i) => ({ on: false, pos: V(), vel: V(0, 0, 1), dive: 0, carry: false, hit: 0, f: V(0, 0, 1), pv: V(), ph: R() * TAU, seed: R(), bank: 0, ex: 1, amp: 1, flare: 0, beak: 0, cry: R() * 3, spin: V(R() - .5, R() - .5, R() - .5).normalize(), an: 0, fresh: true, legs: 0, tail: .3, pit: 0, phw: 1, hp: 0, hy: 0, was: 0, shed: 0 }));
  const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), a = V(), one = V(1, 1, 1), E = new THREE.Euler(); let any = false;
  const flag = () => { any = B.some(b => b.on); m.visible = any; if (!any) fish.visible = false; };
  function update(dt, time, ctx) {
    let n = 0, nf = 0; B.forEach(b => { if (!b.on) return; const h = b.hit, d = b.dive;
      if (b.fresh) { b.pv.copy(b.vel); b.f.copy(b.vel).normalize(); if (!isFinite(b.f.x) || b.f.lengthSq() < .5) b.f.set(0, 0, 1); }
      const sp = b.vel.length(); a.copy(b.vel).sub(b.pv).multiplyScalar(dt > 0 ? 1 / dt : 0); if (b.fresh) a.set(0, 0, 0); b.pv.copy(b.vel); X.crossVectors(Y.set(0, 1, 0), b.f).normalize(); const la = clamp(a.dot(X), -30, 30), fa = a.dot(b.f);
      if (sp > .5 && h < .02) b.f.lerp(Z.copy(b.vel).multiplyScalar(1 / sp), 1 - Math.exp(-dt * 12)).normalize();
      b.bank = damp(b.bank, clamp(Math.atan2(la, 9.8) * 1.1, -1.15, 1.15) * (1 - h), 6, dt);
      const slow = smooth(5.5, 2.2, sp), braking = smooth(4, 16, -fa) * (1 - d); b.flare = damp(b.flare, Math.max(braking, slow * (1 - d)) * (1 - h), 7, dt);
      const climb = sat(b.vel.y * .28 + fa * .10), burstF = smooth(.1, .5, Math.sin(time * .9 + b.seed * 9) + Math.sin(time * .37 + b.seed * 5) * .6), want = Math.max(climb, b.flare * .95, burstF * .65, .10) * (1 - smooth(.15, .5, d)); b.amp = damp(b.amp, want, 5, dt);
      b.ph += dt * TAU * lerp(2.5, 4.0, sat(b.amp * .6 + b.flare * .7)) * (.2 + .8 * smooth(.05, .3, b.amp)); const c = Math.cos(b.ph + .18 * Math.sin(b.ph)), s = Math.sin(b.ph), dn = Math.max(0, s), upS = Math.max(0, -s), A = b.amp;
      const ex = lerp(lerp(1, .62, upS * A), lerp(.44, .20, smooth(.5, 1, d)), smooth(.1, .7, d)); b.ex = damp(b.ex, h > .02 ? .75 + .25 * Math.sin(time * 31 + b.seed * 9) : ex, h > .02 ? 30 : 20, dt);
      let f1 = (6 * D + A * (38 * D * c + 4 * D)) * (1 - d) + 14 * D * d + b.flare * 16 * D, f2 = (-7 * D + A * 24 * D * Math.cos(b.ph - 1.25)) * (1 - d * .8) - 5 * D * (1 - A), tA = (3 + 9 * A * (dn - upS)) * D - b.flare * 16 * D, tH = (4 + 20 * A * (dn - upS * 1.1)) * D - b.flare * 10 * D, fl = .5 + A * (dn * 1.25 - upS * .8) + d * -.1; const glide = (1 - A) * (1 - d); f1 += glide * (Math.sin(time * 1.7 + b.seed * 20) * 2.2 * D + b.bank * 0); f2 += glide * Math.sin(time * 2.9 + b.seed * 11) * 2.5 * D; tH += glide * Math.sin(time * 7 + b.seed * 7) * 2 * D;
      if (h > .02) { f1 = lerp(f1, 38 * D * Math.sin(time * 23 + b.seed * 8) + 14 * D, .85); f2 = lerp(f2, 40 * D * Math.sin(time * 29 + b.seed * 5), .8); tH = 30 * D * Math.sin(time * 27); fl = Math.sin(time * 25); }
      b.legs = damp(b.legs, Math.max(smooth(.25, .7, b.flare), h > .02 ? .8 : 0), 7, dt); b.tail = damp(b.tail, clamp(.30 + b.flare * .9 + Math.abs(b.bank) * .35 - d * .35, 0, 1), 8, dt); b.cry -= dt; if (b.cry < -.7) b.cry = 1.5 + R() * 3.5; const scream = Math.max(b.cry < 0 ? Math.pow(Math.sin(-b.cry / .7 * PI), .5) : 0, smooth(.45, .75, d), h > .02 ? 1 : 0); b.beak = damp(b.beak, b.carry ? .16 : scream, 16, dt);
      // the head stays level and looks at the cat while the body works
      if (ctx?.cat) { a.copy(ctx.cat).setY(ctx.cat.y + .2).sub(b.pos); const L = a.length(); a.multiplyScalar(1 / (L || 1)); const yw = clamp(Math.atan2(a.dot(X), a.dot(b.f)), -.9, .9) * smooth(14, 6, L), pt = clamp(Math.asin(clamp(b.f.y - a.y, -1, 1)), -.35, .8) * smooth(14, 6, L); b.hy = damp(b.hy, yw * (1 - h), 8, dt); b.hp = damp(b.hp, pt * (1 - h), 8, dt); }
      b.pit = damp(b.pit, b.flare * .72 + A * .08 - (1 - d) * 0, 8, dt);
      M.lookAt(b.f, V0, Y.set(0, 1, 0)); Q.setFromRotationMatrix(M); Q2.setFromEuler(E.set(-b.pit, 0, -b.bank, 'YXZ')); Q.multiply(Q2); if (h > .02) { b.an += dt * (13 * h + 2); Q.multiply(Q2.setFromAxisAngle(b.spin, b.an)); if (b.was < .02) { burst?.feathers(b.pos, 9); b.shed = .16; } else if ((b.shed -= dt) < 0) { b.shed = .14 + R() * .2; burst?.feathers(b.pos, 1); } } else b.an = 0; b.was = h;
      a.copy(b.pos); a.y -= A * .035 * c * (1 - d); M.compose(a, Q, one); m.setMatrixAt(n, M); aA.setXYZW(n, f1, f2, b.ex, lerp(.86, 1, Math.max(b.flare, glide * .8))); aB.setXYZW(n, tA, tH, fl, b.tail); aD.setXYZW(n, b.beak, b.legs, b.pit * .92 + b.hp - .05, b.hy); aE.setXYZW(n, .05 - b.flare * .45 + d * .03 + A * .06 * s, b.seed, 0, h > .02 ? Math.sin(time * 19) : 0);
      if (b.carry) { M2.compose(X.set(0, .018, .292), Q2.setFromEuler(E.set(0, PI / 2, .25, 'YXZ')), Z.setScalar(1)); fish.setMatrixAt(nf++, M2.premultiply(M)); } b.fresh = false; n++; });
    m.count = n; m.instanceMatrix.needsUpdate = aA.needsUpdate = aB.needsUpdate = aD.needsUpdate = aE.needsUpdate = true; fish.count = nf; fish.visible = nf > 0; fish.instanceMatrix.needsUpdate = nf > 0;
  }
  const V0 = V(0, 0, 0);
  return { max: MAX, group: m, birds: B, get active() { return any; }, spawn(i) { Object.assign(B[i], { on: true, fresh: true, dive: 0, carry: false, hit: 0, bank: 0, an: 0, was: 0, flare: 0 }); flag(); }, show(i, v) { if (v && !B[i].on) B[i].fresh = true; B[i].on = !!v; flag(); },
    set(i, o) { const b = B[i]; if (o.pos) b.pos.copy(o.pos); if (o.vel) b.vel.copy(o.vel); if (o.dive !== undefined) b.dive = sat(o.dive); if (o.carry !== undefined) b.carry = !!o.carry; if (o.hit !== undefined) b.hit = sat(o.hit); }, update };
}
