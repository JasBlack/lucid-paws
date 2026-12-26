// Shared GLSL for the trip. Every chunk is self-contained and include-guarded, so chunks can be concatenated in any order.
// All uniforms used here live in `trip.uniforms`; spread that object into a custom ShaderMaterial's uniforms.
export const PULSES = 6;
// The /*@NAME*/ marks are where a level puts its own trip (worlds.js). Left alone, they are comments and this is the shared trip.

export const common = /* glsl */`
#ifndef TRIP_COMMON
#define TRIP_COMMON
/*@DEF*/
#ifndef TRIP_GONE0
#define TRIP_GONE0 26.
#define TRIP_GONE1 95.
#define TRIP_DRIP 1.
#define TRIP_TOP 1.
#endif
#ifndef TRIP_LAND
#define TRIP_LAND .60
#endif
#ifndef TRIP_GLOW
#define TRIP_GLOW .17
#define TRIP_PEARL .40
#endif
#define TRIP_CALM 16.            // metres
uniform highp float tripL;       // level 0..1
uniform highp float tripT;       // trip time, seconds
uniform highp float tripMotion;  // 1, or ~0.35 for prefers-reduced-motion
uniform highp vec3 tripCat;
uniform highp vec4 tripWay[7];   // where the run goes next: a short chain of points, w = how sure we are
uniform highp vec4 tripNext;     // the next landing, w = how much of it shows
uniform highp vec3 tripSun;      // towards the sun
uniform highp vec4 tripAxis;     // xy: the way the level runs (x,z), zw: the place it turns around (x,z)
uniform vec3 tripPal[5];         // ink, main, counter, light, hot (linear)
uniform highp vec4 tripPulse[${PULSES}];     // xyz, strength
uniform highp float tripPulseAge[${PULSES}]; // seconds
uniform highp vec4 tripScene;    // weights 0..1 of the trip's scenes: x melt, y cat heads, z op-art, w hyperspace
uniform highp float tripBeat;    // slow pulse phase in beats (unwrapped, about 0.9 per second; never flash faster than this)
uniform highp float tripPeak;    // 0..1, the breakthrough in the middle of a trip
// 1 in the calm zone: round the cat and on the next landing. There things stand still, look like what they are and stay quiet. The show is further out
float tripZone(vec3 P){ float k=mix(1.35,1.,tripMotion); return max(1.-smoothstep(TRIP_CALM*.72*k,TRIP_CALM*1.35*k,length(P-tripCat)), tripNext.w*smoothstep(6.,3.,length(P-tripNext.xyz))); }
vec3 tripRainbowAll(float x){ vec3 c=.5+.5*cos(6.28318*(x+vec3(0.,.33,.67))); return c*c*(1.15-.15*c); }   // saturated linear-light rainbow, wraps at 1
vec3 tripRainbow(float x){ vec3 c=tripRainbowAll(x); /*@HUE*/ return c; }
float tripTri(vec2 p, vec2 a, vec2 b, vec2 c){ vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c; vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);
  float s=sign(e0.x*e2.y-e0.y*e2.x); vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x))); return -sqrt(d.x)*sign(d.y); }
// signed distance to a cat's head outline, y up, fits in the unit circle
float tripCatHead(vec2 p){ p.x=abs(p.x); float h=length((p-vec2(0.,-.16))*vec2(.90,1.06))-.66, c=length(p-vec2(.34,-.30))-.40; h=min(h,c);
  float e=tripTri(p,vec2(.13,.36),vec2(.62,.02),vec2(.62,.86))-.05; float k=clamp(.5+.5*(e-h)/.14,0.,1.); return mix(e,h,k)-.14*k*(1.-k); }
// a whole face: rgb + coverage. w = antialias width, a = fur colour, b = line colour, blink 0..1
vec4 tripCatFace(vec2 p, float w, vec3 a, vec3 b, float blink){ float d=tripCatHead(p); vec4 o=vec4(a,smoothstep(w,-w,d)); vec2 q=vec2(abs(p.x),p.y);
  float ear=tripTri(q,vec2(.28,.38),vec2(.60,.20),vec2(.57,.66)); o.rgb=mix(o.rgb,b,smoothstep(w,-w,ear)*.65);
  vec2 e=q-vec2(.31,-.08); e=vec2(e.x*.93+e.y*.36,e.y*.93-e.x*.36); float op=max(.10,1.-blink), eye=length(e*vec2(1.,1.35/op))-.165; o.rgb=mix(o.rgb,mix(vec3(1.),b.yzx+.25,.45)*1.3,smoothstep(w,-w,eye)); o.rgb=mix(o.rgb,vec3(.01),smoothstep(w,-w,max(length(e*vec2(3.1,1.))-.15,eye)));
  float nose=tripTri(q,vec2(0.,-.40),vec2(.085,-.31),vec2(-.085,-.31))-.015; o.rgb=mix(o.rgb,b*.6,smoothstep(w,-w,nose)); float m=abs(length(q-vec2(.095,-.42))-.095)-.014; m=max(m,q.y+.42); o.rgb=mix(o.rgb,b*.35,smoothstep(w,-w,m));
  float wh=1e3; for(int i=0;i<3;i++){ float fi=float(i)-1.; float y=q.y+.36-fi*.085-(q.x-.3)*(.10+fi*.22); wh=min(wh,max(abs(y)-.009,max(.30-q.x,q.x-.74))); } o.rgb=mix(o.rgb,vec3(1.),smoothstep(w,-w,wh)*.8*o.a); return o; }
float tripHash(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float tripNoise(vec3 p){ // value noise 0..1
  vec3 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(mix(tripHash(i),tripHash(i+vec3(1,0,0)),f.x),mix(tripHash(i+vec3(0,1,0)),tripHash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(tripHash(i+vec3(0,0,1)),tripHash(i+vec3(1,0,1)),f.x),mix(tripHash(i+vec3(0,1,1)),tripHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float tripFbm(vec3 p){ float a=0., w=.5; for(int i=0;i<4;i++){ a+=w*tripNoise(p); p=p*2.03+vec3(17.1,9.2,5.7); w*=.5; } return a/.9375; }
// smooth walk through the palette, x wraps at 1
vec3 tripRamp(float x){ x=fract(x)*5.; float f=smoothstep(.15,.85,fract(x)); int i=int(x);
  vec3 a = i==0?tripPal[0]:i==1?tripPal[1]:i==2?tripPal[3]:i==3?tripPal[2]:tripPal[4];
  vec3 b = i==0?tripPal[1]:i==1?tripPal[3]:i==2?tripPal[2]:i==3?tripPal[4]:tripPal[0];
  return mix(a,b,f); }
/*@KIT*/
#endif
`;

