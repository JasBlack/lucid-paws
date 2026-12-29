// Sun shadows with a real penumbra: sharp where the caster touches, softer the further away it is. Used by the world material and by the cat.
// The near shadow map keeps its depth twice: as a compare texture (three's own) and, for the search for casters, as plain numbers in its red channel (no second render).
import * as THREE from 'three';
import { gfx } from '../gfx.js';
export const sunU = { tSunRaw: { value: null }, uSunX: { value: new THREE.Vector3(1, 0, 0) }, uSunY: { value: new THREE.Vector3(0, 1, 0) }, uSunM: { value: new THREE.Vector4(30, 129, .02, .012) } }; // metres across and deep, softness per metre of distance, smallest blur in metres

// our own shadow target instead of the one three would make: same depth texture, but a half float colour picture that receives 1 - depth
export function softSun(sun, sunDir) {
  const s = sun.shadow, c = s.camera, n = s.mapSize.x, W = c.right - c.left; sunU.uSunX.value.crossVectors(new THREE.Vector3(0, 1, 0), sunDir).normalize(); sunU.uSunY.value.crossVectors(sunDir, sunU.uSunX.value); sunU.uSunM.value.set(W, c.far - c.near, .02, W / n * 1.15);
  if (gfx.soft < 2) return; const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; d.name = 'sun.shadowMap';
  s.map = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: d }); c.updateProjectionMatrix(); sunU.tSunRaw.value = s.map.texture;
}

// nb: samples in the search for casters (0: fixed blur), n: samples of the blur, still: the same samples in every pixel and a narrower blur, for fur, where any dither shows up as pepper. Otherwise the 4 pixels of a 2x2 block take different samples and quadMean averages them; on the lighter settings every pixel takes the same ones, or a small picture shows a weave
const HEAD = /* glsl */`uniform highp sampler2D tSunRaw; uniform vec3 uSunX, uSunY; uniform vec4 uSunM;
    float sunIgn(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
export const SOFTSUN = (nb, n, still = false) => /* glsl */`${HEAD}
    float softSun(highp sampler2DShadow t, float bias, vec4 sc, vec3 N, vec3 Ls){ vec3 q=sc.xyz/sc.w; if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.)))) return 1.; q.z+=bias;
      vec2 sl=vec2(dot(N,uSunX),dot(N,uSunY))/max(dot(N,Ls),.12); sl*=min(1.,3./max(length(sl),1e-3))*uSunM.x/uSunM.y;   // the surface leans: compare along its plane, not at one height
      ${still || gfx.soft < 2 ? 'float ph=.7, j=.5;' : 'ivec2 pq=ivec2(gl_FragCoord.xy); float k=float((pq.x&1)+2*((pq.x^pq.y)&1)), ph=6.2831853*sunIgn(vec2(pq>>1))+k*.6, j=(k+.5)*.25;'}
      float R=${nb ? '.15' : '.034'}/uSunM.x, r=R; ${nb ? `float c=0., s=0.; for(int i=0;i<${nb};i++){ float a=ph+float(i)*2.3999632; vec2 o=vec2(cos(a),sin(a))*sqrt((float(i)+j)/${nb}.)*R; float z=1.-textureLod(tSunRaw,q.xy+o,0.).r; if(z>.0005&&z<q.z+dot(sl,o)-.0004){ c+=1.; s+=z; } }
      float mid=texture(t,q); if(c<.5&&mid>.996) return 1.; float d=c<.5?0.:max(0.,q.z-s/c)*uSunM.y; r=clamp(d*uSunM.z,uSunM.w,${still ? '.055' : '.17'})/uSunM.x; if(c>${nb}.-.5&&d>.25&&mid<.004) return 0.;` : ''}
      float v=0.; for(int i=0;i<${n};i++){ float a=ph+float(i)*2.3999632; vec2 o=vec2(cos(a),sin(a))*sqrt((float(i)+j)/${n}.)*r; v+=texture(t,vec3(q.xy+o,q.z+dot(sl,o))); } return v/${n}.; }
    float quadMean(float v){ ${gfx.soft < 2 ? 'return v;' : ''} vec2 o=vec2(ivec2(gl_FragCoord.xy)&1)-.5; return clamp(v-dFdx(v)*o.x-dFdy(v)*o.y,0.,1.); }`;
