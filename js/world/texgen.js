// Every surface texture is generated on the GPU at load: a height/albedo/roughness function per material, then normals + cavity from the height.
// Output: two sampler2DArrays.  albedo: rgb = sqrt(linear), a = metalness.   nrm: rg = normal, b = roughness, a = cavity AO
import * as THREE from 'three';
import { LAYERS, TILE_M } from './util.js';
import { gfx } from '../gfx.js';
export const MICRO_M = 0.62, MICRO = ['MMIN', 'MCLAY', 'MWOOD', 'MMETAL']; // close-up relief: four finer tiles, 62 cm wide, behind the others in the normal array. nrm: rg = normal, b = roughness +-.5, a = cavity

const LIB = /* glsl */`
precision highp float; precision highp int;
uint hu(uvec2 v){ v = v*1664525u+1013904223u; v.x += v.y*1664525u; v.y += v.x*1664525u; v ^= v>>16u; v.x += v.y*1664525u; v.y += v.x*1664525u; v ^= v>>16u; return v.x ^ v.y; }
float h1(vec2 p){ return float(hu(uvec2(ivec2(p)+4096))>>8u)/16777216.; }
vec2 h22(vec2 p){ uint n = hu(uvec2(ivec2(p)+8192)); return vec2(float(n&65535u), float(n>>16u))/65535.; }
vec2 wr(vec2 p, vec2 q){ return p - q*floor(p/q); }
float vn(vec2 p, vec2 q){ vec2 i=floor(p), f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h1(wr(i,q)),h1(wr(i+vec2(1,0),q)),f.x), mix(h1(wr(i+vec2(0,1),q)),h1(wr(i+vec2(1,1),q)),f.x), f.y); }
float gn(vec2 p, vec2 q){ vec2 i=floor(p), f=p-i, u=f*f*f*(f*(f*6.-15.)+10.); 
  #define GG(o) dot(h22(wr(i+o,q))*2.-1., f-o)
  return mix(mix(GG(vec2(0)),GG(vec2(1,0)),u.x), mix(GG(vec2(0,1)),GG(vec2(1,1)),u.x), u.y); }
float fb(vec2 u, float s, int o){ float a=.5, r=0.; vec2 q=vec2(s); for(int i=0;i<8;i++){ if(i>=o) break; r+=a*gn(u*q+float(i)*7.,q); q*=2.; a*=.5; } return r; }   // ~ -.5...5
float fb2(vec2 u, vec2 q, int o){ float a=.5, r=0.; for(int i=0;i<8;i++){ if(i>=o) break; r+=a*gn(u*q,q); q*=2.; a*=.5; } return r; }
vec3 vor(vec2 p, vec2 q){ vec2 i=floor(p), f=p-i; float d1=9., d2=9.; float id=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y), c=wr(i+o,q), r=o+h22(c)*.9+.05-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; id=h1(c+3.); } else if(d<d2) d2=d; } return vec3(sqrt(d1),sqrt(d2),id); }
float ss(float a,float b,float x){ return smoothstep(a,b,x); }
vec3 hx(int c){ vec3 s=vec3(float((c>>16)&255),float((c>>8)&255),float(c&255))/255.; return pow(s,vec3(2.2)); }
float crack(vec2 u,float s,float w){ vec2 q=vec2(s); vec2 p=u*q+vec2(fb(u,s*2.,4),fb(u+.37,s*2.,4))*.9; vec3 v=vor(p,q); return 1.-ss(0.,w,v.y-v.x); }
float sdBox(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
// lichen / moss patches: returns mask
float lich(vec2 u,float s,float thr,out float ring){ float n=fb(u,s,5); vec3 v=vor(u*s*3.+fb(u,s*4.,3)*1.2,vec2(s*3.)); float m=ss(thr,thr+.08,n+.35*(.5-v.x)); ring=ss(.25,.5,v.x); return m; }
`;

// a = albedo (linear), h = height in metres, r = roughness, m = metalness; u in 0..1
const F = {};
F.CLAY = `
  float n=fb(u,4.,6), f=fb(u+.3,40.,4); a=mix(hx(0xb07450),hx(0xc99a74),ss(-.25,.3,n)); a=mix(a,hx(0x8a5840),ss(.05,.35,fb(u+.71,6.,5))*.6); a*=1.+f*.5;
  float st=fb2(u,vec2(30.,3.),4); a*=1.+st*.35; float pit=vor(u*90.,vec2(90.)).x; h=.0009*n+.0005*f-.0006*(1.-ss(.05,.28,pit))*step(.5,vn(u*45.,vec2(45.)))+.0004*st;
  float soot=ss(.02,.4,fb(u+.13,3.,6)); a=mix(a,hx(0x4c4038),soot*.55);
  float rg; float l=lich(u,5.,.16,rg); a=mix(a,mix(hx(0x9a9a86),hx(0xb9b59a),rg),l*.85); h+=l*.0008*(.5+f); float l2=lich(u+.45,7.,.24,rg); a=mix(a,hx(0xc9962e),l2*.8); h+=l2*.0006; float l3=lich(u+.77,9.,.2,rg); a=mix(a,hx(0x2c2c22),l3*.6);
  r=.86+.1*f-.05*n;`;
F.PLASTER = `
  float n=fb(u,3.,7), f=fb(u+.2,60.,3), tr=fb2(u+vec2(.1*n,0.),vec2(9.,5.),5); a=hx(0xe9e2d6)*(1.+n*.28+f*.14); h=.0035*tr+.0016*fb(u+.5,24.,4)+.0006*f;
  float gr=vn(u*420.,vec2(420.)); h+=.00028*gr; a*=.95+.08*gr;
  float s1=fb2(u+vec2(0.,.3),vec2(26.,2.),5), s2=fb(u+.9,2.,4); float sk=ss(.02,.4,s1+s2*.6); a=mix(a,a*hx(0xb0a08a)*1.5,sk*.7);
  float c=crack(u,3.,.05)*ss(-.05,.2,fb(u+.61,2.,3)); a*=1.-.65*c; h-=.003*c;
  float pk=ss(.23,.27,fb(u+.33,5.,6)+.06*f); a=mix(a,hx(0xa89a86)*(1.+f*.5+.25*fb(u,90.,2)),pk); h-=.0042*pk; 
  r=.9-.06*sk+.05*f;`;
