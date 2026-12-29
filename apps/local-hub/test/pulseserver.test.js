// 💬 „Feedback scurt după program”: the SERVER's rules (supabase/functions/_shared/pulseserver.js) with a fake database, and
// the announcement slot of the notifications (reverb-notify/nag.ts). No real names, no real church.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pulseMine, pulseAnswer, pulseSummaries, pulseForHub, pulseOn, PULSE_KEEP_DAYS } from '../../../supabase/functions/_shared/pulseserver.js';
import { pulseAsksFor } from '../../../supabase/functions/reverb-notify/nag.ts';

const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const NOW = Date.parse('2027-01-03T12:00:00.000Z'), h = n => new Date(NOW - n * 36e5).toISOString();
const plan0 = () => ({ services: [{ id: 's1', date: h(3), title: 'Duminică dimineața' }, { id: 's2', date: h(1), title: 'Abia a început' }, { id: 's3', date: h(24 * 8), title: 'De acum 8 zile' },
  { id: 's4', date: h(30), title: 'Arhivat', archived: true }, { id: 's5', date: h(-48), title: 'Peste două zile' }, { id: 's6', date: h(24 * 40), title: 'De acum 40 de zile' }] });
function fake({ on = true, plan = plan0(), members = 12 } = {}) {
  const rows = new Map(), mark = (s, u) => 'm:' + s + ':' + u;       // the real function keeps a fingerprint; here a plain key
  return { store: rows, loadPlan: async () => structuredClone(plan), loadLead: async () => ({ profile: { on: on ? ['puls'] : [] }, contacts: { secret: 1 } }),
    mine: async (uid, ids) => ids.filter(id => rows.has(mark(id, uid))), members: async () => members,
    put: async r => { rows.set(mark(r.service_id, r.uid), { service_id: r.service_id, answers: structuredClone(r.answers), skipped: r.skipped }); },
    rows_: () => [...rows.values()], rowsCalls: [],
    rows: async function (ids) { this.rowsCalls.push(ids); return [...rows.values()].filter(r => ids.includes(r.service_id)).map(r => structuredClone(r)); } };
}
const vol = uid => ({ uid, member: true, role: 'member', admin: false }), lead = { uid: 'L', member: true, role: 'leader', admin: false }, coord = { uid: 'C', member: true, role: 'coordinator', admin: false };

test('💬 cine nu e în biserică nu primește și nu trimite nimic; cu comutatorul oprit nu se primește niciun răspuns', async () => {
  const d = fake();
  for (const a of [null, {}, { uid: 'x', member: false, role: 'coordinator' }, { member: true }]) {
    assert.equal((await pulseMine({ actor: a, db: d, now: NOW })).status, 403);
    assert.equal((await pulseAnswer({ actor: a, input: { service: 's1', answers: { stare: 5 } }, db: d, now: NOW })).status, 403);
    assert.equal((await pulseSummaries({ actor: a, db: d, now: NOW })).status, 403);
  }
  assert.equal(d.store.size, 0);
  const off = fake({ on: false });
  assert.deepEqual(await pulseMine({ actor: vol('u1'), db: off, now: NOW }), { status: 200, on: false, due: [], leads: false });
  const r = await pulseAnswer({ actor: vol('u1'), input: { service: 's1', answers: { stare: 5 } }, db: off, now: NOW });
  assert.equal(r.status, 403); assert.match(r.error, /nu e pornit/); assert.equal(off.store.size, 0);
  assert.deepEqual(await pulseSummaries({ actor: coord, db: off, now: NOW }), { status: 200, on: false, list: [] });
  assert.deepEqual(await pulseForHub({ db: off, now: NOW }), { status: 200, on: false, list: [] });
  assert.equal(pulseOn({ profile: { on: ['puls'] } }), true); assert.equal(pulseOn({ profile: {} }), false); assert.equal(pulseOn(null), false);
});

