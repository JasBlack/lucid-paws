// The trick book. What E does in the air, off a wall, off a bar and at a full run.
//   way: how it is asked for ('' nothing held, 'fwd', 'back', 'side', and 'wall', 'run', 'bar', 'ground' for where the cat is). Every press takes the next one of its row that still fits in the air that is left.
//   dur: seconds for one go   pts: worth   turn(k, side, q): how the body is turned at k (0..1) of it, in its own frame: x = head over heels (minus is forwards), y = flat spin, z = roll   pose(k): the shape the body makes
import * as THREE from 'three';
const T2 = Math.PI * 2, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), W = new THREE.Vector3(), _r = new THREE.Quaternion();
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x, ss = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); }, bump = (k, a, b, c, d) => ss(a, b, k) * (1 - ss(c, d, k)), up = k => Math.sin(Math.PI * k);
// quick off the mark, soft at the end
export const ease = (k, w = .55) => k + (k * k * (3 - 2 * k) - k) * w;
// hangs: most of the turn first, a long look round while upside down, then home
const hang = (k, a, b) => .5 * ss(0, a, k) + .04 * (sat((k - a) / (b - a)) - .5) * bump(k, a, a + .08, b - .08, b) + .5 * ss(b, 1, k);
const rx = (q, a) => q.multiply(_r.setFromAxisAngle(X, a)), ry = (q, a) => q.multiply(_r.setFromAxisAngle(Y, a)), rz = (q, a) => q.multiply(_r.setFromAxisAngle(Z, a));

