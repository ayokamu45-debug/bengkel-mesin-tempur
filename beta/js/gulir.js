// Scrolling with a mouse. A finger can drag every list; here a mouse can do it too (hold and drag), and the wheel also moves
// the rows that only go sideways (where nothing around them goes up and down). Fingers are left to the browser. Used by the game and by the tournament page.
const bisa = (e, x) => { const n = x ? e.scrollWidth - e.clientWidth : e.scrollHeight - e.clientHeight; return n > 4 && /auto|scroll/.test(getComputedStyle(e)[x ? 'overflowX' : 'overflowY']); };
const cari = (e, x) => { for (; e && e !== document.documentElement; e = e.parentElement) if (bisa(e, x)) return e; return null; };
const besar = (e) => e.currentCSSZoom || 1; // the game scales itself up on big screens

addEventListener('wheel', (e) => {
  if (e.defaultPrevented || e.ctrlKey || e.shiftKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !(e.target instanceof Element)) return;
  const el = cari(e.target, true); if (!el) return;
  if (cari(e.target, false)) return; // something here goes up and down: that one first, the row can still be dragged
  const was = el.scrollLeft; el.scrollLeft += (e.deltaY * (e.deltaMode ? 30 : 1)) / besar(el);
  if (el.scrollLeft !== was) e.preventDefault(); // at its end the wheel goes on to the page around it
}, { passive: false });

let d = null; // { x, y, at: the element pressed, el: what scrolls, side }
addEventListener('pointerdown', (e) => {
  d = null; const t = e.target;
  if (e.pointerType !== 'mouse' || e.button || !(t instanceof Element) || document.body.classList.contains('forced') || t.closest('input, textarea, select, .orbit-zone')) return;
  const s = getComputedStyle(t); if (s.touchAction === 'none' || s.userSelect === 'text') return;
  d = { x: e.clientX, y: e.clientY, at: t, el: null, side: false };
}, true);
addEventListener('pointermove', (e) => {
  if (!d || e.pointerType !== 'mouse') return;
  if (!e.buttons) { d = null; return; }
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (!d.el) {
    if (Math.hypot(dx, dy) < 7) return;
    d.side = Math.abs(dx) > Math.abs(dy); d.el = cari(d.at, d.side); if (!d.el) { d = null; return; }
  }
  if (d.side) d.el.scrollLeft -= dx / besar(d.el); else d.el.scrollTop -= dy / besar(d.el);
  d.x = e.clientX; d.y = e.clientY; getSelection()?.removeAllRanges();
}, true);
addEventListener('pointerup', () => {
  if (d?.el) { const stop = (e) => { e.stopPropagation(); e.preventDefault(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 60); } // letting go is not a click
  d = null;
}, true);
addEventListener('dragstart', (e) => { if (d) e.preventDefault(); }); // a picture or link would be carried away instead
