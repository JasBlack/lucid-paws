// A sea of clouds that swallows the streets: only roofs, domes and towers look out of it. Used by Galata at Dusk.
// One solid, slowly rolling blanket of round puffs (it also hides everything under it from the graphics card) and a few thin veils on top, so walls sink in softly.
import * as THREE from 'three';
const NOISE = /* glsl */`uniform float uT; uniform vec4 uC; // centre x, z, base height, height of the puffs near the route
  vec2 h2(vec2 p){ p=mod(p,vec2(251.)); vec2 q=fract(p*vec2(.1031,.1030)); q+=dot(q,q.yx+33.33); return fract((q.x+q.y)*q*vec2(1.7,1.3)+q.yx); }
  float puff(vec2 p){ vec2 i=floor(p), f=p-i; float d=8.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), o=g+.15+.7*h2(i+g)-f; float s=.75+.5*h2(i+g+7.).x; d=min(d,dot(o,o)/(s*s)); } return max(0.,1.-d*1.1); }
  float vn(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(h2(i).x,h2(i+vec2(1,0)).x,f.x),mix(h2(i+vec2(0,1)).x,h2(i+vec2(1,1)).x,f.x),f.y); }
  float sea(vec2 p){ vec2 q=p+vec2(uT*.55,uT*.22); float r=length(p-uC.xy), far=smoothstep(70.,230.,r), a=vn(q*.011+3.); float h=sqrt(puff(q*.034))*.55+sqrt(puff(q*.081+11.))*.30+a*.35; float m=smoothstep(.42,.72,vn(q*.0095+20.)); h+=far*(m*(sqrt(puff(q*.026+4.))*2.7+sqrt(puff(q*.062+9.))*1.5)+sqrt(puff(q*.016))*.9); return uC.z+h*uC.w; }`;
export function cloudSea(root, M, { x, z, base = 11.6, tall = 3.3, sun, light = [1.45, .56, .56], shade = [.12, .055, .36], rim = [.9, .20, .34], quality = 'med' }) {
  const lo = quality === 'low', A = lo ? 120 : 220, R = lo ? 60 : 118, pos = new Float32Array((A * R + 1) * 3), ix = []; let r = 0; const near = lo ? 3.4 : 1.7, grow = lo ? 1.13 : 1.055; for (let i = 0, s = near; i < R; i++) { if (r > 95) s *= grow; r += s; for (let a = 0; a < A; a++) { const k = (i * A + a + 1) * 3, w = (a + (i % 2) * .5) / A * Math.PI * 2; pos[k] = Math.cos(w) * r; pos[k + 2] = Math.sin(w) * r; } }
  for (let a = 0; a < A; a++) ix.push(0, 1 + (a + 1) % A, 1 + a); for (let i = 0; i < R - 1; i++) for (let a = 0; a < A; a++) { const p = 1 + i * A + a, q = 1 + i * A + (a + 1) % A, u = p + A, v = q + A; ix.push(p, q, u, q, v, u); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(ix); const uT = { value: 0 }, uC = { value: new THREE.Vector4(x, z, base, tall) }, V = a => ({ value: new THREE.Vector3(...a) }), group = new THREE.Group(); group.name = 'cloudsea';
  const make = up => { const m = new THREE.ShaderMaterial({ transparent: up > 0, depthWrite: !up, side: THREE.DoubleSide, uniforms: { uT, uC, uUp: { value: up }, tSky: M.U.tSky, uS: V(sun.toArray()), uL: V(light), uD: V(shade), uR: V(rim) },
    vertexShader: `${NOISE} uniform float uUp; varying vec3 vW, vN; varying float vH; void main(){ vec2 p=position.xz+uC.xy; float e=max(.7,length(position.xz)*.012), h=sea(p); vN=vec3(h-sea(p+vec2(e,0.)),e,h-sea(p+vec2(0.,e))); vH=(h-uC.z)/uC.w; vW=vec3(p.x,h+uUp,p.y); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: `${NOISE} uniform float uUp; uniform sampler2D tSky; uniform vec3 uS,uL,uD,uR; varying vec3 vW, vN; varying float vH;
      vec3 skyF(vec3 d){ float el=degrees(asin(clamp(d.y,.035,1.))); return textureLod(tSky,vec2(atan(d.x,-d.z)/6.2831853+.5,sqrt((el+4.)/94.)),4.).rgb; }
      void main(){ vec3 V=vW-cameraPosition; float D=length(V); V/=D; vec2 q=vW.xz+vec2(uT*.55,uT*.22); float k=1.-smoothstep(25.,150.,D); vec3 N=normalize(vN);
        if(k>0.){ vec2 w=q*.17+vn(q*.12)*.8; float e=.12, a=puff(w)+.4*puff(w*2.6), b=puff(w+vec2(e,0.))+.4*puff((w+vec2(e,0.))*2.6), c=puff(w+vec2(0.,e))+.4*puff((w+vec2(0.,e))*2.6); N=normalize(N+vec3(a-b,0.,a-c)*k*1.6); }
        float nl=dot(N,uS), sun=smoothstep(-.05,.80,nl), top=smoothstep(.25,1.25,vH); vec3 c=mix(uD,uL,sun*(.18+.82*top)); c+=uD*.35*N.y; float thin=pow(max(0.,dot(V,uS)),5.); c+=uR*thin*(.25+.75*(1.-max(0.,N.y)))*top; c=mix(c,skyF(vec3(V.x,.05,V.z))*vec3(1.03,1.,1.05),smoothstep(220.,820.,D)*.8);
        float a=1.; if(uUp>0.){ vec2 w=q*.23+uUp*3.1; float s=vn(w)*.6+vn(w*2.7+5.)*.4; a=smoothstep(.40+uUp*.12,.85,s)*.45*smoothstep(3.,9.,D)*(1.-smoothstep(120.,300.,D)); if(a<.01) discard; } gl_FragColor=vec4(c,a); }` });
    m.userData.noTrip = true; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = up ? 3 + up * .1 : -5; o.raycast = () => { }; o.name = 'cloudsea' + up; group.add(o); };
  make(0); for (const u of lo ? [.7] : [.45, .95, 1.5]) make(u); root.add(group); return { group, update(t) { uT.value = t; } };
}