F.BRICKED = `
  float n=fb(u,3.,7), f=fb(u+.2,60.,3), tr=fb2(u,vec2(8.,5.),5); a=hx(0xe6dccb)*(1.+n*.3+f*.15); h=.012+.0035*tr+.001*fb(u+.5,24.,4); float gr=vn(u*400.,vec2(400.)); h+=.0003*gr;
  float s1=fb2(u+vec2(0.,.3),vec2(24.,2.),5); float sk=ss(.0,.4,s1+fb(u+.9,2.,4)*.6); a=mix(a,a*hx(0xa8967c)*1.5,sk*.75); r=.9;
  vec2 b=u*vec2(14.,44.); float row=floor(b.y); b.x+=mod(row,2.)*.5+.04*h1(vec2(row,1.)); vec2 bi=floor(b), bf=fract(b); vec2 id=wr(bi,vec2(14.,44.)); vec2 e=min(bf,1.-bf)*vec2(.228,.0727); float wob=.0035*fb(u,60.,3); float bm=ss(.003,.008,min(e.x,e.y)+wob);
  float rn=h1(id+9.); vec3 bc=mix(hx(0x935a45),hx(0xb07e62),rn); bc=mix(bc,hx(0x6d3a2c),step(.8,h1(id+31.))*.7); bc*=1.+.7*fb(u+.17,50.,4); vec3 mo=hx(0xb5a88f)*(1.+.6*f); vec3 ba=mix(mo,bc,bm); float bh=bm*(.0045+.002*rn)+.0018*fb(u+.8,70.,3);
  float g=fb(u+.41,2.,7)+.10*fb(u+.7,14.,5); float ex=ss(.115,.125,g); float ed=ss(.075,.115,g)*(1.-ex); a=mix(a,hx(0xa99c86)*(1.+f*.6+.3*fb(u,80.,2)),ed); h-=ed*.004; a=mix(a,ba,ex); h=mix(h,bh,ex); a*=1.-.5*ss(.12,.128,g)*(1.-ss(.128,.15,g));
  float c=crack(u+.2,3.,.04)*(1.-ex)*ss(.0,.2,fb(u+.61,2.,3)); a*=1.-.6*c; h-=.003*c; r=mix(r,.88,ex);`;
F.BRICK = `
  vec2 b=u*vec2(7.,22.); float row=floor(b.y); b.x+=mod(row,2.)*.5; vec2 bi=floor(b), bf=fract(b), id=wr(bi,vec2(7.,22.)); vec2 e=min(bf,1.-bf)*vec2(.2286,.0727); float f=fb(u,60.,4); float bm=ss(.002,.0085,min(e.x,e.y)+.004*fb(u+.4,30.,4)); float rn=h1(id+9.);
  vec3 bc=mix(hx(0x8e5745),hx(0xb4866a),rn); bc=mix(bc,hx(0x5e342a),step(.78,h1(id+31.))*.75); bc=mix(bc,hx(0xc9a184),step(.9,h1(id+77.))*.6); bc*=1.+.8*fb(u+.17,36.,5); vec3 mo=hx(0xaea28c)*(1.+.7*f); a=mix(mo,bc,bm); h=bm*(.005+.0025*rn+.002*(bf.x-.5)*(h1(id+5.)-.5))+.002*fb(u+.8,50.,4);
  float ef=ss(.1,.35,fb(u+.55,3.,5)); a=mix(a,hx(0xcfc6b6),ef*.35); a*=1.-.35*ss(.0,.35,fb(u+.2,2.,5)); r=.9;`;
F.CONCRETE = `
  float n=fb(u,3.,7), f=fb(u+.2,50.,4); a=hx(0xb7ada0)*(1.+n*.45+f*.3); h=.0018*fb(u+.5,10.,5)+.0007*f; vec3 v=vor(u*150.,vec2(150.)); float ag=ss(.42,.2,v.x); a=mix(a,mix(hx(0x7c746a),hx(0xd9d0c2),v.z),ag*.45*ss(-.1,.2,fb(u+.8,6.,4))); h+=.0005*ag;
  float c=crack(u+.4,3.,.035)*ss(-.08,.12,fb(u+.61,2.,3)); a*=1.-.7*c; h-=.0035*c; float st=ss(.05,.35,fb(u+.3,3.,6)); a=mix(a,hx(0x6e655a),st*.55); float w=ss(.1,.3,fb(u+.93,4.,5)); a=mix(a,hx(0xd8d0c2),w*.35); float pt=1.-ss(.1,.24,vor(u*34.,vec2(34.)).x); pt*=step(.72,vn(u*17.,vec2(17.))); h-=.002*pt; a*=1.-.35*pt;
  float rg; float l=lich(u+.6,7.,.24,rg); a=mix(a,mix(hx(0x5d5e48),hx(0x8a8a68),rg),l*.8); h+=.0006*l; r=.9-.12*st+.05*f;`;
