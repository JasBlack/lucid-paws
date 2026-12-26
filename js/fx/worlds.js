// Every level has a trip of its own. A world is a set of colours, a journey through the scenes, and pieces of GLSL that take the place of the
// /*@NAME*/ marks in glsl.js, sky.js, skyscenes.js, live.js and post.js, so a level only ever compiles its own idea.
//   HUE   tripRainbow leans towards these four colours         SWAY  q (offset from the cat) before the fold: how the city moves
//   FOLD  petal, tw: how the far city curls up and winds       POST  o (offset from the cat) after the fold
//   TILE  the live ornament, a seamless square                 ILL   the large moving illusion on walls and roofs
//   SKY   the sky                                              LENS  how the picture itself bends away from the cat
// Rules: nothing moves within 14 m of the cat, `on` grows with the distance; nothing blinks faster than the beat.
import * as THREE from 'three';
const lin = h => { const c = new THREE.Color(h); return `vec3(${[c.r, c.g, c.b].map(v => v.toFixed(4)).join()})`; };

// shared little drawings for the chunks below. p in the unit square or circle, w = antialias width
const KIT = /* glsl */`
#ifndef TRIP_KIT
#define TRIP_KIT
#define OTAU 6.2831853
vec2 oRot(vec2 p, float a){ float c=cos(a), s=sin(a); return vec2(c*p.x-s*p.y, s*p.x+c*p.y); }
float oTri(float x){ return abs(fract(x)-.5)*2.; }
float oVes(vec2 p, float w, float h){ p=abs(p); h=max(h,1e-3); float R=(w*w+h*h)/(2.*h); vec2 q=vec2(p.x,p.y+R-h); return p.x>w?length(vec2(p.x-w,p.y)):length(q)-R; }
// an eye that looks somewhere. o: lid 0..1, g: gaze
vec4 oEye(vec2 p, vec2 g, float o, float w, float hue){
  float al=oVes(p,.92,.62*o+.02); vec4 c=vec4(tripPal[0]*.10,smoothstep(w,-w,al-.07)); vec2 q=p-g*vec2(.34,.20); float r=length(q), an=atan(q.y,q.x);
  vec3 ball=mix(vec3(1.),tripRainbow(hue+.5),.10)*(1.05-.55*smoothstep(.2,.9,length(p))); float rays=.5+.5*sin(an*22.+sin(r*30.)*1.5);
  vec3 ir=mix(tripRainbow(hue+r*1.6),tripRainbow(hue+.25),rays*.6)*(.55+.75*smoothstep(.05,.36,r)); ball=mix(ball,tripPal[0]*.15,smoothstep(w,-w,r-.43)); ball=mix(ball,ir,smoothstep(w,-w,r-.395));
  ball=mix(ball,vec3(.006,.004,.014),smoothstep(w,-w,oVes(q.yx,.30,.095))); ball=mix(ball,vec3(1.25),smoothstep(w,-w,length(q-vec2(-.13,.15))-.065)); c.rgb=mix(c.rgb,ball,smoothstep(w,-w,al)); return c; }
// a flower: n petals, o how far open 0..1. x: distance, y: along the petal, z: across it
vec3 oFlower(vec2 p, float n, float o, float turn){ float r=length(p), a=atan(p.y,p.x)+turn, k=oTri(a/OTAU*n); float R=mix(.30,.95,o)*(.46+.54*pow(1.-k*k,.62)); return vec3(r-R,r/max(R,.01),k); }
// six-fold ice. grow 0..1
float oIce(vec2 p, float grow){ float a=atan(p.y,p.x), r=length(p), s=OTAU/6.; a=abs(mod(a+s*.5,s)-s*.5); vec2 q=r*vec2(cos(a),sin(a)); float L=.40+.50*grow; float d=max(q.y-.030*(1.3-q.x),q.x-L);
  for(int i=0;i<4;i++){ float x=.20+.17*float(i); if(x>L) break; vec2 v=q-vec2(x,0.); float l=(.34-.05*float(i))*grow*(1.-.5*abs(x-.45)); float u=dot(v,vec2(.5,.866)), n=abs(dot(v,vec2(-.866,.5))); d=min(d,max(n-.022*(1.3-u*2.),max(u-l,-u))); } return min(d,abs(r-.13-.03*grow)-.016); }
#endif
`;

