// The cat you see: skinned body, shell fur, eyes, whiskers, collar. Motion lives in catrig.js.
import * as THREE from 'three';
import { reshape, warpHead, eyeScale } from './breeds.js';
import { gfx } from './gfx.js';
import { sunU, SOFTSUN } from './world/softsun.js';

const ONE = new THREE.Vector3(1, 1, 1), WIDE = new THREE.Vector3(), V3 = THREE.Vector3, C = (h) => new THREE.Color(h); // sRGB hex -> linear
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// ---- small value noise for coat painting -------------------------------------------------
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t, h = (a, b, c) => hash(i + a, j + b, k + c);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * .6 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * .27 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * .13;

// ---- coats ------------------------------------------------------------------------------
// each painter gets p (rest pos, f = forward), reg {tail,head,ear,inner} and writes out.rgb (linear) + out.a (agouti ticking)
const lerpC = (o, a, b, t) => { o.r = mix(a.r, b.r, t); o.g = mix(a.g, b.g, t); o.b = mix(a.b, b.b, t); };
function stripes(x, y, f, reg) { // 0..1 dark tabby markings
  const n = fbm(x * 22 + 5, y * 22, f * 22) - .5, ax = Math.abs(x); let s = 0;
  const band = (v, w) => ss(1 - w * .8, 1 - w * .2, Math.sin(v) * .5 + .5);
  if (reg.tail > .02) s = band(reg.tail * 46 + n * 2, .62) + ss(.9, .95, reg.tail);
  else if (reg.head > .5) {
    const up = ss(.318, .332, y), m = band(ax * 520 + n * 2.5 + .6, .5) * up * ss(.268, .25, f);                 // forehead M
    const ck = band((y - .30) * 330 - (f - .235) * 120 + n * 2, .42) * ss(.018, .027, ax) * ss(.262, .24, f) * (1 - up); // cheek lines
    s = Math.max(m, ck * .85);
  } else {
    const leg = ss(.155, .12, y), body = band(f * 250 + Math.sin(y * 32) * 1.1 + n * 9 + ax * 26, .55) * ss(.05, .35, fbm(x * 30, y * 26, f * 60 + 9) + .02);
    const rings = band(y * 330 + n * 4 + f * 40, .5); s = mix(body * ss(.165, .195, y), rings * .9, leg);
    s = Math.max(s, ss(.011, .004, ax + n * .008) * ss(.225, .245, y));                                             // spine line
  }
  return Math.min(1, s);
}
function whiteMask(x, y, f, reg, k) { // bicolour bib, belly, socks, blaze. k = how high the white climbs
  const n = (fbm(x * 26 + 3, y * 26, f * 26) - .5) * .05, ax = Math.abs(x);
  if (reg.tail > .03) return 0;
  if (reg.head > .5) { const blaze = ss(.0165, .0105, ax * (1 + 0 * f) - (.3245 - y) * .55 + n * .25) * ss(.338, .322, y + n * .2); const muzzle = ss(.3065, .3015, y + ax * .12 + n * .25); return Math.max(blaze * ss(.21, .245, f), muzzle * ss(.20, .222, f)); }
  const chest = ss(.215, .195, y - (f - .09) * .62 + ax * .95 + n) * (k < 0 ? ss(.034, .026, ax + (y < .15 ? .02 : 0)) : 1), belly = ss(.182, .168, y + ax * .35 + n) * ss(.037, .029, ax + (y < .125 ? .02 : 0)), sock = ss(.085 + k, .073 + k, y + n);
  return Math.max(chest * ss(.03, .08, f), belly, sock);
}
export const CATS = [
  { id: 'pamuk', name: 'Pamuk', breed: 'Turkish Angora', blurb: 'Silk coat, plume tail. Steady paws, never misses a ledge.', eye: ['#a87c30', '#5e4014'], pupil: .70, fur: 1.15, skin: '#d8b3aa', stat: { speed: 1, jump: 1, balance: 1.25 },
    paint(o, x, y, f, reg) { const n = fbm(x * 14, y * 14, f * 14); lerpC(o, C('#dbd3c5'), C('#e9e3d8'), n); o.a = .05; } },
  { id: 'boncuk', name: 'Boncuk', breed: 'Turkish Van', blurb: 'Green eyes, long back. Stands taller than anyone.', eye: ['#8fae7c', '#3f6a5c'], pupil: .42, fur: .95, skin: '#dcb4ab', stat: { speed: 1, jump: 1.08, balance: 1 },
    paint(o, x, y, f, reg) { const n = fbm(x * 14, y * 14, f * 14); lerpC(o, C('#d9d6d0'), C('#ebe8e3'), n); o.a = .03; } },
  { id: 'duman', name: 'Duman', breed: 'Harbour cat', blurb: 'Smoke grey and white. Fluffy, heavy, lands like a cushion.', eye: ['#a88a3c', '#5e4a18'], pupil: .7, fur: 1.35, skin: '#c09a92', stat: { speed: .96, jump: 1, balance: 1.1 },
    paint(o, x, y, f, reg) { const w = whiteMask(x, y, f, reg, .012), s = stripes(x, y, f, reg), n = fbm(x * 20, y * 20, f * 20);
      const g = new THREE.Color(); lerpC(g, C('#8b8580'), C('#5d5855'), Math.min(1, s * .75 + n * .3)); lerpC(o, g, C('#ddd7cc'), w); o.a = (1 - w) * .45; } },
  { id: 'zeytin', name: 'Zeytin', breed: 'Istanbul tabby', blurb: 'Pink collar, no owner. Quick on every roof.', eye: ['#a7b45a', '#5f7a35'], pupil: .5, fur: 1.0, skin: '#bd958a', collar: '#e79aa6', stat: { speed: 1.06, jump: 1, balance: 1 },
    paint(o, x, y, f, reg) { const w = Math.max(whiteMask(x, y, f, reg, -.048) * (reg.head > .5 ? .55 : 1), 0), s = stripes(x, y, f, reg), n = fbm(x * 18, y * 18, f * 18);
      const base = new THREE.Color(), warm = ss(.205, .165, y) * .4; lerpC(base, C('#8f8577'), C('#ab8a6a'), Math.min(1, warm + n * .3)); lerpC(base, base.clone(), C('#2f2a25'), s * .82); lerpC(o, base, C('#ddd6ca'), w); o.a = (1 - w) * .8; } },
  { id: 'aslan', name: 'Aslan', breed: 'Maine Coon', blurb: 'A small lion in a winter coat. Big paws, long jumps.', eye: ['#c79a3a', '#7d6a24'], pupil: .5, fur: 1, skin: '#b0766a', stat: { speed: .98, jump: 1.06, balance: 1.05 },
    paint(o, x, y, f, reg) { const s = stripes(x, y, f, reg), n = fbm(x * 16, y * 16, f * 16), base = new THREE.Color(), ax = Math.abs(x); lerpC(base, C('#8a6f55'), C('#a98c6c'), n); const pale = Math.max(ss(.195, .165, y) * (1 - ss(.02, .05, reg.tail)) * .55, reg.head > .5 ? ss(.306, .298, y + ax * .1) * ss(.215, .24, f) * .95 : ss(.05, .1, f) * ss(.235, .20, y) * .6);
      lerpC(base, base.clone(), C('#e2cca8'), pale); lerpC(o, base, C('#2c221b'), s * .78 * (1 - pale * .7)); if (reg.tail > .02) lerpC(o, { r: o.r, g: o.g, b: o.b }, C('#3a2c22'), .35); o.a = .75; } },
  { id: 'ipek', name: '\u0130pek', breed: 'Siamese', blurb: 'All legs and opinions. Jumps higher than anyone.', eye: ['#7fb4e6', '#2f62ad'], pupil: .34, fur: 1, skin: '#5a4038', stat: { speed: 1.02, jump: 1.12, balance: 1.1 },
    paint(o, x, y, f, reg) { const n = fbm(x * 20, y * 20, f * 20), base = new THREE.Color(), ax = Math.abs(x); lerpC(base, C('#e2d8c8'), C('#cbb9a0'), Math.min(1, n * .5 + ss(.2, .26, y) * .45)); let d = 0;
      if (reg.head > .5) d = Math.max(ss(.245, .268, f + (n - .5) * .012 - ax * .22), ss(.022, .012, Math.hypot(ax - .0172, y - .313) - .004) * ss(.226, .246, f)) * ss(.352, .325, y) ; d = Math.max(d, reg.ear); if (reg.head <= .5) d = Math.max(d, ss(.135, .055, y + (n - .5) * .03) * (reg.tail > 0 ? 0 : 1), ss(.0, .10, reg.tail)); lerpC(o, base, C('#40332c'), Math.min(1, d) * .94); o.a = .12; } },
  { id: 'lokum', name: 'Lokum', breed: 'Sphynx', blurb: 'No coat, no fear. Quickest thing on the skyline.', eye: ['#a9c9b4', '#4f8a86'], pupil: .4, fur: 1, skin: '#cf9c90', bare: 1, stat: { speed: 1.08, jump: 1, balance: 1 },
    paint(o, x, y, f, reg) { const n = fbm(x * 24, y * 24, f * 24), m = ss(.50, .58, fbm(x * 9 + 4, y * 9 + 1, f * 9)); lerpC(o, C('#d9bcb0'), C('#cbaa9d'), n); lerpC(o, { r: o.r, g: o.g, b: o.b }, C('#94827e'), m * .55 * (reg.head > .5 ? ss(.318, .336, y) : ss(.18, .22, y))); lerpC(o, { r: o.r, g: o.g, b: o.b }, C('#d9a196'), Math.max(reg.ear * .6, ss(.05, .02, y) * .7)); o.a = 0; } },
  { id: 'sultan', name: 'Sultan', breed: 'Persian', blurb: 'Flat nose, big trousers. Falls off nothing, ever.', eye: ['#e08a2c', '#9a4c12'], pupil: .5, fur: 1, skin: '#c98579', stat: { speed: .97, jump: 1.02, balance: 1.4 },
    paint(o, x, y, f, reg) { const n = fbm(x * 15, y * 15, f * 15), s = stripes(x, y, f, reg), base = new THREE.Color(); lerpC(base, C('#d2a878'), C('#e8cda8'), Math.min(1, n * .7 + ss(.22, .16, y) * .5)); lerpC(o, base, C('#bf9468'), s * .30 * (reg.head > .5 ? 1.5 : 1)); if (reg.head > .5) lerpC(o, { r: o.r, g: o.g, b: o.b }, C('#f3e9da'), ss(.304, .296, y) * ss(.225, .245, f) * .8); o.a = .25; } },
];

