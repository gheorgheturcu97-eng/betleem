// ≋ A program said or typed in one go (22 Dec 2026): „Închinare, cântarea …, cântarea …, predică, anunțuri: …”.
// Nothing is guessed and nothing is saved while the microphone runs: each title is looked up in the church's own library
// (the list the page already holds), the leader sees the list, and one press adds it at the chosen place. A title that is
// not found, or found twice, is never added by itself: the leader picks it from the suggestions, corrects it, or chooses to
// add it as a plain moment (29 Dec 2026). No AI picks a song here.
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// 📱 29 dec. 2026 (the owner, from his phone): „Îndemn Nicu Anghel” was looked up as a song, a title said almost as in the
// library was not found, and „… despre viziune la anunțuri” was cut in two. Now: more moments are known by name, the person
// said after a moment is put on it („Cine conduce”, written as in the team when the name is there), the rest of the sentence
// becomes the moment's note, a word after „la / de / despre…” does not start a new moment, and a title one or two letters
// away from a single library title is taken, marked „≈” so the leader sees what was chosen before adding.
const MOMENTS = [[/^predic[ai]\b/, 'sermon', 'Predică', 30], [/^mesaj(ul)?\b/, 'sermon', 'Mesaj', 30], [/^indemn(ul)?\b/, 'other', 'Îndemn', 5],
  [/^rugaciune(a)?\b/, 'prayer', 'Rugăciune', 3], [/^deschidere(a)?\b/, 'other', 'Deschidere', 3], [/^incheiere(a)?\b/, 'other', 'Încheiere', 3],
  [/^poezi[ea]\b/, 'other', 'Poezie', 3], [/^marturi[ea]\b/, 'other', 'Mărturie', 5], [/^colect[ae]\b/, 'other', 'Colectă', 3],
  [/^binecuvantare(a)?\b/, 'other', 'Binecuvântare', 2], [/^cina domnului\b/, 'other', 'Cina Domnului', 15], [/^bun venit\b/, 'other', 'Bun venit', 2]];
const STARTS = 'cântarea|piesa|predică|predica|închinare|anunțuri|rugăciune|deschidere|încheiere|îndemn|îndemnul|poezie|mărturie|binecuvântare';
// a word after one of these belongs to the sentence („la anunțuri”, „o rugăciune”), it does not start a moment
const GLUE = new Set('la de despre pentru dupa inainte cu in din pe spre pana prin fara o un a al ale ca ce si sau nici'.split(' '));
const SMALL = new Set(['de', 'din', 'a', 'al', 'la', 'cel']);
const up = w => /^\p{Lu}/u.test(w);
const lev = (a, b) => { let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[b.length]; };
const close = (a, b) => { const m = Math.max(a.length, b.length); return m ? 1 - lev(a, b) / m : 0; };
// the names a title goes by: whole, without what is in brackets, each side of „/”, and what is in brackets
const names = t => { const all = new Set([norm(t)]); for (const side of String(t || '').split('/')) { all.add(norm(side)); all.add(norm(side.replace(/\([^)]*\)/g, ' '))); for (const m of side.matchAll(/\(([^)]*)\)/g)) all.add(norm(m[1])); }
  all.delete(''); return [...all]; };

/** Who was named after a moment, and what else was said: { leader, notes }. `people` = the names in the team. Pure. */
export function whoAndNote(rest, people = []) {
  const words = String(rest || '').replace(/^[\s:–—-]+/, '').replace(/^(?:cu|de către|de la|de)\s+/iu, '').split(/\s+/).filter(Boolean);
  if (!words.length) return { leader: '', notes: '' };
  const cut = n => ({ notes: words.slice(n).join(' ').replace(/^[\s,:–—-]+/, '').slice(0, 300) });
  for (let n = Math.min(4, words.length); n >= 2; n--) {                       // a name as it is in the team, in either order
    const said = norm(words.slice(0, n).join(' ')).split(' ').sort().join(' ');
    const hit = people.filter(p => norm(p).split(' ').sort().join(' ') === said);
    if (hit.length === 1) return { leader: hit[0].slice(0, 60), ...cut(n) };
  }
  let n = 0; while (n < words.length && n < 5 && (up(words[n]) || (n && SMALL.has(words[n].toLowerCase()) && up(words[n + 1] || '')))) n++;
  if (n) return { leader: words.slice(0, n).join(' ').replace(/[,.;:]+$/, '').slice(0, 60), ...cut(n) };
  return words.length <= 4 ? { leader: words.join(' ').slice(0, 60), notes: '' } : { leader: '', ...cut(0) };   // no capitals (a microphone that writes small): a short tail is the name
}

