// ≋ A program said or typed in one go (22 Dec 2026): „Închinare, cântarea …, cântarea …, predică, anunțuri: …”.
// Nothing is guessed and nothing is saved while the microphone runs: each title is looked up in the church's own library
// (the list the page already holds), the leader sees the list, and one press adds it at the chosen place. A title that is
// not found, or found twice, stops the adding until the leader writes it as it is in the library. No AI picks a song here.
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** The text → rows: { act } | { unknown, many? } | a moment ready for the program. Pure; `lib` = [{ title, key, local_id }]. */
export function outline(text, lib) {
  const entries = [], line = String(text || '').trim().replace(/^(?:te rog\s+)?(?:(?:vreau|pune|adaugă|fă|creează|scrie)(?:-mi| mi)?\s+)?(?:(?:să )?(?:îmi |mi )?(?:pui |adaugi ))?(?:programul\s*(?:de duminică)?\s*(?:să fie)?|momente(?:le principale)?|următoarele cântări|cântările|următoarele(?= anunțuri))?\s*[:.,-]?\s*/iu, '');
  const parts = line.replace(/[.!?]+\s+(?=[a-zăâîșț])/giu, '\n').replace(/\s+și\s+(?=cântarea|piesa|predic|anunțuri|rugăciune)/giu, '\n')
    .replace(/\s+(?:și apoi|după care|urmează|apoi|după aceea)\s+/giu, '\n')
    .replace(/\s+(?=(?:cântarea|piesa|predică|predica|închinare|anunțuri|rugăciune|deschidere|încheiere)(?:[\s,.:;]|$))/giu, '\n')
    .split(/[\n,;]+/).map(x => x.trim().replace(/^(și |apoi |următoarele |vreau |pune |adaugă )+/iu, '')).filter(Boolean);
  let news;
  for (let x of parts) {
    x = x.replace(/[.]$/, '').trim(); const n = norm(x); if (!n) continue;
    if (/^anunturi/.test(n)) { news = { kind: 'announcement', title: 'Anunțuri', minutes: 3, news: x.replace(/^anun[tț]uri(?:le)?[\s:.–-]*/iu, '') }; entries.push(news); continue; }
    if (news && !/^(cantarea|piesa|predica|rugaciune|inchinare|incheiere|moment|deschidere)\b/.test(n)) { news.news = [news.news, x].filter(Boolean).join('\n'); continue; }
    news = null;
    if (/^inchinare$/.test(n)) { entries.push({ act: 'Închinare' }); continue; }
    if (/^act(ul)? /.test(n)) { entries.push({ act: x.replace(/^act(ul)? /iu, '').trim().slice(0, 60) }); continue; }
    const pair = [['predica', 'sermon', 'Predică', 30], ['rugaciune', 'prayer', 'Rugăciune', 3], ['deschidere', 'other', 'Deschidere', 3], ['incheiere', 'other', 'Încheiere', 3], ['mesaj', 'sermon', 'Mesaj', 30]]
      .find(([k]) => n === k || n.startsWith(k + ' '));
    if (pair) { entries.push({ kind: pair[1], title: pair[2], minutes: pair[3], leader: x.split(/\s+/).slice(1).join(' ').replace(/^cu /i, '').slice(0, 60) }); continue; }
    if (/^moment /.test(n)) { entries.push({ kind: 'other', title: x.slice(7).trim().slice(0, 120), minutes: 3 }); continue; }
    const title = x.replace(/^(?:cântarea|piesa|cântare|cântecul|cantarea)\s*[:–-]?\s*/iu, '').trim(), t = norm(title);
    let hits = t ? (lib || []).filter(s => norm(s.title) === t) : [];
    if (!hits.length) hits = (lib || []).filter(s => norm(s.title) === n);                                   // a title that itself begins with „Cântarea …”
    if (!hits.length && t.length >= 4) hits = (lib || []).filter(s => norm(s.title).startsWith(t + ' '));   // the beginning of a title, when only one song starts so
    if (hits.length !== 1) { entries.push({ unknown: title || x, ...(hits.length > 1 ? { many: hits.length } : {}) }); continue; }
    const hit = hits[0]; entries.push({ kind: 'song', title: hit.title, key: hit.key || '', songId: hit.local_id, minutes: 5 });
  }
  return entries;
}

