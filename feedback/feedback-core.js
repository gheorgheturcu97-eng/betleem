// 💬 Feedback după program (22 dec. 2026): the pure part (no page, no network), tested in test/feedback.test.js.
// A leader opens a round for a service that has passed; people of the team answer without a name (a note 1–5 and one free line per
// theme, then three open questions); the leaders see the result only from MIN answers on, so nobody can be guessed.
// The answers never sit in the church's plan (everybody reads the plan): the church computer keeps them in their own file.

export const MIN = 3;                                            // the result shows from this many answers on
// A theme is one screen with a few PRECISE questions (the owner, 22 Dec: „e mult prea general sondajul… să identificăm exact ce
// nu a fost ok”). A question is a note 1–5 (scale 'a' = Deloc … Pe deplin, 'q' = Slab … Foarte bine) or a pick out of three
// (too little / right / too much), where `ok` is the answer that asks for nothing. Under a weak answer the form asks „Ce anume?”.
const A = (id, name, q) => ({ id, name, q, kind: 'note', scale: 'a' }), Q = (id, name, q) => ({ id, name, q, kind: 'note', scale: 'q' });
const P = (id, name, q, opts, ok) => ({ id, name, q, kind: 'pick', opts, ok });
const LEN = [['scurt', 'Prea scurt'], ['potrivit', 'Potrivită'], ['lung', 'Prea lung']];
// The six perspectives the owner asked for (22 Dec), with as many precise questions as it takes („cât mai multe întrebări, să
// aflăm un răspuns exact”): Organizare · cei care au slujit · Tehnicul · Structura · Relevanța · Impactul evanghelistic.
const MUCH = [['putin', 'Prea puțin'], ['potrivit', 'Cât trebuie'], ['mult', 'Prea mult']];
export const THEMES = [
  { id: 'organizare', name: 'Organizare', qs: [
    A('rol', 'Rolul meu', 'Ai știut care e rolul tău: ce ai de făcut și ce ai de repetat?'),
    A('ora', 'Ora de venire', 'Ai știut din timp la ce oră trebuie să fii acolo?'),
    A('organizate', 'Repetiții bine organizate', 'Repetițiile au fost bine organizate?'),
    A('repetitii', 'Repetiții destule', 'Repetițiile au fost destule?'),
    A('punctual', 'Repetiții la timp', 'Repetițiile au început și s-au terminat la ora anunțată?'),
    Q('acasa', 'Pregătirea de acasă', 'Ce notă ți-ai da pentru timpul petrecut acasă ca să te pregătești pentru acest program?'),
    A('schimbari', 'Schimbările', 'Schimbările de program au ajuns la tine la timp?'),
    A('raspunde', 'Cine răspunde', 'A fost clar cine răspunde de fiecare parte?'),
    A('materiale', 'Materialele', 'Ai avut la timp ce-ți trebuia (versuri, partituri, fișiere, recuzită)?'),
    A('sala', 'Sala', 'Sala a fost pregătită la timp (locuri, intrare, copii)?')] },
  { id: 'slujitori', name: 'Cei care au slujit', qs: [
    P('incarcare', 'Volumul de muncă', 'Cât de mult ai avut de lucru la acest program?', MUCH, 'potrivit'),
    A('pregatit', 'Pregătit', 'Te-ai simțit pregătit când a început programul?'),
    A('ajutor', 'Ajutorul', 'Ai avut ajutor când ai avut nevoie?'),
    A('echipa', 'Echipa', 'Te-ai simțit parte din echipă?'),
    A('rugaciune', 'Rugăciunea împreună', 'Am avut timp de rugăciune împreună înainte de program?'),
    A('grija', 'Grija pentru echipă', 'Ai avut ce-ți trebuia la repetiții și la program (pauză, apă, mâncare)?'),
    A('multumire', 'Mulțumirea', 'Ți-a mulțumit cineva pentru ce ai făcut?'),
    P('din_nou', 'Data viitoare', 'Ai mai sluji la fel la următorul program?', [['da', 'Da'], ['schimbari', 'Da, cu schimbări'], ['nu', 'Nu']], 'da')] },
  { id: 'tehnic', name: 'Tehnicul', qs: [
    Q('sunet_sala', 'Sunetul în sală', 'Cum s-au auzit în sală vocile și instrumentele?'),
    Q('sunet_vorbit', 'Vorbitorul', 'Cum s-a înțeles cel care a vorbit?'),
    Q('sunet_scena', 'Sunetul pe scenă', 'Cum v-ați auzit pe scenă (monitoare, căști)?'),
    Q('lumini', 'Luminile pe scenă', 'Cum au fost luminile pe scenă (s-au văzut fețele)?'),
    A('lumini_momente', 'Luminile pe momente', 'Luminile au urmat momentele (cântare, mesaj, rugăciune)?'),
    A('versuri', 'Versurile', 'Versurile de pe ecran au fost corecte și la timp?'),
    A('video', 'Video și imagini', 'Videoclipurile și imaginile au pornit cum trebuie?'),
    A('ecran', 'Ecranul', 'S-a văzut bine ecranul din toată sala?'),
    A('gata', 'Gata la timp', 'Tehnicul a fost gata înainte să vină oamenii?')] },
  { id: 'structura', name: 'Structura', qs: [
    A('inceput', 'Începutul', 'Programul a început la ora anunțată?'),
    A('ordine', 'Ordinea', 'Ordinea momentelor a avut sens?'),
    A('rost', 'Rostul momentelor', 'Fiecare moment și-a avut rostul (nimic în plus, nimic lipsă)?'),
    A('treceri', 'Trecerile', 'Trecerile dintre momente au mers fără pauze goale?'),
    P('durata_cantari', 'Durata cântărilor', 'Cum a fost partea de cântări?', LEN, 'potrivit'),
    P('durata_mesaj', 'Durata mesajului', 'Cum a fost durata mesajului?', LEN, 'potrivit'),
    P('durata_program', 'Durata programului', 'Cum a fost durata întregului program?', LEN, 'potrivit'),
    A('final', 'Finalul', 'Finalul a fost limpede (oamenii au știut că s-a terminat și ce urmează)?')] },
  { id: 'relevanta', name: 'Relevanța', qs: [
    A('tema', 'Tema', 'A mers mesajul cu tema programului?'),
    A('momente', 'Cântările și momentele', 'Cântările și momentele au susținut tema?'),
    A('inteles', 'Pe înțeles', 'A fost pe înțelesul unui om care nu vine de obicei la biserică?'),
    A('viata', 'Viața de zi cu zi', 'A atins mesajul viața de zi cu zi a oamenilor?'),
    A('varste', 'Toate vârstele', 'A fost potrivit pentru toate vârstele din sală?'),
    Q('atmosfera', 'Atmosfera', 'Cum a fost atmosfera în sală?')] },
  { id: 'impact', name: 'Impactul evanghelistic', qs: [
    P('noi', 'Oameni noi în sală', 'Au fost oameni noi în sală?', [['nu', 'Niciunul'], ['cativa', 'Câțiva'], ['multi', 'Mulți']], ['cativa', 'multi']),
    P('invitat', 'Am invitat', 'Ai invitat tu pe cineva?', [['venit', 'Da, a venit'], ['nevenit', 'Da, n-a venit'], ['nu', 'Nu']], null),
    A('evanghelie', 'Evanghelia', 'A fost evanghelistic: a auzit un om nou, limpede, Evanghelia?'),
    A('chemare', 'Chemarea', 'A fost o chemare limpede la un răspuns?'),
    A('pas', 'Pasul următor', 'A fost limpede ce poate face mai departe un om nou?'),
    A('intampinare', 'Întâmpinarea', 'Oamenii noi au fost întâmpinați la intrare?'),
    A('oameni_noi', 'De vorbă cu ei', 'A stat cineva de vorbă cu oamenii noi, înainte sau după?'),
    A('regasim', 'Îi regăsim', 'Știm cum îi regăsim pe oamenii noi (nume, telefon, cine i-a adus)?')] },
];
export const LEADER_THEMES = [
  // one form for everybody (the owner, 22 Dec: „include totul într-un singur formular, și partea de lideri”): this part is the last screen, with a hint
  { id: 'conducere', name: 'Buget și decizii', hint: 'Mai ales pentru lideri. Dacă nu știi, sari peste.', qs: [A('devreme', 'Pornit devreme', 'Am început pregătirea destul de devreme?'), A('destui', 'Oameni destui', 'Am avut destui oameni pentru ce ne-am propus?'), A('cost', 'Costul știut din timp', 'Am știut din timp cât costă?'),
    A('incadrare', 'Încadrarea în buget', 'Ne-am încadrat în buget?'), A('la_timp', 'Decizii la timp', 'Deciziile importante au fost luate la timp?'), A('cine', 'Cine hotărăște', 'A fost clar cine hotărăște?')] },
];
export const OPEN = [['keep', 'Ce păstrăm?'], ['change', 'Ce schimbăm?'], ['stop', 'Ce nu mai facem?']];
/** „Sugestii de întrebări”: what to ask, drop or word differently. It is about the form, not about the program, so the leaders see it at once. */
export const SUGGEST = ['suggest', 'Sugestii de întrebări', 'Ce întrebare lipsește? Ce ai scoate sau ai spune altfel?'];
export const SCALES = { a: ['', 'Deloc', 'Puțin', 'Pe jumătate', 'În mare parte', 'Pe deplin'], q: ['', 'Slab', 'Sub așteptări', 'În regulă', 'Bine', 'Foarte bine'] };
/** does this answer ask for a „ce anume?” (a weak note, or a pick other than the good one) */
/** a pick's good answer(s): one, several, or none at all (ok: null = a question that only counts, e.g. „Ai invitat pe cineva?”) */
export const isOk = (q, v) => q.ok == null || (Array.isArray(q.ok) ? q.ok.includes(v) : v === q.ok);
export const weak = (q, v) => v != null && v !== '' && (q.kind === 'pick' ? !isOk(q, v) : Number(v) <= 3);

