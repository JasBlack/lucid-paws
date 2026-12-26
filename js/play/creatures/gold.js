// Golden sardine to find: turns slowly like a coin in a shop window, with one crisp glint and a small warm breath of light behind it.
import * as THREE from 'three';
import { V, smooth, lerp, sat } from './lib.js';
import { sardineGeo, goldMaterial } from './sardine.js';
import { Inst, FAR } from './gad.js';
export function createGold(env) {
  const list = []; let I = null, T = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), p = V(), s = V(), b = V();
  return { list, get active() { return list.length > 0; }, clear() { list.length = 0; I && I.begin(); I && I.end(); },
    add(pos) { I ||= new Inst(env, sardineGeo(env.lo), 3, { mat: goldMaterial(env.trip), name: 'gold' }); const h = { pos: V().copy(pos), got: 0, k: 0, ph: list.length * 2.1, was: 0, set(o) { if (o.pos) h.pos.copy(o.pos); if (o.got !== undefined) h.got = sat(o.got); } }; list.push(h); return h; },
    update(dt, time, ctx) { T += dt; I.begin(); const cam = ctx.camera?.position; for (const h of list) { const g = h.got; if (g > .01 && h.was <= .01) { env.burst.sparks(h.pos, 22, 0xeaff3b, .8); env.burst.ring(h.pos, 0xeaff3b, .55); } h.was = g; if (g >= 1) continue; const d = cam ? cam.distanceTo(h.pos) : 5; if (d > 70) continue;
        const near = smooth(9, 3, d), ang = T * 1.5 + h.ph + g * g * 16, sc = 2.15 * (1 + .30 * smooth(6, 24, d)) * (1 + .5 * Math.sin(Math.min(1, g * 2) * Math.PI)) * (1 - smooth(.45, 1, g)); p.copy(h.pos); p.y += .035 * Math.sin(T * 1.9 + h.ph) + g * .7; E.set(-.32, ang, .10 * Math.sin(T * 1.3 + h.ph)); I.put(M.compose(p, Q.setFromEuler(E), s.setScalar(sc)));
        const S = env.sprites, fl = Math.pow(.5 + .5 * Math.sin(T * 1.5 * 2 + h.ph), 18), k = (1 - g); S.put(p, .34 + .022 * d, .78, 1, .05, (.30 + .22 * smooth(6, 22, d)) * k, 1, T * .25, 6, -.0 + .0);
        b.set(Math.sin(ang) * .06, .07, Math.cos(ang) * .06).multiplyScalar(1.6).add(p); S.put(b, (.10 + .030 * d) * (.55 + .45 * fl), .90, 1, .35, (fl * 2.4 + .9 * smooth(8, 20, d)) * k * smooth(.3, .8, d), 0, .3 + .2 * Math.sin(T), smooth(2, 16, d), .25); }
      I.end(); } };
}
