// Physically based low-sun sky with ray-marched lit clouds, baked once into a panorama (azimuth x, elevation = -4 + 94 v^2 degrees).
// The same panorama feeds the dome, the fog colour (blurred mips) and the PMREM environment.
import * as THREE from 'three';
import { NIGHT_FS, domeNight } from './levels/night-sky.js';
export const SKY_GLSL = /* glsl */`
uniform sampler2D tSky;
vec2 skyUV(vec3 d){ float el=degrees(asin(clamp(d.y,-1.,1.))); return vec2(atan(d.x,-d.z)/6.2831853+.5, sqrt(clamp((el+4.)/94.,0.,1.))); }
vec3 skyAt(vec3 d, float lod){ return textureLod(tSky, skyUV(d), lod).rgb; }
`;
const FS = /* glsl */`
precision highp float; //DEFS
in vec2 vUv; out vec4 o; uniform vec3 sun; uniform vec2 rng; uniform int STEPS;
float h3(vec3 p){ uvec3 q=uvec3(ivec3(p)+2048); uint n=q.x*1597334677u^q.y*3812015801u^q.z*2798796415u; n=(n^(n>>15u))*2246822519u; n^=n>>13u; return float(n&0xffffffu)/16777215.; }
float n3(vec3 p){ vec3 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p,int k){ float a=.5,r=0.; for(int i=0;i<7;i++){ if(i>=k) break; r+=a*n3(p); p=p*2.03+vec3(17.1,3.7,9.2); a*=.5; } return r; }
const float RE=6360e3, RA=6440e3; const vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6), bO=vec3(.65e-6,1.88e-6,.085e-6)*1.2; const float bM=11e-6;
float hitS(vec3 p, vec3 d, float R){ float b=dot(p,d), c=dot(p,p)-R*R, D=b*b-c; return D<0.?-1.:-b+sqrt(D); }
vec3 scatter(vec3 d, float tmax, out vec3 T){ vec3 p=vec3(0.,RE+60.,0.); float t=min(tmax,hitS(p,d,RA)), dt; vec3 L=vec3(0.); vec3 od=vec3(0.); float mu=dot(d,sun), pR=.0597*(1.+mu*mu), g=.78, pM=.1194*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5)); float t0=0.; vec3 SR=vec3(0.), SM=vec3(0.), MS=vec3(0.);
  for(int i=0;i<24;i++){ float t1=t*pow(float(i+1)/24.,2.); dt=t1-t0; vec3 q=p+d*(t0+dt*.5); t0=t1; float h=length(q)-RE; vec3 dn=vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25000.)/15000.)); od+=dn*dt; float ts=hitS(q,sun,RA), ds=ts/8.; vec3 ol=vec3(0.); for(int j=0;j<8;j++){ float hh=length(q+sun*ds*(float(j)+.5))-RE; hh=max(hh,0.); ol+=vec3(exp(-hh/8000.),exp(-hh/1200.),max(0.,1.-abs(hh-25000.)/15000.))*ds; } vec3 tau=bR*(od.x+ol.x)+bM*1.1*(od.y+ol.y)+bO*(od.z+ol.z); vec3 a=exp(-tau); SR+=a*dn.x*dt; SM+=a*dn.y*dt; vec3 av=exp(-(bR*od.x+bM*1.1*od.y+bO*od.z)); MS+=av*dn.x*dt; }
  T=exp(-(bR*od.x+bM*1.1*od.y+bO*od.z)); L=SR*bR*pR+SM*bM*pM; vec3 ms=MS*bR*vec3(.050,.046,.040); return (L*24.+ms*5.0); }
float cld(vec3 p, int k){ float h=(p.y-1100.)/1500.; if(h<0.||h>1.) return 0.; vec3 q=p*vec3(1./1500.,1./900.,1./1500.)+vec3(11.3,0.,4.1); float cov=fbm(vec3(p.xz/6500.,3.)+vec3(5.7,1.2,0.),3); float b=fbm(q,k); float sh=smoothstep(0.,.12,h)*smoothstep(1.,.35,h); return clamp((b*sh-.835+cov*.62)*5.5,0.,1.); }
void main(){ float v=mix(rng.x,rng.y,vUv.y), el=radians(-4.+94.*v*v), az=(vUv.x-.5)*6.2831853; vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)); vec3 T; vec3 ds=normalize(vec3(d.x,max(d.y,.004),d.z)); vec3 c=scatter(ds,1e9,T); float mu=dot(ds,sun);
  vec3 Ts; { vec3 dummy=scatter(sun,1e9,Ts); } vec3 sunC=Ts*SNC*9.;
  // thin high cirrus
  { float t=9000./max(ds.y+.02,.03); vec2 p=ds.xz*t/14000.; float w=fbm(vec3(p*vec2(1.1,3.2)+fbm(vec3(p*1.6,1.),4)*1.3,7.),6); float m=smoothstep(.50,.80,w)*smoothstep(.02,.18,ds.y); vec3 cc=sunC*(.10+.35*pow(max(mu,0.),6.)+.75*pow(max(mu,0.),60.))+vec3(.20,.25,.34); c=mix(c,cc,m*.42); }
  // cumulus slab
  if(ds.y>.012){ float t0=1100./ds.y, t1=min(2600./ds.y,60000.); if(t0<60000.){ float stp=(t1-t0)/float(STEPS); float tr=1.; vec3 L=vec3(0.); float jt=h3(vec3(gl_FragCoord.xy,1.)); float dpt=0.; for(int i=0;i<64;i++){ if(i>=STEPS||tr<.02) break; float t=t0+stp*(float(i)+jt); vec3 p=ds*t; float den=cld(p,6); if(den>.002){ float ls=0.; for(int j=1;j<5;j++) ls+=cld(p+sun*float(j*j)*60.,4)*float(2*j-1)*60.; float be=exp(-ls*.0045)*.8+exp(-ls*.0011)*.2; float ph=mix(.75,1.9,pow(max(mu,0.),8.))+3.2*pow(max(mu,0.),90.); float pw=1.-exp(-den*3.); float hh=(p.y-1100.)/1500.; vec3 amb=mix(vec3(.36,.31,.33),vec3(.50,.53,.62),hh)+vec3(.45,.24,.10)*pow(max(mu*.5+.5,0.),3.)*(1.-hh); vec3 S=sunC*be*ph*(.35+.65*pw)*.20+amb; float a=exp(-den*stp*.0042); if(dpt==0.) dpt=t; L+=tr*(1.-a)*S; tr*=a; } } vec3 cT; float hz=1.-exp(-t0/26000.); c=mix(c*tr+L*1., c, clamp(hz,0.,1.)*(1.-tr)+0.); } }
  // horizon haze: warm towards the sun
  float hz=exp(-max(d.y,0.)*13.); float sd=max(mu*.5+.5,0.); vec3 hc=mix(HZA,HZB,pow(sd,4.)); float hz2=exp(-max(d.y,0.)*4.5); c=mix(c,mix(HZA*.92,HZB*.76,pow(sd,2.5)),hz2*HZK); c*=mix(vec3(1.),ZEN,smoothstep(.0,.55,d.y)); c=mix(c,hc,hz*.6); c=max(c,0.); o=vec4(min(c,vec3(40.)),1.); }`;
