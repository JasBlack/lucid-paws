// The Ninth Life: how the dream looks. Real, lit materials (marble, enamel, book cloth, wool) that carry slow op-art, plus the milk sea,
// the veil of coloured air that keeps every silhouette readable, and the studio light the dream is lit with.
// Every surface code is one byte per vertex (the "dirt" channel of the world geometry): pattern * 16 + palette.
import * as THREE from 'three';
import { TILE_M } from '../util.js';

export const PAT = { REAL: 0, WAVES: 1, TOP: 2, CHECK: 3, FLOW: 4, HEADS: 5, RAINBOW: 6, VINYL: 7, SCALES: 8, FOIL: 9, PAGES: 10, YARN: 11, MELT: 12, WINDOW: 13, GLOW: 14, TRIM: 15 };
export const PAT2 = { FUR: 0, EYE: 1, MILK: 2, KEY: 3, NOSE: 4, SKIN: 5, STAR: 6 };       // second material: creatures, milk, piano
export const code = (pat, pal = 0) => (pat * 16 + pal + 0.3) / 255;
// [ink, light, accent] per palette
export const PALS = { rose: 0, bone: 1, sea: 2, wine: 3, wool: 4, milk: 5, ember: 6, night: 7, gold: 8, mint: 9, violet: 10, coral: 11 };
const HEX = [['#2a0a6a', '#ffd6f4', '#ff2f9e'], ['#0a0f3c', '#ffffff', '#b28cff'], ['#04306a', '#d0fff8', '#eaff3b'], ['#6a0048', '#ffd0ec', '#1fd6d2'], ['#4a0a8c', '#ffd0f4', '#1fd6d2'], ['#1233d6', '#ffffff', '#ff8fd0'],
  ['#c80a48', '#ffffff', '#eaff3b'], ['#0a0f3c', '#dfe8ff', '#1fd6d2'], ['#3a10b8', '#f2ffb0', '#eaff3b'], ['#005a5a', '#d8ffe8', '#ff6fb8'], ['#2a0f8c', '#eadcff', '#eaff3b'], ['#b0004c', '#ffe0f4', '#1fd6d2']];
// no orange, no cream: whatever sits between red and yellow swaps its red and blue. Terracotta becomes cobalt, cream becomes ice
const COOL = /* glsl */`vec3 dCool(vec3 c){ float h=(c.g-c.b)/max(c.r-c.b,1e-4), w=smoothstep(.015,.05,h)*smoothstep(.985,.90,h)*step(c.g,c.r)*step(c.b,c.g); return mix(c,c.bgr,w); }
const vec3 RB[7]=vec3[7](vec3(1.,.015,.24),vec3(1.,.16,.66),vec3(.32,.05,1.),vec3(.02,.09,.95),vec3(.01,.66,.68),vec3(.01,.55,.20),vec3(.62,.30,1.));
vec3 dRain(float x){ x=fract(x)*7.; int i=int(x); float f=x-float(i); return mix(RB[i],RB[(i+1)%7],i==5?smoothstep(.44,.56,f):smoothstep(.2,.8,f)); }   // a rainbow without orange, and without lemon, which turns to mud when it is dark
`;

