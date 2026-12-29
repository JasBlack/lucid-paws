// Everything alive or magic that a set piece needs. The director (js/play) says WHERE; looks and secondary motion live here.
//   const C = await createCreatures({ scene, trip, world, quality });  C.vacuum.show(true); C.vacuum.set({ pos, dir, speed, near, eat });
//   every frame, after the setters: C.update(dt, time, { cat, trip, camera })
// All parts start hidden and do no work until shown.
import * as THREE from 'three';
import { createVacuum } from './vacuum.js';
import { createGulls } from './gulls.js';
import { createDot } from './dot.js';
import { createSardine } from './sardine.js';
import { createScent } from './scent.js';
import { createLamps } from './lamps.js';
import { createBurst } from './burst.js';
import { createSprites, GU } from './gad.js';
import { createTrail } from './trail.js';
import { createGold } from './gold.js';
import { createBowl } from './bowl.js';
import { createPigeon } from './pigeon.js';
import { createBox } from './box.js';
import { createCuke } from './cuke.js';
import { createStrip } from './strip.js';
import { createZoom, createDizzy } from './zoom.js';
import { createTray } from './tray.js';
import { createWind } from './wind.js';
import { createBigred } from './bigred.js';
import { createHats, HATS } from './hats.js';
import { createGullking } from './gullking.js';
import { createKartopu } from './kartopu.js';
export { HATS };

export async function createCreatures({ scene, trip, world, quality = 'high' }) {
  const group = new THREE.Group(); group.name = 'creatures'; scene.add(group);
  const env = { scene, group, trip, world, quality, lo: quality === 'low', hi: quality === 'high' || quality === 'ultra' }, tick = () => new Promise(r => setTimeout(r, 0));
  const burst = env.burst = createBurst(env); await tick();
  const vacuum = createVacuum(env); await tick();
  const gulls = createGulls(env); await tick();
  const dot = createDot(env), sardine = createSardine(env), scent = createScent(env), lamps = createLamps(env);
  const sprites = env.sprites = createSprites(env), trail = createTrail(env), gold = createGold(env), bowl = createBowl(env), pigeon = createPigeon(env), box = createBox(env), cuke = createCuke(env), strip = createStrip(env), zoom = createZoom(env), dizzy = createDizzy(env), tray = createTray(env), wind = createWind(env), hats = createHats(env), bigred = createBigred(env);   // these build nothing until the first add
  const all = [vacuum, gulls, dot, sardine, scent, lamps, trail, gold, bowl, pigeon, box, cuke, strip, zoom, dizzy, tray, wind, bigred, burst];
  const gullking = createGullking(env), kartopu = createKartopu(env); all.push(gullking, kartopu);   // the bosses: built on their own levels only
  return {
    env, add(a) { all.push(a); return a; },   // the creatures of js/play/acts: { active, update(dt, time, { cat, trip, camera }) }, built in create()
    gullking, kartopu,
    group, vacuum, gulls, dot, sardine, scent, lamps, burst, trail, gold, bowl, pigeon, box, cuke, strip, zoom, dizzy, tray, wind, hats, HATS, bigred,
    update(dt, time, ctx) { dt = Math.min(.05, Math.max(0, dt || 0)); GU.uT.value += dt; if (ctx.camera) GU.uCam.value.copy(ctx.camera.position); sprites.begin(); for (const a of all) if (a.active) a.update(dt, time, ctx); sprites.end(); },
    // optional: compile every shader up front so the first appearance has no hitch
    async warm(renderer, camera) {
      sprites.begin(); sprites.put(new THREE.Vector3(0, -99, 0), .001, 0, 0, 0, .01); sprites.end();
      if (world?.level?.id === 'bigred') bigred.build();
      if (world?.level?.id === 'harbour') gullking.build(); if (world?.level?.id === 'snow') kartopu.build();
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), old = renderer.getRenderTarget(); renderer.setRenderTarget(rt);
      const done = renderer.compileAsync(group, camera || new THREE.PerspectiveCamera(), scene); renderer.setRenderTarget(old); await done.catch(() => { });
      // compileAsync leaves out the shadow shaders: draw one tiny frame with everything switched on, then put it all back
      const was = []; group.traverse(o => { was.push(o, o.visible); o.visible = true; }); const sm = renderer.shadowMap, cur = renderer.getRenderTarget();
      try { sm.needsUpdate = true; renderer.setRenderTarget(rt); renderer.render(scene, camera || new THREE.PerspectiveCamera()); } catch { } finally { renderer.setRenderTarget(cur); for (let i = 0; i < was.length; i += 2) was[i].visible = was[i + 1]; sm.needsUpdate = true; rt.dispose(); }
    },
  };
}
