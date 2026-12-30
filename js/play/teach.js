// The first minute: run, jump, climb, trick, zoomies. One small line at a time, at the spot where the roofs ask for it; it goes the moment the cat has really done it. Whoever already can is not told.
//   const T = createTeach({ store, isTouch, player, play, world, audio, mine, again })     T.begin(on) at the start of a run     T.update(dt, { I, quiet }) every frame: the line to show, or null when it has nothing to say
//   T.on, T.at (id of the lesson on screen), T.done, T.finished, T.dev ('keys' | 'touch' | 'pad'), T.key(k) the name of a key on whatever the player is holding
import * as THREE from 'three';
const KEY = 'lessons', IDS = ['run', 'jump', 'climb', 'trick', 'zoom'], TICK = '<svg class="tick" viewBox="0 0 32 32" aria-label="Done"><path d="M5 17l8 8L27 7"/></svg>';
const PAD = { xb: { Space: 'A', E: 'Y', F: 'X', C: 'B', Shift: 'RT', R: 'View', N: 'D-pad down', Q: 'D-pad up' }, ps: { Space: 'Cross', E: 'Triangle', F: 'Square', C: 'Circle', Shift: 'R2', R: 'Share', N: 'D-pad down', Q: 'D-pad up' } }, STICK = { 'W A S D': 'Left stick', W: 'Push forward', S: 'Pull back', A: 'Left', D: 'Right' };

