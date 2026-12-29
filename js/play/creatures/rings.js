// Hoops of wind (Balloon Dawn): two strands of cloud twisted into a rope, a silk ribbon wound round it and kite tails with bows that stream away downwind.
// Everything is built straight, along y = the way round (0..TAU), and bent into a hoop in the shader; going through one unrolls it into a helix round the cat. One instanced mesh and one instanced veil of moving air.
// Also here: the stork's nest, a small balloon with a pile of twigs on its head.
import * as THREE from 'three';
import { Geo, V, lit, fx, mesh, hex, lerp, clamp, smooth, damp, rng, TAU } from './lib.js';
export function ringGeo(lo) {
  const g = new Geo(), R = rng(7), nu = lo ? 44 : 76, nv = lo ? 4 : 6, W = 12;
  // aX = part, place along (tails), tail number, phase.  1 cloud, 2 ribbon, 3 tail, 4 bow
  for (const s of [0, PI2(.5)]) g.surf(nu, nv, (u, v, o) => { const y = u * TAU, a = v * TAU, w = y * W + s, puff = 1 + .20 * Math.sin(y * 23 + s * 2 + Math.cos(a) * 1.3) + .15 * Math.sin(y * 37 + a * 2 + s), r = .040 * puff; return o.set(Math.cos(w) * .030 + Math.cos(a) * r, y, Math.sin(w) * .030 + Math.sin(a) * r); }, { col: [.95, .95, .97], m: [0, .95, .5, 1], x: [1, 0, 0, s], flip: false });
  g.surf(lo ? 70 : 120, 2, (u, v, o) => { const y = u * TAU, w = y * 7 + .6, b = (v - .5) * .13, r = .088 + .012 * Math.cos((v - .5) * PI2(.5)); return o.set(Math.cos(w) * r, y + b, Math.sin(w) * r); }, { col: [1, 1, 1], m: (u, v) => [0, .42, v, 2], x: u => [2, u, 0, 0], flip: false });
  for (let k = 0; k < 4; k++) { const A = [.62, 2.35, 3.72, 5.55][k], L = [.95, .7, 1.05, .8][k], S = [.12, .02, .12, .02][k]; g.surf(lo ? 6 : 10, 1, (u, v, o) => o.set(S, A + (v - .5) * .034, .08 + u * L), { col: [1, 1, 1], m: (u, v) => [0, .5, v, 3], x: u => [3, u * L, k, A], flip: false });
    for (let j = 0; j < 3; j++) { const z = L * (.42 + .26 * j); for (const s of [-1, 1]) g.surf(2, 2, (u, v, o) => o.set(S + (v - .5) * lerp(.02, .13, u) + .016 * Math.sin(u * 3), A + s * u * .115, .08 + z + (v - .5) * lerp(.02, .11, u)), { col: [1, 1, 1], m: [0, .5, j % 2, 4], x: [4, z, k, A], flip: false }); } }
  return g.build();
}
function PI2(k) { return TAU * k; }
// aA = radius, unrolled 0..1, turn, swell.  aB = colour, how much of it is there 0..1.  aE = seed, length of the helix, fade 0..1, -
const VP = 'attribute vec4 aA, aB, aE; varying vec4 vI; varying vec2 vJ; uniform float uT;';
const BEND = /* glsl */`{ vI=vec4(aB.rgb,aE.w); vJ=vec2(aA.w,aE.x);
  float y=p.y, th=y/6.28318, k=aA.y, part=aX.x, u=aX.y, sd=aE.x*40.; if(part>2.5) th=aX.w/6.28318;
  float here=smoothstep(0.,.18,aB.w*1.2-th)*(1.-smoothstep(0.,.25,aE.z*1.25-th)); vec2 off=p.xz; float dy=part>2.5?p.y-aX.w:0.; if(part>2.5) y=aX.w;
  float slim=mix(1.9,.55,k)*here*(1.+.22*aA.w); { float A0=y+aA.z; vec3 c0=(instanceMatrix*vec4(vec3(cos(A0),sin(A0),0.)*aA.x*mix(1.,.27,k),1.)).xyz; slim*=smoothstep(.9,2.6,distance(c0,cameraPosition)); } 
  if(part<2.5&&part>1.5) y-=(aM.z-.5)*.13*(1.-min(1.,slim)); dy*=min(1.,slim); if(part>2.5){ off.y-=.08; float fl=uT*5.2+sd+aX.z*2.1-u*5.5; off.x+=(.10*sin(fl)+.05*sin(fl*1.9+1.))*u*(1.-k*.5); dy+=(.07*cos(fl*.8+.6))*u/max(.4,aA.x); off.y*=mix(1.,.5,k); }
  float breathe=(.035*sin(y*3.-uT*1.7+sd)+.022*sin(y*5.+uT*2.3+sd))*(1.-k), R=(aA.x*(1.+.10*aA.w)+breathe)*mix(1.,.27,smoothstep(0.,.75,k)), A=y+dy+aA.z+k*th*7.5;
  float wv=.05*sin(y*2.+uT*1.3+sd)*(1.-k); vec2 e=vec2(cos(A),sin(A)); off*=slim; float ts=part>2.5?mix(1.,.55,k):1.; off.y*=ts;
  p=vec3(e*(R+off.x),off.y+wv+(th-.42)*aE.y*k); if(part>2.5) p.y-=.16*u*u*slim;
  n=vec3(e*n.x+vec2(-e.y,e.x)*n.y,n.z); }`;
