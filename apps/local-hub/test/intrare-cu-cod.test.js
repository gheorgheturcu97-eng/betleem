// 🚪 Codul bisericii (30 dec. 2026): un cod fix pe biserică; cine îl scrie așteaptă acceptul unui coordonator.
// Toate datele de aici sunt inventate.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { handle, codeOf, fmtCode, cleanName, newCode, ABC, MAX_WAITING, MAX_FAILS } from '../../../supabase/functions/_shared/join-server.js';
import * as J from '../../web/core/join.js';
import { createReverbSync } from '../src/reverb-sync.js';
import { newToken } from '../src/plan.js';

const rd = p => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const C1 = '11111111-1111-4111-8111-111111111111', C2 = '22222222-2222-4222-8222-222222222222';
const sha = async t => crypto.createHash('sha256').update(t).digest('hex');
const uuid = () => crypto.randomUUID();
const PERSON = n => ('telefon-inventat-' + n).padEnd(40, 'x'), HUB = n => ('CALCULATR' + n).padEnd(24, 'A').replace(/[^A-Z2-9]/g, 'B');

/** the tables, in memory: only what the function's store does */
function world() {
  const W = { codes: { [C1]: 'ABC234', [C2]: 'XYZ789' }, churches: { [C1]: { id: C1, name: 'Biserica de probă' }, [C2]: { id: C2, name: 'Altă biserică' } },
    rows: [], fails: 0, coords: { coord1: [C1], coord1b: [C1], coord2: [C2] }, hubs: [], hubCodes: [], invites: [{ id: uuid(), church_id: C1, display_name: 'Om existent' }, { id: uuid(), church_id: C2, display_name: 'Om din altă biserică' }],
    told: [], signed: [], seq: 0 };
  W.store = {
    fails: async () => W.fails, fail: async () => { W.fails++; },
    churchByCode: async c => { const id = Object.keys(W.codes).find(k => W.codes[k] === c); return id ? { ...W.churches[id] } : null; },
    code: async ch => W.codes[ch] || '',
    setCode: async (ch, c) => { if (Object.entries(W.codes).some(([k, v]) => v === c && k !== ch)) return false; W.codes[ch] = c; return true; },
    bySecret: async hs => W.rows.find(r => hs.includes(r.secret_hash)) || null,
    request: async id => W.rows.find(r => r.id === id) || null,
    waiting: async (ch, now) => W.rows.filter(r => r.church_id === ch && r.state === 'waiting' && Date.parse(r.expires_at) > now.getTime()),
    add: async row => { W.rows.push({ id: uuid(), ...row }); return true; },
    drop: async id => { W.rows = W.rows.filter(r => !(r.id === id && r.state === 'waiting')); },
    decide: async (id, set, from = 'waiting') => { const r = W.rows.find(x => x.id === id && x.state === from); if (!r) return false; Object.assign(r, set); return true; },
    canManage: async (u, ch) => (W.coords[u] || []).includes(ch),
    hubs: async ch => W.hubs.filter(h => h.church_id === ch),
    letHub: async (r, main, until) => { W.hubCodes.push({ code_hash: r.secret_hash, church_id: r.church_id, main, expires_at: until }); return true; },
    invite: async id => W.invites.find(i => i.id === id) || null,
    newInvite: async (ch, by, name) => { const id = uuid(); W.invites.push({ id, church_id: ch, display_name: name, role: 'member', created_by: by }); return id; },
    dropInvite: async id => { W.invites = W.invites.filter(i => i.id !== id); },
    signIn: async r => { const inv = W.invites.find(i => i.id === r.invite_id); if (!inv || inv.revoked_at) return null; W.signed.push(inv.id); return { token_hash: 'intrare-' + (++W.seq), type: 'magiclink' }; },
    tell: async (ch, kind) => { W.told.push([ch, kind]); },
  };
  W.at = new Date('2026-12-30T10:00:00Z');
  W.call = (m, user = '') => handle(W.store, m, user, { now: W.at, sha, bytes: n => crypto.randomBytes(n) });
  return W;
}
const ask = (W, n, o = {}) => W.call({ action: 'ask', code: 'abc-234', kind: 'person', name: 'Om Inventat ' + n, device: 'iPhone, din browser', secret: PERSON(n), ...o });

