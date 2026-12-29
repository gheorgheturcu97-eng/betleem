// 🏠 O biserică se deschide singură în Reverb online (29 dec. 2026, cerut de proprietar: „fiecare să poată să-și deschidă
// propria biserică în Reverb… fără intervenția mea… dar eu să văd ce biserici s-au deschis”).
// Calculatorul bisericii e cheia: el cere deschiderea, primește cheia lui (nevăzută de nimeni) și un link de coordonator
// pe care îl arată ca un cod QR omului care stă la el. Fără e-mail, fără parolă, fără cont făcut de cineva.
// Aici sunt doar regulile, curate (baza de date e dată ca funcții), ca să fie testate fără ea:
//   openChurch : verifică ce s-a scris, numără deschiderile (o piedică împotriva abuzului), face biserica, cheia
//                calculatorului și primul link de coordonator. Biserica e însemnată „deschisă singură”.
//   adminLink  : calculatorul bisericii (cel principal) cere un link nou pentru ACELAȘI coordonator (telefon nou sau
//                pierdut). Doar la bisericile deschise singure; la celelalte linkurile le face tot un coordonator.
export const OPEN_LIMITS = { perSource: 3, perDay: 40, hours: 24, linkMinutes: 60, linksPerDay: 20 };
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

/** what the person typed on the computer → clean fields, or the reason it is not enough */
export function openInput(m) {
  const name = clean(m?.name, 80), city = clean(m?.city, 80), admin = clean(m?.admin, 80), device = clean(m?.device, 60) || 'Calculatorul bisericii';
  if (name.length < 2 || !/\p{L}/u.test(name)) return { error: 'Scrie numele bisericii.' };
  if (/https?:|www\.|[<>]/i.test(name + city + admin)) return { error: 'Numele nu poate conține adrese de internet.' };
  if (admin.length < 2 || !/\p{L}/u.test(admin)) return { error: 'Scrie numele tău: așa apari în echipă, ca coordonator.' };
  return { name, city, admin, device };
}

/** db = { countOpens(sinceIso, source|null), logOpen(source), insertChurch(row) → {id,name}, dropChurch(id),
 *         insertDevice(row), insertInvite(row) → id }
 *  Returns { status: 200, key, token, church, minutes } or { status, error }. */
export async function openChurch({ input, source = '', db, now = Date.now(), newToken, sha256, limits = OPEN_LIMITS }) {
  const x = openInput(input); if (x.error) return { status: 400, error: x.error };
  const since = new Date(now - limits.hours * 36e5).toISOString();
  const src = source ? await sha256('open:' + source) : '';          // never the address itself, only its fingerprint
  const [mine, all] = await Promise.all([src ? db.countOpens(since, src) : 0, db.countOpens(since, null)]);
  if (mine >= limits.perSource) return { status: 429, error: 'De pe această conexiune s-au deschis deja câteva biserici azi. Mai încearcă mâine.' };
  if (all >= limits.perDay) return { status: 429, error: 'Azi s-au deschis foarte multe biserici. Mai încearcă mâine.' };
  await db.logOpen(src);                                             // counted first: many requests at once still stop at the limit
  const church = await db.insertChurch({ name: x.name, city: x.city || null, self_opened: true });
  try {
    const key = newToken() + newToken().slice(0, 8), token = newToken();
    await db.insertDevice({ church_id: church.id, token_hash: await sha256(key), main: true, name: x.device });
    await db.insertInvite({ church_id: church.id, token_hash: await sha256(token), role: 'coordinator', departments: [], leads: [], person_id: null,
      display_name: x.admin, created_by: null, by_hub: true, user_id: null, expires_at: new Date(now + limits.linkMinutes * 60000).toISOString() });
    return { status: 200, key, token, church: { id: church.id, name: church.name }, minutes: limits.linkMinutes };
  } catch (e) { await db.dropChurch(church.id).catch(() => {}); throw e; }   // nothing half-made is left behind
}

/** db = { deviceByHash(hash) → {id, church_id, main, revoked_at}|null, church(id) → {id, name, self_opened}|null,
 *         hubInvites(church_id) → [{id, user_id, person_id, display_name, revoked_at, created_at}] (the coordinator links made by a computer, newest first),
 *         countLinks(church_id, sinceIso), revokeInvite(id), killSessions(user_id), insertInvite(row) → id }
 *  lost: the old phone is put out too (its sessions are closed). Returns { status: 200, token, minutes } or { status, error }. */