const SURF = /* glsl */`{ float id=floor(vM.w*8.+.5); vec3 tint=vI.rgb; float sw=vJ.x; metal=0.;
  if(id==1.){ float q=crN(vec3(vLp.x*26.,vLp.y*17.,vLp.z*26.)+vJ.y*9.); vec3 qf=vec3(vLp.x*70.,vLp.y*52.,vLp.z*70.)+vJ.y*7.; N=normalize(N+1.15*(vec3(crN(qf),crN(qf+17.3),crN(qf+41.7))-.5)+.5*(vec3(crN(qf*2.3),crN(qf*2.3+9.1),crN(qf*2.3+27.))-.5)*smoothstep(1.6,.4,fwidth(qf.y))); float q2=crN(vec3(vLp.x*60.,vLp.y*40.,vLp.z*60.)); col=mix(vec3(.80,.82,.90),vec3(.98,.96,.95),smoothstep(.2,.75,q*.7+q2*.3)); col=mix(col,tint,.10+.16*sw+.62*vI.w); float c=length(vLp.xz); ao=mix(.55,1.,smoothstep(.012,.058,c)); rough=1.; float nv=clamp(dot(N,V),0.,1.); glow=vec3(.085,.075,.095)*(.4+.6*(1.-nv))+tint*(.03+sw*.14+.10*vI.w); }
  else { float w=vM.z; col=tint; if(id==2.) col=mix(col,vec3(.95,.92,.86),smoothstep(.10,.06,abs(abs(w-.5)-.30))*.85); if(id==4.) col=mix(tint,vec3(.96,.92,.85),step(.5,w)); float weave=sin(vLp.y*420.)*sin((vLp.x+vLp.z)*420.); col*=.95+.05*weave*smoothstep(.4,.05,fwidth(vLp.y*60.)); float nv=abs(dot(N,V)); rough=.42; col+=tint*.25*pow(1.-nv,3.); glow=tint*(.22+.22*sw); } }`;