/** The text → rows: { act } | { unknown, many?, maybe? } | a moment ready for the program. Pure; `lib` = [{ title, key, local_id }];
 *  `people` = the team's names; `picks` = Map(what was said → local_id) for the titles the leader chose from the suggestions. */
export function outline(text, lib, { people = [], picks = null } = {}) {
  const entries = [], line = String(text || '').trim().replace(/^(?:te rog\s+)?(?:(?:vreau|pune|adaugă|fă|creează|scrie)(?:-mi| mi)?\s+)?(?:(?:să )?(?:îmi |mi )?(?:pui |adaugi ))?(?:programul\s*(?:de duminică)?\s*(?:să fie)?|momente(?:le principale)?|următoarele cântări|cântările|următoarele(?= anunțuri))?\s*[:.,–-]*\s*/iu, '');
  const parts = line.replace(/[.!?]+\s+(?=[a-zăâîșț])/giu, '\n').replace(/\s+și\s+(?=cântarea|piesa|predic|anunțuri|rugăciune|îndemn)/giu, '\n')
    .replace(/\s+(?:și apoi|după care|urmează|apoi|după aceea)\s+/giu, '\n')
    .replace(new RegExp('(\\S+)(\\s+)(?=(?:' + STARTS + ')(?:[\\s,.:;]|$))', 'giu'), (m, w) => GLUE.has(norm(w)) ? m : w + '\n')
    .split(/[\n,;]+/).map(x => x.trim().replace(/^(și |apoi |următoarele |vreau |pune |adaugă )+/iu, '')).filter(Boolean);
  const L = (lib || []).map(s => ({ s, n: norm(s.title), alt: names(s.title) }));
  const find = (title, whole, strict = false) => {
    const t = norm(title), n = norm(whole);
    let hits = t ? L.filter(o => o.n === t) : [];
    if (!hits.length) hits = L.filter(o => o.n === n);                                    // a title that itself begins with „Cântarea …”
    if (!hits.length && t) hits = L.filter(o => o.alt.includes(t));                         // the other name of a song: „A / B”, „A (B)”
    if (strict) return { hits: hits.map(o => o.s) };
    if (!hits.length && t.length >= 4) hits = L.filter(o => o.n.startsWith(t + ' '));     // the beginning of a title, when only one song starts so
    if (hits.length || t.length < 6) return { hits: hits.map(o => o.s) };
    const near = L.map(o => ({ s: o.s, c: Math.max(...o.alt.map(a => close(a, t))) })).filter(o => o.c >= 0.6).sort((a, b) => b.c - a.c);
    const sure = near.filter(o => o.c >= 0.86);
    return sure.length === 1 ? { hits: [sure[0].s], near: true } : { hits: [], maybe: near.slice(0, 3).map(o => o.s) };
  };
  let news;
  for (let i = 0; i < parts.length; i++) {
    let x = parts[i].replace(/[.]$/, '').trim(); const n = norm(x); if (!n) continue;
    if (/^anunturi/.test(n)) { const rest = x.replace(/^anun[tț]uri(?:le)?[\s:.–-]*/iu, ''), w = rest ? whoAndNote(rest, people) : { leader: '', notes: '' };
      const named = w.leader && (people.some(p => norm(p).split(' ').sort().join(' ') === norm(w.leader).split(' ').sort().join(' ')) || (!w.notes && w.leader.split(' ').length >= 2 && w.leader.split(' ').every(up)));
      news = { kind: 'announcement', title: 'Anunțuri', minutes: 3, ...(named ? { leader: w.leader } : {}), news: named ? w.notes : rest }; entries.push(news); continue; }
    if (news && !/^(cantarea|piesa|predica|rugaciune|inchinare|incheiere|moment|deschidere|indemn|mesaj|poezie|marturie)\b/.test(n)) { news.news = [news.news, x].filter(Boolean).join('\n'); continue; }
    news = null;
    if (/^inchinare$/.test(n)) { entries.push({ act: 'Închinare' }); continue; }
    if (/^act(ul)? /.test(n)) { entries.push({ act: x.replace(/^act(ul)? /iu, '').trim().slice(0, 60) }); continue; }
    const pair = MOMENTS.find(([re]) => re.test(n));
    // a song whose whole title begins like a moment („Rugăciune de seară”) stays a song when it is in the library just so
    if (pair && !(n.includes(' ') && L.filter(o => o.n === n).length === 1)) {
      const said = n.match(pair[0])[0].split(' ').length, w = whoAndNote(x.split(/\s+/).slice(said).join(' '), people);
      entries.push({ kind: pair[1], title: pair[2], minutes: pair[3], leader: w.leader, ...(w.notes ? { notes: w.notes } : {}) }); continue; }
    if (/^moment /.test(n)) { entries.push({ kind: 'other', title: x.slice(7).trim().slice(0, 120), minutes: 3 }); continue; }
    const strip = y => y.replace(/^(?:cântarea|piesa|cântare|cântecul|cantarea)\s*[:–-]?\s*/iu, '').trim();
    let title = strip(x), r = find(title, x, true);   // first only a whole title: „Tată” alone must not take the song that begins so
    // a title with a comma in it was cut where the comma is: put it back together when that is what the library has
    for (let k = 1; !r.hits.length && k <= 3 && i + k < parts.length; k++) {
      const next = parts.slice(i + 1, i + 1 + k); if (next.some(y => /^(cantarea|piesa|anunturi|inchinare|act|moment)\b/.test(norm(y)) || MOMENTS.some(([re]) => re.test(norm(y))))) break;
      const joined = [x, ...next].join(' '), rj = find(strip(joined), joined);
      if (rj.hits.length === 1) { r = rj; title = strip(joined); i += k; }
    }
    if (!r.hits.length) r = find(title, x);
    const chosen = picks?.get(norm(title)), hit = (chosen && (lib || []).find(s => s.local_id === chosen)) || (r.hits.length === 1 ? r.hits[0] : null);
    if (!hit) { entries.push({ unknown: title || x, ...(r.hits.length > 1 ? { many: r.hits.length } : {}), ...(r.maybe?.length ? { maybe: r.maybe.map(s => ({ title: s.title, key: s.key || '', id: s.local_id })) } : {}) }); continue; }
    entries.push({ kind: 'song', title: hit.title, key: hit.key || '', songId: hit.local_id, minutes: 5, ...(r.near && !chosen ? { said: title } : {}) });
  }
  return entries;
}