export async function adminLink({ key, lost = false, db, now = Date.now(), newToken, sha256, limits = OPEN_LIMITS }) {
  const k = String(key || ''); if (k.length < 24 || k.length > 80) return { status: 403, error: 'Cheia calculatorului nu e bună.' };
  const dev = await db.deviceByHash(await sha256(k));
  if (!dev || dev.revoked_at) return { status: 403, error: 'Calculatorul acesta nu mai e legat.' };
  if (!dev.main) return { status: 403, error: 'Codul pentru coordonator se face doar de pe calculatorul bisericii.' };
  const church = await db.church(dev.church_id);
  if (!church?.self_opened) return { status: 403, error: 'La această biserică linkurile de coordonator le face un coordonator, din Reverb online.' };
  if (await db.countLinks(church.id, new Date(now - 864e5).toISOString()) >= limits.linksPerDay) return { status: 429, error: 'Prea multe coduri azi. Mai încearcă mâine.' };
  const all = await db.hubInvites(church.id), last = all[0] || null;
  for (const inv of all) if (!inv.revoked_at) await db.revokeInvite(inv.id);     // the code shown before stops working
  if (lost && last?.user_id) await db.killSessions(last.user_id);
  const token = newToken();
  await db.insertInvite({ church_id: church.id, token_hash: await sha256(token), role: 'coordinator', departments: [], leads: [],
    person_id: last ? last.person_id || last.id : null, display_name: last?.display_name || 'Coordonator', created_by: null, by_hub: true, user_id: last?.user_id || null,
    expires_at: new Date(now + limits.linkMinutes * 60000).toISOString() });
  return { status: 200, token, minutes: limits.linkMinutes };
}

// 🚪 Închide / redeschide o biserică (29 dec. 2026, cerut de proprietar: „pune și opțiunea să pot închide o biserică”).
// Doar administratorul Reverb. Închis = nimeni nu mai intră și nimic nu se mai sincronizează, dar NIMIC nu se șterge:
// calculatoarele și linkurile ei sunt oprite, oamenii ei sunt scoși din lista de acces, iar tot ce s-a oprit e ținut
// într-o „cutie” (church_closed), ca redeschiderea să le pună la loc exact cum erau. Programul, cântările și fișierele
// bisericii rămân neatinse. Pașii pot fi reluați fără pagubă dacă unul se rupe la mijloc.
const foldName = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const adminOnly = async (uid, db) => (uid && await db.isAdmin(uid)) ? null : { status: 403, error: 'Doar administratorul Reverb poate închide sau redeschide o biserică.' };

/** db = { isAdmin(uid), church(id) → {id, name, closed_at}|null, closure(id) → {church_id, closed_at, closed_by, devices, invites, members}|null,
 *         saveClosure(row), openDevices(id) → [id], openInvites(id) → [id], members(id) → [row],
 *         setClosed(id, iso|null), stampDevices(ids, iso|null), dropCodes(id), stampInvites(ids, iso|null), dropMembers(id) }
 *  name: the church's name typed again by the administrator (so the wrong church is never closed by a slip). */
export async function closeChurch({ uid, church, name, db, now = Date.now() }) {
  const no = await adminOnly(uid, db); if (no) return no;
  const c = await db.church(String(church || '')); if (!c) return { status: 404, error: 'Biserica nu există.' };
  if (!foldName(name) || foldName(name) !== foldName(c.name)) return { status: 400, error: 'Scrie numele bisericii întocmai: așa sunt sigur că pe ea o închizi.' };
  const old = await db.closure(c.id), by = k => r => String(r?.[k] ?? r), merge = (a, b, k) => [...a, ...b.filter(x => !a.some(y => by(k)(y) === by(k)(x)))];
  const box = { church_id: c.id, closed_at: old?.closed_at || new Date(now).toISOString(), closed_by: old?.closed_by || uid,
    devices: merge(old?.devices || [], await db.openDevices(c.id)), invites: merge(old?.invites || [], await db.openInvites(c.id)),
    members: merge(old?.members || [], await db.members(c.id), 'user_id') };
  await db.saveClosure(box);                                          // the box first: nothing is stopped before it is written down
  await db.setClosed(c.id, box.closed_at);
  if (box.devices.length) await db.stampDevices(box.devices, box.closed_at);
  await db.dropCodes(c.id);
  if (box.invites.length) await db.stampInvites(box.invites, box.closed_at);
  await db.dropMembers(c.id);
  return { status: 200, closed_at: box.closed_at, computers: box.devices.length, people: box.members.length };
}

/** db = the same, plus { putMember(row) → true|false (false: that account no longer exists), dropClosure(id) } */
export async function reopenChurch({ uid, church, db }) {
  const no = await adminOnly(uid, db); if (no) return no;
  const c = await db.church(String(church || '')); if (!c) return { status: 404, error: 'Biserica nu există.' };
  const box = await db.closure(c.id);
  if (!box && !c.closed_at) return { status: 400, error: 'Biserica nu e închisă.' };
  let people = 0;
  for (const m of box?.members || []) if (await db.putMember(m)) people++;
  if (box?.invites?.length) await db.stampInvites(box.invites, null);
  if (box?.devices?.length) await db.stampDevices(box.devices, null);
  await db.setClosed(c.id, null);
  if (box) await db.dropClosure(c.id);                                // last: until here a failed step can simply be tried again
  return { status: 200, computers: box?.devices?.length || 0, people };
}
