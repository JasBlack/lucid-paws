// The look of the game: photographic golden hour at level 0, a psychedelic Istanbul at level 1. See CONTRACT.md for the API.
import * as THREE from 'three';
import { common, vertexWarp, growth, surface, furTint, warpJS, warpWorld, PULSES } from './fx/glsl.js';
import { WORLDS, forWorld } from './fx/worlds.js';
import { createActors } from './fx/actors.js';
import { sky } from './fx/sky.js';
import { createPaletteDrift } from './fx/palette.js';
import { createPost } from './fx/post.js';
import { createLive } from './fx/live.js';
import { createParticles } from './fx/particles.js';
import { createHeads } from './fx/heads.js';

const MAX_PIXELS = { low: 0.95e6, med: 2.1e6, high: 3.7e6, ultra: 8.3e6 };
// Each catnip basket has its own journey through four scenes: 0 melt, 1 cat heads, 2 op-art, 3 hyperspace. [seconds, scene]
const JOURNEYS = [[[0, 1], [11, 0], [19, 1], [30, 2]], [[0, 0], [8, 2], [22, 1]], [[0, 2], [9, 3], [24, 1]], [[0, 0], [7, 3], [21, 2]], [[0, 1], [7, 3], [16, 0], [23, 1], [31, 2]]];
const PEAK = [12, 23];

