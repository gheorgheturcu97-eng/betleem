// ✥ live-sort.js (18 Dec 2026): fluid drag to reorder, for the program's moments and a song's slides.
// While you drag, the thing you hold moves through the list and the others slide out of its way (a short FLIP
// animation, no layout jump), so you see exactly where it lands; it lands where you let go. Several chosen things
// travel together (they fade while you drag; the list keeps them in their order). Esc / dropping outside the list
// puts everything back. It only reorders on screen: onDrop(from, to, chosen) tells the page, which tells the hub.
//
//   liveSort(box, { items: '.item', axis: 'y' | 'grid', group: el => [els chosen with it], onDrop: (from, to, d) => {} })
//   from / to: the index of the held thing among `items` before / after (to counts the list without the others carried)
export function liveSort(box, { items, axis = 'y', group = () => [], onDrop }) {
  let drag = null;
  const list = () => [...box.querySelectorAll(items)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // move the DOM, then animate every item from where it was to where it is now
  const flip = fn => {
    const els = list(), was = new Map(els.map(e => [e, e.getBoundingClientRect()]));
    fn();
    if (reduce) return;
    for (const e of els) {
      const a = was.get(e), b = e.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if (!dx && !dy) continue;
      e.style.transition = 'none'; e.style.transform = `translate(${dx}px,${dy}px)`;
      requestAnimationFrame(() => requestAnimationFrame(() => { e.style.transition = 'transform .17s cubic-bezier(.2,.75,.25,1)'; e.style.transform = ''; }));
    }
  };
  const done = () => {
    if (!drag) return;
    drag.el.classList.remove('ls-drag'); drag.others.forEach(x => x.classList.remove('ls-carried'));
    box.classList.remove('ls-on'); drag = null;
  };
  box.addEventListener('dragstart', e => {
    const el = e.target.closest?.(items); if (!el || !box.contains(el)) return;
    const els = list(), others = group(el).filter(x => x !== el && els.includes(x));
    drag = { el, from: els.indexOf(el), order: els, others, moved: false, wait: 0, dropped: false };
    // the others chosen with it step out of the list while you drag (they come back in their place on Esc)
    el.classList.add('ls-drag'); others.forEach(x => x.classList.add('ls-carried')); box.classList.add('ls-on');
    try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/x-livesort', String(drag.from)); } catch {}
  });
  box.addEventListener('dragover', e => {
    if (!drag) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'move';
    const t = e.target.closest?.(items);
    if (!t || t === drag.el || !box.contains(t) || drag.others.includes(t) || performance.now() < drag.wait) return;
    const r = t.getBoundingClientRect();
    const after = axis === 'y' ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2;
    if (after ? t.nextElementSibling === drag.el : t.previousElementSibling === drag.el) return;   // already there
    flip(() => t.parentNode.insertBefore(drag.el, after ? t.nextSibling : t));
    drag.moved = true; drag.wait = performance.now() + 120;   // let the others finish moving before the next step
  });
  box.addEventListener('drop', e => {
    if (!drag) return;
    e.preventDefault(); e.stopPropagation();
    const d = drag; d.dropped = true;
    const to = list().filter(x => !d.others.includes(x)).indexOf(d.el);
    done();
    if (d.moved || d.others.length) onDrop(d.from, to, d);
  }, true);
  box.addEventListener('dragend', () => {
    if (!drag) return;
    const d = drag; done();
    if (!d.dropped && d.moved) flip(() => {   // let go outside the list (or Esc): back where it was
      const next = d.order[d.from + 1], prev = d.order[d.from - 1];
      if (next) next.parentNode.insertBefore(d.el, next); else if (prev) prev.parentNode.insertBefore(d.el, prev.nextSibling);
    });
  });
}
