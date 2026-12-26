// Paths that are only there while the catnip lasts: round stones of light and pattern, from near a basket to a landing further on.
// They are movers for the collider, switched on and off. When the trip runs out they ripple and thin first, and the one with a cat on it sails him to firm ground before it goes.
import * as THREE from 'three';
import { SURF } from '../world/util.js';
import { V, fx, mesh, sat, damp } from './creatures/lib.js';
// from, to: hops of the main route. a, z: where you leave it and where you are back on it. Laid by the same finder as the side roads
export const PATHS = {
  golden: { from: 'dome 1', to: 'ledge 2', a: [16.46, 17.4, -124.22], z: [27.18, 20.74, -137.2], at: [[15.17, 17.85, -126.67], [13.62, 19.15, -131.53], [14.76, 20.45, -136.45], [19.51, 21.75, -138.16], [24.77, 22.09, -137.82]] },
  market: { from: 'double bounce', to: 'silver beam', a: [3.85, 15.6, -82.77], z: [28.45, 14.8, -83.33], at: [[6.6, 16.05, -82.28], [11.47, 16.62, -81.67], [16.32, 16.71, -81.57], [21.16, 16.39, -81.97], [25.97, 15.72, -82.88]] },
  harbour: { from: 'sun deck dash', to: 'all aboard', a: [22.09, 6.1, -248.2], z: [56.89, 1.9, -253.58], at: [[25.14, 6.55, -248.38], [29.92, 7.85, -248.2], [35.01, 8.22, -248.37], [40.04, 7.92, -248.94], [45.02, 7.09, -249.9], [49.59, 5.89, -251.15], [54.46, 4.22, -252.87]] },
  snow: { from: 'short roof', to: 'last gap', a: [-64.5, 53.66, -258.21], z: [-70.89, 53.21, -275.64], at: [[-62.41, 54.11, -260.25], [-59.8, 55.41, -263.84], [-58.45, 56.71, -267.87], [-60.16, 58.01, -271.95], [-64.15, 57.26, -274.27], [-68.52, 55.06, -275.45]] },
  tram: { from: 'gate climb', to: 'popcorn bounce', a: [.15, 15.2, -93.88], z: [-4.27, 14.4, -127.33], at: [[.47, 15.65, -96.98], [2.2, 16.95, -101.81], [3.03, 18.25, -106.64], [2.89, 19.55, -111.8], [1.82, 20.19, -116.63], [.02, 18.2, -121.14], [-2.67, 16, -125.65]] },
  balloons: { from: 'along the long rock', to: 'breakfast cucumber', a: [-21, 56.3, -139.45], z: [-47.19, 64.25, -171.94], at: [[-20.73, 56.75, -142.43], [-21.01, 58.05, -147.32], [-22.09, 59.35, -152.53], [-24.06, 60.65, -157.51], [-26.9, 61.95, -161.82], [-30.61, 63.25, -165.45], [-34.83, 64.55, -168.22], [-39.78, 65.85, -170.43], [-44.64, 65.06, -171.77]] },
  tower: { from: 'tank 2', to: 'long run 1', a: [45.36, 18.4, -162.53], z: [73.8, 23.32, -172.83], at: [[46.29, 18.85, -165.31], [48.56, 20.15, -169.96], [51.97, 21.45, -174.02], [56.37, 22.75, -176.53], [61.6, 24.05, -177.19], [66.97, 25.35, -176.25], [71.97, 24.27, -174.19]] },
  night: { from: 'swing to the silk roofs', to: 'stone kerb', a: [49.68, 19.2, -128.33], z: [52.68, 18.6, -146.71], at: [[50.86, 19.65, -131.5], [50.91, 20.95, -135.64], [51.46, 21.56, -139.99], [52.42, 20.68, -144.07]] },
  domes: { from: 'catnip lane', to: 'second cap', a: [-86.04, 16.6, -207.43], z: [-116.61, 14.71, -202.18], at: [[-88.66, 17.05, -208.76], [-93.07, 18.35, -211.34], [-97.72, 19.65, -212.74], [-102.86, 20.95, -212.59], [-107.64, 21.13, -210.79], [-111.8, 18.93, -207.89], [-115.35, 16.73, -204.24]] },
};
export const R = 1, H = .16, WARN = 2.4, HOLD = 1.8, SAIL = 5, KEEP = 2.2, MORE = 7;

