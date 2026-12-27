// What keeps you coming back: stars, unlocks, best times with splits, hats, and the ghost of your best run. All kept in this browser.
import { LEVELS } from '../world/levels.js';
export const STARS = [['fast', 'Fast'], ['gold', 'Golden'], ['style', 'Stylish']];
export function createMeta(store) {
  const st = id => { const s = store.get('stars.' + id, null); if (s) return s; const m = store.get('medals.' + id, null); return m ? [!!m[0], false, !!m[1]] : [false, false, false]; };
  const M = {
    stars: st, best: id => store.get('best.' + id, null), total: () => LEVELS.reduce((n, l) => n + st(l.id).filter(Boolean).length, 0),
    done: id => !!M.best(id), all: () => !!store.get('openAll', false), openAll: v => store.set('openAll', v),
    open: id => { const i = LEVELS.findIndex(l => l.id === id); return i <= 0 || M.all() || M.done(id) || M.done(LEVELS[i - 1].id); },
    // one finished run; returns what is new about it
    finish(id, { t, score, gold, splits, stars, ghost }) { const was = st(id), now = was.map((v, i) => v || stars[i]), old = M.best(id), better = !old || t < old.t, total0 = M.total(); store.set('stars.' + id, now); store.set('best.' + id, { ...(old || {}), t: better ? t : old.t, splits: better ? splits : old.splits || [], score: Math.max(score, old?.score || 0), runs: (old?.runs || 0) + 1 }); if (better && ghost) store.set('ghost.' + id, ghost);
      return { fresh: now.map((v, i) => v && !was[i]), all: now, better, old, topScore: score > (old?.score || 0), total0, total: M.total(), firstTime: !old }; },
    crown: id => !!store.get('crown.' + id, 0), setCrown: id => store.set('crown.' + id, 1), crowns: () => LEVELS.filter(l => M.crown(l.id)).length,
    ghost: id => store.get('ghost.' + id, null), hat: () => store.get('hat', ''), setHat: h => store.set('hat', h), wear: s => store.get('wear.' + s, ''), setWear: (s, id) => store.set('wear.' + s, id),   // face, neck, back
  };
  return M;
}
// letters for style, as a share of the level's goal
export const RANKS = [['D', 0], ['C', .2], ['B', .45], ['A', .75], ['S', 1], ['Purrfect', 1.45]];
export const rankOf = (score, goal) => { let k = 0; const f = score / goal; RANKS.forEach((r, i) => { if (f >= r[1]) k = i; }); return k; };