export function createRings(env, max = 6) {
  const { group: root, trip, lo } = env, g = ringGeo(lo), uT = { value: 0 }, at = (G, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); G.setAttribute(n, a); return a; }, aA = at(g, 'aA'), aB = at(g, 'aB'), aE = at(g, 'aE');
  const m = mesh(g, lit({ trip, key: 'windring', side: THREE.DoubleSide, uniforms: { uT }, vp: VP, bend: BEND, fp: 'varying vec4 vI; varying vec2 vJ;', surf: SURF, film: .4, stay: 1.2, sss: 'vec3(.9)' }), { count: max, cast: false }); m.name = 'windrings'; m.visible = false; root.add(m);
  // the air that runs through it: thin streaks, seen best at a slant
  const q = new Geo(); q.surf(lo ? 28 : 44, 1, (u, v, o) => o.set(v, u * TAU, 0), { flip: false }); q.surf(lo ? 28 : 44, 1, (u, v, o) => o.set(v, u * TAU, 1), { flip: false }); const vg0 = q.build(), vg = new THREE.InstancedBufferGeometry(); vg.index = vg0.index; vg.setAttribute('position', vg0.attributes.position); const at2 = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); vg.setAttribute(n, a); return a; }, vP = at2('iP'), vQ = at2('iQ'), vA = at2('iA'), vB = at2('iB'); vg.instanceCount = 0;
  const veil = new THREE.Mesh(vg, fx({ trip, uniforms: { uT }, mode: 'mix', vp: 'attribute vec4 iP, iQ, iA, iB; varying vec4 vT, vU; uniform float uT;', vertex: 'float R=iP.w*(1.+.10*iA.y), v=position.x, l=position.z; float r=R*mix(.98,mix(.62,.80,l),v), z=mix(-.02,.55,v)*(l<.5?1.:-1.)*.8; float A=position.y; vec3 q=vec3(cos(A)*r,sin(A)*r,z); w=q+2.*cross(iQ.xyz,cross(iQ.xyz,q)+iQ.w*q)+iP.xyz; vT=vec4(position.y/6.28318,v,iA.x,iA.z); vU=vec4(iB.rgb,iA.y);', fragment: 'float a=vT.x, v=vT.y; float s=crN(vec3(a*9.+uT*.55,v*2.2-uT*1.1,vT.w*31.)), s2=crN(vec3(a*30.+v*4.+uT*1.3,v*3.-uT*2.,vT.w*17.)); float k=smoothstep(.50,.86,s*.62+s2*.42)*smoothstep(0.,.12,v)*pow(1.-v,1.3)*vT.z; k*=.34+.4*vU.w; o=vec4(mix(vec3(1.,.97,.94),vU.rgb,.28)*k,k);' })); veil.name = 'windring-air'; veil.frustumCulled = false; veil.visible = false; veil.renderOrder = 4; veil.raycast = () => { }; root.add(veil);
  const M = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), UP = V(0, 1, 0), Q = new THREE.Quaternion(), one = V(1, 1, 1); let n = 0;
  // list: { pos, dir, r, col [r,g,b], grow 0..1, swell 0..1, roll 0..1 (unrolled), fade 0..1, turn, seed, long } ; anything not worth drawing is left out
  return { mesh: m, veil, tris: g.index.count / 3, U: { uT }, get active() { return m.visible; }, clear() { m.visible = veil.visible = false; }, set(list) { n = 0; let k = 0; for (const o of list) { if (n >= max) break; if (!(o.grow > .01) || o.fade >= 1) continue; Z.copy(o.dir).normalize(); X.crossVectors(UP, Z); if (X.lengthSq() < .01) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); Q.setFromRotationMatrix(M); M.compose(o.pos, Q, one); m.setMatrixAt(n, M); aA.setXYZW(n, o.r, o.roll, o.turn, o.swell); aB.setXYZW(n, o.col[0], o.col[1], o.col[2], o.grow); aE.setXYZW(n, o.seed, o.long || 1.5, o.fade, o.gold ? 1 : 0); if (o.roll < .02) { vP.setXYZW(k, o.pos.x, o.pos.y, o.pos.z, o.r); vQ.setXYZW(k, Q.x, Q.y, Q.z, Q.w); vA.setXYZW(k, o.grow, o.swell, o.seed, 0); vB.setXYZW(k, o.col[0], o.col[1], o.col[2], 0); k++; } n++; }
      m.count = n; m.visible = n > 0; vg.instanceCount = k; veil.visible = k > 0; if (n) m.instanceMatrix.needsUpdate = aA.needsUpdate = aB.needsUpdate = aE.needsUpdate = true; if (k) vP.needsUpdate = vQ.needsUpdate = vA.needsUpdate = vB.needsUpdate = true; }, update(dt) { uT.value += dt; } };
}