// vec3 tripWarp(vec3 worldPos): identity inside 14 m of the cat and at level 0
export const vertexWarp = common + /* glsl */`
#ifndef TRIP_WARP
#define TRIP_WARP
vec3 tripWarp(vec3 p){
  if(tripL <= .001) return p;
  vec3 q = p - tripCat; float d = length(q.xz);
  float near = smoothstep(14., 52., d); near *= near;
  if(d <= 14.) return p;
  vec2 dir = q.xz/max(d,1e-3);
  float M = tripMotion;
  // 1. kelp sway + breathing: slow travelling waves, larger higher up and further out
  float on = smoothstep(.08,.6,tripL)*near*M, h = clamp(q.y+7., 0., 30.);
  float ph = dot(p.xz, vec2(.047,.039));
  float amp = on*(.16+.12*h);
  q.x += amp*sin(tripT*.62+ph*2.1+q.y*.13);
  q.z += amp*cos(tripT*.53+ph*1.7+q.y*.15);
  q.y += on*h*.16*sin(tripT*.71-d*.06+ph);
  // swell: rings that roll out from the cat through roofs and walls, and walls that ripple like cloth
  { float w = smoothstep(.12,.6,tripL)*smoothstep(15.,38.,d)*M*(.55+.45*max(tripScene.x,tripScene.y)), hh = smoothstep(-6.,1.,q.y);
    q.y += w*hh*(.20+.010*min(d,60.))*sin(d*.42-tripT*1.6);
    q.xz += dir*w*hh*.30*sin(q.y*1.15+d*.35-tripT*1.9) + vec2(-dir.y,dir.x)*w*hh*.24*sin(q.y*.8+tripT*1.6+ph*3.); }
  /*@SWAY*/
  // 2. the far city winds up around the cat like a spiral stair
  float far = smoothstep(.45,1.,tripL);
  float tw = far*M*.42*smoothstep(24.,150.,d)*sin(tripT*.11+.6);
  // 3. fold: ground curls up into tall petals, leaving the sun's side open
  float az = atan(dir.y,dir.x);
  float side = dot(dir, normalize(tripSun.xz+1e-4));
  float petal = (.54+.46*sin(az*3.+tripT*.07*M))*(1.-.82*smoothstep(.45,.95,side));
  /*@FOLD*/
  float fold = mix(.20,.42,tripScene.x)*far*mix(.45,1.,M)*petal;
  float s = max(d-17.,0.), r0 = min(d,17.);
  float sc = 125.*(1.-exp(-s/125.)), rem = (s-sc)*(1.-smoothstep(0.,.25,fold));   // the first 125 m bend, the rest is drawn in
  float k = max(fold/76., 1e-5), a = sc*k;
  float r = r0 + sin(a)/k + rem*cos(a) - q.y*sin(a), y = (1.-cos(a))/k + rem*sin(a) + q.y*cos(a);
  if(fold < .002){ r = d; y = q.y; }
  float c = cos(tw), sn = sin(tw);
  vec2 off = q.xz - dir*d;           // keep the sway offset
  dir = vec2(c*dir.x-sn*dir.y, sn*dir.x+c*dir.y);
  vec3 o = vec3(dir.x*r+off.x, y, dir.y*r+off.y);
  /*@POST*/
  return tripCat + o;
}
#endif
`;

