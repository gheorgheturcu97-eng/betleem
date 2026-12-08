// 🧭 Ghidul Reverb: a welcome page (what the app is for and how it is thought) and a walk through the main places, one
// at a time: the place is lit, the rest dims, a small card says what you do there. Next / Back / Skip, arrows, Esc.
// No dependencies; the same file on the computer (control.html) and on the phone (Reverb online).
//   RvTour.start({ welcome, steps, key })  — welcome: {title, html, go, skip}; steps: [{sel, title, text, place?}]
//   A step whose place is not on screen right now is skipped. key: remembered as done (localStorage), so it opens once.
(function () {
  const CSS = `
  .rvt-dim{position:fixed;inset:0;z-index:9990;pointer-events:auto}
  .rvt-hole{position:fixed;z-index:9991;border-radius:12px;box-shadow:0 0 0 9999px rgba(6,8,14,.66),0 0 0 2px #7aa2ff,0 0 24px 4px rgba(122,162,255,.45);
    transition:all .32s cubic-bezier(.2,.8,.2,1);pointer-events:none}
  .rvt-card{position:fixed;z-index:9992;width:min(360px,calc(100vw - 32px));background:#15171d;color:#eef0f4;border:1px solid rgba(255,255,255,.12);
    border-radius:16px;padding:16px 18px 14px;box-shadow:0 20px 60px rgba(0,0,0,.55);font:14px/1.45 -apple-system,system-ui,"Segoe UI",sans-serif;
    transition:top .32s cubic-bezier(.2,.8,.2,1),left .32s cubic-bezier(.2,.8,.2,1)}
  .rvt-card h3{margin:0 0 6px;font-size:17px;font-weight:700}
  .rvt-card p{margin:0;color:#c9ced8}
  .rvt-foot{display:flex;align-items:center;gap:8px;margin-top:14px}
  .rvt-dots{flex:1;display:flex;gap:4px;flex-wrap:wrap}.rvt-dots i{width:6px;height:6px;border-radius:3px;background:#3a3f4b}.rvt-dots i.on{background:#7aa2ff;width:16px}
  .rvt-card button{font:inherit;border:0;border-radius:10px;padding:9px 14px;cursor:pointer;background:#262a33;color:#eef0f4;min-height:40px}
  .rvt-card button.acc{background:#5b7cfa;color:#fff;font-weight:600}
  .rvt-card .rvt-skip{background:none;color:#8d93a0;padding:9px 6px}
  .rvt-wel{position:fixed;inset:0;z-index:9993;display:grid;place-items:center;background:rgba(6,8,14,.78);padding:16px}
  .rvt-wel .box{width:min(620px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#15171d;color:#eef0f4;border:1px solid rgba(255,255,255,.12);
    border-radius:20px;padding:26px 26px 20px;font:15px/1.5 -apple-system,system-ui,"Segoe UI",sans-serif;box-shadow:0 30px 80px rgba(0,0,0,.6)}
  .rvt-wel h2{margin:0 0 4px;font-size:24px}.rvt-wel .sub{color:#9aa1ae;margin:0 0 16px}
  .rvt-wel .z{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin:14px 0}
  .rvt-wel .z div{background:#1d2028;border-radius:14px;padding:12px 14px}.rvt-wel .z b{display:block;margin-bottom:2px}.rvt-wel .z small{color:#aab0bc}
  .rvt-wel .row{display:flex;gap:10px;justify-content:flex-end;margin-top:18px;flex-wrap:wrap}
  .rvt-ch{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;margin-top:14px}
  .rvt-ch button{text-align:left;padding:10px 12px;border-radius:12px;border:1px solid rgba(127,127,127,.3);background:rgba(127,127,127,.1);color:inherit;font:inherit;cursor:pointer}
  .rvt-ch button:hover{background:rgba(127,127,127,.2)}
  .rvt-ch b{display:block;font-size:14px}.rvt-ch small{display:block;opacity:.7;font-size:12px;margin-top:2px}
  .rvt-wel button{font:inherit;border:0;border-radius:12px;padding:11px 18px;cursor:pointer;background:#262a33;color:#eef0f4;min-height:44px}
  .rvt-wel button.acc{background:#5b7cfa;color:#fff;font-weight:600}
  .rvt-wel h2,.rvt-wel p,.rvt-card h3,.rvt-card p{text-transform:none!important;letter-spacing:normal!important;color:inherit}
  .rvt-wel .box h2{font-size:26px!important;font-weight:700!important;color:#fff!important;margin:0 0 6px!important;opacity:1!important}
  .rvt-wel .sub,.rvt-card p{color:#aab0bc!important}
  @media (prefers-reduced-motion: reduce){.rvt-hole,.rvt-card{transition:none}}`;
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const seen = e => { if (!e) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight; };
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  let open = null;

  function start({ welcome, steps = [], key = 'rv.tour', onEnd } = {}) {
    if (open) open.close();
    if (!document.getElementById('rvtCss')) { const st = el('style'); st.id = 'rvtCss'; st.textContent = CSS; document.head.append(st); }
    const done = () => { store.set(key, String(Date.now())); onEnd?.(); };
    if (welcome) {
      const w = el('div', 'rvt-wel'), b = el('div', 'box', `<h2>${welcome.title}</h2>${welcome.html}${(welcome.choices || []).length ? `<div class="rvt-ch">${welcome.choices.map((c, k) => `<button data-c="${k}"><b>${c.label}</b>${c.sub ? `<small>${c.sub}</small>` : ''}</button>`).join('')}</div>` : ''}<div class="row"><button data-x>${welcome.skip || 'Sar peste'}</button><button class="acc" data-go>${welcome.go || 'Arată-mi aplicația'}</button></div>`);
      w.append(b); document.body.append(w);
      const end = () => { w.remove(); open = null; };
      b.querySelector('[data-x]').onclick = () => { end(); done(); };
      b.querySelector('[data-go]').onclick = () => { end(); Promise.resolve(welcome.before?.()).then(() => setTimeout(() => walk(steps, done), 250)); };
      b.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { end(); welcome.choices[+x.dataset.c].run(); });   // another tour (a zone)
      open = { close: end }; b.querySelector('[data-go]').focus();
      return;
    }
    walk(steps, done);
  }

  function walk(all, done) {
    // a step may open its place first (before: a door, a tab); one whose place is still not on screen is skipped
    const lazy = all.some(s => s.before), steps = lazy ? all.slice() : all.filter(s => !s.sel || seen(typeof s.sel === 'function' ? s.sel() : document.querySelector(s.sel)));
    if (!steps.length) return done();
    const dim = el('div', 'rvt-dim'), hole = el('div', 'rvt-hole'), card = el('div', 'rvt-card');
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-live', 'polite');
    document.body.append(dim, hole, card);
    let i = 0;
    const close = () => { dim.remove(); hole.remove(); card.remove(); removeEventListener('keydown', key, true); removeEventListener('resize', place); open = null; };
    const finish = () => { close(); done(); };
    function place() {
      const s = steps[i], t = s.sel ? (typeof s.sel === 'function' ? s.sel() : document.querySelector(s.sel)) : null;
      const vw = innerWidth, vh = innerHeight, cw = card.offsetWidth, ch = card.offsetHeight, pad = 8;
      if (!t) { Object.assign(hole.style, { left: vw / 2 + 'px', top: vh / 2 + 'px', width: '0px', height: '0px' }); Object.assign(card.style, { left: (vw - cw) / 2 + 'px', top: (vh - ch) / 2 + 'px' }); return; }
      t.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
      const r = t.getBoundingClientRect(), x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad), w = Math.min(vw - 8, r.width + pad * 2), h = Math.min(vh - 8, r.height + pad * 2);
      Object.assign(hole.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
      // the card goes where there is room: under, above, right, left, else in the middle of the place
      const room = [[x, y + h + 12, vh - (y + h + 12) >= ch + 8], [x, y - ch - 12, y - ch - 12 >= 8], [x + w + 12, y, vw - (x + w + 12) >= cw + 8], [x - cw - 12, y, x - cw - 12 >= 8]];
      const pick = room.find(r2 => r2[2]) || [x + (w - cw) / 2, y + (h - ch) / 2];
      card.style.left = Math.max(16, Math.min(vw - cw - 16, pick[0])) + 'px'; card.style.top = Math.max(16, Math.min(vh - ch - 16, pick[1])) + 'px';
    }
    let dir = 1;
    async function show() {
      const s = steps[i];
      if (s.before && !s._did) { s._did = true; card.style.visibility = 'hidden'; try { await s.before(); } catch {} await new Promise(r => setTimeout(r, 450)); card.style.visibility = ''; }
      if (s.sel && !seen(typeof s.sel === 'function' ? s.sel() : document.querySelector(s.sel))) {   // not here after all: the next one
        if (dir > 0 && i < steps.length - 1) { i++; return show(); }
        if (dir < 0 && i > 0) { i--; return show(); }
        if (i === steps.length - 1) return finish();
      }
      const last = i === steps.length - 1;
      card.innerHTML = `<h3>${s.title}</h3><p>${s.text}</p><div class="rvt-foot"><div class="rvt-dots">${steps.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
        <button class="rvt-skip" data-x>${last ? '' : 'Închide'}</button>${i ? '<button data-b>Înapoi</button>' : ''}<button class="acc" data-n>${last ? 'Gata' : 'Mai departe'}</button></div>`;
      card.querySelector('[data-x]').hidden = last;
      card.querySelector('[data-x]').onclick = finish;
      card.querySelector('[data-b]')?.addEventListener('click', () => { dir = -1; i--; show(); });
      card.querySelector('[data-n]').onclick = () => { if (last) finish(); else { dir = 1; i++; show(); } };
      requestAnimationFrame(place); card.querySelector('[data-n]').focus({ preventScroll: true });
    }
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); finish(); } else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); card.querySelector('[data-n]').click(); } else if (e.key === 'ArrowLeft' && i) { e.preventDefault(); i--; show(); } e.stopPropagation(); };
    dim.onclick = () => card.querySelector('[data-n]').click();
    addEventListener('keydown', key, true); addEventListener('resize', place);
    open = { close }; show();
  }
  window.RvTour = { start, done: k => !!store.get(k || 'rv.tour'), forget: k => { try { localStorage.removeItem(k || 'rv.tour'); } catch {} } };
})();