// The rules, without a picture: also runs in node (tools/dev/lightpath.mjs). Everything the stones do follows from the trip clock and the cat
export function createPath(id, col, player) {
  const D = PATHS[id]; if (!D) return null; const P = D.at.map(q => V(...q)), A = V(...D.a), Z = V(...D.z), DOWN = V(0, -1, 0), n = P.length;
  const geo = new THREE.CylinderGeometry(R, R * .94, H, 14, 1).translate(0, -H / 2, 0); geo.deleteAttribute('uv'); geo.deleteAttribute('normal'); const surf = new Uint8Array(geo.index.count / 3).fill(SURF.STONE ?? 0);
  // where a sailing stone puts the cat down: well inside the edge, a hand above the floor
  const dock = (e, from) => { const d = V().copy(e).sub(from).setY(0).normalize(); for (const s of [1.1, .8, .5, .2, 0]) { const p = V().copy(e).addScaledVector(d, s), h = col.ray(V(p.x, e.y + .7, p.z), DOWN, 1.4), w = col.ray(V(from.x, e.y + .5, from.z), V().copy(p).sub(from).setY(0), Math.hypot(p.x - from.x, p.z - from.z) + .3); if (h && !h.back && !w && Math.abs(h.point.y - e.y) < .5) return V(p.x, h.point.y + .05, p.z); } return V().copy(e).add(V(0, .05, 0)); };
  const endA = dock(A, P[0]), endZ = dock(Z, P[n - 1]);
  const S = P.map((p, i) => { const s = { i, home: p, p: V().copy(p), k: 0, on: false, warn: 0, hot: 0, sail: null, left: 0, wait: 0, touched: false }; s.mv = col.addMover({ geo, surf, name: 'light ' + i, at: (t, pos, q) => { pos.copy(s.p); q.identity(); } }); s.mv.l.on = false; return s; });
  const G = { D, S, A, Z, endA, endZ, live: false, T: 0, more: 0, hold: 0, ev: {}, hops: [A, ...P].map((a, i) => ({ name: 'light ' + (i + 1), kind: 'run', a, b: P[i] || Z })),
    off(s) { s.on = s.mv.l.on = false; s.sail = null; s.warn = 0; if (player.ride === s.mv) player.ride = null; },
    clear() { G.live = false; for (const s of S) { G.off(s); s.k = 0; s.p.copy(s.home); s.touched = false; } },
    // a cat in the middle of the path gets a few seconds more, as long as he keeps moving: gives back the new trip clock
    keep(dt, trip) { if (!G.live || !(trip > 0) || trip > KEEP) { if (trip > KEEP) G.more = 0; return trip; } const on = player.ride && S.some(s => s.mv === player.ride) && player.speed > 1, over = player.mode === 'air' && S.some(s => s.on && Math.hypot(s.p.x - player.P.x, s.p.z - player.P.z) < 5 && player.P.y > s.p.y - .8); if ((on || over) && G.more < MORE) { G.more += dt; return KEEP; } return trip; },
    // trip: seconds of catnip left. Call before the player moves
    update(dt, trip) {
      if (trip > 0 && !G.live) { G.live = true; G.T = 0; G.hold = 0; for (const s of S) { G.off(s); s.p.copy(s.home); s.touched = false; s.wait = .25 + s.i * .14; } G.ev.start?.(); }
      G.T += dt; const inAir = player.mode === 'air' || player.mode === 'mantle';
      if (trip > 0) for (const s of S) { if (s.sail) { s.sail = null; s.k = 0; s.on = s.mv.l.on = false; s.p.copy(s.home); } if (!s.on && (s.wait -= dt) <= 0) { s.on = s.mv.l.on = true; G.ev.up?.(s); } if (s.on) s.k = Math.min(1, s.k + dt * 3); s.warn = Math.max(sat((WARN - trip) / WARN), G.more > 0 && trip <= KEEP ? .55 : 0); const ride = player.ride === s.mv && player.mode === 'ground'; if (ride && !s.touched) { s.touched = true; s.hot = 1; G.ev.step?.(s, S.every(q => q.touched)); } }
      else if (G.live) { let any = false; const near = inAir && S.some(s => s.on && !s.sail && Math.hypot(s.p.x - player.P.x, s.p.z - player.P.z) < 4.6 && player.P.y > s.p.y - .6); if (near) G.hold += dt; const wait = near && G.hold < HOLD;
        for (const s of S) { if (!s.on) { s.k = Math.max(0, s.k - dt * 3); continue; } s.warn = 1; const ride = player.ride === s.mv && player.mode === 'ground';
          if (!s.sail && ride) { let f = 0, b = 0, q = s.p; for (let j = s.i + 1; j < n; j++) { f += q.distanceTo(P[j]); q = P[j]; } f += q.distanceTo(endZ); q = s.p; for (let j = s.i - 1; j >= 0; j--) { b += q.distanceTo(P[j]); q = P[j]; } b += q.distanceTo(endA); s.sail = f <= b * 1.6 ? [...P.slice(s.i + 1), endZ] : [...P.slice(0, s.i).reverse(), endA]; s.v = 0; s.rest = 0; s.left = 0; if (!s.touched) s.touched = true; G.ev.sail?.(s); }
          if (s.sail) { any = true; s.k = Math.min(1, s.k + dt * 3); s.left = ride ? 0 : s.left + dt; if (s.left > 1.3) { G.off(s); continue; } if (s.sail.length) { let l = 0, q = s.p; for (const e of s.sail) { l += q.distanceTo(e); q = e; } s.v = Math.min(SAIL, s.v + dt * 5, .5 + l * 2.2); let m = s.v * dt; while (m > 0 && s.sail.length) { const e = s.sail[0], d = s.p.distanceTo(e); if (d <= m) { s.p.copy(e); m -= d; s.sail.shift(); } else { s.p.lerp(e, m / d); m = 0; } } } else if ((s.rest += dt) > .7) G.off(s); continue; }
          if (wait) { any = true; continue; } G.off(s); }
        if (!any && !S.some(s => s.k > 0 || s.on)) { G.live = false; for (const s of S) s.p.copy(s.home); } }
      for (const s of S) s.hot = damp(s.hot, player.ride === s.mv ? .6 : 0, 4, dt); } };
  return G;
}

