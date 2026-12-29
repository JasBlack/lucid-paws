// Sunrise in the fog: a tulip red sun low over emerald water, lemon light around it, mint fog, deep green overhead.
import * as THREE from 'three';
import * as X from './domes-look.js';
import { CAUSTIC, FLICK, cauUniforms } from '../reflect.js';
import { gfx } from '../../gfx.js';
import { deco, FLOATS, GLOWS } from './harbour-deco.js';
// the sun you see hangs lower than the light that throws the shadows, ahead and a little left of the route
const DISC = new THREE.Vector3(0.863, 0.150, -0.480).normalize(), D3 = `vec3(${DISC.toArray().map(v => v.toFixed(4)).join(',')})`;
export const SKY_FOG = X.NOISE + /* glsl */`
void main(){ vec3 d=dirOf(vUv), s=normalize(vec3(d.x,max(d.y,.0),d.z)); vec3 ds=${D3}; float m0=dot(s,ds), mu=max(m0,0.), y=s.y; float sd=pow(max(m0*.5+.5,0.),4.); vec3 c=mix(mix(vec3(.38,.86,.72),vec3(1.22,1.02,.36),sd),mix(vec3(.14,.62,.60),vec3(.62,.94,.52),sd),smoothstep(.02,.26,y)); c=mix(c,vec3(.03,.34,.46),smoothstep(.16,.75,y));
  float az=atan(d.x,-d.z), b=fbm(vec3(cos(az)*3.,sin(az)*3.,y*22.),5), b2=fbm(vec3(cos(az)*9.,sin(az)*9.,y*60.+4.),4); c+=(b-.47)*vec3(.34,.40,.26)*exp(-y*5.); c+=(b2-.47)*.18*exp(-y*8.);
  { vec2 p=s.xz/(y+.22)*1.5; float w=fbm(vec3(p*vec2(.9,2.4)+fbm(vec3(p*1.3,2.),3)*1.3,7.),5); c=mix(c,mix(vec3(.74,1.16,1.02),vec3(1.50,1.36,.78),sd),smoothstep(.46,.76,w)*smoothstep(.10,.40,y)*.62); }
  c+=vec3(1.,.82,.30)*(.34*pow(mu,5.)+.55*pow(mu,40.)); c=mix(c,vec3(2.3,.05,.24),smoothstep(.99835,.99860,m0)); o=vec4(clamp(c,0.,24.),1.); }`;
