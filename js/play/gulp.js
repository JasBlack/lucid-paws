// Caught: the short scene in which the vacuum eats the cat. Dragged in tail first, gulped, a cat-shaped lump down the hose, a meow from the bag, and out again, into the lens.
//   gulp.start({ VC, big, dir, back(m) }, { spit, end })   back(m) = the place m metres behind the cat on the way the thing came; end() is called once, when the scene is over or skipped
//   every frame while gulp.on: dt = gulp.tick(dt), then rig.update(dt, gulp.pose(input)), later gulp.shot() after the normal camera.   gulp.stop() puts everything back, whenever.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// the story in seconds: the pull ends, the jaw is shut, the lump arrives in the bag, hiccup, ptoo, curtain
const PULL = .95, SNAP = 1.16, BAG = 1.74, HIC = 2.1, PTOO = 2.3, END = 2.54, FED = 2.3, FOV = 40;
export function createGulp({ camera, col, C, audio, player, rig, model, shake }) {
  let o = null, end = null, u = 0, real = 0, rate = 1, K = 1, count = 0, done = false, view = null, first = 0, floor = null, last = -1; const act = { hold: V(), aim: V(), gaze: V(), om: 10, jaw: 0, roll: 0, snap: false, suck: 0, lid: .3, pup: .2, bul: 0, fat: 0 };
  const from = V(), D = V(0, 0, 1), base = V(), home = V(), H = V(), M = V(), P = V(), q = new THREE.Quaternion(), fwd = V(), look = V(), away = V(), a = V(), b = V(), c = V(), m4 = new THREE.Matrix4(), S3 = new THREE.Matrix4(), eye0 = { az: 0, h: 0, d: 0 }, glow = {};
  const at = (t, f) => { if (last < t && u >= t) f(); }, clear = (p, s) => { const d = V().subVectors(s, p), l = d.length(); return l < .1 || !col.ray(p, d.divideScalar(l), l); };
  const G = { get on() { return !!o; }, get real() { return real; }, get count() { return count; },
    start(opt, how) { o = { ...opt, ...how }; end = how.end; K = o.big ? 1.45 : 1; count++; real = 0; done = false; last = -1; const quick = count > 2; u = quick ? .5 : 0; rate = quick ? 1.75 : 1;
      from.copy(player.P); base.copy(o.pos); const B = o.back(2.7 * K); D.copy(from).sub(B).setY(0); if (D.length() < .8) D.copy(o.dir).setY(0); D.normalize(); home.copy(from).addScaledVector(D, -2.7 * K).setY(clamp(B.y, from.y - 1.4 * K, from.y + .5)); if (!clear(V().copy(from).addScaledVector(UP, .4), V().copy(home).addScaledVector(UP, .9 * K))) { home.copy(B); home.y = Math.max(home.y, from.y - 1.4 * K); }
      const g = col.ray(V().copy(from).addScaledVector(UP, .35), V(0, -1, 0), 1); floor = g ? g.point.y : null; H.copy(from).addScaledVector(D, -1.0 * K).setY((floor ?? from.y - .1) + .30 * K);
      Object.assign(player, { mode: 'air', charge: 0, charging: false, slideT: 0, grind: 0, sled: null, box: null, rope: null, wall: null, swing: null, trick: null, roll: 0, flop: 0, pounceT: 0, swipe: 0, speed: 0, boosting: false }); player.v.set(0, 0, 0); rig.fright = 1; model.group.matrixAutoUpdate = false;
      a.copy(camera.position).sub(from); eye0.az = Math.atan2(a.x, a.z); eye0.d = a.length(); eye0.h = Math.asin(clamp(a.y / Math.max(.1, eye0.d), -1, 1)); eye0.fov = camera.fov; frame(); for (const n of ['uSky', 'uGround']) (glow[n] ||= new THREE.Color()).copy(model.uniforms[n].value); audio.play('hiss', { vol: .5 }); audio.play('meow', { vol: .8, rate: 1.2 }); shake(.6); },
    skip() { if (o && !done && real > .5) finish(); },
    stop() { if (!o) return; o.VC.set({ act: null, belly: 0 }); o = null; const g = model.group; g.matrixAutoUpdate = true; g.updateMatrix(); g.matrixWorldNeedsUpdate = true; g.visible = true; rig.swipe = 0; for (const n in glow) model.uniforms[n].value.copy(glow[n]); },
    // he stands in the shadow of the thing: a little extra light on the fur, or nobody sees who is being eaten. After everything else that sets it
    light() { const s = glow.uSky, k = clamp(1.9 / Math.max(.05, s.r * .3 + s.g * .5 + s.b * .2), 1.3, 7); for (const n in glow) model.uniforms[n].value.copy(glow[n]).multiplyScalar(k); }, get u() { return u; },
    // the clock of the scene: it starts in slow motion
    tick(dt) { real += dt; const k = rate * (rate === 1 ? lerp(.45, 1, smooth(.12, .4, real)) : 1); last = u; u += dt * k; first++; tell(); if (!done && u >= (o.spit ? END : FED)) finish(); return dt * k; },
    pose(I) { place(); return { ...I, P, q, v: V(), grounded: false, wall: false, balance: 0, grip: null, slide: 0, low: 0, tuck: 0, pounce: 0, sit: 0, idleT: 0, grind: 0, upright: 0, crouch: 0, heli: 0, touch: null, star: 1, reach: 0, meow: 1, look: V().copy(u < PULL ? fwd : D) }; },
    shot };
  const finish = () => { done = true; end?.(); };

  // ---------------------------------------------------------------- the thing
  function tell() { const { VC, spit } = o, e = u; M.copy(VC.mouth && VC.mouth.lengthSq() ? VC.mouth : H); const cam = V().copy(camera.position).sub(H).normalize();
    const gulpUp = smooth(SNAP + .04, SNAP + .3, e) * (1 - smooth(BAG - .05, BAG + .22, e)), smug = smooth(BAG - .1, BAG + .15, e), sick = spit ? smooth(HIC - .06, HIC + .06, e) : 0, out = spit && e >= PTOO ? 1 : 0;
    act.hold.copy(H).addScaledVector(D, .10 * K * smooth(PULL - .1, PULL + .1, e) * (1 - smooth(SNAP, SNAP + .2, e)) - .28 * K * gulpUp - .12 * K * smug).addScaledVector(UP, .95 * K * gulpUp + .50 * K * smug);
    act.aim.copy(D).addScaledVector(UP, -.16); if (gulpUp) act.aim.lerp(a.copy(D).addScaledVector(UP, .55), gulpUp); if (smug) act.aim.lerp(cam, smug * .92); act.aim.normalize();
    if (sick) { act.hold.addScaledVector(act.aim, K * (out ? .5 : -.28 * smooth(HIC, PTOO, e))); act.hold.y += .10 * K * Math.sin(e * 60) * (out ? 0 : 1); }
    act.om = e < .25 ? 12 : out ? 26 : 13; act.snap = e > SNAP - .08 && e < SNAP + .12 || out > 0; act.jaw = e < SNAP - .05 ? 1.15 : out ? 1.3 : e < SNAP + .3 ? 0 : spit && e > HIC && e < HIC + .07 ? .5 : !spit && e > 1.92 && e < 2.2 ? .8 : .04 + .10 * smug;
    act.roll = e < PULL ? Math.sin(e * 34) * .10 : smug * .16 * (1 - sick); act.suck = e < SNAP ? 1.3 : .12; act.lid = e < SNAP ? .05 : sick ? -.25 : lerp(.25, .62, smug); act.pup = e < SNAP ? .1 : sick ? .02 : .1 + .5 * smug; act.gaze.copy(e < SNAP ? player.P : camera.position);
    act.bul = 1 - smooth(SNAP + .02, BAG, e); act.fat = e > SNAP && e < BAG + .02 ? smooth(SNAP, SNAP + .08, e) * (1 - smooth(BAG - .06, BAG + .02, e)) : 0; if (out) { act.bul = 1 - .1 * smooth(PTOO, PTOO + .1, e); act.fat = .8 * (1 - smooth(PTOO, PTOO + .14, e)); }
    // whoever is in there is not happy: the bag punches back
    const belly = smooth(BAG - .05, BAG + .08, e) * (out ? 1 - smooth(PTOO, PTOO + .1, e) : 1) * (1.35 + .45 * Math.sin(e * 31) + .3 * Math.sin(e * 47)); base.lerp(home, 1 - Math.exp(-.30 * (e < .4 ? 1 : .5)));
    VC.set({ pos: base, dir: D, speed: 0, near: 1, act, belly });
    for (const t of [.12, .34, .55, .76]) at(t, () => { audio.play('claw', { vol: .9, rate: 1 + t * .3 }); if (floor !== null) for (const s of [-1, 1]) C.burst.sparks(c.copy(P).addScaledVector(D, .16).addScaledVector(b.crossVectors(D, UP), s * .07).setY(floor + .02), 5, 0xffe9a8, .5, V().copy(D).multiplyScalar(-1.2)); });
    at(SNAP - .42, () => audio.play('vac_gulp', { vol: 1, rate })); at(SNAP, () => { shake(.9); C.burst.feathers(M, 16); C.burst.fish(M, 5); C.burst.puffs(M, 5, { color: 0xffffff, size: .10 * K, speed: 1.1, up: .5, life: .6, a: .45 }); });
    at(BAG, () => { shake(.4); }); at(BAG + .06, () => audio.play('meow_in', { vol: 1 })); if (!spit) at(1.93, () => { audio.play('burp', { vol: 1, rate: o.big ? .8 : 1 }); C.burst.fish(M, 6); C.burst.puffs(M, 8, { color: 0xeaff3b, size: .2 * K, speed: .9, up: .5, life: 1, a: .45, dir: a.copy(act.aim).multiplyScalar(1.4) }); });
    else { at(HIC, () => audio.play('burp', { vol: .7, rate: 1.7 })); at(PTOO, () => { audio.play('spit', { vol: 1 }); audio.play('meow', { vol: .6, rate: 1.24 }); shake(.7); C.burst.feathers(M, 10); C.burst.puffs(M, 8, { color: 0xc9d4e4, size: .16 * K, speed: 1, up: .4, life: .7, a: .5, dir: a.copy(act.aim).multiplyScalar(2.2) }); }); } }

  // ---------------------------------------------------------------- the cat
  function place() { const g = model.group, side = b.crossVectors(D, UP).normalize(); let long = 1, thin = 1, pitch, roll = 0, yaw = 0; const y0 = floor ?? from.y - .05; away.copy(D);
    if (u < SNAP) { // front paws on the roof, everything else already on its way: backwards, in three tugs
      const k = clamp(u / PULL, 0, 1), tug = (Math.floor(k * 3) + smooth(.35, 1, k * 3 % 1)) / 3, s = lerp(k * k, tug, .6), i = smooth(PULL - .12, SNAP, u); pitch = lerp(.10, .62, smooth(0, .5, k)) * (1 - .8 * i); roll = Math.sin(u * 41) * .10 * (1 - i); yaw = Math.sin(u * 29) * .13 * (1 - i);
      P.copy(from).lerp(c.copy(M).addScaledVector(D, .42).setY(y0), s); P.y = lerp(lerp(from.y, y0, smooth(0, .2, u)), P.y, .5) + .02; fwd.copy(D).multiplyScalar(Math.cos(pitch)).addScaledVector(UP, -Math.sin(pitch)); // pivot: the front paws stay down
      P.addScaledVector(UP, Math.sin(pitch) * .17); if (i) P.lerp(c.copy(M).addScaledVector(D, -.06).addScaledVector(UP, -.14), i * i); long = 1 + .55 * smooth(.45, 1, k) * (1 - i) + .75 * Math.sin(Math.PI * Math.min(1, i * 1.3)); thin = lerp(1 - .12 * k, .30, i); if (i > .55) long *= lerp(1, .3, (i - .55) / .45);
    } else if (u >= PTOO && o.spit) { // out again, paws first, straight at whoever is watching
      const k = clamp((u - PTOO) / (END - PTOO), 0, 1.25); away.copy(camera.position).sub(M).normalize(); const stop = c.copy(camera.position).addScaledVector(camera.getWorldDirection(a), .52).addScaledVector(UP, -.30); P.lerpVectors(M, stop, Math.min(1, k)); P.y += Math.sin(Math.PI * Math.min(1, k)) * .12; fwd.copy(away); side.crossVectors(fwd, UP).normalize(); const up = V().crossVectors(side, fwd); fwd.addScaledVector(up, .75).normalize(); roll = (1 - k) * 4.5; long = lerp(1.7, 1, smooth(0, .5, k)); thin = lerp(.35, 1, smooth(0, .6, k)); pitch = 0;
    } else { P.copy(M); g.visible = false; player.P.copy(M); return; }
    if (yaw) fwd.applyAxisAngle(UP, yaw); g.visible = true; side.crossVectors(fwd, UP).normalize(); const up = V().crossVectors(side, fwd); m4.makeBasis(side, up, a.copy(fwd).negate()); q.setFromRotationMatrix(m4); if (roll) q.multiply(Q2.setFromAxisAngle(Z, roll)); player.P.copy(P); player.yaw = Math.atan2(-fwd.x, -fwd.z);
    // stretched along the pull and squeezed across it, about the end that is in the mouth
    const l = long - thin, d = away, o3 = u < SNAP ? c.copy(P).addScaledVector(D, .14 * (1 - smooth(PULL - .1, SNAP, u))).setY(P.y + .12) : c.copy(P).addScaledVector(UP, .15); S3.set(thin + l * d.x * d.x, l * d.x * d.y, l * d.x * d.z, 0, l * d.y * d.x, thin + l * d.y * d.y, l * d.y * d.z, 0, l * d.z * d.x, l * d.z * d.y, thin + l * d.z * d.z, 0, 0, 0, 0, 1); a.copy(o3).applyMatrix4(S3); S3.setPosition(o3.x - a.x, o3.y - a.y, o3.z - a.z); g.matrix.copy(S3); g.matrixWorldNeedsUpdate = true;
    rig.swipe = u < PULL ? (u * 5.5) % 1 : 0; rig.swipeSide = Math.floor(u * 5.5) % 2 ? 1 : -1; rig.fright = 1; }
  const Z = V(0, 0, 1), Q2 = new THREE.Quaternion();

  // ---------------------------------------------------------------- the camera: in front of the cat and to one side, where both of them can be seen
  const lookAt = k => k < 1 ? V().copy(H).addScaledVector(D, .42 * K + .10).addScaledVector(UP, .10 * K + .05) : V().copy(H).addScaledVector(D, -.72 * K).addScaledVector(UP, 1.0 * K), far = r => { const t = Math.tan(FOV * Math.PI / 360); return r / Math.min(t, t * camera.aspect); };
  const R1 = () => .48 * K + .28, R2 = () => 1.55 * K, dirOf = (az, h) => V(Math.sin(az) * Math.cos(h), Math.sin(h), Math.cos(az) * Math.cos(h));
  function frame() { const f = Math.atan2(D.x, D.z), l1 = lookAt(0), l2 = lookAt(1), body = V().copy(home).addScaledVector(UP, 1.1 * K), top = V().copy(H).addScaledVector(D, -.5 * K).addScaledVector(UP, 1.2 * K), cat = V().copy(from).addScaledVector(UP, .2), paws = V().copy(from).addScaledVector(D, .15).setY((floor ?? from.y) + .06); let best = -1e9;
    for (const s of [-1, 1]) for (const az of [.72, .95, 1.2, .45, 1.5]) for (const h of [.16, .34, .6]) { const d = dirOf(f + s * az, h); let sc = -Math.abs(az - .85) * .8 - Math.abs(h - .2) * 1.2 + (Math.sign(Math.sin(eye0.az - f)) === s ? .05 : 0); const dist = [];
      for (const [l, r] of [[l1, R1()], [l2, R2()]]) { const w = far(r), x = col.ray(l, d, w + .3), dd = x ? Math.max(.7, x.distance - .3) : w; dist.push(dd); sc += 2.2 * Math.min(1, dd / w); const e = V().copy(l).addScaledVector(d, dd); for (const p of l === l1 ? [cat, paws, H] : [body, top]) sc += clear(e, p) ? 1 : 0; }
      if (sc > best) { best = sc; view = { az: f + s * az, h, d1: dist[0], d2: dist[1] }; } } }
  function shot() { const k = smooth(SNAP - .05, SNAP + .42, u), sw = smooth(0, count > 2 ? .12 : .26, real), l = lookAt(0).lerp(lookAt(1), k); let d = lerp(view.d1, view.d2, k), h = view.h, az = view.az + .10 * Math.sin(u * .9), fov = FOV; if (u > SNAP) d *= 1 - .10 * smooth(BAG, HIC, u); d *= 1.06 - .06 * smooth(0, PULL, u);
    if (sw < 1) { const t = Math.atan2(Math.sin(az - eye0.az), Math.cos(az - eye0.az)); az = eye0.az + t * sw; h = lerp(eye0.h, h, sw); d = lerp(eye0.d, d, sw); l.lerpVectors(V().copy(from).addScaledVector(UP, .27), l, sw); fov = lerp(eye0.fov, FOV, sw); }
    const jig = u > SNAP && u < SNAP + .2 ? (1 - (u - SNAP) / .2) * .03 * K : 0; camera.position.copy(l).addScaledVector(dirOf(az, h), d); camera.position.y += Math.sin(real * 90) * jig; look.copy(l); look.y += Math.sin(real * 77) * jig; camera.lookAt(look); if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); } }
  for (const e of ['keydown', 'pointerdown']) globalThis.addEventListener?.(e, x => { if (o && !x.repeat && !/^(Escape|KeyP)$/.test(x.code || '') && !x.target?.closest?.('#pauseB')) G.skip(); });
  return G;
}
