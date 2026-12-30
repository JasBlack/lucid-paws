// One thing each cat does that the others do not. Everything here is a bonus: no level needs it, and Pamuk runs, jumps and climbs exactly as he always did.
// The numbers sit on the cat's stat (stat.perk), so js/player.js reads them where they matter and does nothing when they are missing.
import * as THREE from 'three';
import { ALL_CATS } from '../cat.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
export const PERKS = {
  pamuk: { id: 'cool', chain: 5.2, name: 'Cool head', line: 'Style chains wait for him, half as long again.' },
  boncuk: { id: 'climb', ups: 4, name: 'Long arms', line: 'Claws up walls twice as far. Keep tapping Jump.' },
  duman: { id: 'cushion', cushion: 1, name: 'Cushion drop', line: 'Heavy landings scatter things. Hold Jump to bounce.' },
  zeytin: { id: 'zoom', zoom: 7, name: 'Long zoomies', line: 'One full zoom bar lasts much longer.' },
  aslan: { id: 'glide', glide: .24, name: 'Flying carpet', line: 'Hold Jump while falling to glide on all that fur.' },
  ipek: { id: 'hop', hop: 3.5, name: 'Second thoughts', line: 'Jumps once more in mid-air.' },
  lokum: { id: 'kicks', kicks: 1, name: 'Wall pinball', line: 'Kicks off walls harder, again and again.' },
  sultan: { id: 'saved', saved: 1, name: 'Nine and a half lives', line: 'One free rescue between checkpoints.' },
  komur: { id: 'shadow', shadow: 2, name: 'Seen too late', line: 'Vacuums and gulls are slow to notice him.' },
  huysuz: { id: 'thick', thick: 1, name: 'Thick skin', line: 'Belly flops and bumps do not break his style chain.' },
  benek: { id: 'dash', dash: 1, name: 'Flying start', line: 'Full speed from the first step.' },
  lale: { id: 'luck', luck: 5, name: 'Lucky cat', line: 'Every fifth sardine pays extra.' },
};
for (const c of ALL_CATS) if (c.stat) c.stat.perk = PERKS[c.id];

