// Racing somebody else: up to three cats of light at once, each in the colour of its own coat, along the line that came in their code. Your own ghost stays if there is room.
import { decode } from './ghostcode.js';
import { Track } from './track.js';
// each coat as light: the colour of the body, the colour of the rim
const LIGHT = { pamuk: [[.95, .85, 1], [1, 1, 1]], boncuk: [[.55, 1, .78], [.95, 1, .95]], duman: [[.42, .55, 1], [.85, .92, 1]], zeytin: [[.62, .95, .25], [1, 1, .6]], aslan: [[1, .55, .18], [1, .85, .5]], ipek: [[.30, .65, 1], [.95, .92, .8]], lokum: [[1, .38, .62], [1, .85, .88]], sultan: [[.80, .82, 1], [1, .98, .92]], komur: [[1, .48, .10], [1, .75, .4]], huysuz: [[.85, .75, .30], [1, .92, .6]], benek: [[1, .78, .20], [1, .93, .6]], lale: [[1, .45, .35], [1, .95, .9]] };
export function createRace({ mk, coats, G, world, play, own, light }) {
  let L = []; const spare = [];
  // the same roofs? A code can say anything, so the ends of its line have to be where the level has them
  const fits = r => { const T = r.track, a = T.pos(0), s = world.spawn.pos, g = world.goal; if (a.distanceTo(s) > 5) return false; if (r.endless) return true; return !g || T.pos(T.len).distanceTo(g.pos) < (g.radius || 1) + 5 && r.t > (play.track?.len || 0) * .55; };
  const R = {
    get on() { return L.length > 0; }, get list() { return L; }, get who() { return L.length ? L[0].name + ' ' : ''; }, max: () => light() || G.eco ? 1 : 3,
    // runs: [{ name, cat, t, m, code } or { name, cat, t, house: true }]; returns how many can race here
    set(runs) { R.stop(); L = []; for (const e of runs.slice(0, R.max())) { try { const d = e.house ? null : decode(e.code), track = e.house ? play.track : d && new Track({ ...d.track, marks: {} }); if (!track) continue; const o = { name: e.name, cat: e.cat, t: e.t, m: e.m || 0, endless: !!e.endless, track, rate: e.house ? track.len / e.t : 1, mine: !!e.mine }; if (e.house || fits(o)) L.push(o); } catch { } } L.sort((a, b) => a.endless ? b.m - a.m : a.t - b.t); return L.length; },
    start() { R.stop(); L.forEach((o, i) => { const g = spare[i] ||= mk(); if (g.cat && g.cat !== o.cat) { g.drop(); spare[i] = mk(); } const q = o.g = spare[i]; q.cat = o.cat; q.setCoat(coats.find(c => c.id === o.cat) || coats[0]); q.tint(...(LIGHT[o.cat] || LIGHT.pamuk)); q.track(o.track, o.rate); q.start(); o.run = true; }); if (L.length >= R.max()) own.stop(); },
    stop() { for (const o of L) { o.g?.stop(); o.run = false; } },
    update(dt, cat, time) { let k = 0; const max = R.max(); for (const o of L) { if (!o.run) continue; if (++k > max) { o.g.stop(); o.run = false; continue; } o.g.update(dt, G.t, cat, time); } },
    // when did the first of them come past here? null: nobody is racing, or this one never got so far
    split(p) { const o = L[0]; if (!o || !o.g) return null; return o.g.near(p) < 6 ? o.g.when(p) : 0; },
    warm(b) { if (b) { R.start(); for (const o of L) o.g.U.uK.value = .001; } else R.stop(); },
  };
  return R;
}
