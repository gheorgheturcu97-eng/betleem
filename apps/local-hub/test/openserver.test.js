// 🏠 A church opens itself (29 Dec 2026): the rules of supabase/functions/reverb-open, with a fake database.
// No real names, no real church.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { openChurch, adminLink, openInput, OPEN_LIMITS } from '../../../supabase/functions/_shared/openserver.js';

const sha256 = async s => createHash('sha256').update(s).digest('hex'), newToken = () => randomBytes(24).toString('base64url');
function fake() {
  const T = { churches: [], devices: [], invites: [], opens: [], killed: [] }; let n = 0;
  const db = {
    countOpens: async (since, src) => T.opens.filter(o => o.at > since && (!src || o.source === src)).length,
    logOpen: async src => { T.opens.push({ at: new Date(T.now || Date.now()).toISOString(), source: src || null }); },
    insertChurch: async row => { const c = { id: 'c' + (++n), ...row }; T.churches.push(c); return { id: c.id, name: c.name }; },
    dropChurch: async id => { T.churches = T.churches.filter(c => c.id !== id); },
    insertDevice: async row => { if (T.failDevice) throw new Error('bum'); T.devices.push({ id: 'd' + (++n), revoked_at: null, ...row }); },
    insertInvite: async row => { const i = { id: 'i' + (++n), revoked_at: null, created_at: new Date((T.now || Date.now()) + n).toISOString(), ...row }; if (!i.person_id) i.person_id = i.id; T.invites.push(i); return i.id; },
    deviceByHash: async h => T.devices.find(d => d.token_hash === h) || null,
    church: async id => T.churches.find(c => c.id === id) || null,
    hubInvites: async c => T.invites.filter(i => i.church_id === c && i.role === 'coordinator' && i.by_hub).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    countLinks: async (c, since) => T.invites.filter(i => i.church_id === c && i.by_hub && i.created_at > since).length,
    revokeInvite: async id => { T.invites.find(i => i.id === id).revoked_at = 'acum'; },
    killSessions: async uid => { T.killed.push(uid); },
  };
  return { T, db };
}
const good = { name: 'Biserica de Probă', city: 'Orașul de probă', admin: 'Om De Probă', device: 'Mac-de-proba' };

test('🏠 o biserică se deschide singură: biserica însemnată, cheia calculatorului și linkul de coordonator, ținute doar ca amprente', async () => {
  const { T, db } = fake();
  const r = await openChurch({ input: good, source: '203.0.113.7', db, newToken, sha256 });
  assert.equal(r.status, 200); assert.equal(r.church.name, 'Biserica de Probă'); assert.equal(r.minutes, OPEN_LIMITS.linkMinutes);
  assert.deepEqual(T.churches[0], { id: r.church.id, name: 'Biserica de Probă', city: 'Orașul de probă', self_opened: true });
  assert.equal(T.devices[0].token_hash, await sha256(r.key)); assert.equal(T.devices[0].main, true); assert.equal(T.devices[0].church_id, r.church.id);
  const inv = T.invites[0]; assert.equal(inv.token_hash, await sha256(r.token)); assert.equal(inv.role, 'coordinator'); assert.equal(inv.by_hub, true); assert.equal(inv.display_name, 'Om De Probă');
  assert.ok(Date.parse(inv.expires_at) - Date.now() <= 61 * 60000, 'codul QR al coordonatorului ține cel mult o oră');
  const all = JSON.stringify(T); assert.ok(!all.includes(r.key) && !all.includes(r.token) && !all.includes('203.0.113.7'), 'nici cheia, nici linkul, nici adresa nu sunt ținute');
  assert.ok(r.key.length >= 24 && r.key.length <= 80 && r.token.length >= 24 && r.token.length <= 64, 'cheia și linkul au lungimile pe care le primesc reverb-hub și reverb-link');
});

