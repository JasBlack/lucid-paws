// Everything the world material needs after dark: rain-wet stone, puddles, lit windows, street glow and pools of lamp light.
// Any number of lamps (up to 255) at a fixed cost: a 3 m grid over the course lists the 16 lamps that matter most in each cell, so nothing pops.
import * as THREE from 'three';
import { mirrorTail } from '../reflect.js';
export const CELL = 3, GRID = 128, LAMPS = 255;

// vertices drawn with layer + 64/128/192 glow by themselves (three strengths): glow(pen, k) returns such a pen
export function glow(P, k = 1) {
  const Q = Object.create(P), wrap = b => { const g = Object.create(b); g.vert = (x, y, z, nx, ny, nz, u, v, l, r, gg, bb, a) => b.vert(x, y, z, nx, ny, nz, u, v, l + 64 * k, r, gg, bb, a); return g; };
  Q.vis = wrap(P.vis); Q.det = () => { const d = P.det(); d.vis = wrap(d.vis); return d; }; Q.sub = (...a) => glow(P.sub(...a), k); return Q;
}

// lamps: [{ pos, r (reach, m), c: [r,g,b], mosaic 0..1, flick 0..1 }] -> two small textures the shader reads
export function lampTextures(U, lamps, x0, z0) {
  const n = Math.min(LAMPS, lamps.length), d = new Float32Array(256 * 2 * 4), g = new Uint8Array(GRID * 4 * GRID * 4).fill(255);
  const put = i => { const l = lamps[i], k = l.on ?? 1; d.set([l.pos.x, l.pos.y, l.pos.z, l.r], i * 4); d.set([l.c[0] * k, l.c[1] * k, l.c[2] * k, Math.min(0.99, l.mosaic || 0) + Math.round((l.flick || 0) * 8)], (256 + i) * 4); };
  for (let i = 0; i < n; i++) put(i); const over = [];
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const ax = x0 + i * CELL, az = z0 + j * CELL, c = []; for (let k = 0; k < n; k++) { const l = lamps[k]; if (l.n && Math.max(l.n[0] * ax, l.n[0] * (ax + CELL)) + Math.max(l.n[1] * az, l.n[1] * (az + CELL)) < l.n[2]) continue; const dx = Math.max(ax - l.pos.x, 0, l.pos.x - ax - CELL), dz = Math.max(az - l.pos.z, 0, l.pos.z - az - CELL), q = Math.hypot(dx, dz); if (q < l.r) c.push([(1 - (q / l.r) ** 2) ** 2 * Math.max(...l.c) / (1 + q * q), k]); }
    c.sort((a, b) => b[0] - a[0]); if (c.length > 16) { over.push([c.slice(16).reduce((s, q) => s + q[0], 0), c.length, ax, az]); } c.slice(0, 16).forEach(([, k], s) => { g[(j * GRID * 4 + i * 4 + (s >> 2)) * 4 + (s & 3)] = k; });
  }
  const T = new THREE.DataTexture(d, 256, 2, THREE.RGBAFormat, THREE.FloatType); T.needsUpdate = true;
  const G = new THREE.DataTexture(g, GRID * 4, GRID, THREE.RGBAIntegerFormat, THREE.UnsignedByteType); G.internalFormat = 'RGBA8UI'; G.needsUpdate = true;
  U.tLamp.value = T; U.tLGrid.value = G; U.uLG.value.set(x0, z0, 1 / CELL, GRID); return { put(i) { put(i); T.needsUpdate = true; }, over, count: n };
}
export const flicker = (t, i, k) => 1 - k * 0.11 * (0.5 + 0.5 * Math.sin(t * 7.3 + i * 2.1) * Math.sin(t * 11.7 + i * 5.3));