export function createTrip({ renderer, scene, camera, quality = 'high', pixels = quality, level = '' }) {
  const reduced = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const world = WORLDS[level], own = forWorld(level), journeys = world?.journeys || JOURNEYS; warpWorld(world);      // every level has its own trip: fx/worlds.js
  const pal = createPaletteDrift(world ? [world.pal, world.pal, world.drift[0], world.pal, world.drift[1]] : undefined); pal.update(0);
  const L = { value: 0 }, T = { value: 0 }, C = { value: new THREE.Vector3() };
  const uniforms = {
    uTrip: L, uTime: T, uCat: C,                          // contract names; the trip* names below alias the same objects
    tripL: L, tripT: T, tripCat: C,
    tripMotion: { value: reduced ? 0.35 : 1 },
    tripSun: { value: new THREE.Vector3(0.7, 0.3, -0.6).normalize() },
    tripPal: { value: pal.value },
    tripPulse: { value: Array.from({ length: PULSES }, () => new THREE.Vector4()) },
    tripPulseAge: { value: new Array(PULSES).fill(100) },
    tripAxis: { value: new THREE.Vector4(0, -1, 0, 0) },
    tripEye: { value: new THREE.Vector4(0, 0, 1, 1) },
    tripGirih: { value: null }, tripTuring: { value: null },
    tripCamW: { value: new THREE.Matrix4() },
    tripScene: { value: new THREE.Vector4(1, 0, 0, 0) }, tripBeat: { value: 0 }, tripPeak: { value: 0 }, tripNext: { value: new THREE.Vector4() }, tripWay: { value: Array.from({ length: 7 }, () => new THREE.Vector4()) },
  };
  // photographic look, all live-tweakable: trip.look.exposure.value = ...
  const look = {
    exposure: { value: 1.2 }, bloom: { value: 0.16 }, bloomThreshold: { value: 1.35 }, shafts: { value: 0.75 }, vignette: { value: 0.34 }, grain: { value: 0.022 },
    ao: { value: 1 }, air: { value: 1 }, dof: { value: quality === 'low' ? 0 : 2.2 }, haze: { value: 0.11 }, saturation: { value: 1.26 }, contrast: { value: 1.3 },
    sunColor: { value: new THREE.Color(1.0, 0.78, 0.92) }, shadowTint: { value: new THREE.Color(0.93, 0.99, 1.09) }, highlightTint: { value: new THREE.Color(1.0, 0.995, 1.01) },
  };
  const post = createPost({ renderer, uniforms, quality, look, own });
  const live = createLive({ renderer, uniforms, fsq: post.fsq, quality, own });
  uniforms.tripGirih.value = live.girih; uniforms.tripTuring.value = live.turing;
  const particles = createParticles({ scene, uniforms, quality }), heads = createHeads({ scene, uniforms, quality, own, quiet: !!world });
  const actors = createActors({ scene, uniforms, quality, kind: world?.actor, own });

  // ---- material patch -------------------------------------------------------------------------------------------------
  const patched = new WeakSet();
  const vHead = own(vertexWarp) + /* glsl */`uniform highp mat4 tripCamW; varying highp vec3 vTripP;\n`;
  // Only gl_Position moves. Lighting, normals and shadow lookups stay in rest space, so golden light and shadows fold along with
  // the city and the shadow map never has to be re-rendered in warped form.
  const vTail = /* glsl */`
  #ifndef TRIP_NOVERT
  vTripP = vec3(0.);
  if(tripL > .001){ vTripP = (tripCamW*vec4(mvPosition.xyz,1.)).xyz; vec3 tripD = tripWarp(vTripP)-vTripP; gl_Position = projectionMatrix*vec4(mvPosition.xyz + mat3(viewMatrix)*tripD, 1.); }
  #endif
  `;
  const fHead = own(surface) + /* glsl */`varying highp vec3 vTripP;\n`;
  const fLit = /* glsl */`
  if(tripL > .001){
    vec3 tripN = normalize((vec4(normal,0.)*viewMatrix).xyz), tripNg = normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz);
    vec3 tripV = cameraPosition - vTripP; float tripVd = length(tripV); float tripH; vec3 tripA = diffuseColor.rgb, tripE = vec3(0.);
    #ifdef STANDARD
      float tripR = roughnessFactor, tripM = metalnessFactor;
    #else
      float tripR = 1., tripM = 0.;
    #endif
    tripSurface(tripA, tripR, tripM, tripE, tripH, vTripP, tripNg, tripN, tripV/tripVd, tripVd);
    diffuseColor.rgb = tripA; totalEmissiveRadiance += tripE;
    #ifdef STANDARD
      roughnessFactor = tripR; metalnessFactor = tripM;
    #endif
    float tripB = smoothstep(9.,2.,tripVd)*.0035;                       // relief of straps and coral, only where it can be seen
    if(tripB > 0.){ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py,normal), r2 = cross(normal,px); float dt_ = dot(px,r1);
      vec3 gr = sign(dt_)*(dFdx(tripH)*r1 + dFdy(tripH)*r2)*tripB; normal = normalize(abs(dt_)*normal - clamp(gr,-abs(dt_)*.8,abs(dt_)*.8)); }
  }
  `;
  const fUnlit = /* glsl */`
  if(tripL > .001){ vec3 tripNg = normalize(cross(dFdx(vTripP),dFdy(vTripP))), tripV = cameraPosition - vTripP; if(dot(tripNg,tripV)<0.) tripNg=-tripNg; float tripVd=length(tripV), tripR=1., tripM=0., tripH; vec3 tripE=vec3(0.);
    tripSurface(diffuseColor.rgb, tripR, tripM, tripE, tripH, vTripP, tripNg, tripNg, tripV/tripVd, tripVd); diffuseColor.rgb += tripE; }
  `;
  const noTripMat = m => m.userData?.noTrip || m.isRawShaderMaterial || m.isPointsMaterial || m.isSpriteMaterial || m.isLineBasicMaterial || m.isMeshDepthMaterial || m.isMeshDistanceMaterial;

  function patch(material) {
    if (Array.isArray(material)) { material.forEach(patch); return material; }
    if (!material || patched.has(material) || noTripMat(material)) return material;
    if (material.isShaderMaterial && !/#include <project_vertex>/.test(material.vertexShader)) return material;   // custom shaders use trip.glsl.*
    patched.add(material);
    const prev = material.onBeforeCompile, prevKeyFn = Object.prototype.hasOwnProperty.call(material, 'customProgramCacheKey') ? material.customProgramCacheKey : null;
    const prevKey = () => prevKeyFn ? prevKeyFn.call(material) : prev.toString();
    const wantsWarpOnly = material.userData?.tripWarpOnly;
    material.onBeforeCompile = function (shader, r) {
      prev.call(this, shader, r);
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace(/#endif(?=[^\s/])/g, '#endif\n'); const end = shader.vertexShader.lastIndexOf('}');
      shader.vertexShader = shader.vertexShader.slice(0, end) + vTail + '}\n';
      shader.vertexShader = shader.vertexShader.replace(/void\s+main\s*\(\s*(void)?\s*\)/, m => vHead + m);
      if (wantsWarpOnly) return;
      let f = shader.fragmentShader; const lit = '#include <normal_fragment_maps>', unlit = '#include <color_fragment>';
      if (f.includes(lit)) f = f.replace(lit, lit + fLit); else if (f.includes(unlit)) f = f.replace(unlit, unlit + fUnlit); else return;
      shader.fragmentShader = f.replace(/void\s+main\s*\(\s*(void)?\s*\)/, m => fHead + m);
    };
    material.customProgramCacheKey = () => prevKey() + (wantsWarpOnly ? '|trip-warp' : '|trip');
    material.needsUpdate = true;
    return material;
  }

  // ---- culling: warped things may enter the view while their rest position is outside it ----------------------------------
  const sph = new THREE.Sphere(), wc = new THREE.Vector3(), cullSeen = new WeakSet(); let cullArm = 0;
  function armCulling(root) {
    root.traverse(o => {
      if (cullSeen.has(o) || !o.isMesh) return; cullSeen.add(o);
      const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || !patched.has(m)) return;
      const base = o.intersectsFrustum; if (!base) return;
      o.intersectsFrustum = function (fr) {
        if (base.call(this, fr)) return true; if (L.value < 0.05) return false;
        const g = this.boundingSphere !== undefined ? this : this.geometry; if (g.boundingSphere === null) g.computeBoundingSphere();
        sph.copy(g.boundingSphere).applyMatrix4(this.matrixWorld); warpJS(sph.center, uniforms, wc); sph.center.copy(wc); sph.radius = sph.radius * 1.25 + (world?.pad || 2); return fr.intersectsSphere(sph);
      };
    });
  }

  // any custom ShaderMaterial that includes a trip.glsl chunk gets the shared uniforms, even if its author forgot to spread them
  function wire(root) {
    root.traverse(o => { if (!o.material) return; if (o.isMesh && patched.has(o.material)) tessellate(o); for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m.isShaderMaterial || wired.has(m)) continue; wired.add(m); if (!(m.fragmentShader + m.vertexShader).includes('TRIP_COMMON')) continue;
      let add = false; for (const k in uniforms) if (k.startsWith('trip') && m.uniforms[k] !== uniforms[k]) { m.uniforms[k] = uniforms[k]; add = true; } if (add) m.needsUpdate = true; } });
  }
  // A single huge quad (sea, ground) has no vertices to fold with the city: give it a grid, fine around the middle, coarse towards the horizon.
  function tessellate(o) {
    const g = o.geometry, p = g?.attributes?.position; if (!p || p.count !== 4 || o.isInstancedMesh || o.isSkinnedMesh) return; g.computeBoundingSphere(); if (g.boundingSphere.radius < 150) return;
    const N = 48, R = g.boundingSphere.radius, inner = Math.min(0.5, 300 / R), ax = []; for (let i = -N; i <= N; i++) { const u = Math.abs(i) / N, v = u < 0.75 ? u / 0.75 * inner : inner + (1 - inner) * Math.pow((u - 0.75) / 0.25, 2.2); ax.push(0.5 + 0.5 * Math.sign(i) * v); }
    const M = ax.length, out = new THREE.BufferGeometry();        // corners of a PlaneGeometry: 0 (0,0) 1 (1,0) 2 (0,1) 3 (1,1)
    for (const n in g.attributes) { const a = g.attributes[n], k = a.itemSize, arr = new a.array.constructor(M * M * k); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) for (let c = 0; c < k; c++) { const x = ax[i], y = ax[j], q = a.array; arr[(j * M + i) * k + c] = (q[c] * (1 - x) + q[k + c] * x) * (1 - y) + (q[2 * k + c] * (1 - x) + q[3 * k + c] * x) * y; } out.setAttribute(n, new THREE.BufferAttribute(arr, k, a.normalized)); out.attributes[n].gpuType = a.gpuType; }
    const idx = []; for (let j = 0; j < M - 1; j++) for (let i = 0; i < M - 1; i++) { const a = j * M + i, b = a + 1, c = a + M, d = c + 1; idx.push(a, c, b, c, d, b); } out.setIndex(idx); o.geometry = out;
  }
  const wired = new WeakSet(); let frames = 0;

  // ---- state ----------------------------------------------------------------------------------------------------------
  let target = 0, vel = 0, pi = 0, lastDt = 1 / 60, sunFound = false, cssW = 0, cssH = 0, cssD = 1, scale = 1, idle = 0; const gaze = new THREE.Vector2(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), size = new THREE.Vector2();
  function findSun() { scene.traverse(o => { if (!sunFound && (o.isDirectionalLight || o.isSunLight)) { o.getWorldPosition(a); if (o.target) { o.target.getWorldPosition(b); a.sub(b); } if (a.lengthSq() > 1e-6) { uniforms.tripSun.value.copy(a).normalize(); sunFound = true; } } }); }
  function applySize() {
    const d = cssD * scale, k = Math.min(1, Math.sqrt(MAX_PIXELS[pixels] / Math.max(1, cssW * cssH * d * d)));
    post.resize(cssW * d * k, cssH * d * k, d * k);
  }

  // the director: which scene is on, where the beat is, how deep we are
  let journey = journeys[0], age = 0, count = 0, pinned = null, cast = 0; const W4 = uniforms.tripScene.value, want = new THREE.Vector4();
  function direct(dt) {
    age += dt; let sc = 0; for (const [t, s] of journey) if (age >= t) sc = s; want.set(+(sc === 0), +(sc === 1), +(sc === 2), +(sc === 3)); if (pinned) want.copy(pinned.scene);
    const k = 1 - Math.exp(-dt * .8); W4.lerp(want, k); const sum = W4.x + W4.y + W4.z + W4.w || 1; W4.multiplyScalar(1 / sum);
    const p = pinned ? pinned.peak : THREE.MathUtils.smoothstep(age, PEAK[0], PEAK[0] + 5) * (1 - THREE.MathUtils.smoothstep(age, PEAK[1], PEAK[1] + 4));
    uniforms.tripPeak.value += (p * THREE.MathUtils.smoothstep(L.value, 0.4, 0.9) - uniforms.tripPeak.value) * (1 - Math.exp(-dt * 3));
    uniforms.tripBeat.value += dt * (0.42 + 0.14 * uniforms.tripPeak.value) * (0.5 + 0.5 * uniforms.tripMotion.value);
    // one show at a time over the quiet sky: what flies about comes and goes, and stays away while the heads have the stage
    cast = THREE.MathUtils.smoothstep(0.5 - 0.95 * Math.cos((age - 1.5) * 0.45), 0.1, 0.9) * (1 - THREE.MathUtils.smoothstep(W4.y, 0.1, 0.5));
  }
  const trip = {
    begin(i = count) { journey = journeys[Math.abs(i) % journeys.length]; count = i + 1; age = 0; W4.set(0, 0, 0, 0).setComponent(journey[0][1], 1); },
    pin(scene, peak = 0) { pinned = scene ? { scene: new THREE.Vector4(...[0, 1, 2, 3].map(k => +(k === scene - 1))), peak } : null; if (pinned) W4.copy(pinned.scene); },   // tests: pin(1..4), pin(0) lets go
    uniforms, look, patch, palette: pal.value, particles: particles.group, live,
    glsl: { common: own(common), vertexWarp: own(vertexWarp), growth: own(growth), surface: own(surface), sky: own(sky()), furTint: own(furTint) },
    get level() { return L.value; },
    set level(v) { target = L.value = Math.min(1, Math.max(0, v)); vel = 0; },     // hard set (tests, respawn)
    get target() { return target; },
    setLevel(v) { target = Math.min(1, Math.max(0, v)); if (target > 0 && L.value === 0 && age > 1) trip.begin(); },
    // where the level runs to, what it turns around and where its lamps are
    setWorld(w) { const a = w.spawn?.pos, b = w.goal?.pos, c = w.course?.tower?.c || b; if (a && b) { const x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1; uniforms.tripAxis.value.set(x / l, z / l, c?.x ?? b.x, c?.z ?? b.z); } actors.setWorld(w.course?.lights); },
    set saving(v) { post.saving = v; },   // slow machines: no marched light
    setAir(U, o) { post.setAir(U, o); },
    setCat(model) { post.setCat(model); },   // whose outline ripples and glows
    setSun(dir) { uniforms.tripSun.value.copy(dir).normalize(); sunFound = true; },
    get size() { return post.size; },
    get reducedMotion() { return uniforms.tripMotion.value < 1; },
    setReducedMotion(on) { uniforms.tripMotion.value = on ? 0.35 : 1; },
    // the next few seconds of the run, so the patterns can leave the path readable. null: no idea
    way(pts) { const W = uniforms.tripWay.value, on = pts ? 1 : 0; for (let i = 0; i < 7; i++) { if (pts) { W[i].x = pts[i].x; W[i].y = pts[i].y; W[i].z = pts[i].z; } W[i].w += (on - W[i].w) * .06; } },
    // the next landing: a ring of light waits there. It fades out here and in again there, it never slides
    next(p, dt) { const N = uniforms.tripNext.value, far = !p || a.copy(p).distanceToSquared(N) > 1.2; if (far && N.w > 0) N.w = Math.max(0, N.w - dt * 12); else if (p) { N.x = p.x; N.y = p.y; N.z = p.z; N.w = Math.min(1, N.w + dt * 7); } },
    // strength ~0..1.5; position defaults to the cat. Patterns bloom outwards from it.
    pulse(strength = 1, position) {
      if (L.value < 0.01 && target === 0) return;
      const slot = uniforms.tripPulse.value[pi]; const p = position || C.value; slot.set(p.x, p.y, p.z, Math.min(1.2, strength)); uniforms.tripPulseAge.value[pi] = 0; pi = (pi + 1) % PULSES;
    },
    update(dt, s = {}) {
      dt = Math.min(0.1, Math.max(0, dt || 0)); lastDt = dt;
      if (s.cat) C.value.copy(s.cat);
      // critically damped approach: ~7 s onset, ~6 s comedown, no corner at either end
      const w = target > L.value ? 0.7 : 0.8; const acc = w * w * (target - L.value) - 2 * w * vel; vel += acc * dt; L.value = Math.min(1, Math.max(0, L.value + vel * dt));
      if (target === 0 && L.value < 0.004) { L.value = 0; vel = 0; } if (target === 1 && L.value > 0.997) { L.value = 1; vel = 0; }
      const ages = uniforms.tripPulseAge.value; for (let i = 0; i < PULSES; i++) { ages[i] += dt; if (ages[i] > 4) uniforms.tripPulse.value[i].w = 0; }
      if (L.value > 0) {
        T.value += dt * (0.3 + 0.4 * uniforms.tripMotion.value); pal.update(T.value * 1.5); direct(dt);
        // gaze: the eye follows the cat, with a slow blink every now and then
        const cam = s.camera || camera, S = uniforms.tripSun.value; a.copy(C.value).sub(cam.position).normalize(); b.crossVectors(S, THREE.Object3D.DEFAULT_UP).normalize(); c.crossVectors(b, S);
        const k = 1 - Math.exp(-dt * 2.2), v = s.vel; gaze.x += (THREE.MathUtils.clamp(a.dot(b) * 1.6 + (v ? v.dot(b) * 0.05 : 0), -1, 1) - gaze.x) * k; gaze.y += (THREE.MathUtils.clamp((a.dot(c) - 0.05) * 1.6, -1, 1) - gaze.y) * k;
        const ph = T.value % 11, bl = ph > 9.2 ? Math.sin((ph - 9.2) / 1.8 * Math.PI) : 0;
        uniforms.tripEye.value.set(gaze.x, gaze.y, (1 - 0.96 * bl * bl) * THREE.MathUtils.smoothstep(L.value, 0.08, 0.5), 1);
      }
    },
    resize(w, h, dpr = 1, part = 1) {   // dpr: sharpness of the canvas, part: how much of it the scene is drawn with
      scale = part;
      cssW = w; cssH = h; cssD = dpr; if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr); renderer.getSize(size); if (size.x !== w || size.y !== h) renderer.setSize(w, h, false); applySize();
    },
    render(sc = scene, cam = camera) {
      if (!cssW) { renderer.getSize(size); trip.resize(size.x, size.y, renderer.getPixelRatio()); }
      if (!sunFound) findSun(); if (frames++ < 3 || frames % 120 === 0) wire(sc);
      if (cam.parent === null) cam.updateMatrixWorld(); uniforms.tripCamW.value.copy(cam.matrixWorld);
      const keep = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = false;
      if (frames === 1) { post.warm(); live.update(); }
      if (L.value > 0) { if (cullArm-- <= 0) { armCulling(sc); cullArm = 60; } live.update(); }
      else if (idle++ > 30) live.warm(quality === 'low' ? 2 : 4);                 // grow the reaction-diffusion field ahead of the first trip
      renderer.autoClear = auto; renderer.setRenderTarget(keep);
      particles.update(post.size[1] / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov || 55) / 2)));
      heads.update(lastDt, cam); actors.update(lastDt, cam, cast);
      if (frames === 1) { particles.group.visible = heads.group.visible = true; if (actors.group) actors.group.visible = true; }                                         // compiles; everything in it is transparent at level 0
      post.render(sc, cam, lastDt);
    },
    dispose() { post.dispose(); scene.remove(particles.group, heads.group); if (actors.group) scene.remove(actors.group); },
  };
  return trip;
}