export function createAbilities({ player, col, audio, C, play, G, props, toast, snapCam }) {
  const B = C.burst, blue = 0x2f6bff, pink = 0xff4f93, lemon = 0xeaff3b, turq = 0x1fd6d2, safe = V(), last = V(); let safeYaw = 0, hasSafe = false, used = -1, kick = 0, kicks = 0, puffT = 0, slam = 0, cool = 0, gliding = false, t = 0, ate = 0, seen = 0, still = 0;
  const perk = () => player.stat.perk || PERKS.pamuk, feet = () => last.copy(player.P).addScaledVector(UP, .05);
  // heard from the body: after the handlers of main.js, so nothing there changes
  const after = (k, f) => { const a = player.ev[k]; player.ev[k] = (...x) => { a?.(...x); f(...x); }; };
  after('perk', k => { if (k === 'hop') { B.ring(feet(), pink, .8); B.puffs(last, 5, { color: 0xffffff, size: .09, speed: .9, up: .1, life: .45, a: .6 }); audio.play('swing', { vol: .5, rate: 1.5 }); } });
  after('jump', () => { if (perk().kicks && (player.mode === 'climb' || player.climbCd > .27)) { kicks = t - kick < 2 ? kicks + 1 : 1; kick = t; B.ring(feet(), lemon, .6 + .1 * Math.min(4, kicks)); B.sparks(last, 8, lemon, .8); audio.play('box_fire', { vol: .3, rate: 1.5 + .12 * Math.min(5, kicks) }); if (kicks > 1) play.say?.('Wall pinball', 60 + 20 * Math.min(5, kicks), 'kick' + Math.min(5, kicks)); } });
  after('scramble', left => { if (perk().ups && left < 2) { B.sparks(feet(), 6, turq, .5); audio.play('chirp', { vol: .3, rate: 1.1 + .15 * (2 - left) }); } });
  for (const k of ['bail', 'bump']) { const a = player.ev[k]; player.ev[k] = (...x) => { if (!perk().thick) return a?.(...x); const F = play.flow, drop = F.drop, z = player.zoom, m = F.mult; F.drop = () => F.keep(9); try { a?.(...x); } finally { F.drop = drop; } player.zoom = z; if (m) { B.ring(feet(), lemon, .8); audio.play('chirp', { vol: .3, rate: .6 }); } }; }   // too grumpy to be embarrassed
  after('land', v => { if (perk().cushion && v > 4.9 && player.mode === 'ground') slam = v; });
  const shove = v => { const R = 2.4, p = V(), d = V(); for (const b of props?.b || []) { d.copy(b.x).sub(player.P); const l = d.length(); if (l > R || Math.abs(d.y) > 1) continue; d.y = 0; if (d.lengthSq() < .001) d.set(1, 0, 0); d.normalize().multiplyScalar(.75).setY(.65); const k = (1 - l / R * .6) * Math.min(3.2, v * .42) / b.im; props.impulse(b, d.multiplyScalar(k), p.set(0, .02, 0)); } };
  return {
    perk, PERKS,
    // a fall that did not happen: back on the last good spot, once between two checkpoints
    save(msg) { if (!perk().saved || msg || !hasSafe || used === G.cp || G.dare?.twist?.id === 'one' || G.lives <= 0) return false; used = G.cp; player.spawn(safe.clone(), safeYaw); player.locked = .25; snapCam(); B.puffs(V().copy(safe).addScaledVector(UP, .2), 12, { color: 0xffffff, size: .16, speed: 1.2, up: .5, life: .8, a: .6 }); B.ring(safe, lemon, 1.4); B.sparks(V().copy(safe).addScaledVector(UP, .3), 16, lemon, 1); audio.play('unlock', { vol: .5 }); toast('That did not happen', 'One free rescue until the next checkpoint'); return true; },
    reset(all) { slam = 0; if (all) { ate = seen = 0; used = -1; hasSafe = false; } },
    update(dt) { t += dt; const K = perk(), P = player; play.flow.max = K.chain || 3.4; if (!G.on) return;
      // where he would like to be put back: standing still or running, on something firm with floor all round
      if (K.saved && P.mode === 'ground' && !P.ride && !P.onTrip && P.N.y > .92 && !P.flop) { let ok = true; for (const [x, z] of [[.42, 0], [-.42, 0], [0, .42], [0, -.42]]) { const h = col.ray(last.set(P.P.x + x, P.P.y + .25, P.P.z + z), V(0, -1, 0), .5); if (!h || h.mv || h.normal.y < .8) { ok = false; break; } } if (ok) { safe.copy(P.P); safeYaw = P.yaw; hasSafe = true; } }
      if (slam) { const v = slam; slam = 0; shove(v); B.ring(feet(), blue, .9 + v * .16); B.puffs(last, 12, { color: 0xdfe6f4, size: .15, speed: 1.6, up: .25, life: .7, a: .5 }); audio.play('land', { vol: .9, rate: .62, surf: 4 }); if (P.I?.jump && P.mode === 'ground') { P.bop(Math.min(1.7, .35 + v * .16)); P.hold = 0; audio.play('bounce', { vol: .7, rate: .8 }); play.say?.('Cushion bounce', 90, 'cushion'); } }
      if (K.glide) { const on = P.mode === 'air' && P.star > .5 && P.v.y < 0 && P.lift <= 0; if (on && !gliding) audio.play('swing', { vol: .35, rate: .7 }); gliding = on; if (on && (puffT -= dt) <= 0) { puffT = .11; B.puffs(feet(), 1, { color: 0xffffff, size: .10, speed: .3, up: .1, life: .5, a: .45 }); } }
      if (K.dash) { const I = P.I, go = I && I.wish.length() > .5 && P.mode === 'ground' && !P.flop && !(P.locked > 0) && !P.low && !P.charging && !P.eat && !(P.upright > 0) && !P.wantUp; if (go && P.speed > .15) { const top = I.sprint ? 5.2 : 2.4; if (still > .3) { B.puffs(feet(), 5, { color: 0xffffff, size: .10, speed: 1.1, up: .15, life: .45, a: .5 }); audio.play('swing', { vol: .25, rate: 1.6 }); } still = 0; if (P.speed < top) P.speed = Math.min(top, P.speed + 15 * dt); } else still = P.speed < .3 ? still + dt : 0; }
      if (K.luck) { if (G.fish > seen) { const was = ate; ate += G.fish - seen; if (Math.floor(ate / K.luck) > Math.floor(was / K.luck)) { play.say?.('Lucky sardine', 120, 'luck' + ate); B.ring(feet(), pink, .8); B.sparks(last, 10, lemon, .8); audio.play('chirp', { vol: .4, rate: 1.4 }); } } seen = G.fish; }
      if (K.zoom && P.boosting && (puffT -= dt) <= 0) { puffT = .10; B.sparks(feet(), 2, turq, .5); }
      if (K.chain) { const m = play.flow.mult; if (m >= 4 && cool < 4) { B.ring(feet(), turq, .7); audio.play('chirp', { vol: .35, rate: .8 }); } cool = m; } },
  };
}
