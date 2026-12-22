// 📖 Ghidul complet Reverb (22 Dec 2026): the whole app as a book, inside the app. The spotlight tours (tour.js) show a
// few places; this explains EVERY zone and section: what it is for, where it is, how you use it. One file, no dependencies,
// the same on the computer (control.html), on the phone (Reverb online) and on the public page (ghid.html).
//   RvBook.open({ book, at, onShow, onTour })   — a full-screen sheet over the app
//   RvBook.mount(el, { book, at, onShow, onTour }) — the same, inside a page
// book = [{ id, icon, title, sub, lead, who?, tour?, map?, sections: [{ id, title, lead, steps?, items: [{ t, what, where?,
//          how?: [..], tip?, who?, show? }] }] }]
//   map   = { cols, rows, areas: [{ label, sub?, area: 'row / col / row / col', to: sectionId }] }: a sketch of the screen
//   show  = anything onShow understands (a line of manual.js: { p, g }); when present the entry gets „Arată-mi în aplicație”
//   tour  = a name for onTour (the spotlight tour of that zone)
(function () {
  const CSS = `
  .rvb{--b-bg:#0e0f12;--b-side:#131519;--b-card:#181a20;--b-line:rgba(255,255,255,.09);--b-tx:#eef0f4;--b-tx2:#aab0bc;--b-tx3:#7d8491;--b-acc:#6f93ff;--b-accbg:rgba(111,147,255,.14);
    color:var(--b-tx);background:var(--b-bg);font:15px/1.6 -apple-system,system-ui,"Segoe UI",Inter,sans-serif;display:grid;grid-template-rows:auto 1fr;min-height:0;text-align:left}
  .rvb.light{--b-bg:#f6f7f9;--b-side:#eef0f3;--b-card:#fff;--b-line:rgba(0,0,0,.1);--b-tx:#14161a;--b-tx2:#4a505b;--b-tx3:#737a86;--b-acc:#2f5fe0;--b-accbg:rgba(47,95,224,.1)}
  .rvb.sheet{position:fixed;inset:0;z-index:9980}
  .rvb *{box-sizing:border-box;text-transform:none;letter-spacing:normal}
  .rvb-top{display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:1px solid var(--b-line);background:var(--b-side)}
  .rvb-top b{font-size:16px;white-space:nowrap}
  .rvb-top input{flex:1;min-width:0;max-width:420px;margin-left:auto;font:inherit;color:inherit;background:var(--b-card);border:1px solid var(--b-line);border-radius:10px;padding:8px 12px;outline:0}
  .rvb-top input:focus{border-color:var(--b-acc)}
  .rvb button{font:inherit;color:inherit;cursor:pointer;border:1px solid var(--b-line);background:var(--b-card);border-radius:10px;padding:8px 12px;min-height:38px;height:auto;width:auto;box-shadow:none;white-space:normal;line-height:1.3;text-shadow:none;backdrop-filter:none;margin:0}
  .rvb button:hover{border-color:var(--b-acc)}
  .rvb button.acc{background:var(--b-acc);border-color:var(--b-acc);color:#fff;font-weight:600}
  .rvb-body{display:grid;grid-template-columns:272px minmax(0,1fr);min-height:0}
  .rvb-nav{overflow:auto;background:var(--b-side);border-right:1px solid var(--b-line);padding:10px}
  .rvb .rvb-nav button{display:block;width:100%;text-align:left;border:0;background:none;border-radius:10px;padding:9px 11px;margin:0 0 2px;min-height:0}
  .rvb-nav button b{display:block;font-size:15px;font-weight:600}
  .rvb-nav button small{display:block;color:var(--b-tx3);font-size:12.5px;line-height:1.35;margin-top:1px}
  .rvb .rvb-nav button:hover{background:var(--b-card)} .rvb .rvb-nav button.on{background:var(--b-accbg)} .rvb .rvb-nav button.on b{color:var(--b-acc)}
  .rvb-main{overflow:auto;min-height:0}
  .rvb-page{max-width:800px;margin:0 auto;padding:22px 24px 80px}
  .rvb .rvb-page h2{font-size:27px!important;line-height:1.2;margin:0 0 6px!important;font-weight:700!important;color:var(--b-tx)!important;opacity:1!important;text-transform:none!important;letter-spacing:normal!important}
  .rvb .rvb-page h3,.rvb .rvb-page h4{color:var(--b-tx)!important;opacity:1!important;text-transform:none!important;letter-spacing:normal!important}
  .rvb .rvb-page p,.rvb .rvb-page li{text-transform:none;letter-spacing:normal}
  .rvb-page .lead{color:var(--b-tx2);font-size:16px;margin:0 0 14px}
  .rvb-page .who{display:inline-block;font-size:12px;font-weight:600;color:var(--b-acc);background:var(--b-accbg);border-radius:6px;padding:1px 7px;margin-left:6px;vertical-align:2px;white-space:nowrap}
  .rvb-row{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 18px}
  .rvb-toc{margin:0 0 8px;padding:12px 14px;background:var(--b-card);border:1px solid var(--b-line);border-radius:14px}
  .rvb-toc b{display:block;font-size:12.5px;color:var(--b-tx3);font-weight:600;margin-bottom:4px}
  .rvb-toc a{display:block;color:var(--b-tx);text-decoration:none;padding:3px 0;cursor:pointer} .rvb-toc a:hover{color:var(--b-acc)}
  .rvb-toc a small{color:var(--b-tx3)}
  .rvb-map{display:grid;gap:6px;margin:0 0 18px;height:300px}
  .rvb-map button{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;border-radius:10px;padding:6px;min-height:0;line-height:1.25}
  .rvb-map button b{font-size:13.5px} .rvb-map button small{font-size:11.5px;color:var(--b-tx3)}
  .rvb-sec{margin:26px 0 0;padding-top:20px;border-top:1px solid var(--b-line);scroll-margin-top:8px}
  .rvb .rvb-sec h3{font-size:20px!important;margin:0 0 4px!important;font-weight:700!important}
  .rvb-sec>.lead{font-size:15px;margin:0 0 10px}
  .rvb-steps{margin:0 0 12px;padding:10px 14px 10px 34px;background:var(--b-card);border:1px solid var(--b-line);border-radius:12px}
  .rvb-steps li{margin:3px 0}
  .rvb-it{padding:12px 0;border-top:1px dashed var(--b-line);scroll-margin-top:8px}
  .rvb-it:first-of-type{border-top:0}
  .rvb .rvb-it h4{font-size:15.5px!important;margin:0 0 2px!important;font-weight:650!important}
  .rvb-it p{margin:0 0 4px;color:var(--b-tx2)}
  .rvb-it ol{margin:4px 0 6px;padding-left:22px;color:var(--b-tx2)}
  .rvb-it .where{font-size:13.5px;color:var(--b-tx3)} .rvb-it .where b{color:var(--b-tx2);font-weight:600}
  .rvb-it .tip{font-size:13.5px;border-left:3px solid var(--b-acc);padding-left:9px;margin-top:6px}
  .rvb-it button{margin-top:6px;font-size:13.5px;padding:5px 10px;min-height:32px}
  .rvb-it.hit{background:var(--b-accbg);border-radius:10px;padding-left:10px;padding-right:10px;transition:background .3s}
  .rvb-crumb{font-size:12.5px;color:var(--b-tx3);margin:0 0 1px}
  .rvb-res{cursor:pointer} .rvb-res:hover h4{color:var(--b-acc)}
  .rvb-back{display:none}
  .rvb mark{background:none;color:var(--b-acc);font-weight:600}
  @media (max-width:760px){
    .rvb-body{grid-template-columns:1fr}
    .rvb:not(.toc) .rvb-nav{display:none} .rvb.toc .rvb-main{display:none}
    .rvb-nav{border-right:0;padding:12px} .rvb-nav button{padding:12px;border-bottom:1px solid var(--b-line);border-radius:0}
    .rvb .rvb-back{display:inline-block;margin:0 0 14px}
    .rvb-page{padding:14px 16px 90px} .rvb-page h2{font-size:23px}
    .rvb-top{padding:8px 12px;gap:8px} .rvb-top b{font-size:15px}
    .rvb-map{height:auto;grid-auto-rows:minmax(54px,auto)}
  }
  @media print{.rvb-top,.rvb-nav,.rvb-row,.rvb-it button,.rvb-back{display:none!important}.rvb,.rvb-body,.rvb-main{display:block;overflow:visible}}`;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  /** every entry of the book as one line to search: { c, s, i, it, text } */
  function index(book) {
    const out = [];
    for (const c of book) for (const s of c.sections || []) (s.items || []).forEach((it, i) =>
      out.push({ c, s, i, it, text: norm([it.t, it.what, it.where, (it.how || []).join(' '), it.tip, (it.k || []).join(' '), s.title].join(' ')) }));
    return out;
  }
  /** the entries that hold every word of the question (the title counts more) */
  function search(book, q) {
    const words = norm(q).split(/\s+/).filter(w => w.length > 1); if (!words.length) return [];
    return index(book).filter(x => words.every(w => x.text.includes(w)))
      .map(x => ({ ...x, score: words.filter(w => norm(x.it.t).includes(w)).length })).sort((a, b) => b.score - a.score).slice(0, 60);
  }
  const itemId = (c, s, i) => `rvb-${c.id}-${s.id}-${i}`;
  const whoTag = w => w ? `<span class="who">${esc(w)}</span>` : '';

  function build(root, { book = [], at, onShow, onTour, onClose, sheet } = {}) {
    if (!document.getElementById('rvbCss')) { const st = document.createElement('style'); st.id = 'rvbCss'; st.textContent = CSS; document.head.append(st); }
    const light = document.documentElement.classList.contains('light') || document.documentElement.dataset.theme === 'light';
    root.className = 'rvb' + (sheet ? ' sheet' : '') + (light ? ' light' : '');
    root.innerHTML = `<div class="rvb-top"><b>📖 Ghidul Reverb</b><input type="search" placeholder="Caută în ghid: fundal, ton, telecomandă…" aria-label="Caută în ghid">${sheet ? '<button data-x aria-label="Închide ghidul">Închide</button>' : ''}</div>
      <div class="rvb-body"><nav class="rvb-nav" aria-label="Cuprins"></nav><div class="rvb-main"><div class="rvb-page"></div></div></div>`;
    const nav = root.querySelector('.rvb-nav'), main = root.querySelector('.rvb-main'), page = root.querySelector('.rvb-page'), q = root.querySelector('input');
    let cur = null;
    nav.innerHTML = book.map(c => `<button data-c="${esc(c.id)}"><b>${esc(c.icon || '')} ${esc(c.title)}</b><small>${esc(c.sub || '')}</small></button>`).join('');

    function itemHtml(c, s, it, i) {
      return `<article class="rvb-it" id="${itemId(c, s, i)}"><h4>${esc(it.t)}${whoTag(it.who)}</h4>
        ${it.what ? `<p>${esc(it.what)}</p>` : ''}${(it.how || []).length ? `<ol>${it.how.map(h => `<li>${esc(h)}</li>`).join('')}</ol>` : ''}
        ${it.where ? `<p class="where"><b>Unde:</b> ${esc(it.where)}</p>` : ''}${it.tip ? `<p class="tip">${esc(it.tip)}</p>` : ''}
        ${it.show && onShow ? `<button data-show="${esc(c.id)}|${esc(s.id)}|${i}">Arată-mi în aplicație</button>` : ''}</article>`;
    }
    function chapter(id, secId, itemIdx) {
      const c = book.find(x => x.id === id) || book[0]; if (!c) return;
      cur = c; store.set('rv.book.at', c.id); root.classList.remove('toc');
      nav.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.c === c.id));
      const secs = c.sections || [];
      page.innerHTML = `<button class="rvb-back" data-toc>‹ Cuprins</button><h2>${esc(c.icon || '')} ${esc(c.title)}${whoTag(c.who)}</h2><p class="lead">${esc(c.lead || '')}</p>
        ${c.tour && onTour ? `<div class="rvb-row"><button class="acc" data-tour="${esc(c.tour)}">▶ Arată-mi pe ecran, pas cu pas</button></div>` : ''}
        ${c.map ? `<div class="rvb-map" style="grid-template-columns:${esc(c.map.cols)};grid-template-rows:${esc(c.map.rows)}">${c.map.areas.map(a => `<button data-sec="${esc(a.to)}" style="grid-area:${esc(a.area)}"><b>${esc(a.label)}</b>${a.sub ? `<small>${esc(a.sub)}</small>` : ''}</button>`).join('')}</div>` : ''}
        ${secs.length > 2 ? `<div class="rvb-toc"><b>În acest capitol</b>${secs.map(s => `<a data-sec="${esc(s.id)}">${esc(s.title)} <small>· ${(s.items || []).length ? (s.items.length + (s.items.length === 1 ? ' lucru' : ' lucruri')) : 'pași'}</small></a>`).join('')}</div>` : ''}
        ${secs.map(s => `<section class="rvb-sec" id="rvb-${esc(c.id)}-${esc(s.id)}"><h3>${esc(s.title)}${whoTag(s.who)}</h3>${s.lead ? `<p class="lead">${esc(s.lead)}</p>` : ''}
          ${(s.steps || []).length ? `<ol class="rvb-steps">${s.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
          ${(s.items || []).map((it, i) => itemHtml(c, s, it, i)).join('')}</section>`).join('')}`;
      const target = secId ? page.querySelector(itemIdx != null ? '#' + CSS_.escape(itemId(c, { id: secId }, itemIdx)) : '#' + CSS_.escape(`rvb-${c.id}-${secId}`)) : null;
      if (target) { target.scrollIntoView({ block: 'start' }); if (itemIdx != null) { target.classList.add('hit'); setTimeout(() => target.classList.remove('hit'), 2600); } }
      else main.scrollTop = 0;
    }
    function results(text) {
      const hits = search(book, text); root.classList.remove('toc');
      nav.querySelectorAll('button').forEach(b => b.classList.remove('on'));
      page.innerHTML = `<button class="rvb-back" data-toc>‹ Cuprins</button><h2>Caut: ${esc(text)}</h2><p class="lead">${hits.length ? hits.length + (hits.length === 1 ? ' loc găsit' : ' locuri găsite') : 'Nimic găsit. Încearcă alt cuvânt (de ex. „fundal”, „ton”, „QR”).'}</p>
        ${hits.map(x => `<article class="rvb-it rvb-res" data-go="${esc(x.c.id)}|${esc(x.s.id)}|${x.i}"><p class="rvb-crumb">${esc(x.c.title)} › ${esc(x.s.title)}</p><h4>${esc(x.it.t)}</h4>${x.it.what ? `<p>${esc(x.it.what)}</p>` : ''}${x.it.where ? `<p class="where"><b>Unde:</b> ${esc(x.it.where)}</p>` : ''}</article>`).join('')}`;
      main.scrollTop = 0;
    }
    root.addEventListener('click', e => {
      const t = e.target.closest('[data-c],[data-sec],[data-toc],[data-x],[data-tour],[data-show],[data-go]'); if (!t || !root.contains(t)) return;
      if (t.dataset.c) { q.value = ''; chapter(t.dataset.c); }
      else if (t.dataset.sec) page.querySelector('#' + CSS_.escape(`rvb-${cur.id}-${t.dataset.sec}`))?.scrollIntoView({ block: 'start' });
      else if ('toc' in t.dataset) { q.value = ''; root.classList.add('toc'); }
      else if ('x' in t.dataset) onClose?.();
      else if (t.dataset.tour) { onClose?.(); onTour(t.dataset.tour); }
      else if (t.dataset.show) { const [ci, si, i] = t.dataset.show.split('|'); const it = book.find(c => c.id === ci)?.sections.find(s => s.id === si)?.items[+i]; onClose?.(); if (it) onShow(it.show, it); }
      else if (t.dataset.go) { const [ci, si, i] = t.dataset.go.split('|'); q.value = ''; chapter(ci, si, +i); }
    });
    let timer; q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { const v = q.value.trim(); if (v.length > 1) results(v); else if (cur) chapter(cur.id); }, 140); });
    const [c0, s0] = String(at || '').split('/');
    const first = book.find(c => c.id === c0) ? c0 : book.find(c => c.id === store.get('rv.book.at'))?.id;
    chapter(first || book[0]?.id, s0);
    if (!at && !first && matchMedia('(max-width:760px)').matches) root.classList.add('toc');   // on a phone: the contents first
    return { chapter, search: results };
  }
  const CSS_ = window.CSS && CSS.escape ? CSS : { escape: s => String(s).replace(/[^\w-]/g, '\\$&') };

  let sheetEl = null;
  function close() { if (!sheetEl) return; sheetEl.remove(); sheetEl = null; removeEventListener('keydown', onKey, true); }
  function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }
  function open(opts = {}) {
    close(); sheetEl = document.createElement('div'); sheetEl.setAttribute('role', 'dialog'); sheetEl.setAttribute('aria-label', 'Ghidul Reverb');
    document.body.append(sheetEl); addEventListener('keydown', onKey, true);
    return build(sheetEl, { ...opts, sheet: true, onClose: close });
  }
  window.RvBook = { open, close, mount: (el, opts) => build(el, opts), search, index, isOpen: () => !!sheetEl };
})();