test('💬 omul vede doar formularele deschise acum; răspunde o dată (al doilea răspuns îl înlocuiește pe primul) sau sare peste', async () => {
  const d = fake(), me = vol('u1');
  let m = await pulseMine({ actor: me, db: d, now: NOW });
  assert.deepEqual(m.due.map(x => x.service), ['s1'], 's2 abia a început, s3 e prea vechi, s4 e arhivat, s5 n-a fost'); assert.equal(m.leads, false);
  for (const service of ['s2', 's3', 's4', 's5', 'nu-exista', '']) {
    const r = await pulseAnswer({ actor: me, input: { service, answers: { stare: 5 } }, db: d, now: NOW }); assert.equal(r.status, 400, service); assert.match(r.error, /nu mai e deschis/); }
  let r = await pulseAnswer({ actor: me, input: { service: 's1', answers: { nume: 'cineva', stare: 9 } }, db: d, now: NOW });
  assert.equal(r.status, 400); assert.match(r.error, /măcar un răspuns/); assert.equal(d.store.size, 0);
  r = await pulseAnswer({ actor: me, input: { service: 's1', answers: { stare: 4, calitate: 7, bine: '  Sunetul  ', altceva: 'x' } }, db: d, now: NOW });
  assert.deepEqual(r, { status: 200, ok: true, due: [] });
  assert.deepEqual(d.rows_(), [{ service_id: 's1', answers: { stare: 4, bine: 'Sunetul' }, skipped: false }], 'doar întrebările știute, curățate; fără nume, fără utilizator');
  r = await pulseAnswer({ actor: me, input: { service: 's1', answers: { stare: 2 } }, db: d, now: NOW });
  assert.equal(d.store.size, 1); assert.deepEqual(d.rows_()[0].answers, { stare: 2 }, 'rescris, nu dublat');
  r = await pulseAnswer({ actor: vol('u2'), input: { service: 's1', skip: true, answers: { stare: 5 } }, db: d, now: NOW });
  assert.equal(r.status, 200); assert.deepEqual(d.rows_()[1], { service_id: 's1', answers: {}, skipped: true });
  assert.deepEqual((await pulseMine({ actor: vol('u2'), db: d, now: NOW })).due, [], 'cine a sărit nu mai e întrebat');
  assert.deepEqual((await pulseMine({ actor: vol('u3'), db: d, now: NOW })).due.map(x => x.service), ['s1']);
  assert.equal((await pulseMine({ actor: lead, db: d, now: NOW })).leads, true);
});

test('💬 răspunsurile adunate: doar la coordonatori și lideri, fără nume, nimic sub 3 răspunsuri; calculatorul le primește cu cheia lui', async () => {
  const d = fake();
  const send = (uid, answers) => pulseAnswer({ actor: vol(uid), input: { service: 's1', answers }, db: d, now: NOW });
  await send('u1', { stare: 5, calitate: 3, bine: 'Zeta' }); await send('u2', { stare: 3, calitate: 3 });
  await pulseAnswer({ actor: vol('u9'), input: { service: 's1', skip: true }, db: d, now: NOW });
  const no = await pulseSummaries({ actor: vol('u1'), db: d, now: NOW }); assert.equal(no.status, 403); assert.match(no.error, /coordonatorii și liderii/);
  let s = await pulseSummaries({ actor: lead, db: d, now: NOW });
  assert.deepEqual(s.list, [{ service: 's1', asked: 12, answered: 2, skipped: 1, enough: false, scales: [], texts: [] }], 'două răspunsuri: se spune câte, nu ce');
  await send('u3', { stare: 4, schimbam: 'Mai devreme', bine: 'Alfa' });
  s = await pulseSummaries({ actor: coord, db: d, now: NOW });
  assert.equal(s.status, 200); assert.equal(s.on, true); assert.equal(s.list.length, 1);
  const x = s.list[0]; assert.equal(x.answered, 3); assert.equal(x.enough, true);
  assert.deepEqual(x.scales.map(q => [q.id, q.avg, q.n]), [['stare', 4, 3], ['calitate', 3, 2]]);
  assert.deepEqual(x.texts.find(q => q.id === 'bine').lines, ['Alfa', 'Zeta']);
  assert.ok(!/u1|u2|u3|u9|uid|user|mark/.test(JSON.stringify(s)), 'nimic despre cine a răspuns');
  assert.deepEqual(d.rowsCalls.at(-1).sort(), ['s1', 's2', 's3', 's4'], 'doar programele ținute în ultimele ' + PULSE_KEEP_DAYS + ' de zile');
  assert.deepEqual(await pulseForHub({ db: d, now: NOW }), { status: 200, on: true, list: s.list });
  const adminOnly = await pulseSummaries({ actor: { uid: 'A', member: true, role: '', admin: true }, db: d, now: NOW }); assert.equal(adminOnly.status, 200);
  assert.deepEqual((await pulseForHub({ db: fake({ plan: { services: [] } }), now: NOW })).list, []);
});

