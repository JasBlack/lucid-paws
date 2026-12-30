// The challenge of the week: one level (or a map of Endless Roofs), one or two twists, three targets. Worked out from the date alone, so everyone in the world gets the same without a server.
// A week runs from Monday 00:00 to Monday 00:00 UTC (ISO weeks). Weeks are counted from Monday 5 January 1970.
import { TWISTS } from './extras.js';
const WEEK = 7 * 864e5, T0 = 4 * 864e5, mix = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return (n ^ n >>> 15) >>> 0; };
// the table: written out here on purpose, so a new level elsewhere does not move the weeks. To add one, append it and start using it from a week in the future
const PLACES = ['golden', 'domes', 'market', 'tower', 'harbour', 'night', 'snow', 'tram', 'balloons', 'dream', 'bigred', 'endless'];
const TWIST = ['moon', 'zoom', 'mirror', 'one', 'nip', 'fast'], PAIRS = { moon: ['mirror', 'nip', 'fast'], zoom: ['mirror', 'moon', 'nip'], mirror: ['moon', 'zoom', 'fast'], one: ['moon', 'zoom', 'nip'], nip: ['mirror', 'moon', 'zoom'], fast: ['moon', 'nip', 'mirror'] };
// each round of the table goes through everything once, in a new order, and never starts with what the last one ended with
const shuffled = (list, round, salt) => { const go = r => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = mix(r * 131 + i * 17 + salt) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }, a = go(round), b = go(round - 1); if (a[0] === b[b.length - 1]) [a[0], a[1]] = [a[1], a[0]]; return a; };
// two levels are closed now. Their turns go to others, so every other week stays what it was: the first of a shuffled row that is not next door (closed ones count as whatever they become)
const CLOSED = ['tower', 'night'], placeOf = (n, deep = 0) => { const p = from(PLACES, n, 11); if (!CLOSED.includes(p)) return p; const near = [n - 2, n - 1, n + 1, n + 2].map(k => { const q = from(PLACES, k, 11); return CLOSED.includes(q) ? k < n && deep < 3 ? placeOf(k, deep + 1) : '' : q; }); return shuffled(PLACES.filter(q => !CLOSED.includes(q) && q !== 'endless'), n, 29).find(q => !near.includes(q)); };
const from = (list, n, salt) => shuffled(list, Math.floor(n / list.length), salt)[n % list.length];

export const weekNow = (t = Date.now()) => Math.floor((t - T0) / WEEK), weekStart = n => T0 + n * WEEK, weekEnd = n => weekStart(n + 1);
// the number on a calendar: the week that holds Thursday decides the year
export function isoWeek(n) { const th = new Date(weekStart(n) + 3 * 864e5), y = th.getUTCFullYear(); return { year: y, week: 1 + Math.floor((th - Date.UTC(y, 0, 1)) / WEEK) }; }
export const MEDALS = ['', 'Bronze', 'Silver', 'Gold'];

// levels: LEVELS from world/levels.js (names and star times)
export function weekOf(n, levels) {
  const level = placeOf(n), endless = level === 'endless', L = levels.find(l => l.id === level); let a = from(TWIST, n, 503); if (endless && a === 'one') a = ['zoom', 'fast', 'nip'].find(t => t !== from(TWIST, n - 1, 503) && t !== from(TWIST, n + 1, 503));          // lives do not count on Endless Roofs
  const also = n % 5 === 1 || n % 5 === 3 ? PAIRS[a][mix(n * 3 + 9) % 3] : '', tw = [a, also].filter(Boolean).map(id => TWISTS.find(t => t.id === id)), k = tw.reduce((p, t) => p * t.k, 1), map = endless ? mix(n * 5 + 1) % 7 : 0;
  // three targets: seconds, or metres on Endless Roofs. Bronze asks you to finish with some dignity, gold for a very good run
  const T = L?.medals?.time || 90, far = m => Math.round(m * (a === 'mirror' || also === 'mirror' ? .8 : 1) * (tw.some(t => t.id === 'zoom' || t.id === 'moon') ? 1.2 : 1) / 10) * 10, goals = endless ? [150, 300, 500].map(far) : [1.55, 1.2, .97].map(x => Math.round(T * k * x));
  return { n, level, name: endless ? 'Endless Roofs' : L?.name || level, map, endless, twists: tw, twist: { id: a, also, name: tw.map(t => t.name).join(' + '), how: tw.map(t => t.how).join('. '), k }, goals, ...isoWeek(n) };
}
// 0 nothing, 1 bronze, 2 silver, 3 gold
export const medalOf = (W, v) => !(v > 0) ? 0 : W.goals.filter(g => W.endless ? v >= g : v <= g).length;
export const left = (n, t = Date.now()) => { const s = Math.max(0, weekEnd(n) - t) / 6e4, d = Math.floor(s / 1440), h = Math.floor(s / 60) % 24, m = Math.floor(s) % 60; return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`; };