F.FELT = `
  float n=fb(u,3.,7); vec3 v=vor(u*340.,vec2(340.)); float g=1.-ss(.1,.55,v.x); vec3 gc=mix(hx(0x54524f),hx(0x8a8680),v.z); gc=mix(gc,hx(0x9c6a58),step(.93,v.z)*.5); a=gc*(.75+.5*g)*(1.+n*.5); h=.0007*g; r=.93;
  float x=u.x*2.4, sw=.009*fb(vec2(u.y,.2),6.,4); vec2 s=vec2(fract(x+sw+.02)); float sx=(s.x-.02); float seam=ss(-.004,.0,sx)*(1.-ss(.09,.1,sx)); h+=.0032*seam+.0014*ss(.09,.12,sx)*0.; float ooz=ss(.1,.03,abs(sx-.098-.02*fb(u,30.,4)))*ss(.13,.095,sx); ooz=ss(.02,.0,abs(sx-.1-.022*fb(u,24.,4))-.008); a=mix(a,hx(0x1a1918),ooz*.9); r=mix(r,.38,ooz*.9); h+=.0022*ooz; a*=1.+.12*(h1(vec2(mod(floor(x+sw+.02),2.),3.))-.5);
  float bub=ss(.35,.0,vor(u*5.+.3*n,vec2(5.)).x)*ss(.0,.2,fb(u+.77,3.,3)); h+=.006*bub*bub; float wr1=fb2(u+vec2(.02*n,0.),vec2(4.,30.),4); h+=.0022*wr1;
  float pd=ss(.08,.3,fb(u+.21,2.,6)); a=mix(a,hx(0x8f8674)*(1.+.4*n),pd*.6); float rim=ss(.05,.08,fb(u+.21,2.,6))*(1.-ss(.08,.13,fb(u+.21,2.,6))); a*=1.-.3*rim; float pat=step(.86,h1(floor(u*vec2(3.,3.))+17.)); vec2 pf=abs(fract(u*3.)-.5); float pm=pat*ss(.4,.385,max(pf.x+.02*n,pf.y)); a=mix(a,hx(0x3f3d3b)*(1.+.6*fb(u,90.,3)),pm*.55); h+=.003*pm; r=mix(r,.7,pm);
  float rg; float l=lich(u+.1,8.,.27,rg); a=mix(a,hx(0x6b6d3c),l*.8); h+=.002*l;`;
F.RUST = `
  float n=fb(u,3.,7), f=fb(u+.2,50.,5); vec3 z=hx(0xa9aeb0)*(1.+.25*fb(u+.6,14.,4)); float sp=vor(u*26.+n,vec2(26.)).z; z*=.88+.22*sp; float st=fb2(u,vec2(30.,2.),5); float rm=ss(-.08,.16,n+.45*st+.25*f+.02); vec3 rc=mix(hx(0x7a3f1f),hx(0xa8602c),ss(-.2,.3,f)); rc=mix(rc,hx(0x42241a),ss(.05,.35,fb(u+.77,9.,5))); a=mix(z,rc*(1.+f*.7),rm); a=mix(a,a*hx(0xc08a5c)*1.3,(1.-rm)*ss(-.25,.1,n+.5*st)*.7);
  h=.0009*rm*(1.+2.*f)+.0002*sp; r=mix(.42+.12*sp,.92,rm); m=mix(.45,.04,rm);`;
F.PAINT = `
  float n=fb(u,3.,6), f=fb(u+.2,60.,4); a=hx(0xf2efe8)*(1.+.1*n+.05*f); h=.00025*fb(u+.4,70.,3)+.0004*fb(u,8.,3); r=.46+.14*n+.08*f; float st=ss(.0,.4,fb2(u+vec2(0.,.4),vec2(22.,2.),5)+.5*fb(u+.3,3.,3)); a=mix(a,a*hx(0xb39a78)*1.35,st*.6); r+=.18*st;
  float ch=ss(.255,.265,fb(u+.61,6.,6)+.08*f); float hl=ss(.2,.262,fb(u+.61,6.,6)+.08*f)*(1.-ch); a=mix(a,hx(0xa8643a),hl*.45); a=mix(a,mix(hx(0x6d3a20),hx(0x94562c),ss(-.2,.2,f)),ch); h-=.0005*ch; r=mix(r,.9,ch); float dr=ss(.24,.27,fb2(u+vec2(.0,.11),vec2(40.,1.),3)); a=mix(a,hx(0xa8754a),dr*.35);
  vec2 sc=u+vec2(.02*n); float s2=ss(.985,.995,1.-abs(gn(sc*vec2(6.,40.),vec2(6.,40.)))); a*=1.-.12*s2;`;
F.WOOD = `
  float w=fb2(u,vec2(3.,2.),4); vec2 p=u+vec2(.02*w,0.); vec2 kc=vor(u*vec2(5.,1.)+.13,vec2(5.,1.)).xx; float kd=vor(p*vec2(6.,3.),vec2(6.,3.)).x; float kn=ss(.13,.05,kd)*step(.55,h1(wr(floor(p*vec2(6.,3.)),vec2(6.,3.))+5.)); 
  float bend=.035*ss(.26,.0,kd)*step(.55,h1(wr(floor(p*vec2(6.,3.)),vec2(6.,3.))+5.)); float g1=fb2(p+vec2(bend,0.),vec2(38.,1.),4), g2=fb2(p+vec2(bend,0.),vec2(130.,3.),3), rn=sin((p.x+bend+.03*fb2(u,vec2(4.,1.),3))*170.+g1*3.); a=mix(hx(0x8f7a62),hx(0xb39c80),ss(-.35,.35,g1)); a*=1.+.05*rn+.42*g2+.12*fb2(p,vec2(9.,1.),3); a=mix(a,hx(0x9b968c)*(1.+.4*g2),.45*ss(-.15,.2,fb(u+.31,3.,4)));
  h=.0007*g1+.0006*g2+.0002*rn; float ck=ss(.33,.40,fb2(p+vec2(.5,.2),vec2(60.,1.),3)); a*=1.-.7*ck; h-=.0018*ck; a=mix(a,hx(0x3f2b1e),kn*.75); h-=.0006*kn; float ds=ss(.05,.35,fb(u+.8,4.,5)); a=mix(a,a*hx(0x9c8a74)*1.1,ds*.6); r=.84+.1*g2;`;
