// 🧩 Scena aranjată cum vrei: elemente puse oriunde pe ecranul de scenă (versurile acum, următorul slide, ceasul, timerele,
// mesajul, programul, notițele, toată cântarea cu acorduri, ecranul din sală…). Ideea e din ProPresenter (Stage Layouts);
// codul e al nostru. Un singur desenator pentru ecranul de scenă și pentru editor: ce aranjezi e ce se vede.
// Pozițiile sunt în % din ecran, literele în cqh (1 = 1% din înălțimea ecranului), ca să arate la fel pe orice ecran.

import { esc, fillMessage, ytFrame, ytSync } from '/client.js';
import { chordLineToHtml, sectionColor, guessKey, stripChords, noMarks } from '/core/song.js';

export const TYPES = {
  now:       { name: 'Versurile acum',        icon: '🎤', size: 6,   w: 94, h: 50 },
  next:      { name: 'Slide-ul următor',       icon: '⏭', size: 3.6, w: 94, h: 22, color: '#9aa0a6' },
  chart:     { name: 'Toată cântarea',         icon: '🎼', size: 2.6, w: 46, h: 80 },
  clock:     { name: 'Ceasul',                 icon: '🕘', size: 7,   w: 22, h: 12 },
  timer:     { name: 'Timpul momentului',      icon: '⏱', size: 7,   w: 22, h: 12 },
  service:   { name: 'Timpul slujbei',         icon: '⛪', size: 5,   w: 26, h: 10 },
  countdown: { name: 'Numărătoarea',           icon: '⏳', size: 8,   w: 30, h: 14 },
  message:   { name: 'Mesajul pentru scenă',   icon: '💬', size: 4.5, w: 94, h: 10, color: '#000000', bg: '#f5b301' },
  title:     { name: 'Titlul și tonul',        icon: '🏷', size: 3.6, w: 60, h: 8 },
  group:     { name: 'Secțiunea (V1, C…)',     icon: '🟧', size: 4,   w: 22, h: 8 },
  nextgroup: { name: 'Secțiunea următoare',    icon: '🟦', size: 4,   w: 22, h: 8, color: '#9aa0a6' },
  slideno:   { name: 'Numărul slide-ului',     icon: '#',  size: 3.6, w: 14, h: 8, color: '#9aa0a6' },
  program:   { name: 'Programul care urmează', icon: '📋', size: 3,   w: 94, h: 8, color: '#c9ced6' },
  notes:     { name: 'Notițele',               icon: '📝', size: 3.4, w: 46, h: 30, color: '#ffd60a' },
  text:      { name: 'Text scris de tine',     icon: '✏️', size: 4,   w: 40, h: 10 },
  mirror:    { name: 'Ecranul din sală',       icon: '🪞', size: 0,   w: 32, h: 30 },
  box:       { name: 'Dreptunghi (culoare)',   icon: '▭', size: 0,   w: 100, h: 10, bg: '#323841' },
};

const uid = () => Math.random().toString(36).slice(2, 10);
export function newElement(type, extra = {}) {
  const t = TYPES[type] || TYPES.text;
  return { id: uid(), type, x: Math.round((100 - t.w) / 2), y: Math.round((100 - t.h) / 2), w: t.w, h: t.h, size: t.size,
    color: t.color || '#ffffff', bg: t.bg || '', align: ['clock', 'timer', 'service', 'countdown', 'slideno', 'group'].includes(type) ? 'center' : 'left',
    valign: type === 'now' || type === 'chart' ? 'top' : 'middle', chords: true, labels: true, ...(type === 'text' ? { text: 'Text' } : {}), ...(type === 'program' ? { count: 3 } : {}), ...extra };
}