export async function createSky({ renderer, trip, sunDir, quality, scale = 1, level }) {
  const D = level?.sky?.day || {}, v3s = a => `vec3(${a.map(x => (+x).toFixed(3)).join(',')})`; // day: haze, glow (towards the sun), hazeK, zenith, cloud, disc, ground: linear colours
  const nt = level?.sky?.night; // { moon: direction of the disc, moonR, moonL, ground: colour under the horizon }: a moonlit night instead of the low sun
  const W = Math.round((quality === 'low' ? 2048 : 4096) * scale), H = Math.round((quality === 'low' ? 512 : 1024) * scale / 8) * 8;
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { sun: { value: sunDir }, rng: { value: new THREE.Vector2(0, 1) }, STEPS: { value: quality === 'low' ? 18 : 32 } }, vertexShader: 'out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: nt ? (nt.sky ? nt.sky(NIGHT_FS) : NIGHT_FS) : FS.replace('//DEFS', `\n#define HZA ${v3s(D.haze || [.80, .62, .56])}\n#define HZB ${v3s(D.glow || [2.5, 1.30, .50])}\n#define HZK ${(D.hazeK ?? .42).toFixed(3)}\n#define ZEN ${v3s(D.zenith || [1, 1, 1])}\n#define SNC ${v3s(D.cloud || [1.05, .86, .66])}`) });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(), cam = new THREE.Camera(); q.frustumCulled = false; s.add(q);
  const ac = renderer.autoClear; renderer.autoClear = false; const N = 8; rt.texture.mipmapsAutoUpdate = false; rt.scissorTest = true; // strips keep phone GPUs from timing out
  for (let i = 0; i < N; i++) { rt.viewport.set(0, 0, W, H); rt.scissor.set(0, i * H / N, W, H / N); if (i === N - 1) rt.texture.mipmapsAutoUpdate = true; renderer.setRenderTarget(rt); renderer.render(s, cam); if (i % 2) await new Promise(r => setTimeout(r, 0)); }
  rt.scissorTest = false; renderer.setRenderTarget(null); renderer.autoClear = ac;
  const uni = { tSky: { value: rt.texture }, uSun: { value: sunDir }, uDisc: { value: 1 }, uGround: { value: new THREE.Color(...(nt?.ground || D.ground || [0.46, 0.33, 0.235])) } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, uniforms: { ...uni, ...(trip?.glsl?.sky ? trip.uniforms : {}) },
    vertexShader: `varying vec3 vD;\n#include <common>\nvoid main(){ vD=position;\n#include <begin_vertex>\n vec4 mvPosition=vec4(mat3(viewMatrix)*(transformed*1.0),1.); vec4 q=projectionMatrix*mvPosition; gl_Position=q.xyww; gl_Position.z=q.w*.99999; }`,
    fragmentShader: `varying vec3 vD; uniform vec3 uSun; uniform float uDisc; uniform vec3 uGround;\n#include <common>\n${SKY_GLSL}\n${trip?.glsl?.sky || ''}\n${nt ? domeNight(nt) : ''}void main(){ vec3 d=normalize(vD); vec3 c=texture2D(tSky,skyUV(d)).rgb; float mu=dot(d,uSun); ${nt ? 'if(uDisc>.5) c=nightDome(c,d,texture2D(tSky,skyUV(d)).a);' : 'c+=uDisc*'+v3s(D.disc || [1, .72, .42])+'*(smoothstep(.99994,.99997,mu)*90.+pow(max(mu,0.),1400.)*4.+pow(max(mu,0.),160.)*.55);'} c=mix(c,uGround,(1.-uDisc)*smoothstep(-.02,-.10,d.y)); ${trip?.glsl?.sky ? 'if(uDisc>.5&&tripL>.001){ c=mix(c,tripSky(d,tripT),smoothstep(.0,.7,tripL)); }' : ''} gl_FragColor=vec4(c,1.);\n#include <opaque_fragment_skip>\n}`.replace('#include <opaque_fragment_skip>', '') }));
  dome.frustumCulled = false; dome.renderOrder = -10; dome.name = 'sky';
  // environment without the disc; the lower half is sunlit city bounce
  const es = new THREE.Scene(), ed = dome.clone(); ed.material = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); }', uniforms: { ...uni, uDisc: { value: 0 } }, fragmentShader: dome.material.fragmentShader.replace(trip?.glsl?.sky || '@@', '').replace(/if\(uDisc>\.5[^}]*\}/, '') }); es.add(ed); const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromScene(es, 0, 0.1, 10).texture; pm.dispose();
  if (trip) trip.patch(dome.material);
  return { dome, env, texture: rt.texture, uni };
}
