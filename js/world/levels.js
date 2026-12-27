// The levels, in playing order: every one looks as different as possible from its neighbours. Codes and weeks have their own fixed lists (duel.js, ghostcode.js, weekly.js)
// Each file in ./levels/ exports one description that js/world.js assembles; only the chosen one is loaded.
import { withRoutes } from './routes.js'; // the side roads: a secret and a short cut per level
import { solid } from './landmarks.js';
const withLandmark = (id, v) => { if (v.marked) return v; const build = v.build; v.build = function (...a) { return solid(build.apply(this, a), id); }; v.marked = true; return v; };
export const LEVELS = [
  { id: 'golden', help: 1, medals: { time: 90, flow: 5500 }, line: 'Someone took your dinner. Chase it across the painted houses of Balat.', name: 'Painted Roofs', load: () => import('./levels/golden.js') },
  { id: 'market', help: .9, tag: 'Dinner is under the great dome', medals: { time: 73, flow: 11000 }, line: 'Silk, spice and one very alarming cucumber.', name: 'Grand Bazaar', load: () => import('./levels/market.js') },
  { id: 'harbour', help: .88, tag: 'Follow the fish to the lighthouse', medals: { time: 94, flow: 18000 }, line: 'The boats are in. So are the gulls.', name: 'Morning Catch', load: () => import('./levels/harbour.js') },
  { id: 'tower', help: .85, medals: { time: 58, flow: 9500 }, line: 'The city is under the clouds. Home is at the top.', name: 'Galata at Dusk', load: () => import('./levels/tower.js') },
  { id: 'snow', help: .85, tag: 'Down to the snow cat', medals: { time: 105, flow: 14000 }, line: 'Nobody has swept the roofs. Borrow a baking tray.', name: 'Snow Day', load: () => import('./levels/snow.js') },
  { id: 'domes', help: .85, tag: 'Breakfast is on the far terrace', medals: { time: 86, flow: 11500 }, line: 'The pigeons are awake. Use them as stairs.', name: 'Seagull Domes', load: () => import('./levels/domes.js') },
  { id: 'night', help: .82, tag: 'Pasha has your dinner. Clock tower', medals: { time: 111, flow: 20000 }, line: 'Lanterns, wet stone and a thief called Pasha.', name: 'Night Bazaar', load: () => import('./levels/night.js') },
  { id: 'balloons', help: .75, tag: 'Drift to the last basket', medals: { time: 86, flow: 7000 }, line: 'The floor is a long way down. Do not look.', name: 'Balloon Dawn', load: () => import('./levels/balloons.js') },
  { id: 'tram', help: .45, tag: 'The road is wet. Stay off it', medals: { time: 77, flow: 8000 }, line: 'It leaves with or without you.', name: 'The Last Tram', load: () => import('./levels/tram.js') },
  { id: 'dream', help: .75, tag: 'Head for the half-open eye', medals: { time: 98, flow: 27000 }, line: 'Eight lives used. This one is extra.', name: 'The Ninth Life', load: () => import('./levels/dream.js') },
  { id: 'bigred', help: .4, medals: { time: 111, flow: 24000 }, line: 'The factory is closed. The vacuum is not.', name: 'Big Red', load: () => import('./levels/bigred.js') },
];
// help: how strongly a jump is nudged on to its landing. Less in later levels; main.js gives some back after each fall on the same stretch
// star targets live here, side by side, so the curve stays even: about 1.3 times a perfect run, and a style score a clean run with a few tricks reaches
// not one of the levels: a new course every day of the week, the same for everybody, until Big Red eats you
export const ENDLESS = { id: 'endless', line: 'A new city every day of the week. How far can you get before he eats you?', name: 'Endless Roofs', load: () => import('./levels/endless.js') };
export const loadLevel = async id => { const L = [...LEVELS, ENDLESS].find(l => l.id === id) || LEVELS[0], m = (await L.load()).default, v = typeof m === 'function' ? m() : m; if (L.medals) v.medals = L.medals; if (L.tag) v.tag = L.tag; v.help = L.help ?? 1; return withLandmark(L.id, await withRoutes(L.id, v)); };
