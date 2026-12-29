// HDR post chain. Level 0: scene (MSAA half-float) -> bloom pyramid + light shafts -> develop (DoF, bloom, AgX, grade, grain).
// Trip adds two passes: half-res edge trails (feedback) and a compose pass (mandala sky, colour separation, palette drift).
import * as THREE from 'three';
import { common, PULSES } from './glsl.js';
import { sky } from './sky.js';
import { skyScenes } from './skyscenes.js';
import { gfx } from '../gfx.js';

const vs = /* glsl */`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const depthLib = /* glsl */`
uniform highp sampler2D tDepth; uniform highp mat4 uInvProj, uCamW; uniform highp vec2 uNF; 
float linZ(float d){ float n=uNF.x,f=uNF.y; return n*f/(f-d*(f-n)); }
vec3 viewRay(vec2 uv){ vec4 v=uInvProj*vec4(uv*2.-1.,1.,1.); v.xyz/=v.w; return v.xyz/-v.z; }   // z = -1
float skyMask(float d){ return smoothstep(.80,.92,linZ(d)/uNF.y); }
`;

export function createPost({ renderer, uniforms, quality, look, own = s => s }) {
  const quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false; quadScene.add(quad);
  function fsq(material, target) { quad.material = material; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); }

  const HF = THREE.HalfFloatType, low = quality === 'low';
  const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: HF, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o });
  const depth = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); depth.minFilter = depth.magFilter = THREE.NearestFilter;
  const rtScene = rt({ samples: low ? 2 : 4, depthBuffer: true, depthTexture: depth });
  const LEVELS = low ? 4 : 6, down = [], up = [];
  for (let i = 0; i < LEVELS; i++) { down.push(rt()); if (i < LEVELS - 1) up.push(rt()); }
  const rtShaft = rt(), AO = gfx.ao, VOL = gfx.vol, rtAO = AO ? [rt(), rt()] : null, rtVol = VOL ? [rt(), rt()] : null; let volOn = false, saving = false; let rtTrip = null, trail = null, trailI = 0, W = 4, H = 4;

  const cam = { tDepth: { value: depth }, uInvProj: { value: new THREE.Matrix4() }, uCamW: { value: new THREE.Matrix4() }, uNF: { value: new THREE.Vector2(0.1, 1000) }, uTexel: { value: new THREE.Vector2() }, uSunScr: { value: new THREE.Vector4() }, uCatScr: { value: new THREE.Vector4() }, uDt: { value: 0.016 } };
  const mat = (fragmentShader, u = {}, defines = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: own(fragmentShader), uniforms: { ...uniforms, ...cam, ...u }, defines, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
  const T = () => ({ value: null });

    // a single broken pixel (infinite, or no number at all) would be spread over the whole picture by the glow: it is taken out where the picture is read
  const SOUND = 'float sound1(float v){ uint b=floatBitsToUint(v); if((b&0x7f800000u)==0x7f800000u) return b==0x7f800000u ? 400. : 0.; return clamp(v,0.,400.); } vec3 sound(vec3 c){ return vec3(sound1(c.r),sound1(c.g),sound1(c.b)); }';   // infinite: as bright as can be. No number: dark
  // --- bloom: 13-tap downsample, tent upsample; the first step keeps only light above diffuse white, alpha carries visible sky for the shafts
  const mFirst = mat(/* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel; uniform float uThresh; ${depthLib} ${SOUND}
    vec3 pre(vec3 c){ c=min(sound(c),vec3(40.)); float l=max(c.r,max(c.g,c.b)); float k=max(0.,l-uThresh); k=k*k/(k+.9); return c*k/max(l,1e-4)/(1.+.06*l); }
    void main(){ vec2 t=uTexel; vec3 s=vec3(0.); float w=0.;
      for(int j=0;j<2;j++) for(int i=0;i<2;i++){ vec3 c=pre(texture2D(tMap,vUv+(vec2(i,j)*2.-1.)*t).rgb); float q=1./(1.+max(c.r,max(c.g,c.b))); s+=c*q; w+=q; }
      gl_FragColor=vec4(s/w, skyMask(texture2D(tDepth,vUv).r)); }`, { tMap: T(), uThresh: look.bloomThreshold });
  const mDown = mat(/* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel;
    void main(){ vec2 t=uTexel; vec4 c=texture2D(tMap,vUv)*.125;
      c+=(texture2D(tMap,vUv+t*vec2(-1,-1))+texture2D(tMap,vUv+t*vec2(1,-1))+texture2D(tMap,vUv+t*vec2(-1,1))+texture2D(tMap,vUv+t*vec2(1,1)))*.125;
      c+=(texture2D(tMap,vUv+t*vec2(-2,0))+texture2D(tMap,vUv+t*vec2(2,0))+texture2D(tMap,vUv+t*vec2(0,2))+texture2D(tMap,vUv+t*vec2(0,-2)))*.0625;
      c+=(texture2D(tMap,vUv+t*vec2(-2,-2))+texture2D(tMap,vUv+t*vec2(2,-2))+texture2D(tMap,vUv+t*vec2(-2,2))+texture2D(tMap,vUv+t*vec2(2,2)))*.03125; gl_FragColor=c; }`, { tMap: T() });
  const mUp = mat(/* glsl */`varying vec2 vUv; uniform sampler2D tMap, tAdd; uniform vec2 uTexel; uniform vec3 uTint;
    void main(){ vec2 t=uTexel; vec3 c=texture2D(tMap,vUv).rgb*4.;
      c+=(texture2D(tMap,vUv+vec2(t.x,0)).rgb+texture2D(tMap,vUv-vec2(t.x,0)).rgb+texture2D(tMap,vUv+vec2(0,t.y)).rgb+texture2D(tMap,vUv-vec2(0,t.y)).rgb)*2.;
      c+=texture2D(tMap,vUv+t).rgb+texture2D(tMap,vUv-t).rgb+texture2D(tMap,vUv+vec2(t.x,-t.y)).rgb+texture2D(tMap,vUv+vec2(-t.x,t.y)).rgb;
      gl_FragColor=vec4(texture2D(tAdd,vUv).rgb+c/16.*uTint,1.); }`, { tMap: T(), tAdd: T(), uTint: { value: new THREE.Vector3(1, 1, 1) } });
  // --- crepuscular rays from the sky mask
  const mShaft = mat(/* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform vec4 uSunScr;
    void main(){ vec2 a=vec2(uSunScr.z,1.); vec2 d=(uSunScr.xy-vUv); float len=length(d*a); vec2 st=d/${low ? 14 : 24}.*min(1.,.85/max(len,1e-3));
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec2 p=vUv+st*j; float s=0.,w=0.,dc=1.;
      for(int i=0;i<${low ? 14 : 24};i++){ vec2 q=p; float in_=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.); float g=length((q-uSunScr.xy)*a);
        s+=texture2D(tMap,clamp(q,0.,1.)).a*in_*exp(-g*g*7.)*dc; w+=dc; dc*=.975; p+=st; }
      gl_FragColor=vec4(vec3(s/w*exp(-len*1.35)),1.); }`, { tMap: T() });

  // --- ambient occlusion from the depth picture (GTAO): horizon angles in a few slices round each pixel, half size. Red: open sky seen, green: distance for the upscale
  const ign = 'float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }';
  const mAO = AO ? mat(depthLib + ign + /* glsl */`varying vec2 vUv; uniform vec2 uTexel;
    vec3 P(vec2 uv){ vec2 s=vec2(textureSize(tDepth,0)); uv=(floor(uv*s+.01)+.5)/s; return viewRay(uv)*linZ(textureLod(tDepth,uv,0.).r); }   // always from the middle of a depth pixel: anything else makes flat floors shade themselves
    void main(){ vec3 p=P(vUv); float z=-p.z; if(z>48.){ gl_FragColor=vec4(1.,z,0.,1.); return; }
      vec3 l=P(vUv-vec2(uTexel.x,0.)), r=P(vUv+vec2(uTexel.x,0.)), b=P(vUv-vec2(0.,uTexel.y)), t=P(vUv+vec2(0.,uTexel.y));
      vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p, dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p, N=normalize(cross(dx,dy)), V=normalize(-p); p+=N*(z*.0016+.004/max(.12,dot(N,V)));
      float R=mix(.42,1.5,smoothstep(3.,26.,z)); vec2 f=.5/vec2(viewRay(vec2(1.,.5)).x,viewRay(vec2(.5,1.)).y); vec2 rs=min(R*f/z,vec2(.16)*vec2(f.x/f.y,1.));
      float n1=ign(gl_FragCoord.xy), n2=fract(n1*7.31+.37), vis=0.;
      for(int s=0;s<${[0, 2, 2, 3][AO]};s++){ float a=(float(s)+n1)*3.14159265/${[0, 2, 2, 3][AO]}.; vec2 o=vec2(cos(a),sin(a)); vec3 D=vec3(o,0.), T=D-dot(D,V)*V, ax=normalize(cross(D,V)), pN=N-ax*dot(N,ax); float ln=max(length(pN),1e-4), n=sign(dot(T,pN))*acos(clamp(dot(pN,V)/ln,-1.,1.));
        vec2 c=vec2(cos(n-1.5707963),cos(n+1.5707963));
        for(int j=0;j<${[0, 3, 4, 6][AO]};j++){ float k=(float(j)+n2)/${[0, 3, 4, 6][AO]}.; k=k*k+.02; vec2 q=o*(rs*k+uTexel*1.25); vec3 A=P(vUv-q)-p, B=P(vUv+q)-p; float la=max(length(A),1e-3), lb=max(length(B),1e-3); vec2 w=clamp(1.35-vec2(la,lb)/R*1.35,0.,1.); c=max(c,mix(vec2(cos(n-1.5707963),cos(n+1.5707963)),vec2(dot(A,V)/la,dot(B,V)/lb),w)); }
        float h1=n+max(-acos(clamp(c.x,-1.,1.))-n,-1.5707963), h2=n+min(acos(clamp(c.y,-1.,1.))-n,1.5707963), cn=cos(n), sn=sin(n);
        vis+=ln*.25*((cn+2.*h1*sn-cos(2.*h1-n))+(cn+2.*h2*sn-cos(2.*h2-n))); }
      vis=clamp(vis/${[0, 2, 2, 3][AO]}.,0.,1.); gl_FragColor=vec4(mix(vis,1.,smoothstep(24.,48.,z)),z,0.,1.); }`) : null;
  const mAOb = AO || VOL ? mat(/* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel;
    void main(){ vec4 c=texture2D(tMap,vUv); vec2 s=c.rb; float w=1.; for(int i=0;i<12;i++){ float a=float(i)*2.39996,q=sqrt((float(i)+1.)/12.)*2.6; vec4 t=texture2D(tMap,vUv+vec2(cos(a),sin(a))*q*uTexel); float k=max(0.,1.-abs(t.g-c.g)/(c.g*.02+.03)); s+=t.rb*k; w+=k; } s/=w; gl_FragColor=vec4(s.x,c.g,s.y,1.); }`, { tMap: T() }) : null;
  // --- light in the air: march from the eye to the first surface and ask the baked sun maps where the sun gets through. Red: scattered light, green: distance, blue: how much of the way is sunlit
  const mVol = VOL ? mat(depthLib + ign + /* glsl */`varying vec2 vUv; uniform highp sampler2DShadow tS1, tS2; uniform mat4 mS1, mS2; uniform vec3 uVSun, uVAir; uniform float uVT;
    float st(sampler2DShadow t, mat4 m, vec3 p){ vec3 q=(m*vec4(p,1.)).xyz; if(any(lessThan(q,vec3(.001)))||any(greaterThan(q,vec3(.999)))) return 1.; return texture(t,q); }
    void main(){ float z=linZ(texture2D(tDepth,vUv).r); vec3 ray=mat3(uCamW)*viewRay(vUv); float k=length(ray), far=min(z*k,uVAir.y); vec3 d=ray/k, o=uCamW[3].xyz; float j=ign(gl_FragCoord.xy), mu=dot(d,uVSun);
      float g=.62, ph=.25+.75*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.42, s=0., v=0., w=0., t0=0.;
      for(int i=0;i<${[0, 9, 14, 22][VOL]};i++){ float t=far*pow((float(i)+j)/${[0, 9, 14, 22][VOL]}.,1.5), dt=t-t0; t0=t; vec3 p=o+d*t; float L=st(tS1,mS1,p); if(L>0.) L*=st(tS2,mS2,p);
        float dn=exp(-max(p.y-uVAir.z,0.)*.045)*(.72+.28*sin(p.x*.83+1.7*sin(p.z*.61+uVT*.21)+p.y*1.1-uVT*.16)*sin(p.z*.47-p.x*.23+uVT*.11)); s+=L*dn*dt; v+=L*dt; w+=dt; }
      gl_FragColor=vec4((1.-exp(-s*uVAir.x))*ph,z,w>0.?v/w:1.,1.); }`, { tS1: T(), tS2: T(), mS1: { value: new THREE.Matrix4() }, mS2: { value: new THREE.Matrix4() }, uVSun: uniforms.tripSun, uVAir: { value: new THREE.Vector3(.010, 70, 20) }, uVT: uniforms.tripT }) : null;

  // --- trails: ribbons of palette light shed by silhouettes, carried outwards by a slow curl field
  const mTrail = mat(common + depthLib + SOUND + /* glsl */`varying vec2 vUv; uniform sampler2D tPrev; uniform vec2 uTexel; uniform vec4 uSunScr, uCatScr; uniform float uDt; uniform sampler2D tMap;
    void main(){ float f=uDt*60.*tripMotion; vec2 asp=vec2(uSunScr.z,1.); vec2 c=vec2(.5,.56); vec2 p=(vUv-c)*asp;
      float n=tripNoise(vec3(p*3.2,tripT*.16)), e=.02; vec2 cu=vec2(tripNoise(vec3(p*3.2+vec2(0.,e),tripT*.16))-n, n-tripNoise(vec3(p*3.2+vec2(e,0.),tripT*.16)))/e;
      float a=.0022*f*sin(tripT*.13); p=mat2(cos(a),sin(a),-sin(a),cos(a))*p*(1.-(.0062+.010*tripPeak)*f)+cu*(.00075+.0011*tripScene.x)*f;
      vec4 h=texture2D(tPrev,p/asp+c); h.rgb*=exp(-uDt*mix(3.2,1.15,tripL)); h.rgb=max(h.rgb-.0015*f,0.);
      vec2 t=uTexel; float d0=1./linZ(texture2D(tDepth,vUv).r);
      float l=1./linZ(texture2D(tDepth,vUv-vec2(t.x,0)).r), r=1./linZ(texture2D(tDepth,vUv+vec2(t.x,0)).r), b=1./linZ(texture2D(tDepth,vUv-vec2(0,t.y)).r), u=1./linZ(texture2D(tDepth,vUv+vec2(0,t.y)).r);
      float ed=max(abs(l+r-2.*d0),abs(b+u-2.*d0))/max(max(max(l,r),max(b,u)),d0); ed=smoothstep(.10,.40,ed);   // 1/z is linear on planes: only silhouettes survive
      float z=1./d0; float far=smoothstep(12.,26.,z)*smoothstep(80.,40.,z);
      vec3 col=tripRamp(z*.035-tripT*.05+vUv.y*.4+.2);
      float k=ed*.42*far*smoothstep(.3,.9,tripL)*min(1.,f);
      gl_FragColor=vec4(min(sound(h.rgb+col*k*.20),vec3(.9)),ed); }`, { tPrev: T(), tMap: T() });

  // --- the cat's aura: its true silhouette in a small window that follows it, then the distance from that shape in metres.
  // Always the same few thousand pixels, however big the screen is.
  const AN = low ? 112 : 176, AR = low ? 14 : 20, AW = .80, rtAura = [rt({ samples: 4 }), rt(), rt()]; rtAura.forEach(t => t.setSize(AN, AN)); rtAura[0].texture.minFilter = rtAura[0].texture.magFilter = THREE.NearestFilter;
  const uAura = { value: new THREE.Vector4(0, 0, 1, 1) };                 // centre of the window on screen, its half size (x, y)
  const auraScene = new THREE.Scene(); auraScene.matrixWorldAutoUpdate = false; let auraMesh = null, auraJoints = [];
  const mShape = new THREE.ShaderMaterial({ uniforms: { ...uniforms, ...cam, uAura, uPush: { value: .02 } }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, side: THREE.DoubleSide,
    vertexShader: `#include <common>
#include <skinning_pars_vertex>
      attribute vec4 fur; uniform vec4 uAura; uniform float uPush; varying vec4 vS;
      void main(){ mat4 sm=skinWeight.x*getBoneMatrix(skinIndex.x)+skinWeight.y*getBoneMatrix(skinIndex.y)+skinWeight.z*getBoneMatrix(skinIndex.z)+skinWeight.w*getBoneMatrix(skinIndex.w);
        vec3 n=(sm*vec4(normal,0.)).xyz, p=(sm*vec4(position,1.)).xyz+n*fur.x*uPush; vec4 c=projectionMatrix*viewMatrix*vec4(p,1.); vS=c; c.xy=(c.xy-(uAura.xy*2.-1.)*c.w)/(uAura.zw*2.); gl_Position=c; }`,
    fragmentShader: depthLib + `varying vec4 vS; void main(){ if(linZ(texture2D(tDepth,vS.xy/vS.w*.5+.5).r)<vS.w-.07) discard; gl_FragColor=vec4(1.); }` });   // what hides the cat hides its glow
  const mReach = mat(/* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uDir;
    void main(){ float b=1e3; for(int i=-${AR};i<=${AR};i++){ vec2 q=texture2D(tMap,vUv+uDir*float(i)).rg; float f=abs(float(i));
      ${'#'}ifdef FIRST
      if(q.r>.02) b=min(b,max(0.,f+.5-q.r));
      ${'#'}else
      b=min(b,f*f+q.r*q.r);
      ${'#'}endif
      } gl_FragColor=vec4(b,b,b,1.); }`, { tMap: T(), uDir: { value: new THREE.Vector2() } }, { FIRST: 1 });
  const mReach2 = mat(mReach.fragmentShader.replace('gl_FragColor=vec4(b,b,b,1.)', 'b=min(sqrt(b),64.); gl_FragColor=vec4(b,b,b,1.)'), { tMap: T(), uDir: { value: new THREE.Vector2() } });
  function setCat(model) { if (auraMesh) auraScene.remove(auraMesh); const g = model.geo, m = auraMesh = new THREE.SkinnedMesh(g, mShape); m.bindMode = THREE.DetachedBindMode; m.bind(model.skel, new THREE.Matrix4()); auraJoints = model.data.bones.map(b => b.pos); m.frustumCulled = false; m.matrixAutoUpdate = false; const lod = model.skinLod; let a = 0, c = Infinity; mShape.uniforms.uPush.value = model.data.furMax * .55;
    m.onBeforeRender = () => { a = g.drawRange.start; c = g.drawRange.count; if (lod) g.setDrawRange(lod[0] + lod[1], lod[2]); }; m.onAfterRender = () => g.setDrawRange(a, c); auraScene.add(m); }
  const auraPV = new THREE.Matrix4(), auraP = new THREE.Vector4(), auraB = new THREE.Matrix4();
  function aura(camera) {   // the window is AW metres in every direction from the middle of the cat: halfway between its outermost joints on screen, so a hanging tail is in it too
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; auraPV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); auraJoints.forEach((q, i) => { auraP.set(q[0], q[1], q[2], 1).applyMatrix4(auraB.fromArray(auraMesh.skeleton.boneMatrices, i * 16)).applyMatrix4(auraPV); if (!(auraP.w > .05)) return; const x = auraP.x / auraP.w, y = auraP.y / auraP.w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    const cx = x1 < x0 ? cam.uCatScr.value.x : (x0 + x1) * .25 + .5, cy = x1 < x0 ? cam.uCatScr.value.y + .20 / .45 * cam.uCatScr.value.z : (y0 + y1) * .25 + .5;
    const k = Math.min(.9, AW / .45 * cam.uCatScr.value.z), asp = W / H; uAura.value.set(cx, cy, k / asp, k); renderer.getClearColor(prevClear); const pa = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.setRenderTarget(rtAura[0]); renderer.clear(); renderer.render(auraScene, camera); renderer.setClearColor(prevClear, pa);
    mReach.uniforms.tMap.value = rtAura[0].texture; mReach.uniforms.uDir.value.set(1 / AN, 0); fsq(mReach, rtAura[1]); mReach2.uniforms.tMap.value = rtAura[1].texture; mReach2.uniforms.uDir.value.set(0, 1 / AN); fsq(mReach2, rtAura[2]); }

  // --- trip compose
  const mTrip = mat(common + sky() + skyScenes() + depthLib + SOUND + /* glsl */`varying vec2 vUv; uniform sampler2D tMap, tTrail, tAura; uniform vec2 uTexel; uniform vec4 uSunScr, uCatScr, uAura;
    #define AUM ${(2 * AW / AN).toFixed(6)}
    #define AUR ${(AR * 2 * AW / AN).toFixed(4)}
    float reachOf(vec2 uv){ return texture2D(tAura,(uv-uAura.xy)/uAura.zw*.5+.5).r*AUM; }   // metres from the cat's outline
    vec3 toLab(vec3 c){ c=max(c,0.); vec3 m=pow(mat3(.4122214708,.2119034982,.0883024619,.5363325363,.6806995451,.2817188376,.0514459929,.1073969566,.6299787005)*c,vec3(1./3.));
      return mat3(.2104542553,1.9779984951,.0259040371,.7936177850,-2.4285922050,.7827717662,-.0040720468,.4505937099,-.8086757660)*m; }
    vec3 fromLab(vec3 l){ vec3 m=mat3(1.,1.,1.,.3963377774,-.1055613458,-.0894841775,.2158037573,-.0638541728,-1.2914855480)*l; m=m*m*m;
      return max(mat3(4.0767416621,-1.2684380046,-.0041960863,-3.3077115913,2.6097574011,-.7034186147,.2309699292,-.3413193965,1.7076147010)*m,0.); }
    vec3 worldAt(vec2 uv, float z){ return (uCamW*vec4(viewRay(uv)*z,1.)).xyz; }
    // how far the stone above has run down at this column, in metres
    float drip(vec3 P){ float o=exp2(floor(log2(max(1.,length(P-tripCat)/7.)))); vec2 X=P.xz/o; float a=tripNoise(vec3(X.x*1.5,tripT*.045,X.y*1.5)), b=tripNoise(vec3(X.x*4.2,tripT*.03+4.,X.y*4.2)); float k=smoothstep(.36,.80,a)*(.38+.95*b*b); return k*(1.+.22*sin(tripT*1.1+a*23.))*mix(1.,o,.7); }
    void main(){ vec2 asp=vec2(uSunScr.z,1.); float M=tripMotion;
      vec2 cs=(vUv-uCatScr.xy)*asp; float z0=linZ(texture2D(tDepth,vUv).r), open=smoothstep(uCatScr.z*1.2,uCatScr.z*1.2+.38,length(cs))*smoothstep(TRIP_CALM*.9,TRIP_CALM*2.4,z0);     // the lens only breathes away from the cat, and never bends the floor he runs on
      vec2 r=(vUv-.5)*asp; float r2=dot(r,r); vec2 uv=vUv;
      uv-=(vUv-.5)*(.055*sin(tripT*.85)+.030)*r2*open*smoothstep(.2,.9,tripL)*M*2.;                                            // the whole view breathes
      { float wv=open*smoothstep(.2,.9,tripL)*M; uv+=wv*(.0040+.0060*max(tripScene.x,tripScene.w))*vec2(sin(r.y*11.+tripT*1.7+2.*sin(r.x*3.+tripT*.4)),cos(r.x*9.-tripT*1.5+2.*sin(r.y*4.-tripT*.5)))/asp; /*@LENS*/ }
      // the air round the cat ripples like water: rings leave its outline and bend what lies behind them
      float aD=9., aR=0., aN=0., aF=0.; vec2 aq=(vUv-uAura.xy)/uAura.zw; if(max(abs(aq.x),abs(aq.y))<.985 && tripL>.03){ aD=reachOf(vUv); if(aD<AUR){ float on=smoothstep(.03,.5,tripL); aF=on*smoothstep(.985,.88,max(abs(aq.x),abs(aq.y)))*smoothstep(AUR,AUR*.72,aD)*smoothstep(-1.1,-.25,linZ(texture2D(tDepth,vUv).r)-uCatScr.w);
        aN=tripNoise(vec3(aq*vec2(5.,3.6)-vec2(0.,tripT*.55),tripT*.30))-.5; float w=aD+aN*.055*smoothstep(0.,.05,aD), s=6.28318*(w/.085-tripT*.80); aR=pow(.5+.5*cos(s),3.)*exp(-aD/.115);
        for(int i=0;i<${PULSES};i++){ float a_=tripPulseAge[i], q=(w-.02-a_*.30)/.022; aR+=tripPulse[i].w*exp(-q*q)*exp(-a_*2.4)*1.3*step(length(tripPulse[i].xyz-tripCat),2.5); }
        vec2 e=uAura.zw*.022, g=vec2(reachOf(vUv+vec2(e.x,0.))-reachOf(vUv-vec2(e.x,0.)),reachOf(vUv+vec2(0.,e.y))-reachOf(vUv-vec2(0.,e.y))); g/=max(length(g),1e-3);
        uv+=g/asp*uCatScr.z*.075*aF*M*smoothstep(0.,.045,aD)*(.35+.65*sin(s+.8))*exp(-aD/.13); } }
      // breakthrough: the rim of the view folds into a turning kaleidoscope
      float rl=length(r), ra=atan(r.y,r.x), kR=mix(1.45,.90,tripPeak*M)+.030*cos(ra*12.+tripT*.9)+.018*cos(ra*24.-tripT*1.7), kal=smoothstep(kR-.004,kR+.004,rl), kLine=exp(-pow((rl-kR)/.007,2.))*step(kR,1.3);
      if(kal>.5){ float sg=6.2831853/8., a=ra+tripT*.13; a=abs(mod(a,sg)-sg*.5)+.9+.25*sin(tripT*.21); float q=abs(fract((rl-kR)*.9)*2.-1.)*.34+.12+.03*sin(tripT*.6+rl*9.); uv=clamp(vec2(cos(a),sin(a))*q/asp+vec2(.5,.62),.002,.998); }
      float d=texture2D(tDepth,uv).r, z=linZ(d); if(z<TRIP_CALM*.9 && kal<.5){ uv=mix(vUv,uv,step(z0,TRIP_CALM*.9)); d=texture2D(tDepth,uv).r; z=linZ(d); } vec3 P=worldAt(uv,z); float dc=length(P-tripCat), wet=0.;
      { // melting: stone sags along its own columns and runs over the edges below it
        float mt=smoothstep(.12,.7,tripL)*M*(.35+.75*tripScene.x)*TRIP_DRIP; if(mt>.01 && max(z,z0)>TRIP_CALM*.9 && kal<.5){ float f_=1./(2.*viewRay(vec2(.5,1.)).y-2.*viewRay(vec2(.5,.5)).y); vec2 best=uv; float hit=0.; vec2 miss=uv;
        float own=drip(P)*mt*smoothstep(TRIP_CALM,TRIP_CALM*1.8,dc)*(1.-skyMask(d)); float reach=1.9*mt;
        for(int i=1;i<=${low ? 4 : 8};i++){ float t=(float(i)-.35)/${low ? '4.' : '8.'}; vec2 u=uv+vec2(0.,min(.30,reach*t*t/max(1.5,min(z,26.))*f_)); if(u.y>.999) break; float zk=linZ(texture2D(tDepth,u).r); if(zk>z-.35||zk>70.){ miss=u; continue; }
          vec3 Pk=worldAt(u,zk); float ck=length(Pk-tripCat); if(ck<TRIP_CALM) continue; float fall=(u.y-uv.y)*zk/f_, len=drip(Pk)*1.9*mt*smoothstep(TRIP_CALM,TRIP_CALM*1.8,ck); if(fall<len*1.6){ vec2 lo_=miss, hi_=u; for(int j=0;j<5;j++){ vec2 m=(lo_+hi_)*.5; if(linZ(texture2D(tDepth,m).r)>z-.35) lo_=m; else hi_=m; }       // the exact edge it runs over
            zk=linZ(texture2D(tDepth,hi_+vec2(0.,uTexel.y)).r); fall=(hi_.y-uv.y)*zk/f_; len=drip(worldAt(hi_,zk))*1.9*mt*smoothstep(TRIP_CALM,TRIP_CALM*1.8,ck); if(fall<len && zk<z-.35){ best=hi_+vec2(0.,uTexel.y+.35*fall*f_/zk); hit=1.; wet=smoothstep(.6,1.,fall/len); } } break; }
        if(hit>.5) uv=best; else { vec2 u=uv+vec2(0.,own*.55*f_/max(z,1.5)); float zk=linZ(texture2D(tDepth,u).r); if(abs(zk-z)<.6+z*.06 && u.y<.999) uv=u; }
        d=texture2D(tDepth,uv).r; z=linZ(d); P=worldAt(uv,z); dc=length(P-tripCat); } }
      vec3 dir=normalize(P-cameraPosition);
      vec4 c4=texture2D(tMap,uv); vec3 c=min(sound(c4.rgb),vec3(60.)); float solid=smoothstep(.80,.45,c4.a);   // alpha .25 marks things that never dissolve: the statue, the heads
      vec4 tr=texture2D(tTrail,mix(uv,vUv,1.-kal));
      float zone=tripZone(P)*smoothstep(.1,.5,tripL), safe=1.-zone;
      // colour separation: only where something ends
      float sep=smoothstep(.15,.8,tripL)*safe*(.35+1.4*tr.a); vec2 o=(normalize(r+1e-4)*(.6+1.8*r2)+.5*vec2(sin(tripT*.4),cos(tripT*.33)))*uTexel*3.2*sep;
      vec3 c1=min(texture2D(tMap,uv+o).rgb,vec3(60.)), c2=min(texture2D(tMap,uv-o).rgb,vec3(60.)); c=vec3(c1.r,c.g,c2.b);
      // four neighbours: antialiased sky mask and a one-pixel contour
      vec4 dn=vec4(texture2D(tDepth,uv+uTexel*vec2(.9,.4)).r,texture2D(tDepth,uv+uTexel*vec2(-.9,-.4)).r,texture2D(tDepth,uv+uTexel*vec2(-.4,.9)).r,texture2D(tDepth,uv+uTexel*vec2(.4,-.9)).r);
      float sk=.36*skyMask(d)+.16*(skyMask(dn.x)+skyMask(dn.y)+skyMask(dn.z)+skyMask(dn.w));
      vec4 iz=1./vec4(linZ(dn.x),linZ(dn.y),linZ(dn.z),linZ(dn.w)); float i0=1./z; vec2 lap=abs(vec2(iz.x+iz.y,iz.z+iz.w)-2.*i0); float line=smoothstep(.05,.45,(lap.x+lap.y)/max(max(iz.x,iz.y),max(iz.z,iz.w)));
      float skAll=sk, gone=smoothstep(.45,.9,tripL)*smoothstep(TRIP_GONE0,TRIP_GONE1,z+14.*(tripNoise(P*.10+vec3(0.,-tripT*.25,0.))-.5)); sk=max(sk,gone)*(1.-solid);   // the far city dissolves into the sky behind it
      if(sk>.001){ // the mandala opens outwards from the eye
        float th=acos(clamp(dot(dir,normalize(tripSun)),-1.,1.)); float n=tripNoise(dir*7.+tripT*.05); float R=smoothstep(.10,.80,tripL)*4.2-.35; float a=smoothstep(R,R-.45,th+(n-.5)*.5);
        if(a>.001){ vec3 s=tripSkyAll(dir,tripT*mix(.4,1.,M)); float up=smoothstep(-.12,.42,dir.y); s=mix(mix(vec3(dot(s,vec3(.33))),s,.6)*.22+tripPal[0]*.14,s*.92,up); c=mix(c,s,a*sk); }   // the show is overhead: towards the horizon it dims, so that roofs stand clear of it 
        float e=(th+(n-.5)*.5-R+.2)/.09; c+=tripPal[4]*exp(-e*e*2.5)*.30*sk*smoothstep(.02,.15,tripL); }
      // palette drift: keep lightness, pull hue towards the palette, never lose chroma
      float amt=smoothstep(.2,1.,tripL)*(.10+.22*smoothstep(8.,60.,z))*(1.-sk)*safe*(1.-.8*max(tripScene.y,tripScene.z));
      if(amt>.002){ float ex=max(1.,max(c.r,max(c.g,c.b))); vec3 L=toLab(c/ex); vec3 T_=toLab(tripRamp(L.x*.85+z*.006-tripT*.018+.12)); float ch=max(length(L.yz),length(T_.yz)*.62*smoothstep(.0,.25,L.x));
        vec2 ab=mix(L.yz,T_.yz,amt); ab*=mix(1.,ch/max(length(ab),1e-4),amt); c=fromLab(vec3(L.x,min(1.,.32/max(length(ab),1e-4))*ab))*ex; }
      // distance melts into coloured air, so near platforms separate from the folded city
      c*=mix(vec3(1.),vec3(.86,1.02,1.42),smoothstep(.1,.7,tripL)*(1.-sk)*(1.-.62*zone));      // the sun turns white: colours are the surfaces' own
      float air=(1.-solid)*smoothstep(.4,1.,tripL)*(1.-exp(-max(z-13.,0.)*.52/TRIP_GONE0))*(1.-sk); vec3 airC=mix(tripPal[0]*.35,tripRainbow(P.x*.012+P.z*.009+tripT*.05)*.30+tripPal[0]*.2,smoothstep(15.,70.,z)); c=mix(c,airC,air*mix(.66,.50,max(tripScene.y,tripScene.z)));
      // depths sink away: whatever lies far under the paws is dark, soft and slow to the eye
      float pit=smoothstep(2.6,10.,tripCat.y-P.y)*smoothstep(6.,12.,dc)*(1.-sk)*(1.-solid)*smoothstep(.1,.5,tripL)*(1.-tripNext.w*smoothstep(5.,2.5,length(P-tripNext.xyz))); c=mix(c,mix(vec3(dot(c,vec3(.33))),c,.45)*.30+tripPal[0]*.05,pit*.85);
      // one clean rim on every edge a cat can land on: the last pixels of a level floor before it drops away
      if(z<TRIP_CALM*2.2 && tripL>.05 && kal<.5){ float th_=2.*viewRay(vec2(.5,1.)).y, qy=clamp(.10/(z*th_),max(1.,.0021/uTexel.y)*uTexel.y,.020); vec2 q=vec2(qy/asp.x,qy); vec4 zz=vec4(linZ(texture2D(tDepth,uv+vec2(q.x,0.)).r),linZ(texture2D(tDepth,uv-vec2(q.x,0.)).r),linZ(texture2D(tDepth,uv+vec2(0.,q.y)).r),linZ(texture2D(tDepth,uv-vec2(0.,q.y)).r));
        vec3 A=worldAt(uv+vec2(q.x,0.),zz.x)-P, B=worldAt(uv-vec2(q.x,0.),zz.y)-P, C=worldAt(uv+vec2(0.,q.y),zz.z)-P, D=worldAt(uv-vec2(0.,q.y),zz.w)-P, n=normalize(cross(abs(zz.x-z)<abs(zz.y-z)?A:-B,abs(1./zz.z-i0)<abs(1./zz.w-i0)?C:-D)); if(dot(n,dir)>0.) n=-n;
        float lo=min(min(dot(A,n),dot(B,n)),min(dot(C,n),dot(D,n))), rim=smoothstep(.45,.80,-lo/(z*th_*qy))*smoothstep(.045,.075,-lo)*smoothstep(.70,.90,n.y)*smoothstep(-5.,-2.5,P.y-tripCat.y)*smoothstep(TRIP_CALM*2.,TRIP_CALM,dc)*smoothstep(.45,1.1,dc)*smoothstep(.1,.45,tripL);
        rim*=step(max(abs(uv.x-.5)+q.x,abs(uv.y-.5)+q.y),.5); float nx=tripNext.w*smoothstep(3.2,1.6,length(P-tripNext.xyz)); c=mix(c,mix(vec3(.18,1.45,1.35),vec3(2.1,1.9,.30),nx),rim*mix(.80,1.,nx)*(1.-solid)); }
      // trails lie behind the cat and thin out over close ground; edges keep a fine light line so that ledges read
      c+=tr.rgb*safe*(1.-.35*sk);
            c+=(tripRainbow(z*.05-tripT*.2)*.5+.35)*wet*.55; c=mix(c,tripRainbow(ra*.477+tripT*.12)*1.5+.15,kLine*tripPeak);
      // its light: the picture sinks a little round the cat so that colour can glow there. A bright seam on the outline keeps the shape readable, currents of colour run along it and wisps rise from it
      aF*=smoothstep(.0012,.0075,aD); /* around the cat, never over it */ if(aF>.001){ float ang=atan(aq.x,aq.y)*.15915, h_=ang+aD*1.5-tripT*.11+aN*.45; vec3 h1=tripRainbowAll(h_), h2=tripRainbowAll(h_+.16+.1*sin(tripT*.5)); float px=uTexel.y*${AW.toFixed(2)}/uAura.w, seam=smoothstep(max(2.6*px,.013),max(.7*px,.002),aD), wisp=smoothstep(-.10,.42,aN+.10*aq.y)*exp(-aD/.10);
        float g_=exp(-aD/.042); c*=1.-aF*(.74*exp(-aD/.13)); c+=aF*(h1*(g_*.95+wisp*.70)+h2*aR*1.05); c=mix(c,h1*1.55+.30,aF*seam*.92); }
      gl_FragColor=vec4(max(c,0.),1.); }`, { tMap: T(), tTrail: T(), tAura: { value: rtAura[2].texture }, uAura });

  // --- develop
  const mFinal = mat(common + depthLib + SOUND + /* glsl */`varying vec2 vUv; uniform sampler2D tMap, tBloom, tShaft${AO ? ', tAO' : ''}${VOL ? ', tVol' : ''}; uniform vec2 uTexel; uniform vec4 uSunScr;${AO ? ' uniform float uAO;' : ''}${VOL ? ' uniform float uVol;' : ''}
    uniform float uExposure,uBloom,uShaft,uVig,uGrain,uDof,uHaze,uSat,uContrast,uFrame; uniform vec3 uSunCol,uShadowTint,uHighTint;
    vec3 agxC(vec3 x){ vec3 a=x*x,b=a*a; return 15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232; }
    vec3 agx(vec3 c, float sat, float con){
      const mat3 T2=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956), I=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
      const mat3 O=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405), B=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
      c=log2(max(I*(T2*c),1e-10)); c=clamp((c+12.47393)/16.5,0.,1.); c=agxC(c);
      float l=dot(c,vec3(.2126,.7152,.0722)); c=max(l+(c-l)*sat,0.); c=pow(c,vec3(con));   // "punchy" look in log space
      return clamp(B*pow(max(O*c,0.),vec3(2.2)),0.,1.); }
    // the ACES film curve (fit by Stephen Hill): deep shadows, straight middle, highlights that roll off and lose colour as they burn out
    vec3 aces(vec3 c, float sat, float con){ vec3 hue=c/max(max(c.r,max(c.g,c.b)),1e-4); float bl=smoothstep(.32,.85,hue.b-max(hue.r,hue.g)); vec3 bk=vec3(1.-.42*bl,1.+.22*bl,1.+.04*bl); c*=bk; hue*=bk; c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*(c*ACES_K); c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);
      c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); { float m=max(c.r,max(c.g,c.b)), k=.62*smoothstep(1.,.55,m)*smoothstep(.0,.5,hue.b-hue.r); c=mix(c,m*hue,k); }   // the curve bends blue towards violet: hand most of the hue back where nothing burns out
      vec3 g=pow(c,vec3(1./2.2)); float l=dot(g,vec3(.2126,.7152,.0722)); g=l+(g-l)*(1.+(sat-1.)*ACES_S); g=mix(g,g*g*(3.-2.*g),(con-1.)*ACES_C); return pow(clamp(g,0.,1.),vec3(2.2)); }
    float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    // small pictures meet the full one: of four neighbours those at the same distance count
    vec3 joint(sampler2D t, float z){ vec2 s=vec2(textureSize(t,0)), p=vUv*s-.5, f=fract(p); vec2 b=(floor(p)+.5)/s; vec3 r=vec3(0.); float w=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1); vec3 q=texture2D(t,b+o/s).rgb; vec2 h=mix(1.-f,f,o); float k=(h.x*h.y+.02)/(.004+abs(q.g-z)/z); r+=q*k; w+=k; } return r/w; }
    void main(){ vec2 r=(vUv-.5); float r2=dot(r,r)*2.; float d=texture2D(tDepth,vUv).r, z=linZ(d);
      vec3 c; float ca=smoothstep(.18,.55,r2);
      float coc=uDof*smoothstep(22.,140.,z);
      if(coc>.15){ vec2 s=uTexel*coc*(1.+.0*z); c=texture2D(tMap,vUv).rgb*1.5; float w=1.5; float a0=6.2831853*h12(gl_FragCoord.xy);
        for(int i=0;i<8;i++){ float a=a0+float(i)*2.39996, q=sqrt((float(i)+.6)/8.); vec2 o=vec2(cos(a),sin(a))*q*s; float zs=linZ(texture2D(tDepth,vUv+o).r), k=smoothstep(12.,30.,zs); c+=min(texture2D(tMap,vUv+o).rgb,vec3(12.))*k; w+=k; } c/=w; }
      else { c=texture2D(tMap,vUv).rgb; if(ca>.01){ vec2 o=r*ca*.0024; c.r=texture2D(tMap,vUv+o).r; c.b=texture2D(tMap,vUv-o).b; } }
      c=sound(c); ${AO ? `if(z<48.&&uAO>.001){ float a=joint(tAO,z).r, lum=dot(c,vec3(.25,.6,.15)); a=mix(1.,a,uAO*mix(1.,.5,smoothstep(.30,1.4,lum))); vec3 al=clamp(c/(max(c.r,max(c.g,c.b))+.02),0.,1.)*.55; c*=max(vec3(a),((a*(2.0404*al-.3324)+(-4.7951*al+.6417))*a+(2.7552*al+.6903))*a); }` : ''}   // open sunlight fills the corners: the shade gets the full effect
      vec3 dir=normalize(mat3(uCamW)*viewRay(vUv)); float cs=max(dot(dir,normalize(tripSun)),0.);
      float air=1.-exp(-z*.012), beam=1.; ${VOL ? 'if(uVol>.001){ vec3 q=joint(tVol,z); beam=mix(1.,mix(.25,1.,q.b),min(1.,uVol)); q.r*=mix(1.,.35,skyMask(texture2D(tDepth,vUv).r)); c=c*(1.-.35*min(.6,q.r)*uVol)+uSunCol*q.r*uVol*(1.-tripL*.8); }' : ''} c+=uSunCol*uHaze*beam*air*(pow(cs,5.)*.55+pow(cs,40.)*.45)*(1.-tripL*.85);
      float sh=0.; if(uSunScr.w>.001){ vec2 q=uTexel*4.; sh=.25*(texture2D(tShaft,vUv+q*vec2(.9,.4)).r+texture2D(tShaft,vUv+q*vec2(-.9,-.4)).r+texture2D(tShaft,vUv+q*vec2(-.4,.9)).r+texture2D(tShaft,vUv+q*vec2(.4,-.9)).r)*uSunScr.w; } c+=mix(uSunCol,tripPal[3]*1.2,smoothstep(.2,.8,tripL)*.8)*sh*uShaft*(1.-.72*smoothstep(.2,.9,tripL));
      vec3 b=sound(texture2D(tBloom,vUv).rgb); c=sound(c+b*uBloom);
      c*=uExposure*(1.+.04*tripL);
      float l=dot(c,vec3(.2126,.7152,.0722)); c*=mix(uShadowTint,uHighTint,smoothstep(.02,.9,l/(l+.35)));    // cool shadows, amber lights
      float v=1.-uVig*smoothstep(.12,1.15,r2*1.15); c*=v*mix(vec3(1.),vec3(1.02,.99,.95),r2);
      c=${gfx.aces ? 'aces' : 'agx'}(c,uSat+(1.1*tripMotion-.68)*tripL,uContrast+(.72*tripMotion-.42)*tripL);   /* gentle: watercolours, strong: neon */
      c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
      vec2 gp=floor(gl_FragCoord.xy/max(1.,uTexel.x>0.?1.:1.)); float g=h12(gp+uFrame*17.31)+h12(gp.yx*1.37+uFrame*9.17+41.)-1.; float gl=dot(c,vec3(.3,.6,.1));
      c+=g*uGrain*(1.-.72*gl)*smoothstep(-.05,.12,gl); gl_FragColor=vec4(c,1.); ${gfx.only === 'ao' && AO ? 'gl_FragColor=vec4(vec3(joint(tAO,linZ(texture2D(tDepth,vUv).r)).r),1.);' : gfx.only === 'vol' && VOL ? 'gl_FragColor=vec4(sqrt(joint(tVol,linZ(texture2D(tDepth,vUv).r)).rrr*uVol),1.);' : ''} }`,
    { tMap: T(), tBloom: T(), tShaft: T(), uExposure: look.exposure, uBloom: look.bloom, uShaft: look.shafts, uVig: look.vignette, uGrain: look.grain, uDof: look.dof, uHaze: look.haze, uSat: look.saturation, uContrast: look.contrast, uSunCol: look.sunColor, uShadowTint: look.shadowTint, uHighTint: look.highlightTint, uFrame: { value: 0 }, ...(AO ? { tAO: { value: rtAO[1].texture }, uAO: { value: 1 } } : {}), ...(VOL ? { tVol: { value: rtVol[1].texture }, uVol: { value: 0 } } : {}) }, { ACES_K: '1.24', ACES_S: '.55', ACES_C: '.32' });

  // a picture with few pixels is smoothed (stair steps on edges, the fine dot patterns of fur and soft shadows) and then drawn at the size of the screen with a curve that keeps edges crisp
  const mSoft = mat(/* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel; float lum(vec3 c){ return dot(c,vec3(.30,.59,.11)); }
    void main(){ vec2 t=uTexel; vec3 M=texture2D(tMap,vUv).rgb, N=texture2D(tMap,vUv+vec2(0.,t.y)).rgb, S=texture2D(tMap,vUv-vec2(0.,t.y)).rgb, E=texture2D(tMap,vUv+vec2(t.x,0.)).rgb, O=texture2D(tMap,vUv-vec2(t.x,0.)).rgb;
      vec3 A=texture2D(tMap,vUv+vec2(-t.x,t.y)).rgb, B=texture2D(tMap,vUv+t).rgb, C=texture2D(tMap,vUv-t).rgb, D=texture2D(tMap,vUv+vec2(t.x,-t.y)).rgb;
      vec3 cross_=N+S+E+O, diag=A+B+C+D, tent=(4.*M+2.*cross_+diag)/16., nyq=(4.*M-2.*cross_+diag)/16.;   // nyq: the part that flips from pixel to pixel
      float m=lum(M), a=lum(A), b=lum(B), c=lum(C), d=lum(D), n=lum(N), s=lum(S), e=lum(E), o=lum(O), lo=min(min(min(a,b),min(c,d)),min(min(n,s),min(m,min(e,o)))), hi=max(max(max(a,b),max(c,d)),max(max(n,s),max(m,max(e,o)))), r=hi-lo;
      vec3 q=mix(M-nyq,tent,.85*(1.-smoothstep(.05,.15,r)));
      if(r>max(.05,hi*.11)){ vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03125,.0078)),-7.,7.)*t; vec3 x=.5*(texture2D(tMap,vUv-g/6.).rgb+texture2D(tMap,vUv+g/6.).rgb), y=.5*x+.25*(texture2D(tMap,vUv-g*.5).rgb+texture2D(tMap,vUv+g*.5).rgb); float ly=lum(y); vec3 f=ly<lo||ly>hi?x:y; q=mix(q,f,smoothstep(.05,.16,r)); }
      gl_FragColor=vec4(q,1.); }`, { tMap: T() });
  const mUpscale = mat(/* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel;
    void main(){ vec2 p=vUv/uTexel, c=floor(p-.5)+.5, f=p-c, w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w=w1+w2, a=(c-1.)*uTexel, b=(c+w2/w)*uTexel, d=(c+2.)*uTexel;
      vec3 q=texture2D(tMap,b).rgb*w.x*w.y; float k=w.x*w.y; q+=texture2D(tMap,vec2(b.x,a.y)).rgb*w.x*w0.y; k+=w.x*w0.y; q+=texture2D(tMap,vec2(a.x,b.y)).rgb*w0.x*w.y; k+=w0.x*w.y; q+=texture2D(tMap,vec2(d.x,b.y)).rgb*w3.x*w.y; k+=w3.x*w.y; q+=texture2D(tMap,vec2(b.x,d.y)).rgb*w.x*w3.y; k+=w.x*w3.y;
      gl_FragColor=vec4(clamp(q/k,0.,1.),1.); }`, { tMap: T() });
  let rtOut = null, perCss = 2; const buf = new THREE.Vector2();
  function resize(w, h, ratio = 2) { perCss = ratio; rtOut?.forEach(t => t.setSize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h))));
    W = Math.max(2, Math.round(w)); H = Math.max(2, Math.round(h)); rtScene.setSize(W, H);
    let a = W, b = H; for (let i = 0; i < LEVELS; i++) { const k = (low && i === 0) ? 4 : 2; a = Math.max(1, Math.ceil(a / k)); b = Math.max(1, Math.ceil(b / k)); down[i].setSize(a, b); up[i]?.setSize(a, b); }
    rtShaft.setSize(Math.ceil(W / 4), Math.ceil(H / 4)); rtAO?.forEach(t => t.setSize(Math.ceil(W / 2), Math.ceil(H / 2))); { const k = [0, 4, 3, 2][VOL]; rtVol?.forEach(t => t.setSize(Math.ceil(W / k), Math.ceil(H / k))); } if (rtTrip) sizeTrip();
  }
  function sizeTrip() { rtTrip.setSize(W, H); trail.forEach(t => t.setSize(Math.ceil(W / 2), Math.ceil(H / 2))); }
  const v3 = new THREE.Vector3(), prevClear = new THREE.Color();

  function render(scene, camera, dt) {
    const old = { target: renderer.getRenderTarget(), auto: renderer.autoClear, tm: renderer.toneMapping, ar: renderer.info.autoReset, sm: renderer.shadowMap.autoUpdate };
    renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true;
    renderer.info.autoReset = false; renderer.info.reset();                       // info then describes the whole frame
    if (camera.parent === null) camera.updateMatrixWorld();
    cam.uInvProj.value.copy(camera.projectionMatrixInverse); cam.uCamW.value.copy(camera.matrixWorld); cam.uNF.value.set(camera.near, camera.far); cam.uDt.value = Math.min(dt, 0.05);
    v3.setFromMatrixPosition(camera.matrixWorld); const L = uniforms.tripL.value, sun = uniforms.tripSun.value;
    // sun on screen
    const s = new THREE.Vector4(v3.x + sun.x * 100, v3.y + sun.y * 100, v3.z + sun.z * 100, 1).applyMatrix4(camera.matrixWorldInverse); const front = -s.z / 100; s.applyMatrix4(camera.projectionMatrix);
    const sx = s.x / s.w * 0.5 + 0.5, sy = s.y / s.w * 0.5 + 0.5, off = Math.max(0, Math.max(Math.abs(sx - 0.5), Math.abs(sy - 0.5)) - 0.5), vis = front > 0.05 ? Math.max(0, 1 - off / 0.45) : 0;
    cam.uSunScr.value.set(sx, sy, W / H, vis * vis * (3 - 2 * vis));
    const c = new THREE.Vector4().copy({ x: uniforms.tripCat.value.x, y: uniforms.tripCat.value.y, z: uniforms.tripCat.value.z, w: 1 }).applyMatrix4(camera.matrixWorldInverse); const cz = Math.max(0.2, -c.z); c.applyMatrix4(camera.projectionMatrix);
    cam.uCatScr.value.set(c.x / c.w * 0.5 + 0.5, c.y / c.w * 0.5 + 0.5, 0.45 / cz / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov || 55) / 2)), cz);

    renderer.setRenderTarget(rtScene); renderer.clear(); renderer.render(scene, camera);
    let src = rtScene.texture;
    const calm = 1 - THREE.MathUtils.smoothstep(uniforms.tripL.value, .05, .45);   // the trip bends the picture: corners and beams bow out first
    if (AO) mFinal.uniforms.uAO.value = look.ao.value * calm; if (AO && look.ao.value * calm > .01) { cam.uTexel.value.set(2 / W, 2 / H); fsq(mAO, rtAO[0]); mAOb.uniforms.tMap.value = rtAO[0].texture; fsq(mAOb, rtAO[1]); }
    if (VOL) { const a = volOn && !saving ? look.air.value * calm : 0; mFinal.uniforms.uVol.value = a; if (a > .01) { fsq(mVol, rtVol[0]); mAOb.uniforms.tMap.value = rtVol[0].texture; cam.uTexel.value.set(1 / rtVol[0].width, 1 / rtVol[0].height); fsq(mAOb, rtVol[1]); } }
    if (L > 0.002) {
      if (!rtTrip) { rtTrip = rt(); trail = [rt(), rt()]; sizeTrip(); trail.forEach(t => { renderer.setRenderTarget(t); renderer.getClearColor(prevClear); const pa = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.clear(); renderer.setClearColor(prevClear, pa); }); }
      const p = trail[trailI], n = trail[trailI = 1 - trailI];
      mTrail.uniforms.tPrev.value = p.texture; mTrail.uniforms.tMap.value = src; cam.uTexel.value.set(1.5 / W, 1.5 / H); fsq(mTrail, n);
      if (auraMesh) aura(camera); mTrip.uniforms.tMap.value = src; mTrip.uniforms.tTrail.value = n.texture; cam.uTexel.value.set(1 / W, 1 / H); fsq(mTrip, rtTrip); src = rtTrip.texture;
    }
    mFirst.uniforms.tMap.value = src; cam.uTexel.value.set((low ? 1 : 0.5) / W, (low ? 1 : 0.5) / H); fsq(mFirst, down[0]);
    for (let i = 1; i < LEVELS; i++) { const q = down[i - 1]; mDown.uniforms.tMap.value = q.texture; cam.uTexel.value.set(1 / q.width, 1 / q.height); fsq(mDown, down[i]); }
    if (vis > 0.001) { mShaft.uniforms.tMap.value = down[low ? 0 : 1].texture; fsq(mShaft, rtShaft); }
    let last = down[LEVELS - 1];
    for (let i = LEVELS - 2; i >= 0; i--) { mUp.uniforms.tMap.value = last.texture; mUp.uniforms.tAdd.value = down[i].texture; const w = [0.8, 0.85, 0.9, 1, 1][i] ?? 1; mUp.uniforms.uTint.value.set(w, w, w); cam.uTexel.value.set(1 / last.width, 1 / last.height); fsq(mUp, up[i]); last = up[i]; }
    mFinal.uniforms.tMap.value = src; mFinal.uniforms.tBloom.value = last.texture; mFinal.uniforms.tShaft.value = rtShaft.texture; mFinal.uniforms.uFrame.value = (mFinal.uniforms.uFrame.value + 1) % 64; cam.uTexel.value.set(1 / W, 1 / H);
    renderer.getDrawingBufferSize(buf); const small = !old.target && W < buf.x * .985, soft = !old.target && perCss < 1.7;
    if (!small && !soft) fsq(mFinal, old.target);
    else { if (!rtOut) rtOut = [0, 1].map(() => rt({ type: THREE.UnsignedByteType })), rtOut.forEach(t => t.setSize(W, H)); fsq(mFinal, rtOut[0]); mSoft.uniforms.tMap.value = rtOut[0].texture; fsq(mSoft, small ? rtOut[1] : old.target); if (small) { mUpscale.uniforms.tMap.value = rtOut[1].texture; fsq(mUpscale, old.target); } }
    renderer.autoClear = old.auto; renderer.toneMapping = old.tm; renderer.info.autoReset = old.ar;
  }
  // the baked sun maps of the level: without them the air stays plain
  function setAir(U, { base = 20, reach = 70, dens = .006 } = {}) { if (!VOL || !U?.tS1?.value) return; const u = mVol.uniforms; u.tS1.value = U.tS1.value; u.tS2.value = U.tS2.value; u.mS1.value = U.mS1.value; u.mS2.value = U.mS2.value; u.uVAir.value.set(dens, reach, base); volOn = true; }
  // links the trip programs on a tiny target while the loading screen is still up
  function warm() { const t = rt(); for (const m of [mSoft, mUpscale, mTrail, mTrip, mShaft, mReach, mReach2]) fsq(m, t); if (auraMesh) { renderer.setRenderTarget(t); renderer.render(auraScene, quadCam); } t.dispose(); }
  return { fsq, render, resize, warm, setAir, setCat, set saving(v) { saving = !!v; }, get size() { return [W, H]; }, targets: { scene: rtScene, down, up }, dispose() { [rtScene, rtShaft, rtTrip, ...rtAura, ...(rtOut || []), ...(rtAO || []), ...(rtVol || []), ...(trail || []), ...down, ...up].forEach(t => t?.dispose()); } };
}
