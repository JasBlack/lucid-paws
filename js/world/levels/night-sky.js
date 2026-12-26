// Moonlit night for sky.js: baked panorama (gradient, thin clouds lit by the moon, city glow; alpha = cloud cover) and the dome with moon disc and stars.
const c3 = a => `vec3(${(a.toArray ? a.toArray() : a).map(v => v.toFixed(4)).join(',')})`;
export const NIGHT_FS = /* glsl */`
precision highp float; in vec2 vUv; out vec4 o; uniform vec3 sun; uniform vec2 rng; uniform int STEPS;
float h3(vec3 p){ uvec3 q=uvec3(ivec3(p)+2048); uint n=q.x*1597334677u^q.y*3812015801u^q.z*2798796415u; n=(n^(n>>15u))*2246822519u; n^=n>>13u; return float(n&0xffffffu)/16777215.; }
float n3(vec3 p){ vec3 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p,int k){ float a=.5,r=0.; for(int i=0;i<7;i++){ if(i>=k) break; r+=a*n3(p); p=p*2.03+vec3(17.1,3.7,9.2); a*=.5; } return r; }
float layer(vec2 p, float z, out float th){ vec2 w=vec2(fbm(vec3(p*.55,z),4),fbm(vec3(p*.55+9.,z+4.),4))-.5; float n=fbm(vec3(p*vec2(.55,1.55)+w*2.6,z+7.),7); th=n; return smoothstep(.47,.74,n); }
void main(){ float v=mix(rng.x,rng.y,vUv.y), el=radians(-4.+94.*v*v), az=(vUv.x-.5)*6.2831853; vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)); float y=max(d.y,0.), mu=max(dot(d,sun),0.), hm=max(dot(normalize(d.xz+1e-5),normalize(sun.xz)),0.);
  vec3 c=mix(vec3(.010,.008,.050),vec3(.020,.017,.100),exp(-y*2.2)); c=mix(c,vec3(.062,.026,.130),exp(-y*5.5)*.85); c+=vec3(.045,.018,.062)*hm*hm*exp(-y*3.);
  c+=vec3(.17,.17,.30)*(pow(mu,10.)*.16+pow(mu,48.)*.38+pow(mu,300.)*.9);            // moonlight in the damp air
  c+=mix(vec3(.160,.028,.095),vec3(.085,.028,.085),hm)*exp(-y*10.)*(.55+.6*fbm(vec3(d.xz*2.5,1.),3));    // sodium glow of the city under the horizon
  float cov=0.;
  if(d.y>.015){ vec2 p=d.xz/(d.y+.12); float fade=smoothstep(.015,.16,d.y);
    for(int k=0;k<2;k++){ float th; vec2 q=p*(k==0?.85:1.5)+vec2(3.1,float(k)*7.7); float m=layer(q,float(k)*3.,th)*(k==0?.85:.55)*fade; float th2; vec2 tl=normalize(sun.xz/(sun.y+.12)-p+1e-4)*.10; layer(q+tl,float(k)*3.,th2); float edge=clamp((th-th2)*5.+.5,0.,1.);
      float rim=pow(mu,6.)*.35+pow(mu,40.)*1.4; vec3 cc=c*.75+vec3(.042,.026,.080)*(.35+.9*edge)+vec3(.52,.50,.80)*rim*(1.-.72*smoothstep(.55,.85,th))*(.4+.8*edge)*.55; cc+=vec3(.050,.010,.034)*exp(-y*4.); c=mix(c,cc,m); cov=max(cov,m); } }
  o=vec4(min(max(c,0.),vec3(20.)),cov); }`;
// extra code for the dome's fragment shader (sober sky only)
export const domeNight = o => /* glsl */`
float sH(vec3 p){ uvec3 q=uvec3(ivec3(p)+4096); uint n=q.x*1597334677u^q.y*3812015801u^q.z*2798796415u; n=(n^(n>>15u))*2246822519u; n^=n>>13u; return float(n&0xffffffu)/16777215.; }
float sN(vec3 p){ vec3 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(mix(sH(i),sH(i+vec3(1,0,0)),f.x),mix(sH(i+vec3(0,1,0)),sH(i+vec3(1,1,0)),f.x),f.y),mix(mix(sH(i+vec3(0,0,1)),sH(i+vec3(1,0,1)),f.x),mix(sH(i+vec3(0,1,1)),sH(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec3 nightDome(vec3 c, vec3 d, float cov){ vec3 M=normalize(${c3(o.moon)}); float R=${(o.moonR ?? 0.036).toFixed(4)}, mu=dot(d,M); vec3 ax=normalize(cross(M,vec3(0.,1.,0.))), ay=cross(ax,M); vec2 p=vec2(dot(d,ax),dot(d,ay))/R; float r=length(p); float veil=1.-.62*cov;
  if(d.y>-.02){ vec3 q=d*210., i=floor(q), f=q-i-.5; float h=sH(i); float st=smoothstep(.9925,1.,h); vec3 off=vec3(sH(i+31.),sH(i+57.),sH(i+91.))*.5-.25; float w=max(fwidth(q.x)+fwidth(q.y)+fwidth(q.z),.02)*.6; float s=exp(-dot(f-off,f-off)/max(.012,w*w*.6)); s*=min(1.,.03/(w*w)); c+=mix(vec3(.75,.88,1.),vec3(1.,.86,.66),sH(i+7.))*st*st*s*${(o.stars ?? .75).toFixed(2)}*(1.-cov)*(1.-cov)*smoothstep(.02,.35,d.y)*smoothstep(1.,3.2,r); }
  if(mu>0.){ float a=smoothstep(1.015,.985,r); if(a>0.){ float z=sqrt(max(0.,1.-r*r)); vec3 n=vec3(p,z); float mar=smoothstep(.42,.66,sN(n*1.9+3.)*.6+sN(n*4.3)*.28+sN(n*11.)*.12); float cr=sN(n*17.)*.5+sN(n*37.)*.5; vec3 mc=mix(vec3(1.,.96,.86),vec3(.52,.56,.60),mar*.75)*(.80+.32*cr)*(.62+.38*pow(z,.35)); c=mix(c,mc*${(o.moonL ?? 2.1).toFixed(3)}*(1.-.5*cov),a*veil); }
    c+=vec3(.66,.70,.95)*(exp(-max(r-1.,0.)*1.5)*.13+exp(-max(r-1.,0.)*.42)*.055)*(1.-a)*(.55+.45*veil); }
  return c; }`;
