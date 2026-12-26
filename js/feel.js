// Weight and face: what a landing does to the dust and the camera, and what goes on in the cat's head. Looks only, nothing here touches how the cat moves.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
// how heavy a landing is: 0 below a hop, .2 from one metre up, 1 from five
export const weight = v => clamp((v - 3.2) / 6.7, 0, 1);

export function createFeel({ player, rig, play, C, snow }) {
  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1; let dip = 0, dv = 0;
  // ---- weight
  const o = { color: snow ? 0xffffff : 0xcdc6dc, size: .1, speed: 1, up: .3, life: .8, a: .2, dir: player.v.clone() }, at = player.P.clone(), also = (k, f) => { const a = player.ev[k]; player.ev[k] = (...x) => { a?.(...x); f(...x); }; };
  also('land', v => { const w = weight(v); if (w <= .02 || player.mode === 'climb' || player.mode === 'mantle') return; dv = Math.max(dv, w * 2.05 * calm); // a ring of dust pushed out along the floor
    const n = Math.round(4 + 7 * w), out = .7 + 1.9 * w, a0 = Math.random() * 6.28; o.size = .05 + .07 * w; o.speed = .25; o.up = .10 + .16 * w; o.life = .55 + .55 * w; o.a = .12 + .08 * w; // starts beside the paws, so the cat stays in clear view
    for (let i = 0; i < n; i++) { const an = a0 + i * 6.283 / n, x = Math.cos(an), z = Math.sin(an); o.dir.set(x * out + player.v.x * .10, 0, z * out + player.v.z * .10); C.burst?.puffs?.(at.copy(player.P).add({ x: x * .15, y: .03, z: z * .15 }), w > .5 ? 2 : 1, o); } });
  // ---- face
  const m = rig.mood; let smug = 0, shock = 0, wince = 0, big = 0, mult = 0, bored = 0, cock = 0, cockT = 0, next = 2;
  also('trick', (k, n = 1) => { big = n > 1 || k === 'back' || k === 'giant' ? 1 : 0; }); also('clean', v => { if (big) smug = 2.4; big = 0; }); also('bail', mild => { big = smug = 0; wince = mild ? .25 : .55; shock = mild ? .6 : 1.9; }); also('bump', () => { shock = 1.3; smug = 0; }); also('sledLand', t => { if (t > .9) smug = 1.8; });
  const near = () => { let d = 9; for (const p of play.pieces) if (p.pos && p.st === 'on' && p.type === 'vac') d = Math.min(d, p.pos.distanceTo(player.P)); return d; };
  return {
    update(dt) { const S = play.S, F = play.flow, still = player.mode === 'ground' && player.v.lengthSq() < .04;
      if (mult >= 5 && F.mult === 0 && F.total > (this.total || 0)) smug = 2.6; mult = F.mult; this.total = F.total; smug = Math.max(0, smug - dt); wince = Math.max(0, wince - dt); if (!player.flop) shock = Math.max(0, shock - dt);
      const vac = S.vac > 0 ? Math.max(ss(.2, .66, S.vac), ss(7, 2, near())) : 0, gull = S.chase > 0 && play.pieces.some(p => p.type === 'gulls' && p.st === 'on') ? .5 : 0, prey = S.prey ? ss(4.2, 1.6, S.prey.distanceTo(player.P)) : 0;
      // nothing to do: now and then something is interesting, and the head goes over to one side
      bored = still ? bored + dt : 0; if ((next -= dt) < 0) { cockT = 1 + Math.random() * 1.3; next = 3.5 + Math.random() * 4; cock = Math.random() < .5 ? -1 : 1; } cockT = Math.max(0, cockT - dt); const look = bored > .8 && !player.sit && cockT > 0 && !S.prey ? 1 : 0;
      const scare = Math.max(vac, gull, ss(.9, .5, 1.9 - shock) * .5), hunt = prey * (1 - scare), sm = smug > 0 && !player.trick && scare < .3 ? 1 : 0;
      m.scare = damp(m.scare, scare, scare > m.scare ? 9 : 2.2, dt); m.hunt = damp(m.hunt, hunt, hunt > m.hunt ? 8 : 3, dt); m.smug = damp(m.smug, sm, sm ? 5 : 3, dt); m.shock = damp(m.shock, shock > 0 && !wince ? Math.min(1, shock) : 0, shock > 0 ? 16 : 5, dt); m.wince = damp(m.wince, wince > 0 ? 1 : 0, wince > 0 ? 28 : 12, dt); m.curious = damp(m.curious, look, 5, dt); m.cock = damp(m.cock, look * cock, 5, dt); },
    // a small nod of the camera, straight down and back
    camera(cam, dt) { if (!dip && !dv) return; const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { dv += (-dip * 140 - dv * 14.7) * h; dip += dv * h; } if (Math.abs(dip) < 2e-4 && Math.abs(dv) < 2e-3) dip = dv = 0; cam.position.y -= clamp(dip, -.02, .095); },
    get dip() { return dip; } };
}