export function createGhostPath({ world, player, col, audio, C, trip, play, G, quality, note }) {
  const path = createPath(world.level?.id, col, player), none = { update() { }, reset() { }, path: null }; if (!path) return none;
  const S = path.S, n = S.length, B = C.burst, base = player.hops || [], more = base.concat(path.hops), lo = quality === 'low';
  const src = new THREE.CylinderGeometry(1, .94, 1, lo ? 24 : 40, 1), geo = new THREE.InstancedBufferGeometry(); geo.setIndex(src.index); geo.setAttribute('position', src.attributes.position); geo.setAttribute('normal', src.attributes.normal); const [aA, aB] = ['aA', 'aB'].map(k => { const t = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); t.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, t); return t; }); geo.instanceCount = n;
  const U = { uT: { value: 0 }, uCat: { value: V() } }, m = mesh(geo, fx({ trip, mode: 'mix', side: THREE.FrontSide, uniforms: U, vp: 'attribute vec4 aA,aB; uniform float uT; uniform vec3 uCat; varying vec3 vL,vW; varying vec4 vS; varying float vTop,vI;',
    vertex: `float k=aA.w; float s=.35+.65*k; float rip=aB.x*.035*sin(length(position.xz)*9.-uT*8.); w=aA.xyz+vec3(position.x*s,(position.y-.5)*${H.toFixed(2)}+rip*step(0.,position.y),position.z*s); vL=position; vW=w; vS=vec4(k,aB.x,aB.y,aB.z); vTop=normal.y; vI=aB.w; bias=.004;`,
    fragment: /* glsl */`float k=vS.x, wn=vS.y, hot=vS.z, seed=vI; float r=length(vL.xz), a=atan(vL.z,vL.x)+uT*.12*(mod(seed,2.)*2.-1.); float px=max(fwidth(r),.002);
      // a quiet light top like every landing in a trip, with a bright rim; the eight-pointed star is only a breath on it
      float f8=abs(mod(a,.7854)-.3927); float st=r*(cos(f8)+.42*sin(f8)*2.); float run=st*4.2-uT*.35; float ring=floor(run), fr=fract(run); float id=mod(ring+seed,4.);
      vec3 T=vec3(1.,.028,.11), L=vec3(.82,1.,.045), Q=vec3(.014,.67,.64), K=vec3(.006,.033,.67); vec3 c=id<.5?T:id<1.5?L:id<2.5?Q:K; float w4=4.2*px; float line=smoothstep(.10+w4,.10,min(fr,1.-fr)); c=mix(c,vec3(1.),line*.85);
      float pet=smoothstep(.05,-.02,abs(f8-.19)*r-.055*step(.3,r)*step(r,.86)); c=mix(c,vec3(.003,.005,.045),pet*.55); c=mix(vec3(.60,.66,.74),c,.20);
      float rim=smoothstep(.88,.88+px*2.,r); c=mix(c,mix(vec3(.18,1.45,1.35),vec3(2.1,1.9,.30),clamp(hot*1.6,0.,1.)),rim*step(.5,vTop)); vec3 side=mix(vec3(.05,.9,.86),tripRainbow(a*.5+uT*.2),.55)*1.25; float top=step(.5,vTop); c=mix(side*(.6+.8*(vL.y+.5)),c*1.05,top);
      // a wave of light along the path says which way it goes
      float wave=exp(-pow(fract(uT*.42-seed*.13)*6.-1.,2.)); c=c*.72+vec3(.5,.62,.45)*wave*.24*(1.-wn)+hot*vec3(.16,.19,.05);
      // the cat's own shadow, so that a jump can be judged
      vec2 q=vW.xz-uCat.xz; float hgt=uCat.y-vW.y; float sh=smoothstep(.30+.10*hgt,.08,length(q))*step(-.2,hgt)*smoothstep(4.,0.,hgt)*top; c*=1.-.62*sh;
      // coming and going: grains, and in the last seconds a slow ripple with holes in it
      float g=crN(vec3(vL.xz*7.,seed*3.)), g2=crN(vec3(vL.xz*19.,seed)); float gone=(1.-k)+wn*(.30+.16*sin(uT*8.5-r*7.)); float al=smoothstep(gone-.10,gone+.10,g*.75+g2*.25+.13)*step(.002,k); al=max(al,rim*top*step(.3,k)*.9); float edge=smoothstep(.30,.0,abs(g*.75+g2*.25+.13-gone))*step(.02,gone); c+=vec3(1.2,.5,.9)*edge*(.35+.5*wn);
      al*=mix(.96,.80,1.-top); o=vec4(c*al,al);` }), { cast: false, receive: false, order: 4 }); m.name = 'light path'; C.group.add(m); m.visible = false;
  let warned = 0, t = 0; const at = V();
  path.ev.up = s => { if (player.P.distanceTo(s.p) > 45) return; B.ring(at.copy(s.p), [0xff2f5e, 0xeaff3b, 0x1fd6d2, 0x46b8ff][s.i % 4], .9); audio.play('dot', { vol: .35, rate: 1 + s.i * .1 }); };
  path.ev.step = (s, all) => { const k = S.filter(q => q.touched).length; audio.play('dot_catch', { vol: .55, rate: .9 + k * .09 }); B.ring(at.copy(s.p), 0xffffff, 1.1); B.sparks(at, 8, 0xeaff3b, .6); trip.pulse?.(.35, player.P); play.say?.('Walking on patterns', 60 + 15 * k, 'light' + s.i); if (all) { play.say?.('The whole pattern', 500, 'lightall'); B.confetti(at.copy(player.P), 40); audio.play('gold', { vol: .6 }); } };
  path.ev.sail = () => { audio.play('swing', { vol: .4, rate: .6 }); note?.('It takes you home'); };
  return { path, reset() { path.clear(); m.visible = false; player.hops = base; },
    get riding() { return S.some(s => s.sail); },
    update(dt) { t += dt; if (G.on) G.tripT = path.keep(dt, G.tripT); const left = G.on ? G.tripT : 0; path.update(dt, left); player.hops = path.live ? more : base; m.visible = path.live && S.some(s => s.k > 0); if (!m.visible) return;
      // three soft knocks before they go
      const n0 = left > 0 && left < WARN ? Math.ceil(left / .8) : 0; if (n0 && n0 !== warned && S.some(s => s.p.distanceTo(player.P) < 9)) audio.play('lamp', { vol: .5, rate: .5 + .12 * n0 }); warned = n0;
      U.uT.value = t; U.uCat.value.copy(player.P); for (const s of S) { aA.setXYZW(s.i, s.p.x, s.p.y, s.p.z, s.k); aB.setXYZW(s.i, s.sail ? .25 : s.warn, s.hot, 0, s.i); } aA.needsUpdate = aB.needsUpdate = true; } };
}
