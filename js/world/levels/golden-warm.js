// Level 1 only: old Balat in ochre, apricot, sand, cream and terracotta. One house in four or so keeps its loud paint, and turquoise stays as the accent. It recolours finished
// geometry (the vertex tints), so no wall moves and the random stream is untouched. tower.js uses the same roofs and never calls this.
import * as THREE from 'three';
import { L } from '../util.js';
const C = h => new THREE.Color(h), WALL = [L.PLASTER, L.BRICKED, L.FACADE, L.FACADE2, L.FACADE3];
const OCHRE = 0xf3bb69, APRICOT = 0xfabf96, SAND = 0xf6e0b8, HONEY = 0xf2d09a, CLAYRED = 0xeb9f74;
const WALLS = [OCHRE, SAND, APRICOT, HONEY, CLAYRED, OCHRE, SAND, APRICOT];
// the roof layer's own paint is terracotta here (a vertex tint cannot brighten), and the painted roofs are tinted back to the plum they had
export const ROOF = [1.24, .60, .60, .5]; const PLUM = [.80, .42, .60];
const BACK = PLUM.map((v, k) => v / ROOF[k]), TILE = [1.52, 1.40, .62], BRICK = [1, 1, 1], LIME = [1, .87, .60]; // times the level's paint for that layer: fired clay, brick, sunlit limestone
const get = (b, i, k) => (b.c.a[i * 4 + k] / 255) ** 2, put = (b, i, k, v) => { b.c.a[i * 4 + k] = Math.sqrt(Math.min(1, v)) * 255; };
const times = (b, layers, m, from = 0) => { for (let i = from; i < b.verts; i++) if (layers.includes(b.l.a[i])) for (let k = 0; k < 3; k++) put(b, i, k, get(b, i, k) * m[k]); };
// one paint for another: every vertex of these layers that has the old colour (or a darker shade of it) gets the new one
const swap = (b, layers, from, to) => { const f = C(from).toArray(), t = C(to).toArray(), ff = f[0] * f[0] + f[1] * f[1] + f[2] * f[2]; for (let i = 0; i < b.verts; i++) { if (!layers.includes(b.l.a[i])) continue; const c = [get(b, i, 0), get(b, i, 1), get(b, i, 2)], s = (c[0] * f[0] + c[1] * f[1] + c[2] * f[2]) / ff; if (s > .3 && c.every((v, k) => Math.abs(v - s * f[k]) < .03)) for (let k = 0; k < 3; k++) put(b, i, k, t[k] * s); } };
const roofs = (b, from, warm) => { times(b, [L.ROOF], warm ? [1, .86, .54] : BACK, from); if (warm) times(b, [L.CLAY], TILE, from); };
const tiles = s => { for (const q of [s.covers, s.pans, s.chips]) for (const it of q) it[1] = it[1].map((v, k) => v * TILE[k]); for (const b of [s.vis, s.farRoof]) roofs(b, 0, true); };
// loud paint on stucco, brick and kerbs of the street itself becomes lime wash: blue and violet turn to sand or ochre, pink to apricot or clay, as light or dark as they were. Turquoise and green stay
const CREAM = 0xf8ead0, STUCCO = { cool: [SAND, HONEY, CREAM, OCHRE], pink: [APRICOT, CLAYRED, SAND] }, FIRED = [0xe0906a, 0xd98a5c, 0xe8a87c].map(h => C(h).toArray());
const settle = (b, n) => { const q = new THREE.Color(), h = {}; for (let i = 0; i < b.verts; i++) { const l = b.l.a[i], br = l === L.BRICK; if (!br && l !== L.CONCRETE && !WALL.includes(l)) continue; q.setRGB(get(b, i, 0), get(b, i, 1), get(b, i, 2)).getHSL(h); const H = h.h * 360, cool = H > 196 && H < 292, pink = H >= 292 && H < 352; if (h.s < .22 || !cool && !pink) continue; const set = br ? FIRED : cool ? STUCCO.cool : STUCCO.pink, k = (n + Math.round(H / 14)) % set.length, t = br ? set[k] : C(set[k]).toArray(), v = Math.max(q.r, q.g, q.b), g = br ? Math.min(1, v * 1.1) : .55 + .45 * v; for (let e = 0; e < 3; e++) put(b, i, e, t[e] * g); } };
export function warm(c) {
  const S = Object.fromEntries(c.sections.map(s => [s.name, s]));
  swap(S['Laundry Terrace'].vis, [L.BRICKED], 0x5fd3ea, HONEY); swap(S['Laundry Terrace'].vis, [L.PLASTER], 0xff8fb8, APRICOT); // first roof: the stair house and the low wall
  { const s = S['Broken Ridge'], b = s.vis; tiles(s); swap(b, WALL, 0xff7fb0, OCHRE); swap(b, [L.BRICKED], 0xa9b1d2, HONEY); swap(b, [L.BRICKED], 0xccd1e6, CLAYRED); times(b, [L.BRICK], BRICK); }
  times(S['Pigeon Loft'].vis, [L.BRICK], BRICK); swap(S['Lantern Roof'].vis, [L.BRICKED], 0xb8c0de, SAND);
  swap(S['Awning Street'].vis, WALL, 0x5fd3ea, APRICOT);
  for (const n of ['Blue Courtyard', 'Galata']) for (const b of [S[n].vis, S[n].det]) times(b, [L.STONE], LIME);
  c.sections.forEach((s, n) => { settle(s.vis, n); settle(s.det, n); });
  tiles(S['Long Run']); times(S['Long Run'].vis, [L.BRICK], BRICK);
  // the neighbours: two of three along the diagonals, so every painted house stands between warm ones
  c.repaint = (b, v0, i, j, far) => {
    const h = Math.abs(Math.imul(i * 73 + j * 179 + 11, 0x27d4eb2d) >>> 8), wall = far ? h % 4 > 0 : (((i + 2 * j) % 3) + 3) % 3 !== 1, roof = wall ? h % 5 > 0 : h % 5 === 0;
    if (wall) { const t = C(WALLS[h % WALLS.length]).toArray(); for (let q = v0; q < b.verts; q++) if (WALL.includes(b.l.a[q])) for (let k = 0; k < 3; k++) put(b, q, k, t[k]); }
    roofs(b, v0, roof); if (wall || roof) times(b, [L.BRICK], BRICK, v0);
  };
  return c;
}