F.STONE = `
  float sw=.0035*fb(u,14.,4); vec2 b=(u+vec2(sw,sw*.7))*vec2(6.,10.); float row=floor(b.y); b.x+=.5*mod(row,2.)+.23*(h1(vec2(mod(row,10.),4.))-.5); vec2 bi=floor(b), bf=fract(b), id=wr(bi,vec2(6.,10.)); float jx=h1(id+2.)-.5; vec2 e=min(bf,1.-bf)*vec2(.6,.36); float d=min(e.x,e.y); float n=fb(u,8.,6), f=fb(u+.3,60.,4); float bm=ss(.004,.022+.012*h1(id+8.),d+.012*n);
  float rn=h1(id+9.); a=mix(hx(0xb8a68a),hx(0xd8c9ae),rn); a=mix(a,hx(0xa98f74),step(.75,h1(id+31.))*.7); a=mix(a,hx(0xc7b9a4),step(.85,h1(id+55.))*.8); a*=1.+.5*n+.35*f; h=bm*.014+.006*n*bm+.0016*f+.004*(h1(id+3.)-.5)*bm; vec3 mo=hx(0x9c907c)*(1.+.5*f); a=mix(mo*.8,a,bm);
  float pt=1.-ss(.08,.3,vor(u*46.,vec2(46.)).x); pt*=step(.6,vn(u*20.+3.,vec2(20.))); h-=.003*pt; a*=1.-.35*pt; float st=ss(.0,.4,fb2(u+vec2(0.,.6),vec2(14.,2.),6)+.4*fb(u+.4,3.,5)); a=mix(a,a*hx(0x7d7365)*1.35,st*.6); float rg; float l=lich(u+.2,6.,.22,rg); a=mix(a,mix(hx(0x80805f),hx(0xa9a888),rg),l*.65); r=.92;`;
F.LEAD = `
  float n=fb(u,3.,7), f=fb(u+.2,40.,4); a=mix(hx(0x7d868c),hx(0xa4adb0),ss(-.3,.3,n)); a*=1.+.25*f; float st=fb2(u,vec2(20.,2.),5); a=mix(a,hx(0xc4cac8),ss(.05,.35,st)*.5); a=mix(a,hx(0x545b60),ss(.08,.35,fb(u+.4,4.,5))*.5); h=.004*fb(u+.8,5.,3)+.0007*f; vec2 q=u*vec2(4.,3.); float ov=abs(fract(q.y+.5)-.5)/3.*2.4; float sm=ss(.006,.0,abs(ov-.004)); h+=.0035*ss(.014,.0,ov); a*=1.-.4*sm; r=.62+.2*n+.12*f; m=.35;`;
F.PAVE = `
  vec2 b=u*16.; vec2 id=wr(floor(b),vec2(16.)), bf=fract(b); vec2 e=min(bf,1.-bf)*.2; float d=min(e.x,e.y); float f=fb(u,60.,4), n=fb(u+.3,4.,6); float bm=ss(.002,.005,d+.0015*f); float rn=h1(id+9.); a=mix(hx(0xa87058),hx(0xbc8a6c),rn); a=mix(a,hx(0x94644e),step(.86,h1(id+41.))*.6); a=mix(a,hx(0xc7a78a),step(.9,h1(id+43.))*.5); a*=1.+.4*n+.3*f; vec2 tl=(h22(id+3.)-.5)*.012; h=bm*(.003+.0015*(rn-.5))+dot(bf-.5,tl)*bm*.35+.0005*f; vec3 mo=hx(0x9b8f7e)*(1.+.6*f); a=mix(mo*.75,a,bm);
  float cid=step(.95,h1(id+71.)); float c=cid*ss(.03,.0,abs(bf.x-.5+.6*(bf.y-.5)*(h1(id+4.)-.5)+.16*fb(u,48.,3)))*bm; a*=1.-.7*c; h-=.002*c; float ds=ss(-.05,.28,fb(u+.77,4.,7)); a=mix(a,hx(0x8a7d6e),.12+ds*.68); float ef=ss(.1,.35,fb(u+.15,6.,5)); a=mix(a,hx(0xcdbfae),ef*.4); r=.82+.1*f+.05*ds;`;
F.KILIM = `
  vec2 p=u; float wv=sin(p.x*3.14159*2.*90.), wf=sin(p.y*3.14159*2.*150.); vec2 g=vec2(floor(p.x*60.)/60.,floor(p.y*90.)/90.); vec2 c=vec2(abs(fract(g.x*3.)-.5)*2., abs(fract(g.y*4.)-.5)*2.); float d=c.x+c.y; vec3 red=hx(0xb8164e), nav=hx(0x182a86), cr=hx(0xdfe8f4), oc=hx(0x1fb6b8), gr=hx(0x4a6a4a); vec2 ci=floor(g*vec2(3.,4.)); vec3 k=mod(ci.x+ci.y,2.)<.5?red:nav; a=k; if(d<.95) a=cr; if(d<.80) a=mod(ci.x+ci.y,2.)<.5?nav:red; if(d<.55) a=oc; if(d<.38) a=k; if(d<.18) a=cr; 
  float hk=abs(fract(g.x*12.)-.5)*2.+abs(fract(g.y*16.)-.5)*2.; if(d>1.3&&hk<.5) a=cr; float bx=min(g.x,1.-g.x), by=min(g.y,1.-g.y); if(by<.11){ a=red; float z=abs(fract(g.x*10.)-.5)*2.; if(by>.03&&by<.03+.06*z) a=cr; if(by<.02) a=cr; if(by>.1) a=nav; } if(bx<.07){ a=nav; if(abs(fract(g.y*14.)-.5)<.25&&bx>.02&&bx<.05) a=oc; if(bx>.06) a=cr; }
  float ab=.85+.3*h1(vec2(floor(p.y*150.),7.)); a*=ab*(1.+.35*fb(u,30.,4)); a=mix(a,hx(0x8a86b4),.12+.2*ss(.0,.4,fb(u+.4,3.,4))); h=.0006*wv*wf+.0004*wf+.0012*fb(u+.3,8.,3); r=.96;`;
