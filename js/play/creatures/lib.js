// Shared tools for the creatures: a geometry builder, a lit material whose vertices can be bent in the shader (and in the shadow),
// and unlit effect materials that follow the trip's warp.
import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sat = v => clamp(v, 0, 1);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), TAU = Math.PI * 2;
export function rng(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// smooth curve through keys [[t, v0, v1...], ...]
export function curve(keys) {
  const n = keys.length, d = keys[0].length;
  return t => { let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++; const a = keys[Math.max(0, i - 1)], b = keys[i], c = keys[i + 1], e = keys[Math.min(n - 1, i + 2)], w = c[0] - b[0], u = clamp((t - b[0]) / w, 0, 1), out = [];
    for (let k = 1; k < d; k++) { let m0 = i ? (c[k] - a[k]) / (c[0] - a[0]) * w : c[k] - b[k], m1 = i < n - 2 ? (e[k] - b[k]) / (e[0] - b[0]) * w : c[k] - b[k]; const u2 = u * u, u3 = u2 * u; out.push((2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m1); }
    return out; };
}

// Merged geometry. Every vertex: position, normal, aC (sqrt-encoded linear colour + ambient occlusion), aM (metal, roughness, glow, pattern id / 8), aX (free vec4)
const _a = V(), _b = V(), _p = V(), _n = V(), _nm = new THREE.Matrix3();
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.x = []; this.i = []; this.m4 = null; }
  get verts() { return this.p.length / 3; } get tris() { return this.i.length / 3; }
  vert(p, n, o, u = 0, v = 0) {
    if (o.mat) { p = p.clone().applyMatrix4(o.mat); n = n.clone().applyMatrix3(_nm.getNormalMatrix(o.mat)).normalize(); }
    const f = (q, d) => { const r = typeof q === 'function' ? q(u, v, p, n) : q; return r === undefined ? d : r; }, c = f(o.col, [1, 1, 1]), m = f(o.m, [0, .5, 0, 0]), x = f(o.x, [0, 0, 0, 0]), ao = f(o.ao, 1);
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(Math.sqrt(sat(c[0])), Math.sqrt(sat(c[1])), Math.sqrt(sat(c[2])), ao); this.m.push(m[0], m[1], m[2] || 0, (m[3] || 0) / 8); this.x.push(...x); return this.verts - 1;
  }
  // parametric surface f(u,v,out), u,v in 0..1; faces point away from its own centre unless o.inside / o.flip is given
  surf(nu, nv, f, o = {}) {
    const P = [], N = [], c = V(), e = 1e-3, base = this.verts, at = (u, v) => f(u, v, V()) ;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = at(u, v); P.push(p); c.add(p);
      const u2 = clamp(u, e * 2, 1 - e * 2), v2 = clamp(v, e * 2, 1 - e * 2); _a.copy(at(u2 + e, v2)).sub(at(u2 - e, v2)); _b.copy(at(u2, v2 + e)).sub(at(u2, v2 - e)); N.push(V().crossVectors(_a, _b).normalize()); }
    c.multiplyScalar(1 / P.length); let s = 0; P.forEach((p, k) => { s += _p.copy(p).sub(o.center || c).dot(N[k]); }); let fl = s < 0; if (o.inside) fl = !fl; if (o.flip !== undefined) fl = o.flip;
    let k = 0; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++, k++) { if (fl) N[k].negate(); this.vert(P[k], N[k], o, i / nu, j / nv); }
    const neg = o.mat && o.mat.determinant() < 0; if (neg) fl = !fl;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * (nv + 1) + j, b = a + nv + 1; fl ? this.i.push(a, a + 1, b, b, a + 1, b + 1) : this.i.push(a, b, a + 1, b, b + 1, a + 1); }
    return this;
  }
  tube(pts, r, seg, o = {}) {
    const n = pts.length, base = this.verts, T = V(), A = V(), B = V(), closed = o.closed; let prev = null;
    for (let i = 0; i < n; i++) { T.copy(pts[closed ? (i + 1) % (n - 1) : Math.min(n - 1, i + 1)]).sub(pts[closed ? (i ? i - 1 : n - 2) : Math.max(0, i - 1)]).normalize();
      if (!prev) A.set(0, 1, 0).cross(T).lengthSq() < .01 ? A.set(1, 0, 0) : A.normalize(); else A.copy(prev); A.addScaledVector(T, -A.dot(T)).normalize(); prev = A.clone(); B.crossVectors(T, A); const u = i / (n - 1), R = typeof r === 'function' ? r(u) : r;
      for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, sy = o.flat || 1; _n.copy(A).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); this.vert(V().copy(pts[i]).addScaledVector(A, Math.cos(a) * R).addScaledVector(B, Math.sin(a) * R * sy), _n, o, u, j / seg); }
      if (i) for (let j = 0; j < seg; j++) { const a = base + (i - 1) * (seg + 1) + j, b = a + seg + 1; this.i.push(a, a + 1, b, b, a + 1, b + 1); } }
    return this;
  }
  // profile [[r, y], ...] turned around +y; corners sharper than ~40 degrees stay crisp
  lathe(prof, seg, o = {}) {
    const nr = k => { const a = prof[k], b = prof[k + 1]; if (!a || !b) return null; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
    for (let k = 0; k < prof.length - 1; k++) { const me = nr(k), av = q => { if (!q || q[0] * me[0] + q[1] * me[1] < .76) return me; const l = Math.hypot(q[0] + me[0], q[1] + me[1]); return [(q[0] + me[0]) / l, (q[1] + me[1]) / l]; }, n0 = av(nr(k - 1)), n1 = av(nr(k + 1)), base = this.verts;
      for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, c = Math.cos(a), s = Math.sin(a); for (const [q, n, t] of [[prof[k], n0, 0], [prof[k + 1], n1, 1]]) this.vert(V(q[0] * c, q[1], q[0] * s), V(n[0] * c, n[1], n[0] * s), o, i / seg, (k + t) / (prof.length - 1)); }
      for (let i = 0; i < seg; i++) { const a = base + i * 2; if (prof[k][0] > 1e-5) this.i.push(a, a + 1, a + 2); if (prof[k + 1][0] > 1e-5) this.i.push(a + 1, a + 3, a + 2); } }
    return this;
  }
  ball(x, y, z, a, b, c, o = {}) { return this.surf(o.nu || 12, o.nv || 16, (u, v, q) => q.set(x + a * Math.sin(u * Math.PI) * Math.cos(v * TAU), y + b * Math.cos(u * Math.PI), z + c * Math.sin(u * Math.PI) * Math.sin(v * TAU)), o); }
  add(g, o = {}) { const P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, base = this.verts; for (let i = 0; i < P.count; i++) this.vert(V().fromBufferAttribute(P, i), V().fromBufferAttribute(N, i), o, T ? T.getX(i) : 0, T ? T.getY(i) : 0); const n = g.index ? g.index.count : P.count; for (let i = 0; i < n; i++) this.i.push(base + (g.index ? g.index.getX(i) : i)); return this; }
  build() {
    const g = new THREE.BufferGeometry(), u8 = a => new Uint8Array(a.map(v => Math.round(sat(v) * 255)));
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aC', new THREE.BufferAttribute(u8(this.c), 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(u8(this.m), 4, true)); g.setAttribute('aX', new THREE.Float32BufferAttribute(this.x, 4));
    g.setIndex(new THREE.BufferAttribute(this.verts < 65536 ? new Uint16Array(this.i) : new Uint32Array(this.i), 1)); g.computeBoundingSphere(); return g;
  }
}
export const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V(s, s, s) : s);
export const mirrorX = m => new THREE.Matrix4().makeScale(-1, 1, 1).multiply(m || new THREE.Matrix4());

