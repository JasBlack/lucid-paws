// Galata at Dusk: honey and apricot in the last sun, plum in the shade, and the tower lit up as the one place to go.
import * as THREE from 'three';
import { L, Pen, v3, catenary } from '../util.js';
import { cloudSea } from './cloudsea.js';
import { swapPaint } from './snow-look.js';
const PI = Math.PI, N = { ou: 0, ov: 0, dirt: 0.2 }, LIT = { ou: 0, ov: 0, dirt: 0, bevel: 0 }, f = v => v.toFixed(3);
const ROSE = 0xff7a5c, AM = 0xffc45a, TQ = 0x2fb8ae, OAK = 0x6e4527, INK = 0x24141a;
// the houses of level 1 in evening clothes: every cool wall gets a warm plaster, one plum house in between. Geometry is finished, only the vertex colours change
const WALL = new Set([L.PLASTER, L.BRICKED, L.FACADE, L.FACADE2, L.FACADE3]), P_ = h => new THREE.Color(h).toArray(), HONEY = P_(0xf3c478), PEACH = P_(0xf6b48a), CREAM = P_(0xf8e2bc), TERRA = P_(0xd98c68), OCHRE = P_(0xe6a448), ROSEW = P_(0xd99a86), PLUM = P_(0x94607a);
const evening = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, s = d / (mx + 1e-4); if (s < .16) return CREAM; const h = (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; return h < 25 || h > 320 ? (s > .8 ? TERRA : PEACH) : h < 75 ? OCHRE : h < 170 ? HONEY : h < 200 ? (g > .55 ? HONEY : OCHRE) : h < 232 ? (s > .75 ? PLUM : s > .5 ? ROSEW : CREAM) : ROSEW; };
const repaint = (b, v0 = 0) => { const c = b.c.a, l = b.l.a; for (let i = v0; i < b.verts; i++) if (WALL.has(l[i])) { const k = i * 4, r = (c[k] / 255) ** 2, g = (c[k + 1] / 255) ** 2, u = (c[k + 2] / 255) ** 2, t = evening(r, g, u), m = Math.min(1.1, Math.max(r, g, u) * 1.15); for (let j = 0; j < 3; j++) c[k + j] = Math.sqrt(Math.min(1, t[j] * m)) * 255; } };
export function dusk(c) {
  swapPaint(c, [[0x1233d6, OAK, [L.PAINT]], [0xc0603c, OAK, [L.PAINT]], [0xf3dfc0, 0xeebf72, [L.PAINT]], [0xfaeed8, 0xf6d592, [L.PAINT]], [0xe2c69c, 0xd69a4e, [L.PAINT]], [0xf4f8ff, 0xfaecd2, [L.PAINT]]]); // the scaffolds of the side roads
  for (const s of c.sections) for (const b of new Set([s.vis, s.det, s.farRoof])) if (b?.c) repaint(b); c.repaint = (b, v0) => repaint(b, v0);
}
// roofs nobody runs on: x, z, height, turn (yaw) of a lit skylight. All flat spots, off the line
const SKY = [[70, -158, 28.4], [62, -158, 28.4], [77, -162, 28.4], [66, -159.5, 28.4], [46, -170, 12.98], [70, -149, 15.22], [100, -161, 16.49], [89, -201, 17.37], [105, -211, 15.15], [146, -201, 17.22], [146, -173, 17.94], [146, -186, 16.07], [87, -206, 17.37], [147, -156, 17.17]];
const FLUSH = [[40, -157, 18.4], [39, -146, 20.7], [46, -154, 18.4], [32, -137, 20.7], [91, -181, 22.6], [92, -177, 22.6], [118, -192, 21.2], [112, -189, 21.2]];
// strings of bulbs from corner to corner: a, b, posts under both ends
const STR = [[[58, 28.4, -157], [73, 28.4, -161]], [[63, 28.4, -162], [77, 28.4, -161]], [[66, 15.22, -146], [76, 15.22, -148]], [[97, 16.49, -159], [104, 16.49, -163]], [[86, 17.37, -199], [91, 17.37, -205]], [[143, 17.22, -200], [147, 17.22, -205]], [[143, 17.94, -170], [147, 17.94, -176]]];
export function look(c) {
  const { course, world, M, root, trip } = c, T = course.tower, G = course.spiral.G, by = T.by, tc = `vec2(${f(T.c.x)},${f(T.c.z)})`;
  // shade: the blue goes to plum. Tower: amber floodlight from below, and its dark windows come on, orange and gold in turn
  const SHADE = `{ float lit=wSun*max(dot(wNg,uSunD),0.), up=smoothstep(.45,.9,wNg.y), k=1.-smoothstep(.02,.35,lit); float bl=clamp((outgoingLight.b-max(outgoingLight.r,outgoingLight.g))/(outgoingLight.b+.02),0.,1.); outgoingLight=mix(outgoingLight,vec3(outgoingLight.r*1.25+outgoingLight.b*.40,outgoingLight.g*.80,outgoingLight.b*.80),bl*k*mix(.45,1.,up)*.85);
    vec2 q=vWp.xz-${tc}; float r=length(q); if(r<9.5&&vWp.y>10.){ float h=vWp.y, w=smoothstep(9.4,7.4,r); int L=int(vLay+.5); float fl=exp(-max(h-21.,0.)*.16)*1.2+exp(-abs(h-${f(by - 1.6)})*.55)*.9+smoothstep(${f(by + 4)},${f(by + 6.2)},h)*exp(-max(h-${f(by + 6)},0.)*.12)*.9; vec3 fc=mix(vec3(1.,.46,.17),vec3(1.,.72,.36),smoothstep(${f(by - 5)},${f(by - 1)},h)*(1.-smoothstep(${f(by + 3)},${f(by + 5.5)},h))); if(wNg.y<.5) outgoingLight+=diffuseColor.rgb*fc*fl*w*1.15;
      if(L==22||(L==19&&dot(vTint.rgb,vec3(1.))<.12)){ float a=floor((atan(q.x,q.y)-(${f(G.yaw() + 0.1)}))/6.2831853*14.+28.5); vec3 wc=mod(a+step(27.,h)+step(${f(by)},h),2.)<.5?vec3(1.,.42,.14):vec3(1.,.72,.26); outgoingLight=wc*(1.5+.5*sin(h*3.)*.3)*w+outgoingLight*(1.-w); } } }`;
  const hard = M.make({ key: 'twr', lightTail: SHADE }); root.traverse(o => { if (o.material === M.hard) o.material = hard; });
  // deco: one mesh. Glass without dirt glows
  const s = world.section(), P = new Pen(s, new THREE.Matrix4(), 5), Q = new Pen(s, G.m, 6);
  const ring = (r, y, h, col) => Q.lathe(L.GLASS, 0, 0, 0, [[r, y], [r + h * 0.6, y + h * 0.5], [r, y + h]], col, { seg: 56, ...LIT }); ring(8.68, by - 0.30, 0.17, AM); ring(6.98, by + 5.12, 0.16, ROSE); ring(7.16, 24.2, 0.12, AM);
  SKY.forEach(([x, z, y], i) => { const w = 1.5 + (i % 3) * 0.35, d = 1.1 + (i % 2) * 0.3, q = P.sub(x, y, z, 0.52 + (i % 4) * 0.02), k = i % 3 === 1 ? ROSE : AM; for (const e of [-1, 1]) { q.box(L.PAINT, 0, 0, e * (d / 2), w + 0.12, 0.16, 0.08, INK, { ...N, bevel: 0 }); q.box(L.PAINT, e * (w / 2), 0, 0, 0.08, 0.16, d, INK, { ...N, bevel: 0 }); } for (let j = 0; j < 3; j++) q.box(L.GLASS, (j - 1) * w / 3, 0.04, 0, w / 3 - 0.07, 0.07, d - 0.12, k, LIT); });
  // light wells on the roofs of the route: flush with the felt, nothing to trip over
  FLUSH.forEach(([x, z, y], i) => { const q = P.sub(x, y, z, -0.42); q.box(L.PAINT, 0, 0, 0, 1.36, 0.014, 0.96, INK, { ...N, bevel: 0 }); for (let j = 0; j < 4; j++) q.box(L.GLASS, (j % 2 - 0.5) * 0.62, 0.004, (j > 1 ? 0.5 : -0.5) * 0.43, 0.56, 0.016, 0.37, [AM, ROSE, AM, TQ][i % 4], LIT); });
  STR.forEach(([a, b], i) => { const A = v3(...a), B = v3(...b), h = 2.7; for (const e of [A, B]) { P.cyl(L.PAINT, e.x, e.y, e.z, 0.05, h + 0.1, OAK, { seg: 6, ...N }); } A.y += h; B.y += h; const pts = catenary(A, B, 0.7, 14); P.tube(L.PLAIN, pts, 0.012, INK, { seg: 3, caps: false, ...N }); for (let j = 1; j < 14; j++) P.lathe(L.GLASS, pts[j].x, pts[j].y - 0.17, pts[j].z, [[0, 0], [0.075, 0.06], [0.05, 0.14], [0, 0.17]], [AM, ROSE, TQ][(j + i) % 3], { seg: 6, ...LIT }); });
  const o = c.mesh(s.vis.build(), M.make({ key: 'twd', lightTail: 'if(vLay>21.5&&vLay<22.5&&vTint.a<.02) outgoingLight=vTint.rgb*2.6;' }), false); o.name = 'tower-deco'; o.raycast = () => { }; root.add(o);
  // two beams from the lantern under the roof, turning slowly
  const n = 20, len = 95, p = [], u = [], ix = []; for (const e of [0, 1]) for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, b0 = p.length / 3; for (const t of [0, 1]) { const r = 0.5 + t * 6.5; p.push(Math.cos(a) * r, Math.sin(a) * r + t * 13, (e ? 1 : -1) * (5 + t * len)); u.push(t, e); } if (i < n) ix.push(b0, b0 + 1, b0 + 2, b0 + 2, b0 + 1, b0 + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere();
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vU; varying vec3 vN, vV; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vN=mat3(modelMatrix)*normal; vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec2 vU; varying vec3 vN, vV; void main(){ float f=abs(dot(normalize(vN),normalize(vV))), a=pow(f,2.2)*pow(1.-vU.x,1.6)*smoothstep(0.,.03,vU.x)*smoothstep(1.5,12.,length(vV)); gl_FragColor=vec4(mix(vec3(1.,.62,.30),vec3(1.,.80,.52),vU.y)*a*.42,1.); }' }); m.userData.noTrip = true;
  const beam = new THREE.Mesh(g, m); beam.position.set(T.c.x, by + 6.4, T.c.z); beam.renderOrder = 7; beam.name = 'tower-beams'; beam.raycast = () => { }; root.add(beam);
  const sea = cloudSea(root, M, { x: 84, z: -165, sun: world.sunDir, light: [1.60, .86, .50], shade: [.42, .20, .23], rim: [1.0, .38, .18], quality: c.quality });
  return { update(dt, t) { beam.rotation.y = 0.6 + t * 0.10; sea.update(t); } };
}