// the same warp on the CPU (for culling)
const E = { dx: 0, dz: 0, d: 0, tw: 0, petal: 0, near: 0, far: 0 }, O = { x: 0, y: 0, z: 0 }; let own = null; export const warpWorld = w => { own = w; };
export function warpJS(p, u, out) {
  const L = u.tripL.value, C = u.tripCat.value, S = u.tripSun.value, M = u.tripMotion.value, T = u.tripT.value;
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  let qx = p.x - C.x, qy = p.y - C.y, qz = p.z - C.z; const d = Math.hypot(qx, qz);
  if (L <= 0.001 || d < 14) return out.copy(p);
  const A = u.tripAxis.value; E.near = ss(14, 52, d) ** 2; E.d = d; O.x = O.y = O.z = 0; own?.jsSway?.(p, O, E.near * M * ss(0.2, 0.8, L), T, A, qy);
  let dx = qx / d, dz = qz / d; const sl = Math.hypot(S.x, S.z) || 1, far = ss(0.45, 1, L);
  const az = Math.atan2(dz, dx), side = (dx * S.x + dz * S.z) / sl; E.dx = dx; E.dz = dz; E.far = far; E.tw = far * M * 0.42 * ss(24, 150, d) * Math.sin(T * 0.11 + 0.6); E.petal = (0.54 + 0.46 * Math.sin(az * 3 + T * 0.07 * M)) * (1 - 0.82 * ss(0.45, 0.95, side)); own?.jsFold?.(E, T, M, side, az, A);
  const tw = E.tw, fold = (0.20 + 0.22 * u.tripScene.value.x) * far * (0.45 + 0.55 * M) * E.petal;
  const s = Math.max(d - 17, 0); let r = d, y = qy;
  if (fold >= 0.002) { const sc = 125 * (1 - Math.exp(-s / 125)), rem = (s - sc) * (1 - ss(0, 0.25, fold)), k = fold / 76, a = sc * k; r = Math.min(d, 17) + Math.sin(a) / k + rem * Math.cos(a) - qy * Math.sin(a); y = (1 - Math.cos(a)) / k + rem * Math.sin(a) + qy * Math.cos(a); }
  const c = Math.cos(tw), n = Math.sin(tw);
  O.x += (c * dx - n * dz) * r; O.y += y; O.z += (n * dx + c * dz) * r; own?.jsPost?.(O, E, T, M, A);
  return out.set(C.x + O.x, C.y + O.y, C.z + O.z);
}