test('🚪 un om scrie codul bisericii: NU intră, așteaptă; un coordonator acceptă și abia atunci primește intrarea', async () => {
  const W = world();
  const a = await ask(W, 1);
  assert.equal(a.status, 200); assert.deepEqual(a.body, { state: 'waiting', church: { name: 'Biserica de probă' } }, 'află doar numele bisericii');
  assert.deepEqual(W.told, [[C1, 'person']], 'coordonatorii sunt anunțați');
  assert.equal(W.rows[0].secret_hash, await sha('join:' + PERSON(1)), 'în tabel ajunge doar amprenta secretului');
  assert.ok(!JSON.stringify(W.rows).includes(PERSON(1)), 'secretul nu se păstrează');
  assert.deepEqual((await W.call({ action: 'wait', secret: PERSON(1) })).body, { state: 'waiting' }, 'cât așteaptă, nu primește nimic');
  assert.equal(W.signed.length, 0);

  const l = await W.call({ action: 'list', church_id: C1 }, 'coord1');
  assert.equal(l.body.code, 'ABC-234'); assert.equal(l.body.requests.length, 1);
  assert.deepEqual(Object.keys(l.body.requests[0]).sort(), ['at', 'device', 'id', 'kind', 'name'], 'coordonatorul vede numele, felul dispozitivului și ora; nimic altceva');
  const id = l.body.requests[0].id;
  assert.equal((await W.call({ action: 'accept', church_id: C1, id }, 'coord1')).status, 200);
  const inv = W.invites.at(-1);
  assert.equal(inv.role, 'member', 'intră ca membru simplu'); assert.equal(inv.display_name, 'Om Inventat 1'); assert.equal(inv.church_id, C1);
  const w = await W.call({ action: 'wait', secret: PERSON(1) });
  assert.equal(w.body.state, 'accepted'); assert.ok(w.body.token_hash); assert.deepEqual(W.signed, [inv.id]);
  assert.deepEqual((await W.call({ action: 'wait', secret: PERSON(2) })).body, { state: 'gone' }, 'alt secret nu află nimic');
  assert.equal((await W.call({ action: 'list', church_id: C1 }, 'coord1')).body.requests.length, 0, 'cererea rezolvată iese din listă');
  assert.equal((await W.call({ action: 'accept', church_id: C1, id }, 'coord1b')).status, 404, 'al doilea coordonator nu mai răspunde o dată');
});

test('🚪 coordonatorul poate spune că e un om deja trecut la Oameni; un om din altă biserică nu poate fi ales', async () => {
  const W = world(); await ask(W, 1); await ask(W, 2);
  const [r1, r2] = W.rows, mine = W.invites[0], other = W.invites[1], n = W.invites.length;
  assert.equal((await W.call({ action: 'accept', church_id: C1, id: r1.id, as: other.id }, 'coord1')).status, 400);
  assert.equal(r1.state, 'waiting', 'cererea rămâne în așteptare');
  assert.equal((await W.call({ action: 'accept', church_id: C1, id: r1.id, as: mine.id }, 'coord1')).status, 200);
  assert.equal(W.invites.length, n, 'nu se face un om nou'); assert.equal(r1.invite_id, mine.id);
  assert.equal((await W.call({ action: 'refuse', church_id: C1, id: r2.id }, 'coord1')).status, 200);
  assert.deepEqual((await W.call({ action: 'wait', secret: PERSON(2) })).body, { state: 'refused' });
  assert.equal(W.signed.length, 0, 'cel refuzat nu primește nicio intrare');
});