// The form also goes to people who did not serve (the owner, 22 Dec: „o dau și la oameni care n-au slujit”): they get only what
// one can tell from a seat in the hall. Anyone may also answer „Nu e cazul” to a question (no tasks in that area).
const HALL = new Set(['sunet_sala', 'sunet_vorbit', 'lumini', 'lumini_momente', 'versuri', 'video', 'ecran', 'inceput', 'ordine', 'rost', 'treceri', 'durata_cantari', 'durata_mesaj', 'durata_program', 'final',
  'tema', 'momente', 'inteles', 'viata', 'varste', 'atmosfera', 'invitat', 'evanghelie', 'chemare', 'pas', 'intampinare', 'oameni_noi']);
for (const t of [...THEMES, ...LEADER_THEMES]) for (const q of t.qs) q.hall = HALL.has(q.id);
export const ROLES = [['echipa', 'Am slujit la acest program'], ['sala', 'Am fost în sală, n-am slujit']];
/** the screens one role gets: the team everything, the hall only its questions */
export const themesFor = (themes, role) => role === 'sala' ? themes.map(t => ({ ...t, qs: t.qs.filter(q => q.hall) })).filter(t => t.qs.length) : themes;
const ALL = [...THEMES, ...LEADER_THEMES], str = (v, n) => String(v ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, n);
const day = iso => String(iso || '').slice(0, 10);

