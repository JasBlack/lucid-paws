// The mirror in the water and the net of light under it.
// Mirror: the scene once more through a camera flipped under the water line, half float, a share of the screen height (gfx.reflect), at most 900 x 506.
// Its alpha says where something solid stands, so the painted sky in the water stays exactly as it was and only objects replace it.
import * as THREE from 'three';
import { gfx } from '../gfx.js';
const LAYER = 3, V = THREE.Vector3;

// ---------- shader side ----------
// MIR needs vWp, wRough and the lit normal; it leaves mirA (how much of the sky is covered) for glitter that has to hide behind hulls
export const MIR_FP = /* glsl */`uniform sampler2D tRef; uniform highp mat4 uRefM; uniform vec4 uRefK; // strength, picture height in pixels, water level, -
vec4 mirrorAt(vec3 p, vec3 n, float rough){ vec3 V=p-cameraPosition; float D=length(V); V/=D; vec3 R=reflect(V,n); R.y=max(R.y,.004); R=normalize(R); float t=clamp(D*.45,.5,9.); vec4 q=uRefM*vec4(p+R*t,1.); vec2 u=q.xy/q.w, e=vec2(.75,1.)/uRefK.y;
  float s=clamp(rough*.55*t/(D+t),.002,.028), j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; vec4 m=vec4(0.); // small waves smear a reflection up and down, hardly sideways
  ${'TAPS'} return m; }
`;
const taps = n => `float l=clamp(log2(s*uRefK.y*${(2.4 / n).toFixed(3)}),0.,2.5); for(int i=0;i<${n};i++){ float o=(float(i)-${((n - 1) / 2).toFixed(1)}+j*.8)*${(2.4 / n).toFixed(3)}; m+=textureLod(tRef,clamp(u+vec2(0.,o*s),e,1.-e),l); } m*=${(1 / n).toFixed(5)};`;
export const mirrorFP = () => gfx.reflect ? MIR_FP.replace('TAPS', taps(gfx.reflect > .4 ? 6 : 4)) : '';
// k: how much of the ripple the mirror picture follows. clear: a surface you can see through takes care of its own body colour
export const mirrorTail = (k = '.4', clear) => gfx.reflect ? /* glsl */`float mirA=0.; if(uRefK.x>.001&&abs(vWp.y-uRefK.z)<.06){ vec3 nW=inverseTransformDirection(normal,viewMatrix), n=normalize(vec3(nW.x*${k},nW.y,nW.z*${k})); vec4 m=mirrorAt(vWp,n,roughnessFactor); m*=uRefK.x; mirA=min(m.a,1.);
  float c=max(dot(normalize(cameraPosition-vWp),n),0.), F=.02+.98*pow(1.-c,5.); outgoingLight+=m.rgb*F-(reflectedLight.indirectSpecular${clear ? '' : '+(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse)*F'})*mirA; }
` : 'const float mirA=0.;\n';

// a real caustic: light bent by a small periodic sea, traced on to the floor below, red bent a little less than blue. Tiles, 1 = the light that would fall without waves
let cau = null;
export function causticTexture() { if (cau) return cau;
  const N = 256, S = 2, W = [], sum = [new Float32Array(N * N), new Float32Array(N * N), new Float32Array(N * N)]; let a = 11; const r = () => (a = Math.imul(a ^ a >>> 15, 0x2c1b3c6d) + 0x6D2B79F5 | 0, ((a ^ a >>> 13) >>> 0) / 4294967296);
  for (let i = 0; i < 26; i++) { const an = r() * 6.2832, k = 2 + r() * 5.5, x = Math.round(Math.cos(an) * k), y = Math.round(Math.sin(an) * k), l = Math.hypot(x, y); if (l < 1.5) continue; W.push([x * 6.2832, y * 6.2832, r() * 6.2832, 1 / l ** 2.1]); }
  for (let j = 0; j < N * S; j++) for (let i = 0; i < N * S; i++) { const u = (i + .5) / (N * S), v = (j + .5) / (N * S); let gx = 0, gy = 0; for (const w of W) { const c = Math.cos(w[0] * u + w[1] * v + w[2]) * w[3]; gx += w[0] * c; gy += w[1] * c; }
    for (let q = 0; q < 3; q++) { const d = .0063 * (1 + (q - 1) * .055), px = ((u + gx * d) % 1 + 2) % 1 * N, py = ((v + gy * d) % 1 + 2) % 1 * N, x = px | 0, y = py | 0, fx = px - x, fy = py - y, x1 = (x + 1) % N, y1 = (y + 1) % N, t = sum[q]; t[y % N * N + x % N] += (1 - fx) * (1 - fy); t[y % N * N + x1] += fx * (1 - fy); t[y1 * N + x % N] += (1 - fx) * fy; t[y1 * N + x1] += fx * fy; } }
  const d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { for (let q = 0; q < 3; q++) d[i * 4 + q] = Math.min(255, sum[q][i] / (S * S) * 42); d[i * 4 + 3] = 255; }
  cau = new THREE.DataTexture(d, N, N); cau.wrapS = cau.wrapT = THREE.RepeatWrapping; cau.minFilter = THREE.LinearMipmapLinearFilter; cau.magFilter = THREE.LinearFilter; cau.generateMipmaps = true; cau.anisotropy = 4; cau.needsUpdate = true; return cau; }
