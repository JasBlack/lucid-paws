// One table for everything the graphics setting switches. Read it as `gfx.ao` etc. after main.js has called setGfx(detail).
// ?fx=only-ao or only-vol shows that layer alone. ?fx=-ao,-vol in the address turns single effects off, to compare before and after.
const T = {
  // aces: filmic tone curve (0 = the AgX one used before)
  //        ao: ambient occlusion pass   vol: marched light in the air   reflect: mirror picture, share of the screen height   caustics   soft: sun penumbra   micro: close-up surface grain and wear   sss: light through ears, cloth, leaves   rim: edge light
  low:   { aces: 1, ao: 0, vol: 0, reflect: 0,    caustics: 0, soft: 0, micro: 0, sss: 1, rim: 1 },
  med:   { aces: 1, ao: 1, vol: 1, reflect: .30,  caustics: 1, soft: 1, micro: 1, sss: 1, rim: 1 },
  high:  { aces: 1, ao: 2, vol: 2, reflect: .50,  caustics: 2, soft: 2, micro: 2, sss: 2, rim: 1 },
  ultra: { aces: 1, ao: 3, vol: 3, reflect: .75,  caustics: 2, soft: 3, micro: 2, sss: 2, rim: 1 },
};
export const gfx = { tier: 'high', ...T.high };
export function setGfx(detail, off = '') { Object.assign(gfx, T[detail] || T.high, { tier: detail }); for (const k of off.split(',')) if (k[0] === '-' && k.slice(1) in gfx) gfx[k.slice(1)] = 0; else if (k.startsWith('only-')) gfx.only = k.slice(5); return gfx; }
