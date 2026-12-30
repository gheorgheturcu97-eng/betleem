// 🚪 Codul bisericii (30 dec. 2026): regulile funcției „reverb-join”, fără nimic legat de Deno sau de Supabase, ca să poată fi
// încercate cu teste obișnuite (apps/local-hub/test/intrare-cu-cod.test.js). index.ts doar leagă `store` de tabele.
//
// Fiecare biserică are UN cod fix (6 semne). Codul singur nu deschide nimic: cine îl scrie ajunge pe o listă de așteptare,
// iar un coordonator al bisericii apasă „Acceptă” sau „Refuză”. Merge la fel pentru un om (telefonul lui) și pentru un calculator.
//   fără cont:  'ask' { code, kind, name, device, secret } · 'wait' { secret } · 'cancel' { secret }
//   coordonator, intrat în Reverb online:  'list' · 'newCode' · 'accept' { id, as?, name?, main? } · 'refuse' { id }
// `secret` e un șir la întâmplare făcut pe dispozitivul care cere; aici se ține doar amprenta lui. Cu el, și doar cu el,
// dispozitivul află răspunsul. Un om acceptat intră ca MEMBRU; rolul de lider sau coordonator se dă separat, ca până acum.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';        // fără I, L, O, 0, 1: nu se confundă la citit
const out = (status, body) => ({ status, body });
export const codeOf = t => { const c = String(t ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-Z2-9]{6}$/.test(c) ? c : ''; };
export const fmtCode = c => (c = codeOf(c)) ? c.slice(0, 3) + '-' + c.slice(3) : '';
/** un nume scris de un străin: fără semne de control, fără rânduri, cel mult 60 de semne */
export const cleanName = (t, max = 60) => String(t ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
export const newCode = bytes => [...bytes].slice(0, 6).map(x => ABC[x % ABC.length]).join('');
const HUB_SECRET = /^[A-Z2-9]{24}$/, PERSON_SECRET = /^[A-Za-z0-9_-]{32,64}$/;
export const WAIT = { hub: 60 * 60e3, person: 7 * 864e5 }, MAX_WAITING = 20, MAX_FAILS = 30, MAX_HUBS = 10;
const BAD = 'Codul bisericii nu e bun. Verifică-l cu coordonatorul.';
const alive = (r, now) => !!r && Date.parse(r.expires_at) > now.getTime();
const seen = r => ({ id: r.id, kind: r.kind, name: r.name, device: r.device || '', at: r.created_at });

/** @param store tabelele  @param m cererea  @param user id-ul celui intrat, sau ''  @param ctx { sha(text) → hex, bytes(n), now } */
export async function handle(store, m, user, ctx) {
  const now = ctx.now || new Date(), action = String(m?.action || '');
  const hashes = async s => [await ctx.sha('pair:' + s), await ctx.sha('join:' + s)];

  if (action === 'ask') {
    if ((await store.fails()) >= MAX_FAILS) return out(429, { error: 'Prea multe coduri greșite. Mai încearcă peste zece minute.' });
    const code = codeOf(m.code), kind = m.kind === 'hub' ? 'hub' : m.kind === 'person' ? 'person' : '';
    const church = code ? await store.churchByCode(code) : null;
    if (!church || church.closed) { await store.fail(); return out(404, { error: BAD }); }
    const secret = String(m.secret || '');
    if (!kind || !(kind === 'hub' ? HUB_SECRET : PERSON_SECRET).test(secret)) return out(400, { error: 'Cerere greșită' });
    const name = cleanName(m.name);
    if (name.length < 2) return out(400, { error: kind === 'hub' ? 'Calculatorul nu și-a spus numele.' : 'Scrie-ți numele, ca să știe coordonatorul cine ești.' });
    const hash = await ctx.sha((kind === 'hub' ? 'pair:' : 'join:') + secret), was = await store.bySecret([hash]);
    if (was) {                                                  // aceeași cerere trimisă a doua oară: nu se face alta
      if (was.church_id !== church.id || was.state !== 'waiting' || !alive(was, now)) return out(409, { error: 'Cererea aceasta s-a încheiat. Închide și încearcă din nou.' });
      return out(200, { state: 'waiting', church: { name: church.name } });
    }
    if ((await store.waiting(church.id, now)).length >= MAX_WAITING) return out(429, { error: 'Biserica are deja multe cereri în așteptare. Vorbește cu coordonatorul.' });
    const ok = await store.add({ church_id: church.id, kind, name, device: cleanName(m.device), secret_hash: hash, state: 'waiting',
      created_at: now.toISOString(), expires_at: new Date(now.getTime() + WAIT[kind]).toISOString() });
    if (!ok) return out(500, { error: 'Nu s-a trimis. Mai încearcă o dată.' });
    await store.tell?.(church.id, kind);                        // coordonatorii află (fără numele scris de un străin în notificare)
    return out(200, { state: 'waiting', church: { name: church.name } });
  }
  if (action === 'wait' || action === 'cancel') {
    const secret = String(m.secret || '');
    if (!HUB_SECRET.test(secret) && !PERSON_SECRET.test(secret)) return out(400, { error: 'Cerere greșită' });
    const r = await store.bySecret(await hashes(secret));
    if (action === 'cancel') { if (r && r.state === 'waiting') await store.drop(r.id); return out(200, { ok: true }); }
    if (!r) return out(200, { state: 'gone' });
    if (r.state === 'refused') return out(200, { state: 'refused' });
    if (r.state === 'waiting') return out(200, alive(r, now) ? { state: 'waiting' } : { state: 'gone' });
    if (r.kind === 'hub') return out(200, { state: 'accepted' });   // calculatorul își ia cheia pe drumul lui obișnuit (reverb-code)
    if (now.getTime() - Date.parse(r.decided_at || 0) > WAIT.person) return out(200, { state: 'gone' });
    const pass = await store.signIn(r);                         // intrarea omului acceptat, dată doar celui care ține secretul
    return pass ? out(200, { state: 'accepted', ...pass }) : out(200, { state: 'gone' });
  }

  if (!user) return out(401, { error: 'Intră întâi în Reverb online.' });
  const church = UUID.test(String(m.church_id || '')) ? String(m.church_id) : '';
  if (!church || !(await store.canManage(user, church))) return out(403, { error: 'Doar coordonatorii bisericii văd codul și cererile.' });

  const fresh = async () => {                                   // un cod nou, care nu e al altei biserici
    for (let i = 0; i < 6; i++) { const c = newCode(ctx.bytes(6)); if (await store.setCode(church, c, user)) return c; }
    return '';
  };
  if (action === 'list') {
    const code = (await store.code(church)) || (await fresh());
    return code ? out(200, { code: fmtCode(code), requests: (await store.waiting(church, now)).map(seen) }) : out(500, { error: 'Nu am putut face codul. Mai încearcă.' });
  }
  if (action === 'newCode') { const code = await fresh(); return code ? out(200, { code: fmtCode(code) }) : out(500, { error: 'Nu am putut schimba codul. Mai încearcă.' }); }

  if (action === 'accept' || action === 'refuse') {
    const r = UUID.test(String(m.id || '')) ? await store.request(m.id) : null;
    const none = out(404, { error: 'Cererea nu mai e în așteptare. Poate a răspuns deja alt coordonator.' });
    if (!r || r.church_id !== church || r.state !== 'waiting' || !alive(r, now)) return none;
    const stamp = { decided_by: user, decided_at: now.toISOString() };
    if (action === 'refuse') return (await store.decide(r.id, { state: 'refused', ...stamp })) ? out(200, { ok: true }) : none;
    if (r.kind === 'hub') {
      const devs = await store.hubs(church);
      if (devs.filter(d => d.last_seen).length >= MAX_HUBS) return out(400, { error: 'Sunt deja 10 calculatoare legate. Scoate unul întâi.' });
      const main = m.main === true || (m.main !== false && !devs.some(d => d.main && d.last_seen));
      if (!(await store.decide(r.id, { state: 'accepted', ...stamp }))) return none;
      // de aici calculatorul face ce face și la codul QR: întreabă, află că i s-a dat voie și își primește cheia, văzută de nimeni
      if (!(await store.letHub(r, main, new Date(now.getTime() + 10 * 60e3).toISOString()))) {
        await store.decide(r.id, { state: 'waiting', decided_by: null, decided_at: null }, 'accepted');
        return out(500, { error: 'Nu a mers. Mai încearcă o dată.' });
      }
      return out(200, { ok: true, main });
    }
    // un om: ori e cineva deja trecut la Oameni (ales de coordonator), ori unul nou, cu numele verificat de coordonator
    let invite = '', made = false;
    if (m.as) {
      const inv = UUID.test(String(m.as)) ? await store.invite(m.as) : null;
      if (!inv || inv.church_id !== church || inv.revoked_at) return out(400, { error: 'Omul ales nu mai e în lista bisericii.' });
      invite = inv.id;
    } else {
      const name = cleanName(m.name, 80) || r.name;
      invite = await store.newInvite(church, user, name); made = true;
      if (!invite) return out(500, { error: 'Nu a mers. Mai încearcă o dată.' });
    }
    if (!(await store.decide(r.id, { state: 'accepted', invite_id: invite, ...stamp }))) { if (made) await store.dropInvite(invite); return none; }
    return out(200, { ok: true });
  }
  return out(400, { error: 'Acțiune necunoscută' });
}
