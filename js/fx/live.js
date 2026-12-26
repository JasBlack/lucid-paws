// Live ornament textures, rendered on the GPU while a trip is running:
//  girih:  Hankin polygons-in-contact on a 4.8.8 tiling; the contact angle breathes, so stars open into kites and back
//  turing: a real Gray-Scott reaction-diffusion field (toroidal), its parameters wandering between spots and labyrinths, plus caustics in alpha
import * as THREE from 'three';
import { common } from './glsl.js';

const vs = /* glsl */`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;

export function createLive({ renderer, uniforms, fsq, quality, own = s => s }) {
  const S = quality === 'low' ? 256 : 512, N = 256;
  const opt = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: quality === 'low' ? 2 : 8 };
  const girih = new THREE.WebGLRenderTarget(S, S, opt), turing = new THREE.WebGLRenderTarget(S, S, opt);
  const simType = quality !== 'low' && renderer.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType;
  const sim = [0, 1].map(() => new THREE.WebGLRenderTarget(N, N, { type: simType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false }));
  const mat = (fragmentShader, u) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: own(fragmentShader), uniforms: { ...uniforms, ...u }, depthTest: false, depthWrite: false, toneMapped: false });

  const girihMat = mat(common + /* glsl */`
  varying vec2 vUv;
  float seg(vec2 p, vec2 a, vec2 b){ vec2 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
  float ves(vec2 p, float w, float h){ p=abs(p); float R=(w*w+h*h)/(2.*h); return p.x>w?length(vec2(p.x-w,p.y)):length(vec2(p.x,p.y+R-h))-R; }
  // returns distance to strap line (x), side towards the centre (y>0)
  vec3 hankin(vec2 p, float n, float rho, float th, float ext, out vec2 f){
    float a=atan(p.y,p.x), s=6.2831853/n; a=abs(mod(a+s*.5,s)-s*.5); float r=length(p); f=r*vec2(cos(a),sin(a));
    vec2 M=vec2(rho,0.), D=vec2(-sin(th),cos(th)); float b=s*.5; vec2 e=vec2(cos(b),sin(b));   // sector boundary direction
    float k=(M.x*e.y-M.y*e.x)/(D.y*e.x-D.x*e.y); vec2 X=M+D*k;                               // ray meets its mirror image
    float d=seg(f,M,X); vec2 fm=2.*dot(f,e)*e-f;                                             // mirrored point: the neighbour's ray running on
    d=min(d,seg(fm,X,X+D*ext*rho));
    float side=dot(f-M,vec2(-D.y,D.x));
    return vec3(d,side,r/rho); }
  #ifdef TRIP_OWN
  void main(){ vec2 p=fract(vUv); float t=tripT, aa=1.6/${S}., relief=0.; vec3 col=vec3(0.); /*@TILE*/ col*=.92+.14*tripNoise(vec3(p*23.,1.)); gl_FragColor=vec4(max(col,0.),relief); }
  #else
  void main(){
    vec2 p=fract(vUv)-.5; float th=1.02+.17*sin(tripT*.21); vec2 f; vec3 h; bool oct=(abs(p.x)+abs(p.y))<.70711; float aa=1.6/${S}.;
    vec3 col; float relief; const float pi=3.14159265;
    if(oct) h=hankin(p,8.,.5,th,.62,f);
    else { vec2 q=abs(p)-.5; q=vec2(q.x+q.y,q.x-q.y)*.70711; h=hankin(q,4.,.20711,th*.93,.35,f); }
    if(oct){
      float star=smoothstep(-aa,aa,h.y);                       // inside the star
      col=mix(tripPal[1]*.95,tripPal[0]*1.05,star);
      float petal=ves(f-vec2(.255,0.),.075,.030); col=mix(col,tripPal[3]*.95,smoothstep(aa,-aa,petal-.006)*star); col=mix(col,tripPal[2],smoothstep(aa,-aa,petal)*star);
      float a=atan(p.y,p.x), rr=length(p); float ros=rr-.105-.030*cos(a*8.+tripT*.25); 
      col=mix(col,tripPal[3],smoothstep(aa,-aa,ros)); float ros2=rr-.082-.026*cos(a*8.+tripT*.25); col=mix(col,tripPal[4],smoothstep(aa,-aa,ros2));
      col=mix(col,tripPal[0],smoothstep(aa,-aa,rr-.040)); col=mix(col,tripPal[3],smoothstep(aa,-aa,rr-.018));
      vec2 fk=f-vec2(.405,.0); float bud=ves(fk.xy,.050,.018); col=mix(col,tripPal[3],smoothstep(aa,-aa,bud)*.9);
    } else {
      float star=smoothstep(-aa,aa,h.y); col=mix(tripPal[2]*.95,tripPal[4],star); vec2 q=abs(p)-.5; float r=length(q);
      col=mix(col,tripPal[3],smoothstep(aa,-aa,abs(r-.055)-.010)); col=mix(col,tripPal[0],smoothstep(aa,-aa,r-.028));
    }
    float w=.0155, line=h.x-w; col=mix(col,tripPal[0]*.45,smoothstep(aa,-aa,line-.0065)); col=mix(col,tripPal[3]*1.02,smoothstep(aa,-aa,line));
    relief=smoothstep(w+.006,w-.004,h.x)*(.75+.25*smoothstep(0.,w,w-h.x));
    // hand-painted glaze: slight pooling
    col*=.90+.16*tripNoise(vec3(p*23.,1.));
    gl_FragColor=vec4(col,relief); }
  #endif`, {});

  const simMat = mat(common + /* glsl */`
  varying vec2 vUv; uniform sampler2D tS; uniform float uSeed;
  void main(){ ivec2 c=ivec2(gl_FragCoord.xy); const int N=${N};
    if(uSeed>.5){ vec3 q=vec3(gl_FragCoord.xy*.16,1.); float v=step(.70,tripNoise(q)); gl_FragColor=vec4(1.-.5*v,.28*v,0.,1.); return; }
    #define T(x,y) texelFetch(tS,(c+ivec2(x,y)+N)%N,0).xy
    vec2 s=T(0,0), l=.2*(T(1,0)+T(-1,0)+T(0,1)+T(0,-1))+.05*(T(1,1)+T(-1,1)+T(1,-1)+T(-1,-1))-s;
    vec2 u=vUv*6.2831853; float m=.5+.5*sin(u.x+tripT*.10)*sin(u.y-tripT*.07);
    float f=mix(.0345,.0420,m), k=mix(.0605,.0612,m);
    float r=s.x*s.y*s.y; s+=vec2(1.*l.x-r+f*(1.-s.x), .5*l.y+r-(f+k)*s.y); gl_FragColor=vec4(clamp(s,0.,1.),0.,1.); }`, { tS: { value: null }, uSeed: { value: 0 } });

  const showMat = mat(common + /* glsl */`
  varying vec2 vUv; uniform sampler2D tS;
  float V(vec2 u){ u=u*${N}.-.5; vec2 f=fract(u); ivec2 i=ivec2(floor(u)); const int N=${N};   // smooth bicubic-ish upsample of the sim
    f=f*f*(3.-2.*f); float a=texelFetch(tS,(i+N)%N,0).y,b=texelFetch(tS,(i+ivec2(1,0)+N)%N,0).y,c=texelFetch(tS,(i+ivec2(0,1)+N)%N,0).y,d=texelFetch(tS,(i+ivec2(1,1)+N)%N,0).y;
    return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
  float caustic(vec2 u){ vec2 p=u*6.2831853*2.-250., i=p; float c=1.; const float I=.0052;
    for(int n=0;n<4;n++){ float t=tripT*.42*(1.-(3.5/float(n+1)))+23.; i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x)); c+=1./length(vec2(p.x/(sin(i.x+t)/I),p.y/(cos(i.y+t)/I))); }
    c=1.17-pow(c/4.,1.4); return clamp(pow(abs(c),8.),0.,1.); }
  void main(){ float e=1./${N}.; float v=V(vUv)*.5+.125*(V(vUv+vec2(e,0))+V(vUv-vec2(e,0))+V(vUv+vec2(0,e))+V(vUv-vec2(0,e)));
    float b=smoothstep(.13,.21,v), core=smoothstep(.27,.36,v), rim=smoothstep(.07,.13,v)*(1.-b);
    vec2 u=vUv*6.2831853; float m=.5+.5*sin(u.x+1.3*sin(u.y)+tripT*.13)*cos(u.y-tripT*.09);
    vec3 col=mix(tripPal[0]*.95,mix(tripPal[1],tripPal[2],smoothstep(.42,.60,m)),b);
    col=mix(col,tripPal[3],core*.8); col=mix(col,tripPal[4],rim*.8);
    gl_FragColor=vec4(col,caustic(vUv)); }`, { tS: { value: null } });

  let cur = 0, steps = 0, seeded = false, tick = 0;
  function simulate(n) {
    if (!seeded) { simMat.uniforms.uSeed.value = 1; fsq(simMat, sim[0]); simMat.uniforms.uSeed.value = 0; seeded = true; }
    for (let i = 0; i < n; i++) { simMat.uniforms.tS.value = sim[cur].texture; fsq(simMat, sim[1 - cur]); cur = 1 - cur; }
    steps += n;
  }
  return {
    girih: girih.texture, turing: turing.texture,
    warm(n) { if (steps < 900) simulate(n); },
    get steps() { return steps; },
    update() {
      simulate(6);
      // one ornament per frame, alternating: each refreshes at 30 Hz
      if (tick < 2 || tick % 2 === 0) fsq(girihMat, girih);
      if (tick < 2 || tick % 2 === 1) { showMat.uniforms.tS.value = sim[cur].texture; fsq(showMat, turing); }
      tick++;
    },
  };
}