/** is the round still taking answers? */
export const isOpen = (r, now = new Date()) => !!r && !r.closed && new Date(now).toISOString() <= r.until;

/** A new round for a service. `list` = the rounds so far. Returns the round, or a sentence saying why not. */
export function openRound(list, service, { days = 7, id = '', key = '' } = {}, now = new Date()) {
  if (!service?.id) return 'Alege programul';
  if (list.some(r => r.service === service.id && isOpen(r, now))) return 'Feedbackul pentru acest program e deja deschis.';
  if (list.length >= 300) return 'Prea multe runde de feedback: șterge din cele vechi.';
  if (!/^[\w-]{8,64}$/.test(id) || !/^[\w-]{16,64}$/.test(key)) return 'Rundă fără cheie';
  const d = Math.max(1, Math.min(30, Math.round(Number(days)) || 7)), t = new Date(now), until = new Date(t.getTime() + d * 86400000);
  return { id, key, service: service.id, title: str(service.title, 120) || 'Program', date: day(service.date), opened: t.toISOString(), until: until.toISOString(), answers: [] };
}

/** One answer, cleaned: notes 1–5 on the themes it may answer, a free line per theme, the three open questions. No name, ever. */
export function cleanAnswer(a = {}) {
  const role = ['sala', 'lider'].includes(a.role) ? a.role : 'echipa', themes = themesFor(ALL, role), notes = {}, picks = {}, why = {}, na = [];   // 'lider' = answers given before the form became one
  const off = new Set(Array.isArray(a.na) ? a.na.map(String) : []);
  for (const t of themes) for (const q of t.qs) {
    if (q.kind === 'pick') { const v = String(a.picks?.[q.id] ?? ''); if (q.opts.some(o => o[0] === v)) picks[q.id] = v; }
    else { const n = Math.round(Number(a.notes?.[q.id])); if (n >= 1 && n <= 5) notes[q.id] = n; }
    const w = str(a.why?.[q.id], 400); if (w) why[q.id] = w;
    if (off.has(q.id) && notes[q.id] == null && picks[q.id] == null) na.push(q.id);   // „Nu e cazul”; an answer given anyway wins
  }
  const c = { role, notes, picks, why, ...(na.length ? { na } : {}) };
  for (const [k] of [...OPEN, SUGGEST]) { const t = str(a[k], 1500); if (t) c[k] = t; }
  if (!Object.keys(notes).length && !Object.keys(picks).length && !Object.keys(why).length && !OPEN.some(([k]) => c[k]) && !c.suggest) return 'Răspunsul e gol: răspunde măcar la o întrebare sau scrie un rând.';
  return c;
}