export const TRICKS = [
  // nothing held: where a cat's own ideas come from
  { id: 'roll', way: '', name: 'Barrel roll', dur: .38, pts: 140, turn: (k, s, q) => rz(q, T2 * ease(k) * s), pose: k => ({ tuck: up(k) * .85 }) },
  { id: 'loaf', way: '', name: 'Flying loaf', dur: .50, pts: 160, turn: (k, s, q) => ry(q, T2 * ease(k, .7) * s), pose: k => ({ loaf: bump(k, 0, .2, .8, 1) }) },
  { id: 'super', way: '', name: 'Supercat', dur: .56, pts: 180, turn: (k, s, q) => rz(rx(q, -.16 * up(k)), T2 * ss(.34, .96, k) * s), pose: k => ({ pounce: bump(k, 0, .16, .82, 1) }) },
  { id: 'chase', way: '', name: 'Tail chaser', dur: .58, pts: 200, turn: (k, s, q) => ry(q, 2 * T2 * ease(k, .8) * s), pose: (k, s) => ({ curl: bump(k, 0, .22, .74, .98) * s, tuck: .22 * up(k) }) },
  { id: 'belly', way: '', name: 'Belly rub', dur: .64, pts: 210, turn: (k, s, q) => rz(q, T2 * hang(k, .30, .70) * s), pose: k => ({ limp: bump(k, .08, .28, .72, .94) }) },
  { id: 'pirouette', way: '', name: 'Purrouette', dur: .62, pts: 220, turn: (k, s, q) => rz(rx(q, 1.42 * bump(k, 0, .24, .76, 1)), 2 * T2 * ss(.06, .94, k) * s), pose: k => ({ pounce: bump(k, .04, .22, .74, .96) }) },
  // forwards: the way most jumps go
  { id: 'front', way: 'fwd', name: 'Front flip', dur: .47, pts: 170, turn: (k, s, q) => rx(q, -T2 * ease(k)), pose: k => ({ tuck: up(k) * .85 }) },
  { id: 'cork', way: 'fwd', name: 'Corkscrew', dur: .56, pts: 240, turn: (k, s, q) => rz(rx(q, -T2 * ease(k)), T2 * ss(.12, .88, k) * s), pose: k => ({ tuck: up(k) * .5, pounce: .3 * up(k) }) },
  { id: 'swan', way: 'fwd', name: 'Swan dive', dur: .60, pts: 230, turn: (k, s, q) => rx(q, -T2 * (.20 * ss(0, .42, k) + .80 * ss(.36, 1, k))), pose: k => ({ star: .55 * bump(k, 0, .14, .34, .48), pounce: .6 * bump(k, 0, .14, .34, .50), tuck: .9 * bump(k, .42, .60, .82, 1), chin: .8 * bump(k, 0, .12, .30, .44) }) },
  { id: 'furball', way: 'fwd', name: 'Furball', dur: .66, pts: 320, turn: (k, s, q) => rx(q, -2 * T2 * ease(k, .5)), pose: k => ({ tuck: .94 * bump(k, 0, .14, .84, 1) }) },
  // backwards
  { id: 'back', way: 'back', name: 'Backflip', dur: .52, pts: 220, turn: (k, s, q) => rx(q, T2 * ease(k)), pose: k => ({ tuck: up(k) * .85 }) },
  { id: 'squirrel', way: 'back', name: 'Flying squirrel', dur: .58, pts: 250, turn: (k, s, q) => rx(q, T2 * ease(k, .3)), pose: k => ({ star: bump(k, 0, .2, .74, 1) }) },
  { id: 'moon', way: 'back', name: 'Moonsault', dur: .62, pts: 290, turn: (k, s, q) => rz(rx(q, T2 * ease(k, .4)), T2 * ss(.18, .82, k) * s), pose: k => ({ pounce: .85 * bump(k, 0, .2, .7, 1) }) },
  // to the side
  { id: 'heli', way: 'side', name: 'Helicat', dur: .44, pts: 180, turn: (k, s, q) => ry(q, T2 * ease(k) * s), pose: k => ({ star: .8 * bump(k, 0, .2, .8, 1) }) },
  { id: 'aerial', way: 'side', name: 'No-paws cartwheel', dur: .54, pts: 220, turn: (k, s, q) => ry(rz(q, T2 * ease(k, .4) * s), 1.45 * bump(k, 0, .28, .72, 1) * s), pose: k => ({ star: .75 * bump(k, 0, .22, .78, 1) }) },
  { id: 'butterfly', way: 'side', name: 'Butterfly twist', dur: .58, pts: 260, turn: (k, s, q) => q.multiply(_r.setFromAxisAngle(W.set(0, .62, .78), T2 * ease(k, .5) * s)), pose: k => ({ star: .5 * bump(k, 0, .2, .78, 1), pounce: .4 * up(k) }) },
  // E on a wall, along a wall and on a bar: lets go and shows off in one press
  { id: 'wallflip', way: 'wall', name: 'Wall flip', dur: .54, pts: 300, turn: (k, s, q) => rx(q, T2 * ease(k, .35)), pose: k => ({ pounce: .7 * bump(k, 0, .12, .22, .40), tuck: .85 * bump(k, .2, .45, .8, 1) }) },
  { id: 'wallspin', way: 'run', name: 'Off the wall', dur: .60, pts: 340, turn: (k, s, q) => ry(rz(q, T2 * ease(k, .35) * s), T2 * ss(.1, .9, k) * s), pose: k => ({ star: .6 * bump(k, 0, .18, .4, .6), tuck: .75 * bump(k, .4, .6, .8, 1) }) },
  { id: 'flyaway', way: 'bar', name: 'Flyaway', dur: .62, pts: 320, turn: (k, s, q) => rz(rx(q, T2 * ease(k, .3)), T2 * ss(.3, .9, k) * s), pose: k => ({ pounce: bump(k, 0, .15, .5, .75), tuck: .6 * bump(k, .5, .7, .85, 1) }) },
  // at a full run, paws on the floor
  { id: 'spring', way: 'ground', name: 'Paw spring', dur: .54, pts: 120, rise: .17, turn: (k, s, q) => rx(q, -T2 * ease(k, .45)), pose: k => ({ pounce: .85 * bump(k, 0, .16, .60, .84), chin: 1 * bump(k, .02, .16, .42, .62), tuck: .5 * bump(k, .55, .72, .86, 1) }) },
  { id: 'wheel', way: 'ground', name: 'Catwheel', dur: .56, pts: 130, rise: .17, turn: (k, s, q) => ry(rz(q, T2 * ease(k, .35) * s), 1.45 * bump(k, 0, .24, .76, 1) * s), pose: k => ({ star: .85 * bump(k, 0, .18, .80, 1) }) },
];
export const TRICK = Object.fromEntries(TRICKS.map(t => [t.id, t]));
const ROWS = {}; for (const t of TRICKS) (ROWS[t.way] ||= []).push(t);
const TRAY = new Set(['roll', 'loaf', 'front', 'cork', 'back', 'heli']); // what works with a tray under the bottom
// The next one of the row that fits into `left` seconds of air; when none does, the quickest one, and good luck
export function pick(way, turn, left, tray) { const R = tray ? ROWS[way].filter(t => TRAY.has(t.id)) : ROWS[way], n = turn[way] || 0; for (let i = 0; i < R.length; i++) { const t = R[(n + i) % R.length]; if (t.dur * .84 <= left) { turn[way] = (n + i + 1) % R.length; return t; } } return R.reduce((a, b) => b.dur < a.dur ? b : a); }
// how to ask for it, for the book
export const HOW = { '': 'Trick, no direction', fwd: 'Trick, running forwards', back: 'Trick, pulling back', side: 'Trick, steering sideways', wall: 'Trick while climbing', run: 'Trick on a wall run', bar: 'Trick on a swing bar', ground: 'Trick at a full run' };
// which ones this player has landed
export function createBook(store) { const got = store.get('tricks', {}); return { got, all: TRICKS.length, has: id => !!got[id], count: () => TRICKS.filter(t => got[t.id]).length, learn(id) { if (got[id] || !TRICK[id]) return false; got[id] = 1; store.set('tricks', got); return true; } }; }