F.FABRIC = `
  float x=u.x*128., y=u.y*128.; float ck=mod(floor(x)+floor(y),2.); float wx=sin(fract(x)*3.14159), wy=sin(fract(y)*3.14159); h=mix(wx*(.6+.4*wy),wy*(.6+.4*wx),ck)*.00028+.0011*fb(u,4.,3)+.0004*fb(u+.4,12.,3); a=vec3(.86)*(.86+.18*mix(wx,wy,ck))*(1.+.12*fb(u+.7,40.,3)+.14*fb(u+.2,3.,4)); r=.95;`;
F.IZNIK = `
  vec2 b=u*2.; vec2 p=(fract(b)-.5)*2.; vec2 id=wr(floor(b),vec2(2.)); float ang=atan(p.y,p.x), R=length(p), f=fb(u,40.,3); vec3 w=hx(0xeef0ea), cob=hx(0x1d3f8c), tq=hx(0x2a93a4), rd=hx(0xb93624); a=w; float pet=.62+.2*abs(cos(ang*4.)); if(R<pet) a=cob; if(R<pet-.07) a=w; float p2=.36+.16*abs(sin(ang*4.)); if(R<p2) a=tq; if(R<p2-.06) a=w; if(R<.26+.05*cos(ang*8.)) a=rd; if(R<.14) a=w; if(R<.09) a=cob; vec2 q=abs(p); vec2 cc=q-vec2(1.); float RC=length(cc), ac=atan(cc.y,cc.x); if(RC<.5+.1*abs(cos(ac*4.))) a=tq; if(RC<.42+.1*abs(cos(ac*4.))) a=w; if(RC<.3) a=cob; if(RC<.22) a=rd; if(RC<.1) a=w; float vine=abs(q.x-q.y-.18*sin(R*9.)); if(R>.66&&RC>.55&&vine<.035) a=cob;
  a*=.94+.12*h1(id+3.)+.1*f; vec2 e=1.-abs(p); float d=min(e.x,e.y); float gm=ss(.005,.014,d); a=mix(hx(0x98a2ba),a,gm); h=.0016*gm+.0005*fb(u+.3,5.,3); float cz=crack(u,20.,.03); a*=1.-.16*cz; r=mix(.85,.17+.05*f,gm);`;
F.ROOF = `
  float cols=10., rows=6.; float x=u.x*cols, y=u.y*rows; float cx=abs(fract(x)-.5)*2.; float cover=ss(.40,.46,cx); vec2 id=wr(vec2(floor(x+.5*cover+.0),0.),vec2(cols,1.)); float jit=(h1(vec2(id.x,cover*3.+1.))-.5)*.16; float yy=y+jit; vec2 tid=wr(vec2(floor(x+.5*step(.43,cx)),floor(yy)),vec2(cols,rows))+cover*20.; float yf=fract(yy); float rn=h1(tid+9.), n=fb(u,8.,6), f=fb(u+.3,40.,4);
  a=mix(hx(0xa36a4c),hx(0xc99874),rn); a=mix(a,hx(0x6e4c3c),step(.8,h1(tid+31.))*.75); a=mix(a,hx(0xdcb492),step(.92,h1(tid+51.))*.8); a*=1.+.6*n+.4*f; float edge=ss(.0,.09,yf)*1.; a*=mix(.32,1.,ss(.0,.10,1.-yf)); a*=mix(.38,1.,ss(.0,.14,abs(cx-.43))); a*=mix(.62,1.,cover); h=.016*(1.-yf)*1.0+.002*n; float rg; float l=lich(u,5.,.16,rg); a=mix(a,mix(hx(0x85846c),hx(0xb0ab8c),rg),l*.7); float so=ss(.0,.4,fb(u+.6,2.,6)); a=mix(a,hx(0x4a4038),so*.45); r=.9;`;