// ---------------------------------------------------------------- the nest: origin is where the stork stands
export function nestGeo(lo) {
  const g = new Geo(), R = rng(31), seg = lo ? 20 : 32, gores = 10, C = [hex(0xe9dcc0), hex(0x3f7f86), hex(0xe9dcc0), hex(0xc8553d)];
  const prof = [[1.0, 0], [.985, .20], [.90, .45], [.74, .68], [.53, .85], [.30, .955], [0, .985]], low = [[1.0, 0], [.97, -.24], [.86, -.55], [.68, -.88], [.47, -1.18], [.27, -1.42], [.20, -1.50]], RR = 1.45, yy = -.18 - .955 * RR;
  const bal = P => { const p = (k) => { const i = Math.min(P.length - 2, Math.floor(k)), f = k - i; return [lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)]; }; return (u, v, o) => { const [r, y] = p(u * (P.length - 1)), a = v * TAU, b = 1 + .035 * Math.abs(Math.sin(a * gores / 2)) * smooth(0, .4, r); return o.set(Math.cos(a) * r * b * RR, y * RR + yy, Math.sin(a) * r * b * RR); }; };
  const cl = (u, v) => C[Math.floor(v * gores * .9999) % 2 ? 1 : 0];
  g.surf(lo ? 7 : 12, seg, bal(prof), { col: cl, m: (u, v) => [0, .62, (v * gores) % 1, 1], center: V(0, yy, 0) }); g.surf(lo ? 7 : 12, seg, bal(low), { col: (u, v) => u > .82 ? C[3] : cl(u, v), m: (u, v) => [0, .62, (v * gores) % 1, 1], center: V(0, yy - .8, 0) });
  // a cushion of reeds, a rim of sticks laid across each other, a few that stick out
  g.surf(6, 18, (u, v, o) => { const a = v * TAU, r = [.04, .20, .36, .47, .50, .44, .30][Math.round(u * 6)], y = [-.03, -.02, .03, .05, -.03, -.13, -.20][Math.round(u * 6)]; return o.set(Math.cos(a) * r * (1 + .06 * Math.sin(a * 7)), y, Math.sin(a) * r * (1 + .06 * Math.cos(a * 5))); }, { col: hex(0x6d5436), m: [0, .95, .5, 2], center: V(0, -.3, 0) });
  const n = lo ? 40 : 70; for (let k = 0; k < n; k++) { const a = R() * TAU, r = lerp(.36, .52, R()), l = lerp(.20, .46, R()), y = lerp(-.17, .07, R()), t = a + Math.PI / 2 + (R() - .5) * 1.1, c = V(Math.cos(a) * r, y, Math.sin(a) * r), d = V(Math.cos(t), (R() - .5) * .35, Math.sin(t)).normalize(); g.tube([c.clone().addScaledVector(d, -l), c.clone().add(V(Math.cos(a) * .02, .015, Math.sin(a) * .02)), c.clone().addScaledVector(d, l)], u => .0085 * (1 - .55 * Math.abs(u - .4)), 3, { col: hex([0x7a5c3a, 0x8f7350, 0x5b4129, 0xa38a62][k % 4]), m: [0, .9, .5, 3] }); }
  // a small basket on six lines, with a red cloth over the edge
  const by = yy - 1.5 * RR - .95; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.tube([V(Math.cos(a) * .29, by + .95, Math.sin(a) * .29), V(Math.cos(a) * .24, by + .34, Math.sin(a) * .24)], .008, 4, { col: hex(0x4b3c2d), m: [0, .9, .5, 3] }); }
  g.lathe([[.0, .0], [.21, .0], [.25, .32], [.275, .35], [.25, .37], [.225, .33], [.19, .05], [0, .05]].map(([r, y]) => [r, y + by]), lo ? 14 : 22, { col: hex(0xa87848), m: [0, .85, .5, 4] });
  return g.build();
}
export function createNest(env) {
  const { group: root, trip, lo } = env, g = nestGeo(lo), m = mesh(g, lit({ trip, key: 'storknest', film: .7, surf: /* glsl */`{ float id=floor(vM.w*8.+.5); metal=0.; if(id==1.){ float s=min(vM.z,1.-vM.z); col*=.92+.16*crN(vLp*vec3(5.,9.,5.)); col*=1.-.35*smoothstep(.05,.015,s); float w=sin(vLp.y*46.); col*=1.+.03*w; glow=col*.05; } else if(id==2.){ col*=.55+.9*crN(vLp*vec3(40.,12.,40.)); } else if(id==3.){ col*=.7+.5*crN(vLp*vec3(50.)); } else if(id==4.){ float a=atan(vLp.z,vLp.x); col*=.55+.6*smoothstep(-.5,.6,sin(a*34.)*sin(vLp.y*150.)); } }`, sss: 'vM.w*8.<1.5?vec3(.9):vec3(0.)' }), { cast: true }); m.name = 'storknest'; m.visible = false; root.add(m);
  return { mesh: m, tris: g.index.count / 3, get active() { return m.visible; }, show(v) { m.visible = !!v; }, update() { } };
}
