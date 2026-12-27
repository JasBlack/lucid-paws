// Things to wear that were modelled with Hyper3D (assets/wear): glasses, a ruff, a jet pack, and three hats. One thing for the head, the face, the neck and the back each, all at once if you like.
//   createWear({ C, trip, meta, model, lo })   adds them to the hat row (C.hats.HATS, each with a slot; a hat without one goes on the head)
//   W.put(model)                    dresses the cat in what meta remembers     W.update(dt, time, vel, boost)     W.on(id), W.pick(id): take it, or take it off again
// Every place is measured on the reshaped cat, so that a thick neck gets a wide collar.
import * as THREE from 'three';
import { loadRelic } from '../world/relic-model.js';
import { warpHead } from '../breeds.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), PI = Math.PI;
const ico = p => `<g stroke="#0a0f3c" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round">${p}</g>`, petals = (x, y, c) => `<circle cx="${x}" cy="${y}" r="3.300" fill="${c}"/>`;
export const WEARS = [
  { id: 'specs', slot: 'face', name: 'Spiral specs', stars: 0, icon: ico('<circle cx="9.500" cy="17" r="6.500" fill="#1fd6d2"/><circle cx="22.500" cy="17" r="6.500" fill="#1fd6d2"/><path d="M9.500 17a2 2 0 0 1 3.500 1.500 4 4 0 0 1-7-1M22.500 17a2 2 0 0 1 3.500 1.500 4 4 0 0 1-7-1" fill="none" stroke="#ff2f5e"/><path d="M5 11 4 6l5 4M27 11l1-5-5 4" fill="#eaff3b"/>') },
  { id: 'wreath', slot: 'head', name: 'Catnip wreath', stars: 0, icon: ico(`<ellipse cx="16" cy="18" rx="11" ry="6" fill="none" stroke="#2fae5a" stroke-width="4"/>${petals(6, 16, '#ff2f5e')}${petals(12, 23, '#eaff3b')}${petals(20, 23, '#ff2f5e')}${petals(26, 16, '#b06bff')}${petals(16, 12, '#b06bff')}`) },
  { id: 'ruff', slot: 'neck', name: 'Court ruff', stars: 1, icon: ico('<path d="M16 4l3 3 4-1 1 4 4 1-1 4 3 3-3 3 1 4-4 1-1 4-4-1-3 3-3-3-4 1-1-4-4-1 1-4-3-3 3-3-1-4 4-1 1-4 4 1z" fill="#fff" transform="translate(0 -2)"/><circle cx="16" cy="16" r="5" fill="#1233d6"/><circle cx="16" cy="23" r="2.300" fill="#eaff3b"/>') },
  { id: 'mushroom', slot: 'head', name: 'Magic mushroom', stars: 3, icon: ico('<path d="M12 20h8v7h-8z" fill="#fff"/><path d="M3 20C3 10 9 5 16 5s13 5 13 15z" fill="#b06bff"/><circle cx="11" cy="14" r="2.600" fill="#eaff3b"/><circle cx="19" cy="10.500" r="2.200" fill="#1fd6d2"/><circle cx="23" cy="16" r="2" fill="#eaff3b"/>') },
  { id: 'octohat', slot: 'head', name: 'Clingy octopus', stars: 5, icon: ico('<path d="M8 20C6 8 11 5 16 5s10 3 8 15l4 4-3 3-4-3-2 4h-6l-2-4-4 3-3-3z" fill="#ff8fa3"/><circle cx="13" cy="14" r="2.300" fill="#fff"/><circle cx="19" cy="14" r="2.300" fill="#fff"/>') },
  { id: 'jet', slot: 'back', name: 'Sardine jet', stars: 7, icon: ico('<path d="M8 6h7v15H8zM17 6h7v15h-7z" fill="#1233d6"/><path d="M8 11q3.500 3 7 0M17 11q3.500 3 7 0" stroke="#ff8fa3" fill="none"/><path d="M9 21h5l-2.500 7zM18 21h5l-2.500 7z" fill="#eaff3b"/>') },
];
// what is measured on this cat, in its rest pose (y up, nose towards -z)
function measure(model) {
  const A = model.geo.attributes.position, fur = Math.min(.012, .006 * (model.def.fur || 1) * (model.hairK || 1)), nc = V(0, .272, -.163), na = V(0, .62, -.78).normalize(), p = V(), rs = []; let top = -9;
  for (let i = 0; i < A.count; i++) { p.fromBufferAttribute(A, i); if (Math.abs(p.x) < .012 && p.z > -.075 && p.z < .035 && p.y > top) top = p.y; p.sub(nc); const h = p.dot(na); if (Math.abs(h) < .008) { p.addScaledVector(na, -h); if (p.length() < .09) rs.push(p.length()); } }
  rs.sort((a, b) => a - b); return { neck: (rs[Math.floor(rs.length * .8)] || .047) + fur * .7, back: top + fur * .6, nc, na };
}
// moves the points of a ring: hole of radius r0 (model) to R, rim at .5 to Q (metres); t: how thick
const ring = (r0, R, Q, t) => p => { const r = Math.hypot(p.x, p.y - .5) || 1e-6, k = (R + (Math.max(r, r0) - r0) / (.5 - r0) * (Q - R)) / r; p.set(p.x * k, (p.y - .5) * k, p.z * t); };
export function createWear({ C, trip, meta, model: cat, lo: coarse = false }) {
  const hats = C.hats?.HATS || [], make0 = C.hats?.make, by = Object.fromEntries(WEARS.map(w => [w.id, w])); for (const w of WEARS) if (!hats.some(h => h.id === w.id)) hats.push(w); hats.sort((a, b) => a.stars - b.stars);
  const slot = id => hats.find(h => h.id === id)?.slot || 'head', spring = () => ({ x: 0, z: 0, vx: 0, vz: 0, lv: V(), a: V(), q: new THREE.Quaternion(), warm: false });
  let worn = [], fire = null; const T = { value: 0 }, K = { value: 0 };
  // the model, its points moved by f, drawn with its own material
  const load = (id, f, lo = coarse) => loadRelic(id, { lo }).then(g => { const m = g.children[0], a = m.geometry.attributes.position, s = m.scale.x, n = new Float32Array(a.count * 3), p = V(); for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).multiplyScalar(s); f(p); p.toArray(n, i * 3); } const geo = m.geometry.clone(); geo.setAttribute('position', new THREE.BufferAttribute(n, 3)); geo.computeBoundingSphere(); m.geometry = geo; m.scale.setScalar(1); m.frustumCulled = false; m.castShadow = true; trip.patch?.(m.material); m.material.needsUpdate = true; return m; });
  const flame = () => { const g = new THREE.ConeGeometry(1, 1, 14, 8, true); g.translate(0, -.5, 0); return new THREE.ShaderMaterial({ uniforms: { uT: T, uK: K }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true, side: THREE.DoubleSide, userData: { g },
    vertexShader: 'uniform float uT,uK; varying float y; varying vec3 n,e; void main(){ y=-position.y; vec3 p=position; p.xz=normalize(p.xz+1e-5)*(.35+.65*sin(min(1.,y*2.2+.25)*1.7))*(1.-y*y); p.y*=uK*(1.+.18*sin(uT*61.)+.12*sin(uT*37.)); p.xz*=1.+.12*sin(uT*47.+y*9.); vec4 v=modelViewMatrix*vec4(p,1.); n=normalize(normalMatrix*vec3(position.x,.2,position.z)); e=normalize(-v.xyz); gl_Position=projectionMatrix*v; }',
    fragmentShader: 'uniform float uK; varying float y; varying vec3 n,e; void main(){ float f=pow(abs(dot(n,e)),1.4)*(1.-y)*uK; vec3 c=mix(vec3(.5,1.,1.),mix(vec3(1.,.9,.25),vec3(1.,.12,.35),smoothstep(.35,.9,y)),smoothstep(0.,.35,y)); gl_FragColor=vec4(c*f*1.6,0.); }' }); };
  function build(id, model) {
    const D = measure(model), o = new THREE.Object3D(), sw = new THREE.Object3D(); o.name = 'wear ' + id; o.add(sw); let bone = 'head', m = M4(), amp = .05;
    if (id === 'specs') { const e = warpHead([.0172, .3130, -.2478], model.def.id), s = e[0] * 2.2 / .62; m.setPosition(0, e[1], e[2]); amp = 0;   // the lenses of the model are .62 apart and lie .33 high
      load(id, p => { const z = p.z; p.set(p.x * s, (p.y - .27) * s, (z + .4745) * s * .92 - .0185); if (z > -.38) p.x += Math.sign(p.x) * .0055 * Math.min(1, (z + .38) * 4); }).then(q => sw.add(q)).catch(() => { }); }
    else if (id === 'ruff') { bone = 'neck2'; amp = .02; const x = V(1, 0, 0), z = D.na.clone().negate(), y = V().crossVectors(z, x); m.makeBasis(x, y, z).setPosition(D.nc.clone().addScaledVector(D.na, -.004)); load(id, ring(.185, D.neck * .97, D.neck + .032, .13)).then(q => sw.add(q)).catch(() => { }); }
    else if (id === 'jet') { bone = 'spine2'; amp = .03; m.setPosition(0, D.back, -.018); const s = .148; load(id, p => p.set(p.x * s, (p.y - .5) * s, (p.z - .143) * s)).then(q => { q.rotation.set(-PI / 2, PI, 0); q.position.y = -.005; sw.add(q);
      const f = flame(); for (const x of [-1, 1]) { const c = new THREE.Mesh(f.userData.g, f); c.rotation.x = -PI / 2; c.position.set(x * .0300, .0165, .071); c.scale.set(.0100, .12, .0100); c.frustumCulled = false; c.renderOrder = 8; c.name = 'flame'; sw.add(c); } fire = f; }).catch(() => { }); }
    else { const c = warpHead([0, .3475, -.2185], model.def.id); m.makeRotationX(-.12).setPosition(c[0], c[1], c[2]);
      if (id === 'wreath') { sw.position.set(0, -.007, .003); sw.rotation.x = .10; load(id, p => { ring(.255, .0385, .066, .115)(p); }).then(q => { q.rotation.x = PI / 2; q.position.y = .003; sw.add(q); }).catch(() => { }); }
      else if (id === 'octohat') { sw.position.set(0, -.010, .002); load(id, p => p.multiplyScalar(.078)).then(q => sw.add(q)).catch(() => { }); }
      else { sw.position.set(0, -.012, .006); amp = .06; load(id, p => p.multiplyScalar(.108)).then(q => sw.add(q)).catch(() => { }); } }
    const s = spring(), r0 = sw.rotation.x;
    o.userData.update = (dt, time, vel) => { dt = Math.min(dt, .05); if (!(dt > 0) || !vel || !amp) return; if (!s.warm) { s.lv.copy(vel); s.warm = true; } s.a.copy(vel).sub(s.lv).multiplyScalar(1 / dt).clampLength(0, 40); s.lv.copy(vel); s.a.applyQuaternion(o.getWorldQuaternion(s.q).invert()); s.vx += (s.a.z * amp - s.x * 130 - s.vx * 10) * dt; s.vz += (-s.a.x * amp - s.z * 130 - s.vz * 10) * dt; s.x = Math.max(-.2, Math.min(.2, s.x + s.vx * dt)); s.z = Math.max(-.2, Math.min(.2, s.z + s.vz * dt)); sw.rotation.x = r0 + s.x; sw.rotation.z = s.z; };
    return { o, bone, m };
  }
  const W = {
    on: id => slot(id) === 'head' ? meta.hat() === id : meta.wear(slot(id)) === id,
    pick(id) { if (!id) { meta.setHat(''); for (const s of ['face', 'neck', 'back']) meta.setWear(s, ''); return; } const s = slot(id), v = W.on(id) ? '' : id; s === 'head' ? meta.setHat(v) : meta.setWear(s, v); },
    // face, neck and back; the head goes through model.wear like every hat (C.hats.make knows the new ones too)
    put(model) { for (const w of worn) { model.group.remove(w.o); model.att = model.att.filter(t => t.obj !== w.o); } worn = []; fire = null; for (const s of ['face', 'neck', 'back']) { const id = meta.wear(s), w = by[id]; if (!w || meta.total() < w.stars) continue; const b = build(id, model); b.o.matrixAutoUpdate = false; b.o.frustumCulled = false; model.group.add(b.o); model.att.push({ obj: b.o, bone: model.index[b.bone], m: b.m, worn: true }); worn.push(b); } },
    update(dt, time, vel, boost) { T.value = time % 1000; K.value = Math.max(boost || 0, .16); for (const w of worn) w.o.userData.update(dt, time, vel); },
    get worn() { return worn; }, build,
  };
  if (make0) C.hats.make = (id, model) => { if (!by[id]) return make0(id, model); const b = build(id, model || cat); return b.o; };
  return W;
}