// facade atlases: 2x2 bays per layer, each bay ~2.9 x 3.05 m
const BAY = `
  vec2 cell=floor(u*2.), p=fract(u*2.); int k=int(cell.x+cell.y*2.)+KOFF; vec2 q=vec2((p.x-.5)*2.9,p.y*3.05); float n=fb(u,6.,7), f=fb(u+.2,90.,3); a=hx(0xe9e0d0)*(1.+n*.3+f*.12); h=.02+.004*fb(u+.4,20.,4); r=.9; m=0.;
  float s1=fb2(u+vec2(0.,.3),vec2(40.,4.),5); a=mix(a,a*hx(0xa8967c)*1.4,ss(.02,.4,s1+.4*fb(u+.7,3.,4))*.75);
  float peel=ss(.24,.26,fb(u+.33,7.,6)); a=mix(a,hx(0xa39683)*(1.+f),peel); h-=.006*peel;
  float ww=.5+.06*float(k%3), wh=.78, cy=1.62; if(k==1||k==6){ ww=.44; wh=.92; cy=1.72; } if(k==3) { ww=.72; } if(k==5){ ww=.95; wh=1.02; cy=1.5; }
  vec2 w=q-vec2(0.,cy); float dW=sdBox(w,vec2(ww,wh)); bool arch=(k==2||k==6); if(arch){ float ar=length(vec2(w.x,max(w.y-(wh-ww),0.)))-ww; dW=max(ar,-(w.y+wh)); }
  float sur=ss(.17,.155,dW); vec3 sc=hx(0xefe6d6)*(1.+n*.25); a=mix(a,sc,sur*.85); h=mix(h,.035,sur); vec2 sl=w-vec2(0.,-wh-.09); float ds=sdBox(sl,vec2(ww+.22,.06)); float sil=ss(.01,.0,ds); a=mix(a,hx(0xe6dccb),sil); h=mix(h,.07,sil); float ush=ss(.35,.0,-(sl.y+.06))*step(sl.y,-.06)*ss(.02,-.02,abs(sl.x)-ww-.2); a*=1.-.45*ush; float drip=ush*0.+ss(.0,.5,s1+.2)*ss(1.1,.1,-(sl.y))*step(sl.y,-.06)*ss(.05,-.1,abs(sl.x)-ww-.15); a=mix(a,a*hx(0x8a7a66)*1.4,drip*.7);
  float inn=ss(.004,-.004,dW); if(inn>.0){ float fr=ss(-.055,-.05,dW); float mu=ss(.028,.024,abs(w.x)); float tr=ss(.028,.024,abs(w.y-wh*.38)); float bars=max(max(fr,mu),tr); vec3 fc=(k%4==1)?hx(0x7a4e34):(k%4==2)?hx(0x486b60):hx(0xe2ddd0); vec3 gl=mix(hx(0x0c0f12),hx(0x20262a),p.y); float cu=0.; if(k==0||k==5||k==7){ float pl=.75+.25*sin(w.x*55.+3.*sin(w.y*3.)); cu=step(.12*float(k==5?3:1),abs(w.x))*pl; } gl=mix(gl,hx(0xb8ad9a)*.55,cu*.8); if(k==3){ float bl=.6+.4*sin(w.y*120.); gl=mix(gl,hx(0xa89c84)*bl,step(w.y,.75)*step(-.15,w.y)); } vec3 ia=mix(gl,fc*(1.+n*.4),bars); float ih=mix(.0,.012,bars); float ir=mix(.09,.7,bars); float sh=ss(.0,-.16,dW-.0+.0*w.y); ia*=mix(.5,1.,ss(.0,.22,wh-w.y)); a=mix(a,ia,inn); h=mix(h,ih-.03,inn); r=mix(r,ir,inn); }
  if(k==0||k==4||k==7){ vec3 shc=(k==0)?hx(0x5d8278):(k==4)?hx(0x7d5238):hx(0x6f8ea0); for(int s=-1;s<=1;s+=2){ vec2 z=w-vec2(float(s)*(ww+ww*.5+.05),0.); float dz=sdBox(z,vec2(ww*.5,wh)); float sm=ss(.006,.0,dz); float lv=fract(z.y*16.); float inr=ss(-.05,-.055,dz)*step(.05,abs(z.y)); vec3 c=shc*(1.+.5*n+.3*f)*mix(1.,.55+.6*lv,inr); a=mix(a,c,sm); h=mix(h,.06+.01*lv*inr,sm); r=mix(r,.75,sm); float sd=ss(.05,.0,dz)*(1.-sm); a*=1.-.4*sd; } }
  if(k==5||k==3){ vec2 bq=q-vec2(0.,.42); float bw=k==5?1.25:1.0; float rl=step(abs(bq.x),bw)*step(-.05,bq.y)*step(bq.y,.95); float bar=max(ss(.012,.008,abs(fract(bq.x*8.)-.5)/8.),max(ss(.025,.02,abs(bq.y-.93)),ss(.02,.015,abs(bq.y-.08)))); a=mix(a,hx(0x23211f),bar*rl); h=mix(h,.1,bar*rl); float sb=step(abs(bq.x),bw+.05)*ss(.08,.07,abs(bq.y+.08)); a=mix(a,hx(0xcfc4b2),sb); h=mix(h,.11,sb); a*=1.-.5*ss(.45,.0,-(bq.y+.16))*step(bq.y,-.16)*step(abs(bq.x),bw); }
  if(k==1||k==2){ vec2 z=q-vec2(1.05,.65); float dz=sdBox(z,vec2(.36,.26)); float sm=ss(.005,.0,dz); vec3 c=hx(0xd9d5c9)*(1.+.3*n); float fan=ss(.2,.19,length(z+vec2(.08,0.))); c=mix(c,hx(0x25272a)*(1.+2.*step(.5,fract(length(z+vec2(.08,0.))*30.))),fan); a=mix(a,c,sm); h=mix(h,.09,sm); r=mix(r,.5,sm); a*=1.-.4*ss(.08,.0,dz)*(1.-sm); a=mix(a,a*hx(0x8c6a4a)*1.4,ss(.36,.3,abs(z.x))*step(z.y,-.26)*ss(.6,.0,-z.y-.26)*.6); }
  float pip=ss(.05,.045,abs(q.x+1.36)); if(k==2||k==4){ a=mix(a,hx(0xb9b0a2)*(1.-.5*abs(q.x+1.36)/.05)*(1.+n),pip); h=mix(h,.08,pip); a*=1.-.35*ss(.14,.05,abs(q.x+1.33))*(1.-pip); }
  float fl=ss(.06,.05,abs(q.y-3.0)); a=mix(a,hx(0xe8decc)*(1.+n*.4),fl*.7); h=mix(h,.045,fl); a*=1.-.35*ss(.3,.0,2.94-q.y)*step(q.y,2.94);`;
F.FACADE = BAY.replace('KOFF', '0'); F.FACADE2 = BAY.replace('KOFF', '4');
F.FACADE3 = `
  vec2 cell=floor(u*2.), p=fract(u*2.); int k=int(cell.x+cell.y*2.); vec2 q=vec2((p.x-.5)*2.9,p.y*3.05); float n=fb(u,6.,7), f=fb(u+.2,90.,3); vec3 bc=(k==0)?hx(0x3d5a50):(k==1)?hx(0x7a3a2a):(k==2)?hx(0x2f4460):hx(0xb99a62); a=hx(0xb8ad9c)*(1.+n*.5+f*.2); h=.02; r=.9; m=0.; float sg=step(abs(q.y-2.62),.27)*step(abs(q.x),1.35); a=mix(a,bc*(1.+.3*n),sg); h=mix(h,.06,sg); float tx=step(.45,vn(vec2(q.x*9.,k),vec2(64.)))*step(abs(q.y-2.62),.11)*step(abs(q.x),.95); a=mix(a,hx(0xefe2c0),tx*sg);
  float sh=step(abs(q.x),1.25)*step(q.y,2.25)*step(.12,q.y); if(k==1){ float lv=fract(q.y*11.); a=mix(a,hx(0x9aa0a0)*(.6+.5*lv)*(1.+.8*n),sh); r=mix(r,.5,sh); h=mix(h,.02+.01*lv,sh);} else { float fr=max(step(1.18,abs(q.x)),max(step(abs(q.x-.35),.04),step(abs(q.y-.6),.03))); vec3 g=mix(hx(0x181410),hx(0x5a4020),ss(1.2,.2,length(q-vec2(-.3,1.5)))); g=mix(g,hx(0xd0a060),step(.62,vn(q*vec2(8.,6.)+float(k)*9.,vec2(64.)))*.5*step(q.y,1.6)); a=mix(a,mix(g,bc,fr),sh); r=mix(r,mix(.12,.7,fr),sh); h=mix(h,mix(-.02,.02,fr),sh); }`;