/** Puts an answer in the round. `d` = the mark of the device it came from (already hashed by the server): the same device writes
 *  over its own answer, so one person has one answer and may change it until the round closes. */
export function putAnswer(round, d, a, now = new Date()) {
  if (!round) return 'Runda nu există';
  if (!isOpen(round, now)) return 'Feedbackul pentru acest program s-a închis.';
  if (!/^[\w-]{16,64}$/.test(d || '')) return 'Răspuns fără semn';
  const c = cleanAnswer(a); if (typeof c === 'string') return c;
  const i = round.answers.findIndex(x => x.d === d);
  if (i < 0 && round.answers.length >= 500) return 'Prea multe răspunsuri';
  const rec = { d, ...c }; if (i >= 0) round.answers[i] = rec; else round.answers.push(rec);
  return null;
}
/** the answer a device gave before (so it can be changed), without its mark */
export const mineOf = (round, d) => { const a = round?.answers.find(x => x.d === d); if (!a) return null; const { d: _, ...rest } = a; return rest; };

/** What the one who answers needs: the questions, never the answers. */
export function formOf(round, now = new Date()) {
  return { id: round.id, title: round.title, date: round.date, until: round.until, open: isOpen(round, now), min: MIN, themes: ALL, roles: ROLES, questions: OPEN, suggest: SUGGEST, scales: SCALES };
}

/** What the leaders see. Under MIN answers: only how many answered. From MIN on, per question: the average of the notes, or how
 *  many chose each option (a question with fewer than MIN answers shows neither), what people wrote under it (sorted by text, so
 *  the order says nothing about who wrote), and the five weakest questions under 4 („de lucrat”). */