// ---- 3D strand texture: R strand profile, G per-strand random, B clump, A length -------------------------
let strandTex;
export function strandTexture(N = 96, cells = 30) {
  if (strandTex) return strandTex;
  const d = new Uint8Array(N * N * N * 4), P = new Float32Array(cells ** 3 * 5), s = N / cells; let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < cells ** 3; i++) { const o = i * 5; P[o] = R(); P[o + 1] = R(); P[o + 2] = R(); P[o + 3] = R(); P[o + 4] = R(); }
  let k = 0; const m = (a) => (a + cells) % cells;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const cx = x / s, cy = y / s, cz = z / s, ix = cx | 0, iy = cy | 0, iz = cz | 0; let b = 9, id = 0;
    // nearest of the 2x2x2 neighbourhood on the closer side: good enough and fast
    const ox = cx - ix < .5 ? -1 : 0, oy = cy - iy < .5 ? -1 : 0, oz = cz - iz < .5 ? -1 : 0;
    for (let c = 0; c < 8; c++) { const jx = ix + ox + (c & 1), jy = iy + oy + (c >> 1 & 1), jz = iz + oz + (c >> 2), o = (m(jx) + m(jy) * cells + m(jz) * cells * cells) * 5;
      const dx = jx + .5 + (P[o] - .5) * .85 - cx, dy = jy + .5 + (P[o + 1] - .5) * .85 - cy, dz = jz + .5 + (P[o + 2] - .5) * .85 - cz, q = dx * dx + dy * dy + dz * dz; if (q < b) { b = q; id = o; } }
    d[k++] = Math.max(0, 1 - Math.sqrt(b) / .72) * 255; d[k++] = P[id + 3] * 255;
    const tau = Math.PI * 2 / N; d[k++] = (.5 + .17 * (Math.sin(x * tau * 3 + 2 * Math.sin(y * tau * 2)) + Math.sin(y * tau * 4 + 2 * Math.sin(z * tau * 3)) + Math.sin(z * tau * 3 + 2 * Math.sin(x * tau * 2)))) * 255; d[k++] = (.62 + .38 * P[id + 4]) * 255;
  }
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return strandTex = t;
}