/** The rows of outline() → the moments to add (an act name sits on the first moment after it). While a title is not settled:
 *  null (nothing is added by itself); `unknown: 'plain'` = the leader chose to add it as a plain moment with the title as said
 *  (no words from the library; the song is picked later in the program); `unknown: 'skip'` = add only what was found. */
export function draftRows(results, { unknown = '' } = {}) {
  const rows = []; let act = '', worship = false;
  for (const r of results) {
    let sung = r.kind === 'song', it;
    if (r.unknown) { if (!unknown) return null; if (unknown === 'skip') continue;
      it = { kind: 'other', title: String(r.unknown).slice(0, 120), minutes: 5, notes: 'Cântare negăsită în bibliotecă la dictare: alege-o din bibliotecă.' }; sung = true; }
    else if (r.act) { if (act) rows.push({ kind: 'other', title: act, minutes: 0 }); act = r.act; continue; }
    else { it = { ...r }; delete it.said; }
    if (act) { if (!sung) rows.push({ kind: 'other', title: act, minutes: 0 }); else { it.act = act; worship = act === 'Închinare'; } act = ''; }
    else if (worship && !sung) { it.act = it.kind === 'sermon' ? 'Mesaj' : it.title; worship = false; }
    rows.push(it);
  }
  if (act) rows.push({ kind: 'other', title: act, minutes: 0 });
  return rows;
}

