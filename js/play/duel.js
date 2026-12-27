// A challenge you can paste in a chat: level, time and cat packed in a short code, with a check letter so a typo is noticed.
const A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', B = A.length;
// the order the codes count in. It never changes, whatever the order of play
const FIXED = ['golden', 'domes', 'market', 'harbour', 'night', 'snow', 'tram', 'balloons', 'dream', 'bigred', 'tower'], order = L => FIXED.map(id => L.find(l => l.id === id)).filter(Boolean);
const PAWS = ['pamuk', 'boncuk', 'duman', 'zeytin', 'aslan', 'ipek', 'lokum', 'sultan', 'komur', 'huysuz', 'benek', 'lale'], TOP = 1 << 24, herd = L => PAWS.map(id => L.find(c => c.id === id));   // from the ninth cat on, a bit that no time ever reaches
export function pack(levels, cats, { level, t, cat }) { levels = order(levels); const ci = Math.max(0, PAWS.indexOf(cat));
  let v = (ci > 7 ? TOP : 0) + Math.min(99999, Math.round(t * 100)) * 128 + Math.max(0, levels.findIndex(l => l.id === level)) * 8 + (ci & 7), s = '', c = 7; v = v ^ 0x5a5a5;
  for (let i = 0; i < 5; i++) { const d = v % B; c = (c * 5 + d) % B; s = A[d] + s; v = Math.floor(v / B); } return 'MEOW-' + s + A[c];
}
export function unpack(levels, cats, text) { levels = order(levels);
  const m = String(text).toUpperCase().match(/MEOW[-\s]?([2-9A-HJ-NP-Z]{6})(?![A-Z0-9])/) || String(text).trim().toUpperCase().match(/^([2-9A-HJ-NP-Z]{6})$/); if (!m) return null;
  const s = m[1]; let v = 0, c = 7; for (let i = 4; i >= 0; i--) c = (c * 5 + A.indexOf(s[i])) % B; if (A[c] !== s[5]) return null; for (let i = 0; i < 5; i++) v = v * B + A.indexOf(s[i]);
  v = v ^ 0x5a5a5; const more = v >= TOP ? 8 : 0; if (more) v -= TOP; const level = levels[Math.floor(v / 8) % 16], cat = herd(cats)[v % 8 + more], t = Math.floor(v / 128) / 100; return level && cat && t > 5 ? { level: level.id, name: level.name, t, cat: cat.name } : null;
}
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { }
  const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } a.remove(); return ok;
}
