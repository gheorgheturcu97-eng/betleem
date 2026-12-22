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
  const body = sheet.rows.map(r => {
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
