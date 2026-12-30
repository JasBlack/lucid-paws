// The start page keeps to a cat, a level and Play. Two buttons open the rest: Settings (sound, picture, catnip) and Extras (dare, week, boards, collections).
// Also slow motion with the controls left on, for the pause page: the P key alone hides them, which is no use on a phone.
export function createStart({ $, audio, G }) {
  const c = document.body.classList, pages = { sets: ['setS', 'setB', 'setX'], more: ['moreS', 'moreB', 'moreX'] }, any = () => c.contains('sets') || c.contains('more');
  function open(k, on, focus = true) { const [, b, x] = pages[k]; if (on === c.contains(k)) return; c.toggle(k, on); if (focus) $(on ? x : b).focus({ preventScroll: true }); if (on) $(pages[k][0]).scrollTop = 0; audio.play('swing', { vol: .3, rate: on ? 1.3 : 1.1 }); }
  const shut = focus => { for (const k in pages) if (c.contains(k)) open(k, false, focus); };
  for (const k in pages) { const [s, b, x] = pages[k]; $(b).onclick = () => open(k, true); $(x).onclick = () => open(k, false); $(s).addEventListener('click', e => { if (e.target.id === s) open(k, false); }); for (const n of ['pointerdown', 'mousedown', 'touchstart']) $(s).addEventListener(n, e => e.stopPropagation(), { passive: true }); }
  for (const id of ['daily', 'extras']) $(id).addEventListener('click', e => { if (e.target.closest('button')) shut(false); }, true);      // each of these opens a page of its own, or starts a run
  $('teachB').addEventListener('click', () => shut(false), true);
  addEventListener('keydown', e => { if (!any()) return; if (e.code === 'Escape') { e.preventDefault(); shut(); } if (e.code === 'Tab') { const p = $(c.contains('sets') ? 'setS' : 'moreS'), f = [...p.querySelectorAll('button,select,input')].filter(n => n.offsetParent), i = f.indexOf(document.activeElement), j = i + (e.shiftKey ? -1 : 1); if (i < 0 || !f[j]) { e.preventDefault(); f[j < 0 && i >= 0 ? f.length - 1 : 0]?.focus(); } } });
  const slow = v => { G.slow = v; $('slowB').textContent = v ? 'Slow motion: on' : 'Slow motion: off'; $('slowB').setAttribute('aria-pressed', v); }; $('slowB').onclick = () => slow(!G.slow); slow(false);
  return { shut, get open() { return any(); }, news(v) { $('moreB').innerHTML = v ? 'Extras <b>new dare</b>' : 'Extras'; } };
}