const c3 = a => `vec3(${a.map(v => v.toFixed(4)).join(',')})`;
export function nightShader(o, quality, U) {
  const lo = quality === 'low'; if (o.haze) U.uFog.value.set(1 / o.haze[0], o.haze[1]);
  const blank = new THREE.DataTexture(new Uint8Array(4).fill(255), 1, 1, THREE.RGBAIntegerFormat, THREE.UnsignedByteType); blank.internalFormat = 'RGBA8UI'; blank.needsUpdate = true;
  const zero = new THREE.DataTexture(new Float32Array(8), 1, 2, THREE.RGBAFormat, THREE.FloatType); zero.needsUpdate = true;
  Object.assign(U, { tLamp: { value: zero }, tLGrid: { value: blank }, uLG: { value: new THREE.Vector4(0, 0, 1, 0) }, uSpill: { value: new THREE.Color(...(o.spill || [0.9, 0.42, 0.14])) }, uLit: { value: o.windows ?? 1 }, uWetK: { value: o.wet ?? 1 } });
  const mo = o.moon ? c3(o.moon.toArray()) : 'vec3(0.,1.,0.)';
  return {
    // the moon's road on the sea: a broad soft path and hard sparks, from the disc itself rather than from the (steeper) light
    water: /* glsl */`${mirrorTail('.35')}
        { vec3 nW=inverseTransformDirection(normal,viewMatrix), V=normalize(vWp-cameraPosition), R=reflect(V,nW), Mo=${mo}; float wide=pow(max(dot(normalize(R*vec3(1.,.55,1.)),normalize(Mo*vec3(1.,.55,1.))),0.),90.), sp=pow(max(dot(R,Mo),0.),900.); outgoingLight+=vec3(.62,.80,.86)*(wide*.34+sp*3.2)*(1.-mirA); }`,
    vp: 'flat varying float vEm; ',
    lay: 'vLay = float(int(aLayer+.5)&63); vEm = float(int(aLayer+.5)>>6);',
    fp: /* glsl */`
    flat varying float vEm; uniform highp sampler2D tLamp; uniform highp usampler2D tLGrid; uniform vec4 uLG; uniform vec3 uSpill; uniform float uLit, uWetK;
    vec3 wEm3; vec4 wBay; float wBayPx, wWet, wPud;
    float nHh(vec2 p){ uvec2 q=uvec2(ivec2(p)+8192); uint n=q.x*1597334677u^q.y*3812015801u; n=(n^(n>>15u))*2246822519u; n^=n>>13u; return float(n&0xffffffu)/16777215.; }
    float nNs(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(nHh(i),nHh(i+vec2(1,0)),f.x),mix(nHh(i+vec2(0,1)),nHh(i+vec2(1,1)),f.x),f.y); }
    // light through a mosaic globe: soft facets of ruby, amber, turquoise and cobalt, thrown in the direction q
    vec3 mosaicCol(vec3 q, float seed){ q=normalize(q); float a=atan(q.z,q.x)*1.9099, b=q.y*4.2; float row=floor(b); vec2 id=vec2(floor(a+row*.5+seed),row), f=fract(vec2(a+row*.5+seed,b)); float e=smoothstep(.0,.2,min(min(f.x,1.-f.x),min(f.y,1.-f.y))); float h=nHh(vec2(mod(id.x,12.),id.y)+seed*7.);
      vec3 c=h<.34?vec3(1.25,.72,.24):h<.55?vec3(1.5,.16,.10):h<.78?vec3(.12,.85,.80):vec3(.16,.30,1.35); return mix(vec3(.95,.62,.34)*.45,c,e); }`,
    bay: 'wBay=vec4(float((hh>>9u)&255u)/255.,float((hh>>17u)&255u)/255.,fr); wBayPx=max(length(dx),length(dy)); ',
    // window light. close up the glass is found by its smoothness in the atlas; far away each bay is one blurred pane, then an average
    map: /* glsl */`wEm3=vec3(0.); if(L==16||L==17||L==21){ bool sp=L==21; float px=wBayPx, on=step(wBay.x,sp?.60:.33), gl=smoothstep(.38,.15,N.b); vec2 q=abs(wBay.zw-vec2(.5,sp?.40:.53)); float bx=smoothstep(0.,.03+px,(sp?.44:.27)-q.x)*smoothstep(0.,.03+px,(sp?.37:.30)-q.y);
          float m=mix(gl*bx,bx*.5,smoothstep(.04,.14,px)); m=mix(m*on,(sp?.17:.045)+(px>.45?.42*step(.80,nHh(floor(vec2((vWp.x+vWp.z)*.22,vWp.y*.30)))):0.),smoothstep(.45,1.3,px)); float cl=dot(A.rgb*A.rgb,vec3(.4)); vec2 bp=wBay.zw-vec2(.40+.2*wBay.y,sp?.62:.66); float hot=.30+1.35*exp(-dot(bp,bp)*22.)+1.6*cl;
          vec3 wc=mix(vec3(1.,.50,.17),vec3(1.,.70,.38),fract(wBay.y*7.)); if(wBay.y>.93) wc=vec3(.35,.72,.85)*.6; else if(wBay.y>.86) wc=vec3(1.,.26,.12)*.8; wEm3=wc*m*hot*(.45+1.5*fract(wBay.y*13.))*uLit*${sp_()}; }
        `,
    // after rain: a dark film on everything that faces the sky, standing water where the floor is level
    wet: /* glsl */`
        { wWet=0.; wPud=0.; int L=int(vLay+.5); float up=smoothstep(.45,.85,wNg.y); if(up>0.&&L!=12&&L!=13&&L!=20&&vEm<.5&&vTint.a>.01){ ${lo ? '' : 'float cov=textureLod(tHgt,(vWp.xz-uHO)/uHB.zw,1.6).r+uHB.x-vWp.y-vLift; up*=1.-smoothstep(.3,1.8,cov)*(1.-smoothstep(3.5,7.,cov));'}
            wWet=up*uWetK; float wD=length(vWp-cameraPosition), wNear=smoothstep(240.,50.,wD); float n=nNs(vWp.xz*.62)*.62+nNs(vWp.xz*1.9+7.)*.27+nNs(vWp.xz*6.3)*.11; float flatF=smoothstep(.994,.9992,wNg.y); wPud=wWet*flatF*smoothstep(.545,.64,n-.10*(1.-wAO)*0.)*(L==8?0.:1.);
            float film=wWet*(.62+.38*smoothstep(.3,.6,n)); diffuseColor.rgb*=mix(1.,.60,film)*mix(1.,.45,wPud); roughnessFactor=mix(roughnessFactor,max(mix(.55,.16,wNear),roughnessFactor*.40),film); film*=mix(.4,1.,wNear); roughnessFactor=mix(roughnessFactor,.045,wPud); metalnessFactor*=1.-.6*film;
            vec2 rp=vec2(nNs(vWp.xz*9.+uWT*vec2(.35,.22)),nNs(vWp.zx*9.-uWT*vec2(.27,.31)))-.5; normal=normalize(mix(normal,normalize(nonPerturbedNormal+(viewMatrix*vec4(rp.x,0.,rp.y,0.)).xyz*.035),wPud*.96)); } }`,
    lights: lf => { const a = lf.indexOf('#if ( NUM_POINT_LIGHTS > 0 ) && defined'), b = lf.indexOf('#if ( NUM_SPOT_LIGHTS > 0 ) && defined'); if (a < 0 || b < a) { console.warn('night: point light section not found'); return lf; } return lf.slice(0, a) + lf.slice(b); }, // the few real point lights are for the animals only
    lamps: /* glsl */`
        { vec2 lg=(vWp.xz-uLG.xy)*uLG.z; if(lg.x>=0.&&lg.y>=0.&&lg.x<uLG.w&&lg.y<uLG.w){ ivec2 lc=ivec2(int(lg.x)*4,int(lg.y)); uvec4 la=uvec4(255u);
            vec3 nW=inverseTransformDirection(normal,viewMatrix), V=normalize(cameraPosition-vWp), dl=vec3(0.), sl=vec3(0.); float al=max(roughnessFactor*roughnessFactor,.002), nv=max(dot(nW,V),.02); vec3 F0=mix(vec3(.04),diffuseColor.rgb,metalnessFactor); float own=vEm>.5?0.:1.;
            for(int i=0;i<${lo ? 8 : 16};i++){ if((i&3)==0) la=texelFetch(tLGrid,lc+ivec2(i>>2,0),0); uint id=la[i&3]; if(id==255u) break; vec4 P=texelFetch(tLamp,ivec2(int(id),0),0); vec3 D=P.xyz-vWp; float d2=dot(D,D), w=1.-d2/(P.w*P.w); if(w<=0.) continue; vec4 C=texelFetch(tLamp,ivec2(int(id),1),0); w*=w; float d=sqrt(d2); vec3 Ld=D/d; float fk=floor(C.w)/8., mz=fract(C.w);
              float nl=dot(nW,Ld), ng=dot(wNg,Ld); vec3 col=C.rgb*w/(d2+.09)*(1.-fk*.11*(.5+.5*sin(uWT*7.3+float(id)*2.1)*sin(uWT*11.7+float(id)*5.3)));
              ${lo ? '' : 'if(mz>.02&&d<5.) col=mix(col,col*mosaicCol(-Ld,float(id)*.37),mz*smoothstep(.12,.5,d)*smoothstep(5.,2.5,d));'}
              #ifdef SOFT
                dl+=col*(max(nl,0.)+.35*max(-nl,0.)+.08);
              #else
                float lit=smoothstep(-.05,.12,ng); dl+=col*max(nl,0.)*lit; if(lit>0.&&nl>0.){ vec3 H=normalize(Ld+V); float a2=min(1.,al+.05/(d+.3)), nh=max(dot(nW,H),0.), vh=max(dot(V,H),0.), q=nh*nh*(al*al-1.)+1.; float a4=al*al, qq=nh*nh*(a2*a2-1.)+1.; float D_=a4/(3.14159*qq*qq)*1.; float vis=.25/mix(nl*nv,1.,a2*.5+.02); vec3 F=F0+(1.-F0)*pow(1.-vh,5.); sl+=col*nl*min(D_*vis,24.)*F; }
              #endif
            }
            float la_=mix(.30,1.,wAO)*own; reflectedLight.directDiffuse+=dl*diffuseColor.rgb*(1.-metalnessFactor)*la_; reflectedLight.directSpecular+=sl*la_*3.14159; } }`,
    emit: /* glsl */`
        { float gy=1.1+clamp(min(vWp.z+235.,vWp.x+250.),0.,420.)*.047, sh=max(vWp.y-gy,0.); float sp=exp(-sh/3.4); if(sp>.01){ float k=nNs(vWp.xz*.045+3.); sp*=.12+1.9*smoothstep(.30,.80,k); outgoingLight+=diffuseColor.rgb*uSpill*sp; }
          outgoingLight+=wEm3; if(vEm>.5) outgoingLight=outgoingLight*.35+diffuseColor.rgb*(vEm<1.5?.85:vEm<2.5?2.6:7.5); }
        `,
  };
}
const sp_ = () => '(sp?1.15:1.)';