// value noise, usable without the trip's chunks
export const NOISE = /* glsl */`
#ifndef CR_NOISE
#define CR_NOISE
float crH(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float crN(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(crH(i),crH(i+vec3(1,0,0)),f.x),mix(crH(i+vec3(0,1,0)),crH(i+vec3(1,1,0)),f.x),f.y),mix(mix(crH(i+vec3(0,0,1)),crH(i+vec3(1,0,1)),f.x),mix(crH(i+vec3(0,1,1)),crH(i+vec3(1,1,1)),f.x),f.y),f.z); }
#endif
`;

// Lit material for creature meshes built with Geo.
//  vp      declarations for both the colour and the shadow vertex shader
//  bend    GLSL statements that may change `vec3 p, n` (object space) and use position, normal, aX, aM
//  surf    GLSL that may change `vec3 col; float metal, rough, ao; vec3 glow, N(view space)`; has vWp, vLp (rest position), vX, vM, V (view space to the eye)
//  film    0..1, how much of a soap film it gets in the trip.   sss: light through thin parts, rgb multiplier expression
export function lit({ trip, key, uniforms = {}, vp = '', bend = '', fp = '', surf = '', film = .8, sss = '', side = THREE.FrontSide, instanced = false, solid = true, defines, ink = 1, stay = 0 }) {
  const m = new THREE.MeshStandardMaterial({ side, metalness: 1, roughness: 1 }); m.name = 'creature-' + key; if (defines) m.defines = { ...m.defines, ...defines };
  const vHead = `attribute vec4 aC, aM, aX;\n${vp}\nvec3 crP, crNo;\nvoid crBend(){ vec3 p=position, n=normal;\n${bend}\ncrP=p; crNo=n; }\n`;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, trip.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${trip.glsl.common}${NOISE}varying vec4 vC, vM, vX; varying highp vec3 vWp, vLp;\n${vHead}`)
      .replace('#include <beginnormal_vertex>', 'crBend(); vec3 objectNormal = crNo;').replace('#include <begin_vertex>', `vec3 transformed = crP; vC=aC; vM=aM; vX=aX; vLp=position; { vec4 q=vec4(crP,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vWp=(modelMatrix*q).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${trip.glsl.common}${NOISE}varying vec4 vC, vM, vX; varying highp vec3 vWp, vLp; vec3 crGlow; float crAO;\n${fp}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 col=vC.rgb*vC.rgb, glow=vec3(0.), N=normal, V=normalize(vViewPosition); float metal=vM.x, rough=vM.y, ao=vC.a; glow=col*vM.z*6.;
          ${surf}
          if(tripL>.001){ float nv=clamp(dot(N,V),0.,1.), l=dot(col,vec3(.3,.6,.1)); vec3 f=tripRainbow(nv*.85+vWp.y*.22+dot(vWp.xz,vec2(.05,.04))-tripT*.10); float k=smoothstep(.1,.7,tripL)*${film.toFixed(2)};
            col=mix(col,f*(.22+.9*sqrt(l)),k*(.20+.50*(1.-nv)*(1.-nv))); glow+=col*k*${stay.toFixed(2)}; glow+=f*(pow(1.-nv,2.5)*.45+.02)*k; float ink=smoothstep(.36,.16,nv)*smoothstep(1.,5.,length(vViewPosition))*k*${ink.toFixed(2)}; col*=1.-.94*ink; glow*=1.-.97*ink; metal*=1.-ink; rough=mix(rough,1.,ink); rough=mix(rough,min(rough,.22),k*.7); metal=mix(metal,.75,k*.45); }
          diffuseColor.rgb=col; metalnessFactor=metal; roughnessFactor=clamp(rough,.045,1.); normal=normalize(N); crGlow=glow; crAO=ao; totalEmissiveRadiance+=glow; }`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=crAO; reflectedLight.indirectSpecular*=crAO*crAO; reflectedLight.directDiffuse*=mix(.35,1.,crAO); reflectedLight.directSpecular*=crAO;
        #if NUM_DIR_LIGHTS > 0
        ${sss ? `{ vec3 Lc=directionalLights[0].color; float b=saturate(dot(-normal,directionalLights[0].direction)); reflectedLight.directDiffuse+=Lc*diffuseColor.rgb*(${sss})*b*.32; }` : ''}
        #endif`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>${solid ? '\n gl_FragColor.a=.25;' : ''}`);   // alpha .25: stays itself in the trip (fx/post.js)
  };
  m.customProgramCacheKey = () => 'cr-' + key; m.userData.tripWarpOnly = true; trip.patch(m);
  const d = new THREE.MeshDepthMaterial({ side }); d.shadowSide = side === THREE.DoubleSide ? THREE.DoubleSide : null; if (defines) d.defines = { ...defines };
  d.onBeforeCompile = s => { Object.assign(s.uniforms, trip.uniforms, uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${trip.glsl.common}${NOISE}${vHead}`).replace('#include <begin_vertex>', 'crBend(); vec3 transformed = crP;'); };
  d.customProgramCacheKey = () => 'cr-d-' + key;
  m.userData.depth = d; return m;
}
export function mesh(geo, mat, o = {}) {
  const x = o.count ? new THREE.InstancedMesh(geo, mat, o.count) : new THREE.Mesh(geo, mat); x.castShadow = o.cast ?? true; x.receiveShadow = o.receive ?? true; x.frustumCulled = o.cull ?? false; x.raycast = () => { }; if (mat.userData.depth) x.customDepthMaterial = mat.userData.depth; if (o.order) x.renderOrder = o.order; return x;
}