test('🔔 anunțul „Cum a fost programul?”: programele începute de 2–26 de ore, niciodată cele arhivate', () => {
  const now = new Date(NOW);
  assert.deepEqual(pulseAsksFor(plan0(), now), [{ service: 's1', title: 'Duminică dimineața' }]);
  assert.deepEqual(pulseAsksFor({ services: [{ id: 'a', date: h(2) }, { id: 'b', date: h(26) }, { id: 'c', date: h(26.5) }, { id: 'd', date: h(1.9) }, { id: 'e', date: 'nu e o dată' }, { date: h(5) }] }, now),
    [{ service: 'a', title: 'Program' }, { service: 'b', title: 'Program' }]);
  assert.deepEqual(pulseAsksFor(null, now), []);
});

test('📄 funcțiile de pe server: verifică omul din conectare, nu țin utilizatorul în tabelă, iar tabela nu are nicio regulă pentru oameni', () => {
  const fn = rd('../../../supabase/functions/reverb-pulse/index.ts'), sql = rd('../../../supabase/migrations/20261230090000_reverb_pulse.sql'), notify = rd('../../../supabase/functions/reverb-notify/index.ts');
  assert.match(fn, /admin\.auth\.getUser\(jwt\)/); assert.match(fn, /from\('members'\)\.select\('role'\)\.eq\('church_id', church\)\.eq\('user_id', u\.user\.id\)/);
  assert.match(fn, /hub_devices/); assert.match(fn, /revoked_at/);
  assert.doesNotMatch(fn, /user_id: row|m\.user|m\.role|m\.person/, 'nimic din ce spune telefonul despre sine');
  assert.match(sql, /enable row level security/); assert.match(sql, /revoke all on public\.program_pulse from public, anon, authenticated/);
  assert.doesNotMatch(sql, /create policy|user_id|timestamptz/i, 'fără reguli pentru oameni, fără utilizator, fără oră');
  assert.match(sql, /on delete cascade/); assert.match(sql, /primary key \(church_id, service_id, mark\)/);
  assert.match(notify, /place: 'puls'/); assert.match(notify, /includes\('puls'\)/, 'anunțul pleacă doar unde biserica a pornit comutatorul');
  assert.equal(rd('../../../supabase/functions/_shared/puls-core.js'), rd('../public/puls-core.js'));
});

// ── the church computer's side (src/reverb-sync.js) ──
import { createReverbSync } from '../src/reverb-sync.js';
import { defaultPlan, newToken as planToken } from '../src/plan.js';

