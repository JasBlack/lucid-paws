// Where next? If the player stops getting anywhere, light catches the edge of the next ledge, bar or cable: one soft glint running along it, a little stronger every time. No arrows, no words.
//   const G2 = createGuide({ scene, trip, camera, col, world, player, play, G })     every frame of a run, after play.update: update(dt, ok)     ok = false while something else has the stage
//   .on (0..1 now), .kind ('edge' | 'bar' | 'rope' | 'lip' | 'ring' | 'floor' | ''), .hop (name of the next move), .tries, .wait (seconds without progress)
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), DOWN = V(0, -1, 0), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const N = 48, WAIT = 3, GROW = 7, NEAR = 9, WELL = 1.3;      // samples on the line, seconds of patience, seconds until the glint is at its brightest, how far ahead (m) a ledge may be, metres that count as moving on

export function createGuide({ scene, trip, camera, col, world, player, play, G }) {
  const track = play.track, S = { on: 0, kind: '', hop: '', tries: 0, wait: 0, mesh: null, update() { }, list: [], next: () => null }; if (!track) return S;
  // the moves of the main route with the second at which the recorded run lands each one
  const movers = n => n ? col.movers.find(m => m.name === n) || null : null, out = (m, p, o) => m ? o.copy(p).applyQuaternion(m.quat).add(m.pos) : o.copy(p);
  const list = S.list = (world.course?.hops || []).filter(h => h.a && h.b && track.marks[h.name] !== undefined).map(h => { const t0 = track.start(h.name), t1 = Math.max(t0, track.end(h.name)); let tb = t1, ta = t0;
    if (!h.m) { let bd = 1e9; for (let t = t0; t <= t1 + .2; t += 1 / track.hz) { const d = track.pos(Math.min(t, track.len), _a).distanceToSquared(h.b); if (d < bd) { bd = d; tb = t; } } } if (!h.ma) { let bd = 1e9; for (let t = Math.max(0, t0 - .4); t <= tb; t += 1 / track.hz) { const d = track.pos(t, _a).distanceToSquared(h.a); if (d < bd) { bd = d; ta = t; } } } return { h, ta, tb, walk: /^walk/.test(h.kind) }; }).sort((p, q) => p.tb - q.tb);

  // ---------------------------------------------------------------- the line itself: a strip that always faces the camera, bright in the middle and dark at the rim, so it reads on white plaster and on black water
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 6), dir = new Float32Array(N * 6), uv = new Float32Array(N * 4), idx = []; for (let i = 0; i < N; i++) { uv.set([i / (N - 1), -1, i / (N - 1), 1], i * 4); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aD', new THREE.BufferAttribute(dir, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.boundingSphere = new THREE.Sphere(V(), 1e4);
  const warp = trip?.glsl?.vertexWarp || 'vec3 tripWarp(vec3 p){ return p; }\n', U = { ...(trip?.uniforms || {}), uK: { value: 0 }, uH: { value: -1 }, uL: { value: 1 }, uW: { value: .02 }, uWild: { value: 0 }, uRes: { value: new THREE.Vector2(800, 600) } };
  const white = world.level?.id === 'snow' ? .92 : 0; // on snow light alone is lost: some ink in it
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: warp + /* glsl */`
    attribute vec3 aD; uniform float uH, uL, uW, uWild; uniform vec2 uRes; varying vec3 vG;
    void main(){ vec3 w = tripWarp((modelMatrix*vec4(position,1.)).xyz), w2 = tripWarp((modelMatrix*vec4(position+aD*.04,1.)).xyz);
      vec4 a = viewMatrix*vec4(w,1.), b = viewMatrix*vec4(w2,1.); float z = max(.05,-a.z); a.xyz *= 1.-min(.1,.4/z); vec4 p = projectionMatrix*a, q = projectionMatrix*b;
      vec2 s = (q.xy/max(q.w,.01)-p.xy/max(p.w,.01))*uRes; s = length(s) < 1e-4 ? vec2(1.,0.) : normalize(s); float d = (uv.x-uH)*uL, head = exp(-d*d*16.);
      float px = clamp(uW*projectionMatrix[1][1]*uRes.y*.5/z, 4.4, 13.)*(.85+.75*head)*(1.+1.6*uWild);
      p.xy += vec2(-s.y,s.x)*uv.y*px*2./uRes*p.w; gl_Position = p; vG = vec3(uv.x, uv.y, d); }`, fragmentShader: /* glsl */`
    uniform float uK, uL, uWild; varying vec3 vG;
    void main(){ float d = vG.z, head = exp(-d*d*22.), tail = d < 0. ? exp(d*1.15) : exp(-d*7.), r = abs(vG.y), ends = smoothstep(0.,.07,vG.x)*smoothstep(1.,.93,vG.x);
      float core = smoothstep(.56,.34,r), rim = smoothstep(1.,.8,r), on = clamp(max(tail*.9+head*.6,.16+.44*uWild),0.,1.)*ends*uK; if(on*rim < .004) discard;
      vec3 c = mix(vec3(.004,.008,.05), mix(mix(vec3(.03,1.05,1.0), vec3(1.75,2.05,.22), clamp(head*1.3+tail*.35,0.,1.)), mix(vec3(.004,.006,.03), vec3(2.6,2.7,1.6), smoothstep(-.12,.12,sin(vG.x*uL*17.))), uWild), core);
      gl_FragColor = vec4(c, on*mix(rim,1.,core)); }` });
  mat.userData.noTrip = true; const mesh = S.mesh = new THREE.Mesh(geo, mat); mesh.name = 'glint'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 6; mesh.visible = false; mesh.raycast = () => { }; mesh.userData.noTrip = true; scene.add(mesh);

  // ---------------------------------------------------------------- finding it. All of this runs once per sweep, not once per frame
  const P = [], put = (p, up = .014) => { const v = V().copy(p); v.y += up; P.push(v); };
  const floor = (x, y, z, up = .35, far = .7) => { _o.set(x, y + up, z); const h = col.ray(_o, DOWN, far); return h && !h.back && h.normal.y > .5 ? h : null; };
  const clear = p => { _d.copy(p).sub(camera.position); const l = _d.length(); if (l < .2) return true; const h = col.ray(camera.position, _d, l); return !h || h.distance > l - .14; };
  // can the player see a good part of the line, on the screen and not behind something?
  const seen = m => { let n = 0; for (const i of [0, .25, .5, .75, 1]) { out(m, P[Math.round(i * (P.length - 1))], _p); _s.copy(_p).project(camera); if (_s.z < 1 && Math.abs(_s.x) < .94 && Math.abs(_s.y) < .92 && clear(_p)) n++; } return n >= 2; };
  // the near rim of the surface around b, looking from a
  function edge(a, b) { P.length = 0; const g = floor(b.x, b.y, b.z); if (!g) return false; const y0 = g.point.y, D = V(a.x - b.x, 0, a.z - b.z), l0 = D.length(); if (l0 < .15) return false; D.divideScalar(l0); const R = V(-D.z, 0, D.x);
    const solid = (s, d, y) => { const h = floor(b.x + D.x * d + R.x * s, y, b.z + D.z * d + R.z * s, .3, .42); return h && Math.abs(h.point.y - y) < .13 ? h : null; };
    const rim = (s, d0, d1, y) => { let d = d0, h = solid(s, d, y); while (!h && d < d0 + .42) h = solid(s, d += .07, y); if (!h) return null; while (d < d1) { const n = solid(s, d + .09, h.point.y); if (!n) { let lo = d, hi = d + .09; for (let i = 0; i < 4; i++) { const m = (lo + hi) / 2, k = solid(s, m, h.point.y); if (k) { lo = m; h = k; } else hi = m; } return { d: lo, y: h.point.y }; } d += .09; h = n; } return null; };
    const c = rim(0, 0, Math.min(2.4, l0 + .2), y0) || { d: 0, y: y0, none: true }, at = (s, e) => put(V(b.x + D.x * (e.d + .012) + R.x * s, e.y, b.z + D.z * (e.d + .012) + R.z * s)); const side = k => { const L = []; let e = c; for (let s = .13; s <= 1.5; s += .13) { const n = c.none ? (solid(k * s, 0, e.y) && { d: 0, y: solid(k * s, 0, e.y).point.y }) : rim(k * s, Math.max(-.4, e.d - .3), e.d + .32, e.y); if (!n) break; e = n; L.push([k * s, n]); } return L; };
    for (const [s, e] of side(-1).reverse()) at(s, e); at(0, c); for (const [s, e] of side(1)) at(s, e); return P.length >= 3; }
  // too high to see from here: the light runs up the wall instead
  function wall(a, b) { const D = V(b.x - a.x, 0, b.z - a.z); if (b.y - a.y < .6 || D.length() < .05) return false; D.normalize(); P.length = 0; for (let y = .15; y <= b.y - a.y + .1; y += .12) { _o.set(a.x, a.y + y, a.z).addScaledVector(D, -.25); const h = col.ray(_o, D, 2.4); if (!h || h.back) { if (P.length > 3) break; P.length = 0; continue; } const v = V().copy(h.point).addScaledVector(h.normal, .02); if (P.length && Math.hypot(v.x - P[P.length - 1].x, v.z - P[P.length - 1].z) > .3) break; put(v, 0); } return P.length > 4; }
  function bar(a, b) { let best = 2.6, B = null; const m = V().copy(a).lerp(b, .45); m.y = a.y + .9; for (const q of world.bars || []) { const c = V().copy(q.a).lerp(q.b, .5), d = Math.min(c.distanceTo(m), c.distanceTo(_a.copy(a).setY(a.y + .9)) * .8); if (d < best && c.y > a.y + .3) { best = d; B = q; } } if (!B) return false; P.length = 0; for (let i = 0; i <= 6; i++) put(V().copy(B.a).lerp(B.b, i / 6), .004); return true; }
  function rope(a, b) { let best = 1.6, L = null, bs = 0; for (const r of player.ropes || []) for (let i = 1; i < r.pts.length; i++) { const u = _a.copy(r.pts[i]).sub(r.pts[i - 1]), l = u.length(); if (l < 1e-3) continue; u.divideScalar(l); const k = clamp(_b.copy(a).sub(r.pts[i - 1]).dot(u), 0, l), d = _b.copy(r.pts[i - 1]).addScaledVector(u, k).distanceTo(a); if (d < best) { best = d; L = r; bs = r.s[i - 1] + k; } } if (!L) return false;
    const on = s => { let i = 1; while (i < L.pts.length - 1 && L.s[i] < s) i++; return V().copy(L.pts[i - 1]).lerp(L.pts[i], clamp((s - L.s[i - 1]) / Math.max(1e-3, L.s[i] - L.s[i - 1]), 0, 1)); }; const way = on(L.L).distanceTo(b) < on(0).distanceTo(b) ? 1 : -1, e = clamp(bs + way * 5, 0, L.L); if (Math.abs(e - bs) < .4) return false; P.length = 0; for (let i = 0; i <= 12; i++) put(on(bs + (e - bs) * i / 12), (L.radius || .012) + .006); return true; }
  // the underside of whatever is in the way
  function lip(a, b) { const D = V(b.x - a.x, 0, b.z - a.z), L = D.length(); if (L < .3) return false; D.divideScalar(L); const R = V(-D.z, 0, D.x), o = V(a.x, a.y, a.z).addScaledVector(D, -.4), hit = (s, y) => { _o.copy(o).addScaledVector(R, s); _o.y = a.y + y; return col.ray(_o, D, L + .8); }; const f = hit(0, .29); if (!f) return false; let lo = .06, hi = .29; for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2, q = hit(0, m); if (q && q.distance < f.distance + .3) hi = m; else lo = m; } P.length = 0; const S2 = [];
    for (const k of [-1, 1]) for (let s = k < 0 ? .12 : 0; s <= .8; s += .12) { const q = hit(k * s, hi + .02), u = hit(k * s, lo - .02); if (!q || Math.abs(q.distance - f.distance) > .25 || u && u.distance < q.distance + .2) break; S2.push([k * s, q.point]); } if (S2.length < 3) return false; S2.sort((x, y) => x[0] - y[0]); for (const [, p] of S2) { const v = V().copy(p).addScaledVector(D, -.012); v.y = a.y + hi; put(v, .004); } return true; }
  const ring = (c, r, y) => { P.length = 0; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2; put(V(c.x + Math.sin(a) * r, c.y + y, c.z + Math.cos(a) * r), 0); } return true; }, box = (g, w, l, y) => { P.length = 0; const c = Math.cos(g.yaw || 0), s = Math.sin(g.yaw || 0); for (const [x, z, X, Z] of [[-w, l, -w, -l], [-w, -l, w, -l], [w, -l, w, l], [w, l, -w, l]]) for (let i = 0; i < 6; i++) { const u = x + (X - x) * i / 6, v = z + (Z - z) * i / 6; put(V(g.pos.x + u * c + v * s, g.pos.y + y, g.pos.z - u * s + v * c), 0); } P.push(P[0].clone()); return true; };
  // a run of light over the floor, from the paws the way the route goes; when that is too short to see, a curl round the paws towards the next move
  function path(goal) { P.length = 0; let t = play.S.t; track.pos(t, _a); const off = Math.hypot(_a.x - player.P.x, _a.z - player.P.z), q = V().copy(player.P); let y = player.P.y, L = 0, seam = 0; const add = (x, z, yy) => { const h = floor(x, yy, z, .4, .8); if (!h || Math.abs(h.point.y - y) > .34) return false; if (P.length) { const d = Math.hypot(x - q.x, z - q.z); if (d < .06) return true; L += d; } y = h.point.y; q.set(x, y, z); put(q, .03); return true; };
    if (off > .5) { track.pos(Math.min(track.len, t + .35), _b); const n = Math.ceil(Math.min(3, Math.hypot(_b.x - player.P.x, _b.z - player.P.z)) / .15); const ux = _b.x - player.P.x, uz = _b.z - player.P.z, l = Math.hypot(ux, uz) || 1; for (let i = 2; i <= n; i++) if (!add(player.P.x + ux / l * i * .15, player.P.z + uz / l * i * .15, y)) break; t += .4; }
    if (!P.length || off > .5 && q.distanceTo(_b) < .5) for (; t < track.len && L < 3.4; t += .04) { track.pos(t, _a); if (track.mode(t) !== 'ground' || Math.hypot(_a.x - player.P.x, _a.z - player.P.z) < .28 && L < .4) { if (track.mode(t) !== 'ground') break; continue; } if (add(_a.x, _a.z, _a.y)) seam = 0; else if (++seam > 2) break; }
    if (L > .9) return true; P.length = 0; L = 0; y = player.P.y; const g = goal || track.pos(Math.min(track.len, play.S.t + 1.2), V()), w = Math.atan2(g.x - player.P.x, g.z - player.P.z), f = player.F(), f0 = Math.atan2(f.x, f.z), sw = Math.atan2(Math.sin(w - f0), Math.cos(w - f0)), from = Math.abs(sw) < .5 ? w - .9 : f0; const to = from + (Math.abs(sw) < .5 ? .9 : sw);
    for (let i = 0; i <= 16; i++) { const a = from + (to - from) * i / 16, r = .42 + .3 * i / 16; if (!add(player.P.x + Math.sin(a) * r, player.P.z + Math.cos(a) * r, player.P.y)) { if (P.length > 5) break; P.length = 0; L = 0; } } return P.length > 5; }

  // which move is next, and what of it to light. Returns the mover the line lies on, null for the world, undefined for nothing
  const cur = () => { let i = 0; while (i < list.length && list[i].tb <= play.S.t + .1) i++; return i; };
  // where the next real move lands, for the light that waits there during a trip
  S.next = v => { for (let i = cur(); i < list.length; i++) { const e = list[i]; if (e.walk) continue; if (track.dist(e.ta) - track.dist(play.S.t) > 24) break; out(movers(e.h.m), e.h.b, v); if (Math.hypot(v.x - player.P.x, v.z - player.P.z) > 1.1 || Math.abs(v.y - player.P.y) > .7) return v; } return null; };
  function aim(only) { S.kind = ''; let i = cur(); while (i < list.length && list[i].walk) i++; const e = list[i], s0 = track.dist(play.S.t); let goal = null; if (e) { const h = e.h, ma = movers(h.ma), m = movers(h.m), a = out(ma, h.a, V()), b = out(m, h.b, V()); goal = Math.hypot(a.x - player.P.x, a.z - player.P.z) > 1 ? a : b; S.hop = h.name;
      if (track.dist(e.ta) - s0 < NEAR) { let ok = false, kind = 'edge', on = m; const L = player.gadgets?.list || [], near = k => { let g = null, d = 9; for (const q of L) { if (q.type !== k) continue; const l = q.pos.distanceTo(a); if (l < d) { d = l; g = q; } } return h.g !== undefined && L[h.g]?.type === k ? L[h.g] : g; };
        switch (h.kind) {
          case 'swing': ok = bar(a, b); kind = 'bar'; on = null; break; case 'slide': ok = lip(a, b); kind = 'lip'; on = null; break;
          case 'grind': case 'balance': ok = rope(a.distanceTo(player.P) < 1.6 || player.mode === 'rope' ? player.P : a, b); kind = 'rope'; on = null; if (!ok) { ok = edge(a, V().copy(b).sub(a).setLength(.5).add(a)); kind = 'edge'; } break;
          case 'pigeon': { const g = (h.via || []).map(k => L[k]).find(q => q && q.cd <= 0) || near('pigeon'); if (g) { ok = ring(g.at, .2, .1); kind = 'ring'; on = null; } break; }
          case 'wind': { const g = near('wind'); if (g) { ok = ring(g.pos, g.r * .8, .05); kind = 'ring'; on = null; } break; } case 'box': { const g = near('box'); if (g) { ok = box({ pos: g.pos, yaw: Math.atan2(-(g.to.x - g.pos.x), -(g.to.z - g.pos.z)) }, .22, .22, .37); kind = 'ring'; on = null; } break; }
          case 'sled': { const g = near('sled'); if (g) { ok = box(g, .23, .33, .06); kind = 'ring'; on = null; } break; } case 'cuke': break;                    // the joke is that nobody saw it
          default: ok = edge(a, b); }
        if (ok && on) { for (const p of P) p.sub(on.pos).applyQuaternion(on.iq); } S.why = ok ? 'hidden' : 'no ' + kind; if (ok && (seen(on) || kind === 'rope' && a.distanceTo(player.P) < 2.6)) { S.kind = kind; return on; }
        // the landing is out of sight: light the wall to go up, or the rim to go over
        if (h.kind !== 'cuke' && !h.ma) { if (b.y > a.y + .6 ? wall(a, b) : edge(b, a)) if (seen(null)) { S.kind = b.y > a.y + .6 ? 'wall' : 'rim'; return null; } } if (only) return undefined; } }
    if (only || !path(goal)) return undefined; S.kind = 'floor'; return null; }
  // even steps along the line, and which way it runs
  function lay(m) { let L = 0; const c = [0]; for (let i = 1; i < P.length; i++) c.push(L += P[i].distanceTo(P[i - 1])); if (L < .12) return false; let j = 1; const p = V(), q = V(); for (let i = 0; i < N; i++) { const s = L * i / (N - 1); while (j < P.length - 1 && c[j] < s) j++; p.copy(P[j - 1]).lerp(P[j], clamp((s - c[j - 1]) / Math.max(1e-5, c[j] - c[j - 1]), 0, 1)); q.copy(P[j]).sub(P[j - 1]).normalize(); for (const k of [0, 3]) { p.toArray(pos, i * 6 + k); q.toArray(dir, i * 6 + k); } }
    geo.attributes.position.needsUpdate = geo.attributes.aD.needsUpdate = true; U.uL.value = L; U.uW.value = S.kind === 'bar' || S.kind === 'rope' ? .017 : S.kind === 'floor' ? .02 : .019; line.m = m; line.T = .75 + L * .28; line.t = 0; return true; }

  // ---------------------------------------------------------------- when
  const line = { m: null, t: 0, T: 1, rest: 0 }, last = V(), from = V(), take = { hop: -1, ok: false }, miss = new Map(); let ref = 0, k = 0, age = 0, armed = -1, falls = 0, clock = 0, was = 'ground';
  const wipe = () => { line.i = -1; ref = track.dist(play.S.t); S.wait = 0; age = 0; line.t = 9; line.rest = 0; };
  const failed = i => { const n = (miss.get(i) || 0) + 1; miss.set(i, n); S.tries = n; if (n >= 2) armed = i; };
  S.reset = () => { miss.clear(); armed = -1; falls = 0; S.tries = 0; k = 0; mesh.visible = false; take.ok = false; wipe(); };
  S.update = (dt, ok = true) => { if (!G.on) { mesh.visible = false; k = S.on = 0; return; } if (G.t < clock) S.reset(); clock = G.t; const mode = player.mode, i = cur();
    // tries: left the ground towards the next move and came down without it, or fell
    if (G.falls > falls) { falls = G.falls; failed(take.ok ? take.hop : i); take.ok = false; } if (last.distanceToSquared(player.P) > 9) { wipe(); take.ok = false; } last.copy(player.P);
    if (was === 'ground' && mode !== 'ground') { const e = list[i]; take.ok = !!e && !e.walk && out(movers(e.h.ma), e.h.a, _a).distanceTo(player.P) < 2.2; take.hop = i; } else if (was !== 'ground' && mode === 'ground' && take.ok) { take.ok = false; const e = list[take.hop]; if (i <= take.hop && out(movers(e.h.ma), e.h.a, _a).distanceTo(player.P) > .9 && !player.gadgets?.chain) failed(take.hop); } was = mode; if (armed >= 0 && i > armed) { armed = -1; age = 0; }
    // progress
    const s = track.dist(play.S.t); if (s < ref - 2.5) ref = s; if (play.S.near && s > ref + WELL) { ref = s; S.wait = 0; if (armed < 0) age = 0; } else if (G.moved > .4) S.wait += dt * (player.v.length() < 2.4 ? 1 : .6);
    const wild = (player.trip || 0) > .3, busy = !ok || /sled|box|swing|wallrun/.test(mode) || player.arc || player.lift > 0 || G.photo || play.S.eaten || player.locked > 0, arm = armed >= 0 && !!list[armed] && track.dist(list[armed].ta) - s < NEAR - 1, want = !busy && (arm || wild || S.wait > WAIT); /* on catnip nobody has to wait for it */ k = want ? Math.min(1, k + dt * 2.2) : Math.max(0, k - dt * 5); if (k <= 0) { S.on = 0; mesh.visible = false; if (!busy) line.t = 9, line.rest = 0; return; }
    if (want) { age += dt; line.t += dt; if (line.t > line.T) { if ((line.rest -= dt) <= 0) if (line.i === i && !line.m && S.kind && from.distanceToSquared(player.P) < .02) { line.t = 0; line.rest = .8 - .35 * clamp(age / GROW, 0, 1); } else { /* nobody moved: the same line again, no new search */ line.i = i; from.copy(player.P); P.length = 0; const m = aim((arm || wild) && S.wait <= WAIT); line.rest = .8 - .35 * clamp(age / GROW, 0, 1); if (m === undefined || !lay(m)) { line.t = 9; line.rest = .5; S.kind = ''; mesh.visible = false; } } } } const run = line.t / line.T;
    if (run > 1) { S.on = 0; mesh.visible = false; return; } S.on = k * (.42 + .58 * clamp(wild ? 1 : age / GROW, 0, 1)); U.uK.value = S.on; U.uWild.value = Math.max(white, clamp((player.trip || 0) * .3, 0, 1)); U.uH.value = -.12 + 1.3 * run * (1.35 - .35 * run); U.uRes.value.set(innerWidth, innerHeight); mesh.visible = true; if (line.m) mesh.matrix.compose(line.m.pos, line.m.quat, ONE); else mesh.matrix.identity(); mesh.matrixWorldNeedsUpdate = true; };
  // in a trip a soft column of light stands on the next landing: a ring on the floor is lost at a flat angle, this is not
  if (trip?.uniforms?.tripNext) { const g = new THREE.PlaneGeometry(1, 1, 1, 8); g.translate(0, .5, 0); g.boundingSphere = new THREE.Sphere(V(), 1e4);
    const m = new THREE.ShaderMaterial({ uniforms: trip.uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: warp + /* glsl */`
      varying vec2 vQ; varying float vK;
      void main(){ vec3 n=tripNext.xyz, to=n-cameraPosition; float d=length(to), cat=length(n.xz-tripCat.xz); vec3 r=normalize(vec3(-to.z,0.,to.x)); vec3 b=tripWarp(n);
        vQ=vec2(position.x*2.,position.y); vK=tripNext.w*smoothstep(.1,.5,tripL)*smoothstep(1.,2.4,cat); float w=mix(1.,2.4,smoothstep(4.,20.,d)), h=mix(2.6,7.,smoothstep(4.,20.,d));
        gl_Position=projectionMatrix*viewMatrix*vec4(b+r*position.x*w+vec3(0.,position.y*h-.02,0.),1.); }`, fragmentShader: /* glsl */`
      uniform float tripT; varying vec2 vQ; varying float vK;
      void main(){ float x=abs(vQ.x), y=vQ.y, core=smoothstep(.34,.10,x), veil=smoothstep(1.,.25,x), up=1.-y*y*(3.-2.*y), rise=.75+.25*sin(y*9.-tripT*2.); float a=(core*.90+veil*.42*rise)*up*vK; if(a<.004) discard;
        gl_FragColor=vec4(mix(vec3(2.6,2.0,.10),vec3(6.,5.6,2.2),core),a); }` });
    m.userData.noTrip = true; const beam = S.beam = new THREE.Mesh(g, m); beam.name = 'next-landing'; beam.frustumCulled = false; beam.renderOrder = 7; beam.raycast = () => { }; beam.visible = false; scene.add(beam); const upd = S.update; S.update = (...a) => { upd(...a); beam.visible = trip.uniforms.tripNext.value.w > .01; }; }
  S.dev = { aim, P, cur, edge, lay, out, movers }; return S;
}
const _a = V(), _b = V(), _o = V(), _d = V(), _p = V(), _s = V(), ONE = V(1, 1, 1);
