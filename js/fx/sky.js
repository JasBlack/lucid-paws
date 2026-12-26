import { common } from './glsl.js';
// vec3 tripSky(vec3 dir, float t): HDR radiance. The sun is a slit-pupil cat eye; rings of tulips, sardines, eyes and paws
// wheel around it in angular (azimuthal equidistant) space, over kaleidoscopically folded clouds. One ring is evaluated per pixel.
// tripEye: xy gaze (-1..1), z lid openness (0..1), w unused
export const sky = () => common + /* glsl */`
#ifndef TRIP_SKY
#define TRIP_SKY
uniform highp vec4 tripEye;
float skVes(vec2 p, float w, float h){ // almond along x, half width w, half height h
  p=abs(p); h=max(h,1e-3); float R=(w*w+h*h)/(2.*h); vec2 q=vec2(p.x,p.y+R-h); return p.x>w ? length(vec2(p.x-w,p.y)) : length(q)-R; }
float skM(float d, float w){ return smoothstep(w,-w,d); }
vec2 skR(vec2 p, float a){ float c=cos(a), s=sin(a); return vec2(c*p.x+s*p.y, c*p.y-s*p.x); }
void skPut(inout vec4 o, vec3 c, float m){ o=vec4(mix(o.rgb,c,m), max(o.a,m)); }
vec4 skTulip(vec2 p, float w, float t){
  vec4 o=vec4(0.); float bow=.05*sin(p.y*3.+t*.6); p.x+=bow; float sx=p.x; p.x=abs(p.x);
  skPut(o,tripPal[1]*.8, skM(max(abs(sx)-.03,abs(p.y+.55)-.40),w));
  float leaf=skVes(skR(p-vec2(.30,-.52),1.02),.46,.095); skPut(o,tripPal[1],skM(leaf,w)); skPut(o,tripPal[3],skM(abs(leaf+.02)-.010,w)*.7);
  float side=skVes(skR(p-vec2(.17,.26),1.27),.56,.17); skPut(o,tripPal[2]*1.25,skM(side,w)); 
  skPut(o,tripPal[4]*1.1,skM(side+.075,w)*.75); skPut(o,tripPal[3]*1.2,skM(abs(side)-.012,w));
  float mid=skVes(vec2(p.y-.22,p.x),.52,.19); skPut(o,mix(tripPal[4],tripPal[2],smoothstep(-.3,.6,p.y))*1.3,skM(mid,w));
  skPut(o,tripPal[3]*1.25,skM(abs(mid)-.013,w)); skPut(o,tripPal[0],skM(skVes(vec2(p.y-.10,p.x),.20,.045),w)*.85);
  return o; }
vec4 skFish(vec2 p, float w, float t){
  vec4 o=vec4(0.); p.y+=.075*sin(p.x*3.2-t*2.1)*(1.1-p.x);
  float body=skVes(p-vec2(.10,0.),.74,.25);
  float tail=min(skVes(skR(p-vec2(-.74,.13),-.72),.26,.07),skVes(skR(p-vec2(-.74,-.13),.72),.26,.07));
  float fin=skVes(skR(p-vec2(.02,.22),.35),.24,.07); fin=min(fin,skVes(skR(p-vec2(.06,-.22),-.5),.18,.05));
  skPut(o,tripPal[2]*1.1,skM(min(tail,fin),w));
  vec2 sc=vec2(p.x*9.,p.y*9.); sc.x+=.5*mod(floor(sc.y),2.); float scale=length(fract(sc)-vec2(.2,.5));
  vec3 bc=mix(tripPal[3],tripPal[1],smoothstep(-.02,.16,p.y+.05*sin(p.x*20.)));
  skPut(o,bc*(.75+.55*smoothstep(.62,.5,scale)),skM(body,w));
  skPut(o,tripPal[4],skM(max(body,.0-(p.x-.50)),w)*.8); skPut(o,tripPal[3]*1.3,skM(abs(body)-.012,w));
  float e=length(p-vec2(.62,.035)); skPut(o,tripPal[3]*1.5,skM(e-.055,w)); skPut(o,tripPal[0]*.3,skM(e-.028,w));
  return o; }
vec4 skEyeM(vec2 p, float w, float t, float seed){
  vec4 o=vec4(0.); float bl=1.-pow(max(0.,sin(t*.43+seed*6.28)),40.)*.95;
  float al=skVes(p,.80,.40*bl+.012); skPut(o,tripPal[3]*1.15,skM(al,w));
  vec2 g=p-vec2(.16*sin(t*.31+seed*2.),0.); float r=length(g);
  float an=atan(g.y,g.x); vec3 ir=mix(tripPal[4],tripPal[1],smoothstep(.1,.36,r+.04*sin(an*17.+seed)));
  float in_=skM(al,w); skPut(o,ir*1.35,skM(r-.355,w)*in_); skPut(o,tripPal[0]*.15,skM(skVes(g.yx,.33,.085),w)*in_);
  skPut(o,vec3(1.6),skM(length(g-vec2(-.10,.13))-.045,w)*in_);
  skPut(o,tripPal[0],skM(abs(al)-.035,w)); 
  float lash=skVes(p-vec2(0.,.0),.98,.60); skPut(o,tripPal[2],skM(abs(lash)-.02,w)*step(.0,p.y));
  return o; }
vec4 skPaw(vec2 p, float w){
  float x=abs(p.x); float d=length(vec2(p.x*.86,p.y+.22+.10*x))-.34;
  d=min(d,length((vec2(x,p.y)-vec2(.17,.36))*vec2(1.25,.9))-.15); d=min(d,length(skR(vec2(x,p.y)-vec2(.45,.12),-.4)*vec2(1.25,.9))-.145);
  vec4 o=vec4(0.); skPut(o,tripPal[2]*1.2,skM(d,w)); skPut(o,tripPal[3]*1.2,skM(abs(d+.035)-.012,w)); return o; }

vec3 tripSky(vec3 dir, float t){
  vec3 S=normalize(tripSun), e1=normalize(cross(S,vec3(0,1,0))), e2=cross(e1,S);
  float th=acos(clamp(dot(dir,S),-1.,1.)); vec2 tp=vec2(dot(dir,e1),dot(dir,e2)); tp/=max(length(tp),1e-5);
  float az=atan(tp.y,tp.x); vec2 P=tp*th;                 // polar map around the sun, radians
  float px=max(length(fwidth(dir)),4e-4);
  // clouds, folded 16 times around the eye and pulled through two layers of domain warp
  float sec=6.2831853/16.; float fa=abs(mod(az+t*.012+.10*sin(th*3.-t*.07),sec)-sec*.5);
  vec3 q=vec3(cos(fa)*th*3.1, sin(fa)*th*3.1, t*.045);
  float n1=tripFbm(q*vec3(1.,2.2,1.)), n2=tripFbm(q*1.3+vec3(3.*n1,-2.*n1,t*.03));
  float band=th*1.1+n2*1.5-t*.018;
  vec3 col=mix(tripPal[0]*.9, tripPal[1]*.85, smoothstep(.30,.75,n2));
  col=mix(col, tripPal[2]*.95, smoothstep(.52,.80,n1)*.75);
  float cont=.5+.5*cos(band*30.); col*=.70+.50*smoothstep(.15,.85,cont);
  col=mix(col, tripPal[3]*1.05, pow(smoothstep(.55,.95,n2),2.)*.75);
  col+=tripPal[4]*.55*exp(-th*2.6);
  // rings
  float k=(th-.40)/.31;
  if(k>0. && th<2.95){
    float ki=floor(k), mid=.40+(ki+.5)*.31, y=(fract(k)-.5)*2.;
    float N=max(8.,floor(sin(mid)*20.27/8.+.35)*8.), sgn=mod(ki,2.)*2.-1.;
    float u=(az/6.2831853+.5)*N + sgn*t*.045 + .5*mod(ki,2.), id=floor(u);
    float half_=3.14159265*sin(mid)/N/.155;             // half cell width in units of the half ring height
    vec2 c=vec2((fract(u)-.5)*2.*half_, y); float w=px/.155*1.1;
    float fitS=min(1.,half_/.80), s=.86*fitS; vec2 m=c/s; float mw=w/s;
    vec4 o; float kind=mod(ki,4.);
    // medallion behind each motif, breathing
    // lattice: lens-shaped medallions with a serrated saz-leaf border, small buds in the gaps between them
    float mw_=min(half_*.93,.80)+.02*sin(t*.5+id), med=skVes(vec2(c.y,c.x),.92,mw_);
    float gx=(half_-abs(c.x)), gy=1.-abs(c.y); vec2 gp=vec2(gx,gy*1.25)-vec2(0.,.02); float ga=atan(gp.y,gp.x), gr=length(gp);
    float bud=gr-.26-.07*cos(ga*6.+sgn*t*.2); vec3 wash=mix(tripPal[2],tripPal[1],.5+.5*cos(ga*6.));
    col=mix(col, wash*.8, skM(bud,w)*.85); col=mix(col,tripPal[3]*1.1,skM(abs(bud)-.008,w)*.9); col=mix(col,tripPal[4]*1.2,skM(gr-.10-.02*cos(ga*6.),w)); col=mix(col,tripPal[0]*.5,skM(gr-.045,w));
    float ma=atan(c.y,c.x), teeth=abs(fract(ma*3.8197+t*.05*sgn)-.5)*2.;           // 24 leaves around each medallion
    float edge=med-.075*(1.-teeth*teeth); col=mix(col,tripPal[1]*.9,skM(edge,w)*.9*(1.-skM(med,w)));
    col=mix(col, mix(tripPal[0]*.50,tripPal[1]*.42,smoothstep(-.1,-.75,med))+col*.16, skM(med,w)*.86);
    float halo=.5+.5*cos(med*46.+t*.5); col+=tripPal[1]*.10*halo*skM(med+.03,w)*smoothstep(-.5,-.05,med);
    col=mix(col, tripPal[3]*1.2, skM(abs(med)-.010,w)); col=mix(col, tripPal[4]*1.1, skM(abs(med+.045)-.005,w)*.9);
    if(kind<.5) o=skTulip(m,mw,t+id); else if(kind<1.5) o=skFish(vec2(-sgn*m.x,m.y),mw,t+id*1.7);
    else if(kind<2.5) o=skEyeM(m,mw,t,fract(id*.618)); else o=mod(id,2.)<.5?skFish(vec2(-sgn*m.x,m.y),mw,t+id):skPaw(m,mw);
    col=mix(col,o.rgb*1.15,o.a);
  }
  // the eye that was the sun
  { float lid=tripEye.z; float w=px*1.2;
    float ray=.5+.5*cos(az*32.+sin(t*.2)*2.), pet=skM(th-.36-.03*cos(az*16.),w);
    float cell=abs(fract(az/6.2831853*16.+.5)-.5)*2.; float petal=skM(abs(th-.335)-.045*(1.-cell*cell),w);
    col=mix(col, mix(tripPal[4],tripPal[2],.35)*1.3, petal);
    col=mix(col, mix(tripPal[0]*.6,tripPal[4]*.9,.5+.5*ray), skM(th-.285,w));
    float al=skVes(P,.285,.165*lid+.006);
    col=mix(col, tripPal[0]*.12, skM(al-.016,w));           // kohl line
    vec2 g=P-tripEye.xy*vec2(.085,.035); float r=length(g), an=atan(g.y,g.x);
    float fib=tripNoise(vec3(an*9.,r*16.,t*.1))*.6+tripNoise(vec3(an*31.,r*5.,2.))*.4;
    vec3 gold=vec3(1.,.55,.10), lime=vec3(.55,.85,.18);
    vec3 iris=mix(lime,gold,smoothstep(.03,.125,r+.03*fib))*(.7+1.5*fib);
    iris*=smoothstep(.158,.140,r); iris+=gold*1.1*exp(-pow((r-.055)/.022,2.));
    vec3 ball=mix(vec3(1.,.84,.60)*.72, iris*1.55, skM(r-.150,w*2.));
    float slit=skVes(g.yx,.135,.020+.012*sin(t*.37)+.05*(1.-tripL)); ball=mix(ball, vec3(.008,.004,.012), skM(slit,w));
    ball+=vec3(3.)*skM(length(g-vec2(-.045,.055))-.013,w*2.);
    ball*=.55+.45*smoothstep(0.,-.05,al);
    col=mix(col, ball*1.2, skM(al,w));
  }
  return col*1.15;
}
#endif
`;