// Growth of the ornament over surfaces. x = field (ornament where > 0, rising inwards), y = bright growing front 0..1
export const growth = common + /* glsl */`
#ifndef TRIP_GROWTH
#define TRIP_GROWTH
float tripN = .5;                                  // last growth noise, reused by the film
vec2 tripGrowth(vec3 P){
  float n = tripNoise(P*.42+vec3(0.,tripT*.02,0.))*.62 + tripNoise(P*1.9)*.26 + tripNoise(P*6.5)*.12; tripN = n;
  float x = tripL*1.75 - .30 - n, ring = 0.;       // organic front, creeping outwards as the level rises
  for(int i=0;i<${PULSES};i++){
    float age = tripPulseAge[i], st = tripPulse[i].w; if(st<=0.) continue;
    float r = length(P-tripPulse[i].xyz) + (n-.5)*1.1, R = age*(7.-age*.8)*(.6+.4*st);
    x = max(x, min(.22,(R-r)*.22) - smoothstep(.8,4.,age)*(.25+n*.35));   // blooms out of the paw print, then lets go again
    float life = st*exp(-age*.8)*smoothstep(4.,3.,age)*exp(-R*.13), e = (r-R)/.07; ring += exp(-e*e)*life;
    e = (r-R*.74)/.035; ring += .6*exp(-e*e)*life; e = (r-R*.55)/.02; ring += .4*exp(-e*e)*life;
  }
  float w = fwidth(x), e = x/(w*1.6+.0025), g = x/(w*5.+.012);
  float front = (exp(-e*e)+.22*exp(-g*g))*smoothstep(.09,.02,w)*(1.-.7*smoothstep(.7,1.,tripL));
  return vec2(x, front*.8 + ring*smoothstep(.02,.2,tripL)*.8);
}
#endif
`;

