// Level 2: Night Bazaar. After the rain, over the covered market to the clock tower on the water.
// Geometry: night-course.js + night-kit.js. Light on stone, lit windows, puddles: night-light.js. Moon, stars, clouds: night-sky.js
import * as THREE from 'three';
import { buildNight } from './night-course.js';
import { buildCity } from '../backdrop.js';
import { ground, section, shoreDist } from '../course.js';
import { L, Pen, Collider, v3 } from '../util.js';
import { lampTextures, flicker, glow } from './night-light.js';
const V = THREE.Vector3, dir = (az, el) => new V(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)), AZ = -0.17;
const MOON = dir(AZ, 0.29), LIGHT = dir(AZ - 0.10, 0.50); // the light falls a little steeper than the disc hangs: shorter shadows, same direction
const tmp = new V();

// the mosque beside the water: floodlit from its garden, rows of lit windows, oil lamps round the balconies, a crescent of lights between the minarets
const MQ = [-20, -150, 0.35, 0.9, 4];
function mosqueLights(course) {
  const [x, z, a, s] = MQ, S = section('mosque lights', new Collider()), P = new Pen(S, new THREE.Matrix4().makeRotationY(a).setPosition(x, ground(x, z) - 1, z), 4), G = glow(P, 2), G3 = glow(P, 3), H = 11 * s, W = 26 * s, dot = (px, py, pz, r) => G3.lathe(L.PLAIN, px, py - r, pz, [[0, 0], [r, r], [0, 2 * r]], 0xc8cd39, { seg: 5, dirt: 0 });
  for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2, r = 8.98 * s; G.box(L.PLAIN, Math.sin(t) * r, H + 4.35 * s, Math.cos(t) * r, 0.55, 1.15, 0.08, 0xbabf35, { ry: t, bevel: 0 }); }
  for (const k of [0, 1, 2, 3]) { const Q = glow(P.sub(0, 0, 0, k * Math.PI / 2), 1); for (let i = 0; i < 7; i++) for (const [y, h] of [[2.2, 2.0], [6.4, 1.6]]) Q.box(L.PLAIN, (i - 3) * W / 7.6, y * s, W / 2 + 0.01, 0.95, h, 0.08, 0xb3b833, { bevel: 0 }); }
  const hy = 40.48 * s, h1 = -6 + (hy + 6) * 0.68, m = [[-W / 2 - 1.5 * s, W / 2], [W / 2 + 1.5 * s, W / 2], [-W / 2 - 1.5 * s, -W / 2], [W / 2 + 1.5 * s, -W / 2]]; for (const [mx, mz] of m) for (let i = 0; i < 14; i++) { const t = i / 14 * Math.PI * 2; dot(mx + Math.cos(t) * 2.02, h1 + 1.15, mz + Math.sin(t) * 2.02, 0.09); }
  for (let i = 0; i <= 26; i++) { const t = i / 26, px = m[0][0] + (m[1][0] - m[0][0]) * t; dot(px, h1 + 2.6 - 4 * t * (1 - t) * 1.6, W / 2, 0.07); } for (let i = 0; i < 17; i++) { const t = 0.75 + i / 16 * 4.8; dot(Math.cos(t) * 2.3 - 0.8, h1 - 1.9 + Math.sin(t) * 2.3, W / 2, 0.09); if (i % 2 === 0) dot(Math.cos(t * 0.9 + 0.25) * 1.55 - 0.1, h1 - 1.9 + Math.sin(t * 0.9 + 0.25) * 1.75, W / 2, 0.07); } for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2 + 0.31, r = i % 2 ? 0.35 : 0.85; dot(Math.cos(t) * r + 2.3, h1 - 1.9 + Math.sin(t) * r, W / 2, 0.08); }
  for (const [lx, ly, lz, k, r] of [[0, 3, 24, 260, 30], [17, 3, 20, 190, 26], [24, 4, 0, 230, 30], [18, 16, 14, 150, 24], [15, 24, 15, 60, 14], [-15, 24, 15, 60, 14], [15, 24, -9, 60, 14]]) course.lamps.push({ pos: P.at(lx * s, ly * s, lz * s), c: [k, k * 0.50, k * 0.17], r });
  return S;
}

