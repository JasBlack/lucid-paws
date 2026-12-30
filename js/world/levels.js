// The levels, in playing order: every one looks as different as possible from its neighbours. Codes and weeks have their own fixed lists (duel.js, ghostcode.js, weekly.js)
// Each file in ./levels/ exports one description that js/world.js assembles; only the chosen one is loaded.
import { withRoutes } from './routes.js'; // the side roads: a secret and a short cut per level
import { solid } from './landmarks.js';
const withLandmark = (id, v) => { if (v.marked) return v; const build = v.build; v.build = function (...a) { return solid(build.apply(this, a), id); }; v.marked = true; return v; };
export const LEVELS = [
  { id: 'golden', help: 1, medals: { time: 90, flow: 4500 }, line: 'Someone took your dinner. Chase it across the painted houses of Balat.', name: 'Painted Roofs', load: () => import('./levels/golden.js') },
  { id: 'harbour', help: 0.93, tag: 'Follow the fish. So do the gulls', medals: { time: 94, flow: 8500 }, line: 'The boats are in. The gulls think it is all theirs.', name: 'Morning Catch', load: () => import('./levels/harbour.js') },
  { id: 'snow', help: 0.86, tag: 'Down to the snow cat. Mind the snowmen', medals: { time: 105, flow: 14000 }, line: 'Borrow a baking tray. Do not turn your back on the snowmen.', name: 'Snow Day', load: () => import('./levels/snow.js') },
  { id: 'market', help: .79, tag: 'After closing time. Dinner is under the great dome', medals: { time: 76, flow: 14000 }, line: 'The mice have a king, the owls have questions and the lamps are asleep.', name: 'Grand Bazaar', load: () => import('./levels/market.js') },
  { id: 'domes', help: 0.72, tag: 'Bring the ducklings home', medals: { time: 86, flow: 12000 }, line: 'Seven ducklings got lost up here. Somebody has to be responsible.', name: 'Duckling Domes', load: () => import('./levels/domes.js') },
  { id: 'balloons', help: 0.62, tag: 'Through the rings to the last basket', medals: { time: 86, flow: 42000 }, line: 'Follow the wind from ring to ring. Say good morning to the storks.', name: 'Balloon Dawn', load: () => import('./levels/balloons.js') },
  { id: 'tram', help: 0.52, tag: 'Five dogs, one cat. Go up', medals: { time: 77, flow: 26000 }, line: 'The street dogs want to play tag. They have already decided who is it.', name: 'The Last Tram', load: () => import('./levels/tram.js') },
  { id: 'bigred', help: 0.43, medals: { time: 111, flow: 18000 }, line: 'The factory is closed. The vacuum is not.', name: 'Big Red', load: () => import('./levels/bigred.js') },
  { id: 'dream', help: 0.38, tag: 'Keep ahead of yourself', medals: { time: 98, flow: 13000 }, line: 'Your shadow has got up. It remembers every step you took.', name: 'The Ninth Life', load: () => import('./levels/dream.js') },
];
// away for now: no longer in the list, but codes, ghosts and boards from before still know them. The files are still here, so a secret door could lead back one day
export const GONE = [
  { id: 'tower', help: .85, tag: 'The clouds are rising. Climb', medals: { time: 58, flow: 10500 }, line: 'The clouds are coming up, and something swims in them. Home is at the top.', name: 'Galata at Dusk', load: () => import('./levels/tower.js') },
  { id: 'night', help: .68, tag: 'Stay out of the light. Clock tower', medals: { time: 111, flow: 28000 }, line: 'The owls are awake and they are looking for somebody. Probably you.', name: 'Night Bazaar', load: () => import('./levels/night.js') },
], ALL_LEVELS = [...LEVELS, ...GONE];
// help: how strongly a jump is nudged on to its landing. Less in later levels; main.js gives some back after each fall on the same stretch
// star targets live here, side by side, so the curve stays even: about 1.3 times a perfect run, and a style score a clean run with a few tricks reaches
// not one of the levels: a new course every day of the week, the same for everybody, until Big Red eats you
export const ENDLESS = { id: 'endless', line: 'A new city every day of the week. How far can you get before he eats you?', name: 'Endless Roofs', load: () => import('./levels/endless.js') };
export const loadLevel = async id => { const L = [...ALL_LEVELS, ENDLESS].find(l => l.id === id) || LEVELS[0], m = (await L.load()).default, v = typeof m === 'function' ? m() : m; if (L.medals) v.medals = L.medals; v.tier = LEVELS.indexOf(L) + 1 || 6; if (L.tag) v.tag = L.tag; v.help = L.help ?? 1; return withLandmark(L.id, await withRoutes(L.id, v)); };
