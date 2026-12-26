// Two sliders, music and effects, next to the sound button: in the menu and in the pause menu. They are plain range inputs inside a bar that fills up,
// so mouse, touch and arrow keys work by themselves; pad() adds the gamepad (up and down choose one, left and right move it). 80 is the mix as it was made.
const KINDS = [['music', 'Music'], ['effects', 'Effects']], BASE = 80;

export function createMixer({ audio, store, mute, toggle }) {
  const css = document.createElement('style'); css.textContent = `
.mixer{display:flex;gap:6px;flex-wrap:nowrap}.vol{position:relative;display:block;width:148px;height:44px;font-size:18px;color:var(--w);background:linear-gradient(90deg,var(--blue) var(--v),var(--ink) var(--v));cursor:pointer;touch-action:pan-y}
.vol span{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:0 11px;font:800 18px/1 var(--S);pointer-events:none}.vol b{font:inherit;color:var(--lemon)}
.vol input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;touch-action:pan-y}.vol:focus-within{outline:3px solid var(--w);outline-offset:3px}.vol:has(input:not(:focus-visible)):not(.pad){outline:none}
#opts{flex-wrap:wrap;align-content:flex-start;align-self:start}#opts .mixer{order:1;flex:0 0 100%;justify-content:flex-end}
#pause .mixer{gap:10px;align-items:center}#pause .mixer .soft{padding:0;white-space:nowrap;margin-right:4px}#pause .vol:focus-within{outline-color:var(--blue)}.vol.pad{outline:3px solid var(--w)!important;outline-offset:3px}#pause .vol.pad{outline-color:var(--blue)!important}
@media(max-width:760px){#opts{flex-wrap:nowrap}#opts .mixer{flex:none}#opts .vol{width:92px;height:40px}#opts .vol span{padding:0 8px;font-size:16px}#pause .vol{width:0;flex:1 1 92px;max-width:130px}#pause .mixer{gap:8px}}
@media(min-width:761px) and (max-height:820px){#opts{flex-wrap:nowrap;width:max-content;max-width:none;justify-self:end}#opts>*{flex:none}#opts .mixer{flex:none;order:0}#opts .vol{width:100px}#opts .vol span{padding:0 9px;font-size:16px}}
@media(min-width:560px) and (max-width:760px) and (orientation:portrait){#opts{width:max-content;max-width:none}#opts>*{flex:none}#opts #qual{flex:none;order:0;width:auto}}
@media(max-width:559px) and (orientation:portrait){#opts{flex-wrap:wrap;width:206px;max-width:206px}#opts>.soft{flex:1 1 40%}#opts .mixer{flex:0 0 100%;order:1}#opts .vol{width:0;flex:1 1 0}}
@media(max-width:559px) and (max-height:760px) and (orientation:portrait){#opts .mixer{display:none}}
@media(max-width:389px) and (orientation:portrait){#opts{width:176px;max-width:176px}#opts .vol span{padding:0 6px;font-size:14px}}
@media(max-height:480px){#pause .mixer{grid-column:1/3}#pause .vol{height:36px}}`; document.head.append(css);
  const val = {}, bars = { music: [], effects: [] };
  const num = v => { v = Math.round(+v); return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : BASE; };
  function set(k, v, save = true) { val[k] = v = num(v); k === 'music' ? audio.setMusic?.(v / BASE) : audio.setEffects?.(v / BASE); for (const b of bars[k]) { b.style.setProperty('--v', v + '%'); b.querySelector('b').textContent = v; const i = b.querySelector('input'); if (+i.value !== v) i.value = v; } if (save) store.set('vol.' + k, v); }
  let said = 0; const taste = k => { const n = performance.now(); if (k === 'effects' && n - said > 160) { said = n; audio.play('fish', { vol: .6 }); } };       // hear what you are setting
  function row(withButton) {
    const box = document.createElement('div'); box.className = 'mixer'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Sound');
    if (withButton) { const m = document.createElement('button'); m.className = 'soft'; m.type = 'button'; const same = () => { m.textContent = mute.textContent; m.setAttribute('aria-pressed', mute.getAttribute('aria-pressed')); }; m.onclick = toggle; new MutationObserver(same).observe(mute, { childList: true, attributes: true }); same(); box.append(m); }
    for (const [k, name] of KINDS) {
      const l = document.createElement('label'), s = document.createElement('span'), n = document.createElement('b'), i = document.createElement('input'); l.className = 'vol'; l.title = `${name} volume`; Object.assign(i, { type: 'range', min: 0, max: 100, step: 5 }); i.setAttribute('aria-label', `${name} volume`); s.append(name, n); l.append(s, i);
      i.oninput = () => { set(k, i.value); taste(k); }; i.onkeydown = e => { if (e.code === 'Escape') { i.blur(); dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); } e.stopPropagation(); }; bars[k].push(l); box.append(l);
    }
    return box;
  }
  mute.after(row(false)); document.getElementById('resume').before(row(true)); for (const [k] of KINDS) set(k, store.get('vol.' + k, BASE), false);
  // gamepad: true while the pad is busy with a slider
  let at = -1, was = 0, next = 0, held = 0, where = '';
  function pad(g) {
    const c = document.body.classList, here = c.contains('paused') ? 'pause' : c.contains('menu') && !c.contains('album') ? 'opts' : ''; if (here !== where) { where = here; at = -1; show([]); } if (!here) return false;
    const B = i => g.buttons[i]?.pressed ? 1 : 0, list = [...document.querySelectorAll(`#${here} .vol`)], now = B(12) | B(13) << 1 | B(14) << 2 | B(15) << 3, hit = now & ~was, t = performance.now(); was = now; if (!list.length) return false;
    if (hit & 3) { at = at < 0 ? 0 : at + (hit & 1 ? -1 : 1); if (at >= list.length) at = -1; else if (at < -1) at = -1; show(list); return true; }
    if (held) { if (B(1)) return true; held = 0; } if (at < 0) return false; if (B(1)) { at = -1; show(list); held = 1; return true; }
    if (now & 12) { if (hit & 12 || t > next) { next = t + (hit & 12 ? 340 : 90); const k = KINDS[at][0]; set(k, val[k] + (now & 8 ? 5 : -5)); taste(k); } return true; }
    return false;
  }
  const show = list => { document.querySelectorAll('.vol.pad').forEach(l => l.classList.remove('pad')); list[at]?.classList.add('pad'); };
  return { pad, set, get value() { return val; } };
}