// Unlit effect material. `vertex` sets `vec3 w` (world position, before the trip's warp) and optionally `bias` (metres pulled towards the eye, against z-fighting).
//  mode 'add' (light) or 'mix' (premultiplied alpha: rgb already times a). Neither touches the picture's alpha marker.
//  Everything here fades out right in front of the camera (lens: false for what lives on the lens): flying through a halo must not fill the screen with light for two frames.
export function fx({ lens = true, trip, uniforms = {}, vp = '', vertex, fragment, mode = 'add', side = THREE.DoubleSide, depthTest = true, defines }) {
  const m = new THREE.ShaderMaterial({ uniforms: { ...trip.uniforms, ...uniforms }, transparent: true, depthWrite: false, depthTest, side, toneMapped: false, ...(defines && { defines }),
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: mode === 'add' ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, premultipliedAlpha: true,
    vertexShader: trip.glsl.vertexWarp + NOISE + `${vp}\nvoid main(){ vec3 w=vec3(0.); float bias=0.;\n${vertex}\n w=tripWarp(w); vec4 mv=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*mv; if(bias>0.){ vec4 q=projectionMatrix*vec4(mv.xyz*(1.-min(.5,bias/max(.05,length(mv.xyz)))),1.); gl_Position.z=q.z/q.w*gl_Position.w; }\n POINT\n }`.replace('POINT', vp.includes('float crPx') ? 'gl_PointSize=crPx/max(.05,-mv.z);' : ''),
    fragmentShader: trip.glsl.common + NOISE + `${vp.replace(/attribute[^;]*;/g, '').replace(/float crPx;/, '')}\nvoid main(){ vec4 o=vec4(0.);\n${fragment}\n${lens ? ' o*=smoothstep(.35,1.15,1./gl_FragCoord.w);\n' : ''} gl_FragColor=o; }` });
  m.userData.noTrip = true; return m;
}
// pixels per metre at one metre, for point sprites
export const pxPerM = { value: 540 };
export function setPx(camera, h) { pxPerM.value = h / (2 * Math.tan(THREE.MathUtils.degToRad(camera?.fov || 55) / 2)); }