const BR = [1130, -985, 0.10];
function bridgeLights() { // coloured lamps up and down the cables, a warm string along the deck
  const S = section('bridge lights', new Collider()), P = new Pen(S, new THREE.Matrix4().makeRotationY(BR[2]).setPosition(BR[0], 0, BR[1]), 4), G = glow(P, 2), G1 = glow(P, 1); const dot = (Q, x, y, z, r, c) => Q.lathe(L.PLAIN, x, y - r, z, [[0, 0], [r, r], [0, 2 * r]], c, { seg: 4, dirt: 0 });
  for (let i = 0; i <= 64; i++) { const u = i / 32 - 1, t = Math.abs(u); dot(G, u * 520, 71 + 75 * u * u, 16, 1.7, [0x4a6aff, 0x8a4aff, 0xff4ab0][Math.min(2, t * 3 | 0)]); } for (const s of [-1, 1]) for (let i = 1; i < 26; i++) { const k = i / 26; dot(G, s * (520 + 580 * k), 145 - 83 * k, 16, 1.5, 0xff4a80); for (let j = 0; j < 1; j++) dot(G, s * 520, 6 + i * 5.4, 19.5, 1.4, 0x6a7aff); } for (let i = 0; i <= 90; i++) dot(G1, -1125 + i * 25, 68, 17, 1.5, 0xc2c638);
  return S;
}

// ink blue overhead, the glow of ten thousand lanterns along the horizon
const amber = s => s.replace('vec3(.010,.008,.050),vec3(.020,.017,.100)', 'vec3(.004,.010,.034),vec3(.008,.022,.062)').replace('vec3(.062,.026,.130)', 'vec3(.030,.030,.050)').replace('vec3(.045,.018,.062)', 'vec3(.010,.020,.040)').replace('mix(vec3(.160,.028,.095),vec3(.085,.028,.085),hm)', 'mix(vec3(.360,.135,.016),vec3(.250,.095,.014),hm)').replace('vec3(.52,.50,.80)*rim', 'vec3(.40,.52,.80)*rim').replace('exp(-y*10.)*(.55', 'exp(-y*13.)*(.55').replace('vec3(.042,.026,.080)', 'vec3(.010,.018,.040)').replace('vec3(.050,.010,.034)', 'vec3(.080,.030,.006)');
const level = {
  id: 'night', name: 'Night Bazaar', build(q) { const c = buildNight(q); level.play.find(p => p.type === 'lamps').pts = c.wake;
    c.gadgets = [{ type: 'strip', a: v3(36.6, 26.4, -53), b: v3(36.4, 26.4, -50), w: .7 }, { type: 'cuke', pos: v3(44.6, 22, -25.4), to: v3(45.9, 22, -29.2), h: .9 }, { type: 'strip', a: v3(52.9, 19.2, -122.6), b: v3(53.1, 19.2, -125.4), w: .7 }, { type: 'pigeon', pos: v3(54.35, 18.9, -194.4) }];
    c.gold = [v3(36.15, 27.6, -46.2), v3(55.45, 21.6, -86.4), v3(54.2, 20.3, -195.2)]; const i = c.hops.findIndex(h => h.name === 'swing over Tinker Lane'); c.hops.splice(i, 0, { name: 'midnight snack', kind: 'cuke', a: v3(44, 22, -23.8), b: v3(45.9, 22, -29.2) }); return c; },
  city(course, quality) { const c = buildCity(course, quality, { seed: 77, sun: LIGHT, mosque: MQ, bridge: BR }); c.chunks.push(mosqueLights(course), bridgeLights()); for (const o of course.off) { const m = o.P.m.clone().multiply(new THREE.Matrix4().makeTranslation((o.x0 + o.x1) / 2, 0, (o.z0 + o.z1) / 2)); course.roofs.push({ i: m.invert(), w: o.x1 - o.x0, d: o.z0 - o.z1 }); } return c; },
  paint: { CLAY: [.80, .46, .34, .6], ROOF: [.84, .50, .36, .6], PAVE: [.70, .80, .92, .85], BRICK: [1.02, .60, .42, .55], WOOD: [1.02, .80, .56, .55], STONE: [1.02, .94, .82, .85], CONCRETE: [.96, .92, .88, .7], PLASTER: [.96, 1, 1.06, .8], BRICKED: [.96, 1, 1.06, .7], FACADE: [.96, 1, 1.05, .5], FACADE2: [.96, 1, 1.05, .5], FACADE3: [.96, 1, 1.05, .5] },
  water: true, landAt: shoreDist, ferries: true, statue: null, blurb: 'Lanterns, wet stone and a thief called Pasha', medals: { time: 125, flow: 30000 }, wind: [[0, 4], [1, 7], [2, 8]],
  sun: { dir: LIGHT, color: [0.70, 0.76, 1.0], intensity: 1.8 }, sky: { night: { moon: MOON, moonR: 0.075, moonL: 2.6, stars: 3, ground: [0.070, 0.036, 0.012], sky: amber } }, fog: [0.085, 0.045, 0.020, 0.0011], env: 1,
  night: { moon: MOON, wet: 1, windows: 1, spill: [0.9, 0.42, 0.14], haze: [700, 1.0] },
  bake: { hgt: [-62, -250, 208, 336], base: 11, near: [46, 17, -84, 172], far: [40, 10, -90, 330] },
  killY(p) { let y = ground(p.x, p.z) + 2; for (const k of level.kill) { tmp.copy(p).applyMatrix4(k.i); if (tmp.x > k.x0 && tmp.x < k.x1 && tmp.z < k.z0 && tmp.z > k.z1) y = Math.max(y, k.y); } return y; }, kill: [],
  play: [{ type: 'lamps', pts: [] }, { type: 'owls', need: 4, owls: [   // look: [second of the run, metres to the right, pause]
    { at: [32.34, 26.96, 27.8], post: .9, from: 9.7, to: 13, r: 1.2, look: [[10.1, 0, 1.7], [10.9, 2.4, 1.2], [12.3, 0, 1.7], [12.6, 2.4, 1.2]] },
    { at: [36.54, 24.37, -9.8], post: .8, from: 17, to: 18.8, r: 1.35, look: [[17.2, 0, 1.5], [17.6, 1.7, .9], [18.6, .2, 1.5], [17.8, -1.6, .8]] },
    { at: [42.04, 24.37, -8.3], post: .65, from: 17, to: 18.9, r: 1.35, look: [[18.6, 0, 1.5], [18.3, 1.9, .8], [17.2, 0, 1.5], [17.5, -1.7, .9]] },
    { fly: [53.2, -130, 1.7, 9.5, 5.6, 19], from: 54.6, to: 61.2, r: 1.5 },
    { at: [52.46, 18, -167.3], post: 1, from: 65.9, to: 67.4, r: 1.45, look: [[66.1, 0, 1.6], [66.6, .2, 1.4], [67.1, 0, 1.4], [66.7, 2.1, 1.2]] },
    { at: [58.96, 17.08, -174.3], post: 1.3, from: 68.4, to: 69.8, r: 1.45, look: [[69.5, 0, 1.5], [69.1, 0, 1.4], [68.7, 0, 1.3], [68.9, 2.2, 1.2]] },
    { at: [51.7, 16.61, -190.2], post: 1.7, from: 71, to: 72.3, r: 1.5, look: [[71.2, 0, 1.4], [71.7, 0, 1.4], [72.1, 0, 1.4], [71.8, -2, 1.2]] }] }],
  extra,
};
export default level;

