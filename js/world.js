// World entry point. See CONTRACT.md. Geometry: js/world/course.js + kit.js, look: texgen.js + sky.js + material.js, scenery: backdrop.js
import * as THREE from 'three';
import { SURF, Pen, Batch, Collider, L, v3, rng, clamp, lerp, smooth, detail, setLod } from './world/util.js';
import { tripPlatform, fishMesh, section, ground } from './world/course.js';
import { loadLevel } from './world/levels.js';
import { bakeTextures } from './world/texgen.js';
import { createSky } from './world/sky.js';
import { createMaterials } from './world/material.js';
import { ferryGeo } from './world/backdrop.js';
import { tileGeometries } from './world/tiles.js';
import { makeProp, makeBasket } from './world/props.js';
import { createCloths } from './world/cloth.js';
import { softSun } from './world/softsun.js';
import { gfx } from './gfx.js';
import { createBirds } from './world/birds.js';
import { createStatue } from './world/statue.js';
import { createLandmark } from './world/landmarks.js';
import { loadRelic } from './world/relic-model.js';
import { createReflect, mirrorFP, mirrorTail } from './world/reflect.js';
const V = THREE.Vector3, tick = () => new Promise(r => setTimeout(r, 0));

export async function createWorld({ scene, renderer, trip, quality = 'high', level = 'golden', onProgress = () => { }, dev = {} }) {
  const lv = await loadLevel(level), lo = quality === 'low', hi = quality === 'high', sunDir = lv.sun.dir.clone(); onProgress(0.02);
  detail.seg = lo ? 0.65 : 1; const course = lv.build(quality); course.roofs ||= []; onProgress(0.08); await tick();
  const city = lv.city ? lv.city(course, quality) : { chunks: [] }; onProgress(0.16); await tick();
  const sky = await createSky({ renderer, trip, sunDir, quality, scale: dev.skyScale || 1, level: lv }); onProgress(0.3);
  const tex = await bakeTextures(renderer, dev.tex || (lo ? 512 : 1024), t => onProgress(0.3 + 0.4 * t));
  const M = createMaterials({ trip, quality, tex, sky, sunDir, level: lv }), U = M.U;
  const root = new THREE.Group(); root.name = 'world';
  const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; o.matrixAutoUpdate = false; o.updateMatrix(); return o; };

  // ---------- lighter versions with distance: no surface moves by more than about half a pixel, and what is smaller than a pixel is left out ----------
  const HARD = { lod: [[lo ? 12 : 18, 0.011, 0.016], [lo ? 26 : 40, 0.024, 0.045], [lo ? 70 : 110, 0.066, 0.12]], shadow: [0.012, 0.018, 0.045] }, SOFT = { lod: [[lo ? 12 : 18, 0.011, 0], [lo ? 26 : 40, 0.024, 0], [lo ? 70 : 110, 0.066, 0]], shadow: [0.012, 0] };
  const shadowOn = function (r, o, c, sc, g) { const s = g.userData.shadow; if (s) { g.userData.shown = g.drawRange.start; g.userData.count = g.drawRange.count; g.setDrawRange(s[0], s[1]); } }, shadowOff = function (r, o, c, sc, g) { if (g.userData.shadow) g.setDrawRange(g.userData.shown, g.userData.count); };
  const casters = [], reach = (b, a) => Math.abs((b.min.x + b.max.x) / 2 * a.x + (b.min.y + b.max.y) / 2 * a.y + (b.min.z + b.max.z) / 2 * a.z - tmp.dot(a)) - (Math.abs(a.x) * (b.max.x - b.min.x) + Math.abs(a.y) * (b.max.y - b.min.y) + Math.abs(a.z) * (b.max.z - b.min.z)) / 2; // how far a box lies outside the shadow map's square, along one of its axes
  const tileCam = function (r, s, c, g) { const u = g.userData[this.userData.far ? 'far' : 'full']; g.setDrawRange(u[0], u[1]); }, tileShadow = function (r, o, c, sc, g) { const u = g.userData.shadow; g.setDrawRange(u[0], u[1]); }; // the tiles share three geometries, so each patch picks its list just before it is drawn
  const lodMesh = (g, m, cast = true) => { const o = mesh(g, m, cast); if (cast && g.userData.shadow) { o.onBeforeShadow = shadowOn; o.onAfterShadow = shadowOff; casters.push(o); } return o; };

  // ---------- course sections ----------
  const TG = tileGeometries(lo), lods = [], statics = new THREE.Group(), cityG = new THREE.Group(); root.add(statics, cityG);
  for (const s of course.sections) {
    const g = new THREE.Group(); g.name = s.name; statics.add(g); const e = { g, near: [], far: [], det: [], lod: [], box: new THREE.Box3() };
    if (s.vis.tris) { const o = lodMesh(s.vis.build(HARD), M.hard); g.add(o); e.lod.push(o); e.box.union(o.geometry.boundingBox); }
    if (s.det.tris) { const o = lodMesh(s.det.build(HARD), M.hard, !lo); g.add(o); e.lod.push(o); e.det.push(o); e.box.union(o.geometry.boundingBox); }
    if (s.soft.tris) { const o = lodMesh(s.soft.build(SOFT), M.soft); g.add(o); e.lod.push(o); e.soft = o; }
    if (s.farRoof.tris) { const o = mesh(s.farRoof.build(), M.hard); g.add(o); e.far.push(o); }
    for (const [list, geo] of [[s.covers, TG.cover], [s.chips, TG.chip], [s.pans, TG.pan]]) if (list.length) { // split by 5 m cells so shadow and view culling work
      const cells = new Map(); for (const it of list) { const p = it[0].elements, k = Math.floor(p[12] / 7) + ',' + Math.floor(p[14] / 7); (cells.get(k) || cells.set(k, []).get(k)).push(it); }
      const merged = [...cells.values()]; for (const c of merged) { const im = new THREE.InstancedMesh(geo, M.hard, c.length), cc = new THREE.Color(); c.forEach(([m, k], i) => { im.setMatrixAt(i, m); im.setColorAt(i, cc.setRGB(k[0], k[1], k[2])); }); im.castShadow = geo !== TG.pan; im.receiveShadow = true; im.computeBoundingSphere(); im.onBeforeRender = tileCam; im.onBeforeShadow = tileShadow; im.matrixAutoUpdate = false; g.add(im); e.near.push(im); }
    }
    s.entry = e; lods.push(e);
  }
  const cityLod = [], routeBox = new THREE.Box3(), chunkBox = new THREE.Box3(); for (const h of course.hops || []) routeBox.expandByPoint(h.a).expandByPoint(h.b); routeBox.expandByPoint(course.spawn.pos);
  const farOff = s => { if (!s.far || !course.hops?.length) return null; const p = s.vis.p; chunkBox.makeEmpty(); for (let i = 0; i < p.n; i += 3) chunkBox.expandByPoint(tmp0.set(p.a[i], p.a[i + 1], p.a[i + 2])); const d = Math.hypot(Math.max(0, chunkBox.min.x - routeBox.max.x, routeBox.min.x - chunkBox.max.x), Math.max(0, chunkBox.min.z - routeBox.max.z, routeBox.min.z - chunkBox.max.z)) - 60; return d > 150 ? { lod: [[0, d * 0.0006, d * 0.0011]], only: true } : null; }, tmp0 = new V(); // the other shore: never seen from close by, so only the light version is kept
  const cityFar = []; // railings, pipes and laundry on far houses are smaller than a pixel
  for (const s of city.chunks) { for (const [b, m] of [[s.vis, M.hard], [s.farRoof, M.hard], [s.det, M.hard], [s.soft, M.soft]]) if (b.tris) { const o = lodMesh(b.build(farOff(s) || { lod: (m === M.soft ? SOFT : HARD).lod }), m, false); cityG.add(o); cityLod.push(o); if (b === s.det || b === s.soft) { o.geometry.computeBoundingSphere(); cityFar.push([o, b === s.det ? (lo ? 60 : hi ? 170 : 95) : (lo ? 90 : hi ? 260 : 150)]); } } }
  onProgress(0.76); await tick();

  // ---------- water, ferries ----------
  const reflect = createReflect({ scene, root, trip, U, level: lv, quality });
  const waterM = M.make({ water: true, key: 'w', uniforms: reflect.uniforms, fp: mirrorFP(), lightTail: lv.night ? '' : mirrorTail('.35'), mapTail: `
    vec2 w=vWp.xz; float D=length(cameraPosition-vWp), fd=1./(1.+D*.0016); vec2 e=vec2(0.); vec2 g1=dFdx(w)*2.4, g2=dFdy(w)*2.4;
    e+=(textureGrad(tNrm,vec3(w/14.+uWT*vec2(.021,.013),24.),g1/14.,g2/14.).xy-.5)*.55; e+=(textureGrad(tNrm,vec3(w.yx/37.+uWT*vec2(-.009,.012),24.),g1.yx/37.,g2.yx/37.).yx-.5)*.75; e+=(textureGrad(tNrm,vec3(w/131.+uWT*vec2(.004,-.003),24.),g1/131.,g2/131.).xy-.5)*.7;
    float gust=.86+.11*sin(w.x*.013+2.*sin(w.y*.0071+uWT*.05)+uWT*.09)*sin(w.y*.017-1.7*sin(w.x*.0053)-uWT*.07); /* dark and light patches of wind: smooth, a stretched picture showed its pixel lines */ e*=mix(.55,1.35,smoothstep(.75,.95,gust)); wNt=vec3(e*fd*2.,1.); wNt=normalize(wNt); diffuseColor.rgb=mix(vec3(.010,.040,.046),vec3(.02,.06,.06),gust); wRough=mix(.14,.34,smoothstep(20.,500.,D)); wMetal=0.; wCav=1.;` });
  if (lv.water) { const g = new THREE.BufferGeometry(), n = 3; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-9000, 0, 5000, 9000, 0, 5000, 0, 0, -10500]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2)); /* one triangle: two would show their shared edge */ g.setAttribute('aLayer', new THREE.BufferAttribute(new Uint8Array(n).fill(24), 1)); g.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(n * 4).fill(255), 4, true)); const w = mesh(g, waterM, false); w.name = 'water'; w.userData.mirror = {}; w.renderOrder = 5; root.add(w); }
  const fs = section('ferry', new Collider()); ferryGeo(fs, !!lv.night); const fg = fs.vis.build(), ferries = [];
  const wakeG = (() => { const g = new THREE.BufferGeometry(), p = [], c = [], ix = []; for (let i = 0; i <= 12; i++) { const t = i / 12, z = 26 + t * 150, w = 3 + t * 20; for (const [x, a] of [[-w, 0], [-w * 0.72, 0.5], [-w * 0.3, 0.18], [w * 0.3, 0.18], [w * 0.72, 0.5], [w, 0]]) { p.push(x, 0.25, z); c.push(1, 0.94, 0.86, a * (1 - t) ** 1.3); } } for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) { const a = i * 6 + j; ix.push(a, a + 6, a + 1, a + 1, a + 6, a + 7); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix); return g; })();
  const wakeM = trip.patch(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0xc8b8a4 }));
  if (lv.ferries) for (const [x0, z0, x1, z1, sp, ph] of [[-330, 380, -420, -700, 7, 0.2], [-520, -560, 420, -420, 8, 0.5], [900, -700, -380, -620, 7.5, 0.1], [-450, 300, -540, -420, 5, 0.7]]) { const f = new THREE.Mesh(fg, M.hard); f.castShadow = false; const w = new THREE.Mesh(wakeG, wakeM); f.add(w); w.renderOrder = 6; root.add(f); ferries.push({ f, a: v3(x0, 0, z0), b: v3(x1, 0, z1), sp, ph }); }

  // ---------- small lights ----------
  let bulbs = null; if (course.lights.length) { const m = trip.patch(new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 3.0, 1.15) })); bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.021, 7, 4), m, course.lights.length); const q = new THREE.Matrix4(); course.lights.forEach((p, i) => bulbs.setMatrixAt(i, q.makeScale(1, 1.25, 1).setPosition(p))); bulbs.computeBoundingSphere(); root.add(bulbs); }

  // ---------- gameplay objects ----------
  const oneSec = () => section('x', new Collider()); const props = [], dyn = new THREE.Group(); root.add(dyn);
  const propCache = new Map(); course.props.forEach((p, i) => { const key = p.kind + (i % 3); let d = propCache.get(key); if (!d) propCache.set(key, d = makeProp(p.kind, i)); const o = new THREE.Mesh(d.geometry, d.soft ? M.soft : M.hard); o.castShadow = o.receiveShadow = true; o.position.copy(p.pos); o.position.y += d.h; o.rotation.y = p.yaw; dyn.add(o); props.push({ object: o, shape: d.shape, size: d.size, mass: d.mass, surf: d.surf, kind: p.kind }); });
  const fishG = (() => { const s = oneSec(), P = new Pen(s, new THREE.Matrix4(), 3); fishMesh(P, 0, 0, 0, 1.15, 0, 0xcfd8dc); return s.vis.build(); })();
  const fishM = M.make({ key: 'fish', mapTail: 'wRough=.24; wMetal=.85; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.97,1.1),.6);', lightTail: 'outgoingLight += diffuseColor.rgb*vec3(.75,.95,1.1)*(.25+.5*pow(1.-saturate(dot(normal,geometryViewDir)),2.));' });
  const fish = course.fish.map((f, i) => { const g = new THREE.Group(), m = new THREE.Mesh(fishG, fishM); m.castShadow = true; g.add(m); g.position.copy(f.pos); dyn.add(g); return { pos: f.pos.clone(), object: g, mesh: m, ph: i * 1.7, risky: !!f.risky, tripOnly: !!f.tripOnly }; });

  // ---------- things that move by themselves ----------
  const movers = (course.movers || []).map(m => { let o = m.vis; if (o?.build) o = mesh(o.build(), M.hard); else if (o?.vis) { const g = new THREE.Group(); for (const [b, mt] of [[o.vis, M.hard], [o.det, M.hard], [o.soft, M.soft]]) if (b?.tris) { const q = mesh(b.build(), mt); q.updateMatrix(); g.add(q); } o = g; } if (!o) { const g = m.geo.clone(); if (g.index) g.computeVertexNormals(); o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xc8a070, roughness: .8 })); } o.matrixAutoUpdate = true; m.at(0, o.position, o.quaternion); dyn.add(o); m.object = o; return m; });

  // ---------- trip-only platforms ----------
  const uT = { uTP: { value: 0 } }, tc = new Collider(), tset = [], tripM = {};
  const tripMat = M.make({ key: 'trip', uniforms: uT, vp: 'attribute vec4 aC; uniform float uTP;\n', vm: `{ float k=clamp(uTP*2.2-aC.w*1.1,0.,1.); k=k*k*(3.-2.*k)*(1.+.25*sin(k*3.1416)); transformed=aC.xyz+(transformed-aC.xyz)*max(k,.0001); }`, lightTail: 'outgoingLight += diffuseColor.rgb*(.10+.45*pow(1.-saturate(dot(normal,geometryViewDir)),3.));' });
  const tG = new THREE.Group(); tG.visible = false; root.add(tG);
  { const groups = []; course.trip.forEach((t, i) => { const k = groups.find(g => g.c.distanceTo(t.pos) < 34) || (groups.push({ c: t.pos.clone(), items: [] }), groups[groups.length - 1]); k.items.push([t, i]); });
    for (const k of groups) { const s = section('trip', tc), cen = []; for (const [t, i] of k.items) { const P = new Pen(s, new THREE.Matrix4().makeRotationY(t.yaw).setPosition(t.pos), 50 + i), v0 = s.vis.verts; tripPlatform(P, t); for (let q = v0; q < s.vis.verts; q++) cen.push(t.pos.x, t.pos.y - 0.2, t.pos.z, (i % 7) / 7); } const g = s.vis.build(); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(cen), 4)); const o = mesh(g, tripMat, true); tG.add(o); tset.push(o); } }
  const cloths = createCloths(course.cloths, M, quality), birds = createBirds(course.birds, M, quality); root.add(cloths.group, birds.group);
  const statue = lv.statue ? createStatue({ renderer, scene, trip, sky, catnip: course.catnip, quality, spots: lv.statue }) : null; if (statue) root.add(statue.group), setTimeout(() => statue.load().catch(e => console.warn('statue', e)), 3000);
  const landmark = createLandmark({ id: lv.id, trip, quality }); if (landmark) root.add(landmark.group);
  onProgress(0.84); await tick();

  // ---------- baked helpers: height field for AO, static sun shadows ----------
  { const bs = new THREE.Scene(); bs.add(statics, cityG); for (const e of lods) { e.near.forEach(o => o.visible = false); e.det.forEach(o => o.visible = false); if (e.soft) e.soft.visible = false; }
    const softs = []; cityG.traverse(o => { if (o.material === M.soft) { softs.push(o); o.visible = false; } });
    const [x0, z0, w, d] = lv.bake.hgt, base = lv.bake.base ?? 20, bn = lv.bake.near, bf = lv.bake.far, W = lo ? 1024 : 2304, H = Math.round(W * d / w / 4) * 4; const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
    const cam = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, 1, 200); cam.position.set(x0 + w / 2, 100, z0 + d / 2); cam.up.set(0, 0, 1); cam.lookAt(x0 + w / 2, 0, z0 + d / 2); cam.updateMatrixWorld(); // up=+z: texture v grows with z, u must grow with x
    cam.projectionMatrix.elements[0] *= -1; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    bs.overrideMaterial = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `varying float vY; void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\n p=instanceMatrix*p;\n#endif\n p=modelMatrix*p; vY=p.y; gl_Position=projectionMatrix*viewMatrix*p; }`, fragmentShader: `varying float vY; void main(){ gl_FragColor=vec4(vY-(${base.toFixed(1)}),0.,0.,1.); }` });
    const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), au = renderer.shadowMap.enabled, aw = renderer.shadowMap.autoUpdate; renderer.shadowMap.enabled = false; renderer.setClearColor(new THREE.Color(-20, 0, 0), 1); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(bs, cam); U.tHgt.value = rt.texture; U.uHB.value.set(base, 0, w, d); U.uHO.value.set(x0, z0);
    for (const e of lods) if (e.soft) e.soft.visible = true; softs.forEach(o => o.visible = true);
    const bake = (size, c, r, groups, near, far) => { const t = new THREE.WebGLRenderTarget(size, size, { depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter; const k = new THREE.OrthographicCamera(-r, r, r, -r, 1, far); k.position.copy(c).addScaledVector(sunDir, near); k.lookAt(c); k.updateMatrixWorld(); statics.visible = groups.includes(statics); cityG.visible = groups.includes(cityG);
      bs.overrideMaterial = new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 2.0, polygonOffsetUnits: 4, vertexShader: `void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\n p=instanceMatrix*p;\n#endif\n gl_Position=projectionMatrix*modelViewMatrix*p; }`, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' }); renderer.setRenderTarget(t); renderer.clear(); renderer.render(bs, k); return [t.depthTexture, new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse)]; };
    const S = lo ? 2048 : 4096; { const [t, m] = bake(S, v3(bn[0], bn[1], bn[2]), bn[3], [statics], 260, 520); U.tS1.value = t; U.mS1.value.copy(m); } { const [t, m] = bake(S, v3(bf[0], bf[1], bf[2]), bf[3], [cityG], 600, 1200); U.tS2.value = t; U.mS2.value.copy(m); }
    statics.visible = cityG.visible = true; renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); renderer.shadowMap.enabled = au; for (const e of lods) { e.near.forEach(o => o.visible = true); e.det.forEach(o => o.visible = true); } root.add(statics, cityG); }

  // ---------- light ----------
  const sun = new THREE.DirectionalLight(new THREE.Color(...lv.sun.color), lv.sun.intensity); sun.castShadow = true; const R = lo ? 9 : 15; const sc = sun.shadow.camera; sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 1; sc.far = 130; sun.shadow.mapSize.setScalar(lo ? 1024 : gfx.tier === 'ultra' ? 4096 : hi ? 3072 : 2048); sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.012; sun.shadow.radius = 2.2; softSun(sun, sunDir); root.add(sun, sun.target); U.uNear.value.w = R;
  const sx = new V().crossVectors(v3(0, 1, 0), sunDir).normalize(), sy = new V().crossVectors(sunDir, sx), texel = 2 * R / sun.shadow.mapSize.x, tmp = new V();
  const followSun = c => { const a = Math.round(c.dot(sx) / texel) * texel, b = Math.round(c.dot(sy) / texel) * texel, d = Math.round(c.dot(sunDir) * 2) / 2; tmp.set(0, 0, 0).addScaledVector(sx, a).addScaledVector(sy, b).addScaledVector(sunDir, d); sun.target.position.copy(tmp); sun.position.copy(tmp).addScaledVector(sunDir, 70); sun.target.updateMatrixWorld(); U.uNear.value.set(tmp.x, tmp.y, tmp.z, R); for (const o of casters) { const b = o.geometry.boundingBox; o.castShadow = reach(b, sx) < R * 1.2 && reach(b, sy) < R * 1.2; } };
  sky.dome.scale.setScalar(1); root.add(sky.dome); scene.add(root); scene.environment = sky.env; scene.environmentIntensity = lv.env ?? 1; if (!scene.fog) scene.fog = new THREE.FogExp2(new THREE.Color(lv.fog[0], lv.fog[1], lv.fog[2]), lv.fog[3]);
  followSun(course.spawn.pos);

  const col = course.collider.build(), tcol = tc.build(), last = course.spawn.pos.clone(); let tripT = 0, cityHid = false;
  // baskets named by the stretch of road they stand on, half a step beside the running line
  { const GP = col.geometry.attributes.position.array, GI = col.geometry.index?.array, GN = GI ? GI.length : GP.length / 3, heights = (x, z) => { const o = []; for (let i = 0; i < GN; i += 3) { const a = (GI ? GI[i] : i) * 3, b = (GI ? GI[i + 1] : i + 1) * 3, c = (GI ? GI[i + 2] : i + 2) * 3, ax = GP[a] - x, bx = GP[b] - x, cx = GP[c] - x; if (ax > 0 && bx > 0 && cx > 0 || ax < 0 && bx < 0 && cx < 0) continue; const az = GP[a + 2] - z, bz = GP[b + 2] - z, cz = GP[c + 2] - z, u = bx * cz - cx * bz, v = cx * az - ax * cz, t = ax * bz - bx * az; if (u >= 0 && v >= 0 && t >= 0 || u <= 0 && v <= 0 && t <= 0) { const k = u + v + t; if (Math.abs(k) > 1e-9) o.push((GP[a + 1] * u + GP[b + 1] * v + GP[c + 1] * t) / k); } } return o; };
    const names = typeof lv.nip === 'function' ? lv.nip(course.hops) : lv.nip || []; for (const n of names) { const by = s => course.hops.find(q => q.name === s), [n1, n2] = typeof n === 'string' ? n.split(' > ') : [], h = !n1 ? n : n2 ? { a: by(n1)?.b, b: by(n2)?.a } : by(n1); if (!h) continue; const d = v3().copy(h.b).sub(h.a), L = Math.hypot(d.x, d.z) || 1, sx = -d.z / L, sz = d.x / L; let best = null;
    for (const [t, s] of [[.5, .55], [.5, -.55], [.35, .5], [.65, -.5], [.5, .3], [.5, 0]]) { const p = v3().copy(h.a).addScaledVector(d, t); p.x += sx * s; p.z += sz * s; const H = heights(p.x, p.z), y = Math.max(-1e9, ...H.filter(q => q < p.y + .5 && q > p.y - .7)); if (y > -1e8 && !H.some(q => q > y + .1 && q < y + 1.7) && heights(p.x + sx * .4, p.z + sz * .4).some(q => Math.abs(q - y) < .06)) { best = v3(p.x, y, p.z); break; } }
    if (best) course.catnip.push({ pos: v3(best.x, best.y + .48, best.z), yaw: Math.atan2(sx, sz), hook: 1.5 }); } }
  const catnip = course.catnip.map((c, i) => { const g = makeBasket(c, i, M); g.position.copy(c.pos); g.rotation.y = c.yaw; dyn.add(g); return { pos: c.pos.clone(), object: g }; });
  const plants = Promise.all(catnip.map(c => loadRelic('catnip', { lo, trip, glow: lv.night ? .35 : .12 }).then(o => c.object.userData.plant(o)))).catch(e => console.warn('catnip', e));
  const world = {
    U, spawn: course.spawn, SURF, collider: col.geometry, triSurface: col.surf, tripCollider: tcol.geometry, tripTriSurface: tcol.surf, ropes: course.ropes, bars: course.bars || [], movers, checkpoints: course.checkpoints, catnip,
    cloths: cloths.items, offRoute(p) { for (const o of course.roofs) { tmp.copy(p).applyMatrix4(o.i); if (Math.abs(tmp.x) < o.w / 2 + 0.4 && Math.abs(tmp.z) < o.d / 2 + 0.4) return true; } return false; },
    fish, goal: course.goal, props, sun, sunDir, envMap: sky.env, group: root, course, materials: M, U, statue, landmark, level: lv, section: oneSec, sky, reflect,
    get killY() { return lv.killY ? lv.killY(last) : ground(last.x, last.z) + 2; },
    update(dt, time, { cat, vel, trip: tr = 0, camera, clock = time } = {}) {
      for (const m of movers) { m.at(clock, m.object.position, m.object.quaternion); m.upd?.(dt, clock); }
      if (!cat) cat = last; last.copy(cat); const eye = camera ? camera.position : cat; U.uWT.value = time; U.uPush.value.set(cat.x, cat.y + 0.15, cat.z, 1); followSun(cat);
      const k = this.eco || 1; const zoom = Math.max(1, camera ? 0.52 / Math.tan(camera.fov * 0.00873) : 1) * Math.max(k, 0.8), lodAt = o => { setLod(o.geometry, o.geometry.boundingBox.distanceToPoint(eye) / zoom); };
      for (const o of cityLod) lodAt(o); for (const [o, r] of cityFar) { const b = o.geometry.boundingSphere; o.visible = b.center.distanceTo(eye) - b.radius < r * k; }
      for (const e of lods) { const d = e.box.distanceToPoint(eye), n = d < (lo ? 7 : hi ? 15 : 11) * k; e.near.forEach(o => { o.visible = n; if (n) { const b = o.boundingSphere; o.userData.far = (b.center.distanceTo(eye) - b.radius) / zoom > (lo ? 6 : 10); } }); e.far.forEach(o => o.visible = !n); for (const o of e.lod) lodAt(o); const dn = d < (lo ? 22 : 60) * k; e.det.forEach(o => o.visible = dn); }
      for (const f of fish) { const d = f.pos.distanceToSquared(eye); f.mesh.visible = d < 2500 && (!f.tripOnly || tripT > 0.35); if (f.mesh.visible) { f.mesh.rotation.y = time * 1.6 + f.ph; f.mesh.rotation.z = 0.25 * Math.sin(time * 2.1 + f.ph); f.mesh.position.y = 0.018 * Math.sin(time * 2.4 + f.ph); } }
      for (const p of props) p.object.visible = p.object.position.distanceToSquared(eye) < 1200;
      for (const c of catnip) { const g = c.object; if (g.userData.swing) { g.userData.swing.rotation.z = 0.05 * Math.sin(time * 1.3 + c.pos.x); g.userData.swing.rotation.x = 0.04 * Math.sin(time * 1.7 + c.pos.z); } }
      tripT += clamp(tr - tripT, -dt * 0.8, dt * 0.8); tripT = clamp(tripT, 0, 1); uT.uTP.value = tripT; tG.visible = tripT > 0.002;
      if (tripT > 0.97 || cityHid) { const h = tripT > 0.97; cityHid = h; for (const o of cityG.children) { const s = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); o.visible = !h || s.center.distanceTo(eye) - s.radius < 125; } }   // that far out everything has dissolved into the sky (fx/post.js)
      if (tG.visible) for (const o of tset) { o.castShadow = tripT > 0.9; o.visible = o.geometry.boundingSphere.center.distanceTo(eye) < 90 + o.geometry.boundingSphere.radius; }
      for (const f of ferries) { const L2 = f.a.distanceTo(f.b), t = ((time * f.sp / L2 + f.ph) % 1 + 1) % 1; f.f.position.lerpVectors(f.a, f.b, t); f.f.position.y = 0.15 * Math.sin(time * 0.7 + f.ph * 9); f.f.rotation.set(0, Math.atan2(-(f.b.x - f.a.x), -(f.b.z - f.a.z)), 0.012 * Math.sin(time * 0.6 + f.ph * 5)); }
      cloths.update(dt, time, cat, eye, lo ? 14 : 26); birds.update(dt, time, cat, eye, camera); statue?.update(dt, time, cat, tripT); landmark?.update(time, eye); extra?.update?.(dt, time, { cat, vel, trip: tripT, camera }); if (camera) sky.dome.position.copy(camera.position);
    },
  };
  const extra = lv.extra?.({ world, root, M, trip, course, quality, scene, renderer, sky, mesh }); world.extra = extra;
  await Promise.race([Promise.all([plants, landmark?.ready]), new Promise(r => setTimeout(r, 9000))]);   // nothing pops up in front of the player
  onProgress(1); return world;
}