// ---- shaders ----------------------------------------------------------------------------------
const VERT = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>
attribute vec3 comb; attribute vec4 fur; attribute vec4 reg; attribute vec4 coat;
uniform float uShells, uFurLen, uFurMax, uCollar; uniform vec3 uWind; uniform float uRuffle, uPuff;
centroid varying vec3 vN, vT; varying vec3 vRest, vW; centroid varying float vH, vNook; centroid varying vec4 vFur, vCoat, vReg;
void main(){
  #ifdef SHELLS
    float h=(float(gl_InstanceID)+1.)/uShells;
  #else
    float h=0.;
  #endif
  { float ax=abs(position.x), y=position.y, bod=1.-step(.02,reg.x); // where one part of a cat shades another: insides of the legs, belly and groin, armpits, throat
    float leg=smoothstep(.165,.12,y)*smoothstep(-.1,.75,-normal.x*sign(position.x))*smoothstep(.0,.05,y), bel=smoothstep(.15,-.75,normal.y)*smoothstep(.205,.15,y)*smoothstep(.085,.13,y)*smoothstep(.062,.036,ax);
    float thr=smoothstep(.062,.018,distance(position,vec3(0.,.268,-.196)))*smoothstep(.35,-.35,normal.y); vNook=bod*min(1.,(leg*.75+bel*.85)*smoothstep(.205,.165,position.z)+thr*.8); }
  vH=h; vFur=fur; vCoat=coat; vReg=reg; vRest=position;
  float len=fur.x*uFurMax*uFurLen;
  if(uCollar>.5){ float cd=dot(position-vec3(0.,.272,-.163),vec3(0.,.622,-.783)); if(abs(position.z+.163)<.06) len*=mix(.28,1.,smoothstep(.004,.013,abs(cd))); }
  len*=1.+uPuff*(reg.x>.02?1.1*smoothstep(.02,.2,reg.x):.35*smoothstep(.20,.25,position.y)*(1.-reg.y));   // startled: tail like a bottle brush, hair up along the back
  mat4 bx=getBoneMatrix(skinIndex.x), by=getBoneMatrix(skinIndex.y), bz=getBoneMatrix(skinIndex.z), bw=getBoneMatrix(skinIndex.w);
  mat4 sm=skinWeight.x*bx+skinWeight.y*by+skinWeight.z*bz+skinWeight.w*bw;
  vec3 n=normalize((sm*vec4(normal,0.)).xyz), c=(sm*vec4(comb,0.)).xyz; { float cl=dot(c,c); c=cl>1e-12?c*inversesqrt(cl):n; }
  vec3 q=position*vec3(95.,95.,80.); vec3 tuft=vec3(sin(q.y+2.*sin(q.z*.7)),sin(q.z+2.*sin(q.x*.9)),sin(q.x+2.*sin(q.y*.8))); c=normalize(c+tuft*.20*smoothstep(.2,.6,fur.x)*(1.-step(.02,reg.x)*.7));
  len*=1.+.16*tuft.x*tuft.y*(1.-step(.02,reg.x)*.8); vec3 wd=uWind-n*dot(uWind,n); c=normalize(c+wd*(1.-reg.y*.6)*(.4+.6*sin(dot(position,vec3(60.,40.,50.))+uRuffle)*.5));
  float lift=mix(.80,.62,smoothstep(.2,.8,h));
  vec3 off=n*len*h*lift+c*len*(.35*h+.65*h*h)*mix(1.,2.4,smoothstep(.45,.12,fur.x));
  vec3 p=(sm*vec4(position,1.)).xyz+off;
  vN=n; vT=normalize(n*lift+c*(.35+1.3*h)); vW=p;
  vec4 worldPosition=vec4(p,1.); vec4 mvPosition=viewMatrix*worldPosition; gl_Position=projectionMatrix*mvPosition;
  vec3 transformedNormal=normalize((viewMatrix*vec4(n,0.)).xyz); vec3 objectNormal=normal; vec3 transformed=p;
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`;
const FRAG = /* glsl */`
precision highp sampler3D;
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <fog_pars_fragment>
uniform sampler3D uStrand; uniform float uBare, uShells, uStrandScale, uTrip, uTime, uWhite; uniform vec3 uSky, uGround, uSkin;
centroid varying vec3 vN, vT; varying vec3 vRest, vW; centroid varying float vH, vNook; centroid varying vec4 vFur, vCoat, vReg;
FURTINT
SOFTSUN
float folds(vec3 p){ // loose skin: creases across the neck, shoulders and forehead, crepe everywhere else
  float n=texture(uStrand,p*2.3).b, n2=texture(uStrand,p.zxy*5.1+.3).b; float hd=smoothstep(.17,.21,-p.z)*step(.25,p.y);
  float body=pow(.5+.5*sin(p.z*330.+n*11.+p.y*70.),5.)*smoothstep(.42,.62,n2+.10*smoothstep(.04,.13,-p.z)); float brow=pow(.5+.5*sin(p.y*1150.+n*5.+abs(p.x)*260.),4.)*smoothstep(.322,.334,p.y)*smoothstep(.030,.016,abs(p.x));
  return mix(body,brow,hd)*.0011+texture(uStrand,p*31.).b*.00022; }
float sunShadow(){
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow s=directionalLightShadows[0];
    #if SOFT > 0
      vec3 L=cross(uSunX,uSunY); float v=softSun(directionalShadowMap[0],s.shadowBias,vDirectionalShadowCoord[0],L,L);   // no lean here: a leg is thinner than the blur is wide
      return v;
    #endif
    return getShadow(directionalShadowMap[0], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vDirectionalShadowCoord[0]);
  #else
    return 1.;
  #endif
}
void main(){
  vec4 st=texture(uStrand,vRest*uStrandScale);
  vec4 cl=texture(uStrand,vRest*uStrandScale*.21);
  float alpha=1.;
  #ifdef SHELLS
    if(vFur.x<.018) discard;
    float len=st.a*(.72+.5*cl.b);
    float thr=pow(vH/len,1.35)*.80+.05;
    float w=fwidth(st.r)+.02; alpha=smoothstep(-w,w,st.r-thr);
    float px=length(fwidth(vRest))*uStrandScale*30.;                      // strands smaller than a pixel: fade to coverage
    alpha=mix(alpha,1.-smoothstep(.45,1.05,vH/len),smoothstep(.9,2.,px));
    if(alpha<.06) discard;
  #endif
  vec3 V=normalize(cameraPosition-vW), N=normalize(vN+V*1e-5), T=normalize(vT+V*1e-5);
  vec3 gN=cross(dFdx(vW)*1e3,dFdy(vW)*1e3); { float gl=dot(gN,gN); gN=gl>1e-14?gN*inversesqrt(gl):N; } if(dot(gN,V)<0.) gN=-gN; N=normalize(mix(N,gN,smoothstep(.62,.12,dot(N,gN))*(1.-vReg.z)));
  vec3 col=vCoat.rgb; float ag=vCoat.a;
  #ifdef SHELLS
    float tip=vH/len; float band=smoothstep(.35,.6,tip)*(1.-smoothstep(.78,.95,tip));      // agouti: pale band, dark tip
    col*=mix(1.,mix(.74,1.32,band),ag); col*=1.+(st.g-.5)*.28*(.35+.65*smoothstep(.1,.5,vFur.x)); col*=.93+.14*cl.b;
    col=mix(col,col*vec3(.93,.96,1.03),st.g*.3);
  #endif
  // bare skin: nose leather, inner ear, pads; dark liner round the eyes and lips
  col=mix(col,uSkin*mix(1.,.85,cl.b)*(1.+.5*vReg.w),vFur.w*(1.-.6*vH)*mix(1.,.8,vReg.w)); col=mix(col,vec3(.8,.72,.64),vReg.w*smoothstep(.1,.5,vH)*.6); col=mix(col,vec3(.035,.022,.018),vFur.z*mix(.93,.55,uWhite));
  float sh01=smoothstep(.10,.5,vFur.x); float ao=mix(.68+.32*vFur.y,1.,vReg.w*.55); float self=mix(.34,1.,pow(clamp(vH,0.,1.),.8)); self=mix(1.,self,sh01*.85+.15); if(vFur.x<.05) self=.95;
  #ifndef SHELLS
    self=.93; ao=mix(ao,1.,.6);
    if(uBare>.5){ float e=.0006, f0=folds(vRest); vec3 gr=vec3(folds(vRest+vec3(e,0.,0.)),folds(vRest+vec3(0.,e,0.)),folds(vRest+vec3(0.,0.,e)))-f0; vec3 dx=dFdx(vRest), dy=dFdy(vRest), wx=dFdx(vW), wy=dFdy(vW);
      vec3 r1=cross(wy,N), r2=cross(N,wx); float dt=dot(wx,r1); vec3 sg=(r1*dot(gr/e,dx)+r2*dot(gr/e,dy))*sign(dt)/max(abs(dt),1e-12); sg*=min(1.,.9/max(length(sg),1e-4)); N=normalize(N+sg*.9*(1.-smoothstep(.0008,.003,length(dx)))); self=1.; ao=mix(.45+.55*vFur.y,1.,.35); col*=mix(1.,.80,smoothstep(.0009,.0002,f0)*.5); }
  #endif
  #ifdef SHELLS
    // locks of fur: break the surface up so pale coats keep their form
    const mat3 R1=mat3(.64,.60,-.48,-.77,.48,-.42,-.02,.64,.77), R2=mat3(.36,-.80,.48,.93,.29,-.21,.03,.53,.85);   // rotated, unequal scales: no visible repeat
    vec3 q1=R1*vRest*uStrandScale, q2=R2*vRest*uStrandScale; vec4 s1=texture(uStrand,q1*.73), s2=texture(uStrand,q2*.41+.37);
    vec3 lk=vec3(mix(s1.b,s2.b,.5),mix(s1.a,s2.b,.4),st.g)-.5; N=normalize(N+(T*lk.x*.8+cross(N,T)*lk.y*.8+T*lk.z*.4)*smoothstep(.12,.55,vFur.x));
    self*=mix(1.,.8+.4*(lk.x+.5),sh01*.8);
  #endif
  if(uWhite>.5){ float ww=smoothstep(.35,.62,min(col.r,min(col.g,col.b)))*(1.-vFur.w); col=mix(col,vec3(dot(col,vec3(.3,.5,.2)))*vec3(1.0,1.045,1.13),ww*.92); }   // a white cat is snow, not cream
  float nv0=clamp(dot(N,V),0.,1.), pale=smoothstep(.30,.62,dot(col,vec3(.3,.5,.2))), nook=1.-.62*vNook, sunny=0.; vec3 light=vec3(0.), spec=vec3(0.);
  #if NUM_DIR_LIGHTS > 0
    DirectionalLight dl=directionalLights[0]; vec3 L=inverseTransformDirection(dl.direction,viewMatrix), S=dl.color*sunShadow();
    float nl=dot(N,L), tl=dot(T,L), sinT=sqrt(max(0.,1.-tl*tl));
    float wrap=clamp((nl+.38)/1.38,0.,1.); float dif=wrap*mix(.75,1.,sinT);
    sunny=smoothstep(-.05,.85,nl); dif*=mix(1.,mix(.48,.97,sunny),.35+.65*pale)*mix(1.,nook,.55); light+=S*dif*RECIPROCAL_PI;   // a pale coat needs its light and shade further apart, or it burns out to a cut-out
    vec3 Hh=normalize(L+V); float th=dot(T,Hh), sh=sqrt(max(0.,1.-th*th));
    spec+=S*(pow(sh,60.)*.05+pow(sh,14.)*.035)*clamp(nl*2.+.6,0.,1.)*(.4+.6*vH);
    float rim=pow(1.-abs(dot(N,V)),2.2), back=pow(clamp(dot(-V,L)*.5+.5,0.,1.),2.);        // light bleeding through the tips
    light+=S*rim*back*(.15+.85*vH)*1.15;
    if(uBare>.5){ light+=S*vec3(1.,.42,.32)*.05*smoothstep(-.45,.15,nl)*smoothstep(.45,.0,nl); spec+=S*(pow(max(dot(N,Hh),0.),34.)*.05*max(nl,0.)); }
    #if SSS > 0
      // light through thin parts: ears most, then nose leather and toe pads, a little at the tips of the paws and the tail. Blood makes it red, the nearer to the sun you look the stronger
      float thin=vReg.z*(.45+.55*vReg.w), leather=vFur.w*(1.-vReg.z), toes=smoothstep(.030,.008,vRest.y)*(1.-vReg.x);
      #if SSS > 1
        float fw=pow(clamp(dot(V,-normalize(L+N*.35)),0.,1.),4.), veil=mix(.72,1.12,smoothstep(.30,.62,cl.b)); vec3 deep=mix(vec3(1.,.34,.20),vec3(1.,.56,.40),fw);   // the thicker the tissue the redder
        light+=S*deep*thin*veil*(.34*clamp(-nl+.25,0.,1.)+1.25*fw*smoothstep(.45,-.25,nl)); light+=S*vec3(1.,.30,.20)*(leather*.55+toes*.22)*(.10*smoothstep(.45,-.1,nl)*smoothstep(-.7,-.1,nl)+.40*fw*smoothstep(.3,-.2,nl));
        light+=S*mix(vec3(1.),col/(max(col.r,max(col.g,col.b))+.02),.6)*.055*smoothstep(-.62,-.05,nl)*smoothstep(.40,-.05,nl)*(.4+.6*vH);   // fur lets the light creep round the edge of the shade
      #else
        light+=S*vec3(1.,.50,.36)*(thin*.32+leather*.05)*clamp(-nl+.25,0.,1.);
      #endif
    #else
    float thin=vReg.z*(.35+.65*vReg.w); light+=S*vec3(1.,.55,.42)*thin*clamp(-nl+.25,0.,1.)*.32;    // sun glowing through the ears
    #endif
  #endif
  vec3 amb=mix(uGround,uSky,N.y*.5+.5); light+=amb*ao*nook*mix(.76,1.16,smoothstep(-.75,.85,N.y))*(.9+.35*pow(1.-abs(dot(N,V)),3.));
  { float mx=max(light.r,max(light.g,light.b)), mn=min(light.r,min(light.g,light.b)), sat=1.-mn/max(mx,1e-4); light=mix(light,vec3(dot(light,vec3(.32,.50,.18))),.50*smoothstep(.22,.70,sat));   // under strong coloured light the coat keeps some of its own colour
    light*=1.-mix(.12,.30,pale)*smoothstep(.70,.25,nv0)*smoothstep(.02,.22,nv0); }                                  // the form turns away before the rim lights up
  #if RIM > 0
    { float nv=clamp(dot(N,V),0.,1.); spec+=mix(uGround,uSky,clamp(N.y*.6+.6,0.,1.))*pow(1.-nv,4.)*(.10+.10*pale)*ao*mix(1.,.45,sh01)*(.35+.65*vH); }   // the sky in the outermost edge
  #endif
  vec3 outc=(col*light*mix(vec3(1.),1.-(1.-self)*(1.-col*.32),1.)+spec*mix(vec3(1.),col,.4));
  if(uTrip>.001) outc=mix(outc,furTint(outc,vRest,vH,N,V),uTrip);
  if(!(outc.r+outc.g+outc.b<1e5)) outc=col*.35; // one bad pixel must not blink black
  gl_FragColor=vec4(outc,alpha);
  #include <fog_fragment>
}`;

const EYE_FRAG_PARS = /* glsl */`uniform vec3 uIris, uIris2, uPupilDir; uniform float uPupil, uTrip, uTime, uLid; varying vec3 vEp;`;
const EYE_FRAG = /* glsl */`
  vec3 e=normalize(vEp); float r=length(e.xy), a=atan(e.y,e.x);
  float open=mix(.12,.80,uPupil); vec2 pq=e.xy/vec2(mix(open*.9,open,uPupil),mix(.62,open,uPupil)); float pr=length(pq);
  // iris fibres
  float fib=sin(a*46.+sin(a*13.)*2.+r*18.)*.5+.5; fib=mix(fib,sin(a*97.+r*9.)*.5+.5,.4);
  vec3 iris=mix(uIris2,uIris,smoothstep(.2,.72,r))*(.62+.62*fib); iris+=uIris*.5*smoothstep(.25,.0,abs(pr-1.18))*(1.-uPupil);
  iris*=1.+.9*max(0.,-e.y)*.8;                                  // light pooling at the bottom of the iris
  if(uTrip>.001){ float s=sin(a*5.+r*26.-uTime*3.)*.5+.5; vec3 tc=.5+.5*cos(6.283*(vec3(.02,.36,.62)+r*.9-uTime*.12+s*.35)); iris=mix(iris,tc*tc*1.5,uTrip*.85); }
  float limb=smoothstep(.80,.93,r); vec3 col=mix(iris,vec3(.012),smoothstep(1.06,.96,pr)); col=mix(col,vec3(.03,.024,.02),limb);
  col*=smoothstep(.95,.35,e.y+.35)*.75+.25;                       // upper lid shadow
  diffuseColor.rgb=col; float gl2=smoothstep(.075,.05,length(e.xy-vec2(.26*uSide,.36)))+.35*smoothstep(.05,.02,length(e.xy-vec2(-.3*uSide,-.28))); totalEmissiveRadiance+=vec3(1.,.93,.82)*gl2*.9;`;

// ---- loader -------------------------------------------------------------------------------------
let _data;
export async function loadCatData() {
  if (_data) return _data;
  const u = (f) => new URL('../assets/' + f, import.meta.url);
  const [meta, buf, shell] = await Promise.all([fetch(u('cat.json')).then(r => r.json()), import('../assets/cat-data.js').then(m => { const t = atob(m.default), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b.buffer; }), import('../assets/cat-shell.js').then(m => m.default)]);
  const TA = { float32: Float32Array, int8: Int8Array, uint8: Uint8Array, uint32: Uint32Array };
  meta.geo = meta.lods.map(l => { const o = {}; for (const k in l.at) { const a = l.at[k]; o[k] = new TA[a.t](buf, a.off, a.n); } o.nv = l.nv; return o; });
  meta.shell = {}; for (const k in shell) { const t = atob(shell[k]), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); meta.shell[k] = new Uint16Array(b.buffer); }
  meta.geo.forEach(g => relax(g, meta.bones.map(b => b.name)));
  return _data = meta;
}
// Skin between the legs belongs to the trunk, but the sculpt hands it from bone to bone within a few millimetres. Standing upright swings the limbs far from the
// trunk and that skin tore. Here the limbs let go of the midline and every hand-over in the brisket, the armpits and the groin is spread out.
function relax(g, names) {
  const n = g.nv, nb = names.length, at = s => names.indexOf(s), P = g.pos, limb = { [at('humR')]: at('chest'), [at('humL')]: at('chest'), [at('radR')]: at('chest'), [at('radL')]: at('chest'), [at('femR')]: at('spine1'), [at('femL')]: at('spine1') }, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const k = new Float32Array(n), id = new Int32Array(n).fill(-1), L = []; for (let i = 0; i < n; i++) { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2]; const m = ss(.100, .122, y) * (1 - ss(.215, .245, y)) * (1 - ss(.055, .07, x)) * ss(-.16, -.13, z) * (1 - ss(.13, .16, z)); if (m > .01) { k[i] = m; id[i] = L.length; L.push(i); } }
  const N = L.length, W = new Float32Array(N * nb), row = i => { const o = new Float32Array(nb); for (let c = 0; c < 4; c++) o[g.si[i * 4 + c]] += g.sw[i * 4 + c] / 255; return o; }; const nx = L.map(() => new Set()), rim = new Map();
  for (let t = 0; t < g.idx.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const i = g.idx[t + a], j = g.idx[t + b]; if (id[i] >= 0) nx[id[i]].add(j); if (id[j] >= 0) nx[id[j]].add(i); }
  L.forEach((i, r) => { const w = row(i), f = 1 - k[i] * (1 - ss(.008, .036, Math.abs(P[i * 3]))); for (const b in limb) { const m = w[b] * (1 - f); w[b] -= m; w[limb[b]] += m; } W.set(w, r * nb); }); nx.forEach(s => { for (const j of s) if (id[j] < 0 && !rim.has(j)) rim.set(j, row(j)); });
  let A = W, B = new Float32Array(W.length); const nl = nx.map(s => [...s]); for (let it = 0; it < 26; it++) { for (let r = 0; r < N; r++) { const q = k[L[r]] * .8, c = nx[r].size; for (let b = 0; b < nb; b++) B[r * nb + b] = 0; for (const j of nl[r]) { const s = id[j]; if (s >= 0) for (let b = 0; b < nb; b++) B[r * nb + b] += A[s * nb + b]; else { const w = rim.get(j); for (let b = 0; b < nb; b++) B[r * nb + b] += w[b]; } } for (let b = 0; b < nb; b++) B[r * nb + b] = A[r * nb + b] * (1 - q) + B[r * nb + b] / c * q; } [A, B] = [B, A]; }
  L.forEach((i, r) => { const w = [...A.subarray(r * nb, r * nb + nb)].map((v, b) => [v, b]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = w.reduce((a, v) => a + v[0], 0); let left = 255; w.forEach(([v, b], c) => { const u = c === 3 ? left : Math.min(left, Math.round(v / s * 255)); left -= u; g.si[i * 4 + c] = b; g.sw[i * 4 + c] = u; }); });
  for (let i = 0; i < n; i++) { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2], a = ss(.012, .022, x) * (1 - ss(.040, .050, x)) * ss(.095, .110, y) * (1 - ss(.150, .172, y)) * ss(-.125, -.105, z) * (1 - ss(-.055, -.030, z)); if (a > 0) g.fur[i * 4] = Math.round(g.fur[i * 4] * (1 - .6 * a)); } // short fur in the armpits
}

export class CatModel {
  constructor(data, def, { quality = 'high', furTint } = {}) {
    this.data = data; this.def = def; this.group = new THREE.Group(); this.group.name = 'cat';
    const lod = quality === 'low' ? 1 : 0, g = data.geo[lod], nb = data.bones.length;
    this.names = data.bones.map(b => b.name); this.index = Object.fromEntries(this.names.map((n, i) => [n, i]));
    // geometry
    const geo = this.geo = new THREE.BufferGeometry(), A = (n, a, w, norm) => geo.setAttribute(n, new THREE.BufferAttribute(a, w, norm));
    A('position', g.pos.slice(), 3); A('normal', g.nrm.slice(), 4, true); A('comb', g.comb, 4, true); A('skinIndex', g.si, 4); A('skinWeight', g.sw, 4, true); A('fur', g.fur.slice(), 4, true); this.src = g; A('reg', g.reg, 4, true);
    this.coat = new THREE.BufferAttribute(new Float32Array(g.nv * 4), 4); geo.setAttribute('coat', this.coat); { // skin: the full list up close; behind it a lighter one (same vertices) for the usual camera distance and one for the shadow
      const far = quality === 'low' ? null : data.shell.high, sh = quality === 'low' ? null : data.shell.med, n = g.idx.length; if (!far) geo.setIndex(new THREE.BufferAttribute(g.idx, 1)); else { const ix = new Uint16Array(n + far.length + sh.length); ix.set(g.idx); ix.set(far, n); ix.set(sh, n + far.length); geo.setIndex(new THREE.BufferAttribute(ix, 1)); this.skinLod = [n, far.length, sh.length]; geo.setDrawRange(0, n); } }
    // skeleton: matrices are written straight in world space by the rig
    const bones = data.bones.map(() => new THREE.Bone()); this.skel = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())); this.skel.computeBoneTexture();
    this.skel.update = () => { this.skel.boneTexture.needsUpdate = true; };
    const shells = this.shells = { low: 10, med: 18, high: 26 }[quality];
    const U = this.uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]);
    Object.assign(U, { uShells: { value: shells }, uFurLen: { value: def.fur }, uFurMax: { value: data.furMax }, uWind: { value: new V3() }, uRuffle: { value: 0 }, uPuff: { value: 0 }, uBare: { value: 0 }, uCollar: { value: 0 }, uStrand: { value: strandTexture() }, uStrandScale: { value: 17 },
      uTrip: { value: 0 }, uTime: { value: 0 }, uWhite: { value: 0 }, uSky: { value: new THREE.Color(.55, .62, .78) }, uGround: { value: new THREE.Color(.42, .30, .22) }, uSkin: { value: C(def.skin) } });
    const tier = { SOFT: gfx.soft, SSS: gfx.sss, RIM: gfx.rim }, softGL = shell => gfx.soft ? '#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0\n' + SOFTSUN(...[0, shell ? [0, 5] : [0, 8], shell ? [4, 7] : [8, 12], shell ? [5, 9] : [12, 20]][gfx.soft], true) + '\n#endif' : ''; Object.assign(U, sunU);
    const frag = FRAG.replace('FURTINT', furTint || 'vec3 furTint(vec3 c,vec3 p,float h,vec3 n,vec3 v){ float q=1.-abs(dot(n,v)); return c*mix(vec3(1.),1.6*(.5+.5*cos(6.283*(vec3(0.,.33,.67)+q*1.2+dot(p,vec3(3.))+uTime*.2))),.8)+h*h*q*.4; }');
    const mk = (def2) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: frag.replace('SOFTSUN', softGL(def2.SHELLS)), lights: true, fog: true, defines: { ...def2, ...tier }, extensions: {} });
    this.skinMat = mk({}); this.furMat = mk({ SHELLS: 1 }); this.furMat.alphaToCoverage = true; this.furMat.side = THREE.FrontSide;
    const mesh = (gm, m) => { const s = new THREE.SkinnedMesh(gm, m); s.bindMode = THREE.DetachedBindMode; s.bind(this.skel, new THREE.Matrix4()); s.frustumCulled = false; s.matrixAutoUpdate = false; s.userData.noTrip = true; this.group.add(s); return s; };
    this.body = mesh(geo, this.skinMat); this.body.castShadow = true; this.body.receiveShadow = true; if (this.skinLod) { const [n, f, s] = this.skinLod; let a = 0, c = n; this.body.onBeforeShadow = () => { a = geo.drawRange.start; c = geo.drawRange.count; geo.setDrawRange(n + f, s); }; this.body.onAfterShadow = () => geo.setDrawRange(a, c); }
    const ig = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) ig.setAttribute(k, geo.attributes[k]); ig.setIndex(new THREE.BufferAttribute(data.shell[quality], 1)); ig.instanceCount = shells; this.furGeo = ig;
    this.fur = mesh(ig, this.furMat); this.fur.receiveShadow = true; this.fur.renderOrder = 1;
    this.att = []; this.#eyes(quality); this.#whiskers(); this.collarG = new THREE.Group(); this.group.add(this.collarG); this.setCoat(def);
  }
  restOf(n) { return this.data.bones[this.index[n]].pos; }
  #attach(obj, bone, m) { obj.matrixAutoUpdate = false; obj.frustumCulled = false; this.group.add(obj); this.att.push({ obj, bone: this.index[bone], m }); return obj; }
  #eyes(q) {
    const e = this.data.eye, g = new THREE.SphereGeometry(e.r, 40, 28); this.eyes = [];
    this.eyeU = { uIris: { value: C('#8a9a4a') }, uIris2: { value: C('#405020') }, uPupil: { value: .5 }, uTrip: this.uniforms.uTrip, uTime: this.uniforms.uTime, uPupilDir: { value: new V3() }, uLid: { value: 0 } };
    for (const s of [1, -1]) {
      const m = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .06, metalness: 0, specularIntensity: .22 }); m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, this.eyeU);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEp=position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + EYE_FRAG_PARS).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + EYE_FRAG.replaceAll('uSide', '1.')); };
      const o = new THREE.Mesh(g, m); o.receiveShadow = true; const base = new V3(s * e.pos[0], e.pos[1], e.pos[2]), dir = new V3(s * .16, e.dir[1] * .6, e.dir[2]).normalize();
      const at = { obj: o, bone: this.index.head, m: new THREE.Matrix4(), base, dir, side: s }; o.matrixAutoUpdate = false; o.frustumCulled = false; this.group.add(o); this.att.push(at); this.eyes.push(at); this.#aim(at, 0, 0);
      const lm = this.lidMat ||= new THREE.MeshStandardMaterial({ color: '#666', roughness: .9, side: THREE.DoubleSide }), lid = new THREE.Mesh(this.lidGeo ||= new THREE.SphereGeometry(e.r + .0007, 28, 14, 0, Math.PI), lm);
      const la = { obj: lid, bone: this.index.head, m: new THREE.Matrix4(), base, dir, side: s }; lid.matrixAutoUpdate = false; lid.frustumCulled = false; this.group.add(lid); this.att.push(la); (this.lids ||= []).push(la);
    }
  }
  #aim(at, yaw, pitch) { // sphere's +Z is the pupil
    const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), at.dir.clone().applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'))); at.m.compose(at.base, q, WIDE.copy(at.k || ONE).multiplyScalar(1 + .07 * (this.wide || 0))); }
  blink(k) { // 0 open .. 1 shut: a skin cap rolls down over the ball
    for (const l of this.lids) { const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), l.dir).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.75 + k * 1.72, 0, l.side * -.2, 'ZXY'))); l.m.compose(l.base, q, WIDE.copy(l.k || ONE).multiplyScalar(1 + .07 * (this.wide || 0))); l.obj.visible = k > .02; } }
  look(yaw, pitch, wide = 0) { this.wide = wide; for (const e of this.eyes) this.#aim(e, yaw, pitch); } // wide 0..1: eyes like saucers
  #whiskers() {
    const pos = [], idx = [], al = [], roots = []; let k = 0, seed = 3; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const add = (p, d, len, droop, r) => { const n = 9, dir = new V3(...d).normalize(), side = new V3(0, 1, 0).cross(dir).normalize(), up = new V3().crossVectors(dir, side);
      for (let ring = 0; ring < 2; ring++) { const s = ring ? side : up; for (let i = 0; i <= n; i++) { const t = i / n, c = new V3(...p).addScaledVector(dir, len * t).add(new V3(0, -droop * t * t * len, t * t * len * .25)), w = r * (1 - t * .92);
        pos.push(c.x - s.x * w, c.y - s.y * w, c.z - s.z * w, c.x + s.x * w, c.y + s.y * w, c.z + s.z * w); al.push(t, t); if (i < n) { const a = k + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } k += (n + 1) * 2; for (let i = 0; i < (n + 1) * 2; i++) roots.push(p); } };
    for (const s of [1, -1]) { for (let row = 0; row < 3; row++) for (let c = 0; c < 4; c++) add([s * (.0125 + c * .0014), .3015 - row * .0028, -(.2755 - c * .0032)], [s * (1 + R() * .1), .30 - row * .2 + R() * .08, -.42 + c * .20], .036 + c * .006 + R() * .008, .35 + R() * .3, .00021);
      for (let i = 0; i < 3; i++) add([s * (.012 + i * .003), .3315, -(.2545 - i * .003)], [s * (.5 + i * .25), .95, -.55], .024 + R() * .006, .4, .00016); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
    const m = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: .35, side: THREE.DoubleSide, emissive: '#fff4e4', emissiveIntensity: .06 }); this.whisk = this.#attach(new THREE.Mesh(g, m), 'head', new THREE.Matrix4()); this.whiskBase = { pos: Float32Array.from(pos), roots };
  }
  #breed(def) { if (this.shaped === def.id) return; this.shaped = def.id; const a = this.geo.attributes; this.hairK = reshape(this.data, this.src, def.id, a.position.array, a.normal.array, a.fur.array); a.position.needsUpdate = a.normal.needsUpdate = a.fur.needsUpdate = true;
    const e = this.data.eye, k = eyeScale(def.id); for (const t of [...this.eyes, ...this.lids]) { t.base.set(...warpHead([t.side * e.pos[0], e.pos[1], e.pos[2]], def.id)); (t.k ||= new V3()).set(...k); } this.look(0, 0);
    const w = this.whiskBase, p = this.whisk.geometry.attributes.position; let last = null, d = null; for (let i = 0; i < w.roots.length; i++) { const r = w.roots[i]; if (r !== last) { last = r; const q = warpHead(r, def.id); d = [q[0] - r[0], q[1] - r[1], q[2] - r[2]]; } for (let c = 0; c < 3; c++) p.array[i * 3 + c] = w.pos[i * 3 + c] + d[c]; } p.needsUpdate = true; this.whisk.visible = !def.bare; }
  setCoat(def) {
    this.def = def; this.#breed(def); const g = this.src, o = new THREE.Color(), a = this.coat.array, reg = {}; o.a = 0;
    for (let i = 0; i < g.nv; i++) { reg.tail = g.reg[i * 4] / 255; reg.head = g.reg[i * 4 + 1] / 255; reg.ear = g.reg[i * 4 + 2] / 255; reg.inner = g.reg[i * 4 + 3] / 255; def.paint(o, g.pos[i * 3], g.pos[i * 3 + 1], -g.pos[i * 3 + 2], reg); a[i * 4] = o.r; a[i * 4 + 1] = o.g; a[i * 4 + 2] = o.b; a[i * 4 + 3] = o.a; }
    this.coat.needsUpdate = true; this.uniforms.uFurLen.value = def.fur * this.hairK; this.uniforms.uBare.value = def.bare ? 1 : 0; this.uniforms.uSkin.value.copy(C(def.skin)); this.eyeU.uIris.value.copy(C(def.eye[0])); this.eyeU.uIris2.value.copy(C(def.eye[1])); this.basePupil = def.pupil; def.paint(o, .022, .326, .25, { tail: 0, head: 1, ear: 0, inner: 0 }); this.lidMat.color.setRGB(o.r * .7, o.g * .66, o.b * .64);
    this.uniforms.uWhite.value = /pamuk|boncuk/.test(def.id) ? 1 : 0;
    if (this.hat) this.wear(this.hat); this.att = this.att.filter(t => { if (t.collar) this.group.remove(t.obj); return !t.collar; }); this.uniforms.uCollar.value = def.collar ? 1 : 0; if (def.collar) this.#collar(def.collar);
  }
  #collar(hex) {
    const mat = new THREE.MeshStandardMaterial({ color: hex, roughness: .72 }), metal = new THREE.MeshStandardMaterial({ color: '#d8c48a', roughness: .25, metalness: 1 });
    // ring frame at the throat, tilted with the neck
    const c = new V3(0, .272, -.163), ax = new V3(0, .62, -.78).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), ax), M = new THREE.Matrix4().compose(c, q, new V3(1, 1, 1));
    const band = []; for (const [r, h] of [[.0475, -.0052], [.0488, -.0045], [.0492, 0], [.0488, .0045], [.0475, .0052], [.0460, 0], [.0475, -.0052]]) band.push(new THREE.Vector2(r, h));
    const add = (g, m, mm) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; this.#attach(o, 'neck2', M.clone().multiply(mm || new THREE.Matrix4())); this.att[this.att.length - 1].collar = true; };
    const T = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
    add(new THREE.LatheGeometry(band, 64), mat); add(new THREE.SphereGeometry(.0062, 20, 14), metal, T(0, -.010, -.0502)); add(new THREE.TorusGeometry(.0028, .0007, 8, 20), metal, T(0, -.0035, -.0507));
    const bow = new THREE.SphereGeometry(.0085, 20, 14); for (const s of [1, -1]) add(bow, mat, T(s * .0095, 0, .0523, 0, 0, s * .25, 1.05, .72, .42)); add(new THREE.SphereGeometry(.0038, 14, 10), mat, T(0, 0, .0555));
  }
  // a hat: origin sits on the crown between the ears
  wear(o) { this.att = this.att.filter(t => { if (t.hat) this.group.remove(t.obj); return !t.hat; }); this.hat = o; if (!o) return; const c = warpHead([0, .3475, -.2185], this.def.id), m = new THREE.Matrix4().makeRotationX(-.12).setPosition(c[0], c[1], c[2]); o.traverse(q => { q.frustumCulled = false; if (q.isMesh) q.castShadow = true; }); this.#attach(o, 'head', m); this.att[this.att.length - 1].hat = true; }
  // bm: Float32Array of world bone matrices relative to rest pose, written by the rig
  apply() { const m = new THREE.Matrix4(), b = this.skel.boneMatrices; for (const t of this.att) { m.fromArray(b, t.bone * 16).multiply(t.m); t.obj.matrix.copy(m); t.obj.matrixWorldNeedsUpdate = true; } }
  lod(d) { const n = Math.round(this.shells * Math.min(1.3, Math.sqrt(this.hairK || 1)) * (this.eco || 1) * Math.min(1, Math.max(.3, 1 / d))); this.furGeo.instanceCount = n; this.uniforms.uShells.value = n; if (this.skinLod) { const [m, f] = this.skinLod; d > .9 ? this.geo.setDrawRange(m, f) : this.geo.setDrawRange(0, m); } }
}