// two nets drift through each other: faint on their own, bright where they meet. 1 is the mean, ~4 on a fold. Nothing passes a point faster than about once a second
export const CAUSTIC = /* glsl */`uniform sampler2D tCau; vec3 caustic(vec2 p, float t, float b){ vec2 w=vec2(sin(p.y*1.3+t*.45),cos(p.x*1.1-t*.38))*.10; vec3 a=texture(tCau,p*.31+w*.4+t*vec2(.017,.011),b).rgb, c=texture(tCau,mat2(.8,.6,-.6,.8)*p*.26-w*.5-t*vec2(.012,.019),b).rgb; return min(a,c)*3.8+(a+c)*1.45; }
`;
// sun thrown up again by the water on to hulls, quay sides and the undersides of decks, up to 2.5 m above it. p: the lit point, y: water level. Follow the beam back down to where it left the water
export const FLICK = /* glsl */`vec3 flicker(vec3 p, vec3 n, float y, out vec2 H){ float h=p.y-y; H=p.xz+uSunD.xz*(max(h,0.)/uSunD.y); if(h<-.05||h>2.5) return vec3(0.); float nl=max(dot(n,vec3(uSunD.x,-uSunD.y,uSunD.z))*.85+.15,0.), k=smoothstep(2.5,.3,h)*smoothstep(-.05,.05,h)*smoothstep(40.,18.,length(p-cameraPosition)); if(nl*k<.004) return vec3(0.); vec3 c=caustic(H*1.1,uWT*1.25,h*.7); return c*c*.55*nl*k; }
`;
export const cauUniforms = () => ({ tCau: { value: causticTexture() } });

