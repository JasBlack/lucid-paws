// One MeshStandardMaterial for the whole world: layered procedural textures, heightfield AO, static far shadows, aerial perspective.
import * as THREE from 'three';
import { SKY_GLSL } from './sky.js';
import { LAYERS, L, TILE_M } from './util.js';
import { gfx } from '../gfx.js';
import { MICRO_M } from './texgen.js';
import { sunU, SOFTSUN } from './softsun.js';
import { nightShader } from './levels/night-light.js';
// close-up relief per texture layer: which of the four fine tiles (0 mineral, 1 fired clay, 2 fibre, 3 metal and enamel) and how strong
// Water: a wave seen from its back cannot be seen at all, the one in front hides it. Without this such a slope mirrors what lies under the horizon, in flat patches with a hard edge.
// Slopes that lean away from the eye are eased towards the steepest one that still mirrors the sky (half the angle of the look), without a break.
const CALM = /* glsl */`{ vec3 V=cameraPosition-vWp, n=inverseTransformDirection(normal,viewMatrix); float l=max(length(V.xz),1e-4), lim=.46*max(V.y,0.)/l+.004; vec2 d=V.xz/l, g=n.xz/max(n.y,.05); float p=dot(g,d); if(p<0.) g+=d*(lim*(exp(p/lim)-1.)-p); normal=normalize((viewMatrix*vec4(g.x,1.,g.y,0.)).xyz); }`;
// the sun on the water: a glint may sparkle, but a whole slope of it must not burn out to a flat white patch
const EASE = '{ vec3 s=reflectedLight.directSpecular; float l=dot(s,vec3(.33))+1e-4; outgoingLight+=s*(.34*log(1.+l)/l-1.); }';
const FINE = { CLAY: [1, 1], PLASTER: [0, .85], BRICKED: [0, .85], BRICK: [0, 1], CONCRETE: [0, 1.1], FELT: [0, .6], RUST: [3, 1.2], PAINT: [3, 1], WOOD: [2, 1], STONE: [0, 1.1], LEAD: [3, 1.3], PAVE: [1, 1], KILIM: [2, .5], FABRIC: [2, .4], IZNIK: [1, .22], ROOF: [1, 1], FACADE: [0, .8], FACADE2: [0, .8], STREET: [0, 1], PLAIN: [3, .8], YARN: [2, .5], FACADE3: [0, .5], GLASS: [3, .25], RUBBLE: [0, 1], WAVES: [0, 0] };
const table = (n, f) => `const float ${n}[${LAYERS}]=float[${LAYERS}](${Object.keys(L).sort((a, b) => L[a] - L[b]).map(k => f(k, L[k]).toFixed(3)).join(',')});`;
export function createMaterials({ trip, quality, tex, sky, sunDir, level }) {
  const hi = quality === 'high', lo = quality === 'low', one = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); one.needsUpdate = true;
  const mic = gfx.micro, soft = gfx.soft, sss = gfx.sss, rim = gfx.rim; const U = {
    tAlb: { value: tex.albedo }, tNrm: { value: tex.normal }, tSky: { value: sky.texture }, uSunD: { value: sunDir }, uWT: { value: 0 }, uNear: { value: new THREE.Vector4(0, 0, 0, 16) },
    tHgt: { value: one }, uHB: { value: new THREE.Vector4(0, 0, 1, 1) }, uHO: { value: new THREE.Vector2(0, 0) }, tS1: { value: null }, tS2: { value: null }, mS1: { value: new THREE.Matrix4() }, mS2: { value: new THREE.Matrix4() }, uFog: { value: new THREE.Vector2(1 / 1500, 1) }, uPush: { value: new THREE.Vector4(0, -99, 0, 0) },
  };
  const nt = level?.night ? nightShader(level.night, quality, U) : null, N_ = (k, d = '') => nt ? nt[k] : d; // level.night: wet stone, lit windows, lamp pools (levels/night-light.js). Without it not one character of the shader changes
  const VP = `attribute float aLayer; attribute vec4 aTint; flat varying float vLay; varying vec4 vTint; varying vec2 vUvw; varying vec3 vWp; flat varying float vLift; uniform float uWT; uniform vec4 uPush;\n${N_('vp')}`;
  const VM = lit => `
    vec4 wP = vec4(position,1.);
    #ifdef USE_INSTANCING
      wP = instanceMatrix * wP;
    #endif
    wP = modelMatrix * wP; vWp = wP.xyz; ${N_('lay', 'vLay = aLayer;')} vLift = 0.; vTint = vec4(aTint.rgb*aTint.rgb, aTint.a);
    vUvw = uv;
    #ifdef USE_INSTANCING
      vLift = .085; vUvw += fract(instanceMatrix[3].xz*vec2(3.71,7.13));
    #endif
    #ifdef SOFT
      vec3 wo = vec3(sin(uWT*1.9+vWp.x*1.7+vWp.z)+.5*sin(uWT*4.3+vWp.z*5.+vWp.y*3.), .35*sin(uWT*3.1+vWp.x*4.), cos(uWT*1.5+vWp.z*1.3)+.5*sin(uWT*5.1+vWp.x*6.)) * .012 * aTint.a;
      vec3 pd = vWp - uPush.xyz; float pw = smoothstep(.34,.05,length(pd)) * aTint.a; wo += normalize(pd+vec3(0.,.001,0.))*pw*.16;
      transformed += (vec4(wo,0.) * modelMatrix).xyz;
    #endif`;
  const FP = /* glsl */`
    flat varying float vLay; varying vec4 vTint; varying vec2 vUvw; varying vec3 vWp; flat varying float vLift;
    uniform highp sampler2DArray tAlb, tNrm; uniform sampler2D tHgt; uniform highp sampler2DShadow tS1, tS2; uniform mat4 mS1, mS2; uniform vec4 uHB, uNear; uniform vec2 uHO, uFog; uniform vec3 uSunD; uniform float uWT;
    ${SKY_GLSL}
    float wAO, wRough, wMetal; vec3 wNt; float wCav; float wRim=0.;${N_('fp')}
    float hOcc(vec3 p, vec3 n, float r, float lod){ vec3 q=p+n*r*.62; q.y+=vLift; float s=0.; vec2 nh=n.xz; for(int i=0;i<4;i++){ vec2 o=i==0?vec2(.92,.38):i==1?vec2(-.38,.92):i==2?vec2(-.92,-.38):vec2(.38,-.92); o-=min(0.,dot(o,nh))*nh; float h=textureLod(tHgt,(q.xz+o*r-uHO)/uHB.zw,lod).r+uHB.x; s+=clamp((h-q.y)/r+.5,0.,1.); } return s*.25; }
    float heightAO(vec3 p, vec3 n){ vec2 t=(p.xz-uHO)/uHB.zw; float e=smoothstep(0.,.02,min(min(t.x,t.y),min(1.-t.x,1.-t.y))); if(e<=0.) return 1.; float o=0.;
      ${lo ? 'o=hOcc(p,n,.5,2.)*.95;' : hi ? 'float a=hOcc(p,n,.13,.3), b=hOcc(p,n,.5,1.8), c=hOcc(p,n,1.7,3.6); o=1.-(1.-a*.55)*(1.-b*.62)*(1.-c*.62);' : 'float b=hOcc(p,n,.3,1.2), c=hOcc(p,n,1.3,3.2); o=1.-(1.-b*.75)*(1.-c*.65);'}
      float own=textureLod(tHgt,(p.xz+n.xz*.22-uHO)/uHB.zw,0.).r+uHB.x-p.y-vLift; o=mix(o,.32,smoothstep(.7,1.8,own)); return 1.-e*min(o,.88); }
    float st(sampler2DShadow t, mat4 m, vec3 p, float px){ vec4 c=m*vec4(p,1.); vec3 q=c.xyz; if(any(lessThan(q,vec3(.001)))||any(greaterThan(q,vec3(.999)))) return 1.; ${lo ? 'return texture(t,q);' : 'if(distance(p,cameraPosition)>90.) return texture(t,q); vec2 s=vec2(px); return .25*(texture(t,vec3(q.xy+s*vec2(.9,.35),q.z))+texture(t,vec3(q.xy+s*vec2(-.35,.9),q.z))+texture(t,vec3(q.xy+s*vec2(-.9,-.35),q.z))+texture(t,vec3(q.xy+s*vec2(.35,-.9),q.z)));'} }
    float farSun(vec3 p, vec3 n){
      #ifndef SOFT
        if(dot(n,uSunD)<-.25) return 0.; // turned away from the sun: no need to ask the shadow maps
      #endif
      vec3 q=p+n*.10+uSunD*.05; float s2=st(tS2,mS2,p+n*.35+uSunD*.4,1./4096.); vec3 d=p-uNear.xyz; d-=uSunD*dot(d,uSunD); float w=smoothstep(uNear.w*.82,uNear.w*.97,length(d)); if(w<=0.) return s2; return s2*mix(1.,st(tS1,mS1,q,1./4096.),w); }
    vec3 aerial(vec3 c, vec3 wp){ vec3 v=wp-cameraPosition; float d=length(v); v/=d; float f=1.-exp(-pow(d*uFog.x,1.15)*uFog.y*exp(-max(wp.y-10.,0.)*.006)); vec3 a=vec3(v.x,max(v.y,.035),v.z); vec3 fc=skyAt(normalize(a),4.5); return mix(c+fc*wRim,fc,f); }   // at a grazing angle a surface mirrors the sky right behind it, which is the haze colour just looked up
  `;
  const MIC_PARS = mic ? `${table('MT', (k, i) => (i >= 16 && i <= 21 && i !== 18 && i !== 19 && i !== 20 ? 2.95 : TILE_M[i]) / MICRO_M)} ${table('MF', k => LAYERS + FINE[k][0])} ${table('MS', k => FINE[k][1])}` : '';
  // grain, pits and hair cracks up close; worn pale edges, dust in the corners and rain streaks further out
  const MICROS = opt => /* glsl */`
        { int L=int(vLay+.5); float wD=length(vViewPosition), mk=smoothstep(7.,2.2,wD)*smoothstep(.08,.5,wRough)*MS[L]*(${opt.fine || '1.'}), mc=1.; vec2 mu=vUvw*MT[L], d1=dFdx(mu), d2=dFdy(mu);
          vec3 n1=dFdx(normal), n2=dFdy(normal), p1=dFdx(-vViewPosition), p2=dFdy(-vViewPosition); float mac=texture(tAlb,vec3(vWp.zx*.23+vWp.y*.31,1.)).g; float grit=.5;
          if(mk>.004){ vec4 m=textureGrad(tNrm,vec3(mu,MF[L]),d1,d2); vec2 b=m.xy*2.-1.; mc=m.a; grit=m.b;
            ${mic > 1 ? 'float m2=smoothstep(3.6,1.2,wD); if(m2>.01){ mat2 R=mat2(.8,.6,-.6,.8)*2.31; vec4 q=textureGrad(tNrm,vec3(R*mu+.37,MF[L]),R*d1,R*d2); b+=((q.xy*2.-1.)*mat2(.8,.6,-.6,.8))*.7*m2; mc*=mix(1.,q.a,.6*m2); grit+=(q.b-.5)*.5*m2; }' : ''}
            wNt.xy+=b*mk*${mic > 1 ? '1.15' : '1.'}; wNt=normalize(wNt); roughnessFactor+=(grit-.5)*.55*mk; diffuseColor.rgb*=1.+(mc-.93)*.8*mk; }
          float crev=smoothstep(.80,.35,wCav); roughnessFactor+=.10*crev; diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.78,.76),crev*.55);   // dirt stays in the joints
          ${opt.soft ? '' : `
          float up=wNg.y, kv=(dot(n1,p1)+dot(n2,p2))/max(dot(p1,p1)+dot(p2,p2),1e-9), nz=clamp((mac-.80)*4.+(grit-.5)*1.6+.5,0.,1.), ed=smoothstep(14.,40.,kv)*smoothstep(16.,5.,wD)*(${opt.fine || '1.'});   // the chamfer of an edge bends the normal within a centimetre
          bool paint=L==7||L==6||L==10; if(ed>.01&&(MF[L]!=${(LAYERS + 2).toFixed(1)}||L==8)){ float w=ed*smoothstep(.25,.75,nz+ed*.25);
            if(paint){ w*=smoothstep(.74,.92,nz)*smoothstep(75.,45.,kv); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.43,.45),w*.8); metalnessFactor=mix(metalnessFactor,.8,w); roughnessFactor=mix(roughnessFactor,.36,w); }
            else { diffuseColor.rgb=mix(diffuseColor.rgb,min(diffuseColor.rgb*1.30+.035,vec3(.86)),w*.75); roughnessFactor-=.13*w; } }
          float wall=smoothstep(.45,.2,abs(up)); if(wall>.01&&wD<90.&&L!=8&&L!=22&&vTint.a>.3){ vec2 h=vec2(dot(vWp.xz,vec2(-wNg.z,wNg.x)),vWp.y); float st=textureLod(tAlb,vec3(h*vec2(.43,.028),4.),clamp(log2(wD*.35),0.,6.)).g; st=(st-.82)*wall*smoothstep(90.,40.,wD); diffuseColor.rgb*=1.+st*.42; roughnessFactor-=st*.35; }`}
          if(L==22) roughnessFactor=mix(roughnessFactor,.34,smoothstep(3.,16.,wD));   // from afar the dirt on a pane is one soft sheen, not sparkling streaks
          vec3 nx=dFdx(wNt), ny=dFdy(wNt); float r2=roughnessFactor*roughnessFactor; roughnessFactor=pow(r2*r2+min(.12,(dot(nx,nx)+dot(ny,ny))*.35),.25); }`;   // bumps finer than a pixel become a wider highlight, not a twinkle
  // light through cloth and leaves: what leaves on the shaded side has passed the dye twice, so its colour is deeper; looking towards the sun it flares up around it, folds and seams stay dark
  const THROUGH = `{ vec3 Lv=directionalLights[0].direction, al=diffuseColor.rgb; float nb=saturate(dot(-normal,Lv)); int lt=int(vLay+.5); if(nb>0.&&(lt==12||lt==13||lt==14||lt==19||lt==20)){ /* cloth, yarn, leaves and the bazaar's painted roof glass: not the clay pot */ vec3 dy=mix(al,al*al/(max(al.r,max(al.g,al.b))+.02),.35); float thin=mix(.45,1.1,wCav)${soft ? '*wSunN' : ''}; if(lt==14) thin*=.55;
      float fw=${sss > 1 ? 'pow(saturate(dot(normalize(vViewPosition),-normalize(Lv+normal*.30))),5.)' : '.12'}; reflectedLight.directDiffuse+=directionalLights[0].color*wSun*dy*thin*(.27*nb+.58*fw*sqrt(nb)); } }`;
  // sunlight: the near map with its penumbra, one value for the whole block of four pixels
  const NEAR = opt => soft && !opt.water ? `float wSunN=1.;
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        { vec3 Ls=cross(uSunX,uSunY); if(receiveShadow&&wSun>.004${opt.soft ? '' : '&&dot(wNg,Ls)>-.05'}) wSunN=softSun(directionalShadowMap[0],${opt.soft ? '-.0015' : '-.00012'},vDirectionalShadowCoord[0],${opt.soft ? 'Ls' : 'wNg'},Ls); wSunN=quadMean(wSunN); }
      #endif
` : '';
    function make(opt = {}) {
    const m = new THREE.MeshStandardMaterial({ side: opt.soft ? THREE.DoubleSide : THREE.FrontSide, envMap: sky.env, envMapIntensity: 1, fog: false }); m.name = opt.soft ? 'world-soft' : 'world';
    if (opt.soft) m.defines = { ...m.defines, SOFT: 1 }; if (opt.soft) m.shadowSide = THREE.DoubleSide;
    if (opt.extra) opt.extra(m);
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, opt.uniforms || {}); if (soft && !opt.water) Object.assign(sh.uniforms, sunU);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VP + (opt.vp || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VM() + (opt.vm || ''));
      let f = sh.fragmentShader; f = f.replace('#include <common>', '#include <common>\n' + FP + (opt.water ? '' : MIC_PARS) + (opt.fp || '')); if (soft && !opt.water) f = f.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0\n' + SOFTSUN(...[0, [0, 11], [8, 12], [12, 20]][soft]) + '\n#endif\n');
      f = f.replace('#include <map_fragment>', `#include <map_fragment>
        { int L=int(vLay+.5); float l=float(L); vec2 uvw=vUvw, dx=dFdx(vUvw), dy=dFdy(vUvw);
          if(L==16||L==17||L==21){ vec2 id=floor(uvw), fr=uvw-id; float pk=floor(id.x/64.); uint hh=uint(int(id.x)*73+int(id.y)*179+int(pk)*31); hh=(hh^61u)^(hh>>16u); hh*=9u; hh^=hh>>4u; hh*=0x27d4eb2du; hh^=hh>>15u; float c=mod(L==21?float(hh&3u):((hh>>4u)&255u)<175u?pk:float(hh&3u),4.); ${N_('bay')}uvw=(vec2(mod(c,2.),floor(c*.5))+clamp(fr,.006,.994))*.5; dx*=.5; dy*=.5; }
          vec4 A=textureGrad(tAlb,vec3(uvw,l),dx,dy), N=textureGrad(tNrm,vec3(uvw,l),dx,dy);
          float mac=texture(tAlb,vec3(vWp.xz*.061+vWp.y*.047,1.)).g, mac2=texture(tAlb,vec3(vWp.zx*.0137-vWp.y*.021,4.)).g;
          ${lo ? '' : `if(L==0||L==1||L==4||L==6||L==7||L==19||L==22||L==23||L==18){ mat2 R=mat2(.8,.6,-.6,.8); float k=smoothstep(.80,.93,mac); if(k>.01){ vec4 A2=textureGrad(tAlb,vec3(R*uvw*.83+vec2(.37,.71),l),R*dx*.83,R*dy*.83), N2=textureGrad(tNrm,vec3(R*uvw*.83+vec2(.37,.71),l),R*dx*.83,R*dy*.83); N2.xy=(N2.xy-.5)*R+.5; A=mix(A,A2,k); N=mix(N,N2,k); } }`}
          vec3 c=A.rgb*A.rgb; ${level?.paint ? `{ const vec4 PT[25]=vec4[25](${Array.from({ length: 25 }, (_, i) => { const k = Object.keys(L).find(k => L[k] === i), v = level.paint[k] || [1, 1, 1, 0]; return `vec4(${v.map(x => (+x).toFixed(3)).join(',')})`; }).join(',')}); vec4 pt=PT[int(vLay+.5)]; c=mix(c,vec3(dot(c,vec3(.3,.55,.15))),pt.w)*pt.rgb; }` : ''} c*=vTint.rgb; float v=.72+.75*(mac*mac-.55)+.28*mac2; c*=mix(1.,v+.12,${opt.soft ? '.7' : '1.'});
          diffuseColor.rgb*=c; wNt=vec3(N.xy*2.-1.,0.); wNt.z=sqrt(max(0.,1.-dot(wNt.xy,wNt.xy))); wRough=${mic ? 'clamp(N.b+(mac-.84)*.30+(mac2-.84)*.25,.03,1.)' : 'N.b'}; wMetal=A.a; wCav=N.a; ${N_('map')}${opt.mapTail || ''} }`);
      f = f.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor=wRough;`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor=wMetal;');
      f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 wNg=inverseTransformDirection(normal,viewMatrix);${mic && !opt.water ? MICROS(opt) : ''}
        { vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(vUvw), s1=dFdy(vUvw); vec3 a=cross(q1,normal), b=cross(normal,q0); vec3 T=a*s0.x+b*s1.x, B=a*s0.y+b*s1.y; ${opt.water ? 'T=(viewMatrix*vec4(1.,0.,0.,0.)).xyz; B=(viewMatrix*vec4(0.,0.,-1.,0.)).xyz;' : ''} float dt=max(dot(T,T),dot(B,B)); float sc=dt==0.?0.:inversesqrt(dt); float fs=1.; normal=normalize(T*sc*wNt.x*fs+B*sc*wNt.y*fs+normal*wNt.z); }${opt.water ? CALM : ''}
        wAO=${opt.soft ? 'mix(1.,heightAO(vWp,vec3(0.,1.,0.)),.35)' : 'heightAO(vWp,wNg)'}; { float g=1.-wAO; diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.55,.47),g*g*.9*vTint.a); }${mic && !opt.water && !opt.soft ? 'roughnessFactor=clamp(roughnessFactor+.22*(1.-wAO)*smoothstep(.5,.95,wNg.y),.03,1.);' : ''}${opt.water ? '' : N_('wet')}`);
      let lf = THREE.ShaderChunk.lights_fragment_begin; if (nt) lf = nt.lights(lf); lf = lf.replace(/(getDirectionalLightInfo\( directionalLight, directLight \);)/, '$1\n\t\tdirectLight.color *= wSun;'); if (soft && !opt.water) lf = lf.replace(/\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*;/, 'wSunN;'); if (!lf.includes('wSun') || soft && !opt.water && !lf.includes('wSunN')) console.warn('world: directional light hook missing');
      f = f.replace('#include <lights_fragment_begin>', `float wSun=farSun(vWp,wNg);\n${NEAR(opt)}${lf}\n${N_('lamps')}${opt.soft ? '\n#if NUM_DIR_LIGHTS > 0\n' + (sss ? THROUGH : 'reflectedLight.directDiffuse += directionalLights[0].color*wSun*wTrans()*diffuseColor.rgb*saturate(dot(-normal,directionalLights[0].direction))*.30;') + '\n#endif\n' : ''}`);
      if (opt.soft) f = f.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n float wTrans(){ return .9; }`);
      f = f.replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { float ao=wAO*mix(1.,wCav,.85); vec3 al=diffuseColor.rgb; vec3 mb=max(vec3(ao),((ao*(2.0404*al-.3324)+(-4.7951*al+.6417))*ao+(2.7552*al+.6903))*ao); reflectedLight.indirectDiffuse*=mb; reflectedLight.indirectSpecular*=mix(ao*ao,1.,.35*ao); reflectedLight.directSpecular*=mix(.4,1.,wCav); if(int(vLay+.5)==22) reflectedLight.directSpecular*=mix(1.,.38,smoothstep(3.,16.,length(vViewPosition))); reflectedLight.directDiffuse*=mix(.72,1.,wCav); }`);
      f = f.replace('#include <opaque_fragment>', `${opt.water ? EASE : ''}${N_(opt.water ? 'water' : 'emit')}${opt.lightTail || ''}\n${rim && !opt.water ? ' { float nv=saturate(dot(normalize(normal+nonPerturbedNormal),normalize(vViewPosition))); wRim=.085*pow(1.-nv,4.)*wAO*mix(.4,1.,wCav)*smoothstep(70.,12.,length(vViewPosition)); }\n' : ''} outgoingLight=aerial(outgoingLight,vWp);\n#include <opaque_fragment>`);
      sh.fragmentShader = f;
    };
    m.customProgramCacheKey = () => 'world' + (opt.key || '') + (opt.soft ? 's' : '') + (nt ? 'N' : '') + quality + mic + soft + sss + rim;
    trip.patch(m); return m;
  }
  return { U, make, hard: make(), soft: make({ soft: true }) };
}
