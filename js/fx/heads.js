// Waves of pulsing rainbow cat heads: glossy balloon heads that surge outwards over the rooftops ring after ring, a double helix
// streaming towards the sun at the peak of a trip, and a few melting giants far out over the city. All motion lives in the vertex shader.
import * as THREE from 'three';
import { common, vertexWarp } from './glsl.js';

// ---- the head: a smooth-union SDF, sampled along the rays of a subdivided sphere. Front +z, up +y, about one unit in radius ----
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const len = (x, y, z) => Math.hypot(x, y, z);
const ell = (x, y, z, a, b, c) => { const k = len(x / a, y / b, z / c), q = len(x / (a * a), y / (b * b), z / (c * c)); return q < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / q; };
export const EYE = [0.262, -0.035, 0.40, 0.185];       // centre of the right eyeball and its radius
function sdf(x, y, z) {
  const X = Math.abs(x);
  let d = ell(x, y + 0.07, z + 0.02, 0.66, 0.56, 0.55);                                               // skull
  d = smin(d, len(X - 0.33, y + 0.27, z - 0.14) - 0.335, 0.22);                                         // cheeks
  d = smin(d, ell(X - 0.115, y + 0.295, z - 0.50, 0.165, 0.135, 0.15), 0.10);                          // muzzle pads
  d = smin(d, len(x, y + 0.42, z - 0.42) - 0.115, 0.12);                                               // chin
  d = smin(d, ell(x, y + 0.165, z - 0.52, 0.085, 0.10, 0.14), 0.13);                                   // bridge and nose
  // ear: a round cone leaning out, flattened front to back, with a dished front
  const ax = 0.335, ay = 0.26, bx = 0.515, by = 0.86, px = X - ax, py = y - ay, L2 = (bx - ax) ** 2 + (by - ay) ** 2, t = Math.min(1, Math.max(0, (px * (bx - ax) + py * (by - ay)) / L2));
  const r = 0.275 * (1 - t) ** 0.85 + 0.035; let e = len(px - (bx - ax) * t, py - (by - ay) * t, (z + 0.03 + 0.05 * t) * 1.55) - r;
  e = smax(e, -ell(X - 0.43, y - 0.52, z - 0.17, 0.155, 0.33, 0.165), 0.07);
  d = smin(d, e, 0.13);
  d = smax(d, -(len(X - EYE[0] - 0.01, y - EYE[1], z - EYE[2] - 0.05) - 0.185), 0.07);                  // sockets
  return smin(d, len(X - EYE[0], y - EYE[1], z - EYE[2]) - EYE[3], 0.018);                             // eyeballs
}
export function headGeometry(detail, whiskers) {
  const ico = new THREE.IcosahedronGeometry(1, detail).attributes.position, map = new Map(), pos = [], nrm = [], kind = [], idx = [], v = new THREE.Vector3(), q = new THREE.Vector3();
  const pull = [[[0.45, 0.84, -0.03], 0.34, 0.20], [[-0.45, 0.84, -0.03], 0.34, 0.20], [[0.42, -0.08, 0.86], 0.20, 0.10], [[-0.42, -0.08, 0.86], 0.20, 0.10], [[0, -0.45, 0.89], 0.22, 0.10]].map(([d, k, s]) => [new THREE.Vector3(...d).normalize(), k, s]);
  for (let i = 0; i < ico.count; i++) {
    const key = [ico.getX(i), ico.getY(i), ico.getZ(i)].map(a => Math.round(a * 1e4)).join(); let id = map.get(key);
    if (id === undefined) {
      v.fromBufferAttribute(ico, i).normalize(); for (const [d, k, s] of pull) { q.copy(d).sub(v); v.addScaledVector(q, k * Math.exp(-q.lengthSq() / s)); } v.normalize();       // more vertices where the shape is
      let t = 1.25; for (let n = 0; n < 90; n++) { const d = sdf(v.x * t, v.y * t, v.z * t); if (d < 4e-4) break; t -= Math.max(d * 0.6, 3e-4); }                              // outermost surface
      const x = v.x * t, y = v.y * t, z = v.z * t, h = 0.012; q.set(sdf(x + h, y, z) - sdf(x - h, y, z), sdf(x, y + h, z) - sdf(x, y - h, z), sdf(x, y, z + h) - sdf(x, y, z - h)).normalize();
      id = pos.length / 3; pos.push(x, y, z); nrm.push(q.x, q.y, q.z); kind.push(0); map.set(key, id);
    }
    idx.push(id);
  }
  if (whiskers) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (const c of [0, 1]) { // crossed, tapering blades with a droop
    const a = (i - 1) * 0.30, n = 5, o = pos.length / 3;
    for (let j = 0; j <= n; j++) { const t = j / n, w = 0.013 * (1 - t) + 0.002, x = s * (0.20 + 0.78 * t * Math.cos(a)), y = -0.27 - (i - 1) * -0.045 + 0.62 * t * Math.sin(a) - 0.16 * t * t, z = 0.56 - 0.30 * t * t; for (const k of [-1, 1]) { pos.push(x, y + (c ? 0 : k * w), z + (c ? k * w : 0)); nrm.push(0, c ? 1 : 0.4, c ? 0 : 0.92); kind.push(1); } }
    for (let j = 0; j < n; j++) { const b = o + j * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(idx); return g;
}

const RINGS = 6, EVERY = 2.0;      // a new ring leaves the cat every EVERY beats
const vert = common + vertexWarp + /* glsl */`
attribute float aKind; attribute vec4 aI, aR;            // aI: choreography 0 wave 1 helix 2 giant, group, place 0..1, serial; aR: random
uniform vec4 uRing[${RINGS}]; uniform vec3 uAxisO, uAxisD; uniform float uAmt, uPeak, uBack; uniform vec3 uEye;
varying vec3 vL, vN, vP, vG; varying float vHue, vK, vBlink, vMelt, vPulse, vFar;
float bump(float x){ x=fract(x); float a=smoothstep(0.,.16,x), b=1.-smoothstep(.16,.85,x); return a*b; }      // quick swell, slow release
float smin_(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
void main(){
  float t=tripT, B=tripBeat, S=0., pulse=0., hue=0., melt=0., roll=0.; vec3 c=vec3(0.); float M=mix(.6,1.,tripMotion);
  if(aI.x<.5){ // rings surging outwards, in steps on the beat
    int k=int(aI.y+.5); vec4 G=uRing[k]; float age=B-G.w, life=${(RINGS * EVERY).toFixed(1)}, a=age/life;
    float go=age-.72*sin(6.28318*age)/6.28318, u=go/life, R=4.6+54.*u*(.55+.45*u); float odd=mod(G.w/${EVERY.toFixed(1)}+.5,2.)<1.?0.:.5;
    float an=6.28318*(aI.z+odd*aR.w*0.+odd/${'NPER'}.)+.16*u*(odd*4.-1.)+t*.02;
    float crest=sin(an*4.+R*.10-t*.5);
    c=G.xyz+vec3(cos(an)*R, mix(2.9,1.6,smoothstep(8.,20.,R))+.055*R+(.35+.085*R)*crest+(.3+.02*R)*sin(age*2.2+aR.x*6.28), sin(an)*R);
    pulse=bump(B-u*4.5+aI.z*3.); hue=aI.z*2.+u*1.6-t*.10;
    S=mix(.46,3.6,smoothstep(0.,.95,u))*(.86+.28*aR.y); S*=smoothstep(.0,.13,a)*smoothstep(1.,.80,a)*step(0.,age)*step(a,1.)*uAmt;
    roll=.30*sin(B*3.14159+aI.z*18.85);
  } else if(aI.x<1.5){ // double helix pouring out of the sun and past the cat
    float s=fract(aI.z-t*.050*M), along=mix(-16.,96.,s); vec3 D=uAxisD, X=normalize(cross(vec3(0,1,0),D)), Y=cross(D,X);
    float an=along*.17+aI.y*3.14159+t*.35*M, r=7.2+.030*max(along,0.)+.9*sin(along*.12-t*.9);
    c=uAxisO+vec3(0.,3.2,0.)+D*along+(X*cos(an)+Y*sin(an))*r;
    pulse=bump(B-along*.055); hue=along*.022-t*.12+aI.y*.5; S=mix(.75,2.1,smoothstep(0.,70.,along))*(.9+.2*aR.y)*smoothstep(0.,.10,s)*smoothstep(1.,.86,s);
    S*=smoothstep(aR.x*.6,aR.x*.6+.4,uPeak)*smoothstep(0.,.3,uAmt); roll=an*.35;
  } else { // giants, fixed in the world, re-entering at the far edge of a wrapping box
    vec3 bx=vec3(230.,1.,230.); vec2 g=mod(aR.xz*bx.xz-tripCat.xz+bx.xz*.5,bx.xz)-bx.xz*.5; float ed=max(abs(g.x),abs(g.y))/(bx.x*.5), d=length(g);
    c=vec3(tripCat.x+g.x, tripCat.y+5.+20.*aR.y+1.8*sin(t*.33+aR.w*40.), tripCat.z+g.y);
    S=mix(3.,8.,aR.w)*smoothstep(1.,.82,ed)*smoothstep(26.,46.,d)*smoothstep(.15+.3*aR.y,.65+.3*aR.y,tripL)*mix(uBack,1.,uAmt); pulse=.45*bump(B*.5+aR.w); hue=aR.w*3.-t*.05; melt=1.; roll=.18*sin(t*.4+aR.x*9.);
  }
  // keep the play readable: free air around the cat, along the line of sight, and at floor height just ahead
  vec3 ec=tripCat-uEye; float h=clamp(dot(c-uEye,ec)/max(dot(ec,ec),1e-3),0.,1.); float ds=length(c-uEye-ec*h)-S*1.15, dc=length(c-tripCat)-S*1.15, dh=length(c.xz-tripCat.xz), dy=c.y-S*1.3-tripCat.y;
  float free=smoothstep(.7,2.2,ds)*smoothstep(7.,13.,dh); free*=1.-(1.-smoothstep(1.0,1.9,dy))*smoothstep(-3.6,-2.2,dy)*smoothstep(26.,18.,dh)*(aI.x>1.5?0.:1.);
  S*=free; vK=aKind; vL=position; vHue=hue; vPulse=pulse; vMelt=melt; vBlink=pow(max(0.,sin(t*(.55+.3*aR.y)+aR.w*50.)),60.);
  if(S<.012){ gl_Position=vec4(2.,2.,2.,1.); vN=vG=vP=vec3(0.); vFar=0.; return; }
  // the body bends with the folded city, like everything else
  vec3 cw=tripWarp(c); float cam=length(cw-uEye); vFar=cam;
  // frame: faces the cat, lazily, and leans
  vec3 look=normalize(mix(tripCat+vec3(0.,.4,0.),uEye,.55)-cw+vec3(sin(t*.7+aR.w*30.),.5*sin(t*.9+aR.x*30.),cos(t*.6+aR.y*30.))*.16*length(tripCat-cw));
  vec3 X=normalize(cross(vec3(0,1,0),look)), Y=cross(look,X); float cr=cos(roll), sr=sin(roll); vec3 X2=X*cr+Y*sr; Y=Y*cr-X*sr; X=X2;
  vec3 l=position, n=normal;
  // balloon breathing, and the beat: squash first, then stretch
  float p=pulse, sq=1.+.34*p; vec3 k=vec3(1.+.10*p,sq,1.+.10*p); l*=k; n=normalize(n/k); l.y+=.10*p;
  float ear=smoothstep(.45,.9,position.y); l.x+=sign(position.x)*ear*(.07*sin(t*3.1+aR.w*20.)-.10*p); l.z-=ear*.10*p;
  // melting: columns of the lower half run down and swing
  float me=max(melt,smoothstep(.3,1.,tripScene.x)*.55); if(me>.01&&aKind<.5){ float low=smoothstep(.02,-.50,position.y)*mix(1.,.30,smoothstep(.30,.55,position.z)); vec3 cq=vec3(position.xz*2.7+aR.wx*20.,t*.045);
    #define RUN(d) pow(smoothstep(.38,.80,tripNoise(cq+vec3(d,0.))),1.5)
    float q=RUN(vec2(0.)), sw=.80+.30*sin(t*.6+aR.w*9.+position.x*3.), run=q*low*me*1.15*sw; vec2 gr=vec2(RUN(vec2(.12,0.)),RUN(vec2(0.,.12)))-q;
    l.y-=run; l.xz*=1.-.22*smoothstep(.1,.9,run); n=normalize(vec3(n.x*(1.+run)-gr.x*2.2*low*me,n.y*(1.-.6*smoothstep(0.,.5,run)),n.z*(1.+run)-gr.y*2.2*low*me)); l.x+=run*.12*sin(t*.9+l.y*2.); }
  vec3 w=X*l.x+Y*l.y+look*l.z; vN=X*n.x+Y*n.y+look*n.z;
  if(aKind>.5){ float px=cam*.0011/S; w+=(Y*normal.z+look*normal.y)*0.; S*=1.; if(px>.05) { gl_Position=vec4(2.,2.,2.,1.); vP=vG=vec3(0.); return; } }
  vP=cw+w*S; vec3 to=normalize(mix(tripCat,uEye,.35)-cw); vG=vec3(dot(to,X),dot(to,Y),dot(to,look));
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;
const frag = common + /* glsl */`
varying vec3 vL, vN, vP, vG; varying float vHue, vK, vBlink, vMelt, vPulse, vFar;
uniform vec3 uEye;
float box(vec3 r, vec3 d, vec3 u, vec2 s, float soft){ float f=dot(r,d); if(f<=0.) return 0.; vec3 x=normalize(cross(u,d)), y=cross(d,x); vec2 q=abs(vec2(dot(r,x),dot(r,y))/f)-s; return smoothstep(soft,-soft,max(q.x,q.y)); }
// a dark studio with three soft boxes and a glowing horizon: what the chrome sees
vec3 studio(vec3 r, float hue){
  float y=r.y; vec3 c=mix(tripRainbow(hue+.08+r.x*.10)*.30, tripRainbow(hue+.18)*.06, smoothstep(.0,.7,y)); c+=tripRainbow(hue+.14-y*.30)*exp(-pow((y+.05+.10*sin(r.x*5.+r.z*4.+tripT*.6))/.16,2.))*.95;
  c+=tripRainbow(hue-.14)*smoothstep(-.15,-.9,y)*.35;
  c+=vec3(1.,.97,.92)*box(r,normalize(vec3(.35,.9,.30)),vec3(0,0,1),vec2(.36,.20),.10)*2.0;
  c+=vec3(.86,.94,1.)*box(r,normalize(vec3(-.95,.35,.25)),vec3(0,1,0),vec2(.08,.52),.08)*1.2;
  c+=vec3(1.,.80,.62)*box(r,normalize(vec3(.9,.10,-.45)),vec3(0,1,0),vec2(.06,.45),.08)*1.0;
  return c; }
float sm(float d, float w){ return smoothstep(w,-w,d); }
void main(){
  vec3 V=normalize(uEye-vP), N=normalize(vN); if(vK>.5){ gl_FragColor=vec4(mix(vec3(1.05),tripRainbow(vHue+.5)*1.3,.35),0.); return; } if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.02);
  float nv=clamp(dot(N,V),0.,1.), fr=pow(1.-nv,3.), w=max(length(fwidth(vL))*.75,.002); vec2 p=vec2(abs(vL.x),vL.y); float front=smoothstep(.05,.25,vL.z);
  float hue=vHue+vL.y*.30-.10*length(vL.xy)+.05*sin(vL.x*5.+vL.y*4.-tripT*.9);
  // reflection seen in a frame that turns with the viewer, so highlights stay where a photographer would put them
  vec3 zf=V, xf=normalize(cross(vec3(0,1,0),zf)), yf=cross(zf,xf), R=reflect(-V,N), r=vec3(dot(R,xf),dot(R,yf),dot(R,zf)); vec3 env=studio(r,hue);
  vec3 S=normalize(tripSun); float nl=dot(N,S), wrap=clamp(nl*.6+.45,0.,1.), up=.5+.5*dot(N,yf);
  vec3 base=tripRainbow(hue); vec3 deep=tripRainbow(hue+.11)*.42;
  // balloon skin: light travels through it, thin edges glow in the next colour
  vec3 c=mix(deep,base,wrap*.75+.25*up)*(.42+.62*up); c+=tripRainbow(hue-.17)*pow(1.-nv,1.7)*.85;
  vec3 film=tripRainbow(hue+.38*nv-.05); c=mix(c,c*.35+env*(.55+.65*film),.50); c+=env*(.06+.94*fr)*.55; c+=vec3(1.,.93,.8)*pow(max(dot(reflect(-S,N),V),0.),90.)*2.2;
  c*=(1.+.42*vPulse)*mix(1.12,1.45,smoothstep(8.,45.,vFar));
  // contours that travel over the head like the rings of a topographic map
  { float ri=length(vec3(p.x*.9,vL.y+.12,vL.z*.55)), f=ri*7.-tripT*.55-vPulse*.5, wd=fwidth(f); float ln=smoothstep(.10+wd,.10-wd,abs(fract(f)-.5))*smoothstep(.6,.2,wd); c=mix(c,c*.45+tripRainbow(hue+.17)*.55,ln*.5*(1.-front*smoothstep(.62,.3,length(p-vec2(.1,-.2))))); }
  // inner ear
  { float e=tripTri(p,vec2(.27,.32),vec2(.60,.26),vec2(.53,.80))+.02; float k=sm(e,.035)*smoothstep(-.10,.02,vL.z); c=mix(c,tripRainbow(hue+.45)*(.28+.5*up)+env*.10,k*.88); }
  // nose, mouth
  { float ns=tripTri(p,vec2(0.,-.275),vec2(.088,-.175),vec2(-.088,-.175))-.018; vec3 nc=mix(vec3(.95,.16,.34),tripRainbow(hue+.5),.25); c=mix(c,nc*(.5+.5*up)+env*.35,sm(ns,w)*front);
    float m=abs(length(p-vec2(.098,-.315))-.098)-.013; m=max(m,p.y+.325); float ph=max(p.x-.010,max(p.y+.27,-.335-p.y)); m=min(m,ph); c=mix(c,deep*.10,sm(m,w)*front*.92);
    vec2 fk=p-vec2(.15,-.29); float fd=min(length(fk-vec2(.0,.03)),min(length(fk-vec2(.055,.0)),length(fk-vec2(.01,-.035))))-.0095; c=mix(c,deep*.15,sm(fd,w)*front*.8); }
  // eyes: glass balls, glowing iris, slit pupil that keeps the cat in view
  { vec3 E=vec3(${EYE[0]},${EYE[1]},${EYE[2]}); vec3 q=(vec3(p,vL.z)-E)/${EYE[3]}; float d=length(q); if(d<1.10&&vL.z>.36){ float ew=w/${EYE[3]};
      vec3 n=normalize(q); n.x*=sign(vL.x); vec3 g=normalize(vec3(vG.xy*1.1,max(vG.z,.35))); g=normalize(g+vec3(0.,0.,.35)); vec2 e=n.xy-g.xy; float a=length(e);
      float tilt=q.y-.34*q.x; float lid=min(.80-1.95*vBlink,.80)-.16*vPulse*0.; float lids=max(tilt-lid,-(tilt+.80-.5*vBlink));   // almond opening
      float ball=sm(lids,ew*1.2)*smoothstep(1.10,1.10-ew*1.5,d); float ir=sm(a-.70,ew*1.4);
      float fib=.5+.5*sin(atan(e.y,e.x)*38.+4.*sin(a*14.)); vec3 ic=mix(tripRainbow(hue+.42)*1.0+.05,vec3(1.,.93,.45),smoothstep(.62,.12,a)); ic*=.75+.45*fib*smoothstep(.15,.6,a); ic*=smoothstep(.72,.58,a)*.75+.25;
      float slit=length(vec2(e.x*mix(4.6,2.2,vPulse),e.y))-.50; vec3 ec=mix(vec3(.80,.86,.95)*(.35+.65*up),ic*1.55,ir); ec=mix(ec,vec3(.004,.002,.010),sm(slit,ew*1.5));
      ec+=vec3(2.4)*sm(length(n.xy-g.xy*.35-vec2(-.30,.36))-.125,ew*1.5)+vec3(.9)*sm(length(n.xy-g.xy*.35-vec2(.26,-.30))-.06,ew*1.5); ec+=env*.10; ec*=mix(.45,1.,smoothstep(0.,.35,lid-tilt));
      float rim=sm(abs(d-1.06)-.075,ew*1.2)*(1.-ball*.0); c=mix(c,deep*.12,max(rim,smoothstep(1.12,1.05,d))*.90); c=mix(c,ec,ball); } }
  { float ink=smoothstep(.30,.13,nv)*smoothstep(3.,9.,vFar); c=mix(c,deep*.06,ink*.92); }     // an ink contour lifts them off the ornament behind
  gl_FragColor=vec4(min(max(c,0.),vec3(6.)),0.);      // alpha 0 = 'keep my colour': the compose pass can leave these pixels out of the palette drift and the coloured air
}`;

export function createHeads({ scene, uniforms, quality, own: mine = s => s, quiet = false }) {
  const lo = quality === 'low', hi = quality === 'high' || quality === 'ultra', group = new THREE.Group(); group.name = 'tripHeads'; group.visible = false; group.userData.noTrip = true; scene.add(group);
  const PER = lo ? 11 : hi ? 25 : 17, HELIX = lo ? 20 : hi ? 60 : 42, GIANTS = lo ? 5 : 9;
  const rings = Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, 0, -1e4));
  const own = { uRing: { value: rings }, uAxisO: { value: new THREE.Vector3() }, uAxisD: { value: new THREE.Vector3(0, 0, -1) }, uAmt: { value: 0 }, uPeak: { value: 0 }, uBack: { value: quiet ? 0 : 0.7 }, uEye: { value: new THREE.Vector3() } };
  const material = new THREE.ShaderMaterial({ uniforms: { ...uniforms, ...own }, vertexShader: mine(vert.replaceAll('NPER', String(PER))), fragmentShader: mine(frag), toneMapped: false, side: THREE.DoubleSide, blending: THREE.NoBlending }); material.userData.noTrip = true;
  const rand = (() => { let s = 4711; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const add = (g, list) => { const n = list.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4); list.forEach(([i, r], k) => { a.set(i, k * 4); b.set(r || [rand(), rand(), rand(), rand()], k * 4); });
    g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.raycast = () => { }; m.renderOrder = 4; group.add(m); return m; };
  const wave = [], helix = [], giants = [];
  for (let k = 0; k < (lo ? 4 : RINGS); k++) for (let i = 0; i < PER; i++) wave.push([[0, k, i / PER, i]]);
  for (let i = 0; i < HELIX; i++) helix.push([[1, i % 2, Math.floor(i / 2) / (HELIX / 2), i]]);
  for (let i = 0; i < GIANTS; i++) { const r = (i * 0.7548777 + 0.1) % 1, q = (i * 0.5698403 + 0.3) % 1; giants.push([[2, 0, i / GIANTS, i], [r, (i * 0.618034) % 1, q, (i * 0.4142 + 0.2) % 1]]); }
  const near = add(headGeometry(lo ? 4 : hi ? 8 : 7, !lo), wave), hx = add(headGeometry(lo ? 4 : hi ? 7 : 6, false), helix), far = add(headGeometry(lo ? 8 : 15, true), giants);
  let slot = 0, last = -1e4, first = true; const sun = new THREE.Vector3();
  return {
    group, material,
    update(dt, camera) {
      const L = uniforms.tripL.value, S = THREE.MathUtils.smoothstep(L, 0.15, 0.7), y = uniforms.tripScene.value.y, beat = uniforms.tripBeat.value, C = uniforms.tripCat.value;
      if (L <= 0.01) { if (group.visible) { group.visible = false; rings.forEach(r => { r.w = -1e4; }); last = -1e4; first = true; } return; }
      group.visible = true; own.uAmt.value = S * THREE.MathUtils.smoothstep(y, 0.05, 0.9); own.uPeak.value = uniforms.tripPeak.value * own.uAmt.value;      // the heads wait for their scene: one show at a time
       own.uEye.value.copy(camera.position);
      // rings are born where the cat is and stay there; the first trip frame starts with a few already on their way
      const n = lo ? 4 : RINGS, every = lo ? EVERY * RINGS / 4 : EVERY, b = Math.floor(beat / every) * every;
      if (first) { for (let i = 0; i < n; i++) rings[i].set(C.x, C.y, C.z, b - (n - 1 - i) * every); slot = 0; last = b; first = false; }
      else if (b > last) { rings[slot].set(C.x, C.y, C.z, b); slot = (slot + 1) % n; last = b; }
      else if (b < last - every) first = true;
      // the helix runs along the sun's direction and follows the cat with some lag
      sun.copy(uniforms.tripSun.value); sun.y = Math.max(0.10, sun.y * 0.6); own.uAxisD.value.copy(sun.normalize());
      if (own.uAxisO.value.distanceToSquared(C) > 900) own.uAxisO.value.copy(C); else own.uAxisO.value.lerp(C, 1 - Math.exp(-dt * 1.2));
      near.visible = own.uAmt.value > 0.01; hx.visible = own.uPeak.value > 0.004; far.visible = L > 0.15 && (!quiet || own.uAmt.value > 0.01);
    },
  };
}