/** The rows of outline() → the moments to add (an act name sits on the first moment after it), or null while a title is not settled. */
export function draftRows(results) {
  const rows = []; let act = '', worship = false;
  for (const r of results) {
    if (r.unknown) return null;
    if (r.act) { if (act) rows.push({ kind: 'other', title: act, minutes: 0 }); act = r.act; continue; }
    const it = { ...r };
    if (act) { if (it.kind !== 'song') rows.push({ kind: 'other', title: act, minutes: 0 }); else { it.act = act; worship = act === 'Închinare'; } act = ''; }
    else if (worship && it.kind !== 'song') { it.act = it.kind === 'sermon' ? 'Mesaj' : it.title; worship = false; }
    rows.push(it);
  }
  if (act) rows.push({ kind: 'other', title: act, minutes: 0 });
  return rows;
}

/** The sheet. `voice` is the page's own microphone helper; `saveDirect` saves with „Anulează”; `lib` is the library the page holds. */
export function dictate({ service, pos, lib, voice, saveDirect, directPanel, esc }) {
  const d = directPanel('Dictează programul'), m = d.querySelector('main');
  m.innerHTML = '<div><textarea rows="5" aria-label="Programul, spus sau scris" placeholder="Închinare, cântarea …, cântarea …, predică, anunțuri: …"></textarea></div>'
    + '<div class="qModes"><button id="say" type="button">Dictează</button><button id="preview" type="button">Verifică</button></div>'
    + '<p class="dTip">Spune momentele în ordine, cu „cântarea” înaintea fiecărui titlu, așa cum e scris în bibliotecă. Merge și microfonul tastaturii. Nu se salvează nimic până nu apeși „Adaugă în program”.</p><div id="draft"></div>';
  const input = m.querySelector('textarea'), draft = m.querySelector('#draft'), say = m.querySelector('#say');
  const show = () => {
    if (!d.open) return;
    const results = outline(input.value, lib), rows = draftRows(results);
    let html = '';
    for (const it of results) {
      if (it.unknown) html += '<p class="dWarn">' + (it.many ? 'Sunt ' + it.many + ' cântări care încep așa: scrie titlul întreg · ' : 'Nu găsesc în bibliotecă · ') + esc(it.unknown) + '</p>';
      else if (it.act) html += '<h4>' + esc(it.act) + '</h4>';
      else html += '<p class="draftLine">' + esc(it.title) + ' ' + esc(it.leader || it.key || '') + (it.news ? '<small>' + esc(it.news) + '</small>' : '') + '</p>';
    }
    if (!results.length) { draft.innerHTML = '<p class="dTip">Scrie sau dictează momentele, apoi apasă „Verifică”.</p>'; return; }
    if (!rows) { draft.innerHTML = html + '<p class="dTip">Corectează titlurile de mai sus în text (sau adaugă cântarea cu „Cântare”), apoi apasă „Verifică”.</p>'; return; }
    if ((service.items || []).length + rows.length > 80) { draft.innerHTML = html + '<p class="dWarn">Programul ar trece de 80 de momente.</p>'; return; }
    draft.innerHTML = html + '<p class="dTip">' + (pos ? 'După ' + esc(service.items[pos - 1]?.title || 'momentul ales') : 'La început') + ' · restul programului rămâne cum e</p><button class="qSave" type="button">Adaugă în program (' + rows.length + ')</button>';
    draft.querySelector('button').onclick = async e => {
      e.target.disabled = true;
      const list = service.items.slice(); list.splice(pos, 0, ...rows);
      if (await saveDirect(service, list, 'Momente adăugate')) d.close(); else e.target.disabled = false;
    };
  };
  input.oninput = () => draft.replaceChildren();
  d.addEventListener('close', () => { if (say.classList.contains('rec')) say.click(); });   // the microphone stops with the sheet
  m.querySelector('#preview').onclick = show;
  // The page's microphone helper empties the field when it starts listening: what was already written is kept and joined
  // with the new words; if the microphone is refused or hears nothing, the old text comes back as it was.
  say.onclick = e => {
    draft.replaceChildren(); const saved = input.value; let joined = false;
    const watch = new MutationObserver(() => { if (say.classList.contains('rec')) return; watch.disconnect(); if (!joined && !input.value.trim()) input.value = saved; });
    watch.observe(say, { attributes: true, attributeFilter: ['class'] });
    voice(input, e.currentTarget, () => { joined = true; input.value = [saved, input.value].filter(Boolean).join(', '); show(); });
    if (!say.classList.contains('rec')) watch.disconnect();
  };
}
