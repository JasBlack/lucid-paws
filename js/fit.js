// Keeps the game smooth: draws the scene with fewer pixels when frames come late, and with more again as soon as the machine has room. On a 60 Hz screen a frame never takes less than 16.7 ms however strong the
// machine is, so "every frame on time for a while" counts as room too: then it tries one step up, and steps back at once if that was too much.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), WINDOW = 45;
export function createFit({ floor = .5, last = floor }) {
  const F = { k: 1, eco: 0, tired: 0, good: 0, reset() { list.length = 0; acc = 0; skip = 2; slowN = 0; calm = 0; } }; let list = [], acc = 0, skip = 3, slowN = 0, calm = 0, jerky = 0, tick = 0, top = 1, rose = -1e9, from = 1, wait = 40, tried = 0;
  const lower = k => { const low = F.eco && F.tired > 3 ? last : floor; if (tick - rose < 8 && F.k > from) { top = from; F.k = clamp(from, low, 1); wait = Math.min(600, wait * 2); tried = tick; } else F.k = clamp(F.k * k, low, 1); rose = -1e9; };
  // one frame took `raw` seconds. True: the size changed
  F.frame = raw => { tick += raw; list.push(raw * 1e3); acc += raw; if (list.length < WINDOW && acc < 1.5) return false; const a = list.slice().sort((x, y) => x - y), ms = a[a.length >> 1], late = a.filter(x => x > 25).length; list.length = 0; acc = 0; if (skip > 0) { skip--; return false; }
    const old = F.k, fine = ms < 17.6 && late < 2; calm = fine ? calm + 1 : 0; jerky = !fine && late >= 3 && ms <= 21 ? jerky + 1 : 0; slowN = ms > 21 ? slowN + 1 : 0; F.good = fine && F.k > .97 ? F.good + 1 : 0;   // the middle frame counts: one long hitch is no reason to blur the picture
    if (slowN >= 2 || slowN && (ms > 40 || tick - rose < 8)) { if (F.k > floor + .001 || F.eco && F.tired > 3 && F.k > last + .001) lower(ms > 34 ? .74 : .87); else F.tired++; slowN = 1; if (F.k <= Math.max(floor, .72) && F.tired >= 1) F.eco = 1; }
    else { if (ms <= 21) F.tired = Math.max(0, F.tired - .25); if (jerky >= 3 && F.k > Math.max(floor, .8)) { lower(.93); jerky = 0; } else if (F.k < top && (ms < 13.5 || calm >= 4)) { from = F.k; F.k = Math.min(top, F.k * 1.1); rose = tick; calm = 0; } else if (top < 1 && tick - tried > wait) { top = 1; } }
    return old !== F.k; };
  return F;
}
