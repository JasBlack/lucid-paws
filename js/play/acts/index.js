// Every level has an activity of its own, one file each. A level asks for it in its `play` list: { type: 'mice', from: hop, to: hop, ...anything }.
// A file exports  create(p, K) -> { update(dt), reset(all), warm?(on) },  TASK(p) (the line in the job list),  PUNCH (what the city says once it is done),  NEED(d) (how many)
// p: the piece. p.a and p.b are its first and last second on the recorded run, p.d what the level asked for, p.st its state, p.n of p.need done, p.done. K: everything an activity may touch, put together in js/play/index.js
const FILES = {
  mice: () => import('./mice.js'), ducklings: () => import('./ducklings.js'), owls: () => import('./owls.js'), pack: () => import('./pack.js'),
  flood: () => import('./flood.js'), rings: () => import('./rings.js'), echo: () => import('./echo.js'), snowmen: () => import('./snowmen.js'),
};
export async function loadActs(level) { const out = {}; await Promise.all([...new Set((level.play || []).map(p => p.type))].filter(t => FILES[t]).map(async t => { out[t] = await FILES[t](); })); return out; }
