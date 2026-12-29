// 💬 Feedback după program, pe internet: regulile funcției „reverb-feedback”, fără nimic legat de Deno sau de Supabase, ca să
// poată fi încercate cu teste obișnuite (apps/local-hub/test/feedback.test.js). index.ts doar leagă `store` de tabele.
//   fără cont (linkul rundei e permisiunea):  'form' { r, k, d } · 'answer' { r, k, d, answer }
//   lider sau coordonator, intrat în Reverb online:  'board' · 'open' { service | title, days } · 'close' · 'reopen' · 'remove' { round }
//   calculatorul bisericii, cu cheia lui:  'hub' { key } → { rounds } (doar răspunsurile adunate ale rundelor deschise sau recente)
// Ce NU face, intenționat: nu scrie nicăieri cine a răspuns. „d” e un număr la întâmplare ținut pe telefon; aici se amestecă cu
// cheia rundei și doar semnul rezultat ajunge în tabel, fără oră și fără utilizator.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const same = (a, b) => { a = String(a || ''); b = String(b || ''); if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const out = (status, body) => ({ status, body });
/** a round as feedback-core.js knows it (the church computer's shape), from the table's row and its answers */
export const asRound = (r, answers = []) => ({ id: r.id, key: r.key, service: r.service_id, title: r.title, date: r.service_date || '', opened: r.opened_at, until: r.until, ...(r.closed_at ? { closed: r.closed_at } : {}), tasks: r.tasks || [], answers });

/** @param FB feedback-core.js  @param store the tables  @param m the request  @param user the signed-in user's id, or ''  @param ctx { sha, uuid, key, now } */
export async function handle(FB, store, m, user, ctx) {
  const now = ctx.now || new Date(), action = String(m?.action || '');
  if (action === 'form' || action === 'answer') {
    const bad = out(404, { error: 'Linkul de feedback nu mai e bun. Cere-l din nou liderului.' });
    if (!UUID.test(String(m.r || ''))) return bad;
    const r = await store.round(m.r); if (!r || !same(m.k, r.key)) return bad;
    const d = /^[\w-]{16,80}$/.test(String(m.d || '')) ? (await ctx.sha(r.key + ':' + m.d)).slice(0, 32) : '', round = asRound(r);
    if (action === 'form') return out(200, { ...FB.formOf(round, now), mine: d ? await store.mine(r.id, d) : null });
    if (!FB.isOpen(round, now)) return out(400, { error: 'Feedbackul pentru acest program s-a închis.' });
    if (!d) return out(400, { error: 'Răspuns fără semn' });
    const clean = FB.cleanAnswer(m.answer); if (typeof clean === 'string') return out(400, { error: clean });
    if (!(await store.mine(r.id, d)) && (await store.count(r.id)) >= 500) return out(400, { error: 'Prea multe răspunsuri' });
    return (await store.put(r.id, d, clean)) ? out(200, { ok: true }) : out(500, { error: 'Nu s-a salvat. Mai încearcă o dată.' });
  }
  if (action === 'hub') {                                      // 📋 calculatorul bisericii, cu cheia lui: răspunsurile ADUNATE pentru „Ordinea de zi”. Fără cheile rundelor (linkurile rămân la lideri).
    const church = store.hubChurch ? await store.hubChurch(String(m.key || '')) : '';
    if (!church) return out(403, { error: 'Cheia calculatorului nu e bună.' });
    const from = new Date(now.getTime() - 35 * 86400000).toISOString(), rounds = [];
    for (const r of (await store.rounds(church)).filter(r => FB.isOpen(asRound(r), now) || String(r.opened_at || '') >= from).slice(0, 12))
      rounds.push(FB.summaryOf(asRound(r, await store.answers(r.id)), now));
    return out(200, { rounds });
  }
  if (!user) return out(401, { error: 'Intră întâi în Reverb online.' });
  const church = await store.leaderChurch(user, UUID.test(String(m.church_id || '')) ? m.church_id : '');
  if (!church) return out(403, { error: 'Feedbackul îl deschid și îl citesc doar liderii.' });
  const rows = await store.rounds(church), svc = await store.services(church);
  if (action === 'open') {
    const title = String(m.title || '').trim().slice(0, 120);
    const s = m.service ? svc.find(x => x.id === m.service) : title ? { id: 'liber-' + ctx.uuid().slice(0, 8), title, date: now.toISOString() } : null;
    if (!s || !s.date || new Date(s.date) > now) return out(400, { error: 'Alege un program care a trecut sau scrie numele lui.' });
    const made = FB.openRound(rows.map(r => asRound(r)), s, { days: m.days, id: ctx.uuid(), key: ctx.key() }, now);
    if (typeof made === 'string') return out(400, { error: made });
    const row = { id: made.id, church_id: church, key: made.key, service_id: made.service, title: made.title, service_date: made.date || null, opened_at: made.opened, until: made.until, opened_by: user };
    if (!(await store.insert(row))) return out(500, { error: 'Nu s-a deschis. Mai încearcă o dată.' });
    rows.unshift({ ...row, closed_at: null, tasks: [] });
  } else if (['close', 'reopen', 'remove'].includes(action)) {
    const r = rows.find(x => x.id === m.round); if (!r) return out(404, { error: 'Runda nu există' });
    const week = new Date(now.getTime() + 7 * 86400000).toISOString();
    const set = action === 'close' ? { closed_at: now.toISOString() } : action === 'reopen' ? { closed_at: null, until: r.until > week ? r.until : week }
      : { deleted_at: now.toISOString() };                         // în coș: rândul și răspunsurile rămân, ascunse
    if (!(await store.update(r.id, church, set))) return out(500, { error: 'Nu s-a salvat. Mai încearcă o dată.' });
    if (action === 'remove') rows.splice(rows.indexOf(r), 1); else Object.assign(r, set);
  } else if (action !== 'board') return out(400, { error: 'Nu știu ce să fac' });
  const rounds = [];
  for (const r of rows) rounds.push({ ...FB.summaryOf(asRound(r, await store.answers(r.id)), now), key: r.key, numbers: FB.numbersOf(svc.find(x => x.id === r.service_id)) });
  return out(200, { on: true, min: FB.MIN, rounds, services: FB.pastOf(svc, now).filter(s => !rounds.some(b => b.service === s.id && b.open)) });
}
