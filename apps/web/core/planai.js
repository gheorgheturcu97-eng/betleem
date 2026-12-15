// ✦ Planificare cu AI, de pe telefon („deschide programul de pe 6 decembrie, pune Întoarce-te și Schimbă inima,
// de 2 ori refrenul, pe Eddie la bas…”). Același „creier” pentru cele două AI-uri:
//   Claude: funcția reverb-ai din Supabase (cheia e secret acolo; merge și cu Mac mini închis);
//   Ollama: pe Mac mini (src/planai-hub.js), cererea vine prin Supabase.
// Nimic nu se salvează aici: iese o listă de schimbări (ops pentru applyPlanOp) pe care omul o vede și o aprobă cu ✓.
// Fără importuri: același fișier e copiat în apps/web/core/planai.js și supabase/functions/_shared/planai.js (un test verifică).

export const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const KINDS = ['sermon', 'prayer', 'announcement', 'reading', 'other', 'media'];
const KIND_RO = { sermon: 'Predica', prayer: 'Rugăciune', announcement: 'Anunțuri', reading: 'Citire din Biblie', other: 'Moment', media: 'Video' };
const dayOf = iso => { try { return new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Europe/Bucharest' }); } catch { return String(iso).slice(0, 10); } };
const nice = iso => { try { return new Date(iso).toLocaleDateString('ro-RO', { timeZone: 'Europe/Bucharest', weekday: 'long', day: 'numeric', month: 'long' }); } catch { return dayOf(iso); } };

export const SYSTEM = `Ești asistentul de planificare al unei biserici, folosit de pe telefon, de obicei cu vocea (textul poate avea greșeli de dictare).
Lucrezi pe programul unui serviciu (o duminică, un concert). Cum lucrezi:
- Dacă omul spune o zi („programul de pe 6 decembrie”, „duminica viitoare”), întâi open_service cu data AAAA-LL-ZZ. Altfel lucrezi pe serviciul deschis (sau următorul).
- Cântări: add_songs cu toate titlurile odată, în ordinea spusă. Dacă omul spune un vers în loc de titlu, pune versul ca „titlu”: Reverb caută și în versuri.
- Structura unei cântări: set_arrangement cu secțiunile în ordine; „de 2 ori refrenul” = „Refren”, „Refren”; „o dată strofa” = „Strofa 1”.
- O parte dintr-o cântare („pune bridge-ul de la colinda cu versul …”): add_part (song = titlul sau versul).
- Echipa („pe Eddie la bas, pe Eliza la voce”): assign_person, câte unul.
- Nu inventa cântări sau oameni: folosește doar ce găsesc uneltele. Ce nu se găsește, spune.
- REGULA LIDERULUI: tu faci recomandări, liderul alege. Nu alegi tu cântările și nu hotărăști tu cine slujește: pui în program doar titlurile și oamenii pe care ți i-a spus omul. Dacă cere „ceva potrivit”, propui câteva variante cu motivul lor și întrebi.
Nimic nu se salvează până nu apasă omul ✓. La final răspunde scurt, în română simplă: ce ai pregătit și ce n-ai găsit.`;

export const TOOLS = [
  { name: 'open_service', description: 'Deschide serviciul dintr-o zi. date = AAAA-LL-ZZ; lipsă = următorul serviciu. Răspunde cu programul și echipa lui.',
    params: { date: { type: 'string' } } },
  { name: 'search_songs', description: 'Caută cântări în bibliotecă după titlu sau după un vers. Răspunde cu titlul, tonul și secțiunile.',
    params: { query: { type: 'string' } }, required: ['query'] },
  { name: 'add_songs', description: 'Pune cântări la sfârșitul programului, după titlu (sau după un vers). Trimite toată lista odată, în ordine.',
    params: { titles: { type: 'array', items: { type: 'string' } } }, required: ['titles'] },
  { name: 'set_arrangement', description: 'Ordinea secțiunilor unei cântări din program (position 1 = primul moment), cu numele lor; se pot repeta. Listă goală = ordinea originală.',
    params: { position: { type: 'number' }, sections: { type: 'array', items: { type: 'string' } } }, required: ['position', 'sections'] },
  { name: 'add_part', description: 'Pune în program doar o parte dintr-o cântare (ex. Bridge, Refren), găsită după titlu sau după un vers. after = după poziția (lipsă = la sfârșit).',
    params: { song: { type: 'string' }, sections: { type: 'array', items: { type: 'string' } }, after: { type: 'number' } }, required: ['song', 'sections'] },
  { name: 'add_item', description: 'Pune un moment care nu e cântare: sermon (predica), prayer, announcement, reading, other.',
    params: { kind: { type: 'string', enum: KINDS }, title: { type: 'string' }, minutes: { type: 'number' } }, required: ['kind'] },
  { name: 'remove_item', description: 'Scoate din program momentul de la poziția dată (1 = primul).', params: { position: { type: 'number' } }, required: ['position'] },
  { name: 'assign_person', description: 'Pune un om la un loc în echipa serviciului (ex. person „Eddie”, place „Bas”).',
    params: { person: { type: 'string' }, place: { type: 'string' } }, required: ['person', 'place'] },
];

/** „Refren” / „chorus” / „strofa” → the song's own section label (or null) */
export function matchSection(want, labels) {
  const syn = w => fold(w).replace(/^(chorus|cor\b)/, 'refren').replace(/^(verse|vers\b|versul)/, 'strofa').replace(/^punte/, 'bridge')
    .replace(/^(pre ?chorus|prerefren|pre refren)/, 'pre refren').replace(/\b(intai|unu|prima)\b/, '1').replace(/\b(doi|doua|a doua)\b/, '2').replace(/\b(trei|a treia)\b/, '3');
  const w = syn(want); if (!w) return null;
  const L = labels.map(l => ({ l, f: syn(l) }));
  return (L.find(x => x.f === w) || L.find(x => x.f === w + ' 1') || L.find(x => x.f.startsWith(w + ' ')) || L.find(x => x.f.startsWith(w)))?.l || null;
}

/** A person said out loud vs. the volunteers: exact, a first name, then contains */
function pickPerson(name, list) {
  const q = fold(name); if (!q) return null;
  return list.find(v => fold(v.name) === q) || list.find(v => fold(v.name).split(' ').includes(q)) || list.find(v => q.length >= 3 && fold(v.name).includes(q))
    || list.find(v => q.length >= 4 && fold(v.name).split(' ').some(p => p.length >= 3 && (p.startsWith(q.slice(0, 4)))));
}

/**
 * A working copy of the plan for one command. findSongs(query) → [{ id, title, key, sections: ['Strofa 1', 'Refren', …] }]
 * (best first; id = the song id the program uses). Nothing is saved: result() gives the ops and the list for the ✓.
 */
export function planSession({ doc, serviceId = '', findSongs, now = new Date() }) {
  const plan = structuredClone(doc || {});
  plan.services ||= []; plan.departments ||= []; plan.volunteers ||= [];
  const live = () => plan.services.filter(s => !s.archived).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  let sv = plan.services.find(s => s.id === serviceId) || null;
  const changes = [], missing = [], items = new Set(), assigns = new Map();
  const cur = () => sv || (sv = live().find(s => new Date(s.date) >= now - 6 * 3600_000) || null);
  const progOf = s => (s.items || []).map((it, i) => ({ position: i + 1, kind: it.kind, title: it.title || '', ...(it.arrangement ? { arrangement: it.arrangement } : {}) }));
  const teamOf = s => Object.entries(s.assignments || {}).map(([k, a]) => {
    const p = plan.departments.flatMap(d => d.positions || []).find(x => x.id === k.split('#')[0]);
    return { place: p?.name || k, who: plan.volunteers.find(v => v.id === a.volunteer)?.name || '' };
  });
  const sections = new Map();                                   // songId → its section labels (from findSongs)
  async function song(q) {
    const r = (await findSongs(String(q || '').trim())) || [];
    for (const s of r) if (s.sections) sections.set(s.id, s.sections);
    return r[0] || null;
  }
  const songItem = (s, extra = {}) => ({ id: globalThis.crypto.randomUUID(), kind: 'song', songId: s.id, title: s.title, key: s.key || '', minutes: 5, ...extra });

  async function run(name, a = {}) {
    if (name === 'open_service') {
      const want = /^\d{4}-\d{2}-\d{2}$/.test(a.date || '') ? a.date : '';
      const list = live(), hit = want ? list.find(s => dayOf(s.date) === want) : list.find(s => new Date(s.date) >= now - 6 * 3600_000);
      if (!hit) return { error: want ? `Nu am un serviciu pe ${want}. Sunt: ${list.filter(s => new Date(s.date) >= now - 864e5).slice(0, 6).map(s => dayOf(s.date) + ' ' + s.title).join('; ')}` : 'Nu am un serviciu planificat.' };
      sv = hit;
      return { service: hit.title, date: nice(hit.date), program: progOf(hit), team: teamOf(hit) };
    }
    if (name === 'search_songs') {
      const r = ((await findSongs(String(a.query || ''))) || []).slice(0, 8);
      for (const s of r) if (s.sections) sections.set(s.id, s.sections);
      return r.length ? r.map(s => ({ title: s.title, key: s.key || '', sections: s.sections || [], ...(s.verse ? { verse: s.verse } : {}) })) : { results: [], hint: 'Nimic găsit. Încearcă alt titlu sau alt vers.' };
    }
    const s = cur(); if (!s) return { error: 'Nu am un serviciu deschis. Spune ziua (open_service).' };
    s.items ||= []; s.assignments ||= {};
    if (name === 'add_songs') {
      const titles = (Array.isArray(a.titles) ? a.titles : String(a.titles || '').split(/\n|;/)).map(t => String(t).trim()).filter(Boolean).slice(0, 20);
      const added = [], lost = [];
      for (const t of titles) {
        const hit = await song(t);
        if (!hit) { lost.push(t); missing.push(t); continue; }
        s.items.push(songItem(hit)); items.add(s.id); added.push(hit.title); changes.push('➕ ' + hit.title + (hit.key ? ' · ' + hit.key : ''));
      }
      return { added: added.map((t, i) => ({ title: t, position: s.items.length - added.length + i + 1 })), missing: lost, program: progOf(s) };
    }
    if (name === 'set_arrangement') {
      const it = s.items[Math.round(+a.position) - 1];
      if (!it || it.kind !== 'song') return { error: 'La poziția ' + a.position + ' nu e o cântare. Programul: ' + JSON.stringify(progOf(s)) };
      const labels = sections.get(it.songId) || (await song(it.title))?.sections || [];
      const want = (Array.isArray(a.sections) ? a.sections : []).map(String).filter(Boolean);
      if (!want.length) { delete it.arrangement; items.add(s.id); changes.push(`🔁 ${it.title}: ordinea originală`); return { ok: true }; }
      const got = want.map(w => matchSection(w, labels)), bad = want.filter((w, i) => !got[i]);
      if (bad.length) return { error: `„${it.title}” nu are ${bad.join(', ')}. Are: ${labels.join(', ') || 'nicio secțiune numită'}` };
      it.arrangement = got; items.add(s.id); changes.push(`🔁 ${it.title}: ${got.join(' → ')}`);
      return { ok: true, arrangement: got };
    }
    if (name === 'add_part') {
      const hit = await song(a.song); if (!hit) { missing.push(String(a.song)); return { error: `Nu găsesc „${a.song}” nici după titlu, nici după vers.` }; }
      const labels = hit.sections || [], want = (Array.isArray(a.sections) ? a.sections : [a.sections]).map(String).filter(Boolean);
      const got = want.map(w => matchSection(w, labels)); if (!got.length || got.some(x => !x)) return { error: `„${hit.title}” are: ${labels.join(', ')}` };
      const after = +a.after > 0 ? Math.min(Math.round(+a.after), s.items.length) : s.items.length, prev = s.items[after - 1];
      const key = prev?.kind === 'song' && prev.key ? prev.key : hit.key || '';
      s.items.splice(after, 0, songItem(hit, { key, minutes: 2, arrangement: got })); items.add(s.id);
      changes.push(`➕ ${got.join(' + ')} din ${hit.title}${key ? ' · ' + key : ''} (poziția ${after + 1})`);
      return { ok: true, position: after + 1, title: hit.title, sections: got, key };
    }
    if (name === 'add_item') {
      const kind = KINDS.includes(a.kind) ? a.kind : 'other', title = String(a.title || KIND_RO[kind]).slice(0, 120);
      s.items.push({ id: globalThis.crypto.randomUUID(), kind, title, minutes: Math.max(0, Math.min(240, +a.minutes || (kind === 'sermon' ? 30 : 5))) });
      items.add(s.id); changes.push('➕ ' + title); return { ok: true, position: s.items.length };
    }
    if (name === 'remove_item') {
      const i = Math.round(+a.position) - 1, it = s.items[i]; if (!it) return { error: 'Nu există poziția ' + a.position };
      s.items.splice(i, 1); items.add(s.id); changes.push('➖ ' + (it.title || KIND_RO[it.kind] || 'moment')); return { ok: true, program: progOf(s) };
    }
    if (name === 'assign_person') {
      const v = pickPerson(a.person, plan.volunteers);
      if (!v) { missing.push(String(a.person)); return { error: `Nu găsesc pe „${a.person}” în echipă. Câțiva: ${plan.volunteers.slice(0, 15).map(x => x.name).join(', ')}` }; }
      const all = plan.departments.flatMap(d => (d.positions || []).map(p => ({ d, p }))), q = fold(a.place);
      let cand = all.filter(x => fold(x.p.name) === q || fold(x.p.name).includes(q) || (q.length >= 3 && q.includes(fold(x.p.name))));
      if (!cand.length) cand = all.filter(x => fold(x.d.name).includes(q) || (q.length >= 3 && q.includes(fold(x.d.name))));
      if (!cand.length) return { error: `Nu am locul „${a.place}”. Locuri: ${all.map(x => x.p.name).join(', ')}` };
      const { p } = cand.find(x => (v.positions || []).includes(x.p.id)) || cand[0];
      const n = Math.max(1, s.need?.[p.id] ?? p.needed ?? 1);
      if (Array.from({ length: n }, (_, i) => i).some(i => s.assignments[`${p.id}#${i}`]?.volunteer === v.id)) return { ok: `${v.name} e deja la ${p.name}` };
      const slot = Array.from({ length: n }, (_, i) => i).find(i => !s.assignments[`${p.id}#${i}`]) ?? 0;
      const was = plan.volunteers.find(x => x.id === s.assignments[`${p.id}#${slot}`]?.volunteer)?.name;
      s.assignments[`${p.id}#${slot}`] = { volunteer: v.id, status: 'pending' };
      assigns.set(`${s.id}|${p.id}#${slot}`, { op: 'assign', id: s.id, position: p.id, slot, volunteer: v.id });
      changes.push(`👤 ${v.name} → ${p.name}${was ? ` (în locul lui ${was})` : ''}`);
      return { ok: `${v.name} la ${p.name}` };
    }
    return { error: 'Unealtă necunoscută: ' + name };
  }
  function result() {
    const ops = [...[...items].map(id => ({ op: 'setItems', id, items: plan.services.find(x => x.id === id).items })), ...assigns.values()];
    const svc = cur();
    return { ops, changes, missing: [...new Set(missing)], service: svc ? { id: svc.id, title: svc.title, date: svc.date, when: nice(svc.date) } : null };
  }
  return { run, result, current: cur };
}

/**
 * The tool loop, the same for every AI. chat(messages) → { text, calls: [{ id, name, args }] }; messages are neutral:
 * { role: 'user', text } · { role: 'assistant', text, calls, raw } · { role: 'tool', results: [{ id, name, content }] }.
 * The adapters (Claude in Supabase, Ollama on the Mac mini) turn them into their own format.
 */
export async function runPlanAgent({ text, chat, session, maxSteps = 14, onStep = () => {} }) {
  const messages = [{ role: 'user', text: String(text || '') }];
  let reply = '';
  for (let i = 0; i < maxSteps; i++) {
    const r = await chat(messages);
    reply = r.text || reply;
    if (!r.calls?.length) break;
    messages.push({ role: 'assistant', text: r.text || '', calls: r.calls, raw: r.raw });
    const results = [];
    for (const c of r.calls) {
      let out; try { out = await session.run(c.name, c.args || {}); } catch (e) { out = { error: e.message }; }
      onStep(c.name, out);
      results.push({ id: c.id, name: c.name, content: JSON.stringify(out).slice(0, 6000) });
    }
    messages.push({ role: 'tool', results });
  }
  return { reply, ...session.result() };
}

/** For the small local model: a long command in smaller pieces („…, apoi …”, sentences), each with the service already open. */
export function splitCommand(text) {
  const t = String(text || '').trim();
  const parts = t.split(/(?:[.;!?]\s+|\s*,?\s+(?:apoi|după aceea|dupa aceea|și apoi|si apoi|iar|plus)\s+|\n+)/i).map(x => x.trim()).filter(x => x.length > 2);
  return parts.length > 1 ? parts : [t];
}

/** The tools in the format each AI wants */
export const claudeTools = () => TOOLS.map(t => ({ name: t.name, description: t.description, input_schema: { type: 'object', properties: t.params, required: t.required || [] } }));
export const ollamaTools = () => TOOLS.map(t => ({ type: 'function', function: { name: t.name, description: t.description, parameters: { type: 'object', properties: t.params, required: t.required || [] } } }));

/** Songs from a library: by title first, then by a verse (lyrics without chords). lib = [{ id, title, key, body }] */
export function songFinder(lib, sectionsOf) {
  const clean = b => fold(String(b || '').replace(/\[[^\]]*\]/g, ' ').replace(/\{[^}]*\}/g, ' '));
  let lyr = null;
  return async query => {
    const q = fold(query); if (!q) return [];
    const words = q.split(' ').filter(w => w.length > 2);
    const score = s => { const t = fold(s.title); return t === q ? 100 : t.startsWith(q) ? 80 : t.includes(q) ? 60 : q.includes(t) && t.length > 4 ? 50
      : words.length ? 40 * words.filter(w => t.split(' ').includes(w)).length / words.length : 0; };
    let hits = lib.map(s => ({ s, n: score(s) })).filter(x => x.n >= 30).sort((a, b) => b.n - a.n).slice(0, 8).map(x => x.s);
    let verse = '';
    if ((!hits.length || score(hits[0]) < 60) && words.length >= 3) {     // a verse: most of its words, in a row, in the lyrics
      lyr ||= lib.map(s => ({ s, t: clean(s.body) }));
      const byVerse = lyr.map(({ s, t }) => {
        if (t.includes(q)) return { s, n: 100 };
        let best = 0; for (let i = 0; i + 3 <= words.length; i++) if (t.includes(words.slice(i, i + 3).join(' '))) best++;
        return { s, n: best ? 50 + 50 * best / Math.max(1, words.length - 2) : 0 };
      }).filter(x => x.n >= 60).sort((a, b) => b.n - a.n).slice(0, 5).map(x => x.s);
      if (byVerse.length) { hits = [...byVerse, ...hits.filter(h => !byVerse.includes(h))]; verse = query; }
    }
    return hits.map(s => ({ id: s.id, title: s.title, key: s.key || '', sections: sectionsOf(s), ...(verse && s === hits[0] ? { verse: 'găsită după vers' } : {}) }));
  };
}

/** Section labels of a song body (the same rule as song.js parseSong: a label line starts a section), in order, once each */
export function sectionLabels(body) {
  const out = [];
  for (const raw of String(body || '').replace(/\r\n?/g, '\n').split('\n')) {
    const t = raw.trim();
    if (!(/:\s*$/.test(t) && t.length < 40) && !/^\{(?:c|comment|soc|sov|sob)\b/i.test(t) && !/^(verse|vers|strofa|strofă|chorus|refren|bridge|punte|pre-?chorus|pre-?refren|intro|outro|final|tag|ending)\s*\d*\s*$/i.test(t)) continue;
    const l = t.replace(/^\s*\{(?:c|comment|soc|sov|sob)?:?\s*/i, '').replace(/[}:]+\s*$/, '').trim();
    if (l && !out.includes(l)) out.push(l);
  }
  return out;
}