const SEA = `{ float gust=texture(tAlb,vec3(w*.0011+uWT*.0006,1.)).g; vec3 c=mix(vec3(.010,.34,.24),vec3(.008,.20,.21),smoothstep(0.,140.,D)); diffuseColor.rgb=mix(c,vec3(.03,.54,.40),smoothstep(.72,.95,gust)*.6); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.98,.84),smoothstep(.50,.72,length(e))*smoothstep(90.,10.,D)*.35); wRough=mix(.14,.34,smoothstep(8.,300.,D)); }`;
// the glitter path: small bright scales in the direction of the sun, wider near the eye
// first the mirror of the bright horizon, held back so that the waves keep their shape in it; then the glitter
const GLIT = `{ vec3 s=reflectedLight.indirectSpecular; float l=dot(s,vec3(.333)); outgoingLight+=s*(.46/(1.+.7*l)-1.)*(1.-mirA); }
{ vec3 V=vWp-cameraPosition; float D=length(V.xz); vec2 h=V.xz/D; float side=dot(h,vec2(${(-DISC.z).toFixed(4)},${(-DISC.x).toFixed(4)}))/${Math.hypot(DISC.x, DISC.z).toFixed(4)}, ah=step(0.,dot(h,${D3}.xz)); vec3 n=inverseTransformDirection(normal,viewMatrix); float pw=.055+.9/(D+6.), k=ah*exp(-side*side/(pw*pw)); vec3 R=reflect(V/length(V),n); float g=smoothstep(.10,.34,n.x*${(-DISC.x).toFixed(3)}+n.z*${(-DISC.z).toFixed(3)}+.17+.06*sin(vWp.x*3.1+uWT*2.)*sin(vWp.z*2.7-uWT*1.6)); g=mix(g,.55,smoothstep(120.,500.,D)); outgoingLight+=k*(g*vec3(3.3,1.25,.55)+vec3(.95,.10,.14))*smoothstep(3.,24.,D)*(1.-mirA); }`;
// planks and stone after a wet night: puddles that hold the sky, a sheen towards the sun. Not the tiled roofs (layer 15): they keep their clay
const WET = `if(wNg.y>.8&&vWp.y<14.&&int(vLay+.5)!=15){ vec3 V=normalize(vWp-cameraPosition), n=normalize(mix(inverseTransformDirection(normal,viewMatrix),vec3(0.,1.,0.),.75)); vec3 R=reflect(V,n); R.y=abs(R.y); float pud=smoothstep(.72,.86,texture(tAlb,vec3(vWp.xz*.083,1.)).g), fr=.03+.50*pow(1.-max(dot(-V,n),0.),4.); outgoingLight*=mix(.96,.62,pud); outgoingLight+=skyAt(normalize(R+vec3(0.,.04,0.)),mix(4.5,2.,pud))*fr*mix(.10,.80,pud); outgoingLight+=vec3(1.6,1.05,.36)*pow(max(dot(R,${D3}),0.),90.)*mix(.18,.9,pud)*wAO; }`;
// morning light off the water on hulls, piles and the undersides of the decks
const DANCE = `if(vWp.y<2.5&&wNg.y<.6){ vec2 H; vec3 f=flicker(vWp,wNg,0.,H); if(f.g>.003) outgoingLight+=f*farSun(vec3(H.x,.05,H.y),vec3(0.,1.,0.))*directionalLights[0].color*diffuseColor.rgb*.18; }`;
export function look(c, SUN) {
  const { course, world, trip, M, root, quality, sky } = c; X.paintSky({ ...c, sunDir: SUN, fs: SKY_FOG, ground: [0.30, 0.42, 0.34], size: 2048 }); if (sky.uni.uSun) sky.uni.uSun.value = DISC; X.paintSea(c, 'sf', SEA, '1.1', { lightTail: GLIT }); M.U.uFog.value.set(1 / 330, 1);
  const net = gfx.caustics > 0, wet = M.make({ key: 'hbw', lightTail: WET + (net ? DANCE : ''), ...(net ? { uniforms: cauUniforms(), fp: CAUSTIC + FLICK } : {}) }); wet.envMapIntensity = .74; root.traverse(o => { if (o.material === M.hard) o.material = wet; });
  { const s = world.section(), at = new THREE.Matrix4().makeRotationY(-1.43).setPosition(-115, 0, -231); deco(s, at); const o = c.mesh(s.vis.build(), M.make({ key: 'hbd', vm: FLOATS, lightTail: GLOWS.replace('GLOW', '2.6') }), false); o.name = 'harbour-deco'; o.raycast = () => { }; root.add(o); }
  X.grade(trip, { exposure: 0.98, bloom: 0.20, shafts: 0, haze: 0.03, saturation: 1.40, contrast: 1.34, vignette: 0.24, sunColor: [1, 0.88, 0.56], shadowTint: [1.07, 0.99, 0.96], highlightTint: [1.06, 1.0, 0.94] }); world.skyAmbient = [0.80, 0.94, 0.86]; world.groundAmbient = [0.54, 0.54, 0.42];
  const mist = X.puffs(c, course.mist, [0.82, 1.0, 0.86], { rate: '.035', grow: '.9', wind: [2.2, 0.6] });
  // slats running along the conveyor
  const B = course.belts, N = 14, bar = new THREE.BoxGeometry(1, 0.012, 0.09), im = new THREE.InstancedMesh(bar, trip.patch(new THREE.MeshStandardMaterial({ color: 0xe0a126, roughness: 0.6 })), N * B.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); im.frustumCulled = false; im.receiveShadow = true; im.name = 'belt'; if (B.length) root.add(im);
  return { update(dt, t) { mist.uT.value = t; for (let k = 0; k < B.length; k++) { const b = B[k], l = b.len ??= b.a.distanceTo(b.b); q.setFromAxisAngle(up, b.yaw); s.set(b.w, 1, 1); for (let i = 0; i < N; i++) im.setMatrixAt(k * N + i, m.compose(p.lerpVectors(b.a, b.b, (i / N + t * b.v / l) % 1), q, s)); } im.instanceMatrix.needsUpdate = true; } };
}