/** The sheet. `voice` is the page's own microphone helper; `saveDirect` saves with „Anulează”; `lib` is the library the page holds. */
export function dictate({ service, pos, lib, people = [], voice, saveDirect, directPanel, esc }) {
  const d = directPanel('Dictează programul'), m = d.querySelector('main');
  m.innerHTML = '<div><textarea rows="5" aria-label="Programul, spus sau scris" placeholder="Închinare, cântarea …, cântarea …, predică, anunțuri: …"></textarea></div>'
    + '<div class="qModes"><button id="say" type="button">Dictează</button><button id="preview" type="button">Verifică</button></div>'
    + '<p class="dTip">Spune momentele în ordine: titlul cântării cum e în bibliotecă, iar la un moment spune și omul („Îndemn …”, „Predică …”). Merge și microfonul tastaturii. Nu se salvează nimic până nu apeși „Adaugă în program”.</p><div id="draft"></div>';
  const input = m.querySelector('textarea'), draft = m.querySelector('#draft'), say = m.querySelector('#say');
  const picks = new Map();   // what was said → the song the leader chose from the suggestions (this sheet only)
  const show = () => {
    if (!d.open) return;
    const results = outline(input.value, lib, { people, picks }), rows = draftRows(results);
    let html = '';
    for (const it of results) {
      if (it.unknown) html += '<p class="dWarn">' + (it.many ? 'Sunt ' + it.many + ' cântări care încep așa: scrie titlul întreg · ' : 'Nu găsesc în bibliotecă · ') + esc(it.unknown) + '</p>'
        + (it.maybe ? '<div class="dMaybe"><small>Poate una dintre acestea:</small>' + it.maybe.map(c => '<button type="button" data-said="' + esc(it.unknown) + '" data-song="' + esc(c.id) + '">' + esc(c.title) + (c.key ? ' · ' + esc(c.key) : '') + '</button>').join('') + '</div>' : '');
      else if (it.act) html += '<h4>' + esc(it.act) + '</h4>';
      else html += '<p class="draftLine">' + esc(it.title) + (it.leader || it.key ? ' · ' + esc(it.leader || it.key) : '') + (it.said ? '<small>≈ ai spus „' + esc(it.said) + '”: verifică titlul</small>' : '')
        + (it.notes ? '<small>' + esc(it.notes) + '</small>' : '') + (it.news ? '<small>' + esc(it.news) + '</small>' : '') + '</p>';
    }
    if (!results.length) { draft.innerHTML = '<p class="dTip">Scrie sau dictează momentele, apoi apasă „Verifică”.</p>'; return; }
    const tooMany = n => (service.items || []).length + n > 80;
    const add = (btn, list) => { btn.onclick = async e => {
      e.target.disabled = true;
      const all = service.items.slice(); all.splice(pos, 0, ...list);
      if (await saveDirect(service, all, 'Momente adăugate')) d.close(); else e.target.disabled = false;
    }; };
    const where = '<p class="dTip">' + (pos ? 'După ' + esc(service.items[pos - 1]?.title || 'momentul ales') : 'La început') + ' · restul programului rămâne cum e</p>';
    if (!rows) {
      // 📱 29 dec. 2026 (the owner): what was found can be added even when a title was not; the leader chooses, nothing is added by itself
      const plain = draftRows(results, { unknown: 'plain' }), found = draftRows(results, { unknown: 'skip' }), miss = results.filter(x => x.unknown).length;
      if (tooMany(plain.length)) { draft.innerHTML = html + '<p class="dWarn">Programul ar trece de 80 de momente.</p>'; return; }
      draft.innerHTML = html + '<p class="dTip">Alege cântarea potrivită de mai sus sau corectează titlul în text și apasă „Verifică”. Sau adaugă așa:</p>' + where
        + '<button class="qSave" type="button" data-add="plain">Adaugă tot (' + plain.length + ')</button><p class="dTip">' + (miss === 1 ? 'Cântarea negăsită intră' : 'Cele ' + miss + ' cântări negăsite intră') + ' cu titlul spus, fără versuri; o alegi apoi din bibliotecă, în program.</p>'
        + (found.length ? '<button class="qPlain" type="button" data-add="found">Adaugă doar ce am găsit (' + found.length + ')</button>' : '');
      add(draft.querySelector('[data-add=plain]'), plain); if (found.length) add(draft.querySelector('[data-add=found]'), found);
      return;
    }
    if (tooMany(rows.length)) { draft.innerHTML = html + '<p class="dWarn">Programul ar trece de 80 de momente.</p>'; return; }
    draft.innerHTML = html + where + '<button class="qSave" type="button">Adaugă în program (' + rows.length + ')</button>';
    add(draft.querySelector('button.qSave'), rows);
  };
  input.oninput = () => draft.replaceChildren();
  draft.addEventListener('click', e => { const b = e.target.closest('[data-song]'); if (!b) return; picks.set(norm(b.dataset.said), b.dataset.song); show(); });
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