test('🚪 un calculator scrie codul bisericii: după „Permite” primește voie pe drumul codului QR, cheia nu trece pe aici', async () => {
  const W = world();
  const a = await W.call({ action: 'ask', code: 'ABC234', kind: 'hub', name: 'Laptop inventat', device: 'Mac', secret: HUB(1) });
  assert.equal(a.status, 200); assert.deepEqual(W.told, [[C1, 'hub']]);
  assert.equal(W.rows[0].secret_hash, await sha('pair:' + HUB(1)), 'aceeași amprentă pe care o caută reverb-code la codul QR');
  assert.equal(W.hubCodes.length, 0, 'până la accept, calculatorul nu are voie');
  const r = await W.call({ action: 'accept', church_id: C1, id: W.rows[0].id }, 'coord1');
  assert.deepEqual(r.body, { ok: true, main: true }, 'primul calculator legat e al bisericii');
  assert.deepEqual(W.hubCodes.map(h => [h.code_hash, h.church_id, h.main]), [[W.rows[0].secret_hash, C1, true]]);
  assert.ok(Date.parse(W.hubCodes[0].expires_at) - W.at.getTime() <= 10 * 60e3, 'voia ține câteva minute');
  assert.deepEqual((await W.call({ action: 'wait', secret: HUB(1) })).body, { state: 'accepted' }, 'fără cheie și fără intrare de om');
  // al doilea calculator: laptop, pe lângă cel al bisericii; zece legate → niciunul în plus
  W.hubs.push({ church_id: C1, main: true, last_seen: '2026-12-30T09:00:00Z' });
  await W.call({ action: 'ask', code: 'ABC234', kind: 'hub', name: 'Alt laptop inventat', secret: HUB(2) });
  assert.equal((await W.call({ action: 'accept', church_id: C1, id: W.rows[1].id }, 'coord1')).body.main, false);
  for (let i = 0; i < 9; i++) W.hubs.push({ church_id: C1, main: false, last_seen: '2026-12-30T09:00:00Z' });
  await W.call({ action: 'ask', code: 'ABC234', kind: 'hub', name: 'Încă un laptop', secret: HUB(3) });
  assert.equal((await W.call({ action: 'accept', church_id: C1, id: W.rows[2].id }, 'coord1')).status, 400);
  assert.equal(W.rows[2].state, 'waiting');
});

test('🔒 doar coordonatorii ACELEI biserici văd codul și răspund la cereri', async () => {
  const W = world(); await ask(W, 1); const id = W.rows[0].id;
  for (const action of ['list', 'newCode', 'accept', 'refuse']) {
    assert.equal((await W.call({ action, church_id: C1, id })).status, 401, action + ' fără cont');
    assert.equal((await W.call({ action, church_id: C1, id }, 'coord2')).status, 403, action + ' coordonator al altei biserici');
    assert.equal((await W.call({ action, church_id: C1, id }, 'un-membru')).status, 403, action + ' membru');
    assert.equal((await W.call({ action, church_id: 'nu-e-uuid', id }, 'coord1')).status, 403);
  }
  assert.equal((await W.call({ action: 'accept', church_id: C2, id }, 'coord2')).status, 404, 'cererea altei biserici nu se poate accepta de la a ta');
  assert.equal(W.rows[0].state, 'waiting'); assert.equal(W.codes[C1], 'ABC234');
});

test('🔒 codul greșit e numărat și nu spune nimic; după prea multe încercări ușa așteaptă', async () => {
  const W = world();
  for (const code of ['ZZZ999', 'abc', '', 'ABC2345', null]) { const r = await ask(W, 1, { code }); assert.equal(r.status, 404); assert.match(r.body.error, /Codul bisericii nu e bun/); }
  assert.equal(W.fails, 5); assert.equal(W.rows.length, 0); assert.equal(W.told.length, 0);
  W.churches[C1].closed = true; assert.equal((await ask(W, 1)).status, 404, 'o biserică închisă nu primește cereri'); W.churches[C1].closed = false;
  W.fails = MAX_FAILS; assert.equal((await ask(W, 1)).status, 429, 'nici codul bun nu mai trece cât e ușa în așteptare');
  W.fails = 0;
  assert.equal((await ask(W, 1, { secret: 'scurt' })).status, 400); assert.equal((await ask(W, 1, { kind: 'altceva' })).status, 400);
  assert.equal((await ask(W, 1, { name: ' \n ' })).status, 400, 'fără nume nu se trimite');
  assert.equal((await W.call({ action: 'wait', secret: 'scurt' })).status, 400);
  assert.equal(W.rows.length, 0);
});

