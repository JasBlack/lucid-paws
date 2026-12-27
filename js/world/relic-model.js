// The hidden relics and the landmarks: objects modelled with Hyper3D Rodin Gen-2.5, packed by tools/pack_relic.mjs. Each file loads only when it is needed.
import * as THREE from 'three';
import { standIn } from './relic-stand.js';
export const SHAPES = ['lounge', 'trophy', 'teapot', 'tin', 'mask', 'turban'], MODELLED = new Set(['lounge', 'trophy', 'teapot', 'tin', 'mask', 'turban']);   // shapes whose packed model lies in assets/relics
export const LANDMARKS = ['fountain', 'gull', 'spice', 'scope', 'boat', 'teller', 'snowcat', 'lucky', 'rockcat', 'moon', 'king',   // the big ones, one a level (see landmarks.js)
  'dog', 'stork', 'pelican', 'octopus', 'bather', 'crows', 'camel', 'waiter', 'dust', 'whale', 'koi', 'sphinx', 'feast', 'catnip',
  'simitcart', 'tea', 'cathouse', 'pots', 'scooter', 'gramophone'];   // the neighbours, the dreams, the dinner and the plant (see cast.js); the last six stand still (STREET in landmarks.js). All in assets/landmarks
export const WEAR = ['specs','wreath','octohat','mushroom','ruff','jet','snail','nazar','tulip','hearts','stache','goggles','bell','bowtie','wings','windup','sneaker','tailbow'];   // things a cat can wear (see js/play/wear.js), in assets/wear
// They are alive: small movements in the vertex shader. A movement may only depend on the place q, never on the normal: the surface is cut along its texture seams and would open there. q: metres of a model one metre tall, y up, nose towards -z
const T = { value: 0 }, BREATH = 'float b=(.5+.5*sin(uLive*1.5))*smoothstep(.08,.34,q.y); q.y+=.010*b; q.xz*=1.+.012*b;', LIVE = {
  dog: BREATH, bather: 'q.y+=.012*sin(uLive*1.2)*smoothstep(.42,.60,q.y);',
  whale: 'float k=smoothstep(-.15,.62,q.z); q.y+=k*k*.11*sin(uLive*.9-q.z*2.4); float f=max(0.,abs(q.x)-.13); q.y+=f*.38*sin(uLive*.9+.9);',
  koi: 'float k=smoothstep(-.45,.62,q.z); q.x+=k*.085*sin(uLive*1.5-q.z*4.2);',
  sphinx: 'float k=smoothstep(.14,.55,abs(q.x))*smoothstep(.22,.40,q.y); q.z-=k*.13*sin(uLive*.7); q.x*=1.-k*.05*(.5+.5*sin(uLive*.7));',
  octopus: 'float k=smoothstep(.40,.90,q.y); q.x+=k*.030*sin(uLive*1.3+q.y*3.); q.z+=k*.018*sin(uLive*.9);',
  crows: 'q.y+=.022*abs(sin(uLive*3.3))*smoothstep(.29,.33,q.y);', dust: 'q.y*=1.+.022*sin(uLive*2.1); q.xz*=1.-.014*sin(uLive*2.1);',
  pelican: 'float k=smoothstep(.25,1.,q.y); q.x+=k*k*.022*sin(uLive*.8); q.z+=k*k*.012*sin(uLive*1.3);', stork: 'float k=smoothstep(.45,1.,q.y); q.x+=k*k*.016*sin(uLive*.7);', camel: 'q.x+=smoothstep(.32,.70,q.y)*smoothstep(.0,-.45,q.z)*.014*sin(uLive*.9);',
  waiter: 'float k=smoothstep(.3,1.,q.y); q.x+=k*.014*sin(uLive*.8); q.z+=k*.010*sin(uLive*1.1);', catnip: 'float k=smoothstep(.34,1.,q.y); q.x+=k*k*.045*sin(uLive*1.6+q.z*5.); q.z+=k*k*.035*sin(uLive*1.2+q.x*5.);',
};
export const live = t => { T.value = t; };
function alive(m, shape, scale) { const code = LIVE[shape]; if (!code) return; m.onBeforeCompile = s => { s.uniforms.uLive = T; s.vertexShader = 'uniform float uLive;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec3 q=transformed*${scale.toFixed(4)}; ${code} transformed=q/${scale.toFixed(4)}; }`); }; m.customProgramCacheKey = () => 'live-' + shape; }
const cache = new Map();
function unpack(b64) { const s = atob(b64), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
async function parts(shape, lo) {
  const key = shape + (lo ? 1 : 0); if (cache.has(key)) return cache.get(key);
  const job = (async () => {
    const { default: b64, meta } = await import(`../../assets/${LANDMARKS.includes(shape) ? 'landmarks' : WEAR.includes(shape) ? 'wear' : 'relics'}/${shape}.js`), buf = unpack(b64).buffer, L = meta.lods[lo ? 1 : 0], g = new THREE.BufferGeometry(), n = L.pos[1] / 4;
    g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(buf, L.pos[0], L.pos[1]), 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, L.nrm[0], L.nrm[1]), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buf, L.uv[0], L.uv[1]), 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, L.idx[0], L.idx[1]), 1));
    const col = new Uint8Array(n * 3), q = new Int8Array(buf, L.nrm[0], L.nrm[1]); for (let i = 0; i < n; i++) col.fill(q[i * 4 + 3] * 2, i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3, true));   // baked shade in the hollows
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .5 / meta.scale, 0), .95 / meta.scale); const px = lo ? 512 : 1024;
    const tex = async (k, srgb) => { if (!meta[k]) return null; const o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; if (lo) Object.assign(o, { resizeWidth: px, resizeHeight: px, resizeQuality: 'high' }); const t = new THREE.Texture(await createImageBitmap(new Blob([new Uint8Array(buf, meta[k][0], meta[k][1])], { type: 'image/webp' }), o)); t.flipY = false; t.anisotropy = lo ? 2 : 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
    const [map, normalMap, mr] = await Promise.all([tex('map', true), lo ? null : tex('normal'), tex('mr')]); return { g, map, normalMap, mr, meta };
  })(); cache.set(key, job); job.catch(() => cache.delete(key)); return job;
}
// A group about 1 m tall that stands on y = 0 and looks towards -z. tint: colour multiplied in; metal, rough: overrides 0..1; env: environment map if the scene has none of its own
export async function loadRelic(shape, { lo = false, tint = 0xffffff, metal, rough, env = null, trip = null, glow = 0 } = {}) {
  if (!MODELLED.has(shape) && !LANDMARKS.includes(shape) && !WEAR.includes(shape)) return standIn(shape, { lo, tint: tint === 0xffffff ? undefined : tint });
  const p = await parts(shape, lo), m = new THREE.MeshStandardMaterial({ map: p.map, normalMap: p.normalMap, roughnessMap: rough === undefined ? p.mr : null, metalnessMap: metal === undefined ? p.mr : null, metalness: metal ?? p.meta.metal, roughness: rough ?? p.meta.rough, color: tint, vertexColors: true, envMap: env });
  if (p.normalMap) m.normalScale.set(1, -1); m.name = 'relic-' + shape; if (glow) { m.emissive.set(tint); m.emissiveMap = p.map; m.emissiveIntensity = glow; } alive(m, shape, p.meta.scale); trip?.patch?.(m);
  const mesh = new THREE.Mesh(p.g, m); mesh.scale.setScalar(p.meta.scale); mesh.castShadow = true; mesh.receiveShadow = true; const o = new THREE.Group(); o.name = 'relic-' + shape; o.userData.size = p.meta.size; o.add(mesh); return o;
}