test('🏠 ce nu trece: fără nume, fără numele omului, adrese de internet în nume', () => {
  assert.match(openInput({ name: ' ', admin: 'Om' }).error, /numele bisericii/); assert.match(openInput({ name: '12345', admin: 'Om' }).error, /numele bisericii/);
  assert.match(openInput({ name: 'Biserica', admin: '' }).error, /numele tău/);
  assert.match(openInput({ name: 'Vezi https://exemplu.ro', admin: 'Om' }).error, /adrese/); assert.match(openInput({ name: 'Biserica', city: '<b>', admin: 'Om' }).error, /adrese/);
  const ok = openInput({ name: '  Biserica\n de   Probă ', city: 'x'.repeat(200), admin: 'Om De Probă' });
  assert.equal(ok.name, 'Biserica de Probă'); assert.equal(ok.city.length, 80); assert.equal(ok.device, 'Calculatorul bisericii');
});

test('🛡 piedica împotriva abuzului: câteva pe zi de pe aceeași conexiune, câteva zeci pe zi în total; a doua zi merge iar', async () => {
  const { T, db } = fake();
  for (let i = 0; i < OPEN_LIMITS.perSource; i++) assert.equal((await openChurch({ input: good, source: 'a', db, newToken, sha256 })).status, 200);
  const no = await openChurch({ input: good, source: 'a', db, newToken, sha256 });
  assert.equal(no.status, 429); assert.equal(T.churches.length, OPEN_LIMITS.perSource, 'nimic făcut peste limită');
  assert.equal((await openChurch({ input: good, source: 'b', db, newToken, sha256 })).status, 200, 'altă conexiune nu e oprită');
  assert.equal((await openChurch({ input: good, source: 'a', db, newToken, sha256, now: Date.now() + 25 * 36e5 })).status, 200, 'după o zi merge iar');
  const g = fake(); for (let i = 0; i < OPEN_LIMITS.perDay; i++) await openChurch({ input: good, source: 's' + i, db: g.db, newToken, sha256 });
  assert.equal((await openChurch({ input: good, source: 'nou', db: g.db, newToken, sha256 })).status, 429);
  assert.equal(g.T.churches.length, OPEN_LIMITS.perDay);
});

test('🏠 dacă ceva se rupe la mijloc, nu rămâne o biserică pe jumătate', async () => {
  const { T, db } = fake(); T.failDevice = true;
  await assert.rejects(openChurch({ input: good, source: 'a', db, newToken, sha256 }));
  assert.equal(T.churches.length, 0); assert.equal(T.invites.length, 0);
});

test('🔑 telefon nou: calculatorul bisericii face un cod nou pentru ACELAȘI coordonator; codul vechi nu mai merge', async () => {
  const { T, db } = fake();
  const o = await openChurch({ input: good, source: 'a', db, newToken, sha256 });
  T.invites[0].user_id = 'u1';                                   // the coordinator used the first code on his phone
  const r = await adminLink({ key: o.key, db, newToken, sha256 });
  assert.equal(r.status, 200); assert.notEqual(r.token, o.token);
  assert.equal(T.invites[0].revoked_at, 'acum'); const nu = T.invites[1];
  assert.equal(nu.user_id, 'u1'); assert.equal(nu.person_id, T.invites[0].person_id); assert.equal(nu.display_name, 'Om De Probă'); assert.equal(nu.token_hash, await sha256(r.token));
  assert.deepEqual(T.killed, [], 'telefonul vechi rămâne înăuntru dacă nu s-a spus că e pierdut');
  const l = await adminLink({ key: o.key, lost: true, db, newToken, sha256 });
  assert.equal(l.status, 200); assert.deepEqual(T.killed, ['u1']); assert.equal(T.invites.filter(i => !i.revoked_at).length, 1);
});

test('🔐 cine NU primește cod de coordonator: cheie greșită, calculator scos, calculator secundar, biserică deschisă de administrator', async () => {
  const { T, db } = fake();
  const o = await openChurch({ input: good, source: 'a', db, newToken, sha256 });
  assert.equal((await adminLink({ key: 'x'.repeat(40), db, newToken, sha256 })).status, 403); assert.equal((await adminLink({ key: '', db, newToken, sha256 })).status, 403);
  const extra = newToken(); T.devices.push({ id: 'dx', church_id: o.church.id, token_hash: await sha256(extra), main: false, revoked_at: null });
  assert.match((await adminLink({ key: extra, db, newToken, sha256 })).error, /doar de pe calculatorul bisericii/);
  const old = newToken(); T.churches.push({ id: 'vechi', name: 'Biserică veche', self_opened: false }); T.devices.push({ id: 'dv', church_id: 'vechi', token_hash: await sha256(old), main: true, revoked_at: null });
  const no = await adminLink({ key: old, db, newToken, sha256 }); assert.equal(no.status, 403); assert.match(no.error, /un coordonator/);
  T.devices[0].revoked_at = 'ieri'; assert.equal((await adminLink({ key: o.key, db, newToken, sha256 })).status, 403);
  assert.equal(T.invites.length, 1, 'niciun link făcut');
});

