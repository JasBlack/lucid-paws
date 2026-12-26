// Flow: link moves without stopping and every one counts for more. Different moves build it, repeating yourself does not.
export function createFlow({ onChange, onBank, audio }) {
  const F = { total: 0, pts: 0, mult: 0, t: 0, max: 3.4, names: [], best: 0, bestMult: 0, level: 0 }; let seen = {}, lastKey = '';
  F.add = (name, pts, key = name) => { const n = seen[key] = (seen[key] || 0) + 1; pts = Math.round(pts / Math.min(4, n)); F.pts += pts; F.last = pts; if (key !== lastKey && F.mult < 9) F.mult += n > 2 ? 0 : 1; if (!F.mult) F.mult = 1; lastKey = key; F.t = F.max; F.names.push(n > 1 && name !== 'Gate' ? name + ' again' : name); if (F.names.length > 3) F.names.shift(); F.bestMult = Math.max(F.bestMult, F.mult); if (F.mult > 1) audio.play('combo', { vol: .35, rate: 1 + Math.min(8, F.mult) * .07, n: F.mult }); onChange(F, name); };
  F.keep = (dt) => { if (F.mult) F.t = Math.min(F.max, F.t + dt); };
  F.nick = () => { if (!F.mult) return; F.mult = Math.max(1, F.mult >> 1); F.t = F.max; onChange(F); }; // robbed, not ruined: half the chain is left
  F.drop = () => { clear(); onChange(F); };
  const clear = () => { F.pts = F.mult = F.t = 0; F.names = []; seen = {}; lastKey = ''; };
  F.bank = () => { if (!F.mult) return; const got = F.pts * F.mult; F.total += got; F.best = Math.max(F.best, got); const m = F.mult; clear(); onBank(got, m); onChange(F); };
  F.reset = () => { clear(); F.total = F.best = F.bestMult = F.level = 0; onChange(F); };
  F.update = (dt, moving) => { if (F.mult) { F.t -= dt * (moving ? 1 : 1.9); if (F.t <= 0) F.bank(); } const want = Math.min(1, Math.max(0, F.mult - 1) / 6); F.level += (want - F.level) * (1 - Math.exp(-(want > F.level ? 3 : 1.4) * dt)); };
  return F;
}
