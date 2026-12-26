// The skies of the trip. tripSkyAll(dir,t) blends four of them by tripScene: the mandala (sky.js), a log-polar tunnel of cat heads,
// a rotating-snakes op-art sky, and a hyperbolic {8,3} tiling. All of them share the feline eye as their vanishing point.
// Coordinates: rho = log(tan(th/2)) and the azimuth around the sun are a conformal (Mercator) map of the whole sphere, so nothing
// degenerates except the eye itself and its antipode, which becomes the far end of the tunnel.
export const skyScenes = () => /* glsl */`
#ifndef TRIP_SKYALL
#define TRIP_SKYALL
#define SK_TAU 6.2831853
vec2 skMul(vec2 a, vec2 b){ return vec2(a.x*b.x-a.y*b.y, a.x*b.y+a.y*b.x); }
float skLine(float d, float w, float px){ return smoothstep(px,-px,abs(d)-w)*min(1.,2.*w/max(px,1e-5)); }

// ---- y: tunnel. Heads sit on a spiral lattice (N,K) in log-polar space, stay upright, and swell as the beat runs outwards through them
void skHeads(inout vec3 col, vec2 z, float px, float N, float K, float beat, float t, bool front){
  float L2=N*N+K*K; vec2 q=vec2(N*z.x-K*z.y, K*z.x+N*z.y)/SK_TAU, i0=floor(q-.5); float cpx=px*sqrt(L2)/SK_TAU;
  float dm=9., pm=0., sm=1., hm=0.; vec2 pb=vec2(0.);
  for(int k=0;k<4;k++){ vec2 id=i0+vec2(k&1,k>>1)+.5; if(front && mod(floor(id.x)+floor(id.y),2.)>.5) continue;
    vec2 l=q-id, o=vec2(N*l.x+K*l.y, N*l.y-K*l.x)/sqrt(L2); vec2 c=vec2(N*id.x+K*id.y, N*id.y-K*id.x)*SK_TAU/L2;    // o: offset along (az,rho); c: centre
    float pu=.5+.5*cos(SK_TAU*(c.y*.42-beat*.5)); pu*=pu; float s=front?mix(.34,.52,pu):mix(.25,.46,pu);
    float a=c.x+.16*sin(t*1.1+c.y*3.); vec2 p=vec2(cos(a)*o.y-sin(a)*o.x, cos(a)*o.x+sin(a)*o.y)/s;
    float d=tripCatHead(p)*s; if(d<dm){ dm=d; pb=p; sm=s; pm=pu; hm=c.y*.23+c.x/SK_TAU; } }
  if(dm>8.) return;
  float w=cpx*1.2, hue=hm-t*.11;
  if(!front){                                                       // echoes: the outline repeats outwards, bands run away from the heads
    float f=dm*5.2-beat*.55+z.y*.25, fw=cpx*5.2, tri=abs(fract(f)-.5)*2., b=mix(smoothstep(.42-fw*2.-.04,.42+fw*2.+.04,tri),.55,smoothstep(.35,.9,fw));
    vec3 ra=tripRainbow(floor(f)*.13+hue); vec3 a=mix(ra,tripPal[2],.25)*1.1, k=mix(tripPal[0]*.35,tripRainbow(hue+.5)*.10,.4);
    col=mix(k,a,b*exp(-max(dm,0.)*1.6)); col+=tripPal[3]*.5*exp(-max(dm,0.)*26.)*(.4+pm);
  } else { float e=exp(-max(dm,0.)*9.)*(.55+.45*cos(dm*30.-beat*SK_TAU*.6)); col=mix(col,tripRainbow(hue+dm*2.)*1.2,e*.75*smoothstep(.5,.1,dm)); }
  if(dm<w*2.){ float in_=clamp(-dm/(.62*sm),0.,1.); vec3 fur=tripRainbow(hue+.10*pb.y+in_*.35-beat*.12); fur=mix(fur,mix(tripPal[4],tripPal[1],in_),.22)*(.42+.75*pow(in_,.7)+.35*pm);
    float ec=abs(fract(in_*4.-beat*.5)-.5)*2.; fur*=.80+.35*smoothstep(.3,.7,ec)*smoothstep(.2,.05,w/sm);
    vec4 f=tripCatFace(pb,w/sm,fur,mix(tripPal[0]*.3,tripRainbow(hue+.5)*.7,.35),pow(max(0.,sin(t*.7+hm*40.)),30.));
    f.rgb+=vec3(.55)*smoothstep(.34,.0,length((pb-vec2(-.18,.24))*vec2(1.,2.2)))*(1.-.4*in_);               // inflated, glossy
    col=mix(col,f.rgb,f.a); col=mix(col,mix(tripPal[3],vec3(1.),.4)*1.35,skLine(dm,.010+.008*pm,w)); }
}
vec3 skTunnel(vec2 z, float px, float t){
  float fold=.10*sin(z.x*2.+t*.9)+.05*sin(z.x*4.-t*.7+z.y*1.5); vec2 q=vec2(z.x+.09*sin(z.y*1.6-t*.6), z.y+fold);
  vec3 c=vec3(0.); skHeads(c,vec2(q.x,q.y-t*.20),px,11.,4.,tripBeat,t,false);
  c*=.62+.38*sin(z.y*2.4-t*1.1+z.x*2.);                                                                     // ribs of the tunnel
  skHeads(c,vec2(q.x-t*.05,q.y-t*.38),px,6.,-2.,tripBeat,t,true); return c; }

// ---- z: rotating snakes. Steps run black, dark, white, light around each ring: the order that makes still pictures turn. These also turn.
vec3 skSnakes(vec2 z, float px, float t){
  const float N=9.; float hz=.8660254; z.y+=.16*sin(z.x*2.+t*.55)+.10*sin(z.y*2.3-t*.8); z.x+=.10*sin(z.y*2.6+t*.7);
  vec2 q=vec2(z.x,z.y-t*.13)*N/SK_TAU; float cpx=px*N/SK_TAU; q.y/=hz; float d1=9.,d2=9.; vec2 l=vec2(0.), idb=vec2(0.);
  float r0=floor(q.y-.5); for(int j=0;j<3;j++){ float row=r0+float(j); float x=q.x-.5*mod(row,2.), i=floor(x+.5); vec2 o=vec2(x-i,(q.y-row)*hz); float d=dot(o,o); if(d<d1){ d2=d1; d1=d; l=o; idb=vec2(i+.5*mod(row,2.),row); } else if(d<d2) d2=d; 
    float i2=i+(x>i?1.:-1.); vec2 o2=vec2(x-i2,o.y); d=dot(o2,o2); if(d<d2) d2=d; }
  float r=sqrt(d1), az0=idb.x/N, bre=sin(SK_TAU*(az0*2.+idb.y*.19-t*.21)); float R=pow(r/.60,1.+.42*bre);                                   // Vasarely: each disc swells and sinks
  float lr=log(max(R,1e-4))*3.1, ring=floor(lr), y=fract(lr), wr=cpx/max(r,1e-3)*3.1*1.3, s=mod(ring+idb.y,2.)*2.-1.;
  float an=atan(l.y,l.x); const float M=18.; float ph=(an/SK_TAU+s*t*.045)*M+.5*mod(ring,2.); ph*=s; float bow=(y-.5)*(y-.5); ph+=.85*bow;
  float f=fract(ph), wf=cpx/max(r,1e-3)/SK_TAU*M*1.2+.004, hue=az0+idb.y*.13+t*.04+ring*.09;
  vec3 dk=mix(tripPal[0]*.55,tripRainbow(hue+.55)*.30,.6), li=mix(tripRainbow(hue)*1.0,tripPal[mod(ring,2.)<.5?4:2],.35), wh=mix(tripPal[3],vec3(1.),.3)*1.35, bk=vec3(.006,.004,.012);
  float a1=smoothstep(.22-wf,.22+wf,f), a2=smoothstep(.47-wf,.47+wf,f), a3=smoothstep(.72-wf,.72+wf,f), a0=smoothstep(1.-wf,1.,f); 
  vec3 c=mix(mix(mix(mix(bk,dk,a1),wh,a2),li,a3),bk,a0*.5); vec3 avg=(bk*.22+dk*.25+wh*.25+li*.28); c=mix(c,avg,smoothstep(.12,.42,wf));
  c=mix(c,bk,skLine(min(y,1.-y),.035,wr)*(1.-smoothstep(.2,.6,wr)));
  c*=mix(1.,.55+.75*smoothstep(-.9,.9,(l.y*.8-l.x*.5)/.55),.55+.35*bre);                                       // shaded like a ball
  float rc=.205+.045*bre; if(r<rc+cpx*2.){ float a=az0*SK_TAU+.25*sin(t*.9+idb.y); vec2 p=vec2(cos(a)*l.y-sin(a)*l.x,cos(a)*l.x+sin(a)*l.y)/(rc*.80); float w=cpx/(rc*.8)*1.2;
    vec3 g=mix(tripRainbow(hue+.5+R)*.55,tripPal[0],.35); vec4 fa=tripCatFace(p,w,mix(tripRainbow(hue+.12*p.y-t*.08),tripPal[3],.12)*1.15,bk+tripPal[0]*.35,pow(max(0.,sin(t*.6+idb.y*7.+az0*40.)),30.));
    g=mix(g,wh,skLine(tripCatHead(p)-.10-.05*sin(t*2.+idb.y),.022,w)); g=mix(g,fa.rgb,fa.a); c=mix(c,g,smoothstep(cpx,-cpx,r-rc)); c=mix(c,wh,skLine(r-rc,.008,cpx)); }
  float ed=sqrt(d2)-r; c=mix(c,bk,smoothstep(.035+cpx,.035-cpx,ed)); return c*.95; }

// ---- w: hyperspace. {8,3} tiling of the hyperbolic plane; M(z)=(az+b)/(b*z+a*) is tracked through the reflections, so every tile knows its own upright
vec3 skHyper(float th, float az, float px, float t){
  const float RHO=.364566, R=1.553776, RR=1.414220, LEN=3.05428;                                          // inradius, mirror circle, translation that maps the tiling to itself
  float sc=.92, k=tan(min(th,3.12)*.5)/sc, pz=px*.5/(cos(th*.5)*cos(th*.5)+1e-4)/sc; float side=1.; if(k>1.){ pz/=k*k; k=1./k; side=-1.; }
  float ro=az+side*t*.07; vec2 z=min(k,.9995)*vec2(cos(ro),sin(ro)); float z2=1.-dot(z,z);
  float s1=mod(t*.36,LEN)-.5*LEN, ta=tanh(s1*.5); vec2 a=vec2(1.,0.), b=vec2(ta,0.); a*=inversesqrt(1.-ta*ta); b*=inversesqrt(1.-ta*ta);
  vec2 w=skMul(skMul(a,z)+b, vec2(1.,-1.)*(skMul(vec2(b.x,-b.y),z)+vec2(a.x,-a.y))); { vec2 dn=skMul(vec2(b.x,-b.y),z)+vec2(a.x,-a.y); w/=dot(dn,dn); }
  float fl=1., g=0., n=0.; vec2 C=vec2(R,0.);
  for(int i=0;i<14;i++){ g=floor(atan(w.y,w.x)/.78539816+.5)*.78539816; C=R*vec2(cos(g),sin(g)); vec2 v=w-C; float d=dot(v,v); if(d>=RR) break;
    w=C+v*RR/d; vec2 A=vec2(-C.y,C.x), B=vec2(0.,-1.); vec2 na=skMul(A,vec2(a.x,-a.y))+skMul(B,b), nb=skMul(A,vec2(b.x,-b.y))+skMul(B,a); a=na/1.189207; b=nb/1.189207; fl=-fl; n+=1.; }
  float fw=pz*(1.-dot(w,w))/max(z2,1e-5)*1.2, r=length(w), an=atan(w.y,w.x);
  vec2 c0=-skMul(b,vec2(a.x,-a.y))/dot(a,a); float far=length(c0), hue=.50*far+.16*sin(ro+t*.2)-t*.09;       // smooth over the plane: no colour ever jumps
  vec2 ua=normalize(a); ua=skMul(ua,ua); vec2 p=skMul(w,vec2(ua.x,-ua.y)); p.y*=fl; { float cr=cos(-ro+az), sr=sin(-ro+az); p=vec2(cr*p.x-sr*p.y,sr*p.x+cr*p.y); }
  float ed=length(w-C)-1.189207, ga=an-g; float br=sin(t*1.5-far*5.), hs=.45*k+.2*sin(ro*2.+t*.3)-t*.16;     // hs: colour of the net, the same from every side
  // chrysanthemum: four crowns of petals, each turning against the next
  vec3 c=mix(tripPal[0]*.30,tripRainbow(hue+.5)*.22,.5);
  for(int j=0;j<4;j++){ float fj=float(j), ro_=.395-fj*.062+.012*br, m=j<2?16.:8., tw=(mod(fj,2.)*2.-1.)*t*.16*fl, x=abs(fract((an+tw)/SK_TAU*m+.5*mod(fj,2.))-.5)*2.;
    float pe=r-ro_*(1.-.20*pow(x,2.2)), wj=fw; float cover=smoothstep(wj,-wj,pe); vec3 h=tripRainbow(hue+fj*.17+r*1.6-t*.12); h=mix(h,j==1?tripPal[2]:j==2?tripPal[4]:tripPal[1],.30);
    float vein=.62+.38*cos(x*3.14159), sh=smoothstep(-.10,0.,pe); vec3 q=h*(.30+.85*vein*mix(1.,.45,sh))+tripPal[3]*.35*pow(1.-x,6.)*(1.-sh);
    q=mix(q,mix(tripPal[3],vec3(1.,.8,.45),.5)*1.35,skLine(pe,.0022,wj)); c=mix(c,q,cover); }
  { float m=24., x=(fract((an-t*.12)/SK_TAU*m)-.5)*SK_TAU/m*r; float dd=length(vec2(x,r-.178-.006*br))-.0105; vec3 je=tripRainbow(hue+floor(m*.5)*.04+.3)*1.5; c=mix(c,vec3(.01),smoothstep(fw,-fw,dd-.004)); c=mix(c,je+vec3(.8)*smoothstep(.006,.0,length(vec2(x+.003,r-.182))),smoothstep(fw,-fw,dd)); }  // a string of beads
  { float dr=.158+.010*br; float q=smoothstep(fw,-fw,r-dr); vec3 bg=mix(tripPal[0]*.35,tripRainbow(hue+.55+r*5.-t*.3)*.75,.5+.5*cos(r*160.-t*5.)*smoothstep(.02,.004,fw)); c=mix(c,bg,q);
    float s=.146+.010*br; vec4 f=tripCatFace(p/s,fw/s,mix(tripRainbow(hue+.08+p.y*1.4),tripPal[4],.18)*(1.15),mix(tripPal[0]*.25,vec3(.01),.5),pow(max(0.,sin(t*.8+far*30.)),30.)); c=mix(c,f.rgb+.25*vec3(1.,.9,.8)*smoothstep(.05,.0,length(p-vec2(-.03,.045)))*f.a,f.a);
    c=mix(c,vec3(1.35,1.05,.6),skLine(r-dr,.0025,fw)); }
  // straps along the edges and a jewel where three tiles meet
  c=mix(c,vec3(.008,.004,.016),smoothstep(.017+fw,.017-fw,ed)); c=mix(c,tripRainbow(hs+.33)*1.45+.10,skLine(ed-.007,.0042,fw));
  { float vd=length(vec2(cos(abs(ga)),sin(abs(ga)))*r-.405616*vec2(.9238795,.3826834)); vec3 je=tripRainbow(hs+.8-vd*11.)*1.3; c=mix(c,vec3(.01),smoothstep(fw,-fw,vd-.046)); c=mix(c,je,smoothstep(fw,-fw,vd-.041)); c=mix(c,vec3(1.5,1.35,1.1),smoothstep(fw,-fw,vd-.012-.003*sin(t*1.5))); }
  // where the tiles become smaller than a pixel lies the rim of the world: pure light
  vec3 rim=mix(tripRainbow(az/SK_TAU+t*.12),tripPal[3],.35)*1.15; c=mix(c,rim,smoothstep(.05,.24,fw)); c+=rim*.5*exp(-(1.-k)*16.);
  return c*1.05; }

#ifdef TRIP_OWN
uniform highp sampler2D tripTuring;
// the level's own sky, with the tunnel of heads and hyperspace breaking through it
vec3 tripSkyAll(vec3 dir, float t){
  vec3 S=normalize(tripSun), e1=normalize(cross(S,vec3(0,1,0))), e2=cross(e1,S); float th=acos(clamp(dot(dir,S),-.99999,.99999)), az=atan(dot(dir,e2),dot(dir,e1));
  float px=max(length(fwidth(dir))*.75,4e-4), sn=max(sin(th),1e-3), px2=min(px/sn,2.), keepEye=0.; vec2 z=vec2(az,log(tan(th*.5)));
  vec4 W=max(tripScene,0.); float n=tripNoise(dir*2.6+vec3(0.,t*.05,0.))*.7+tripNoise(dir*9.-t*.08)*.3; n=clamp((n-.18)/.64,0.,1.);
  vec2 T=vec2(W.y/max(W.x+W.y+W.z,1e-4), W.w)*1.24-.12-n, m=smoothstep(-.05,.05,T), e=T/.035; m*=step(vec2(.01),W.yw); vec2 fr=exp(-e*e)*step(vec2(.01),W.yw)*step(vec2(.004),1.-W.yw);
  vec3 c=vec3(0.); if((1.-m.x)*(1.-m.y)>.002){ /*@SKY*/ } float far_=smoothstep(.55,.9,max(px2,.0)*1.2); c=mix(c,mix(tripPal[1],tripPal[3],.4),far_);
  if(m.x*(1.-m.y)>.002) c=mix(c,skTunnel(z,px2,t),m.x); if(m.y>.002) c=mix(c,skHyper(th,az,px,t),m.y);
  c+=mix(tripPal[4],tripPal[3],.4)*(fr.x*(1.-m.y)+fr.y)*.9;
  float eye=smoothstep(.375,.365,th+.012*cos(az*16.))*keepEye; if(eye>0.) c=mix(c,tripSky(dir,t),eye); return max(c,0.); }
#else
vec3 tripSkyAll(vec3 dir, float t){
  vec3 S=normalize(tripSun), e1=normalize(cross(S,vec3(0,1,0))), e2=cross(e1,S); float th=acos(clamp(dot(dir,S),-.99999,.99999)), az=atan(dot(dir,e2),dot(dir,e1));
  float px=max(length(fwidth(dir))*.75,4e-4), sn=max(sin(th),1e-3), lpx=min(px/sn,2.); vec2 lp=vec2(az,log(tan(th*.5)));
  vec4 W=max(tripScene,0.); float n=tripNoise(dir*2.6+vec3(0.,t*.05,0.))*.7+tripNoise(dir*9.-t*.08)*.3; n=clamp((n-.18)/.64,0.,1.);     // scenes flood in through a noisy front
  vec3 T=vec3(W.y/max(W.x+W.y,1e-4), W.z/max(W.x+W.y+W.z,1e-4), W.w/max(W.x+W.y+W.z+W.w,1e-4))*1.24-.12-n, m=smoothstep(-.05,.05,T), e=T/.035;
  m*=step(vec3(.01),W.yzw); vec3 fr=exp(-e*e)*step(vec3(.01),W.yzw)*step(vec3(.004),1.-W.yzw/max(W.x+W.y+W.z+W.w,1e-4));
  float eye=smoothstep(.375,.365,th+.012*cos(az*16.)); vec3 c=vec3(0.);
  if((1.-m.x)*(1.-m.y)*(1.-m.z)>.002 || eye>0.) c=tripSky(dir,t); vec3 c0=c;
  if(m.x*(1.-m.y)*(1.-m.z)>.002) c=mix(c,skTunnel(lp,lpx,t),m.x);
  if(m.y*(1.-m.z)>.002) c=mix(c,skSnakes(lp,lpx,t),m.y);
  if(m.z>.002) c=mix(c,skHyper(th,az,px,t),m.z);
  c+=mix(tripPal[4],tripPal[3],.4)*(fr.x*(1.-m.y)*(1.-m.z)+fr.y*(1.-m.z)+fr.z)*.9; float any=max(m.x,max(m.y,m.z));
  c*=mix(1.,1.-.65*exp(-max(th-.37,0.)*14.),any); c=mix(c,c0,eye*any); return c; }                              // the eye that was the sun looks through all of them
#endif
#endif
`;
