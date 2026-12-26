// What all gadgets share: ONE lit material (patterns and bends picked by aX.w), ONE batch of sprites (stars, halos, rings, steam), instanced meshes refilled each frame.
import * as THREE from 'three';
import { V, lit, mesh, fx } from './lib.js';
export const FAR = 45, GOLD = [.90, .82, .13], LEMON = [.82, 1, .045], TURQ = [.014, .67, .64], TULIP = [1, .028, .11], COBALT = [.006, .033, .67], INK = [.003, .005, .045];
export const PART = { plain: 0, fish: 1, fin: 2, bowl: 3, kilim: 4, card: 5, inner: 6, tape: 7, flap: 8, ear: 12, eye: 13, cuke: 14, body: 20, wingL: 21, wingR: 22, head: 23, beakU: 24, beakL: 25, peye: 26, foot: 27, tail: 28, orbit: 30, dots: 40, felt: 41, simit: 43, disco: 44, night: 45, stripe: 46, spin: 47, tray: 48, plate: 49, nazar: 50 };
let at = null;
// small mono picture with everything that is printed or engraved, 512 x 256
export function atlas() {
  if (at) return at; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const F = '"Arial Black","Helvetica Neue",Arial,sans-serif', txt = (t, x, y, s, w) => { g.font = `900 ${s}px ${F}`; g.fillText(t, x, y, w); };
  const fish = (x, y, s, f = 1) => { g.save(); g.translate(x, y); g.scale(s * f, s); g.beginPath(); g.moveTo(-30, 0); g.bezierCurveTo(-14, -15, 12, -13, 24, 0); g.bezierCurveTo(12, 13, -14, 15, -30, 0); g.moveTo(20, 0); g.lineTo(38, -13); g.lineTo(33, 0); g.lineTo(38, 13); g.closePath(); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(-19, -3, 2.4, 0, 7); g.fill(); g.restore(); };
  g.lineWidth = 5; g.strokeRect(9, 9, 238, 110); g.lineWidth = 2; g.strokeRect(16, 16, 224, 96); txt('BALIK', 128, 49, 58, 200); fish(80, 94, .62); fish(176, 94, .62, -1); txt('TAZE', 128, 95, 19);
  g.lineWidth = 9; for (const x of [292, 348]) { g.beginPath(); g.moveTo(x, 104); g.lineTo(x, 34); g.moveTo(x - 17, 54); g.lineTo(x, 30); g.lineTo(x + 17, 54); g.stroke(); } g.fillRect(272, 110, 96, 7);
  { g.beginPath(); g.ellipse(448, 82, 25, 21, 0, 0, 7); g.fill(); for (const [x, y, a] of [[412, 54, -.5], [434, 36, -.15], [462, 36, .15], [484, 54, .5]]) { g.beginPath(); g.ellipse(x, y, 10.5, 14.5, a, 0, 7); g.fill(); } }
  txt('MİYAV', 92, 224, 50, 170); g.save(); g.translate(150, 0); fish(66, 226, .8); g.restore();
  txt('YEDİ CAN', 128, 160, 40, 220);
  g.lineWidth = 4; g.strokeRect(262, 134, 244, 116); txt('BIG RED', 384, 168, 44, 210); txt('SÜPÜRGE FABRİKASI', 384, 206, 19, 220); txt('No 7   380 V   İSTANBUL', 384, 232, 14, 220);
  at = new THREE.CanvasTexture(c); at.colorSpace = THREE.NoColorSpace; at.anisotropy = 4; at.flipY = false; return at;
}
export const GU = { uT: { value: 0 }, uFill: { value: 0 }, uCam: { value: V() }, tAt: { value: null }, uHeat: { value: 0 } };
const ROT = /* glsl */`
#define RX(v,a) v.yz=vec2(cos(a)*v.y-sin(a)*v.z,sin(a)*v.y+cos(a)*v.z)
#define RY(v,a) v.xz=vec2(cos(a)*v.x+sin(a)*v.z,-sin(a)*v.x+cos(a)*v.z)
#define RZ(v,a) v.xy=vec2(cos(a)*v.x-sin(a)*v.y,sin(a)*v.x+cos(a)*v.y)
`;
export const BENDS = [], PATTERNS = [];   // each gadget file adds its lines before the first material is made
let shared = null;
export function gadMaterial(trip, world) {
  if (shared?.trip === trip) return shared.m; GU.tAt.value = atlas(); const env = Math.min(1, world?.level?.env ?? 1); GU.uFill.value = .015 + .10 * (1 - env);
  const m = lit({ trip, key: 'gad', uniforms: GU, side: THREE.DoubleSide, film: .30, stay: 1.5, vp: `attribute vec4 aS, aT; varying vec4 vS; uniform float uT; uniform vec3 uCam;${ROT}`, bend: `vS=aS; float id=aX.w; vec3 crO=vec3(0.);\n#ifdef USE_INSTANCING\n crO=instanceMatrix[3].xyz;\n#endif\n${BENDS.join('\n')}`,
    fp: 'varying vec4 vS; uniform float uT, uFill, uHeat; uniform sampler2D tAt; vec3 nazar(float r){ float w=fwidth(r)*.7+.01; vec3 c=mix(vec3(.004,.006,.05),vec3(.10,.52,.95),smoothstep(.24-w,.24+w,r)); c=mix(c,vec3(.95),smoothstep(.44-w,.44+w,r)); return mix(c,vec3(.006,.035,.60),smoothstep(.68-w,.68+w,r)); } float ink(vec2 q,vec4 r){ vec2 s=(q*r.zw+r.xy)/vec2(512.,256.); return (q.x<0.||q.y<0.||q.x>1.||q.y>1.)?0.:texture2D(tAt,s).r; }',
    surf: `float id=floor(vX.w+.5); float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);\n${PATTERNS.join('\n')}\n if(id==50.){ col=nazar(length(vX.xy)); metal=0.; rough=.07; glow+=col*.05; }\n glow+=col*uFill;` });
  shared = { trip, m }; return m;
}
// instanced mesh that is refilled: begin(), put(matrix, aS, aT), end()
export class Inst {
  constructor(env, geo, cap, o = {}) { this.env = env; this.cap = cap; this.n = 0; this.o = o; this.geo = geo; this.make(); }
  make() { const { env, geo, cap, o } = this, old = this.m; if (old) { env.group.remove(old); } const g = geo.clone ? new THREE.BufferGeometry().copy(geo) : geo; for (const k of ['aS', 'aT']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); this[k] = a; } const m = this.m = mesh(g, o.mat || gadMaterial(env.trip, env.world), { count: cap, cast: o.cast ?? !env.lo, receive: o.receive ?? true, order: o.order }); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.name = o.name || 'gadget'; m.count = 0; m.visible = false; env.group.add(m); }
  begin() { this.n = 0; }
  put(M, s0 = 0, s1 = 0, s2 = 0, s3 = 0, t0 = 0, t1 = 0, t2 = 0, t3 = 0) { if (this.n >= this.cap) { const o = this.m, S = this.aS.array, T = this.aT.array; this.cap *= 2; this.make(); this.m.instanceMatrix.array.set(o.instanceMatrix.array); this.aS.array.set(S); this.aT.array.set(T); o.dispose(); } const i = this.n++; M.toArray(this.m.instanceMatrix.array, i * 16); const S = this.aS.array, T = this.aT.array, k = i * 4; S[k] = s0; S[k + 1] = s1; S[k + 2] = s2; S[k + 3] = s3; T[k] = t0; T[k + 1] = t1; T[k + 2] = t2; T[k + 3] = t3; }
  end() { const m = this.m; m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.needsUpdate = this.aS.needsUpdate = this.aT.needsUpdate = true; } }
}
// sprites. kind 0 star, 1 halo (deep warm disc under light, reads on a bright sky too), 2 closing ring, 3 puff of steam or dust, 4 ring of light rays
export function createSprites({ group, trip, lo }) {
  const N = lo ? 160 : 320; let q = null, A, B, D, m, n = 0; const U = { uT: GU.uT };
  const make = () => { const p = new THREE.PlaneGeometry(2, 2); q = new THREE.InstancedBufferGeometry(); q.setIndex(p.index); q.setAttribute('position', p.attributes.position); [A, B, D] = ['aP', 'aQ', 'aR'].map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); q.setAttribute(k, a); return a; });
    m = mesh(q, fx({ trip, mode: 'mix', uniforms: U, vp: 'attribute vec4 aP,aQ,aR; uniform float uT; varying vec2 vQ; varying vec4 vC, vR;', vertex: 'vec3 f=normalize(cameraPosition-aP.xyz), x=normalize(cross(vec3(0.,1.,.0001),f)), y=cross(f,x); float c=cos(aR.y),s=sin(aR.y); vec2 e=mat2(c,s,-s,c)*position.xy; w=aP.xyz+(x*e.x+y*e.y)*aP.w; vQ=position.xy; vC=aQ; vC.a*=smoothstep(.62,.26,aP.w/length(cameraPosition-aP.xyz)); /* one that would fill the picture stays out of it */ vR=aR; bias=aR.w;',
      fragment: /* glsl */`float l=length(vQ); vec2 a=abs(vQ); float k=floor(vR.x+.5); vec3 c=vC.rgb; float al=0.; vec3 L=vec3(0.);
        if(k<.5){ float s=mix(34.,10.,vR.z); float r=exp(-a.y*s)*pow(max(0.,1.-a.x),3.)+.6*exp(-a.x*s*1.25)*pow(max(0.,1.-a.y*1.6),3.)+exp(-l*l*s*4.7)*2.2; L=mix(c,vec3(.97,1.,.92),clamp(r*.45,0.,1.))*r*vC.a; }
        else if(k<1.5){ float g=exp(-l*l*4.6)*smoothstep(1.,.7,l); al=g*vC.a; L=c*al*1.15; float r=pow(.5+.5*cos(atan(vQ.y,vQ.x)*vR.z),6.)*exp(-l*3.2)*smoothstep(1.,.5,l); L+=c*r*vC.a*.8; }
        else if(k<2.5){ float w=vR.z; float px=fwidth(l)*1.2+.002; float r=smoothstep(w+px,w,abs(l-.86)); float n=atan(vQ.y,vQ.x)/1.5707963+.5; float dash=smoothstep(.36,.32,abs(fract(n)-.5)); r*=dash; float sh=smoothstep(w*3.4+px,w,abs(l-.86))*dash*.35; al=(r*.95+sh)*vC.a; L=c*r*vC.a; }
        else if(k<3.5){ float n=crN(vec3(vQ*1.7+vR.z*31.,uT*.35+vR.z*7.)), n2=crN(vec3(vQ*4.+vR.z*17.,uT*.5)); float d=smoothstep(1.,.05,l+(n-.5)*.7)*(.45+.9*n)*(.7+.5*n2); al=clamp(d*vC.a,0.,1.); L=c*al*(.8+.35*smoothstep(-.8,.8,vQ.y)); }
        if(k>.5&&k<1.5) al=mix(al,min(1.,al*2.2),smoothstep(.1,.6,tripL)); L=mix(L,tripRainbow(l*.6-uT*.1+vR.z)*max(max(L.r,L.g),L.b),tripL*(k<1.5?.15:.5))*(1.+tripL); o=vec4(L,al);` }), { cast: false, receive: false, order: 11 }); m.name = 'sprites'; group.add(m); };
  return { put(p, size, r, g, b, a, kind = 0, rot = 0, p1 = 0, bias = .05) { if (n >= N || a <= .002) return; if (!q) make(); const k = n++ * 4; A.array[k] = p.x; A.array[k + 1] = p.y; A.array[k + 2] = p.z; A.array[k + 3] = size; B.array[k] = r; B.array[k + 1] = g; B.array[k + 2] = b; B.array[k + 3] = a; D.array[k] = kind; D.array[k + 1] = rot; D.array[k + 2] = p1; D.array[k + 3] = bias; },
    begin() { n = 0; }, end() { if (!q) return; q.instanceCount = n; m.visible = n > 0; if (n) A.needsUpdate = B.needsUpdate = D.needsUpdate = true; }, get count() { return n; } };
}