// JS side of SWAY/FOLD/POST for culling: gets and changes { dx, dz, d, qy, tw, petal, k } or the final offset
const S = Math.sin, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export const WORLDS = {
  // ------------------------------------------------------------------------------------------------ 1. the walls are warm wax
  golden: {
    hue: ['#ff8a1f', '#ff2f7d', '#ffd23f', '#7a2be2'], pal: ['#4a0d3a', '#ff6a2b', '#ff2f8e', '#ffe08a', '#7a2cff'], drift: ['lale', 'sherbet'], journeys: [[[0, 0], [13, 1], [20, 0]], [[0, 0], [10, 2], [20, 1], [27, 0]]], drip: 1.55, gone: [34, 120], pad: 5,
    SWAY: `{ float c=sin(p.x*.16+1.3)*sin(p.z*.14)+.6*sin(p.x*.31-p.z*.27+tripT*.12); float sag=on*h*(.15+.13*c)*(.75+.25*sin(tripT*.45+c*3.)); q.y-=sag; q.xz+=dir*on*(2.6*smoothstep(9.,-4.,q.y)-h*.10)*(.6+.4*c); q.x+=on*.9*sin(q.y*.42-tripT*.9+ph*2.); }`,
    TILE: `{ vec2 q=p; float dr=.10*sin(OTAU*q.x*2.+1.)+.075*sin(OTAU*q.x*5.+t*.4)+.05*sin(OTAU*(q.x*9.)+2.); float f=q.y*3.+dr*3.*(.8+.2*sin(t*.5))+t*.10+.18*sin(OTAU*q.x)*sin(t*.23), i=mod(floor(f),3.), y=fract(f); float e=min(y,1.-y);
      vec3 a=i<.5?tripPal[1]:i<1.5?tripPal[2]:tripPal[4], b=i<.5?tripPal[3]:i<1.5?tripPal[1]:tripPal[2]; col=mix(a,b,pow(y,2.5)); float w=aa*9.; col=mix(col,tripPal[0]*.7,smoothstep(.075+w,.075-w,1.-y)); col=mix(col,tripPal[3]*1.15,smoothstep(w,-w,abs(y-.80+.05*sin(OTAU*q.x*5.+t*.4))-.035)*.9); relief=smoothstep(0.,.5,y)*smoothstep(1.,.9,y); }`,
    ILL: `{ float x=uv.x/s, y=uv.y/s; if(abs(N.y)>.2){ y=length(P.xz-tripCat.xz)/s*.55; } float n=tripNoise(vec3(x*1.6,tripT*.05,3.)), n2=tripNoise(vec3(x*4.1,tripT*.04,9.)); float f=y*.85+(n*n*2.6+n2*.75)+tripT*.17, i=floor(f), g=fract(f), wf=clamp(pw*1.2+fwidth(n2)*.8,.004,.5);
      vec3 a=tripRainbow(i*.21+.10), b=tripRainbow(i*.21+.31); c=mix(a*.55,b,g*g); c+=tripPal[3]*.55*smoothstep(.16+wf,.05,abs(g-.80))*smoothstep(.5,.1,wf); c=mix(c,tripPal[0]*.25,smoothstep(.10+wf,.10-wf,1.-g)*smoothstep(.6,.2,wf)); a_=.92; }`,
    SKY: `{ float a=atan(dir.x,dir.z), el=dir.y; float n=tripNoise(vec3(cos(a)*3.4,sin(a)*3.4,t*.05)), n2=tripNoise(vec3(cos(a)*11.,sin(a)*11.,t*.04+5.)), n3=tripNoise(vec3(dir*2.3+t*.03)); float f=pow(max(1.02-el,0.),.8)*4.2-(n*n*2.3+n2*.55)*smoothstep(.98,.6,el)+n3*.6-t*.16; float i=floor(-f), g=1.-fract(f), w=px*9.;
      c=mix(tripRainbow(i*.23+.55)*.50,tripRainbow(i*.23+.74),g*g*.9); c=mix(c,tripPal[3]*1.35,smoothstep(.05+w,.05-w,abs(g-.78))*.85); c=mix(c,tripPal[0]*.35,smoothstep(.085+w,.085-w,1.-g)); c*=.75+.35*smoothstep(-.1,.7,el); keepEye=1.; }`,
    LENS: `vec2(.005*sin(r.y*23.+tripT*1.1+3.*sin(r.x*4.)),-.010*(.5+.5*sin(r.x*17.+1.7*sin(tripT*.3)))*(.5+.5*sin(r.x*5.-tripT*.4)))`,
    actor: 'lava',
  },
  // ------------------------------------------------------------------------------------------------ 2. the domes breathe, and look at you
  domes: {
    hue: ['#12d6df', '#7b5cff', '#2a55ff', '#ff6b8b'], pal: ['#0b1f6b', '#18c3d0', '#ff5a7a', '#f4fbff', '#3b4bff'], drift: ['iznik', 'bosphorus'], journeys: [[[0, 2], [12, 0], [20, 1], [27, 2]], [[0, 0], [9, 2], [22, 1]]], drip: .25, top: .55, gone: [36, 130], pad: 6,
    SWAY: `{ vec2 g=p.xz*.052; float b=sin(tripT*1.05+g.x*2.+sin(g.y*1.7))*sin(g.y*2.3+tripT*.31+1.); q.y+=on*(.30*h*b+1.1*max(b,0.)); q.xz+=on*vec2(cos(g.x*2.),cos(g.y*2.3+1.))*1.5*sin(tripT*1.05+g.x)*smoothstep(-5.,3.,q.y); q.y+=on*.9*sin(tripT*1.05); }`,
    TILE: `{ vec2 g=p*2., id=floor(g); g.x+=.5*mod(id.y,2.); vec2 q=(fract(g)-.5)*2.; float sd=floor(g.x-floor(g.x/2.)*2.)+id.y*2., w=aa*4.; float r=length(q), k=.5+.5*cos(r*17.-t*1.1); col=mix(tripPal[4],tripPal[1],k*.8); col=mix(col,tripPal[0],smoothstep(.12,.0,abs(fract(atan(q.y,q.x)/OTAU*12.)-.5)-.40)*.0+smoothstep(1.02,1.25,r)*.9);
      vec4 e=oEye(q*1.12,.75*vec2(sin(t*.41+sd),.6*cos(t*.33+sd*2.)),1.-.94*pow(max(0.,sin(t*.5+sd*1.7)),24.),w,sd*.21+t*.01); col=mix(col,e.rgb,e.a); relief=e.a; }`,
    ILL: `{ float row=floor(uv.y/s*.8); vec2 g=vec2(uv.x/s*.8+.5*mod(row,2.),uv.y/s*.8), id=floor(g), q=(g-id-.5)*2.; float rnd=tripHash(vec3(id,s)); vec2 cu=(id+.5-vec2(.5*mod(row,2.),0.))*s/.8; vec2 to=(abs(N.y)>.2?tripCat.xz:tripUV(tripCat+vec3(0.,.3,0.),N))-cu; to/=max(length(to),s*.8);
      float beat=.5+.5*sin(6.28318*(tripBeat*.5-length(cu-uv+to)*.0-rnd)); float r=length(q), w=pw*1.7; float rg=r*3.2-tripT*.35-rnd*3.; c=mix(tripRainbow(floor(rg)*.17+rnd*.3)*.75,tripPal[0]*.25,smoothstep(.12+w*3.,.02,abs(fract(rg)-.5))*smoothstep(.3,.1,w)); 
      if(w<.45){ float lid=mix(.72,1.05,beat)*(1.-.93*pow(max(0.,sin(tripT*.55+rnd*40.)),36.)); vec4 e=oEye(q*mix(1.20,1.02,beat),to,lid,w,rnd*.4+tripT*.015); c=mix(c,e.rgb,e.a*smoothstep(.45,.2,w)); } a_=.96; }`,
    SKY: `{ float N=13.; vec2 g=vec2(z.x/OTAU*N,(z.y-t*.045)*N/OTAU*1.12); float row=floor(g.y); g.x+=.5*mod(row,2.)+t*.03*(mod(row,2.)*2.-1.)*0.; vec2 id=floor(g), q=(g-id-.5)*2.; float rnd=tripHash(vec3(mod(id.x,N),row,2.)), w=px2*N/OTAU*2.2; float br=.5+.5*sin(t*1.05+row*.8+id.x*1.3);
      float r=length(q), rg=r*3.4-t*.32-row*.4; c=mix(tripPal[4]*.55,tripRainbow(row*.13+floor(rg)*.09-t*.02)*.75,smoothstep(.0,.2+w,oTri(rg)-.25)); c=mix(c,tripPal[0]*.30,smoothstep(.98,1.2,r)); c=mix(c,tripPal[3]*1.1,smoothstep(w,-w,abs(r-1.0)-.02)*.8);
      vec2 dn=vec2(-sin(0.),-1.)*.75; dn+=.25*vec2(sin(t*.4+rnd*9.),cos(t*.3+rnd*7.)); vec4 e=oEye(q*mix(1.22,1.05,br),dn,mix(.75,1.02,br)*(1.-.94*pow(max(0.,sin(t*.45+rnd*30.)),34.)),w*1.2,rnd*.5+row*.1); c=mix(c,e.rgb*1.05,e.a*smoothstep(.6,.25,w)); keepEye=1.; }`,
    LENS: `(-r/asp)*.030*sin(tripT*1.05)*sin(3.14159*min(length(r)*1.3,1.))`,
    actor: 'eyes',
  },
  // ------------------------------------------------------------------------------------------------ 3. carpets run like rivers
  market: {
    hue: ['#e5173f', '#ffb300', '#0fb39d', '#7a1fd6'], pal: ['#3d0a1e', '#e0263f', '#10a79b', '#ffe2a0', '#f7a600'], drift: ['lale', 'iznik'], journeys: [[[0, 2], [11, 1], [18, 2]], [[0, 2], [9, 0], [18, 1], [25, 2]]], drip: .30, top: .80, gone: [30, 110], pad: 5,
    SWAY: `{ vec2 A=tripAxis.xy; float al=dot(p.xz,A); q.xz+=vec2(-A.y,A.x)*on*2.6*sin(al*.085-tripT*.75)*smoothstep(-6.,2.,q.y); q.y+=on*(1.15*sin(al*.24-tripT*1.7)+.7*sin(al*.13+dot(p.xz,vec2(-A.y,A.x))*.2-tripT*1.1)); }`,
    TILE: `{ vec2 q=p; vec2 st=vec2(24.); vec2 c0=(floor(q*st)+.5)/st; vec2 m=abs(fract(c0*vec2(1.,1.)+vec2(0.,0.))-.5), m2=abs(fract(c0+.5)-.5); float d=m.x+m.y, d2=m2.x+m2.y; bool in_=d<.5; float k=(in_?d:d2)*2.*6.-t*.45, i=mod(floor(k+60.),6.);
      col=i<.5?tripPal[1]:i<1.5?tripPal[0]:i<2.5?tripPal[4]:i<3.5?tripPal[2]:i<4.5?tripPal[3]:tripPal[1]*.55; if(in_&&d<.10) col=tripPal[3]; if(!in_&&d2<.08) col=tripPal[2]; vec2 th=fract(q*st*vec2(2.,4.)); float weave=.74+.36*sin(th.x*3.14159)*sin(th.y*3.14159); col*=weave; relief=weave; }`,
    ILL: `{ vec2 A=tripAxis.xy; vec2 u=abs(N.y)>.2?vec2(dot(P.xz,vec2(-A.y,A.x)),dot(P.xz,A)):vec2(uv.x,uv.y*1.4); u/=s; u.x+=.38*sin(u.y*1.5-tripT*.8)+.16*sin(u.y*3.1+tripT*.5); float lane=floor(u.x*.75), x=fract(u.x*.75), sp=.45+.35*tripHash(vec3(lane,3.,s)); float v=u.y*1.3-tripT*sp*(mod(lane,2.)<.5?1.:-1.);
      float q=floor(x*14.)/14.+.0357, zz=abs(q-.5)*2.; float f=v*1.5+zz*1.1, i=floor(f), g=fract(f), wf=clamp(pw*3.,.01,.6); float cell=mod(i,4.); c=cell<.5?tripPal[1]:cell<1.5?tripRainbow(lane*.23+.35)*.9:cell<2.5?tripPal[0]*.7:tripRainbow(lane*.23+.10);
      c=mix(c,tripPal[3]*1.05,smoothstep(wf,-wf,abs(g-.5)-.07)*smoothstep(.6,.2,wf)); float ed=min(x,1.-x); c=mix(c,tripPal[4],smoothstep(.10+pw,.10-pw,ed)); c=mix(c,tripPal[0]*.25,smoothstep(.045+pw,.045-pw,ed)); float fold=sin(u.y*3.1-tripT*1.5+lane*2.); c*=.82+.30*fold; a_=.94; }`,
    SKY: `{ float N=8.; float bend=.32*sin(z.y*1.7-t*.55)+.13*sin(z.y*3.6+t*.4); float u=(z.x+bend)/OTAU*N, lane=mod(floor(u),N), x=fract(u), dirn=mod(lane,2.)*2.-1.; float v=z.y*2.1-dirn*t*(.16+.05*mod(lane,3.)), w=px2*N/OTAU*1.4; float q=(floor(x*16.)+.5)/16.; q=mix(q,x,smoothstep(.02,.08,w)); float zz=abs(q-.5)*2., f=v*1.7+zz*.95, i=floor(f), g=fract(f), wf=clamp(w*3.,.004,.6), cell=mod(i,4.);
      c=cell<.5?tripPal[1]:cell<1.5?tripRainbow(lane*.23+.3):cell<2.5?tripPal[0]*.8:tripRainbow(lane*.23+.05); c=mix(c,tripPal[3]*1.1,smoothstep(wf,-wf,abs(g-.5)-.07)); float dm=abs(fract(v*.85)-.5)*1.6+zz*.9; c=mix(c,tripPal[2]*1.05,smoothstep(wf*.7,-wf*.7,dm-.42)); c=mix(c,tripPal[0]*.4,smoothstep(wf*.7,-wf*.7,dm-.25)); c=mix(c,tripPal[4]*1.15,smoothstep(wf*.7,-wf*.7,dm-.12));
      float ed=min(x,1.-x); c=mix(c,tripPal[4]*1.1,smoothstep(.09+w,.09-w,ed)); c=mix(c,tripPal[0]*.15,smoothstep(.05+w,.05-w,ed)); c*=.72+.38*sin(z.y*3.6-dirn*t*.9+lane*1.9); }`,
    LENS: `vec2(.012*sin(r.y*8.-tripT*1.2),.007*sin(r.x*11.-tripT*1.7))`,
    actor: 'carpets',
  },
  // ------------------------------------------------------------------------------------------------ 4. the tower winds up, the bricks fly off as birds
  tower: {
    hue: ['#ffe11a', '#ff4f8e', '#2446ff', '#18cfd6'], pal: ['#101a5c', '#ffd21f', '#2a64ff', '#fff6d8', '#ff5b8a'], drift: ['bosphorus', 'sherbet'], journeys: [[[0, 2], [12, 1], [19, 2]], [[0, 2], [11, 3], [17, 1], [23, 2]]], drip: .20, gone: [48, 160], pad: 12,
    SWAY: `{ vec2 v=p.xz-tripAxis.zw; float R=length(v), hT=clamp(p.y-tripCat.y+10.,0.,26.); float a=near*M*smoothstep(.2,.8,tripL)*(.032*hT*smoothstep(60.,10.,R)*sin(tripT*.38)+.34*sin(tripT*.30-R*.035)*smoothstep(70.,25.,R)); float ca=cos(a), sa=sin(a); q.xz+=vec2(ca*v.x-sa*v.y,sa*v.x+ca*v.y)-v; q.y+=on*1.6*sin(atan(v.y,v.x)*2.+R*.12-tripT*1.1); }`,
    FOLD: `tw*=1.9; `, jsFold: e => { e.tw *= 1.9; },
    TILE: `{ float fl=.55+.35*sin(t*1.5+OTAU*p.y); vec2 g=vec2(p.x*2.,p.y*4.); float wing=abs(fract(g.x)-.5)*2., f=g.y+wing*fl*.9+.12*sin(wing*7.), i=mod(floor(f),2.), y=fract(f), w=aa*7.; col=i<.5?mix(tripPal[1],tripPal[3],y*.5):mix(tripPal[2],tripPal[0],y*.8); 
      float fe=abs(fract(wing*5.+.5)-.5); col=mix(col,tripPal[0]*.6,smoothstep(.10,.02,fe)*step(.35,wing)*smoothstep(.2,.8,y)*.7); float bd=length(vec2(wing*.9,(y-.48)*.55))-.17; col=mix(col,i<.5?tripPal[4]:tripPal[3],smoothstep(w,-w,bd)); col=mix(col,vec3(.01),smoothstep(w,-w,length(vec2(wing-.0,(y-.62)*.5))-.035)); col=mix(col,tripPal[0]*.35,smoothstep(.05+w,.05-w,min(y,1.-y))); relief=smoothstep(0.,.3,y); }`,
    ILL: `{ vec2 g=uv/s*vec2(1.25,2.5); float row=floor(g.y); g.x+=.5*mod(row,2.); vec2 id=floor(g), q=(g-id-.5)*vec2(1.6,.8); float rnd=tripHash(vec3(id,s)); vec2 cu=(id+.5-vec2(.5*mod(row,2.),0.))/vec2(1.25,2.5)*s; float wv=sin(cu.y/s*1.1+cu.x/s*.6-tripT*.75+rnd*1.2), up=smoothstep(.05,.95,wv);        // a wave lifts the bricks
      c=mix(tripPal[0]*.35,tripRainbow(.10*row-tripT*.05+.6)*.85,.5+.5*sin(uv.y/s*5.-tripT*1.3)); vec2 o=oRot(q-vec2(.10,.22)*up,up*(1.4*rnd-.7)); float wing=abs(o.x)/.75, y=o.y+(wing*(.30+.22*sin(tripT*3.2+rnd*20.)))*up-.10*up; float hh=mix(.36,.20*(1.15-wing),up), d=max(abs(y)-hh,abs(o.x)-mix(.76,.70,up)); float w=pw*1.6;
      vec3 b=mix(mix(tripPal[1],tripPal[4],rnd),tripRainbow(rnd*.4+row*.07),.55)*(.75+.5*up); b*=.85+.25*smoothstep(-.3,.3,y); c=mix(c,tripPal[0]*.12,smoothstep(w+.07,-w,d-.05)*.8); c=mix(c,b,smoothstep(w,-w,d)); a_=.94; }`,
    SKY: `{ float tw_=z.y*1.35+.35*sin(t*.16)*z.y; const float N=10.; float rows=(z.y-t*.10)*N/OTAU*1.7, row=floor(rows), y=fract(rows), u=(z.x+tw_)/OTAU*N+.5*mod(row,2.), id=floor(u), x=fract(u); float rnd=tripHash(vec3(mod(id,N),row,5.)), w=px2*N/OTAU*2.; float up=smoothstep(-.5,.9,sin(row*.55+t*.5+rnd*1.3)+.55*sin(z.x*2.+t*.2));
      vec3 bg=mix(tripPal[0]*.55,tripRainbow(z.y*.22-t*.03+.05*sin(z.x*4.))*.85,.5+.5*sin(z.y*2.6+z.x*3.-t*.4)); c=bg; vec2 q=vec2((x-.5)*1.7,(y-.5)); vec2 o=oRot(q,up*(1.2*rnd-.6)); float wing=abs(o.x)/.78, yy=o.y+wing*(.26+.24*sin(t*2.6+rnd*20.))*up-.10*up, hh=mix(.43,.17*(1.2-wing),up), d=max(abs(yy)-hh,abs(o.x)-mix(.81,.76,up));
      float bd=length(vec2(o.x*.9,o.y-.02)*vec2(1.,.8))-.13*up; d=min(d,mix(9.,bd,step(.05,up))); vec3 b=mix(tripPal[1],tripPal[4],step(.5,rnd)); b=mix(b,tripRainbow(rnd*.5+row*.06),.4)*(.7+.5*y); c=mix(c,tripPal[0]*.15,smoothstep(w+.05,-w,d-.045)*.85); c=mix(c,b*1.1,smoothstep(w,-w,d)); }`,
    LENS: `vec2(-r.y,r.x)/asp*.060*sin(tripT*.38)*smoothstep(.05,.7,length(r))`,
    actor: 'birds', jsSway: (p, o, k, T, A, qy) => { const x = p.x - A.z, z = p.z - A.w, R = Math.hypot(x, z), a = k * (0.032 * Math.min(26, Math.max(0, qy + 10)) * (1 - sm(10, 60, R)) * S(T * 0.38) + 0.34 * S(T * 0.30 - R * 0.035) * (1 - sm(25, 70, R))), c = Math.cos(a), n = Math.sin(a); o.x += c * x - n * z - x; o.z += n * x + c * z - z; },
  },
  // ------------------------------------------------------------------------------------------------ 5. the sea folds up into the sky
  harbour: {
    hue: ['#00d0c0', '#ff5a4a', '#2a5cff', '#ffc23a'], pal: ['#021c3a', '#0a9aa0', '#ff5f45', '#dff8ff', '#1f4fe0'], drift: ['lale', 'iznik'], top: .70, journeys: [[[0, 0], [12, 2], [22, 0]], [[0, 0], [9, 1], [17, 2], [26, 0]]], drip: .45, gone: [80, 230], pad: 5,
    SWAY: `{ float a=dot(p.xz,vec2(.071,.044)), b=dot(p.xz,vec2(-.038,.093)); q.y+=on*(1.5*sin(a*2.-tripT*1.05)+1.0*sin(b*2.6-tripT*1.3)); q.xz+=dir*on*1.2*cos(a*2.-tripT*1.05); }`,
    FOLD: `petal=(.86+.14*sin(az*2.+tripT*.10))*(1.-.30*smoothstep(.6,.98,side))*(2.2+.35*sin(tripT*.21)*M); `, jsFold: (e, T, M, side, az) => { e.petal = (0.86 + 0.14 * S(az * 2 + T * 0.10)) * (1 - 0.30 * sm(0.6, 0.98, side)) * (2.2 + 0.35 * S(T * 0.21) * M); },
    TILE: `{ vec2 g=vec2(p.x*3.,p.y*6.); float best=0.; vec3 cc=tripPal[0]; float w=aa*7.; relief=0.; for(int j=3;j>=0;j--){ float row=floor(g.y)-float(j)+1.; vec2 c0=vec2(floor(g.x-.5*mod(row,2.)+0.)+.5+.5*mod(row,2.),row); vec2 q=vec2(g.x-c0.x,(g.y-row)*.5+.0); float r=length(q)*2.; float cov=smoothstep(1.+w*2.,1.-w*2.,r); float k=r*4.-t*.40, i=mod(floor(k+40.),4.); vec3 b=i<.5?tripPal[1]:i<1.5?tripPal[2]*.8:i<2.5?tripPal[4]:tripPal[0]; b=mix(b,tripPal[3],smoothstep(.05+w,.05-w,abs(r-.95))); cc=mix(cc,b,cov); relief=mix(relief,1.-r*.7,cov); } col=cc; }`,
    ILL: `{ vec2 g=uv/s*vec2(1.,1.6), cu_=uv; c=tripPal[0]; for(int j=2;j>=0;j--){ float row=floor(g.y)+1.-float(j); float bob=.16*sin(tripT*1.1+row*1.7); float x=g.x+.5*mod(row,2.)+.30*sin(tripT*.45+row*.9); vec2 q=vec2(fract(x)-.5,(g.y-row-bob)*.72)*2.; float r=length(q), cov=smoothstep(1.06+pw*2.,1.06-pw*2.,r), k=r*3.6-tripT*.55, i=floor(k), f=fract(k), wf=clamp(pw*6.,.01,.7);
        vec3 b=mix(tripRainbow(i*.25+row*.07+.35*sin(cu_.x*.21+cu_.y*.17+tripT*.13)),tripPal[4]*.6,.12); b*=mix(1.,.45,smoothstep(.55,.1,f)); b=mix(b,tripPal[3]*.8,smoothstep(.10+wf,.10-wf,f)*smoothstep(.5,.2,wf)*.7); float cr=smoothstep(.07+pw*2.,.0,abs(r-.97-.035*sin(atan(q.y,q.x)*13.+tripT*2.))); b=mix(b,vec3(.95),cr*smoothstep(.35,.12,pw)); c=mix(c,b*(.62+.38*smoothstep(-.6,.6,q.y)),cov); } a_=.94; }`,
    SKY: `{ float roll=.55*sin(z.x*2.+t*.17)+.20*sin(z.x*5.-t*.31); float v=z.y*2.3+roll-t*.30, N=12.; c=mix(tripPal[0],tripPal[4]*.6,.5+.5*sin(z.y*1.3-t*.2)); for(int j=2;j>=0;j--){ float row=floor(v)+1.-float(j); float u=z.x/OTAU*N+.5*mod(row,2.); vec2 q=vec2(fract(u)-.5,(v-row)*.62)*2.; float r=length(q), w=px2*N/OTAU*2.2, cov=smoothstep(1.08+w,1.08-w,r); float k=r*4.2-t*.55, i=floor(k), f=fract(k), wf=clamp(w*4.5,.01,.7);
        vec3 b=mix(tripRainbow(i*.25+row*.06),tripPal[4],.2)*(.55+.5*r); b=mix(b,tripPal[3]*1.1,smoothstep(.16+wf,.16-wf,f)*smoothstep(.8,.3,wf)); float cr=smoothstep(.075+w,.03,abs(r-.98-.04*sin(atan(q.y,q.x)*15.+t*1.8))); b=mix(b,vec3(1.15),cr); c=mix(c,b,cov); }
      vec3 s=dir*3.; float ca=1.-abs(sin(s.x*3.+2.*sin(s.y*2.6+t*.5)+t*.3)*cos(s.z*3.1+2.*sin(s.x*2.2-t*.4))); c+=tripPal[1]*pow(ca,7.)*.8; }`,
    LENS: `vec2(.007*sin(r.y*13.+tripT*1.3),.012*sin(r.x*6.-tripT*1.1+2.*r.y))`,
    actor: 'fish',
  },
  // ------------------------------------------------------------------------------------------------ 6. every lamp is a flower
  night: {
    hue: ['#b026ff', '#2bff88', '#ff2a9d', '#2b3bff'], pal: ['#12062e', '#a43bff', '#ff2fa0', '#d8ffd0', '#3dff9a'], drift: ['catnip', 'lale'], journeys: [[[0, 2], [12, 1], [19, 2]], [[0, 1], [8, 2], [22, 0]]], drip: .55, gone: [30, 105], pad: 5,
    SWAY: `{ float a=sin(p.x*.11+tripT*.5)+sin(p.z*.13-tripT*.41); q.xz+=on*h*.16*vec2(sin(tripT*.55+p.z*.10),cos(tripT*.47+p.x*.09)); q.xz+=dir*on*h*.10*a; q.y+=on*.8*sin(tripT*.9+a*2.); }`,
    TILE: `{ vec2 g=p*2., id=floor(g); vec2 q=(g-id-.5)*2.; float sd=id.x+id.y*2., w=aa*4.; vec2 q2=(fract(g+.5)-.5)*2.; col=tripPal[0]*.75; vec3 f2=oFlower(q2*1.9,6.,.5+.4*sin(t*.6+2.),-t*.12); col=mix(col,tripPal[4]*.85,smoothstep(w*2.,-w*2.,f2.x)); col=mix(col,tripPal[0],smoothstep(w*2.,-w*2.,length(q2*1.9)-.2));
      for(int j=0;j<3;j++){ float fj=float(j); vec3 f=oFlower(q*(1.05+.42*fj),8.,.62+.38*sin(t*.7+sd*1.5-fj*.6),(fj*.39)+t*.10*(mod(fj,2.)*2.-1.)); vec3 b=j==0?tripPal[1]:j==1?tripPal[2]:tripPal[3]; b=mix(b*.35,b*1.1,smoothstep(.1,1.,f.y)); b=mix(b,tripPal[3],smoothstep(.10,.03,f.z)*.5); col=mix(col,b,smoothstep(w,-w,f.x)); col=mix(col,tripPal[3]*1.2,smoothstep(w,-w,abs(f.x)-.014)); } col=mix(col,tripPal[4]*1.2,smoothstep(w,-w,length(q)-.10)); relief=smoothstep(.9,.1,length(q)); }`,
    ILL: `{ float row=floor(uv.y/s*.75); vec2 g=vec2(uv.x/s*.75+.5*mod(row,2.),uv.y/s*.75), id=floor(g), q=(g-id-.5)*2.; float rnd=tripHash(vec3(id,s)), w=pw*1.5; vec2 cu=(id+.5-vec2(.5*mod(row,2.),0.))*s/.75; vec3 C=tripCellP(P,N,uv,cu); float op=.5+.5*sin(6.28318*(length(C-tripCat)*.045-tripBeat*.42)); op=.35+.65*op;
      c=tripPal[0]*.30+tripRainbow(rnd+.4)*.05; float st=length(q)*5.-tripT*.7-rnd*4.; c+=tripRainbow(rnd+.2)*.55*smoothstep(.18+w*4.,.0,abs(fract(st)-.5))*smoothstep(1.2,.3,length(q))*smoothstep(.4,.1,w);                                        // light trails run outwards
      for(int j=0;j<3;j++){ float fj=float(j); vec3 f=oFlower(q*(.98+.45*fj),j==1?5.:8.,clamp(op-.10*fj,0.,1.),rnd*6.+tripT*.16*(mod(fj,2.)*2.-1.)); vec3 b=tripRainbow(rnd*.5+fj*.24+f.y*.18-tripT*.03); b*=mix(.22,1.05,smoothstep(.05,.95,f.y)); c=mix(c,b,smoothstep(w,-w,f.x)); c=mix(c,mix(b,vec3(1.),.6)*1.2,smoothstep(w,-w,abs(f.x)-.016-w*.3)*smoothstep(.5,.2,w)); } c=mix(c,vec3(1.,.95,.6)*1.2,smoothstep(w,-w,length(q)-.09-.03*op)); a_=.95; }`,
    SKY: `{ const float N=7.; vec2 g=vec2(z.x/OTAU*N,(z.y-t*.10)*N/OTAU*1.05); float row=floor(g.y); g.x+=.5*mod(row,2.); vec2 id=floor(g), q=(g-id-.5)*2.; float rnd=tripHash(vec3(mod(id.x,N),row,8.)), w=px2*N/OTAU*2.1, op=.5+.5*sin(t*.55+row*1.1+rnd*2.); c=tripPal[0]*.30; float sp=z.x*4.+z.y*5.-t*.35; c+=tripRainbow(z.y*.25+t*.02)*.30*pow(.5+.5*sin(sp+sin(z.y*3.)),5.);
      vec3 sd=floor(dir*70.); float stt=step(.985,tripHash(sd)); c+=vec3(.8,.9,1.)*stt*smoothstep(.45,.1,length(fract(dir*70.)-.5))*(.5+.4*sin(t*1.1+sd.x)); 
      for(int j=0;j<4;j++){ float fj=float(j); vec3 f=oFlower(q*(.95+.36*fj),j==2?5.:9.,clamp(.30+.75*op-.08*fj,0.,1.),rnd*6.+t*.13*(mod(fj,2.)*2.-1.)); vec3 b=tripRainbow(rnd*.4+row*.12+fj*.21+f.y*.2-t*.02); b*=mix(.12,1.,smoothstep(.05,1.,f.y)); c=mix(c,b,smoothstep(w,-w,f.x)); c=mix(c,mix(b,vec3(1.),.6)*1.35,smoothstep(w*1.3,-w,abs(f.x)-.012)); } c=mix(c,vec3(1.3,1.2,.7),smoothstep(w,-w,length(q)-.09)); }`,
    LENS: `vec2(sin(r.y*9.+tripT*.9),cos(r.x*8.-tripT*.8))*.008`,
    actor: 'flowers',
  },
  // ------------------------------------------------------------------------------------------------ 7. inside a snowflake
  snow: {
    hue: ['#38b6ff', '#8a4dff', '#ff7ad9', '#19dcc0'], pal: ['#0e1f5c', '#2f8fe8', '#9a6bff', '#f4ffff', '#25c9b4'], drift: ['bosphorus', 'iznik'], journeys: [[[0, 2], [15, 3], [21, 2]], [[0, 2], [9, 1], [16, 2], [25, 3]]], drip: 0, top: .24, land: .35, gone: [30, 110], pad: 5,
    SWAY: `{ vec3 u=vec3(dot(p.xz,vec2(.052,.0)),dot(p.xz,vec2(-.026,.045)),dot(p.xz,vec2(-.026,-.045)))+tripT*.045; vec3 z=abs(fract(u)-.5)*4.-1.; q.y+=on*(1.3*z.x+.9*z.y-.9*z.z); q.xz+=on*1.7*(vec2(1.,0.)*z.y+vec2(-.5,.866)*z.z+vec2(-.5,-.866)*z.x)*smoothstep(-5.,2.,q.y); }`,           // facets instead of waves
    TILE: `{ vec2 g=p*2.; float w=aa*5.; vec2 qa=(fract(g)-.5)*2., qb=(fract(g+.5)-.5)*2.; float gr=.62+.38*sin(t*.33+floor(g.x)*2.+floor(g.y)*3.), gb=.62+.38*cos(t*.29+floor(g.x+.5)); float da=oIce(oRot(qa,.0),gr), db=oIce(oRot(qb*1.45,.5236),gb)/1.45; float d=min(da,db), hx=.5+.5*cos(min(length(qa),length(qb)*1.2)*26.-t*.9);
      col=mix(tripPal[4]*.55,tripPal[1],hx); col=mix(col,tripPal[2],.35*smoothstep(.0,.4,d)); col=mix(col,tripPal[0],smoothstep(.055+w,.055-w,d)); col=mix(col,tripPal[3]*1.12,smoothstep(w,-w,d-.012)); relief=smoothstep(.06,-.01,d); }`,
    ILL: `{ vec2 g=uv/s*.55; const vec2 H=vec2(1.,1.7320508); vec2 a=mod(g,H)-H*.5, b=mod(g+H*.5,H)-H*.5; vec2 q=dot(a,a)<dot(b,b)?a:b, id=g-q; float rnd=tripHash(vec3(floor(id*4.+.5),s)); float an=atan(q.y,q.x)+rnd*0., r=length(q), sg=OTAU/12.; float fa=abs(mod(an+tripT*.06*(rnd-.5),OTAU/6.)-OTAU/12.);        // two mirrors at thirty degrees
      vec2 k=r*vec2(cos(fa),sin(fa)); vec2 tu=oRot(k,tripT*.11+rnd*6.)*.62+vec2(tripT*.013,rnd); float lod=log2(max(pw*.55*.62*512.,1.)); vec4 m=textureLod(tripTuring,tu,lod); vec3 l=m.rgb; float rg=r*7.-tripT*.5; c=mix(l*1.25,tripRainbow(rnd*.4+r*.8-tripT*.04),.42)*(.72+.35*cos(rg*OTAU*.5)); c+=tripPal[3]*m.a*.35;
      float w=pw*.9, ic=oIce(q*1.9,.65+.35*sin(tripT*.35+rnd*9.))/1.9; c=mix(c,tripPal[0]*.5,smoothstep(.035+w,.02-w,ic)*smoothstep(.2,.06,w)); c=mix(c,vec3(1.05,1.12,1.2),smoothstep(w,-w,ic)*smoothstep(.2,.06,w)); a_=.94; }`,
    SKY: `{ float r=length(z)*0.+exp(z.y); float sg=OTAU/12.; float an=z.x+t*.02, fa=abs(mod(an,sg)-sg*.5); float ly=z.y-t*.085; vec2 k=vec2(fa*1.9,ly*1.9); vec2 u=vec2(abs(fract(k.x*.5+.25*sin(t*.07))*2.-1.),abs(fract(k.y*.35)*2.-1.)); vec2 tu=oRot(u,.4+.3*sin(t*.05))*.42; float lod=log2(max(px2*1.6*512.*.5,1.)); vec4 m=textureLod(tripTuring,tu,lod);
      c=mix(m.rgb*1.1,tripRainbow(ly*.16+fa*1.2-t*.015),.45)*(.62+.45*sin(ly*5.+cos(fa*24.)*1.2)); const float N=6.; float rw=floor(ly*N/OTAU*1.05); vec2 g=vec2(z.x/OTAU*N+.5*mod(rw,2.),ly*N/OTAU*1.05); vec2 id=floor(g), q=(g-id-.5)*2.; float rnd=tripHash(vec3(mod(id.x,N),rw,4.)), w=px2*N/OTAU*2.1; float ic=oIce(oRot(q*1.05,t*.10*(rnd-.5)*2.),.62+.38*sin(t*.4+rnd*9.));
      c=mix(c,tripPal[0]*.55,smoothstep(.13+w,.04-w,ic)*.8); c=mix(c,vec3(1.15,1.22,1.3),smoothstep(w,-w,ic)); c=mix(c,tripRainbow(rnd+.3)*1.1,smoothstep(w,-w,abs(ic-.055)-.010)); }`,
    LENS: `(vec2(abs(fract(r.y*2.1+tripT*.07)-.5),abs(fract(r.x*1.7-tripT*.06)-.5))-.25)*.045`,
    actor: 'flakes',
  },
  // ------------------------------------------------------------------------------------------------ 8. the line does a loop
  tram: {
    hue: ['#ff2438', '#ffd800', '#1ec8ff', '#ff4fd0'], pal: ['#1c0b3a', '#ff2d3f', '#ffd400', '#fff3d6', '#18c8ff'], drift: ['sherbet', 'bosphorus'], journeys: [[[0, 2], [15, 3], [21, 2]], [[0, 2], [10, 1], [17, 2], [25, 3]]], drip: .30, gone: [55, 190], pad: 6,
    SWAY: `{ vec2 A=tripAxis.xy; float al=dot(q.xz,A), aa_=abs(al); q.y+=near*M*smoothstep(.2,.8,tripL)*(1.9*sin(al*.115-tripT*1.25)+.018*aa_*sin(al*.05-tripT*.6)); q.xz+=vec2(-A.y,A.x)*on*1.2*sin(al*.09+tripT*.7); }`,
    FOLD: `{ float cr=abs(dir.x*tripAxis.y-dir.y*tripAxis.x); petal=2.4*cr*cr*(1.+.12*sin(tripT*.3)); tw=0.; } `, jsFold: (e, T, M, side, az, ax) => { const cr = Math.abs(e.dx * ax.y - e.dz * ax.x); e.petal = 2.4 * cr * cr * (1 + 0.12 * S(T * 0.3)); e.tw = 0; },
    // the whole street rolls over like a corkscrew
    POST: `{ vec2 A=tripAxis.xy, B=vec2(-A.y,A.x); float al=dot(o.xz,A), sd=dot(o.xz,B), a=far*M*near*sign(al)*(.020*max(abs(al)-9.,0.))*sin(tripT*.23+.4); a=clamp(a,-2.6,2.6); float c_=cos(a), s_=sin(a), y0=o.y-3.; o.xz+=B*(c_*sd-s_*y0-sd); o.y=s_*sd+c_*y0+3.; }`,
    jsPost: (o, e, T, M, ax) => { const al = o.x * ax.x + o.z * ax.y, sd = -o.x * ax.y + o.z * ax.x, a = Math.max(-2.6, Math.min(2.6, e.far * M * e.near * Math.sign(al) * 0.020 * Math.max(Math.abs(al) - 9, 0) * S(T * 0.23 + 0.4))), c = Math.cos(a), s = S(a), y = o.y - 3, k = c * sd - s * y - sd; o.x -= ax.y * k; o.z += ax.x * k; o.y = s * sd + c * y + 3; },
    TILE: `{ vec2 q=(p-.5)*2.; float r=max(abs(q.x),abs(q.y)); r=mix(r,length(q),.35); float lr=log(max(r,.02))*2.2-t*.35, i=mod(floor(lr)+40.,4.), y=fract(lr), w=clamp(aa*5./max(r,.02),.0,.4); col=i<.5?tripPal[1]:i<1.5?tripPal[0]:i<2.5?tripPal[2]:tripPal[4]; col*=.65+.5*y; col=mix(col,tripPal[3]*1.1,smoothstep(.07+w,.07-w,abs(y-.5))*.9); vec2 rl=abs(abs(q)-.34); float rail=min(rl.x,rl.y); float edge=smoothstep(.93,1.,r); col=mix(col,tripPal[0]*.6,edge); relief=y; }`,
    ILL: `{ vec2 A=tripAxis.xy; vec3 o=P-tripCat; float al=dot(o.xz,A), sd=dot(o.xz,vec2(-A.y,A.x)); float an=atan(o.y-1.5,sd); float sc=1./s; float f=al*sc*.75+an*OTAU*.1592*1.-tripT*.40, i=floor(f), g=fract(f), wf=clamp(fwidth(al)*sc*1.0+pw*.4,.004,.6); if(wf>.5) wf=.5;          // rings that run down the street and wind as they go
      vec3 a=tripRainbow(i*.25), b=tripRainbow(i*.25+.12); c=mix(b,a,g)*(.45+.75*g); float hole=smoothstep(wf,-wf,abs(g-.12)-.11); c=mix(c,tripPal[0]*.22,hole*smoothstep(.55,.25,wf)); float sl=(an/OTAU+.5)*18.; vec2 e=vec2(abs(fract(sl)-.5),g); float lamp=smoothstep(.30,.18,length(vec2(e.x*1.1,(g-.12)*2.2))); c+=mix(tripPal[2],vec3(1.),.4)*lamp*smoothstep(.45,.15,wf)*.55; a_=.93; }`,
    SKY: `{ float an=z.x+.55*sin(z.y*.7-t*.22)+z.y*.35*sin(t*.09); float f=z.y*2.0-t*.36, i=floor(f), g=fract(f), w=px2*2.2; float hue=i*.17; c=mix(tripRainbow(hue+.1),tripRainbow(hue),g)*(.30+.62*g); c=mix(c,tripPal[0]*.35,smoothstep(w,-w,abs(g-.14)-.13)); const float N=20.; float x=(fract(an/OTAU*N)-.5)*OTAU/N/2.; float b=length(vec2(x*2.6,(g-.14)*.5)); c+=mix(tripPal[2],vec3(1.),.5)*.8*smoothstep(.10+w,.05,b);
      for(int j=0;j<3;j++){ float fj=float(j); float cen=fj*OTAU/3.+.9*sin(z.y*.9-t*.30+fj*1.9); float dd=abs(mod(an-cen+OTAU*.5,OTAU)-OTAU*.5); float sl=smoothstep(w*2.,-w*2.,dd-.27)*smoothstep(.16+w*3.,.16-w*3.,abs(fract(z.y*5.-t*.6)-.5)); c=mix(c,tripPal[0]*.25,smoothstep(.36,.20,dd)*.75); c=mix(c,tripPal[1]*.75,sl*.9); c=mix(c,vec3(1.,.95,.85),smoothstep(w,-w,abs(dd-.17)-.022)); } }`,
    LENS: `vec2(.010*sin(r.y*6.-tripT*1.4),.016*sin(r.y*5.+tripT*1.2)*smoothstep(-.4,.4,r.y)+.004*sin(r.x*14.+tripT))`,
    actor: 'hoops',
  },
  // ------------------------------------------------------------------------------------------------ 9. everything is full of air
  balloons: {
    hue: ['#ff6a2e', '#ff3f96', '#2fb8ff', '#ffd21f'], pal: ['#2a1770', '#ff6a3c', '#2ab0f0', '#ffe0b0', '#ff3f96'], drift: ['sherbet', 'lale'], journeys: [[[0, 1], [9, 2], [20, 1]], [[0, 2], [10, 0], [19, 1], [27, 2]]], drip: .20, top: .24, gone: [44, 150], pad: 8,
    SWAY: `{ float a=dot(p.xz,vec2(.047,.031)), b=dot(p.xz,vec2(-.029,.052)); float lung=.5+.5*sin(tripT*.95); q.y+=on*(2.6*lung*(.5+.5*sin(a*2.))*(.5+.5*sin(b*2.+1.))*1.6-.8+h*.16*sin(tripT*.95+a)); q.xz+=on*1.3*vec2(cos(a*2.),cos(b*2.+1.))*lung; }`,
    TILE: `{ vec2 g=p*2.; g.y+=.5*mod(floor(g.x),2.); vec2 id=floor(g), q=(g-id-.5)*2.; q.y+=.06*sin(t*.9+id.x*2.+id.y); float w=aa*4., br=1.+.07*sin(t*1.1+id.x*3.+id.y*2.); col=mix(tripPal[2]*.75,tripPal[3],smoothstep(-1.,1.,q.y+.25*sin(OTAU*g.x+t*.3))); q/=br; float body=tripCatHead(q*1.12-vec2(0.,.12))/1.12; body=min(body,max(abs(q.x)-.13,abs(q.y+.80)-.10));
      float x=q.x/sqrt(max(.05,1.-min(q.y*q.y*.9,.94))); float k=x*3.6+.0, i=mod(floor(k+20.),4.); vec3 b=i<.5?tripPal[4]:i<1.5?tripPal[3]:i<2.5?tripPal[1]:tripPal[2]; b*=.62+.5*sqrt(max(0.,1.-min(x*x,1.))); b+=.25*smoothstep(.22,.0,length(q-vec2(-.25,.25))); col=mix(col,tripPal[0]*.7,smoothstep(.05+w,.05-w,body)); col=mix(col,b,smoothstep(w,-w,body)); relief=smoothstep(.0,-.4,body); }`,
    ILL: `{ vec2 g=uv/s*vec2(.85,.62); float cx=floor(g.x); g.y+=.5*mod(cx,2.)-tripT*.10*(1.+.4*sin(cx*2.4)); vec2 id=floor(g), q=(g-id-.5)*2.; float rnd=tripHash(vec3(id.x,mod(id.y,64.),s)), br=.90+.13*sin(6.28318*(tripBeat*.5+rnd)); c=mix(tripRainbow(uv.y/s*.10-tripT*.03+.5)*.75,tripPal[3]*.9,.5+.5*sin(uv.y/s*4.+2.*sin(uv.x/s*2.+tripT*.5)-tripT*.8)); float w=pw*1.5;                       // balloons climb the walls
      vec2 b=q/vec2(.80,.80)/br; b.y-=.10; float d=tripCatHead(b)*.8; float x=b.x/sqrt(max(.06,1.-min(b.y*b.y,.94))); vec3 gore=tripRainbow(floor(x*3.5+20.)*.25+rnd); gore*=.50+.62*sqrt(max(0.,1.-min(x*x,1.))); gore+=.30*smoothstep(.30,.05,length(b-vec2(-.28,.30))); float bk=max(abs(q.x)-.10,abs(q.y+.86)-.08); float ro=max(abs(abs(q.x)-.16*(-q.y))-.012-w*.3,max(q.y+.45,-.82-q.y));
      c=mix(c,tripPal[0]*.4,smoothstep(w,-w,min(bk,ro))*smoothstep(.3,.1,w)); c=mix(c,tripPal[0]*.45,smoothstep(.05+w,.05-w,d)); c=mix(c,gore,smoothstep(w,-w,d)); if(w<.16){ vec4 f=tripCatFace(b,w,gore,tripRainbow(rnd+.5),pow(max(0.,sin(tripT*.6+rnd*30.)),30.)); c=mix(c,f.rgb,f.a*smoothstep(.16,.07,w)*.85); } a_=.94; }`,
    SKY: `{ float el=dir.y; c=mix(tripPal[4]*.9,tripPal[2]*.95,smoothstep(-.1,.75,el+.12*sin(z.x*2.+t*.2))); c=mix(c,tripPal[3]*1.05,smoothstep(.45,.75,.5+.5*sin(el*11.+2.2*sin(z.x*2.+t*.25)-t*.35))*.55); for(int L_=0;L_<2;L_++){ float N=L_==0?9.:5.; vec2 g=vec2(z.x/OTAU*N,(z.y+t*(L_==0?.05:.09))*N/OTAU*.92); float cx=mod(floor(g.x),N); g.y+=.5*mod(cx,2.)+.05*sin(t*.6+cx*2.); vec2 id=vec2(cx,floor(g.y)), q=(fract(g)-.5)*2.; float rnd=tripHash(vec3(id,float(L_)+3.)); if(L_==1&&rnd<.35) continue; float w=px2*N/OTAU*2.2, br=(L_==0?.72:.84)*(1.+.10*sin(t*1.0+rnd*9.));
        q.x+=.05*sin(t*.7+rnd*6.+q.y*2.); vec2 b=-q/br; b.y-=.12; float d=tripCatHead(b)*br; float x=b.x/sqrt(max(.06,1.-min(b.y*b.y,.94))); vec3 go=tripRainbow(floor(x*4.+20.)*.25+rnd); go*=.45+.62*sqrt(max(0.,1.-min(x*x,1.))); go+=.32*smoothstep(.30,.05,length(b-vec2(-.28,.30))); c=mix(c,tripPal[0]*.6,smoothstep(.045+w,.045-w,d)); vec4 f=tripCatFace(b,w/br,go,tripPal[0]*.5,pow(max(0.,sin(t*.5+rnd*30.)),30.)); c=mix(c,L_==0?go:mix(go,f.rgb,.9),smoothstep(w,-w,d)); } }`,
    LENS: `(-r/asp)*.034*sin(tripT*.95)*exp(-3.*dot(r-vec2(.35*sin(tripT*.2),.18),r-vec2(.35*sin(tripT*.2),.18)))+vec2(0.,.005*sin(r.x*7.+tripT))`,
    actor: 'jelly',
  },
};
export const HUES = Object.fromEntries(Object.entries(WORLDS).map(([k, w]) => [k, w.hue]));