test('🖥 calculatorul cere răspunsurile adunate doar când biserica a pornit comutatorul, cel mult o dată la 5 minute; o funcție lipsă nu oprește sincronizarea', async () => {
  const files = { '/p': JSON.stringify({ key: 'K'.repeat(40), local: 'L1' }) }, fsx = { readFileSync: f => { if (!(f in files)) throw new Error('none'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } };
  const calls = []; let on = false, there = true;
  const LIST = [{ service: 's1', asked: 9, answered: 3, skipped: 0, enough: true, scales: [], texts: [] }];
  const fetchImpl = async (url, o) => {
    const m = JSON.parse(o.body), fn = url.split('/').pop(); calls.push(fn + ':' + m.action);
    const res = (status, body) => ({ status, ok: status < 300, json: async () => body });
    if (fn === 'reverb-pulse') return there ? (m.key === 'K'.repeat(40) ? res(200, { status: 200, on: true, list: LIST }) : res(403, { error: 'cheie' })) : res(404, {});
    if (m.action === 'pull') return res(200, { church: { id: 'c9', name: 'Biserica de Probă' }, doc: null, version: 0, people: [] });
    return res(200, { version: 1 });
  };
  const plan = defaultPlan();
  const mk = () => createReverbSync({ file: '/p', fs: fsx, getPlan: () => plan, liveId: () => null, applied: () => {}, newToken: planToken, hubUrl: () => '', fetchImpl, every: 1e9, pulse: { on: () => on } });
  let r = mk();
  await r.syncNow(); assert.ok(!calls.some(c => c.startsWith('reverb-pulse')), 'comutator oprit: nu se cere nimic'); assert.deepEqual(r.pulse(), { on: false, list: [], error: '' });
  on = true; await r.syncNow(); assert.equal(calls.filter(c => c === 'reverb-pulse:hub').length, 1); assert.deepEqual(r.pulse(), { on: true, list: LIST, error: '' });
  await r.syncNow(); assert.equal(calls.filter(c => c === 'reverb-pulse:hub').length, 1, 'nu la fiecare minut');
  assert.ok(!files['/p'].includes('"answered"'), 'răspunsurile nu se scriu pe disc');
  on = false; await r.syncNow(); assert.deepEqual(r.pulse().list, [], 'comutator oprit: se uită ce era');
  there = false; on = true; r = mk(); const s = await r.syncNow();
  assert.equal(s.error, '', 'funcția lipsă nu strică sincronizarea'); assert.equal(s.state, 'linked'); assert.deepEqual(r.pulse(), { on: false, list: [], error: 'server' });
});

test('🖥 calculatorul cere rundele de feedback adunate doar când i se cer, cel mult o dată la 5 minute; funcția veche sau lipsa internetului lasă doar o notă', async () => {
  const files = { '/p': JSON.stringify({ key: 'K'.repeat(40), local: 'L1' }) }, fsx = { readFileSync: f => { if (!(f in files)) throw new Error('none'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } };
  const calls = []; let mode = 'ok';
  const ROUNDS = [{ id: 'r1', title: 'Seara de probă', count: 4, enough: true, open: true, opened: '2026-12-22T10:00:00.000Z', change: ['Rând inventat'] }];
  const fetchImpl = async (url, o) => {
    const m = JSON.parse(o.body), fn = url.split('/').pop(); calls.push(fn + ':' + m.action);
    const res = (status, body) => ({ status, ok: status < 300, json: async () => body });
    if (fn === 'reverb-feedback') { if (mode === 'net') throw new Error('fără rețea'); return mode === 'old' ? res(401, { error: 'Intră întâi în Reverb online.' }) : m.key === 'K'.repeat(40) ? res(200, { rounds: ROUNDS }) : res(403, { error: 'cheie' }); }
    if (m.action === 'pull') return res(200, { church: { id: 'c9', name: 'Biserica de Probă' }, doc: null, version: 0, people: [] });
    return res(200, { version: 1 });
  };
  const mk = file => createReverbSync({ file, fs: fsx, getPlan: () => defaultPlan(), liveId: () => null, applied: () => {}, newToken: planToken, hubUrl: () => '', fetchImpl, every: 1e9 });
  let r = mk('/p'); await r.syncNow();
  assert.ok(!calls.some(c => c.startsWith('reverb-feedback')), 'sincronizarea obișnuită nu cere feedbackul');
  assert.deepEqual(await r.feedbackRounds(), { list: ROUNDS, error: '' }); await r.feedbackRounds();
  assert.equal(calls.filter(c => c === 'reverb-feedback:hub').length, 1, 'nu la fiecare deschidere a paginii');
  assert.ok(!files['/p'].includes('Rând inventat'), 'răspunsurile nu se scriu pe disc');
  mode = 'old'; r = mk('/p'); assert.deepEqual(await r.feedbackRounds(), { list: [], error: 'server' }, 'funcția de pe internet încă nu are ușa pentru calculator');
  mode = 'net'; r = mk('/p'); assert.deepEqual(await r.feedbackRounds(), { list: [], error: 'offline' });
  files['/q'] = JSON.stringify({}); assert.deepEqual(await mk('/q').feedbackRounds(), { list: [], error: '' }, 'calculator nelegat: nu cere nimic');
  assert.equal(calls.filter(c => c === 'reverb-feedback:hub').length, 3);
});