function extra({ world, root, M, trip, course, quality }) {
  const lo = quality === 'low', U = M.U; level.kill = course.kill;
  // ---------- pools of light. The seven dark lanterns have their slots already, and light up when wake() is called ----------
  for (const l of course.lamps) { const y = l.c[0] * .4 + l.c[1] * .5 + l.c[2] * .25, k = .8; l.c = [y * 1.75, y * .82, y * .24].map((v, i) => v * k + l.c[i] * (1 - k)); }   // lantern light
  const lamps = [...course.wake.map((p, i) => ({ pos: p.clone().add(new V(0, 0.45, 0)), c: [2.6, 1.35, 0.50], r: 6.5, on: 0, wake: i, flick: 0.4 })), ...course.lamps]; const tex = lampTextures(U, lamps, -146, -272); if (lamps.length > 255) console.warn('night: too many lamps', lamps.length);
  const near = lamps.map((l, i) => ({ l, i, d: 0 }));

  // ---------- mosaic globes: one instanced mesh, the glass is drawn by its shader ----------
  const gm = new THREE.MeshBasicMaterial({ color: 0xffffff }), gu = { uGT: { value: 0 } }; gm.onBeforeCompile = sh => { Object.assign(sh.uniforms, gu);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aSeed; varying vec3 vO, vN2, vV2; varying vec2 vSd;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vO=position; vSd=aSeed; { mat4 m=modelMatrix*instanceMatrix; vN2=normalize(mat3(m)*position); vV2=normalize(cameraPosition-(m*vec4(position,1.)).xyz); }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO, vN2, vV2; varying vec2 vSd; uniform float uGT;
      float gh(vec2 p){ uvec2 q=uvec2(ivec2(p)+512); uint n=q.x*1597334677u^q.y*3812015801u; n=(n^(n>>15u))*2246822519u; n^=n>>13u; return float(n&0xffffffu)/16777215.; }`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 o=normalize(vO); float lat=asin(clamp(o.y,-1.,1.))/1.5708, a=atan(o.z,o.x)/6.2831853+.5; float R=6., v=(lat*.5+.5)*R, row=floor(v), n=max(6.,floor(15.*cos((row+.5)/R*3.14159-1.5708)/2.)*2.), u=a*n+mod(row,2.)*.5; vec2 id=vec2(mod(floor(u),n),row), f=vec2(fract(u),fract(v));
        float tr=step(f.y,1.-abs(f.x*2.-1.)); float h=gh(id+vec2(tr*40.,floor(vSd.x))), star=step(.55,fract(row*.5+vSd.y*2.)); float e=min(min(f.y,1.-f.y),min(f.x,1.-f.x)*.8); e=min(e,abs(f.y-(1.-abs(f.x*2.-1.)))*.45); float px=fwidth(v)*.9; float lead=smoothstep(.030-px*.5,.055+px,e);
        float w=fract(vSd.y*5.3); vec3 A=w<.45?vec3(1.0,.05,.03):w<.75?vec3(.01,.50,.46):vec3(.03,.09,1.0), B=w<.45?vec3(1.0,.30,.02):w<.75?vec3(.02,.72,.40):vec3(.02,.42,.75), C=vec3(1.0,.50,.10); vec3 c=mod(id.x+tr,3.)<1.?C:(h<.5?A:B); c*=.65+.7*h; c=mix(c,A*.5+B*.42+C*.08,smoothstep(.2,.6,fwidth(v)));
        float ndv=max(dot(normalize(vN2),normalize(vV2)),0.); float hot=pow(ndv,5.); vec3 g=c*(.34+.62*ndv)+c*hot*.9+vec3(1.,.45,.12)*hot*hot*.45; float fl=1.-.06*sin(uGT*9.+vSd.x)*sin(uGT*5.3+vSd.x*2.); diffuseColor.rgb=mix(vec3(.020,.014,.008),g*1.25*fl,mix(1.,lead,smoothstep(.5,.2,fwidth(v)))); }`); };
  gm.customProgramCacheKey = () => 'nightGlobe'; trip.patch(gm);
  if (course.globes.length) { const g = new THREE.SphereGeometry(1, lo ? 14 : 18, lo ? 10 : 12), n = course.globes.length, s = new Float32Array(n * 2), im = new THREE.InstancedMesh(g, gm, n), q = new THREE.Matrix4(); course.globes.forEach((b, i) => { im.setMatrixAt(i, q.makeScale(b.s, b.s * 1.02, b.s).setPosition(b.pos)); s[i * 2] = b.seed; s[i * 2 + 1] = b.hue; }); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(s, 2)); im.computeBoundingSphere(); im.name = 'globes'; root.add(im); }

  // ---------- steam: soft camera facing puffs, all in one draw call ----------
  const PUFF = lo ? 7 : 16, st = course.steam, stU = { uT: { value: 0 }, uTrip: { value: 0 }, uMoon: { value: new THREE.Color(0.20, 0.29, 0.34) } };
  { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); const n = st.length * PUFF, a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 3), box = new THREE.Box3(); st.forEach((s, i) => { box.expandByPoint(s.pos); for (let k = 0; k < PUFF; k++) { const j = i * PUFF + k; a.set([s.pos.x, s.pos.y, s.pos.z, s.r], j * 4); b.set([s.h, s.k, k / PUFF + i * 0.137, i * 3.7 + k * 1.31], j * 4); c.set(s.c, j * 3); } }); g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = n; box.expandByScalar(5); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.ShaderMaterial({ uniforms: stU, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 aA, aB; attribute vec3 aC; uniform float uT; varying vec2 vU; varying float vA, vL, vS; varying vec3 vC; void main(){ float t=fract(uT*.13+aB.z), s=aA.w*(.9+t*3.6+.8*t*t); vec3 c=aA.xyz+vec3(.55,0.,-.25)*t*t*aB.x*.38+vec3(sin(aB.w+uT*.7+t*5.),0.,cos(aB.w*1.7+uT*.6+t*4.))*.12*t*aB.x*.4; c.y+=t*aB.x+s*.35; float a=aB.w+uT*.15, cs=cos(a), sn=sin(a); vec2 q=mat2(cs,sn,-sn,cs)*position.xy; vec4 v=viewMatrix*vec4(c,1.); float near=smoothstep(.35,1.4,-v.z); v.xy+=q*s; vU=position.xy; vS=aB.w; vA=smoothstep(0.,.12,t)*pow(1.-t,1.4)*aB.y*near; vL=pow(1.-t,2.); vC=aC; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `precision highp float; varying vec2 vU; varying float vA, vL, vS; varying vec3 vC; uniform vec3 uMoon; uniform float uTrip; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5); } float n(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ float r=length(vU); float d=smoothstep(1.,.1,r)*(.35+.9*n(vU*1.7+vS)+.35*(n(vU*4.+vS*2.)-.5)); float a=clamp(d*vA*.40,0.,.6)*(1.-.7*uTrip); vec3 c=uMoon*(.7+.6*smoothstep(-.6,.8,vU.y))+vC*vL*.38; gl_FragColor=vec4(c*a,a); }` }); m.userData.noTrip = true; const o = new THREE.Mesh(g, m); o.renderOrder = 7; o.name = 'steam'; o.raycast = () => { }; if (n) root.add(o); }

  // ---------- two real lights for the animals only (the stone never sees them) ----------
  const pts = [0, 1].map(() => { const p = new THREE.PointLight(0xffffff, 0, 7, 2); p.castShadow = false; root.add(p); return p; });
  const lampAt = (p, out = [0, 0, 0]) => { out[0] = out[1] = out[2] = 0; for (const l of lamps) { if (l.on === 0) continue; const d2 = l.pos.distanceToSquared(p), R = l.r * l.r; if (d2 >= R) continue; const k = (1 - d2 / R) ** 2 / (d2 + 0.35) * (l.on ?? 1); for (let i = 0; i < 3; i++) out[i] += l.c[i] * k; } return out; };

  // ---------- the grade: deep teal shadows, warm lamps, soft halos ----------
  const L = trip.look; if (L) { L.exposure.value = 1.45; L.bloom.value = 0.30; L.bloomThreshold.value = 1.0; L.shafts.value = 0.10; L.haze.value = 0.03; L.saturation.value = 1.32; L.contrast.value = 1.16; L.vignette.value = 0.30; L.sunColor.value.setRGB(0.80, 0.86, 1.0); L.shadowTint.value.setRGB(0.82, 1.0, 1.24); L.highlightTint.value.setRGB(1.05, 1.0, 0.90); }
  world.skyAmbient = [0.120, 0.160, 0.225]; world.groundAmbient = [0.130, 0.085, 0.045]; const S0 = [0.120, 0.160, 0.225], G0 = [0.130, 0.085, 0.045], la = [0, 0, 0], sm = [0, 0, 0]; let scan = 0;
  world.lampAt = lampAt;
  return {
    lampAt, lamps, globes: gm,
    // light dark lantern number i (or the one nearest to a position): its pool fades in over half a second
    wake(w, on = true) { let i = w; if (typeof w !== 'number') { let b = 4; i = -1; course.wake.forEach((p, k) => { const d = p.distanceToSquared(w); if (d < b) { b = d; i = k; } }); } if (lamps[i]?.wake === i) lamps[i].want = on ? 1 : 0; return i; },
    update(dt, time, { cat, trip: t = 0 }) {
      gu.uGT.value = time; stU.uT.value = time; stU.uTrip.value = t;
      for (let i = 0; i < course.wake.length; i++) { const l = lamps[i]; if (!l.want && course.wake[i].distanceToSquared(cat) < 0.55) l.want = 1; const w = l.want ?? 0; if (l.on !== w) { l.on = w > l.on ? Math.min(w, l.on + dt * 2.2) : Math.max(w, l.on - dt * 2.2); tex.put(i); } }
      if (--scan <= 0) { scan = 6; for (const n of near) n.d = (n.l.on === 0 ? 1e6 : 0) + n.l.pos.distanceToSquared(cat) / Math.max(...n.l.c); near.sort((a, b) => a.d - b.d); }
      pts.forEach((p, k) => { const n = near[k], l = n.l, on = (l.on ?? 1) * flicker(time, n.i, (l.flick || 0)); if (p.userData.n !== n) { p.userData.n = n; p.intensity = 0; } p.position.copy(l.pos); p.color.setRGB(l.c[0], l.c[1], l.c[2]); p.distance = l.r; p.intensity += (on * 2.6 - p.intensity) * Math.min(1, dt * 5); });
      tmp.copy(cat); tmp.y += 0.2; lampAt(tmp, la); for (let i = 0; i < 3; i++) { sm[i] += (Math.min(1.3, la[i] * 0.30) - sm[i]) * Math.min(1, dt * 6); world.skyAmbient[i] = S0[i] + sm[i]; world.groundAmbient[i] = G0[i] + sm[i] * 0.75; }
    },
  };
}