const LIB = /* glsl */`${COOL}
uniform vec3 uPal[36], uAir, uZen, uAcc, uTop; uniform vec4 uGaze, uPool[2], uRing[4];
const float TLM[25]=float[25](${TILE_M.map(v => v.toFixed(3)).join(',')});
vec3 dEm; float dA, dTop;
float dTri(float x){ return abs(fract(x)-.5)*2.; }
float dSt(float x, float duty){ float w=max(fwidth(x),1e-5); return mix(smoothstep(duty-w*1.5,duty+w*1.5,dTri(x)),1.-duty,smoothstep(.3,.85,w)); }
// the floor of the dream: the pale candy of the chapter, with thin rings that leave the next landing and run outward, so the pattern itself points the way
vec3 dFloor(vec3 tint){ vec3 k=uTop*tint*.58, l=mix(uAir,uAcc,.16); float up_=smoothstep(.6,.9,abs(normalize(cross(dFdx(vWp),dFdy(vWp))).y)); for(int i=0;i<2;i++){ vec3 q=vWp-uPool[i].xyz; float r=length(q.xz), f=r*1.05-uDT*.75, w=fwidth(f), a=up_*uPool[i].w*exp(-r*.07)*smoothstep(3.5,1.5,abs(q.y))*smoothstep(.45,.12,w); float e=abs(fract(f)-.5); a*=smoothstep(.12+w,.05,e); k=mix(k,l*.55,min(a*1.15,.8)); } return k; }
`;
// patterns of the main dream material. m = metres on the surface (v runs along the route), c = the photographic texture times the tint
const TAIL = /* glsl */`
  dEm=vec3(0.); int dc=int(vTint.a*255.+.5), pt=dc/16, pl=dc-pt*16; dTop=0.; vec3 ink=uPal[pl*3], lit=uPal[pl*3+1], acc=uPal[pl*3+2]; vec2 m=vUvw*TLM[L]; float t=uDT, near=length(vWp-tripCat), quiet=mix(.55,1.,smoothstep(.3,1.6,near)); vec3 tx=c;
  vec3 p_=vec3(0.); float on=1.;
  if(pt==1){ float x=m.x+.26*sin(m.y*1.25-t*1.0)+.09*sin(m.y*3.1+t*.7+m.x*.9); float s=dSt(x*2.6,.50+.26*sin(m.y*.9-t*.7)); p_=mix(ink,mix(lit,acc,smoothstep(.2,.95,sin(m.y*.7-t*.45+x*.6))),s); wRough=.34; }
  else if(pt==2){ p_=dFloor(vTint.rgb); wRough=.5; dTop=1.; // big cat heads inlaid in the enamel, their outlines slowly travelling outward
    vec2 z=(fract(m/3.3+.5)-.5)*3.3; float d=tripCatHead(vec2(z.x,z.y)/1.15)*1.15, s=dSt(d*1.25-t*.10,.5), k_=.5+.5*sin(d*2.2+t*.3); vec3 hi=mix(acc,vec3(.36,.16,1.),step(.5,acc.r)*step(.5,acc.g)); p_=mix(p_,mix(mix(ink,hi,.30)*.8,hi*.62,k_),s*.80); }                                    // where paws go
  else if(pt==3){ vec2 q=m*1.35; q.y+=.22*sin(q.x*1.4+t*.7)-t*.16; q.x+=.16*sin(q.y*1.7-t*.5); vec2 w=max(fwidth(q),1e-4), e=smoothstep(.25-w*.9,.25+w*.9,abs(fract(q*.5)-.5)); float s=mix(e.x*(1.-e.y)+e.y*(1.-e.x),.5,smoothstep(.3,.9,max(w.x,w.y))); p_=mix(ink,mix(lit,acc,smoothstep(.55,.95,sin(q.y*.8+q.x*.5-t*.4))),s); wRough=.32; }
  else if(pt==4){ float x=m.y+abs(m.x)*.55-.10*sin(m.x*3.+t); float s=dSt(x*1.15-t*.50,.52); p_=mix(ink,mix(lit,acc,.5+.5*sin(x*.8-t*.35)),s); wRough=.34; }
  else if(pt==5){ float S=.86; vec2 g=m/S; float row=floor(g.y); g.x+=.5*mod(row,2.); vec2 id=floor(g), q=(g-id-.5)*2.; float px=max(length(fwidth(m)),1e-4)/S*2.; float ph=id.y*.17-t*.36+id.x*.07, pu=.5+.5*cos(6.28318*ph); float a=.14*sin(t*.8+id.x*2.+id.y); q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; float sc=mix(.62,.92,pu*pu);
    vec3 fur=dRain(ph*.6+id.x*.13+q.y*.10); float d=tripCatHead(q/sc)*sc; float ec=dSt(d*2.6-t*.3,.5); p_=mix(ink,mix(ink,fur,.45),ec*smoothstep(.5,.05,d)); vec4 f=tripCatFace(q/sc,px/sc,fur*(.8+.4*pu),ink,pow(max(0.,sin(t*.6+id.x*3.+id.y*5.)),30.)); p_=mix(p_,f.rgb,f.a*smoothstep(.35,.12,px)); wRough=.3; dEm+=f.rgb*f.a*.10*pu; }
  else if(pt==6){ p_=dRain(m.y*.11-t*.05+.05*sin(m.x*2.+t*.6)); p_=mix(p_,lit,.18); wRough=.25; }
  else if(pt==7){ // an ivory pressing: grooves that only show as a faint turning rainbow
    float r=length(m), a=atan(m.y,m.x), g=.5+.5*sin(a*2.-t*1.2); float gap=smoothstep(.02,.0,abs(dTri(r*.83)-1.)-.02); p_=mix(dFloor(vec3(1.)),dRain(r*.4+t*.03),.10*g)*(1.-.16*gap); wRough=.35; dTop=1.; }
  else if(pt==8){ // sardine: rows of scales, dark back, mirror flank
    vec2 q=m.yx*vec2(17.,21.); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q)-vec2(.5,1.); float sc=length(f*vec2(1.,.9)); float e=smoothstep(.95,.70,sc), fa=smoothstep(.8,.2,fwidth(q.x)); vec3 sil=mix(vec3(.55,.62,.70),dRain(m.y*.35+m.x*.3-t*.07+.2*floor(q.y)*.1),.42); p_=sil*mix(1.,.55+.6*e,fa)*tx/.82; wRough=.20; wMetal=.75; }
  else if(pt==9){ // book cloth with gold foil: a frame, stars, and a sleeping moon-cat; vUvw is 0..1 over the cover here
    vec2 q=(vUvw-.5)*2.; float w=max(length(fwidth(q)),1e-4); vec2 e=1.-abs(q); float fr=min(abs(min(e.x,e.y)-.12),abs(min(e.x,e.y)-.17))-.012; vec2 z=q*2.6-vec2(0.,.15); float d=tripCatHead(z); float g=max(smoothstep(w,-w,fr),smoothstep(w*2.6,-w*2.6,abs(d)-.035)); float ray=dSt(atan(z.y,z.x)/6.28318*24.+t*.10,.62)*smoothstep(1.12,1.18,length(z))*smoothstep(1.62,1.56,length(z)); g=max(g,ray);
    float ey=length(vec2(abs(z.x)-.31,(z.y+.05)*1.6))-.12; g=max(g,smoothstep(w*2.6,-w*2.6,ey)); p_=dFloor(mix(vec3(1.),vTint.rgb,.12)); float f2=smoothstep(w,-w,fr); vec3 au=mix(vec3(.80,.50,.20),vTint.rgb,.35); p_=mix(p_,mix(p_,vTint.rgb,.30),max(g-f2,0.)); p_=mix(p_,au,f2); wRough=.6; dTop=1.; }
  else if(pt==10){ float s=.5+.5*sin(m.y*260.+3.*sin(m.x*2.)); s=mix(s,.5,smoothstep(.3,.9,fwidth(m.y)*41.)); p_=vTint.rgb*vec3(1.,.95,.84)*(.62+.38*s)*(.85+.3*sin(m.y*23.+m.x*.7)*.3); wRough=.8; }
  else if(pt==11){ float b=.5+.5*sin(m.x*1.1+m.y*.9-t*.22); p_=vTint.rgb*tx/max(vTint.rgb,vec3(.02)); p_=mix(p_,mix(p_,lit*dot(p_,vec3(.4)),.6),b*b*.5); wRough=.92; dTop=.8; }
  else if(pt==12){ // enamel that has run: bands of colour keep sliding down it
    float s=.5+.5*sin(m.y*3.4+1.3*sin(m.x*2.3)-t*1.3); p_=mix(vTint.rgb,mix(acc,lit,.35),s*.55); wRough=.10; dEm+=p_*.05; }
  else if(pt==13){ // facades: lit windows, each on its own slow clock
    vec2 id=floor(vUvw); float h=tripHash(vec3(id,3.)), lm=dot(A.rgb,vec3(.33)); float gl=smoothstep(.36,.22,lm)*smoothstep(.75,.45,N.b); float w=smoothstep(.25,.55,h)*(.55+.45*sin(t*.4+h*40.)); dEm+=mix(vec3(.9,1.,.2),dRain(h+t*.03),.55)*gl*w*1.25; p_=mix(tx,tx*mix(lit,acc,.35),.5); }
  else if(pt==14){ p_=vTint.rgb; dEm+=vTint.rgb*1.1; }
  else if(pt==15){ dTop=1.; p_=vTint.rgb; float g=smoothstep(.965,1.,sin((m.x+m.y)*.55-t*1.1)); wRough=.2; dEm+=vTint.rgb*(.50+.20*g); }
  else on=0.;
  if(on>.5){ vec3 k=pt==2||pt==7||pt==9||pt==10||pt==11||pt==8||pt==13?vec3(1.):mix(vec3(1.),tx/max(vTint.rgb,vec3(.02)),.55); if(pt!=2&&pt>=1&&pt<=6) p_=mix(mix(ink,lit,.62),p_,quiet); diffuseColor.rgb=max(p_*k,0.); wCav=mix(wCav,1.,.5); }
  dEm=dCool(dEm); { vec3 g=diffuseColor.rgb=dCool(diffuseColor.rgb); if(pt==0) { float w=.5+.5*sin(vWp.y*2.2+vWp.x*.7+vWp.z*.5-t*.5); diffuseColor.rgb=mix(g,dot(g,vec3(.3,.6,.1))*mix(lit,acc,w)*1.5,pl==0?0.:.35); } }
`;
// creatures and liquids
const TAIL2 = /* glsl */`
  dEm=vec3(0.); int dc=int(vTint.a*255.+.5), pt=dc/16, pl=dc-pt*16; dTop=0.; vec3 ink=uPal[pl*3], lit=uPal[pl*3+1], acc=uPal[pl*3+2]; vec2 m=vUvw; float t=uDT; vec3 tx=c;
  if(pt==0){ // tabby fur drawn like a contour map: stripes run out from the nose, breathing with the purr
    vec2 q=vec2(abs(m.x),m.y); float r=length(q*vec2(1.,.85)-vec2(0.,-.30)); float f=r*5.2+.8*sin(atan(q.y+.30,q.x)*5.)*.35-t*.30; float s=dSt(f,.46+.12*sin(r*4.-t*.6)); float muz=smoothstep(.36,.26,length((q-vec2(.10,-.31))*vec2(1.,1.15)));
    vec3 a=mix(ink,mix(lit,dRain(r*.42-t*.06),.8),s); a=mix(a,lit,muz); float mo=abs(length(q-vec2(.098,-.315))-.098)-.012; mo=max(mo,q.y+.325); mo=min(mo,max(abs(q.x)-.009,max(q.y+.27,-.335-q.y))); a=mix(a,ink*.4,smoothstep(.006,-.006,mo)*step(0.,vTint.r-.2)); diffuseColor.rgb=a*(.75+.35*tx); wRough=.85; }
  else if(pt==1){ // eye: m = direction inside the eyeball, pupil keeps the cat in view
    vec2 g=uGaze.xy, e=m-g*.55; float a=length(e), w=max(fwidth(a),1e-4); float open=uGaze.w, slit=length(vec2(e.x*mix(4.2,2.0,uGaze.z),e.y))-.56; vec3 ic=mix(dRain(.42-t*.05+a*.3),vec3(1.,.93,.45),smoothstep(.7,.1,a)); ic*=.65+.35*sin(atan(e.y,e.x)*40.+4.*sin(a*13.)); vec3 k=mix(vec3(.8,.86,.95)*.35,ic,smoothstep(.80+w,.80-w,a)); k*=smoothstep(.84,.70,a)*.7+.3; k=mix(k,vec3(.004,.002,.01),smoothstep(w,-w,slit));
    float lid=abs(m.y-.10)-.95*open; k=mix(k,mix(ink,lit,.35),smoothstep(-.03,.03,lid)); diffuseColor.rgb=k; dEm=k*.55; wRough=.05; }
  else if(pt==2){ // milk: skin of light with rings that run out from whatever touches it
    float r=length(vUvw), s=dSt(r*1.05-t*.34,.60); vec3 a=mix(vec3(.98,.99,1.),mix(vec3(.62,.80,1.),vec3(.84,.70,1.),.5+.5*sin(r*1.1-t*.4)),(1.-s)*.45)*.78; a*=vec3(.80,.93,1.10); diffuseColor.rgb=a; dEm=a*.03; wRough=.12; dTop=.75; wNt=vec3(0.,0.,1.); }
  else if(pt==3){ diffuseColor.rgb=vTint.rgb*tx/max(vTint.rgb,vec3(.02))*.60; dTop=smoothstep(.25,.6,vTint.g); if(dTop>.5) diffuseColor.rgb=dFloor(vec3(1.));
    #ifdef USE_INSTANCING_COLOR
      vec3 l=max(vColor-1.,0.); diffuseColor.rgb=min(diffuseColor.rgb,vec3(1.)); dEm=l*(.35+.65*smoothstep(-1.4,1.4,m.y));
    #endif
    wRough=.12; }
  else if(pt==4){ diffuseColor.rgb=mix(vec3(.95,.12,.42),acc,.3); wRough=.25; }
  else if(pt==5){ float s=dSt(m.y*.35-t*.12+.10*sin(m.x*6.28318*3.),.5); diffuseColor.rgb=mix(mix(ink,acc,.35),mix(lit,dRain(m.y*.05-t*.04),.35),s)*(.8+.3*tx); wRough=.8; }
  else { diffuseColor.rgb=vTint.rgb; dEm=vTint.rgb*1.3; }
  diffuseColor.rgb=dCool(diffuseColor.rgb); dEm=dCool(dEm);
`;
// everything after lighting: paw rings, glow, then the coloured air
// Three planes. route: crisp, tops hold their brightness far out, a pool of light waits on the next landing. mid: scenery, washed towards the one colour of the chapter.
const LIGHT = mid => /* glsl */`
  { float d_=length(vWp-cameraPosition), ring=0.; for(int i=0;i<4;i++){ float age=uRing[i].w; if(age>2.5) continue; float R=age*(5.2-age*.9), r=length(vWp-uRing[i].xyz), e=(r-R)/(.06+R*.02); ring+=exp(-e*e)*exp(-age*1.9)*smoothstep(.0,.08,age); }
    outgoingLight+=dEm; ${mid ? `
    vec3 v_=(vWp-cameraPosition)/d_; float cone=smoothstep(.90,.975,dot(v_,normalize(uPool[0].xyz-cameraPosition)))*smoothstep(-2.,3.,d_-length(uPool[0].xyz-cameraPosition));   // quiet right behind the next landing
    float lu=dot(outgoingLight,vec3(.3,.6,.1)); outgoingLight=max(mix(vec3(lu),outgoingLight,1.35),0.)*.60; lu=dot(outgoingLight,vec3(.3,.6,.1)); outgoingLight*=.42/max(.42,lu); float f_=.12+.62*(1.-exp(-max(d_-10.,0.)*.018)); f_=mix(f_,max(f_,.62),cone); float dp=smoothstep(-2.,14.,tripCat.y-vWp.y); f_=1.-(1.-f_)*(1.-dp*.55);
    outgoingLight=mix(outgoingLight,mix(uAir*.72,uZen,dp*.8),f_); dA=1.;` : `
    float pool=0.; for(int i=0;i<2;i++){ vec3 q=(vWp-uPool[i].xyz)*vec3(1.,.8,1.); pool+=uPool[i].w*exp(-dot(q,q)*.42); }
    outgoingLight*=mix(.80,1.,dTop); outgoingLight+=dTop*diffuseColor.rgb*.16; outgoingLight=mix(outgoingLight*mix(1.,.90,dTop),outgoingLight*(.85+.45*uAcc)+uAcc*.10,dTop*min(pool,1.)*.55); outgoingLight+=dTop*ring*(.12+uAcc*.4);
    { vec2 q=vWp.xz-tripCat.xz; float h=tripCat.y-vWp.y, r2=dot(q,q), k=smoothstep(2.4,0.,h)*smoothstep(-.3,-.1,h), s=.62*exp(-r2*mix(26.,9.,clamp(h,0.,1.)))+.26*exp(-r2*4.); outgoingLight*=mix(vec3(1.),uZen*.8+uAir*.35,k*s); } /* the cat's own shade, in the colour of the chapter */ float dp=smoothstep(.8,11.,tripCat.y-vWp.y)*(1.-dTop*.7), f_=1.-exp(-max(d_-12.,0.)*mix(.030,.0075,dTop)); f_=1.-(1.-f_)*(1.-dp*.88);
    outgoingLight=mix(outgoingLight,mix(uAir,uZen,dp),f_); dA=1.;`} }
`;
const VPX = 'attribute float aHang;\n';
// hanging buildings sway like weed, run enamel stretches, sardines swim
const VMX = /* glsl */`
  { vUvw=uv; int dc=int(aTint.a*255.+.5), pt=dc/16; float t=uDT;
    if(aHang>0.){ float h=aHang, k=smoothstep(0.,7.,h); vec2 o=k*vec2(sin(t*.55+h*.55+vWp.x*.2),cos(t*.47+h*.62+vWp.z*.2))*(.10+.055*h); transformed.xz+=o; transformed.y-=k*(.25+.25*sin(t*.4+vWp.x*1.7+vWp.z*1.3))*.12*h; }
    #ifndef DREAM2
    if(pt==12){ float d=max(-uv.y,0.)*1.2; transformed.y-=d*(.18+.22*sin(t*.55+vWp.x*3.1+vWp.z*2.7)); }
    #ifdef USE_INSTANCING
    if(pt==8){ float w=position.z, ph=instanceMatrix[3].x*1.3+instanceMatrix[3].z*.9; transformed.x+=.085*(w+.35)*(w+.35)*sin(w*5.-t*6.5+ph)*step(-.35,w); }
    #endif
    #else
    if(pt==2){ float r=length(uv); transformed.y+=.012*sin(r*3.2-t*2.1)*smoothstep(.0,1.,r); }
    #endif
  }
`;