/** Ready layouts, to start from (the church changes them as it likes). */
export function templates() {
  const L = (name, els) => ({ id: uid(), name, bg: '#0b0b0d', els: els.map(([t, x, y, w, h, extra]) => newElement(t, { x, y, w, h, ...(extra || {}) })) });
  return [
    L('Trupa: versuri + următorul', [['title', 3, 2, 52, 8], ['slideno', 56, 2, 12, 8], ['timer', 68, 2, 14, 8, { size: 5 }], ['clock', 83, 2, 14, 8, { size: 5 }],
      ['now', 3, 12, 94, 52], ['next', 3, 65, 94, 22], ['program', 3, 89, 94, 9]]),
    L('Ecran mic: versuri cât încap', [['title', 0, 0, 80, 6, { size: 4 }], ['timer', 80, 0, 20, 6, { size: 4 }], ['now', 0, 6, 100, 62, { size: 30, align: 'center', valign: 'middle' }], ['next', 0, 68, 100, 32, { size: 30, align: 'center', valign: 'middle', color: '#4d96e0' }]]),
    L('Doar versuri mari', [['now', 3, 4, 94, 84, { size: 8, align: 'center', valign: 'middle', chords: false }], ['clock', 80, 89, 18, 9, { size: 4.5 }]]),
    L('Muzicieni: acorduri', [['chart', 2, 11, 60, 87, { size: 2.8 }], ['title', 2, 2, 60, 8], ['now', 64, 11, 34, 46, { size: 4 }], ['next', 64, 58, 34, 22, { size: 3 }], ['clock', 64, 82, 16, 14, { size: 5 }], ['timer', 81, 82, 17, 14, { size: 5 }]]),
    // 🎤 10 Dec 2026, for the band at the back: the lyrics as big as they fit, the next slide under them, a thin row with
    // the moment before and the ones after; on top the title · key · soloist and a big timer that changes colour when over
    L('Trupa: versuri mari', [['title', 0, 0, 74, 9, { size: 6, bold: true }], ['timer', 74, 0, 26, 9, { size: 7.5 }],
      ['now', 0.5, 9, 99, 61, { size: 30, fit: 'fill', align: 'center', valign: 'middle' }], ['next', 0.5, 70, 99, 22, { size: 30, fit: 'fill', align: 'center', valign: 'middle', color: '#7fb2ff' }],
      ['program', 1, 92, 98, 8, { size: 4.4, count: 2, prev: true, color: '#c9ced6' }]]),
    L('Predicator', [['now', 3, 4, 60, 60, { size: 5 }], ['notes', 3, 66, 60, 30], ['clock', 66, 4, 31, 22, { size: 11 }], ['timer', 66, 28, 31, 22, { size: 11 }], ['message', 66, 52, 31, 20, { size: 4 }], ['next', 66, 74, 31, 22, { size: 3 }]]),
    L('Ceasuri mari', [['clock', 5, 10, 90, 40, { size: 26 }], ['timer', 5, 55, 44, 30, { size: 14 }], ['service', 51, 55, 44, 30, { size: 10 }]]),
  ];
}