// what tripRainbow becomes in a world: mostly its four colours, a little of the whole rainbow so that it never looks tinted
const hueCode = w => `{ float y=fract(x)*4.; int i=int(y); const vec3 K[4]=vec3[4](${w.hue.map(lin).join()}); vec3 h=mix(K[i],K[(i+1)&3],smoothstep(.12,.88,fract(y))); c=mix(c,h,.80); }`;
const PALE = { endless: .27, bigred: .32 };   // levels without a world of their own whose sun would burn the quiet floor to white
export function forWorld(id) {
  const w = WORLDS[id], cut = /\/\*@([A-Z]+)\*\//g; if (!w) return PALE[id] ? s => s.replace('#define TRIP_LAND .60', `#define TRIP_LAND ${PALE[id].toFixed(2)}`) : s => s;
  const slots = { KIT, HUE: hueCode(w), SWAY: w.SWAY, FOLD: w.FOLD || '', POST: w.POST || '', TILE: w.TILE, LENS: `uv+=wv*(${w.LENS});` };
  slots.ILL = w.ILL; slots.SKY = w.SKY; slots.DEF = `#define TRIP_OWN 1\n#define TRIP_GONE0 ${w.gone[0].toFixed(1)}\n#define TRIP_GONE1 ${w.gone[1].toFixed(1)}\n#define TRIP_DRIP ${w.drip.toFixed(3)}\n#define TRIP_TOP ${(w.top || 1).toFixed(2)}\n#define TRIP_LAND ${(w.land || .6).toFixed(2)}\n`;
  return s => s.replace(cut, (m, n) => slots[n] ?? m);
}
