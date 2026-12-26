// The great marble cat of the catnip world. Model made with Hyper3D Rodin Gen-2.5 (packed by tools/pack_model.mjs).
// It loads in the background after the game has started, rises out of the city during a trip and turns to watch the cat.
import * as THREE from 'three';
const HEIGHT = 25, UNIT = 1.898;
// one standing place per catnip basket, clear of the route: [x, z, height of the plinth]
export const SPOTS = [[-44, -74, 13], [-39, -126, 13], [1, -183, 10], [87, -223, 10], [110, -254, 10]];

export function createStatue({ renderer, scene, trip, sky, catnip, quality, spots = SPOTS }) {
  const lo = quality === 'low', root = new THREE.Group(); root.name = 'statue'; root.visible = false;
  const uni = { uGlow: { value: 0 }, uST: { value: 0 } }; let mesh = null, rise = 0, spot = 0, yaw = 0;

  let loading = null; const load = () => loading ||= doLoad();
  async function doLoad() {
    const { default: b64, meta } = await import('../../assets/statue-data.js');
    const buf = unpack(b64).buffer, L = meta.lods[lo ? 1 : 0], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(buf, L.pos[0], L.pos[1]), 4, true));   // w = baked ambient occlusion
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, L.nrm[0], L.nrm[1]), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buf, L.uv[0], L.uv[1]), 2, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, L.idx[0], L.idx[1]), 1));
    const tex = async (k, srgb) => { const o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; if (lo) Object.assign(o, { resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'high' });
      const t = new THREE.Texture(await createImageBitmap(new Blob([new Uint8Array(buf, meta[k][0], meta[k][1])], { type: 'image/webp' }), o)); t.flipY = false; t.anisotropy = lo ? 2 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
    const [map, normalMap, mr] = await Promise.all([tex('map', true), tex('normal'), tex('mr')]);
    const m = new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: mr, metalnessMap: mr, metalness: 1, roughness: 1, envMap: sky.env, envMapIntensity: 1 }); m.normalScale.set(1, -1); m.name = 'statue';
    m.onBeforeCompile = s => { Object.assign(s.uniforms, uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAO; varying float vAo; varying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo = aAO; vH = position.y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAo; varying float vH; uniform float uGlow, uST;')
        .replace('#include <map_fragment>', '#include <map_fragment>\nfloat hi_ = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), gold = smoothstep(.34, .7, (hi_ - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / max(hi_, .02)) * smoothstep(.03, .10, hi_);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec3 hue = .5 + .5 * cos(6.2832 * (vH * 1.6 - uST * .16 + vec3(0., .33, .67))); float wave = .55 + .45 * sin(vH * 22. - uST * 2.2); totalEmissiveRadiance += gold * uGlow * wave * mix(vec3(1., .62, .18), hue, .75) * 2.4; }')
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= vAo; reflectedLight.indirectSpecular *= vAo; reflectedLight.directDiffuse *= mix(.35, 1., vAo); reflectedLight.directSpecular *= vAo;'); };
    { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = .25;'); }; }   // see `solid` in fx/post.js
    m.customProgramCacheKey = () => 'statue';
    m.userData.tripWarpOnly = true;      // bends with the city, keeps its own marble and gold
    { const n = L.pos[1] / 4, src = new Int16Array(buf, L.pos[0], L.pos[1]), ao = new Uint8Array(n); for (let i = 0; i < n; i++) ao[i] = src[i * 4 + 3] >> 7; g.setAttribute('aAO', new THREE.BufferAttribute(ao, 1, true)); }
    trip.patch(m); mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.scale.setScalar(meta.scale * HEIGHT / UNIT); root.add(mesh);
    // compile and upload now, so the first catnip has no hitch
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), old = renderer.getRenderTarget(); [map, normalMap, mr].forEach(t => renderer.initTexture(t));
    renderer.setRenderTarget(rt); const done = renderer.compileAsync(mesh, new THREE.PerspectiveCamera(), scene); renderer.setRenderTarget(old); await done.catch(() => { }); rt.dispose();
  }
  const near = c => { let b = 0, d = 1e9; catnip.forEach((k, i) => { const q = k.pos.distanceToSquared(c); if (q < d && spots[i]) { d = q; b = i; } }); return b; };
  return {
    group: root, load, get ready() { return !!mesh; }, get rise() { return rise; },
    update(dt, time, cat, tripT) {
      if (!mesh) return; const want = near(cat); if (rise <= 0) spot = want; const up = tripT > .12 && spot === want;
      rise = Math.min(1, Math.max(0, rise + dt * (up ? .42 : -.6))); root.visible = rise > 0; if (!root.visible) return;
      const [x, z, y] = spots[spot], e = 1 - (1 - rise) ** 3, a = Math.atan2(cat.x - x, cat.z - z); let d = a - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw = rise < .05 ? a : yaw + d * (1 - Math.exp(-dt * .5));
      root.position.set(x, y + 5 - (1 - e) * (HEIGHT + 6), z); root.rotation.y = yaw + .10 * Math.sin(time * .23); uni.uGlow.value = tripT * e; uni.uST.value = time % 1000;
    },
  };
}
function unpack(b64) { const s = atob(b64), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