test('🔐 un link făcut de un om (nu de calculator) nu e atins de codul calculatorului', async () => {
  const { T, db } = fake();
  const o = await openChurch({ input: good, source: 'a', db, newToken, sha256 });
  T.invites.push({ id: 'om', church_id: o.church.id, role: 'coordinator', by_hub: false, created_by: 'u9', user_id: 'u9', revoked_at: null, created_at: new Date(Date.now() + 5000).toISOString() });
  await adminLink({ key: o.key, lost: true, db, newToken, sha256 });
  assert.equal(T.invites.find(i => i.id === 'om').revoked_at, null); assert.deepEqual(T.killed, []);
});

test('📄 funcția de pe server folosește aceste reguli și nu scrie în jurnal ce a tastat omul', () => {
  const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
  const fnc = rd('../../../supabase/functions/reverb-open/index.ts'), sql = rd('../../../supabase/migrations/20261229200000_reverb_self_open.sql');
  assert.match(fnc, /import \{ openChurch, adminLink \} from '\.\.\/_shared\/openserver\.js'/);
  assert.deepEqual(fnc.match(/console\.\w+\([^\n]*/g), ["console.error('reverb-open', (e as Error).message);"]);
  assert.match(fnc, /\.eq\('self_opened', true\)/, 'la o greșeală se șterge doar o biserică deschisă acum, de aici');
  for (const col of ['self_opened', 'by_hub', 'church_opens']) assert.ok(sql.includes(col), col);
  assert.match(sql, /revoke all on public\.church_opens from anon, authenticated/);
});

// ── the church computer's side (src/reverb-sync.js) ──
import { createReverbSync, APP_URL } from '../src/reverb-sync.js';
import { defaultPlan, newToken as planToken } from '../src/plan.js';

test('🖥 calculatorul își deschide biserica: își ține cheia, linkul de coordonator îl dă doar ca să fie arătat (nu-l scrie nicăieri)', async () => {
  const files = {}, fsx = { readFileSync: f => { if (!(f in files)) throw new Error('none'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } };
  const KEY = 'K'.repeat(40), TOK = 'T'.repeat(32), TOK2 = 'U'.repeat(32), calls = [], logs = [];
  const fetchImpl = async (url, o) => {
    const m = JSON.parse(o.body), fn = url.split('/').pop(); calls.push(fn + ':' + m.action + ':' + (m.key ? 'cu-cheie' : 'fără-cheie'));
    const res = (status, body) => ({ status, ok: status < 300, json: async () => body });
    if (fn === 'reverb-open' && m.action === 'open') return m.admin ? res(200, { key: KEY, token: TOK, church: { id: 'c9', name: m.name }, minutes: 60 }) : res(400, { error: 'Scrie numele tău: așa apari în echipă, ca coordonator.' });
    if (fn === 'reverb-open' && m.action === 'adminLink') return m.key === KEY ? res(200, { token: TOK2, minutes: 60 }) : res(403, { error: 'cheie' });
    if (m.action === 'hello') return res(200, { ok: true });
    if (m.action === 'pull') return res(200, { church: { id: 'c9', name: 'Biserica de Probă' }, doc: null, version: 0, people: [] });
    if (m.action === 'push') return res(200, { version: 1 });
    return res(200, {});
  };
  const plan = defaultPlan();
  const r = createReverbSync({ file: '/o', fs: fsx, getPlan: () => plan, liveId: () => null, applied: () => {}, newToken: planToken, hubUrl: () => '', fetchImpl, every: 1e9, log: t => logs.push(t) });
  await assert.rejects(r.adminLink(), /nu e legat/);
  await assert.rejects(r.openChurch({ name: 'Biserica de Probă', city: '', admin: '', device: 'Mac', local: 'L1' }), /numele tău/);
  assert.equal(r.status().linked, false, 'o deschidere refuzată nu leagă nimic');
  const o = await r.openChurch({ name: 'Biserica de Probă', city: 'Oraș', admin: 'Om De Probă', device: 'Mac', local: 'L1' });
  assert.equal(o.link, `${APP_URL}/#t=${TOK}`); assert.equal(o.church.name, 'Biserica de Probă'); assert.equal(o.minutes, 60);
  assert.equal(calls[1], 'reverb-open:open:fără-cheie', 'deschiderea nu trimite nicio cheie veche');
  const s = r.status(); assert.equal(s.linked, true); assert.equal(s.self, true); assert.equal(s.local, 'L1');
  assert.ok(files['/o'].includes(KEY), 'cheia calculatorului e ținută, ca la orice legare');
  assert.ok(!files['/o'].includes(TOK) && !logs.join().includes(TOK) && !JSON.stringify(s).includes(TOK), 'linkul de coordonator nu e scris nicăieri');
  await assert.rejects(r.openChurch({ name: 'Alta', admin: 'Om', local: 'L1' }), /deja legat/);
  const a = await r.adminLink(true); assert.equal(a.link, `${APP_URL}/#t=${TOK2}`);
  assert.ok(!files['/o'].includes(TOK2));
  r.unlink(); assert.equal(r.status().self, undefined, 'după dezlegare nu mai e „cheia bisericii”');
});

test('🖥 calculatorul: ruta și dialogul „Reverb online” au deschiderea și codul QR al coordonatorului', () => {
  const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), srv = rd('../src/server.js'), ui = rd('../public/control.html');
  assert.match(srv, /if \(m\.open\) \{ if \(R\.status\(\)\.linked\) return json\(res, 400/, 'un calculator deja legat nu deschide altă biserică');
  assert.match(srv, /if \(req\.viaDoor \|\| !checkLeader\(req\)\) return json\(res, 403, \{ error: 'Doar liderul, pe calculatorul bisericii\.' \}\);\n      if \(req\.method === 'POST'\) \{\n        const m = JSON\.parse\(await body\(req, 2000\)/, 'doar liderul, la calculatorul bisericii');
  assert.match(srv, /if \(\(m\.open \|\| m\.adminLink\) && !localReq\(req\)\) return json\(res, 403/, 'doar din aplicația de pe calculatorul însuși, nu de pe un telefon din Wi-Fi');
  assert.ok(srv.indexOf('(m.open || m.adminLink) && !localReq(req)') < srv.indexOf('R.openChurch('), 'piedica e înaintea deschiderii');
  assert.match(ui, /\$\{r0\.atPc \? `<b>Biserica nu e încă în Reverb online\?/, 'butonul apare doar în aplicația de pe calculator');
  assert.match(ui, /r\.self && r\.atPc \?/);
  assert.match(ui, /id="rvOpen"/); assert.match(ui, /async function openChurchOnline/); assert.match(ui, /async function adminQrAgain/);
  assert.match(ui, /Mai mult → Dispozitive → „Leagă calculatorul”/, 'indicația veche (Planificare → ＋ Serviciu) e corectată');
  assert.doesNotMatch(ui, /Planificare → „＋ Serviciu” → „Leagă calculatorul”/);
  assert.doesNotMatch(ui.slice(ui.indexOf('async function showAdminQr'), ui.indexOf('async function linkDialog')), /localStorage|console\.|clipboard/, 'linkul din QR e doar desenat');
});

test('👁 proprietarul vede în lista lui ce biserici s-au deschis singure (primele, cu data); pagina merge și înainte de migrare', () => {
  const page = fs.readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
  assert.match(page, /select\('id, name, city, network_id, self_opened, created_at'\)/);
  assert.match(page, /if \(ce\) \(\{ data: cs \} = await sb\.from\('churches'\)\.select\('id, name, city, network_id'\)/, 'fără coloana nouă, lista vine ca înainte');
  assert.match(page, /deschisă singură/); assert.match(page, /s-au deschis singure/);
});
