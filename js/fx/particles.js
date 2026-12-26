// World-space trip particles: glowing pollen, tumbling catnip leaves, ghost sardines swimming through the air, paw prints of light.
import * as THREE from 'three';
import { common, PULSES } from './glsl.js';

export function createParticles({ scene, uniforms, quality }) {
  const group = new THREE.Group(); group.name = 'tripParticles'; group.visible = false; group.userData.noTrip = true; scene.add(group);
  const lo = quality === 'low', extra = { uPx: { value: 540 } };
  const mk = (o) => new THREE.ShaderMaterial({ uniforms: { ...uniforms, ...extra }, transparent: true, depthWrite: false, toneMapped: false, ...o });
  const rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const add = (m, order) => { m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.renderOrder = order; m.raycast = () => {}; group.add(m); return m; };

  // a. pollen: a box of motes that wraps around the cat
  { const n = lo ? 260 : 700, a = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { a.set([rand(), rand(), rand()], i * 3); s[i] = rand(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    add(new THREE.Points(g, mk({ blending: THREE.AdditiveBlending, vertexShader: common + /* glsl */`
      attribute float aS; uniform float uPx; varying vec3 vC; varying float vA;
      void main(){ vec3 B=vec3(16.,7.,16.); vec3 p=position*B; float t=tripT*(.35+.5*aS);
        p+=vec3(sin(t*.7+aS*40.)*.5, t*.22, cos(t*.6+aS*70.)*.5);
        p=mod(p-tripCat+B*.5,B)-B*.5; float edge=smoothstep(1.,.65,max(abs(p.x)/8.,max(abs(p.y)/3.5,abs(p.z)/8.)));
        p+=tripCat+vec3(0.,.9,0.); vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
        float tw=.6+.4*sin(tripT*(1.1+aS*1.6)+aS*90.), sz=mix(.010,.034,aS*aS*aS); float px=sz*uPx/-mv.z; gl_PointSize=clamp(px,1.5,26.);
        vA=min(1.,px/1.5)*edge*tw*smoothstep(.04+aS*.4,.25+aS*.5,tripL)*smoothstep(.25,.9,-mv.z); vC=mix(tripPal[3],tripPal[4],step(.6,fract(aS*7.)))*1.9; }`,
      fragmentShader: /* glsl */`varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*7.)+.5*smoothstep(.34,.2,d); a*=smoothstep(1.,.8,d); gl_FragColor=vec4(vC*a*vA,1.); }` })), 30);
  }
  // b. catnip leaves: serrated, folded along the midrib, tumbling
  { const n = lo ? 40 : 110, base = new THREE.PlaneGeometry(1, 1, 2, 4), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.uv = base.attributes.uv; g.instanceCount = n;
    const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = rand(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4));
    add(new THREE.Mesh(g, mk({ side: THREE.DoubleSide, depthWrite: true, vertexShader: common + /* glsl */`
      attribute vec4 aR; varying vec2 vUv; varying vec3 vN, vP; varying float vA, vS;
      mat3 rot(vec3 a,float r){ a=normalize(a); float c=cos(r),s=sin(r),i=1.-c; return mat3(c+a.x*a.x*i,a.x*a.y*i+a.z*s,a.x*a.z*i-a.y*s, a.x*a.y*i-a.z*s,c+a.y*a.y*i,a.y*a.z*i+a.x*s, a.x*a.z*i+a.y*s,a.y*a.z*i-a.x*s,c+a.z*a.z*i); }
      void main(){ vUv=uv; vec3 B=vec3(13.,7.,13.); float t=tripT; vec3 p=aR.xyz*B; p+=vec3(sin(t*.5+aR.w*30.)*.6+t*.25,-t*(.16+.18*aR.w),cos(t*.43+aR.w*50.)*.6);
        p=mod(p-tripCat+B*.5,B)-B*.5; float edge=smoothstep(1.,.75,max(abs(p.x)/6.5,max(abs(p.y)/3.5,abs(p.z)/6.5)));
        p+=tripCat+vec3(0.,1.2,0.); vec3 l=position; l.z+=abs(l.x)*.45+l.y*l.y*.35; float sz=mix(.035,.075,aR.w)*edge*smoothstep(.1+.5*aR.x,.3+.5*aR.x,tripL);
        mat3 R=rot(aR.xyz-.5+.01,t*(.8+aR.w)+aR.x*20.); vN=R*normalize(vec3(-sign(position.x+.001)*.45,-position.y*.6,1.)); p+=R*(l*vec3(.72,1.,1.))*sz; vP=p; vS=aR.w;
        float cd=length(p-cameraPosition); vA=smoothstep(.35,.9,cd); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: common + /* glsl */`varying vec2 vUv; varying vec3 vN, vP; varying float vA, vS;
      void main(){ vec2 p=vUv*2.-1.; float y=(p.y+1.)*.5; float w=.78*pow(sin(3.14159*pow(y,.72)),.75)*(1.-.25*y); w-=.055*abs(fract(y*9.)-.5)*2.; float d=abs(p.x)-w; if(d>0.||vA<.5) discard;
        float vein=smoothstep(.05,.0,abs(p.x))+.6*smoothstep(.12,.0,abs(fract(y*5.-abs(p.x)*1.1)-.5))*smoothstep(w,.1,abs(p.x));
        vec3 g=mix(vec3(.10,.30,.07),vec3(.30,.52,.16),vS); g=mix(g,tripPal[1],.35*tripL); vec3 N=normalize(vN); float l=dot(N,normalize(tripSun)); float back=max(0.,-l*sign(dot(N,cameraPosition-vP)));
        vec3 c=g*(.45+1.1*abs(l))+g*vec3(1.5,1.5,.5)*back*1.6+g*vein*.6; c+=tripPal[3]*.25*smoothstep(-.10,0.,d)*tripL; gl_FragColor=vec4(c,1.); }` })), 5);
  }
  // c. ghost sardines, schooling along a braided ring that drifts around the cat's path
  { const n = lo ? 60 : 190, g = new THREE.InstancedBufferGeometry(), segs = 14, rad = 8, pos = [], uv = [], idx = [];
    const prof = x => Math.pow(Math.sin(Math.PI * Math.pow(x, 0.62)), 0.8);
    for (let i = 0; i <= segs; i++) for (let j = 0; j <= rad; j++) { const x = i / segs, a = j / rad * Math.PI * 2, r = x < 0.86 ? 0.17 * prof(Math.min(1, x / 0.92)) + 0.012 : 0.02; pos.push(0.5 - x * 0.86, Math.sin(a) * r, Math.cos(a) * r * 0.45); uv.push(x, j / rad); }
    for (let i = 0; i < segs; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const quad = (pts) => { const o = pos.length / 3; for (const [x, y] of pts) { pos.push(x, y, 0); uv.push(2, 0.5); } for (let k = 1; k < pts.length - 1; k++) idx.push(o, o + k, o + k + 1); };
    quad([[-0.30, 0], [-0.56, 0.17], [-0.47, 0.03], [-0.47, -0.03], [-0.56, -0.17]]); quad([[0.10, 0.14], [-0.02, 0.235], [-0.12, 0.13]]); quad([[-0.02, -0.12], [-0.12, -0.2], [-0.16, -0.10]]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.instanceCount = n;
    const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = rand(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4));
    add(new THREE.Mesh(g, mk({ side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true, vertexShader: common + /* glsl */`
      attribute vec4 aR; varying vec2 vUv; varying vec3 vN, vP; varying float vA, vR, vK;
      vec3 path(float s, float k){ // three schools on slow, never repeating loops
        float r=6.5+3.6*k+2.2*sin(s*2.+k*2.1); return vec3(cos(s)*r, 2.1+1.7*k*.6+1.15*sin(s*3.+k*4.), sin(s)*r*.9); }
      void main(){ vUv=uv; float k=floor(aR.x*3.), dirn=mod(k,2.)*2.-1.; float s=(aR.y*1.5+k*2.1)+dirn*tripT*(.16+.02*k);
        vec3 c=path(s,k), f=normalize(path(s+.02*dirn,k)-c), sd=normalize(cross(f,vec3(0,1,0))), up=cross(sd,f);
        vec2 off=vec2(aR.z-.5,aR.w-.5); off*=vec2(2.6,1.5); c+=sd*(off.x+.2*sin(tripT*.9+aR.w*30.))+up*(off.y+.15*sin(tripT*1.1+aR.z*30.));
        float sz=mix(.22,.46,fract(aR.w*5.3)); vec3 l=position; float ph=tripT*5.5+aR.z*20.; float bend=.10*sin(l.x*4.5+ph)*(.55-l.x); l.z+=bend;
        vec3 n=normalize(vec3(.12*(position.x),position.y,position.z*4.+.001)); vN=f*n.x+up*n.y+sd*n.z; 
        vec3 p=tripCat+c+(f*l.x+up*l.y+sd*l.z)*sz; vP=p; vR=fract(aR.w*7.7); vK=k; float cd=length(p-cameraPosition);
        vA=smoothstep(.45+.3*aR.z,.75+.25*aR.z,tripL)*smoothstep(1.2,3.,cd); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: common + /* glsl */`varying vec2 vUv; varying vec3 vN, vP; varying float vA, vR, vK;
      void main(){ if(vA<.004) discard; vec3 V=normalize(cameraPosition-vP), N=normalize(vN); float nv=abs(dot(N,V)), rim=pow(1.-nv,1.7);
        float back=smoothstep(.1,.5,N.y); vec3 a=vK<.5?tripPal[1]:vK<1.5?tripPal[4]:tripPal[2]; float sc=.5+.5*cos(vUv.x*70.)*cos(vUv.y*50.);
        vec3 c=mix(tripPal[3],a,.35+.5*back)*(.55+.35*sc)+a*rim*1.5; float band=smoothstep(.75,1.,sin(vUv.x*9.-tripT*2.+vR*6.)); c+=tripPal[3]*band*.6;
        float e=vUv.x<1.?1.-smoothstep(.030,.045,length(vec2(vUv.x-.13,(abs(fract(vUv.y*2.)-.5)-.38)*.35))):0.;
        float al=(vUv.x>1.?.45:.42+.45*rim)*vA; c=mix(c,tripPal[0]*.2,e); al=mix(al,vA,e); gl_FragColor=vec4(c*al,al*.8); }` })), 28);
  }
  // d. paw prints of light where the cat lands
  { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1, 1, 1); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; g.instanceCount = PULSES;
    const id = new Float32Array(PULSES); for (let i = 0; i < PULSES; i++) id[i] = i; g.setAttribute('aI', new THREE.InstancedBufferAttribute(id, 1));
    add(new THREE.Mesh(g, mk({ blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide, vertexShader: common + /* glsl */`
      attribute float aI; varying vec2 vUv; varying float vG; void main(){ int i=int(aI+.5); vec4 P=tripPulse[i]; vG=tripPulseAge[i]; vUv=position.xy*2.; float s=P.w>0.&&tripL>.02?1.5:0.;
        gl_Position=projectionMatrix*viewMatrix*vec4(P.xyz+vec3(position.x,0.,position.y)*s+vec3(0.,.025,0.),1.); vG=vG+(1.-min(P.w,1.))*.0; }`,
      fragmentShader: common + /* glsl */`varying vec2 vUv; varying float vG;
      float paw(vec2 p){ float x=abs(p.x),d=length(vec2(p.x*.86,p.y+.22+.10*x))-.34; d=min(d,length((vec2(x,p.y)-vec2(.17,.36))*vec2(1.25,.9))-.15); return min(d,length((vec2(x,p.y)-vec2(.45,.12))*vec2(1.1,.95))-.145); }
      void main(){ float g=smoothstep(0.,.25,vG); vec2 p=vUv*(3.4-1.1*g); float d=paw(p), fade=exp(-vG*1.1)*smoothstep(4.,2.8,vG)*smoothstep(0.,.12,vG)*smoothstep(.02,.25,tripL);
        float body=smoothstep(.02,-.03,d); float e=(d-vG*.55)/.06, rip=exp(-e*e)*exp(-vG*1.2); e=(d-vG*.32)/.045; rip+=.6*exp(-e*e)*exp(-vG*1.4);
        vec3 c=tripPal[4]*body*.55+tripPal[3]*(rip*.7+.5*smoothstep(.03,.0,abs(d))); gl_FragColor=vec4(c*fade*smoothstep(1.,.8,length(vUv)),1.); }` })), 6);
  }
  return { group, update(px) { group.visible = uniforms.tripL.value > 0.01; extra.uPx.value = px; } };
}