test('🔒 aceeași cerere nu se dublează; lista de așteptare are un capăt; cererea veche se stinge; renunțarea o șterge', async () => {
  const W = world();
  await ask(W, 1); await ask(W, 1); assert.equal(W.rows.length, 1); assert.equal(W.told.length, 1, 'coordonatorii nu sunt anunțați de două ori');
  for (let i = 2; i <= MAX_WAITING; i++) await ask(W, i);
  assert.equal(W.rows.length, MAX_WAITING); assert.equal((await ask(W, 99)).status, 429);
  await W.call({ action: 'cancel', secret: PERSON(2) }); assert.equal(W.rows.length, MAX_WAITING - 1, 'cine renunță iese din listă');
  const id = W.rows[0].id; W.at = new Date(W.at.getTime() + 8 * 864e5);
  assert.deepEqual((await W.call({ action: 'wait', secret: PERSON(1) })).body, { state: 'gone' }, 'după o săptămână cererea nu mai e');
  assert.equal((await W.call({ action: 'accept', church_id: C1, id }, 'coord1')).status, 404);
  assert.equal((await W.call({ action: 'list', church_id: C1 }, 'coord1')).body.requests.length, 0);
});

test('🚪 codul schimbat: cel vechi nu mai merge, oamenii deja intrați rămân; numele scris de un străin e curățat', async () => {
  const W = world();
  const n = await W.call({ action: 'newCode', church_id: C1 }, 'coord1');
  assert.match(n.body.code, /^[A-Z2-9]{3}-[A-Z2-9]{3}$/); assert.notEqual(n.body.code, 'ABC-234');
  assert.equal((await ask(W, 1)).status, 404, 'codul vechi'); assert.equal((await ask(W, 1, { code: n.body.code })).status, 200);
  delete W.codes[C2]; const l = await W.call({ action: 'list', church_id: C2 }, 'coord2');
  assert.match(l.body.code, /^[A-Z2-9]{3}-[A-Z2-9]{3}$/, 'biserica fără cod îl primește la prima deschidere');
  await ask(W, 2, { code: n.body.code, name: '  Ion\u202E\n\n  <b>Popescu</b>\u0000 ' + 'x'.repeat(100) });
  assert.equal(W.rows[1].name.length, 60); assert.ok(!/[\u0000-\u001f\u202e]/.test(W.rows[1].name)); assert.ok(W.rows[1].name.startsWith('Ion <b>Popescu</b> x'), 'semnele rămân text; pagina le arată ca text');
  assert.equal(codeOf('abc 234'), 'ABC234'); assert.equal(codeOf('ABC10O'), '', 'fără 0, 1'); assert.equal(fmtCode('abc234'), 'ABC-234'); assert.equal(cleanName(null), '');
  assert.match(newCode(crypto.randomBytes(6)), /^[A-Z2-9]{6}$/); assert.ok(!/[ILO01]/.test(ABC));
});