// Surface life: the material becomes glazed tile, coral or op-art. Works on albedo/roughness/emission so that light still shades it.
export const surface = growth + /* glsl */`
#ifndef TRIP_SURFACE
#define TRIP_SURFACE
uniform highp sampler2D tripGirih;  // rgb colour, a relief
uniform highp sampler2D tripTuring; // rgb colour, a caustic
vec4 tripTex(sampler2D t, vec2 uv, float dist, float base){
  // fractal scale: the same ornament at every distance, cross-faded between octaves of 3
  float l = max(0., log(dist/3.6)/log(3.)*1.12), i = floor(l), f = smoothstep(.55,1.,l-i);
  float s = base*pow(3.,-i);
  float bl = 1.+1.6*smoothstep(12.,50.,dist); vec2 dx = clamp(dFdx(uv)*bl,-4.,4.), dy = clamp(dFdy(uv)*bl,-4.,4.);   // far ornament softens into larger tones
  vec4 a = textureGrad(t, uv*s, dx*s, dy*s);
  if(f>.001) a = mix(a, textureGrad(t, uv*s/3., dx*s/3., dy*s/3.), f);
  return a;
}
vec2 tripUV(vec3 P, vec3 N){
  if(abs(N.y) > .2) return P.xz;
  float an = atan(N.x, N.z); an = floor(an/.2617994+.5)*.2617994;   // snapped tangent: flat walls exact, curved ones facet
  return vec2(P.x*cos(an)-P.z*sin(an), P.y);
}
// Every surface carries a lattice of cells at a scale that suits its distance. c = cell centre in uv, s = cell size, a second octave fades in.
vec3 tripCellP(vec3 P, vec3 N, vec2 uv, vec2 c){ if(abs(N.y)>.2) return vec3(c.x,P.y,c.y); float an=atan(N.x,N.z); an=floor(an/.2617994+.5)*.2617994; vec2 d=c-uv; return P+vec3(cos(an)*d.x,d.y,-sin(an)*d.x); }
// waves of cat heads: a front runs outwards, each head swells as it passes and throws rainbow echoes of its own outline
vec4 tripHeads(vec3 P, vec3 N, vec2 uv, float s, float w){
  vec2 g=uv/s; float row=floor(g.y); g.x+=.5*mod(row,2.); vec2 id=floor(g), c=id+.5; vec2 cu=(c-vec2(.5*mod(row,2.),0.))*s; vec3 C=tripCellP(P,N,uv,cu);
  float D=length(C-tripCat), ph=D*.16/max(1.,s*.5)-tripBeat*.75, pu=.5+.5*cos(6.28318*ph); pu=mix(pu*pu,.30+.70*pu,tripScene.y);
  float rnd=tripHash(vec3(id,s)), an=.22*sin(tripT*1.1+rnd*6.3); vec2 p=(g-c)*2.; p=mat2(cos(an),sin(an),-sin(an),cos(an))*p; p*=vec2(1.+.10*sin(tripBeat*6.283+rnd*6.),1.-.10*sin(tripBeat*6.283+rnd*6.));
  float sc=mix(.22,.94,pu), pw=w/s*2.; vec2 q=p/sc; float d=tripCatHead(q)*sc;
  float k=d*2.6-tripT*.42+ph; vec3 col=tripRainbow(k*.55+rnd*.15); float edge=max(abs(p.x),abs(p.y));                       // echoes outside
  float ln=smoothstep(.0,.28+pw*2.6,abs(fract(k*2.)-.5)*2.); col*=mix(.42,1.,mix(ln,.7,smoothstep(.08,.3,pw)));
  if(d<pw){ float in_=-d/sc; vec3 fur=tripRainbow(ph+rnd*.12+.02*sin(tripT)+in_*.35); col=mix(col,fur*(.7+.6*smoothstep(0.,.35,in_)),smoothstep(pw,-pw,d)); if(pw<.16){ vec4 f=tripCatFace(q,pw/sc,fur*(.75+.5*smoothstep(0.,.4,in_)),tripRainbow(ph+.5),pow(max(0.,sin(tripT*.7+rnd*6.28)),30.)); col=mix(col,f.rgb,f.a*smoothstep(.16,.07,pw)); } }
  float a=smoothstep(.02,.22,pu)*smoothstep(.02+pw,-pw,d-(.10+.5*pu))*smoothstep(1.02,.90,edge); return vec4(col,a); }
// op-art: "rotating snakes" discs. The four-step order (black, dark, white, light) makes them creep even where they stand still; they also turn.
vec3 tripSnakes(vec2 uv, float s, float w){
  vec2 g=uv/s, id=floor(g), p=(g-id-.5)*2.; float r=length(p), a=atan(p.y,p.x)/6.28318, pw=w/s*2.; float sg=mod(id.x+id.y,2.)*2.-1.;
  vec3 K=vec3(.006), Dk=tripRamp(.22+.13*(id.x+id.y*.7)+tripT*.02)*.34, W=vec3(1.,.97,.88), Lt=mix(tripPal[4],tripPal[1],step(.5,fract((id.x*3.+id.y)*.25+.1)))*1.1;
  if(r>.985){ vec2 q=abs(fract(g)-.5); float t=length(q-.5)-.13; return mix(K,mix(W,Lt,step(.045,t+.09)),smoothstep(pw,-pw,t*2.)); }
  float lr=log(max(r,.02))*2.5+3.2, ri=floor(lr), f=fract(lr), dr=sg*(mod(ri,2.)*2.-1.); if(ri<0.) return mix(Dk,K,.5);
  float n=22., x=fract(a*n*1.+dr*(tripT*.20*(1.+.4*sin(ri))+f*.5)); float aw=clamp(pw*n/(6.28318*r)*1.2,0.,.5);
  vec3 c=x<.16?K:x<.5?Dk:x<.66?W:Lt; vec3 av=K*.16+Dk*.34+W*.16+Lt*.34; c=mix(c,av,smoothstep(.10,.34,aw)); return mix(c,K,smoothstep(.02+pw,.0,min(f,1.-f)/3.2*r)*.0); }
// a Vasarely checkerboard, swollen by bulges that roll along it
vec3 tripBulge(vec2 uv, float s, float w){ vec2 u=uv/s; vec2 c=vec2(sin(tripT*.31),cos(tripT*.27))*1.4; vec2 q=mod(u-c*1.0-vec2(tripT*.35,0.)+3.,6.)-3.; float r=length(q), k=smoothstep(2.6,0.,r); vec2 v=u*1.6-q*k*k*.95; v+=.16*vec2(sin(v.y*1.4+tripT*1.3),sin(v.x*1.4-tripT*1.1));
  vec2 fw=max(fwidth(v),1e-4), t=smoothstep(-fw,fw,abs(fract(v)-.5)-.25); float ck=abs(t.x-t.y); ck=mix(ck,.5,smoothstep(.25,.7,max(fw.x,fw.y))); return mix(tripPal[0]*.12,mix(vec3(1.,.96,.86),tripRamp(.3+r*.12-tripT*.06),.25+.5*k),ck)*(.55+.65*k+.2); }
#ifdef TRIP_OWN
vec4 tripOwn(vec3 P, vec3 N, vec2 uv, float s, float px){ vec3 c=vec3(0.); float a_=1., pw=px/s*2.; /*@ILL*/ return vec4(c,a_); }
#endif
void tripSurface(inout vec3 alb, inout float rough, inout float metal, inout vec3 emis, out float relief, vec3 P, vec3 Ng, vec3 N, vec3 V, float vdist){
  relief = 0.;
  vec2 g = tripGrowth(P);
  float dc = length(P-tripCat);
  float lum = dot(alb, vec3(.2126,.7152,.0722));
  float zone = tripZone(P), top = smoothstep(.50,.78,Ng.y)*smoothstep(-6.,-3.,P.y-tripCat.y), land = zone*top*smoothstep(.10,.50,tripL);   // land: what paws can stand on soon
  float deep = smoothstep(3.5,11.,tripCat.y-P.y);          // far below the way: dim and simple, so the roofs you can land on stand out
  float calm = mix(1.,.16,zone)*mix(1.,.30,deep);
  float NV = clamp(dot(N,V),0.,1.);
  // the way on: surfaces ahead that paws can use go quiet, and light runs along them
  float way=0., wayS=0., wide=0.;
  if(Ng.y>.3 && dc<26. && tripWay[0].w>.01){ float bd=9.; for(int i=0;i<6;i++){ vec3 a=tripWay[i].xyz, b=tripWay[i+1].xyz-a, q=P-a; float h=clamp(dot(q,b)/max(dot(b,b),1e-3),0.,1.); q-=b*h; float dd=length(q.xz)+3.*max(0.,abs(q.y)-.35); if(dd<bd){ bd=dd; wayS=float(i)+h; } }
    float w0=tripWay[0].w*smoothstep(26.,16.,dc); way=smoothstep(.44,.34,bd)*w0*smoothstep(1.1,2.2,dc)*smoothstep(6.,5.,wayS); wide=smoothstep(3.2,.9,bd)*w0; calm=min(calm,mix(1.,.22,wide)); }
  if(g.x > -.09 && land < .97){
    // which ornament lives where: slow continents that migrate over the city
    float c = tripNoise(P*.11+vec3(tripT*.035,0.,-tripT*.028)) + tripNoise(P*.37)*.16 - .08;
    float wG = smoothstep(.41,.46,c)*smoothstep(.66,.61,c)+ smoothstep(.36,.31,c), wO = smoothstep(.61,.66,c), wR = clamp(1.-wG-wO,0.,1.);
    #ifdef TRIP_OWN
    wR = smoothstep(.36,.40,c)*smoothstep(.47,.43,c); wG = 1.-wR; wO = 0.;       // the level's own ornament nearly everywhere, coral in the seams
    #endif
    vec2 uv = tripUV(P,Ng);
    vec3 pat = vec3(0.); float rgh = 0., adv = 0.;
    if(wG>.003){ vec4 t = tripTex(tripGirih, uv, vdist, 1.6); pat += wG*t.rgb; relief += wG*t.a; rgh += wG*.30; adv += wG*t.a; }
    if(wR>.003){ vec4 t = tripTex(tripTuring, uv, vdist, .85); pat += wR*t.rgb; relief += wR*dot(t.rgb,vec3(.4)); rgh += wR*.34; adv += wR*clamp(1.-dot(t.rgb,vec3(1.)),0.,1.); }
    if(wO>.003){ // op-art contours: iso-lines of a slowly folding 3D field, line weight swells
      vec3 q = P*.55; q += .9*vec3(sin(q.y*1.7+tripT*.23),sin(q.z*1.3-tripT*.19),sin(q.x*1.5+tripT*.17));
      float f = (tripNoise(q)+.5*tripNoise(q*2.1+3.))*7.5 - tripT*.22;
      float w = fwidth(f), duty = .5+.28*sin(f*.7+q.x), tri = abs(fract(f)-.5)*2.;
      float b = mix(smoothstep(duty-w*2.-.01, duty+w*2.+.01, tri), 1.-duty, smoothstep(.25,.7,w));
      vec3 two = mix(tripPal[0]*.8, mix(tripPal[3],tripPal[1],smoothstep(.45,.62,tripNoise(P*.6+9.))), b);
      pat += wO*two; relief += wO*b*.5; rgh += wO*.42; adv += wO*b;
    }
    { // moving illusions and waves of cat heads, at a cell size that follows the distance
      float px=max(length(dFdx(uv)),length(dFdy(uv))), l=max(0.,log(max(vdist,.1)/2.6)/log(3.)), li=floor(l), lf=smoothstep(.6,1.,l-li), s0=.72*pow(3.,li);
      float oz=tripScene.z*smoothstep(.30,.34,c+.10*tripScene.z), hy=smoothstep(.25,.9,tripL)*max(tripScene.y,.30);
      #ifdef TRIP_OWN
      { float T_=mix(.52,.30,max(tripScene.z,tripScene.x*.6)); oz=smoothstep(.10,.5,tripL)*smoothstep(T_,T_+.03,c); hy=smoothstep(.25,.9,tripL)*smoothstep(.12,.75,tripScene.y)*.95; }
      if(oz>.004){ vec4 o=tripOwn(P,Ng,uv,s0*1.6,px); if(lf>.01) o=mix(o,tripOwn(P,Ng,uv,s0*4.8,px),lf); float k_=oz*o.a; pat=mix(pat,o.rgb,k_); rgh=mix(rgh,.55,k_); adv=mix(adv,.7,k_); relief=mix(relief,dot(o.rgb,vec3(.33)),k_); emis+=o.rgb*k_*(.05+.10*smoothstep(4.,30.,vdist))*smoothstep(.0,.05,g.x); }
      #else
      if(oz>.004){ float sel=step(.5,tripNoise(P*.07+3.)); vec3 o=sel>.5?tripSnakes(uv,s0*1.3,px):tripBulge(uv,s0*.7,px); if(lf>.01) o=mix(o,sel>.5?tripSnakes(uv,s0*3.9,px):tripBulge(uv,s0*2.1,px),lf); pat=mix(pat,o,oz); rgh=mix(rgh,.4,oz); adv=mix(adv,.6,oz); }
      #endif
      vec4 h=vec4(0.); if(hy>.004) h=tripHeads(P,Ng,uv,s0,px); if(lf>.01&&hy>.004) h=mix(h,tripHeads(P,Ng,uv,s0*3.,px),lf); h.a*=hy*smoothstep(.35,1.1,dc); pat=mix(pat,h.rgb,h.a); rgh=mix(rgh,.34,h.a); adv=mix(adv,1.,h.a); emis+=h.rgb*h.a*(.10+.16*smoothstep(4.,30.,vdist))*smoothstep(.0,.05,g.x); }
    pat = mix(tripPal[1]*.50+tripPal[0]*.30+tripPal[2]*.10, pat, calm);      // same hues, less contrast under the cat, who has to stand out
    // the old material stays inside the new one: its light and dark detail modulates the ornament
    float keep = clamp(lum/.28, .18, mix(1.,1.75,smoothstep(.4,1.,TRIP_TOP)));
    vec3 na = pat*mix(1.,keep,.42)*mix(.50,1.60*TRIP_TOP,smoothstep(.25,.8,Ng.y))*mix(1.,1.18,wide);   // tops read lighter than walls: that is where paws can land
    na *= mix(1.,.42,deep); na *= mix(1.,.50,zone*(1.-top));                       // walls close by stay deep, so that the floor is what is light
    float cov = smoothstep(0.,.035, g.x+adv*.085-.02);   // straps and veins run ahead, the fields fill in behind them
    float k = cov*mix(.92,1.,calm)*mix(.70,1.,smoothstep(.15,.8,tripL));
    alb = mix(alb, na*1.15, k); rough = mix(rough, rgh, k*.85); rough = max(rough, .5*smoothstep(8.,30.,vdist)); metal *= 1.-k*.7;
    relief *= k;
    #ifdef TRIP_OWN
    rough = max(rough, .46*k);       // no mirror of the low sun over the whole picture
    #endif
    emis += na*k*(.03+.06*smoothstep(.4,1.,tripL));       // glaze holds a little light in the shade
  }
  // every landing close by looks the same in every level: a plain light floor that still shows its own planks and tiles. The next one wears a slow ring of light
  if(land>.002){ vec3 fl=mix(vec3(.95),tripPal[3],.30)*TRIP_LAND*(.78+.24*clamp(lum/.30,0.,1.2)); { vec3 pe=tripRainbow(dot(P.xz,vec2(.037,.026))+.10*sin(P.x*.31+P.z*.23)-tripT*.018); fl*=mix(vec3(1.),pe/max(dot(pe,vec3(.2126,.7152,.0722)),.12),TRIP_PEARL); }      // mother of pearl: hue only, no pattern in light and dark
    alb=mix(alb,fl,land); rough=mix(rough,.85,land); metal*=1.-land; relief*=1.-land; emis*=1.-land; emis+=fl*land*TRIP_GLOW; }
  if(tripNext.w>.01 && Ng.y>.4){ float r=length(P.xz-tripNext.xz), on=tripNext.w*smoothstep(.9,.4,abs(P.y-tripNext.y))*smoothstep(.1,.5,tripL), w=max(fwidth(r),.004), sz=mix(1.15,3.2,smoothstep(4.,16.,dc)), R=.42+.34*(1.-fract(tripT*.42)); r/=sz; vec3 nc=vec3(1.,.93,.25);
    float a=smoothstep(.075+w,.045,abs(r-.42))+.75*smoothstep(.045+w,.015,abs(r-R))*fract(tripT*.42); alb=mix(alb,nc*.75,min(1.,a)*on); emis+=nc*(a*.85+.16*smoothstep(1.5,.2,r))*on; }
  if(way>.002){ float k=smoothstep(.12,.45,tripL), run=.5+.5*cos(6.28318*(wayS*.8-tripT*.45)); vec3 rc=tripRainbow(wayS*.17-tripT*.06); alb=mix(alb,rc*.8+.05,way*k*.90); emis+=rc*way*k*(.10+.22*run); rough=mix(rough,.5,way*k); }
  // growing front: thin bright shoots
  emis += (tripPal[2]*.9+tripPal[4]*.35)*g.y*mix(1.,.35,zone);
  #ifdef TRIP_OWN
  lum = min(lum, .12+.5*TRIP_TOP);   // white walls and snow would answer the next two with pure white
  #endif
  // caustics falling on everything that looks up
  if(Ng.y>.15){ float ca = textureGrad(tripTuring, P.xz*.31+vec2(tripT*.012,0.), dFdx(P.xz)*.31, dFdy(P.xz)*.31).a;
    emis += mix(tripPal[1],tripPal[3],.6)*ca*ca*Ng.y*.38*smoothstep(.12,.6,tripL)*calm*(.25+lum*2.); }
  // thin film: interference colour travels with angle and thickness, tinted back towards the palette
  float fr = pow(1.-NV, 2.6);
  float th = 1.25+.75*(tripN-.3)+.08*sin(tripT*.35+P.y*.6);
  vec3 film = .5+.5*cos(6.28318*(th*(1.+1.2*(1.-NV))*vec3(1.,1.21,1.47)+vec3(0.,.08,.21)));
  film = mix(film, film*tripRamp(th*.9+NV*.7)*2.4, .55);
  emis += film*fr*smoothstep(.05,.7,tripL)*(.10+.55*lum)*calm;
}
#endif
`;