F.STREET = `
  vec2 q=vec2(28.,36.); vec2 p=u*q; p.x+=.5*mod(floor(p.y),2.); vec2 id=wr(floor(p),q), bf=fract(p); float d=sdBox(bf-.5,vec2(.4,.36))+.08*fb(u,60.,3); float bm=ss(.1,.0,d); float n=fb(u,3.,6), f=fb(u+.2,60.,3); float rn=h1(id+3.); a=mix(hx(0x5d5850),hx(0x857c70),rn)*(1.+.5*n+.4*f); a=mix(hx(0x38332d),a,bm); h=.012*bm*(1.-.6*dot(bf-.5,bf-.5)*2.)+.003*(rn-.5); r=.75+.15*n;`;
F.PLAIN = `
  float n=fb(u,4.,5), f=fb(u+.3,50.,3); a=vec3(.93)*(1.+.12*n+.1*f); h=.00025*fb(u+.5,24.,4)+.00008*f; r=.52+.2*n+.1*f;`;
F.YARN = `
  float x=u.x*10., y=u.y*2.; float s=u.x*12.+u.y*2.; float fr=fract(s), id=floor(s); float a1=(fr-.5)*2.; float ply=sin((u.y*24.+fr*1.6)*6.2832+id*2.); float rd=sqrt(max(0.,1.-a1*a1)); h=.004*rd+.0011*ply*rd+.0005*fb2(u,vec2(80.,60.),3); a=vec3(.92)*(.45+.55*rd)*(.85+.2*ply)*(1.+.4*fb2(u+.3,vec2(90.,40.),3)); r=.97;`;
F.GLASS = `
  float n=fb(u,3.,6), f=fb(u+.2,30.,4); a=vec3(.95)*(1.+.15*n); float ds=ss(.05,.4,fb2(u+vec2(0.,.3),vec2(16.,2.),4)+.6*fb(u+.5,4.,4)); a=mix(a,a*.6+hx(0x8a7c68)*.35,ds*.35); h=.0009*fb(u+.8,2.,2); r=.07+.28*ds+.05*f;`;
F.RUBBLE = `
  vec3 v=vor(u*9.+.35*fb(u,9.,4),vec2(9.)); float n=fb(u,8.,6), f=fb(u+.3,60.,4); float bm=ss(.03,.16,v.y-v.x+.05*n); a=mix(hx(0x8f8069),hx(0xc2b294),v.z)*(1.+.6*n+.4*f); a=mix(hx(0x9d927e)*(1.+.5*f)*.8,a,bm); h=.02*bm*(1.-v.x*.6)+.004*n+.0015*f; r=.92;`;

F.WAVES = `
  vec2 w=u+.02*vec2(fb(u,5.,3),fb(u+.5,5.,3)); float h0=0., am=1.; for(int i=0;i<5;i++){ float s=float(4+i*6); float n=gn(w*vec2(s,s*1.5)+float(i)*3.,vec2(s,s*1.5)); /* whole numbers, or the tile shows a seam */  h0+=am*(1.-2.*abs(n)); am*=.58; } h=.16*h0+.05*fb(u+.3,40.,4); a=vec3(.5); r=.1;`;

// close-up relief. h in metres, r around .5
F.MMIN = `
  float n=fb(u,6.,4), g=fb(u+.2,170.,3); vec3 v=vor(u*150.+.4*g,vec2(150.)); float gr=ss(.6,.1,v.x)*step(.35,v.z); h=.00045*fb(u+.4,14.,5)+.00026*g+.00013*gr; float sz=vn(u*13.+3.,vec2(13.)); float pt=1.-ss(.0,.05+.30*sz*sz,vor(u*52.+.9*fb(u,60.,3),vec2(52.)).x+.16*g); h-=.0004*pt;
  float c=crack(u,4.,.020)*ss(-.02,.20,fb(u+.6,3.,3)); h-=.0006*c; r=.5+.30*n+.22*g+.22*c+.16*pt-.10*gr;`;
F.MCLAY = `
  float n=fb(u,5.,5), g=fb(u+.2,140.,3), wv=fb2(u,vec2(9.,120.),3); h=.00028*fb(u+.4,16.,5)+.00018*g+.00014*wv; float sz=vn(u*11.+3.,vec2(11.)); float pt=1.-ss(.0,.03+.24*sz*sz*sz*sz,vor(u*80.+.9*fb(u,90.,3),vec2(80.)).x+.14*g); h-=.0004*pt; float c=crack(u+.3,9.,.016)*ss(.04,.24,fb(u+.7,4.,3)); h-=.00028*c; r=.5+.42*n+.2*g+.2*pt+.15*c;`;
F.MWOOD = `
  float w=fb2(u,vec2(5.,2.),3); vec2 p=u+vec2(.012*w,0.); float a1=fb2(p,vec2(90.,2.),4), a2=fb2(p+.3,vec2(260.,9.),2); h=.0008*a1+.0004*a2; float ck=ss(.24,.36,fb2(p+.6,vec2(110.,3.),2)); h-=.0011*ck; r=.5+.5*a1+.2*a2+.2*ck;`;