test('📱 pagina: aceleași reguli de curățenie ca serverul, secretul rămâne pe telefon, doar felul dispozitivului', () => {
  assert.equal(J.codeOf(' abc-234 '), 'ABC234'); assert.equal(J.fmtCode('ABC234'), 'ABC-234'); assert.equal(J.cleanName('  A \n B  '), 'A B');
  const s = J.newSecret(n => crypto.randomBytes(n)); assert.ok(J.isSecret(s)); assert.equal(s.length, 40); assert.notEqual(s, J.newSecret(n => crypto.randomBytes(n)));
  assert.equal(J.deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 20_0 like Mac OS X)', true), 'iPhone, aplicația Reverb');
  assert.equal(J.deviceName('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), 'Mac, din browser');
  assert.equal(J.held('{"s":"' + s + '","church":"Biserica de probă","name":"Om Inventat"}').church, 'Biserica de probă');
  assert.equal(J.held('{"s":"scurt"}'), null); assert.equal(J.held('nu e json'), null);
  assert.equal(J.line({ kind: 'hub', device: 'Mac', at: '2026-12-30T09:55:00Z' }, Date.parse('2026-12-30T10:00:00Z')), 'Calculator · Mac · acum 5 min');
  assert.match(J.inviteText('ABC234', 'Biserica de probă', 'app.reverbw.com'), /codul bisericii ABC-234/);
  const page = rd('../../web/index.html');
  assert.match(page, /id="joinCode"[\s\S]{0,400}id="joinName"[\s\S]{0,200}id="joinGo"/, 'ecranul de bun venit are codul și numele');
  assert.match(page, /joinFn\(\{ action: 'ask', code, kind: 'person', name, device: JOIN\.deviceName\(navigator\.userAgent, NATIVE\), secret: s \}\)/);
  assert.match(page, /if \(!me \|\| cur\(\)\?\.role !== 'coordinator'[^\n]+\$\('joinBox'\)\.hidden = true/, 'cardul cu codul apare doar coordonatorului');
  assert.match(page, /<b>\$\{esc\(q\.name\)\}<\/b>/, 'numele scris de un străin e arătat ca text');
  assert.match(page, /Acceptă doar pe cine cunoști/);
});

test('🔒 tabelele și funcția: nimeni nu le citește direct, nimic despre cerere în jurnal, notificarea nu poartă numele', () => {
  const sql = rd('../../../supabase/migrations/20261230120000_reverb_join.sql');
  for (const t of ['church_codes', 'join_requests']) {
    assert.match(sql, new RegExp(`alter table public\\.${t} enable row level security`)); assert.match(sql, new RegExp(`revoke all on public\\.${t} from public, anon, authenticated`));
    assert.match(sql, new RegExp(`grant select, insert, update, delete on public\\.${t} to service_role`));
  }
  assert.ok(!/create policy/i.test(sql), 'nicio regulă pentru oameni: doar funcția ajunge la ele');
  assert.ok(!/\b(phone|email|ip)\b/i.test(sql.replace(/--[^\n]*/g, '')), 'fără telefon, e-mail sau adresă');
  const fn = rd('../../../supabase/functions/reverb-join/index.ts'), rules = rd('../../../supabase/functions/_shared/join-server.js');
  assert.ok(!/console\.(log|error|warn)/.test(fn + rules), 'nimic nu se scrie în jurnal');
  assert.match(fn, /const OPEN = \['ask', 'wait', 'cancel'\]/); assert.match(fn, /eq\('state', from\)/, 'hotărârea se scrie o singură dată');
  const notify = rd('../../../supabase/functions/reverb-notify/index.ts'), j = notify.slice(notify.indexOf("m.action === 'join'"), notify.indexOf("if (m.action !== 'scan')"));
  assert.match(j, /!== SECRET\) return out\(401/, 'doar funcțiile pot cere anunțul'); assert.ok(!/m\.name|display_name/.test(j), 'numele scris de un străin nu ajunge pe ecranul blocat');
  assert.match(j, /eq\('role', 'coordinator'\)/);
});

test('💻 calculatorul: codul bisericii trimite o cerere și așteaptă; se leagă doar după acceptul unui coordonator', async () => {
  const seen = []; let state = 'waiting', agreed = false;
  const ok = b => ({ ok: true, status: 200, json: async () => b });
  const fetchImpl = async (url, o) => {
    const m = JSON.parse(o.body), fn = url.split('/').pop(); seen.push([fn, m.action, m.key || '', m.code || '', m.secret || '']);
    if (fn === 'reverb-join') return m.action === 'ask' ? (m.code === 'ABC-234' ? ok({ state: 'waiting', church: { name: 'Biserica de probă' } }) : { ok: false, status: 404, json: async () => ({ error: 'Codul bisericii nu e bun. Verifică-l cu coordonatorul.' }) }) : ok({ state });
    if (m.action === 'use') { if (!agreed) return ok({ waiting: true }); if (m.peek) return ok({ church: { id: 'c1', name: 'Biserica de probă' }, main: false }); return ok({ key: 'q'.repeat(32), church: { id: 'c1', name: 'Biserica de probă' }, main: false }); }
    if (m.action === 'pull') return ok({ church: { id: 'c1', name: 'Biserica de probă' }, doc: { services: [], departments: [], volunteers: [] }, version: 1, people: [] });
    return ok({ version: 2 });
  };
  const pc = () => { const files = {}; return createReverbSync({ file: '/z', fs: { readFileSync: f => { if (!files[f]) throw new Error('x'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } },
    getPlan: () => ({ services: [], departments: [], volunteers: [] }), liveId: () => null, applied: () => {}, newToken, hubUrl: () => '', fetchImpl, every: 1e9 }); };
  const a = pc(); await assert.rejects(a.pairAsk('ABC-234'), /Închide și deschide din nou/, 'fără fereastra de legare deschisă nu se cere nimic');
  const p = a.pairStart({ local: 'loc', name: 'Laptop inventat', every: 1e9 });
  await assert.rejects(a.pairAsk('ZZZ-999'), /Codul bisericii nu e bun/); assert.equal(a.status().pair.asked, undefined);
  assert.deepEqual(await a.pairAsk('ABC-234'), { church: { name: 'Biserica de probă' } });
  const sent = seen.find(x => x[1] === 'ask' && x[3] === 'ABC-234');
  assert.equal(sent[4], p.code, 'secretul cererii e codul lung al calculatorului, același pe care l-ar fi arătat ca QR'); assert.equal(sent[2], '', 'fără nicio cheie');
  assert.equal(a.status().pair.asked, true);
  for (let i = 0; i < 12; i++) await a.pairStep();
  assert.equal(a.status().linked, false, 'cât nu a răspuns nimeni, nu e legat'); assert.equal(a.status().pair.state, 'waiting');
  assert.ok(seen.some(x => x[0] === 'reverb-join' && x[1] === 'wait' && x[4] === p.code), 'întreabă din când în când dacă a fost refuzat');
  agreed = true; for (let i = 0; i < 4; i++) await a.pairStep();
  assert.equal(a.status().pair.state, 'done'); assert.equal(a.status().linked, true); assert.equal(a.status().church.name, 'Biserica de probă');
  // refuzat: se oprește și spune; închiderea ferestrei cât așteaptă retrage cererea
  const b = pc(); agreed = false; state = 'refused'; b.pairStart({ local: 'loc', name: 'Alt laptop', every: 1e9 }); await b.pairAsk('ABC-234');
  for (let i = 0; i < 12; i++) await b.pairStep();
  assert.equal(b.status().pair.state, 'refused'); assert.equal(b.status().linked, false);
  const c = pc(); state = 'waiting'; const q = c.pairStart({ local: 'loc', name: 'Al treilea', every: 1e9 }); await c.pairAsk('ABC-234'); c.pairStop(); await new Promise(r => setTimeout(r, 5));
  assert.ok(seen.some(x => x[1] === 'cancel' && x[4] === q.code)); assert.equal(c.status().pair, undefined);
  const ui = rd('../public/control.html');
  assert.match(ui, /length === 6\) \{[^\n]+\n\s+say\('Trimit cererea…'\); const a = await post\(\{ church: t \}\)/, 'șase semne = codul bisericii');
  assert.match(rd('../src/server.js'), /if \(m\.church\) \{ try \{ return json\(res, 200, \{ asked: await R\.pairAsk\(m\.church\) \}\)/);
});

test('🚪 un calculator abia instalat primește ce are biserica și nu trimite departamentele lui de început', async () => {
  const start = { services: [], departments: [{ id: 'l1', name: 'Închinare', positions: [{ id: 'x1', name: 'Tobe' }] }, { id: 'l2', name: 'Media', positions: [] }], volunteers: [] };
  const church = { services: [], departments: [{ id: 'd1', name: 'Închinare', positions: [{ id: 'p1', name: 'Voce' }] }], volunteers: [] };
  const run = async (doc, isFresh) => { const files = {}, plan = structuredClone(start), pushed = []; let look = { looks: [{ id: 'gol' }] };
    const s = createReverbSync({ file: '/z', fs: { readFileSync: f => { if (!files[f]) throw new Error('x'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } }, getPlan: () => plan, liveId: () => null, applied: () => {}, newToken, hubUrl: () => '', every: 1e9,
      fresh: () => ({ plan: isFresh, look: isFresh }), settings: { ready: () => true, get: () => structuredClone(look), apply: d => { look = d; return true; } },
      fetchImpl: async (u, o) => { const m = JSON.parse(o.body); if (/Push$|^push$/.test(m.action)) pushed.push([m.action, m.doc]);
        return { ok: true, status: 200, json: async () => m.action === 'pull' ? { church: { id: 'c1', name: 'B' }, doc, version: doc ? 4 : 0, people: [] } : m.action === 'settingsPull' ? { doc: doc ? { looks: [{ id: 'al-bisericii' }] } : null, version: 1 } : { version: 5 } }; } });
    await s.link('k'.repeat(32), 'loc'); s.unlink(); return { plan, pushed, look }; };
  const a = await run(church, true);
  assert.deepEqual(a.plan.departments, church.departments); assert.deepEqual(a.look, { looks: [{ id: 'al-bisericii' }] }); assert.deepEqual(a.pushed, [], 'nimic nu urcă peste ce are biserica');
  const b = await run(null, true);                               // biserica nu are încă nimic online: ce e aici e începutul
  assert.equal(b.plan.departments.length, 2); assert.equal(b.pushed.find(x => x[0] === 'push')[1].departments.length, 2);
  const srv = rd('../src/server.js'); assert.match(srv, /fresh: id => \{/); assert.match(srv, /here\.name === 'Biserica mea'/);
});

test('🚪 primul ecran cere codul; ghidul și pozele lui sunt aceleași pe calculator și pe internet', () => {
  const w = rd('../public/bun-venit.html'), c = rd('../public/control.html');
  assert.match(c, /if \(rvFresh\(\)\) \{ clearInterval\(t\); location\.replace\('\/bun-venit\.html'\)/);
  assert.match(w, /post\(\{ church: code \}\)/); assert.match(w, /editChurch/); assert.doesNotMatch(w, /localStorage\.setItem\([^)]*code/);
  assert.equal(rd('../public/ghid-coordonator.html'), rd('../../web/ghid-coordonator.html'));
  const g = rd('../public/ghid-coordonator.html'), d = rd('../../web/descarca.html');
  for (const src of new Set([...(g + d).matchAll(/ghid-poze\/[\w.-]+/g)].map(m => m[0]))) assert.deepEqual(fs.readFileSync(new URL('../public/' + src, import.meta.url)), fs.readFileSync(new URL('../../web/' + src, import.meta.url)), src);
  for (const t of [w, g, d]) assert.doesNotMatch(t, /fonts\.googleapis|[\u{1F000}-\u{1FAFF}]/u);
});

test('🖥 calculatorul din sală își păstrează ecranele și luminile la legare; planificarea vine', async () => {
  const mk = (own, cloudLook) => { const files = {}, plan = { services: [{ id: 'x', date: '2027-01-03T08:00:00Z', title: 'Al meu', items: [] }], departments: [], volunteers: [] }, asked = []; const box = { look: { display: { main: { size: 9 } } } };
    const s = createReverbSync({ file: '/z', fs: { readFileSync: f => { if (!files[f]) throw new Error('x'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } }, getPlan: () => plan, liveId: () => null, applied: () => {}, newToken, hubUrl: () => '', every: 1e9,
      fresh: () => ({ plan: false, look: false, own }), settings: { ready: () => true, get: () => structuredClone(box.look), apply: d => { box.look = d; return true; } },
      fetchImpl: async (u, o) => { const m = JSON.parse(o.body); asked.push(m.action);
        return { ok: true, status: 200, json: async () => m.action === 'pull' ? { church: { id: 'c1', name: 'B' }, doc: { services: [{ id: 'y', date: '2027-01-10T08:00:00Z', title: 'Al bisericii', items: [] }], departments: [], volunteers: [] }, version: 4, people: [] } : m.action === 'settingsPull' ? { doc: cloudLook, version: 1 } : { version: 5 } }; } });
    return { s, plan, asked, box }; };
  const a = mk(true, { display: { main: { size: 4 } } }); await a.s.link('k'.repeat(32), 'loc');
  assert.deepEqual(a.box.look, { display: { main: { size: 9 } } }); assert.ok(!a.asked.includes('settingsPush'), 'nici nu vine, nici nu pleacă'); assert.deepEqual(a.plan.services.map(x => x.title), ['Al meu', 'Al bisericii']);
  const n = a.asked.filter(x => /^settings/.test(x)).length; await a.s.syncNow(); assert.equal(a.asked.filter(x => /^settings/.test(x)).length, n);
  assert.equal(a.s.ownLook(), true); a.s.ownLook(false); await a.s.syncNow(); assert.equal(a.box.look.display.main.size, 4, 'doar la cerere devine comun'); a.s.unlink(); assert.equal(a.s.ownLook(), false);
  const first = mk(true, null); await first.s.link('k'.repeat(32), 'loc'); assert.equal(first.s.ownLook(), false); assert.ok(first.asked.includes('settingsPush'), 'primul calculator al bisericii își trimite aspectul'); first.s.unlink();
  const b = mk(false, { display: { main: { size: 4 } } }); await b.s.link('k'.repeat(32), 'loc'); assert.equal(b.box.look.display.main.size, 4); b.s.unlink();
});
