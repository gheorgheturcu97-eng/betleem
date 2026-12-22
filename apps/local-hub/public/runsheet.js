// 📋 Desfășurătorul pe care îl citesc oamenii (22 Dec 2026). One place decides what a person sees of a program, so the PDF from
// the phone, the page printed from the computer and the program on the phone read the same.
// The program holds everything the projection needs (a moment only for „lights out”, the poster on the screens). A person
// reading it needs less: the parts, each moment with who leads it, and the cue as a small line under the moment before it.
//   runSheet(service, { songTitle, structure, news })  →  { rows, total, songs, moments, start, end }
//   runSheetHtml(sheet, { times, band, cues, attr }, esc)  →  the list as HTML (RUNSHEET_CSS styles it; colours from --rs-*)
// Copied to apps/web/core/runsheet.js (guide: cp apps/local-hub/public/runsheet.js apps/web/core/runsheet.js); a test checks.

const EMO = /^[\p{Extended_Pictographic}\u2B1B\u25B6\u23F1\uFE0F\u200D\s]+/u;
/** a title without the sign in front of it (⬛ ✨ ⏱ ▶) */
export const plainTitle = t => String(t || '').replace(EMO, '').replace(/\s+/g, ' ').trim();
const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const clock = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.round(m) % 60).padStart(2, '0')}`;
export const RS_KIND = { sermon: 'Predică', prayer: 'Rugăciune', reading: 'Citire', announcement: 'Anunțuri', bible: 'Biblia', media: 'Video' };

/** a moment that is only a cue: no minutes, nobody leads it, nothing to read or to show („Stingem luminile”) */
export const isCue = it => !!it && it.kind === 'other' && !(Number(it.minutes) > 0) && !it.leader && !it.notes && !it.news
  && !(it.slides || []).length && !it.countdown && !(it.cues || []).length;

/** The program as people read it. A cue moment becomes a note of the moment before it (the same note is not said twice);
 *  the first moment of a part stays a row even when it is a cue. Nothing is written back: the program itself is untouched. */
export function runSheet(service, { songTitle, structure, news } = {}) {
  const items = service?.items || [], rows = [], d = new Date(service?.date || 0);
  const t0 = Number.isFinite(d.getTime()) ? d.getHours() * 60 + d.getMinutes() : 0;
  let at = t0, songs = 0, last = null;
  const note = (r, t) => { t = String(t || '').trim(); if (t && !r.notes.some(x => norm(x) === norm(t))) r.notes.push(t); };
  items.forEach((it, i) => {
    const mins = Math.max(0, Number(it.minutes) || 0);
    if (it.act) { rows.push({ type: 'part', title: plainTitle(it.act) }); last = null; }
    if (isCue(it) && last) { note(last, plainTitle(it.title)); return; }
    const song = it.kind === 'song', title = plainTitle(it.title) || (song ? plainTitle(songTitle?.(it)) : '') || (song ? '' : RS_KIND[it.kind] || '');
    const who = it.leader && !norm(title).includes(norm(it.leader)) ? String(it.leader).trim() : '';
    const kind = !song && RS_KIND[it.kind] && !norm(title).includes(norm(RS_KIND[it.kind])) ? RS_KIND[it.kind] : '';
    last = { type: 'row', i, id: it.id || '', kind: it.kind || 'other', n: song ? ++songs : 0, label: song ? `Piesa ${songs}` : kind, title, who,
      key: song ? String(it.key || '') : '', minutes: mins, at: clock(at), notes: [], cues: (it.cues || []).filter(c => c?.text).map(c => ({ team: c.team || 'Toți', text: c.text })),
      structure: song ? String(structure?.(it) || '') : '', songId: song ? it.songId || '' : '' };
    for (const l of String(it.notes || '').split(/\r?\n/)) note(last, l);
    if (it.kind === 'announcement' && it.news) for (const x of (news ? news(it.news) : String(it.news).split(/\r?\n/).map(l => ({ title: l.replace(/^\s*[•●▪◦*–—-]\s*/, '').trim() })))) {
      if (!x?.title) continue; note(last, `• ${x.title}${x.when?.length ? ` (${x.when.join(', ')})` : ''}`);
      for (const y of x.sub || []) if (y?.title) note(last, `   – ${y.title}${y.when?.length ? ` (${y.when.join(', ')})` : ''}`);
    }
    rows.push(last); at += mins;
  });
  const total = at - t0;
  return { rows, total, songs, moments: rows.filter(r => r.type === 'row').length, start: clock(t0), end: clock(at) };
}

/** The sheet as HTML. times: the hour and the minutes · band: key and structure of the songs · cues: what each team does.
 *  attr(row) → extra attributes on a row's title (the phone opens the song from it). */
export function runSheetHtml(sheet, { times = false, band = false, cues = false, attr } = {}, esc = x => String(x)) {
  let k = 0;
  const body = sheet.rows.map((r,index) => {
    if (r.type === 'part' && attr) {
      k=0;
      let total=0;
      for(let j=index+1;j<sheet.rows.length && sheet.rows[j].type!=='part';j++)total+=sheet.rows[j].minutes;
      return `<button class="rs-part" aria-expanded="true">${esc(r.title)}<span>${total} min</span></button>`;
    }
    if (r.type === 'part') { k = 0; return `<div class="rs-part">${esc(r.title)}</div>`; }
    const sub = [...r.notes.map(n => `<small>${esc(n)}</small>`),
      ...(band && r.structure ? [`<small class="rs-st">${esc(r.structure)}</small>`] : []),
      ...(cues ? r.cues.map(c => `<small class="rs-cue"><b>${esc(c.team)}</b> ${esc(c.text)}</small>`) : [])].join('');
    const name = r.title || r.label;
    return `<div class="rs-row${k++ % 2 ? ' alt' : ''}${r.kind === 'song' ? ' song' : ''}">${times && sheet.total ? `<span class="rs-t">${esc(r.at)}</span>` : ''}
      <span class="rs-l">${r.title ? esc(r.label) : ''}</span><div class="rs-x"><b${attr ? ' ' + attr(r) : ''}>${esc(name)}</b>${r.who ? `<i>${esc(r.who)}</i>` : ''}${sub}</div>
      ${band && r.key ? `<span class="rs-k">${esc(r.key)}</span>` : ''}${times && r.minutes ? `<span class="rs-m">${r.minutes} min</span>` : ''}</div>`;
  }).join('');
  return `<div class="rs">${body || '<p class="rs-none">Programul nu e scris încă.</p>'}</div>`;
}

export const RUNSHEET_CSS = `
.rs{--i:var(--rs-ink,#16171a);--m:var(--rs-mute,#5d6269);--z:var(--rs-zebra,#ececee);--pb:var(--rs-part-bg,#5f6368);--pi:var(--rs-part-ink,#fff);--ln:var(--rs-line,#9a9da3);
  color:var(--i);font-size:var(--rs-size,13px);line-height:1.25;border-top:2px solid var(--i);border-bottom:2px solid var(--i)}
.rs-part{background:var(--pb);color:var(--pi);font-weight:700;font-size:.92em;letter-spacing:.04em;text-transform:uppercase;padding:.34em .8em;break-after:avoid}
.rs-row{display:flex;gap:.7em;align-items:baseline;padding:.34em .6em;border-top:1px solid var(--ln);break-inside:avoid}
.rs-part+.rs-row,.rs-row:first-child{border-top:0} .rs-row.alt{background:var(--z)}
.rs-t{flex:none;width:3.1em;font-variant-numeric:tabular-nums;color:var(--m);font-size:.92em}
.rs-l{flex:none;width:5.4em;font-size:.78em;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--m)}
.rs-x{flex:1;min-width:0} .rs-x b{font-weight:700} .rs-x i{font-style:normal;color:var(--m);margin-left:.6em}
.rs-x small{display:block;font-size:.88em;color:var(--m);white-space:pre-wrap;margin-top:.08em} .rs-x small.rs-st{font-variant-numeric:tabular-nums}
.rs-x small.rs-cue b{font-weight:700;color:var(--i);margin-right:.3em;font-size:.9em;text-transform:uppercase;letter-spacing:.03em}
.rs-k{flex:none;font-weight:700;font-size:.92em} .rs-m{flex:none;color:var(--m);font-size:.88em;white-space:nowrap;min-width:3.6em;text-align:right}
.rs-none{margin:.8em .6em;color:var(--m)}
`;

// General is a separate, printable reading view. Never include operator notes.
export function generalPreview(s, church, songTitle, news) {
  const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  // A legacy poster may have no duration or slide reference. Keep explicitly named posters in this profile only.
  const items = (s.items || []).map(it => isCue(it) && /\bafis(?:ul)?\b/.test(norm(it.title))
    ? {...it, kind:'media'} : it);
  const sheet = runSheet({...s, items}, {songTitle, news});
  const groups = [], notices = [];
  for (const r of sheet.rows) {
    if (r.type === 'part') { groups.push({name:r.title, rows:[]}); continue; }
    if (!groups.length) groups.push({name:'',rows:[]});
    groups.at(-1).rows.push(r);
    const raw = items[r.i];
    if (r.kind === 'announcement' && raw.news) {
      const publicLines=String(raw.news).split(/\r?\n/).map(line=>line.trim()).filter(Boolean)
        .map(line=>/^[•●▪◦*–—-]/.test(line)?line:'• '+line);
      notices.push('<section><strong>Anunțuri · '+esc(r.at)+' '+esc(r.who)+'</strong><div>'+publicLines.map(esc).join('<br>')+'</div></section>');
    }
  }
  const lines = groups.map(group => {
    const mins = group.rows.reduce((a,r)=>a+r.minutes,0);
    return (group.name ? '<aside><b>'+esc(group.name)+'</b><b>'+mins+' min</b></aside>' : '')+
      group.rows.map(r => '<article><time>'+esc(r.at)+'</time><span style="font-weight:'+(r.kind==='song'?700:500)+'">'+esc(r.title || r.label)+'</span><span>'+esc(r.who)+'</span><b>'+esc(r.key)+'</b><time>'+esc(r.minutes || '')+'</time></article>').join('');
  }).join('');
  const date = new Date(s.date).toLocaleDateString('ro-RO',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const view = document.createElement('div');
  view.style.cssText='position:fixed;inset:0;z-index:2147483646;background:#273245;display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';
  view.setAttribute('role','dialog'); view.setAttribute('aria-label','Program general');
  view.innerHTML = '<div style="display:flex;justify-content:space-between;padding:10px"><button>Închide</button><button>Mărește</button><button>Tipărește / PDF</button></div><div style="overflow:auto;flex:1"><iframe title="Program general A4" style="border:0;display:block;margin:auto;width:794px;height:1123px;background:white"></iframe></div>';
  for (const b of view.querySelectorAll('button')) b.style.cssText='background:#e8efff;color:#17233a;padding:10px 8px;border-radius:12px;border:0;min-height:44px;font:600 15px system-ui';
  const frame = view.querySelector('iframe'), [close,zoom,print] = view.querySelectorAll('button');
  const prev = document.activeElement, overflow = document.body.style.overflow;
  let enlarged=false;
  const fit = () => { frame.style.zoom = enlarged ? 1 : Math.min(1,frame.parentElement.clientWidth/794); };
  zoom.onclick=()=>{enlarged=!enlarged;zoom.textContent=enlarged?'Micșorează':'Mărește';fit();};
  close.onclick = () => { window.removeEventListener('resize',fit); view.remove(); document.body.style.overflow=overflow; prev?.focus(); };
  view.onkeydown = e => { if (e.key==='Escape') close.click(); };
  print.disabled = true;
  frame.onload = () => {
    const doc = frame.contentDocument;
    if (!doc?.querySelector('header')) return;
    frame.style.height = Math.max(1123,doc.documentElement.scrollHeight+4)+'px';
    fit(); print.disabled=false;
  };
  print.onclick = () => { frame.contentWindow.focus(); frame.contentWindow.print(); };
  frame.srcdoc = `<!doctype html><html lang="ro"><meta charset="utf-8"><title>${esc(s.title)}</title>
  <style>@page{size:A4;margin:11mm}*{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}
  body{margin:0;padding:11mm;color:#16223b;font:11pt/1.26 system-ui,sans-serif;overflow-wrap:anywhere}
  @media print{body{padding:0}}header,aside,footer{display:flex;align-items:center;justify-content:space-between;gap:14px}
  header{font-size:10pt;font-weight:600}header:first-of-type b{text-transform:uppercase}h1{font:30pt Georgia,serif;margin:12pt 0}
  header span{font-size:16pt;white-space:nowrap}article{display:grid;grid-template-columns:11% 50% 22% 10% 7%;border-bottom:.5pt solid #dae1f0;padding:2.4pt 4pt;break-inside:avoid}
  article>*{padding-right:4pt}article :last-child{text-align:right}time,footer,.labels{font-size:10pt;color:#53617a;font-variant-numeric:tabular-nums}
  b,strong{color:#334fb2}aside,section{background:#eaf0ff;padding:4pt 6pt;border-radius:4pt;break-after:avoid}
  section{margin-top:11pt;background:#f2f5fc;padding:9pt;display:grid;grid-template-columns:28% auto;break-inside:avoid}
  footer{margin-top:10pt}.labels{font-weight:600;break-after:avoid;font-size:9pt}</style>
  <header><b>${esc(church)}</b>${esc(date)}</header><header><h1>${esc(s.title)}</h1><span>${sheet.start} – ${sheet.end}</span></header>
  <article class="labels"><div>ORA</div><div>MOMENT</div><div>CINE</div><div>GAMĂ</div><div>MIN</div></article>
  ${lines}${notices.join('')}<footer><b>reverb</b>Program general · ${sheet.total} min</footer></html>`;
  document.body.append(view); document.body.style.overflow='hidden'; fit(); close.focus();
}