// vec3 furTint(vec3 col, vec3 restPos, float h, vec3 viewN, vec3 viewDir)
// col: shaded or albedo fur colour; restPos: bind-pose position in metres; h: 0 root .. 1 tip; viewN/viewDir: view space (viewDir towards the eye)
export const furTint = common + /* glsl */`
#ifndef TRIP_FUR
#define TRIP_FUR
vec3 furTint(vec3 col, vec3 restPos, float h, vec3 viewN, vec3 viewDir){
  if(tripL <= .001) return col;
  float nv = clamp(dot(normalize(viewN),normalize(viewDir)),0.,1.), rim = pow(1.-nv,1.8);
  // currents of colour run from nose to tail along the coat, bent by noise so that they follow no edge
  float flow = restPos.z*1.9 + restPos.y*1.1 + .5*tripNoise(restPos*9.+vec3(0.,0.,tripT*.45)) - tripT*.13;
  float x = fract(flow)*4., f = smoothstep(.2,.8,fract(x)); int i = int(x);
  vec3 li = tripPal[3]*.6+tripPal[4]*.25, a = i==0?tripPal[4]:i==1?li:i==2?tripPal[1]:tripPal[2], b = i==0?li:i==1?tripPal[1]:i==2?tripPal[2]:tripPal[4];
  vec3 tint = mix(a,b,f);
  vec3 film = .5+.5*cos(6.28318*((flow*.7+(1.-nv)*1.3)*vec3(1.,1.17,1.36)+vec3(.0,.12,.3)));
  float tip = .40+.60*smoothstep(.2,.9,h), on = smoothstep(0.,.35,tripL);
  float lum = dot(col,vec3(.2126,.7152,.0722));
  col = mix(col, tint*(1.75*lum/(1.+1.1*lum)+.05), on*tip*.72);               // still shaded like fur, in another colour
  col += mix(tint,tint*film*1.8,.6)*on*tip*(rim*1.45+.06);      // iridescent rim, brightest at the tips
  return col;
}
#endif
`;