export function createTeach({ store, isTouch, player, play, world, audio, mine = false, again = false, el = document }) {
  const $ = id => el.getElementById(id), track = play.track, T = { on: false, mine, at: '', done: {}, finished: false, dev: isTouch ? 'touch' : 'keys', ps: false }, hops = world.course?.hops || [], hop = n => hops.find(h => h.name === n), kb = s => `<kbd>${s}</kbd>`, tap = s => `<i>${s}</i>`;
  T.key = k => T.dev === 'pad' ? STICK[k] || PAD[T.ps ? 'ps' : 'xb'][k] || k : k;
  // ---------- what the player is holding: the last thing that was touched
  let down = false; const hold = d => { if (d !== T.dev) { T.dev = d; T.at && (line = say(T.at)); } }; addEventListener('keydown', e => { if (!isTouch && !e.repeat && e.isTrusted) hold('keys'); }); if (isTouch) addEventListener('touchstart', () => hold('touch'), { passive: true });
  const pads = () => { const g = navigator.getGamepads?.(); if (!g) return; for (const p of g) { if (!p?.connected) continue; let n = 0; for (const b of p.buttons) if (b.pressed) n++; const d = !!p.buttons[13]?.pressed; if (d && !down) dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyN' })); down = d; if (n || !T.pad || Math.abs(p.axes[0]) + Math.abs(p.axes[1]) > .5) { T.ps = /sony|dualsense|dualshock|054c|playstation/i.test(p.id); T.pad = true; hold('pad'); } return; } };

  // ---------- the lessons. here: is this the place?   did: has it really happened?
  const st = { moved: 0, zoom: 0, low: 0, wall: false, bail: false, jumped: false }, dist = p => Math.hypot(p.x - player.P.x, p.z - player.P.z), near = (n, r, back = 1) => { const h = hop(n); if (!h) return false; const d = dist(h.a); return d < r && Math.abs(h.a.y - player.P.y) < 1.6; }, past = n => { const h = hop(n); return !!h && track && track.marks[n] !== undefined && play.S.t > track.start(n); };
  // room to run: the recorded cat stays on its feet for the next second or so, on the level
  const open = () => { if (!track || !play.S.near || player.mode !== 'ground') return false; const t = play.S.t; for (let k = .15; k < 1.1; k += .15) if (track.mode(Math.min(track.len, t + k)) !== 'ground') return false; return track.pos(Math.min(track.len, t + 1.1), _a).distanceTo(player.P) > 5; };
  const gaps = hops.filter(h => /^(hop|run|jump|sprint)$/.test(h.kind)), L = {
    run: { here: () => true, did: () => st.moved > 1.6, keys: () => `${kb(T.key('W A S D'))} run. The mouse looks around`, pad: () => `${kb('Left stick')} run. The right one looks around`, touch: () => `Put your ${tap('left thumb')} down and drag to run` },
    jump: { here: () => gaps.some(h => near(h.name, 4.4) && _a.copy(h.b).sub(player.P).dot(player.F()) > 0), did: () => st.jumped, keys: () => `${kb(T.key('Space'))} jump`, touch: () => `${tap('Jump')} with your right thumb` },
    climb: { here: () => near('AC 1', 5.2) || near('AC right 1', 4.2), did: () => st.wall, keys: () => `Run at the wall. ${kb(T.key('Space'))} claw higher`, touch: () => `Run at the wall. ${tap('Jump')}: claw higher` },
    trick: { here: () => past('over the lip') && player.P.y > 25.5 || past('to the loft'), did: () => st.trick, keys: () => st.bail ? `Too late for that one. ${kb(T.key('E'))} at the top of the jump` : `${kb(T.key('Space'))}, then ${kb(T.key('E'))} in the air: show off`, touch: () => st.bail ? `Too late for that one. ${tap('Trick')} at the top of the jump` : `${tap('Jump')}, then ${tap('Trick')} in the air: show off` },
    zoom: { here: () => T.done.trick && player.zoom > .25 && open(), did: () => st.zoom > .3, keys: () => `Tap ${kb(T.key('Shift'))}: zoomies. Faster, and points count double`, touch: () => `Tap ${tap('Zoom')}: zoomies. Faster, and points count double` } };
  const say = id => (L[id][T.dev] || L[id].keys)(), save = () => { store.set(KEY, { ...T.done, all: T.finished ? 1 : 0 }); }, BTN = { jump: 'tJump', climb: 'tJump', trick: 'tStand', zoom: 'tZoom' };
  let line = '', tick = 0, late = 0, age = 0, air0 = 0;
  const ask = id => { if (!isTouch) return; for (const b of new Set(Object.values(BTN))) $(b)?.classList.toggle('ask', !!id && BTN[id] === b); };
  const show = id => { if (T.at === id) return; T.at = id; age = 0; line = id ? say(id) : ''; ask(id); };
  const learn = id => { if (T.done[id]) return; T.done[id] = 1; const seen = T.at === id && age > .25; if (id === 'trick' && seen) player.zoom = Math.max(player.zoom, .7); if (T.at === id) show(''); if (seen) { tick = 1; audio.play('chirp', { vol: .55 }); audio.play('perfect', { vol: .45, rate: 1 + .09 * IDS.indexOf(id) }); } T.finished = IDS.every(i => T.done[i]); save(); };

  // ---------- heard from the body itself
  const also = (k, f) => { const a = player.ev[k]; player.ev[k] = (...x) => { a?.(...x); if (T.on) f(...x); }; };
  also('jump', k => { if (k > .6 && (player.I?.jumpHit || st.space > 0)) st.jumped = true; }); also('trick', (k, n, end) => { if (end && !/^(spring|wheel)$/.test(k)) st.trick = true; }); also('bail', () => { if (T.at === 'trick') { st.bail = true; line = say('trick'); } });

  // first visit, or asked for from the menu. One who gave up half way goes on where they were
  T.begin = on => { const s = store.get(KEY, {}) || {}; if (T.replay) { T.done = {}; T.finished = false; T.replay = false; save(); } else if (!T.on) { T.done = {}; for (const i of IDS) if (s[i]) T.done[i] = 1; T.finished = !!s.all || IDS.every(i => T.done[i]); } T.on = mine && on && !T.finished; Object.assign(st, { moved: 0, zoom: 0, low: 0, wall: false, bail: false, jumped: false, trick: false, space: 0 }); tick = 0; T.at = ''; line = ''; ask(''); };
  if (again) T.replay = true; Object.defineProperty(T, 'busy', { get: () => T.on || !!T.replay });
  T.stop = () => { T.on = false; T.at = ''; tick = 0; ask(''); }; T.known = () => { const s = store.get(KEY, {}) || {}; return !!s.all || IDS.some(i => s[i]); };
  T.update = (dt, { I, quiet }) => { pads(); if (!T.on) return null; const wl = Math.hypot(I.mx, I.my), m = player.mode; if (wl > .3 && m !== 'sled') st.moved += player.v.length() * dt; st.space = I.jumpHit ? .7 : Math.max(0, (st.space || 0) - dt); if (I.jump) st.space = Math.max(st.space, .1); if (player.boosting) st.zoom += dt;
    if (m === 'climb' || m === 'mantle') { if (!st.up) { st.up = true; air0 = player.P.y; } if (player.P.y > air0 + .75) st.wall = true; } else if (m === 'ground') { if (st.up && player.P.y > air0 + .75) st.wall = true; st.up = false; }
    for (const i of IDS) if (!T.done[i] && L[i].did()) learn(i);
    if (tick > 0) { if (!quiet) { tick -= dt / .85; return TICK; } if ((late += dt) > 1.6) tick = 0; } else late = 0; // the name of the trick goes first, then the tick
   
    if (T.finished) { T.on = false; ask(''); return null; } if (quiet) { ask(''); return ''; } ask(T.at);
    // the place where the player is now decides; a lesson on screen stays until it is done or a later one is needed more
    age += dt; let want = ''; if (!T.done.run) want = 'run'; else for (const i of IDS) if (!T.done[i] && L[i].here()) want = i; if (want && want !== T.at && (!T.at || age > 1.2)) show(want); else if (T.at && !want && age > 9) show(''); if (T.at) $('note')?.classList.remove('show');
    return T.at ? line : null; };
  return T;
}
const _a = new THREE.Vector3();