// ---------- the mirror pass ----------
export function createReflect({ scene, root, trip, U, level = {}, quality }) {
  const R = { tRef: { value: null }, uRefM: { value: new THREE.Matrix4() }, uRefK: { value: new THREE.Vector4(0, 300, 0, 0) } }, on = gfx.reflect > 0 && level.water && level.mirror !== false; /* mirror: false where the sea is only a sliver between far roofs */ const api = { uniforms: R, stats: { calls: 0, tris: 0, items: 0, shown: 0, ran: false }, force: false, off: false, dispose() { } }; if (!on) return api;
  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: quality === 'high' ? 4 : 2, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }); rt.texture.name = 'water mirror'; R.tRef.value = rt.texture;
  const cam = new THREE.PerspectiveCamera(); cam.layers.set(LAYER); cam.matrixAutoUpdate = true; const pl = new THREE.Plane(), c4 = new THREE.Vector4(), q4 = new THREE.Vector4(), fr = new THREE.Frustum(), pv = new THREE.Matrix4(), rot = new THREE.Matrix4(), look = new V(), eye = new V(), at = new V(), up = new V(), s = new THREE.Sphere(), p = new V(), box = new THREE.Box3(), clearC = new THREE.Color(), BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  const items = [], waters = [], land = level.landAt; let age = 1e9, busy = false, seen = true, k = 1, cur = null, query = null, asked = null, gl = null, W = 0, H = 0;
  // what may stand in the mirror: solid things of the world and the bare body of the cat. No sky, no sprites, no fur shells, no HUD
  const solid = o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return m && !m.transparent && !m.isPointsMaterial && !o.isPoints && !o.isLine && !o.isSprite && o.name !== 'sky' && o.renderOrder >= 0; };
  function scan() { age = 0; items.length = waters.length = 0; const add = o => { if (o.isLight) o.layers.enable(LAYER); else if (o.isMesh) { if (o.userData.mirror) waters.push(o); else if (o.userData.noMirror || o.name === 'water' || !solid(o)) o.layers.disable(LAYER); else { if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); } else if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); items.push(o); } } };
    root.traverse(add); for (const c of scene.children) if (c !== root) c.traverse(o => { if (o.isLight) add(o); else if (o.isSkinnedMesh) { if (solid(o) && !o.material.defines?.SHELLS && !o.geometry.isInstancedBufferGeometry) { o.userData.cat = true; items.push(o); } } }); api.stats.items = items.length; }
  // A thing shows in the water only if the point where its picture lies is water: the line eye > mirrored thing meets the surface h / (h + height) of the way out
  const wanted = (o, y, h, eye) => { if (o.userData.cat) { const c = trip?.uniforms?.tripCat?.value; return !c || c.y - y < 9 && c.distanceTo(eye) < 30; }
    s.copy(o.boundingSphere || o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); const top = s.center.y + s.radius - y; if (top < 0) return false; const d = s.center.distanceTo(eye); if (d - s.radius > 0 && s.radius / d < .0035) return false; if (!land) return true;
    if (d < s.radius) return true; const hi = Math.min(top, o.geometry.boundingBox ? o.geometry.boundingBox.max.y - y + (o.matrixWorld.elements[13] || 0) : top); for (let i = 0; i < 4; i++) { const f = h / (h + Math.max(.01, hi * i / 3)), x = eye.x + (s.center.x - eye.x) * f, z = eye.z + (s.center.z - eye.z) * f; if (land(x, z) < s.radius * f) return true; } return false; };
  // is there any water on the screen at all? The card counts the water's visible pixels (answer a few frames late, never waited for)
  function ask(o) { if (o.userData.asks) return; o.userData.asks = 1; const b = o.onBeforeRender, a = o.onAfterRender; o.onBeforeRender = function (r, sc, c, ...x) { b.call(this, r, sc, c, ...x); if (busy || query || !gl || c !== api.main) return; query = gl.createQuery(); gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, query); asked = this; }; o.onAfterRender = function (...x) { a.apply(this, x); if (asked === this) { gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); asked = null; wait = true; } }; }
  let wait = false; const poll = () => { if (query && wait && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) { seen = !!gl.getQueryParameter(query, gl.QUERY_RESULT); gl.deleteQuery(query); query = null; wait = false; } };
  // the nearest pool in view wins over the sea: one mirror a frame
  function pick(c) { let best = null, bd = 1e9; pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); fr.setFromProjectionMatrix(pv); for (const o of waters) { if (!o.visible) continue; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); s.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); const y = o.matrixWorld.elements[13] + (o.userData.mirror.y || 0), r = o.userData.mirror.reach || 1e9, d = s.center.distanceTo(eye) - s.radius; if (eye.y < y + .02 || d > r || !fr.intersectsSphere(s)) continue; const w = r < 1e8 ? d - 1e6 : 0; if (w < bd) { bd = w; best = o; } } return best; }
  function render(r, main, target) {
    if (busy) return; const L = trip?.uniforms?.tripL?.value || 0; gl ||= r.getContext(); api.main = main; api.stats.ran = false; api.stats.seen = seen; const kT = 1 - THREE.MathUtils.smoothstep(L, .02, .30); // the trip melts the mirror away with the rest of the solid world
    // from one surface to another through nothing, never with a jump
    if (age++ > 90) scan(); poll(); eye.setFromMatrixPosition(main.matrixWorld); let w = kT > 0 && !api.off ? pick(main) : null; if (w && cur && w !== cur && !api.force && k > .13 && cur.visible) { k -= .24; w = cur; } else if (w !== cur) { if (w && cur) k = 0; if (w) cur = w; seen = true; } if (w) ask(w); const warm = waters.length && target && target.height < 32;
    if (!w && !warm) { R.uRefK.value.x = 0; if (!w) { seen = true; } return; } if (!seen && !api.force && !warm) { k = 0; R.uRefK.value.x = 0; return; } k = api.force ? 1 : Math.min(1, k + .12);
    if (!warm) { const th = target ? target.height : r.domElement.height, tw = target ? target.width : r.domElement.width; let h = Math.min(506, Math.round(th * gfx.reflect)), wd = Math.round(h * tw / th); if (wd > 900) { h = Math.round(h * 900 / wd); wd = 900; } if (wd !== W || h !== H) { rt.setSize(W = wd, H = h); } }
    const y = w ? w.matrixWorld.elements[13] + (w.userData.mirror.y || 0) : 0, h = eye.y - y;
    // the flipped camera; its near plane is the water, so nothing below the surface can get in the way
    rot.extractRotation(main.matrixWorld); look.set(0, 0, -1).applyMatrix4(rot).add(eye); at.set(look.x, 2 * y - look.y, look.z); up.set(0, 1, 0).applyMatrix4(rot); up.y = -up.y; cam.position.set(eye.x, y - h, eye.z); cam.up.copy(up); cam.lookAt(at); cam.near = main.near; cam.far = main.far; cam.projectionMatrix.copy(main.projectionMatrix); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    R.uRefM.value.copy(BIAS).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); R.uRefK.value.set(kT * k, H || 300, y, 0);
    { pl.setFromNormalAndCoplanarPoint(p.set(0, 1, 0), at.set(0, y - .015, 0)).applyMatrix4(cam.matrixWorldInverse); c4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = cam.projectionMatrix.elements; q4.set((Math.sign(c4.x) + e[8]) / e[0], (Math.sign(c4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c4.multiplyScalar(2 / c4.dot(q4)); e[2] = c4.x; e[6] = c4.y; e[10] = c4.z + 1; e[14] = c4.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
    let n = 0; for (const o of items) { if (warm || wanted(o, y, h, eye)) { o.layers.enable(LAYER); n++; } else o.layers.disable(LAYER); } api.stats.shown = n;
    const sm = r.shadowMap, au = sm.autoUpdate, nu = sm.needsUpdate, ac = r.autoClear, ma = scene.matrixWorldAutoUpdate, a = r.getClearAlpha(), face = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel(), old = r.getRenderTarget(), bg = scene.background, ar = r.info.autoReset, c0 = r.info.render.calls, t0 = r.info.render.triangles, tw = trip?.uniforms?.tripCamW?.value; r.getClearColor(clearC); if (tw) rot.copy(tw), tw.copy(cam.matrixWorld);
    busy = true; if (!warm) { sm.autoUpdate = false; sm.needsUpdate = false; } scene.matrixWorldAutoUpdate = false; scene.background = null; r.info.autoReset = false; r.autoClear = true; r.setClearColor(0, 0);
    try { r.setRenderTarget(rt); r.render(scene, cam); } finally { busy = false; sm.autoUpdate = au; sm.needsUpdate = nu; scene.matrixWorldAutoUpdate = ma; scene.background = bg; r.autoClear = ac; r.setClearColor(clearC, a); r.setRenderTarget(old, face, mip); r.info.autoReset = ar; if (tw) tw.copy(rot); }
    api.stats.ran = true; api.stats.calls = r.info.render.calls - c0; api.stats.tris = r.info.render.triangles - t0; }
  // runs by itself just before the main picture is drawn: matrices are fresh, nothing is bound yet that would have to be redone
  const prev = scene.onBeforeRender; scene.onBeforeRender = function (r, sc, c, target) { prev.call(this, r, sc, c, target); if (c.isPerspectiveCamera && c !== cam) render(r, c, target); };
  return Object.assign(api, { rt, cam, render, scan, dispose() { rt.dispose(); if (query) gl.deleteQuery(query); scene.onBeforeRender = prev; } });
}