F.MMETAL = `
  float n=fb(u,5.,5), g=fb(u+.2,90.,3); h=.00016*fb(u+.4,34.,3)+.00005*g; r=.5+.5*n+.12*g; for(int i=0;i<4;i++){ float a=float(i); vec2 q=vec2(u.x*(i<2?3.:1.)+u.y*(i==1?-2.:i==3?3.:1.),u.y*(i<2?1.:2.)-u.x*(i==2?1.:0.)); float s=ss(.955,.99,1.-abs(gn(q*vec2(3.,34.)+a*5.,vec2(3.,34.))))*ss(.10,.32,gn(q*vec2(5.,17.)+a*9.,vec2(5.,17.))); h-=.00012*s; r+=.16*s; } float d=1.-ss(.0,.5,vor(u*12.,vec2(12.)).x); h-=.0010*d*step(.75,vn(u*6.+.5,vec2(6.)));`;

const NAMES = ['CLAY', 'PLASTER', 'BRICKED', 'BRICK', 'CONCRETE', 'FELT', 'RUST', 'PAINT', 'WOOD', 'STONE', 'LEAD', 'PAVE', 'KILIM', 'FABRIC', 'IZNIK', 'ROOF', 'FACADE', 'FACADE2', 'STREET', 'PLAIN', 'YARN', 'FACADE3', 'GLASS', 'RUBBLE', 'WAVES'];
const REAL = { 16: 5.8, 17: 5.8, 21: 5.8 };

const tick = () => new Promise(r => setTimeout(r, 0));
export async function bakeTextures(renderer, size, onStep) {
  const VS = 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scene = new THREE.Scene(), cam = new THREE.Camera(); quad.frustumCulled = false; scene.add(quad);
  const mic = gfx.micro ? MICRO : [], all = LAYERS + mic.length, mkArr = n => { const rt = new THREE.WebGLArrayRenderTarget(size, size, n, { depthBuffer: false }); const t = rt.texture; t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.mipmapsAutoUpdate = false; t.anisotropy = Math.min(size > 600 ? 8 : 4, renderer.capabilities.getMaxAnisotropy()); return rt; };
  const alb = mkArr(LAYERS), nrm = mkArr(all);
  const tmp = new THREE.WebGLRenderTarget(size, size, { count: 2, type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const post = (out) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { A: { value: tmp.textures[0] }, B: { value: tmp.textures[1] }, px: { value: 1 / size }, dx: { value: 1 } }, vertexShader: VS, fragmentShader: `precision highp float; in vec2 vUv; layout(location=0) out vec4 o; uniform sampler2D A,B; uniform float px,dx; float H(vec2 d){ return texture(B, vUv+d*px).r; }\n void main(){ ${out} }` });
  const pA = post('vec4 a=texture(A,vUv); o=vec4(sqrt(clamp(a.rgb,0.,1.)), texture(B,vUv).g);');
  const pN = post(`float gx=(H(vec2(1,0))-H(vec2(-1,0)))+.5*(H(vec2(1,1))-H(vec2(-1,1))+H(vec2(1,-1))-H(vec2(-1,-1))), gy=(H(vec2(0,1))-H(vec2(0,-1)))+.5*(H(vec2(1,1))-H(vec2(1,-1))+H(vec2(-1,1))-H(vec2(-1,-1)));
    vec3 n=normalize(vec3(-gx/(4.*dx), -gy/(4.*dx), 1.)); float c=H(vec2(0)), ao=0.; for(int i=0;i<16;i++){ float a=float(i)*2.4, rr=(1.5+float(i)*.9)*max(1.,1./(px*1024.)); vec2 d=vec2(cos(a),sin(a))*rr; ao+=clamp((H(d)-c)/(rr*dx)*1.2,0.,1.); } ao=1.-clamp(ao/16.*1.6,0.,.85); o=vec4(n.xy*.5+.5, clamp(texture(A,vUv).a,0.03,1.), ao);`);
  const oldT = renderer.getRenderTarget(), oldTM = renderer.toneMapping, ac = renderer.autoClear; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = false;
  const mats = NAMES.concat(mic).map((nm, i) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS, fragmentShader: `${LIB}\nin vec2 vUv; layout(location=0) out vec4 oA; layout(location=1) out vec4 oB;\nvoid main(){ vec2 u=vUv; vec3 a=vec3(.5); float h=0., r=.8, m=0.;\n${F[nm]}\n oA=vec4(max(a,0.),clamp(r,.03,1.)); oB=vec4(h,m,0.,1.); }` }));
  // compile in parallel where the driver allows it
  if (renderer.compileAsync) { const g = new THREE.Group(); mats.forEach(m => { const q = new THREE.Mesh(quad.geometry, m); q.frustumCulled = false; g.add(q); }); const s2 = new THREE.Scene(); s2.add(g); renderer.setRenderTarget(tmp); await renderer.compileAsync(s2, cam); }
  for (let i = 0; i < all; i++) {
    quad.material = mats[i]; renderer.setRenderTarget(tmp); renderer.render(scene, cam);
    const dx = (i < LAYERS ? REAL[i] || TILE_M[i] : MICRO_M) / size; if (i === LAYERS - 1) alb.texture.mipmapsAutoUpdate = true; if (i === all - 1) nrm.texture.mipmapsAutoUpdate = true;
    if (i < LAYERS) { quad.material = pA; renderer.setRenderTarget(alb, i); renderer.render(scene, cam); } pN.uniforms.dx.value = dx; quad.material = pN; renderer.setRenderTarget(nrm, i); renderer.render(scene, cam);
    if (onStep) onStep((i + 1) / all); if (i % 3 === 2) await tick();
  }
  renderer.setRenderTarget(oldT); renderer.toneMapping = oldTM; renderer.autoClear = ac; tmp.dispose(); mats.forEach(m => m.dispose()); pA.dispose(); pN.dispose();
  return { albedo: alb.texture, normal: nrm.texture, targets: [alb, nrm] };
}