export function createLook({ M, trip, scene, root, renderer, quality }) {
  const pal = []; for (const p of HEX) for (const h of p) pal.push(new THREE.Vector3().setFromColor(new THREE.Color(h)));
  const U = { uPal: { value: pal }, uAir: { value: new THREE.Color(0.1, 0.05, 0.16) }, uGaze: { value: new THREE.Vector4(0, 0, 0, 1) }, uZen: { value: new THREE.Color(0.02, 0.01, 0.06) }, uTop: { value: new THREE.Color(1, 1, 1) }, uAcc: { value: new THREE.Color(0.5, 0.3, 0.3) }, uGoal: { value: new THREE.Vector3(0, 0, -1) }, uDT: { value: 0 }, uPool: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uRing: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 9)) } };
  M.U.uFog.value.set(1e-6, 0);
  // ---- studio light: big soft boxes in a coloured room ----
  const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(5, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 v; float bx(vec3 d, vec3 c, vec3 u, vec2 s){ float f=dot(d,c); if(f<=0.) return 0.; vec3 x=normalize(cross(u,c)), y=cross(c,x); vec2 q=abs(vec2(dot(d,x),dot(d,y))/f)-s; return smoothstep(.12,-.12,max(q.x,q.y)); }
      void main(){ vec3 d=normalize(v); float a=atan(d.x,-d.z); vec3 hz=.5+.5*cos(a+vec3(.3,2.6,4.4)); vec3 c=mix(mix(vec3(.30,.16,.34),hz*.75,.6),vec3(.62,.66,1.0),smoothstep(-.05,.9,d.y)); c=mix(c,vec3(.16,.09,.24),smoothstep(.02,-.6,d.y));
      c+=vec3(.94,.97,1.)*5.*bx(d,normalize(vec3(-.3,.9,-.35)),vec3(0,0,1),vec2(.34,.20)); c+=vec3(1.,.62,.72)*2.6*bx(d,normalize(vec3(.95,.28,-.2)),vec3(0,1,0),vec2(.10,.5)); c+=vec3(.5,.85,1.)*2.6*bx(d,normalize(vec3(-.95,.25,.3)),vec3(0,1,0),vec2(.10,.5)); gl_FragColor=vec4(c,1.); }` })));
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(es, 0, 0.1, 10).texture; pm.dispose(); scene.environment = env; for (const m of [M.hard, M.soft]) { m.envMap = env; m.needsUpdate = true; }

  const mk = (opt) => {
    const m = M.make({ ...opt, uniforms: U, fp: trip.glsl.common + 'uniform float uDT;\n' + LIB, vp: trip.glsl.common + 'uniform float uDT;\n' + VPX, vm: VMX, extra: q => { q.userData.tripWarpOnly = true; if (opt.two) q.defines = { ...q.defines, DREAM2: 1 }; if (opt.double) q.side = THREE.DoubleSide; } });
    const f = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = function (s, r) { f.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = dA;'); };   // alpha marks "solid" for fx/post.js
    m.customProgramCacheKey = () => k() + '|dream'; m.envMap = env; m.name = 'dream-' + opt.key; return m;
  };
  const D = mk({ key: 'dr1', mapTail: TAIL, lightTail: LIGHT(false) }), D2 = mk({ key: 'dr2', mapTail: TAIL2, lightTail: LIGHT(false), two: true });                         // the route
  const S = mk({ key: 'dr4', mapTail: TAIL, lightTail: LIGHT(true) }), S2 = mk({ key: 'dr5', mapTail: TAIL2, lightTail: LIGHT(true), two: true });                          // scenery

  // ---- the milk sea and the veil of air. Both are opaque; their alpha tells fx/post.js how much of the trip sky shows through ----
  const common = trip.glsl.common, own = { ...trip.uniforms, ...U, uSea: { value: new THREE.Vector3() }, uMoon: { value: new THREE.Vector3() } };
  const seaG = (() => { const g = new THREE.BufferGeometry(), p = [], ix = [], R = [0, 6, 13, 21, 31, 44, 60, 82, 110, 150, 210, 300, 440], n = 72; for (const r of R) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); } for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; })();
  const seaM = new THREE.ShaderMaterial({ uniforms: own, side: THREE.DoubleSide, vertexShader: `uniform vec3 uSea; uniform float uDT; varying vec3 vP; void main(){ vP=position+uSea; float r=length(position.xz); vP.y+=(1.1*sin(vP.x*.07+uDT*.5)+1.0*sin(vP.z*.06-uDT*.43)+.5*sin(r*.16-uDT*.9))*smoothstep(4.,40.,r); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `varying vec3 vP; uniform float uDT; uniform vec4 uPool[2]; uniform vec3 uAir, uZen, uAcc, uMoon; void main(){ float d=length(vP-cameraPosition), t=uDT, busy=1.-.65*smoothstep(.88,.975,dot((vP-cameraPosition)/d,normalize(uPool[0].xyz-cameraPosition))); float r1=length(vP.xz-uMoon.xz), r2=length(vP.xz-uMoon.xz-vec2(-150.,90.));
      float f=r1*.050-t*.11+.55*sin(r2*.040+t*.17)+.22*sin(vP.x*.08+t*.2)*sin(vP.z*.07-t*.18); float w=max(fwidth(f),.02), tr=abs(fract(f)-.5)*2.; float s=mix(smoothstep(.55-w*3.,.55+w*3.,tr),.45,smoothstep(.15,.5,w));
      vec3 c=mix(uZen*.75,mix(uZen,mix(uAir,uAcc,.16+.16*sin(f*3.14159)),.40+.34*busy)*.8,s); c=mix(c,uAir*.78,smoothstep(24.,190.,d)); gl_FragColor=vec4(c,1.); }` });
  seaM.userData.noTrip = true; const sea = new THREE.Mesh(seaG, seaM); sea.frustumCulled = false; sea.renderOrder = 2; sea.name = 'milk sea';
  // the sky: one colour per chapter, deep overhead, with very wide slow petals turning around the place where the dream ends
  const veilM = new THREE.ShaderMaterial({ uniforms: own, side: THREE.BackSide, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*3700.,1.); }',
    fragmentShader: `${common}\n${COOL}varying vec3 vD; uniform float uDT; uniform vec4 uGaze, uPool[2]; uniform vec3 uAir, uZen, uAcc, uGoal; void main(){ vec3 d=normalize(vD), g=normalize(uGoal); float e=d.y, busy=1.-smoothstep(.90,.975,dot(d,normalize(uPool[0].xyz+vec3(0.,.4,0.)-cameraPosition))); vec3 c=mix(uAir*.75,uZen,smoothstep(-.02,.38,e+.05*(tripNoise(d*2.5+vec3(0.,uDT*.03,0.))-.5)));
      vec3 x=normalize(cross(vec3(0.,1.,0.),g)), y=cross(g,x); vec2 q=vec2(dot(d,x),dot(d,y)); float ct=dot(d,g), th=acos(clamp(ct,-1.,1.)), an=atan(q.y,q.x);
      float up=smoothstep(-.03,.07,e);
      { float s=smoothstep(-.35,.35,sin(th*17.+.9*sin(an*6.+uDT*.22)-uDT*.8)); c=mix(c,mix(uZen,dRain((th*.35-uDT*.02))*.5,.35+.4*s),.55*busy*up*smoothstep(.75,1.4,th)); }                 // wide op-art waves behind everything
      for(int i=4;i>=0;i--){ float k=float(i), n=10.+k*4., R=.24+k*.235+.025*sin(uDT*.23+k*1.7), dr=mod(k,2.)*2.-1., pa=an*n+dr*uDT*(.13-.016*k), lobe=1.+.17*abs(cos(pa*.5))*1.4-.12, rim=th/(R*lobe); float in_=smoothstep(1.03,.97,rim); // five rings of petals in rainbow order, stripes run through them
        float st=smoothstep(-.5,.5,sin(rim*19.-uDT*(1.1+.2*k)+1.2*cos(pa))); vec3 rb=dRain((.82-k*.17+uDT*.012)), pc=mix(mix(uZen,uAir,.45+.30*mod(k,2.)),rb*.62,.52*busy); pc*=(.62+.50*smoothstep(.62,1.,rim))*mix(1.,.50+.62*st,.85*busy); c=mix(c,pc,in_*up*mix(.9,.62,k/4.)); }
      { float a=atan(d.x,-d.z)/6.2831853*18.+uDT*.035, id=floor(a), pu=.5+.5*sin(uDT*1.3-id*.7), S=.105*(1.+.16*pu); vec2 h=vec2((fract(a)-.5)*.349*cos(e),e-.155-.015*sin(uDT*.6+id*2.))/S; vec3 rb=dRain((id/9.+uDT*.02)); vec4 f=tripCatFace(h,.07,rb*(.42+.20*pu),uZen*.6,pow(max(0.,sin(uDT*.5+id*2.4)),40.)); // a choir of heads along the horizon, in rainbow order
        float o=smoothstep(.55,.0,tripCatHead(h)); c=mix(c,rb*(.20+.12*pu),o*.40*busy); c=mix(c,f.rgb,f.a*.80*busy); }
      { vec2 ey=vec2(dot(d,x),dot(d,y))/max(ct,.1); float open_=uGaze.w*.115, lid=abs(ey.y)-open_*sqrt(max(0.,1.-ey.x*ey.x/.050)); float w=.006, xr=smoothstep(.0500,.0480,ey.x*ey.x)*step(0.,ct), in_=smoothstep(w,-w,lid)*xr; vec2 q2=ey-vec2(.05*sin(uDT*.31),-.018); float rr=length(q2); // the eye that waits at the end, half asleep
        vec3 ic=mix(uAcc*.95,uAir*.9,smoothstep(.02,.105,rr))*(.80+.20*sin(atan(q2.y,q2.x)*34.+rr*40.)); ic=mix(ic,uZen*.4,smoothstep(.004,-.004,length(vec2(q2.x*3.1,q2.y))-.075)); ic=mix(ic,mix(vec3(.46,.55,.80),uAir,.25),smoothstep(.100,.106,rr)); c=mix(c,uZen*.7,smoothstep(.020,.0,lid)*smoothstep(.052,.030,ey.x*ey.x)*step(0.,ct)*up*.8); c=mix(c,ic*mix(.62,.80,busy),in_*up); c*=.36/max(.36,dot(c,vec3(.3,.6,.1))); }
      vec3 sg=d*90.; vec3 id=floor(sg); float h=tripHash(id); float st=smoothstep(.985,1.,h)*smoothstep(.42,.10,length(fract(sg)-.5))*smoothstep(.05,.35,e); c+=vec3(.9,.85,1.)*st*(.35+.3*sin(uDT*(.6+h*3.)+h*90.)); gl_FragColor=vec4(c,1.); }` });
  veilM.userData.noTrip = true; const veil = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), veilM); veil.frustumCulled = false; veil.renderOrder = 3; veil.name = 'sky'; for (const o of [sea, veil]) { o.raycast = () => { }; o.matrixAutoUpdate = false; root.add(o); }
  return { D, D2, S, S2, U, own, env, sea, veil };
}