export function summaryOf(round, now = new Date()) {
  const R = round.answers || [], enough = R.length >= MIN, sort = l => [...new Map(l.map(t => [t.toLowerCase(), t])).values()].sort((x, y) => x.localeCompare(y, 'ro'));   // the same line written twice shows once
  const base = { id: round.id, service: round.service, title: round.title, date: round.date, opened: round.opened, until: round.until, closed: round.closed || '', open: isOpen(round, now), count: R.length, enough, min: MIN, tasks: [...(round.tasks || [])], suggest: sort(R.map(a => a.suggest).filter(Boolean)) };   // tasks = the „ce schimbăm” lines already made tasks
  if (!enough) return { ...base, themes: [], lowest: [], keep: [], change: [], stop: [] };
  base.roles = { echipa: R.filter(a => a.role !== 'sala').length, sala: R.filter(a => a.role === 'sala').length };   // how many served, how many sat in the hall
  const nas = q => R.filter(a => (a.na || []).includes(q.id)).length;
  const one = q => { const why = sort(R.map(a => a.why?.[q.id]).filter(Boolean));
    if (q.kind === 'pick') { const V = R.map(a => a.picks?.[q.id]).filter(Boolean), ok = V.length >= MIN;
      return { id: q.id, name: q.name, q: q.q, kind: 'pick', n: V.length, na: nas(q), picks: ok ? q.opts.map(([id, label]) => ({ id, label, n: V.filter(v => v === id).length, ok: q.ok != null && isOk(q, id) })) : [], off: ok && q.ok != null && V.filter(v => isOk(q, v)).length * 2 < V.length, why }; }
    const N = R.map(a => a.notes?.[q.id]).filter(Boolean), ok = N.length >= MIN;
    return { id: q.id, name: q.name, q: q.q, kind: 'note', n: N.length, na: nas(q), avg: ok ? Math.round(N.reduce((s, x) => s + x, 0) / N.length * 10) / 10 : null, spread: ok ? [1, 2, 3, 4, 5].map(v => N.filter(x => x === v).length) : [], why }; };
  const mean = l => l.length ? Math.round(l.reduce((s, x) => s + x, 0) / l.length * 10) / 10 : null;
  const themes = ALL.map(t => { const qs = t.qs.map(one); return { id: t.id, name: t.name, leader: LEADER_THEMES.includes(t), avg: mean(qs.filter(q => q.avg != null).map(q => q.avg)), qs }; }).filter(t => !t.leader || t.qs.some(q => q.n || q.why.length));
  const lowest = themes.flatMap(t => t.qs).filter(q => q.kind === 'note' && q.avg != null && q.avg < 4).sort((a, b) => a.avg - b.avg).slice(0, 5).map(q => q.id);
  return { ...base, themes, lowest, ...Object.fromEntries(OPEN.map(([k]) => [k, sort(R.map(a => a[k]).filter(Boolean))])) };
}

/** 📋 What „Ordinea de zi” shows of a round's gathered answers (a `summaryOf` result), so the team can start from them:
 *  each perspective with its mean, the weakest questions (with what people wrote next to them), the choices where most
 *  answered „not ok”, and the three open questions, „Ce schimbăm?” first. Still no names: it only re-orders a summary. Pure. */