export const CSS = `
.sl-box{position:absolute;inset:0;container-type:size;overflow:hidden;font-family:var(--sl-font,"Helvetica Neue",Arial,sans-serif)}
.sl{position:absolute;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;padding:.6cqh 1cqw;line-height:1.15;border-radius:1cqh}
.sl .in{width:100%} .sl.c{text-align:center} .sl.r{text-align:right}
.sl.c .line{justify-content:center} .sl.r .line{justify-content:flex-end}
.sl .line{display:flex;flex-wrap:wrap;align-items:flex-end;margin-bottom:.2em}   /* 10 Dec 2026: was .14em, a bit of air between a lyric line and the chords of the next */ .sl .w{display:inline-flex;align-items:flex-end;white-space:nowrap} .sl .seg{text-align:left} .sl .seg.j i{display:flex} .sl .seg.j i::after{content:"";flex:1;height:.07em;background:currentColor;opacity:.45;align-self:center} .sl .seg{background:none!important;box-shadow:none!important;padding:0!important;border-radius:0!important;display:inline-flex;flex-direction:column;white-space:pre} .sl .seg b{color:var(--chord,#f5b301);font-size:.7em;height:1.2em;line-height:1.2em;font-weight:700;margin-bottom:.12em} .sl .seg i{font-style:normal} .sl .seg b .nn{font-size:1em;font-weight:700;opacity:1}   /* 🔢 10 Dec 2026: the number (1) as big as its chord (was smaller and faint) */ .sl .ly{white-space:pre-wrap} .sl .ly.nc{white-space:normal}
.sl .lab{font-size:.5em;text-transform:uppercase;letter-spacing:.08em;margin-bottom:.25em;color:var(--lc,#f5b301)} .sl .lab .up{color:#8a8f95;margin-right:.6em}
.sl .num{font-variant-numeric:tabular-nums;font-weight:700;white-space:nowrap}
.sl.t1{background:#f5d90a!important;color:#111!important} .sl.t2{background:#ff8c1a!important;color:#111!important} .sl.t3{background:#e5243b!important;color:#fff!important}
.sl .media{width:100%;height:100%;object-fit:contain;display:block} .sl-full{position:absolute;inset:0;z-index:40;background:#000} .sl-full .media{width:100%;height:100%;object-fit:contain;display:block} .sl iframe{width:100%;height:100%;border:0;display:block;pointer-events:none}
.sl .sec{margin-top:.5em;padding-top:.4em;border-top:1px solid rgba(255,255,255,.2);font-size:.75em;opacity:.8}
.sl .prog{display:flex;gap:1.6em;white-space:nowrap;align-items:baseline} .sl .prog .pv{opacity:.55} .sl .prog .pv+span::before{content:"";margin:0} .sl .prog small{opacity:.6;font-size:.8em;margin-left:.4em} .sl .prog span+span::before{content:"›";opacity:.4;margin-right:1.2em}
.sl .cols{columns:2;column-gap:1.4em} .sl .blk{break-inside:avoid;margin-bottom:.5em} .sl .blk.on{background:rgba(245,179,1,.14);border-radius:.3em;box-shadow:0 0 0 .25em rgba(245,179,1,.14)}
.sl-edit .sl{cursor:move;touch-action:none;outline:1px dashed rgba(255,255,255,.25)} .sl-edit .sl:hover{outline-color:rgba(120,180,255,.8)}
.sl-edit .sl.sel{outline:2px solid #4da3ff;outline-offset:1px;z-index:5} .sl-edit .sl .h{display:none}
.sl-edit .sl.sel .h{display:block;position:absolute;right:0;bottom:0;width:14px;height:14px;border-radius:4px;background:#4da3ff;cursor:nwse-resize}
.sl-edit .sl .ph{opacity:.45;font-style:italic}
.sl-guide{position:absolute;background:#ff2d95;z-index:9;pointer-events:none}
`;
let cssOn = false;
export function ensureCss() { if (cssOn) return; cssOn = true; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }

const KIND = { sermon: 'Predică', prayer: 'Rugăciune', announcement: 'Anunțuri', reading: 'Citire', other: '', media: 'Prezentare', bible: 'Biblia' };
const mmss = s => { s = Math.abs(Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const hms = s => { s = Math.abs(Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
const isVideo = src => /\.(mp4|webm|mov)$/i.test(src);
// 🎸 the stage settings apply to every arrangement too: chords hidden in one click, 🔢 their numbers in the key
let OPT = { chords: true, key: '' };
const lines = (sl, chords) => sl.bible ? sl.lines.map(esc).join('<br>') : sl.lines.map(noMarks).map(l => `<div class="line">${chords && OPT.chords ? chordLineToHtml(l, esc, OPT.key, true) : `<span class="ly nc">${esc(stripChords(l))}</span>`}</div>`).join('');
const slideHtml = (sl, e) => !sl ? '' : sl.image
  ? (isVideo(sl.image) ? `<video class="media" src="${esc(sl.image)}" muted autoplay loop playsinline></video>` : `<img class="media" src="${esc(sl.image)}" alt="">`)
  : (e.labels !== false && sl.label ? `<div class="lab" style="--lc:${sectionColor(sl.label)}">${esc(sl.label)}${sl.bible ? ' · ' + esc(sl.bible) : ''}</div>` : '') + lines(sl, e.chords !== false)
    + (sl.second?.lines?.some(Boolean) ? `<div class="sec">${sl.second.lines.map(esc).join('<br>')}</div>` : '');

/** What one element shows now. `x` = { S, L, item, slides, skew, edit }. Returns { html, cls } (cls: timer colors, hidden). */
function content(e, x) {
  const { S, L, item, slides = [], skew = 0, edit } = x, now = Date.now() + skew, ph = t => edit ? `<span class="ph">${t}</span>` : '';
  const st = S?.display?.stage || {};
  OPT = { chords: st.chords !== false, key: st.numbers && item?.kind === 'song' ? (item.key || item.origKey || guessKey(slides.map(z => (z.lines || []).join(' ')).join(' '))) : '' };
  const sl = L && !L.pre ? slides[L.slide] : null;
  switch (e.type) {
    case 'now': return { html: L?.pre ? `<div class="lab"><span class="up">Gol</span></div><div style="opacity:.55">${esc(item?.title || '')}</div>` : slideHtml(sl, e) || ph('Versurile de acum') };
    case 'next': {
      const n = L ? slides[L.pre ? 0 : L.slide + 1] : null, ni = S?.setlist?.[(L?.item ?? -1) + 1];
      const up = e.labels !== false ? `<span class="up">Urmează</span>` : '';
      if (n) return { html: n.image ? `<div class="lab">${up}</div>${isVideo(n.image) ? '▶ video' : `<img class="media" style="height:80%" src="${esc(n.image)}" alt="">`}`
        : `<div class="lab" style="--lc:${sectionColor(n.label || '')}">${up}${esc(n.label || '')}</div>${lines(n, e.chords !== false)}` };
      return { html: ni ? `<div class="lab">${up}</div>${esc(ni.title || KIND[ni.kind] || '')}` : ph('Slide-ul următor') };
    }
    case 'chart': {
      if (!slides.length || slides[0]?.image) return { html: ph('Toată cântarea, cu acorduri') };
      return { html: `<div class="cols">${slides.map((s2, i) => `<div class="blk${L && !L.pre && i === L.slide ? ' on' : ''}">${s2.label ? `<div class="lab" style="--lc:${sectionColor(s2.label)}">${esc(s2.label)}</div>` : ''}${lines(s2, e.chords !== false)}</div>`).join('')}</div>` };
    }
    case 'clock': return { html: `<span class="num">${new Date(now).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', ...(e.seconds ? { second: '2-digit' } : {}) })}</span>` };
    case 'timer': {
      if (!item || !S?.live?.since) return { html: edit ? '<span class="num">4:59</span>' : '', hide: !edit };
      const used = (now - S.live.since) / 1000, plan = (Number(item.minutes) || 0) * 60;
      if (!plan) return { html: `<span class="num">${mmss(used)}</span>` };
      const left = plan - used;
      return { html: `<span class="num">${left >= 0 ? '' : '+'}${mmss(left)}</span>`, cls: left < 0 ? 't3' : left <= plan * 0.1 ? 't2' : left <= plan * 0.25 ? 't1' : '' };
    }
    case 'service': {
      const total = (Number(S?.service?.timerMinutes) || (S?.setlist || []).reduce((a, y) => a + (Number(y.minutes) || 0), 0)) * 60;
      if (!total) return { html: ph('Slujba 1:30:00'), hide: !edit };
      if (!S.live.serviceStart) return { html: `<span class="num" style="opacity:.6">⛪ ${hms(total)}</span>` };
      const left = total - (now - S.live.serviceStart) / 1000;
      return { html: `<span class="num">⛪ ${left < 0 ? '+' : ''}${hms(left)}</span>`, cls: left < 0 ? 't3' : left <= 180 ? 't2' : left <= 300 ? 't1' : '' };
    }
    case 'countdown': {
      const c = S?.live?.countdown; if (!c || c.screens === 'main' || c.to <= now) return { html: edit ? '<span class="num"><i data-ic="hourglass"></i> 4:59</span>' : '', hide: !edit };
      const left = Math.ceil((c.to - now) / 1000); return { html: `<span class="num">${esc(c.label || '')} ${mmss(left)}</span>`, cls: left <= 60 ? 't1' : '' };
    }
    case 'message': { const m = S?.live?.message && S.live.messageTo !== 'main' ? fillMessage(S.live.message, S) : ''; return { html: m ? esc(m) : ph('Mesajul pentru scenă'), hide: !m && !edit }; }
    case 'title': return { html: L?.item === -2 ? `<b>${esc(L.title || 'Biblia')}</b>` : item ? `<b>${esc(item.title || KIND[item.kind] || '')}</b>${item.key ? ' · ton ' + esc(item.key) : ''}${item.leader ? ' · ' + esc(item.leader) : ''}` : ph('Titlul · ton G') };
    case 'group': case 'nextgroup': {
      const s2 = e.type === 'group' ? sl : L ? slides[L.pre ? 0 : L.slide + 1] : null, lb = s2?.label || '';
      if (!lb) return { html: ph(e.type === 'group' ? 'Refren' : 'Strofa 2') };
      return e.secBg ? { html: `<b>${esc(lb)}</b>`, bg: sectionColor(lb) } : { html: `<b style="color:${sectionColor(lb)}">${esc(lb)}</b>` };
    }
    case 'box': return { html: '' };
    case 'slideno': return { html: L && slides.length ? `<span class="num">${L.pre ? 'Gol' : e.remain ? `${slides.length - L.slide - 1}` : e.total ? `${slides.length}` : `${L.slide + 1} / ${slides.length}`}</span>` : ph(e.remain ? '5' : '3 / 8') };
    case 'program': {
      const ahead = (S?.setlist || []).slice((L?.item ?? -1) + 1, (L?.item ?? -1) + 1 + (e.count || 3));
      const pv = e.prev && L?.item > 0 ? S.setlist[L.item - 1] : null;   // ← 10 Dec 2026: the moment before too, faint, at the start of the row
      if (pv) return { html: `<div class="prog"><span class="pv">← ${esc(pv.title || KIND[pv.kind] || '')}</span>${e.labels !== false && ahead.length ? '<span style="opacity:.6;font-size:.8em;text-transform:uppercase">Urmează</span>' : ''}${ahead.map(y => `<span><b>${esc(y.title || KIND[y.kind] || '')}</b><small>${[y.key ? 'ton ' + y.key : '', y.leader || ''].filter(Boolean).map(esc).join(' · ')}</small></span>`).join('')}</div>` };
      return { html: ahead.length ? `<div class="prog">${e.labels !== false ? '<span style="opacity:.6;font-size:.8em;text-transform:uppercase">În program</span>' : ''}${ahead.map(y => `<span><b>${esc(y.title || KIND[y.kind] || '')}</b><small>${[y.key ? 'ton ' + y.key : '', y.minutes ? y.minutes + ' min' : ''].filter(Boolean).map(esc).join(' · ')}</small></span>`).join('')}</div>` : ph('În program: …') };
    }
    case 'notes': { const n = [sl?.notes, typeof item?.notes === 'string' ? item.notes : (item?.notes || []).join?.('\n')].filter(Boolean).join('\n'); return { html: n ? esc(n).replace(/\n/g, '<br>') : ph('Notițele momentului') }; }
    case 'text': return { html: esc(e.text || '').replace(/\n/g, '<br>') };
    case 'mirror': return { html: '', mirror: true };
  }
  return { html: '' };
}

const hex2rgba = (h, a) => { const m = /^#([0-9a-f]{6})$/i.exec(h || ''); if (!m) return ''; const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
/** Draws (or updates) a layout inside `box`. Elements are kept between calls, so only their insides change. */
export function renderStage(box, layout, x) {
  ensureCss();
  box.classList.add('sl-box'); box.style.background = layout?.bg || '#0b0b0d';
  const els = layout?.els || [], keep = new Set(els.map(e => e.id));
  // 🖼 a presentation slide (the sermon's pictures) fills the whole stage screen; the clocks and the message stay on top
  const cur = x.L && !x.L.pre ? (x.slides || [])[x.L.slide] : null, full = !x.edit && !!cur?.image && layout?.fullSlides !== false;
  let fs = box.querySelector(':scope>.sl-full');
  if (full) {
    if (!fs) { fs = document.createElement('div'); fs.className = 'sl-full'; box.append(fs); }
    if (fs.dataset.src !== cur.image) { fs.dataset.src = cur.image; fs.innerHTML = cur.yt ? '' : isVideo(cur.image) ? `<video class="media" src="${esc(cur.image)}" muted autoplay playsinline></video>` : `<img class="media" src="${esc(cur.image)}" alt="">`; }
    if (cur.yt) { const f = fs.querySelector('iframe.yt') || fs.appendChild(ytFrame(cur.yt, true)); ytSync(f, x.S?.live?.video, x.skew || 0, true); }   // ▶ YouTube, muted, on the hall's clock
    fs.hidden = false;
  } else if (fs) { fs.hidden = true; fs.querySelector('iframe.yt')?.remove(); fs.dataset.src = ''; }
  const onTop = ['clock', 'timer', 'service', 'countdown', 'message'];
  for (const el of [...box.querySelectorAll(':scope>.sl')]) if (!keep.has(el.dataset.id)) el.remove();
  els.forEach((e, i) => {
    let el = box.querySelector(`:scope>.sl[data-id="${e.id}"]`);
    if (!el) { el = document.createElement('div'); el.className = 'sl'; el.dataset.id = e.id; el.innerHTML = '<div class="in"></div><i class="h"></i>'; box.append(el); }
    const c = content(e, x);
    el.className = 'sl' + (e.align === 'center' ? ' c' : e.align === 'right' ? ' r' : '') + (c.cls ? ' ' + c.cls : '') + (x.selected === e.id ? ' sel' : '');
    Object.assign(el.style, { left: e.x + '%', top: e.y + '%', width: e.w + '%', height: e.h + '%', color: e.color || '#fff', zIndex: full && onTop.includes(e.type) ? 50 + i : i + 1,
      background: c.bg ? c.bg : e.bg ? hex2rgba(e.bg, e.bgAlpha ?? 1) : 'transparent', justifyContent: { top: 'flex-start', bottom: 'flex-end' }[e.valign] || 'center',
      fontFamily: e.font ? `"${e.font}", var(--sl-font)` : '', opacity: e.opacity ?? '', transform: e.rot ? `rotate(${e.rot}deg)` : '',
      border: e.border ? `${e.border}cqh solid ${e.borderColor || '#ffffff'}` : '', borderRadius: e.radius != null ? e.radius + 'cqh' : '', textTransform: e.upper ? 'uppercase' : '',
      display: c.hide || (full && !onTop.includes(e.type)) ? 'none' : 'flex', fontWeight: e.bold === false ? 400 : 700 });   // „Litere groase” = really bold (10 Dec 2026: it was 500 for the lyrics, too thin from the stage)
    const inn = el.firstChild;
    if (c.mirror) { if (!inn.querySelector('iframe')) inn.innerHTML = '<iframe src="/main.html?mirror=1" title="Sala"></iframe>'; inn.style.height = '100%'; return; }
    if (inn.dataset.h !== c.html) { inn.dataset.h = c.html; inn.innerHTML = c.html; inn.dataset.fit = ''; }
    inn.style.height = /class="media"/.test(c.html) ? '100%' : '';                 // a picture fits its box instead of spilling out of it
    // the letters get smaller until everything fits in its box (never bigger than what was chosen)
    const key = c.html.length + ':' + e.size + ':' + e.w + ':' + e.h + ':' + box.clientHeight + ':' + (e.fit || '') + ':' + (e.font || '');
    if (inn.dataset.fit === key || c.hide) return;
    inn.dataset.fit = key;
    const H = box.clientHeight || 1080;
    const over = () => inn.scrollHeight > el.clientHeight + 1 || inn.scrollWidth > el.clientWidth + 1;
    if (e.fit === 'fill') {   // 'fill': as big as the box lets (10 Dec 2026: found exactly, it used to stop up to 8 % short)
      let lo = 6, hi = Math.max(e.size * H / 100, el.clientHeight); inn.style.fontSize = hi + 'px';
      if (over()) { for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; inn.style.fontSize = m + 'px'; if (over()) hi = m; else lo = m; } inn.style.fontSize = lo + 'px'; }
      return;
    }
    let px = e.size * H / 100; inn.style.fontSize = px + 'px';
    for (let k = 0; k < 40 && (inn.scrollHeight > el.clientHeight + 1 || inn.scrollWidth > el.clientWidth + 1) && px > 6; k++) { px *= 0.92; inn.style.fontSize = px + 'px'; }
  });
  // 🎤 the lyrics stay the biggest: a filled next slide gets at most 80 % of the letters of the lyrics now (10 Dec 2026)
  const nowE = els.find(e => e.type === 'now' && e.fit === 'fill'), nowIn = nowE && box.querySelector(`:scope>.sl[data-id="${nowE.id}"]>.in`);
  const cap = nowIn && parseFloat(nowIn.style.fontSize) * 0.8;
  if (cap) for (const e of els.filter(e => e.type === 'next' && e.fit === 'fill')) { const n = box.querySelector(`:scope>.sl[data-id="${e.id}"]>.in`); if (n && parseFloat(n.style.fontSize) > cap) n.style.fontSize = cap + 'px'; }
}

/** The editor: drag, resize, snap to the middle and to the other elements; the panel on the right edits the selected one. */
export class StageEditor {
  constructor(box, layout, { onChange = () => {}, onSelect = () => {}, ctx = () => ({}) } = {}) {
    this.box = box; this.layout = structuredClone(layout); this.onChange = onChange; this.onSelect = onSelect; this.ctx = ctx; this.sel = null;
    this.past = []; this.future = [];
    box.classList.add('sl-edit');
    box.addEventListener('pointerdown', e => this.down(e));
    this.draw();
  }
  draw() { renderStage(this.box, this.layout, { ...this.ctx(), edit: true, selected: this.sel }); }
  get el() { return this.layout.els.find(e => e.id === this.sel) || null; }
  record() { this.past.push(JSON.stringify(this.layout)); if (this.past.length > 80) this.past.shift(); this.future = []; }
  undo() { if (!this.past.length) return; this.future.push(JSON.stringify(this.layout)); this.layout = JSON.parse(this.past.pop()); this.changed(); }
  redo() { if (!this.future.length) return; this.past.push(JSON.stringify(this.layout)); this.layout = JSON.parse(this.future.pop()); this.changed(); }
  changed() { this.draw(); this.onChange(this.layout); }
  select(id) { this.sel = id; this.draw(); this.onSelect(this.el); }
  add(type) { this.record(); const e = newElement(type); this.layout.els.push(e); this.sel = e.id; this.changed(); this.onSelect(e); }
  remove() { if (!this.sel) return; this.record(); this.layout.els = this.layout.els.filter(e => e.id !== this.sel); this.sel = null; this.changed(); this.onSelect(null); }
  duplicate() { const e = this.el; if (!e) return; this.record(); const c = { ...structuredClone(e), id: uid(), x: Math.min(100 - e.w, e.x + 3), y: Math.min(100 - e.h, e.y + 3) }; this.layout.els.push(c); this.sel = c.id; this.changed(); this.onSelect(c); }
  order(dir) { const i = this.layout.els.findIndex(e => e.id === this.sel); if (i < 0) return; const j = dir > 0 ? this.layout.els.length - 1 : 0; this.record(); const [e] = this.layout.els.splice(i, 1); this.layout.els.splice(j, 0, e); this.changed(); }
  set(k, v) { const e = this.el; if (!e) return; this.record(); e[k] = v; this.changed(); }
  nudge(dx, dy) { const e = this.el; if (!e) return; this.record(); e.x = Math.max(0, Math.min(100 - e.w, e.x + dx)); e.y = Math.max(0, Math.min(100 - e.h, e.y + dy)); this.changed(); }
  down(ev) {
    const t = ev.target.closest('.sl'); if (!t) { this.select(null); return; }
    ev.preventDefault(); this.select(t.dataset.id); const e = this.el, resize = ev.target.classList.contains('h');
    const r = this.box.getBoundingClientRect(), sx = ev.clientX, sy = ev.clientY, o = { ...e }; let moved = false;
    const others = this.layout.els.filter(z => z.id !== e.id), xs = [0, 50, 100, ...others.flatMap(z => [z.x, z.x + z.w, z.x + z.w / 2])], ys = [0, 50, 100, ...others.flatMap(z => [z.y, z.y + z.h, z.y + z.h / 2])];
    const guides = []; const guide = (v, vert) => { const g = document.createElement('div'); g.className = 'sl-guide'; Object.assign(g.style, vert ? { left: v + '%', top: 0, bottom: 0, width: '1px' } : { top: v + '%', left: 0, right: 0, height: '1px' }); this.box.append(g); guides.push(g); };
    const snap = (v, list, edges) => { for (const p of list) for (const off of edges) if (Math.abs(v + off - p) < 1.2) return [p - off, p]; return [v, null]; };
    const move = m => {
      const dx = (m.clientX - sx) / r.width * 100, dy = (m.clientY - sy) / r.height * 100;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 0.3) return; if (!moved) { this.record(); moved = true; }
      guides.splice(0).forEach(g => g.remove());
      if (resize) { e.w = Math.max(4, Math.min(100 - e.x, o.w + dx)); e.h = Math.max(4, Math.min(100 - e.y, o.h + dy));
        const [w2, gx] = snap(e.x + e.w, xs, [0]); if (gx != null) { e.w = w2 - e.x; guide(gx, true); } const [h2, gy] = snap(e.y + e.h, ys, [0]); if (gy != null) { e.h = h2 - e.y; guide(gy, false); } }
      else { let nx = Math.max(0, Math.min(100 - e.w, o.x + dx)), ny = Math.max(0, Math.min(100 - e.h, o.y + dy));
        const [ax, gx] = snap(nx, xs, [0, e.w, e.w / 2]); if (gx != null) { nx = ax; guide(gx, true); } const [ay, gy] = snap(ny, ys, [0, e.h, e.h / 2]); if (gy != null) { ny = ay; guide(gy, false); }
        e.x = nx; e.y = ny; }
      e.x = Math.round(e.x * 10) / 10; e.y = Math.round(e.y * 10) / 10; e.w = Math.round(e.w * 10) / 10; e.h = Math.round(e.h * 10) / 10;
      this.draw(); this.onSelect(e);
    };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); guides.forEach(g => g.remove()); if (moved) this.onChange(this.layout); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  }
}
