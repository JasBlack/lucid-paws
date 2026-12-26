// The golden sardine: a small jewel, engraved like the work of a Grand Bazaar goldsmith. Seen from afar only as a glint now and then.
import * as THREE from 'three';
import { Geo, V, lit, mesh, fx, curve, lerp, smooth, damp, sat, TAU } from './lib.js';
const PI = Math.PI;
// nose to +z, 0.16 m long. aX = along 0..1, around 0..1, fin flag, 0
export function sardineGeo(lo) {
  const g = new Geo(), G = [.86, .82, .12], b = curve([[0, .0790, -.0010, .0015, .0018], [.06, .0715, -.0008, .0068, .0088], [.16, .056, 0, .0104, .0152], [.34, .028, .0002, .0122, .0192], [.55, -.006, .0004, .0108, .0176], [.75, -.034, .0008, .0070, .0110], [.90, -.054, .0014, .0036, .0054], [1, -.062, .0016, .0024, .0050]]);
  g.surf(lo ? 14 : 44, lo ? 8 : 24, (u, v, o) => { const [z, y, w, h] = b(u), a = v * TAU; return o.set(w * Math.sin(a), y + h * Math.cos(a), z); }, { col: G, m: [1, .2, 0, 1], x: (u, v) => [u, v, 0, 0] });
  const fin = (f, nu, nv) => g.surf(nu, nv, f, { col: G, m: [1, .24, 0, 2], x: (u, v) => [u, v, 1, 0], flip: undefined });
  for (const s of [1, -1]) fin((u, v, o) => o.set(.0009 * s * (1 - u) + .003 * Math.sin(u * 3) * v, s * lerp(.001, .030, u) * (1 - .1 * v) + .0015, -.058 - u * .026 - v * lerp(.004, .016, Math.sin(u * PI * .62))), lo ? 3 : 8, lo ? 1 : 4);      // tail
  fin((u, v, o) => o.set(0, .0165 + v * .0145 * Math.sin(Math.min(1, u * 1.25 + .16) * PI * .86) - u * .002, lerp(.018, -.016, u) - v * .008), lo ? 3 : 8, lo ? 1 : 3);
  for (const s of [1, -1]) { fin((u, v, o) => o.set(s * (.0085 + .007 * u + .001 * v), -.0095 - .004 * u - v * .006 * Math.sin((u * .8 + .2) * PI), .040 - u * .019 - v * .004), lo ? 2 : 6, lo ? 1 : 3); fin((u, v, o) => o.set(s * (.003 + .003 * u), -.0145 - .007 * u + v * .003, .004 - u * .011 - v * .004), lo ? 2 : 4, 1); }
  for (const s of [1, -1]) { g.ball(s * .0086, .0022, .0598, .0021, .0040, .0040, { nu: lo ? 4 : 8, nv: lo ? 6 : 12, col: [.55, .01, .02], m: [0, .04, 0, 3], x: [0, 0, 2, 0] }); if (!lo) { const p = []; for (let i = 0; i <= 18; i++) p.push(V(s * (.0084 + .0006), .0022 + Math.cos(i / 18 * TAU) * .0046, .0598 + Math.sin(i / 18 * TAU) * .0046)); g.tube(p, .0008, 5, { col: G, m: [1, .1, 0, 2], closed: true, x: [0, 0, 1, 0] }); } }
  return g.build();
}
let shared = null; const own = { uGl: { value: 0 } };
export function goldMaterial(trip) {
  if (shared?.trip === trip) return shared.m; const m = lit({ trip, key: 'gold', uniforms: own, side: THREE.DoubleSide, film: .25, stay: 1.2, fp: 'uniform float uGl;', surf: /* glsl */`
    float px=fwidth(vLp.z)*400.; float det=smoothstep(1.6,.4,px); float gr=0.;
    if(vX.z<.5&&vM.w*8.<1.5){ float u=vX.x; if(u>.21&&u<.95){ vec2 q=vec2(u*30.,vX.y*22.); float row=floor(q.x); q.y+=.5*mod(row,2.); vec2 f=vec2(fract(q.x),fract(q.y)-.5); float r=length(vec2(f.x*.95,f.y*1.15)); float e=abs(r-.60); gr=smoothstep(.13,.03,e)*step(f.x,.75); float cen=smoothstep(.55,0.,r); col*=mix(1.,.86+.28*cen,det); N=normalize(N+(vec3(f.y,f.x-.4,0.)*.40*det*(1.-gr))); float ln=smoothstep(.10,.02,abs(vX.y-.25)*2.)+smoothstep(.10,.02,abs(vX.y-.75)*2.); col=mix(col,vec3(.90,.88,.30),ln*.25); }
      else if(u<=.21){ float d=abs(length(vec2((vLp.z-.066)*1.1,vLp.y))-.0215); gr=smoothstep(.0010,.0003,d); float c=abs(vLp.y+.0028+.10*(vLp.z-.0785)); gr=max(gr,smoothstep(.0007,.0002,c)*step(.0665,vLp.z)); } }
    else if(vX.z<1.5&&vX.z>.5){ gr=smoothstep(.30,.10,abs(fract(vX.x*11.)-.5))*.8; }
    col=mix(col,vec3(.020,.030,.060),gr*.68*max(det,.25)); rough+=.35*gr; rough+=.05*crN(vLp*500.); ao*=1.-.45*gr;
    float fr=pow(1.-clamp(dot(N,V),0.,1.),2.5); if(vX.z<1.5) glow+=vec3(.78,1.,.08)*(.055+.40*fr)*uGl; else glow+=vec3(.6,.01,.02)*.25;` });
  shared = { trip, m }; return m;
}
export function createSardine({ group, trip, lo, burst }) {
  const o = new THREE.Group(); o.name = 'sardine'; o.visible = false; group.add(o); const body = mesh(sardineGeo(lo), goldMaterial(trip)); o.add(body); own.uGl.value = 1;
  // glints: a hard little star that flashes as facets catch the sun; the farther away, the larger it is on the fish, never a halo
  const U = { uP: { value: V() }, uS: { value: new THREE.Vector4() }, uCol: { value: V(.86, 1, .18) } }, q = new THREE.PlaneGeometry(2, 2); const star = mesh(q, fx({ trip, uniforms: U, vp: 'uniform vec3 uP,uCol; uniform vec4 uS;  varying vec2 vQ;', vertex: 'vec3 f=normalize(cameraPosition-uP),x=normalize(cross(vec3(0.,1.,0.),f)),y=cross(f,x); vQ=position.xy; float c=cos(uS.y),s=sin(uS.y); vec2 e=mat2(c,s,-s,c)*position.xy; w=uP+f*.03+(x*e.x+y*e.y)*uS.x; bias=.06;',
    fragment: 'vec2 a=abs(vQ); float l=length(vQ); float r=exp(-a.y*uS.w)*pow(max(0.,1.-a.x),3.)+.55*exp(-a.x*uS.w*1.25)*pow(max(0.,1.-a.y*1.7),3.); float c=exp(-l*l*uS.w*4.7)*2.5+.10*exp(-l*l*14.)*(1.-l); o=vec4(mix(uCol,vec3(.97,1.,.88),clamp(c*.35,0.,1.))*(r+max(c,0.))*uS.z,0.);' }), { cast: false, receive: false, order: 12 }); o.add(star); star.matrixAutoUpdate = false;
  let held = 0, wantHeld = false, spin = 0, bob = 0; const P = V(), a = V();
  return { object: o, get active() { return o.visible; }, set(p) { if (p.pos) P.copy(p.pos); if (p.on !== undefined) { if (p.on && !o.visible) held = wantHeld ? 1 : 0; o.visible = !!p.on; } if (p.held !== undefined) wantHeld = !!p.held; },
    // held: whoever carries it owns `object.rotation`; free: it hangs in the air, turning like a coin in the sun
    update(dt, time, ctx = {}) { held = damp(held, wantHeld ? 1 : 0, 9, dt); o.position.copy(P); spin += dt * 1.9; bob = .022 * Math.sin(time * 2.3); body.position.y = bob * (1 - held); body.rotation.set(0, spin * (1 - held), .26 * Math.sin(time * 1.7) * (1 - held)); if (held > .97) body.rotation.set(0, 0, 0);
      const cam = ctx.camera, d = cam ? cam.position.distanceTo(P) : 3, f = Math.pow(.5 + .5 * Math.sin(spin * 2 + Math.sin(time * .9)), 14), g = Math.pow(.5 + .5 * Math.sin(time * 3.7 + 1), 22) * .7, k = Math.max(f, g); a.set(Math.sin(spin * 2.3) * .3, .35, Math.cos(spin * 1.7) * .5).multiplyScalar(.045); U.uP.value.copy(P).add(a); U.uP.value.y += body.position.y; const far = smooth(2, 15, d); U.uS.value.set((.055 + .026 * d) * (.6 + .4 * k), .35 + .25 * Math.sin(time * .8), (k * (2.6 + 2.2 * far) + far * 1.1) * smooth(.25, .6, d), lerp(34, 11, far)); } };
}