export function agendaCard(sum) {
  const qs = (sum?.themes || []).flatMap(t => t.qs.map(q => ({ ...q, theme: t.name }))), by = id => qs.find(q => q.id === id);
  const point = q => ({ id: q.id, name: q.name, q: q.q, theme: q.theme, why: q.why || [] });
  return { id: sum.id, service: sum.service || '', title: sum.title || 'Program', date: sum.date || '', opened: sum.opened || '', until: sum.until || '', open: !!sum.open, count: sum.count || 0, enough: !!sum.enough, min: sum.min || MIN, roles: sum.roles || null,
    themes: (sum.themes || []).filter(t => t.avg != null).map(t => ({ id: t.id, name: t.name, avg: t.avg, low: t.avg < 4 })),
    low: (sum.lowest || []).map(by).filter(Boolean).map(q => ({ ...point(q), avg: q.avg, n: q.n })),
    off: qs.filter(q => q.kind === 'pick' && q.off).map(q => ({ ...point(q), n: q.n, top: [...q.picks].sort((a, b) => b.n - a.n)[0] || null })),
    texts: ['change', 'stop', 'keep'].map(k => ({ id: k, name: OPEN.find(o => o[0] === k)[1], lines: sum[k] || [] })) };
}
/** One point of a round's card → the line it becomes on the agenda, or null. `key` = 'low:2' | 'off:0' | 'change:4' | 'stop:1' |
 *  'keep:0'; `when` = the program's date, already written for people. The line remembers where it came from (`from`). Pure. */
export function agendaPoint(card, key, when = '') {
  const [k, i] = String(key).split(':'), src = card.title + (when ? ', ' + when : ''), nr = v => String(v).replace('.', ',');
  const from = q => ({ kind: 'feedback', service: card.id, q: String(q).slice(0, 12) }), said = q => q.why.length ? ` Ce au scris: ${q.why.slice(0, 4).join(' · ')}.` : '';
  if (k === 'low') { const q = card.low[+i]; return q ? { text: `${q.name}: nota ${nr(q.avg)} din 5`.slice(0, 300), note: `„${q.q}” ${q.n} răspunsuri.${said(q)} · ${src}`.slice(0, 1000), from: from(q.id), weight: 2 } : null; }
  if (k === 'off') { const q = card.off[+i]; return q ? { text: `${q.name}: cei mai mulți au ales „${q.top?.label || ''}”`.slice(0, 300), note: `„${q.q}”${said(q)} · ${src}`.slice(0, 1000), from: from(q.id), weight: 2 } : null; }
  const g = card.texts.find(x => x.id === k), t = g?.lines[+i]; return t ? { text: t.slice(0, 300), note: `${g.name} · ${src}`, from: from(k) } : null;
}
/** is this point already a line among `lines` (the lines of one meeting)? */
export const onAgenda = (card, key, lines = [], when = '') => { const x = agendaPoint(card, key, when); return !!x && lines.some(a => a.from?.kind === 'feedback' && a.from.service === card.id && a.from.q === x.from.q && a.text === x.text); };
/** the rounds the team looks at in the meeting of `day`: still open, or opened in the 35 days before it; the newest first */
export const roundsFor = (rounds = [], day = new Date().toISOString().slice(0, 10)) => { const from = new Date(Date.parse(day + 'T12:00:00Z') - 35 * 864e5).toISOString();
  return rounds.filter(r => r && (r.open || String(r.opened || '') >= from)).sort((a, b) => String(b.opened || '').localeCompare(String(a.opened || ''))); };

/** The numbers Reverb already has about a service, so nobody types them: the program as planned and the team. */
export function numbersOf(service) {
  if (!service) return null;
  const items = service.items || [], asg = Object.values(service.assignments || {}).filter(a => a?.volunteer);
  return { moments: items.length, songs: items.filter(i => i.kind === 'song').length, minutes: items.reduce((t, i) => t + (Number(i.minutes) || 0), 0),
    team: new Set(asg.map(a => a.volunteer)).size, confirmed: new Set(asg.filter(a => a.status === 'confirmed').map(a => a.volunteer)).size };
}

/** The services a leader may ask feedback for: the ones that have started, the newest first (not the ones still to come). */
export const pastOf = (services = [], now = new Date(), n = 12) => services.filter(s => s.date && !s.archived && new Date(s.date) <= new Date(now))
  .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, n).map(s => ({ id: s.id, title: s.title || 'Program', date: day(s.date) }));
