import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { merge3, mergeService, adoptPeople, mergePlan, alignDepartments, shared, createReverbSync, firstMeet } from '../src/reverb-sync.js';
import { defaultPlan, applyPlanOp, newToken } from '../src/plan.js';

const svc = (id, title, extra = {}) => ({ id, date: '2026-12-06T08:00:00.000Z', title, status: 'draft', items: [], assignments: {}, ...extra });

test('three-way merge keeps a change from each side', () => {
  const base = [svc('a', 'A'), svc('b', 'B'), svc('c', 'C')];
  const local = [svc('a', 'A aici'), svc('b', 'B'), /* c deleted here */ svc('d', 'nou aici')];
  const cloud = [svc('a', 'A'), svc('b', 'B pe telefon'), svc('c', 'C'), svc('e', 'nou pe telefon')];
  const m = Object.fromEntries(merge3(local, base, cloud).map(x => [x.id, x.title]));
  assert.deepEqual(m, { a: 'A aici', b: 'B pe telefon', d: 'nou aici', e: 'nou pe telefon' });
});

test('both sides changed the same service: the cloud wins, except the program on the screens', () => {
  const base = [svc('a', 'A'), svc('live', 'L')];
  const m = merge3([svc('a', 'A1'), svc('live', 'L aici')], base, [svc('a', 'A2'), svc('live', 'L online')], id => (id === 'live' ? 'local' : 'cloud'));
  assert.deepEqual(m.map(x => x.title), ['A2', 'L aici']);
});

test('people with a link take over the local volunteer with the same name (and his places); phones never travel', () => {
  const plan = defaultPlan();
  applyPlanOp(plan, { op: 'saveVolunteer', volunteer: { name: 'Ioana Popescu', phone: '0712 000 000', positions: [] } });
  applyPlanOp(plan, { op: 'addService', date: '2026-12-06T08:00:00Z', title: 'Duminică' });
  const old = plan.volunteers[0].id, pos = plan.departments[0].positions[0].id;
  applyPlanOp(plan, { op: 'assign', id: plan.services[0].id, position: pos, slot: 0, volunteer: old });
  const changed = adoptPeople(plan, [{ id: 'p-ioana', name: 'Ioana  Popescu', departments: [] }, { id: 'p-dan', name: 'Dan', departments: ['Media'] }], newToken);
  assert.equal(changed, true);
  assert.equal(plan.volunteers.find(v => v.name === 'Ioana Popescu').id, 'p-ioana');
  assert.equal(plan.services[0].assignments[`${pos}#0`].volunteer, 'p-ioana');
  const dan = plan.volunteers.find(v => v.id === 'p-dan');
  assert.ok(dan.token && dan.positions.length === plan.departments.find(d => d.name === 'Media').positions.length);
  const sh = JSON.stringify(shared(plan));
  // (not a plain "0712" search: a random id can contain those digits)
  assert.ok(!sh.includes('0712 000 000') && !sh.includes('"token"') && !sh.includes('"phone"'));
});

test('a merge from the cloud keeps the local phones and links', () => {
  const plan = defaultPlan();
  applyPlanOp(plan, { op: 'saveVolunteer', volunteer: { id: 'p1', name: 'Ana', phone: '0700', positions: [] } });
  const tok = plan.volunteers[0].token, base = shared(plan);
  const cloud = structuredClone(base); cloud.volunteers[0].away = ['2026-12-25'];
  mergePlan(plan, base, cloud, { liveId: null, newToken });
  assert.deepEqual(plan.volunteers[0].away, ['2026-12-25']);
  assert.equal(plan.volunteers[0].phone, '0700'); assert.equal(plan.volunteers[0].token, tok);
});

test('first link: a department made online with the same name is the same department', () => {
  const plan = defaultPlan(), local = plan.departments.find(d => d.name === 'Media');
  const cloud = { departments: [{ id: 'cd', name: 'Media', color: '#000000', positions: [{ id: 'cp', name: 'Sunet', needed: 1 }] }],
    services: [svc('s', 'Online', { assignments: { 'cp#0': { volunteer: 'p', status: 'pending' } } })], volunteers: [{ id: 'p', name: 'P', positions: ['cp'] }] };
  alignDepartments(plan, cloud);
  const sunet = local.positions.find(p => p.name === 'Sunet').id;
  assert.equal(cloud.departments.length, 0);
  assert.ok(cloud.services[0].assignments[`${sunet}#0`]);
  assert.deepEqual(cloud.volunteers[0].positions, [sunet]);
});

test('the runner: first link sends the local program up, then brings back what was planned on a phone', async () => {
  const files = {}, fsx = { readFileSync: f => { if (!(f in files)) throw new Error('none'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } };
  let cloud = null, version = 0; const calls = [];
  const fetchImpl = async (url, o) => {
    const m = JSON.parse(o.body); calls.push(m.action);
    const res = (status, body) => ({ status, ok: status < 300, json: async () => body });
    if (m.key !== 'K'.repeat(30)) return res(403, { error: 'cheie' });
    if (m.action === 'hello') return res(200, { ok: true });
    if (m.action === 'pull') return res(200, { church: { id: 'c', name: 'Betleem' }, doc: cloud, version, people: [] });
    if (m.action === 'push') { if (m.version !== version) return res(409, { conflict: true }); cloud = m.doc; version++; return res(200, { version }); }
  };
  const plan = defaultPlan(); applyPlanOp(plan, { op: 'addService', date: '2026-12-06T08:00:00Z', title: 'Duminică aici' });
  let applied = 0;
  const r = createReverbSync({ file: '/x', fs: fsx, getPlan: () => plan, liveId: () => null, applied: ch => { if (ch) applied++; }, newToken,
    hubUrl: () => 'http://192.168.1.5:4545', fetchImpl, every: 1e9 });
  const st = await r.link('K'.repeat(30), 'local');
  assert.equal(st.state, 'linked'); assert.equal(st.church.name, 'Betleem');
  assert.equal(cloud.services[0].title, 'Duminică aici');
  assert.ok(!files['/x'].includes('"phone"'), 'the private file keeps the key and the shared copy only');
  cloud = structuredClone(cloud); cloud.services.push(svc('web', 'Planificat pe telefon')); version++;
  await r.syncNow();
  assert.ok(plan.services.some(s => s.title === 'Planificat pe telefon'));
  assert.ok(calls.includes('hello'));
  r.unlink(); clearInterval();
});

test('songs: a chord fixed on a phone comes into the library; a song written here goes up', async () => {
  const files = {}, fsx = { readFileSync: f => { if (!(f in files)) throw new Error('none'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } };
  const cloudSongs = [{ local_id: 's1', title: 'Cântare', key: 'G', body: '[G]Slavă [D]Ție', updated_at: '2026-11-24T10:00:00.000Z' }];
  const pushed = [];
  const fetchImpl = async (url, o) => {
    const m = JSON.parse(o.body), res = b => ({ status: 200, ok: true, json: async () => b });
    if (m.action === 'pull') return res({ church: { id: 'c', name: 'B' }, doc: { services: [], departments: [], volunteers: [] }, version: 1, people: [] });
    if (m.action === 'push') return res({ version: 2 });
    if (m.action === 'songsPull') return res({ songs: cloudSongs.filter(x => !m.since || x.updated_at > m.since) });
    if (m.action === 'songsPush') { pushed.push(...m.songs); return res({ saved: m.songs.length }); }
    return res({ ok: true });
  };
  const lib = [{ id: 's1', title: 'Cântare', key: 'G', body: '[G]Slavă [C]Ție', updatedAt: '2026-11-20T10:00:00.000Z' },
    { id: 's2', title: 'Nouă aici', body: 'text', updatedAt: '2026-11-24T09:00:00.000Z' }];
  let saved = 0;
  const songs = { list: () => lib, saved: () => saved++, apply: c => { const s = lib.find(x => x.id === c.local_id);
    if (s && Date.parse(c.updated_at) > Date.parse(s.updatedAt)) { s.body = c.body; s.updatedAt = c.updated_at; return true; } return false; } };
  const plan = defaultPlan();
  const r = createReverbSync({ file: '/y', fs: fsx, getPlan: () => plan, liveId: () => null, applied: () => {}, newToken, hubUrl: () => '', songs, fetchImpl, every: 1e9 });
  await r.link('K'.repeat(30), 'local');
  assert.equal(lib[0].body, '[G]Slavă [D]Ție');
  assert.ok(pushed.some(x => x.local_id === 's2'));
  assert.equal(saved, 1);
  pushed.length = 0; await r.syncNow();
  assert.ok(!pushed.length, 'nothing new: nothing sent again');
  r.unlink();
});

test('after a sync, a program made here and songs added here are kept and go up (no shared copy aliasing)', async () => {
  const files = {}, fsx = { readFileSync: f => { if (!(f in files)) throw new Error('none'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } };
  let cloud = null, version = 0;
  const fetchImpl = async (url, o) => {
    const m = JSON.parse(o.body);
    const res = (status, body) => ({ status, ok: status < 300, json: async () => body });
    if (m.action === 'hello') return res(200, { ok: true });
    if (m.action === 'pull') return res(200, { church: { id: 'c', name: 'Betleem' }, doc: cloud && structuredClone(cloud), version, people: [] });
    if (m.action === 'push') { if (m.version !== version) return res(409, { conflict: true }); cloud = m.doc; version++; return res(200, { version }); }
  };
  const plan = defaultPlan(); applyPlanOp(plan, { op: 'addService', date: '2026-12-06T08:00:00Z', title: 'Duminică' });
  const r = createReverbSync({ file: '/x', fs: fsx, getPlan: () => plan, liveId: () => null, applied: () => {}, newToken,
    hubUrl: () => '', fetchImpl, every: 1e9 });
  await r.link('K'.repeat(30), 'local');
  await r.syncNow();                                             // a quiet sync, like the one every minute
  const sunday = plan.services[0];
  applyPlanOp(plan, { op: 'setItems', id: sunday.id, items: [{ kind: 'song', songId: 's1', minutes: 5 }, { kind: 'song', songId: 's2', minutes: 5 }] });
  applyPlanOp(plan, { op: 'addService', date: '2026-12-24T17:00:00Z', title: 'Crăciun' });
  await r.syncNow();
  assert.equal(plan.services.find(s => s.id === sunday.id).items.length, 2, 'the songs added here stay');
  assert.ok(plan.services.some(s => s.title === 'Crăciun'), 'the new program stays');
  assert.equal(cloud.services.find(s => s.id === sunday.id).items.length, 2);
  assert.ok(cloud.services.some(s => s.title === 'Crăciun'));
  r.unlink();
});

test('a service changed on both sides keeps both: songs added here and the team placed on a phone', () => {
  const base = [svc('a', 'Duminică', { items: [{ id: 'i1', kind: 'song', songId: 's1' }], assignments: {} })];
  const local = [svc('a', 'Duminică', { items: [{ id: 'i1', kind: 'song', songId: 's1' }, { id: 'i2', kind: 'song', songId: 's2' }], assignments: {} })];
  const cloud = [svc('a', 'Duminică', { items: [{ id: 'i1', kind: 'song', songId: 's1' }], assignments: { 'p1#0': { volunteer: 'v1', status: 'pending' } } })];
  const [m] = merge3(local, base, cloud, () => 'cloud', (l, b, c) => mergeService(l, b, c, false));
  assert.deepEqual(m.items.map(x => x.id), ['i1', 'i2']);
  assert.equal(m.assignments['p1#0'].volunteer, 'v1');
});

test('🧭 the leaders\' side (goals, tasks, guests) travels between two linked computers; a twin brought in on both is not doubled', async () => {
  const cloud = { doc: { services: [], departments: [], volunteers: [] }, version: 1, lead: null, leadV: 0 };
  const fetchImpl = async (url, o) => {
    const m = JSON.parse(o.body), ok = b => ({ ok: true, status: 200, json: async () => b });
    if (m.action === 'pull') return ok({ church: { id: 'c', name: 'B' }, doc: cloud.doc, version: cloud.version, people: [] });
    if (m.action === 'push') { cloud.doc = m.doc; return ok({ version: ++cloud.version }); }
    if (m.action === 'leadPull') return ok({ doc: cloud.lead, version: cloud.leadV });
    if (m.action === 'leadPush') { if (m.version !== cloud.leadV) return { ok: false, status: 409, json: async () => ({ conflict: true }) }; cloud.lead = m.doc; return ok({ version: ++cloud.leadV }); }
    return ok({});
  };
  const pc = name => { const files = {}, box = { goals: [], tasks: [], contacts: { contacts: [], bin: [], state: { prefs: {}, ev: {}, meta: {}, templates: [] } } };
    const r = createReverbSync({ file: '/' + name, fs: { readFileSync: f => { if (!files[f]) throw new Error('x'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } },
      getPlan: () => ({ services: [], departments: [], volunteers: [] }), liveId: () => null, applied: () => {}, newToken, hubUrl: () => '', fetchImpl, every: 1e9,
      lead: { get: () => structuredClone(box.d || box), apply: (id, d) => { box.d = structuredClone(d); } } });
    return { r, box, now: () => box.d || box }; };
  const a = pc('a'), b = pc('b');
  a.box.goals = [{ id: 'ga', code: 'OBJ-1', text: 'Obiectiv' }]; a.box.tasks = [{ id: 'ta', code: 'ACT-1', goal: 'ga', text: 'Activitate' }];
  a.box.contacts.contacts = [{ id: 'ca', name: 'Om Unu', phone: '0700000001' }]; a.box.contacts.state.ev = { s1: { ca: { status: 'sent' } } };
  // the same plan and the same guest were brought in on the second computer too, with other ids
  b.box.goals = [{ id: 'gb', code: 'OBJ-1', text: 'Obiectiv' }]; b.box.tasks = [{ id: 'tb', code: 'ACT-1', goal: 'gb', text: 'Activitate' }, { id: 'tx', goal: 'gb', text: 'A mea' }];
  b.box.contacts.contacts = [{ id: 'cb', name: 'Om Unu', phone: '0700 000 001' }, { id: 'cc', name: 'Om Doi', phone: '' }]; b.box.contacts.state.ev = { s1: { cb: { status: 'ready' }, cc: { status: 'yes' } } };
  await a.r.link('k'.repeat(30), 'c'); await b.r.link('k'.repeat(30), 'c'); await a.r.syncNow();
  for (const x of [a, b]) { const d = x.now();
    assert.deepEqual(d.goals.map(g => g.id), ['ga']); assert.deepEqual(d.tasks.map(t => [t.id, t.goal]).sort(), [['ta', 'ga'], ['tx', 'ga']]);
    assert.deepEqual(d.contacts.contacts.map(c => c.id).sort(), ['ca', 'cc']); assert.deepEqual(d.contacts.state.ev.s1, { ca: { status: 'sent' }, cc: { status: 'yes' } }); }
  // a goal written on one computer and a guest's answer on the other both survive
  const da = a.now(); da.goals.push({ id: 'g2', text: 'Nou la A' }); a.box.d = da;
  const dbb = b.now(); dbb.contacts.state.ev.s1.ca.status = 'yes'; dbb.tasks = dbb.tasks.filter(t => t.id !== 'tx'); b.box.d = dbb;
  await a.r.syncNow(); await b.r.syncNow(); await a.r.syncNow();
  for (const x of [a, b]) { const d = x.now(); assert.deepEqual(d.goals.map(g => g.id), ['ga', 'g2']); assert.equal(d.contacts.state.ev.s1.ca.status, 'yes'); assert.deepEqual(d.tasks.map(t => t.id), ['ta']); }
  assert.equal(firstMeet({ goals: [{ id: 'x', text: 'fără cod' }] }, { goals: [{ id: 'y', text: 'fără cod' }] }).goals.length, 1, 'things without a code are never taken for twins');
});

test('🔑 a short code links a second computer: it gets a key of its own, and the code is never sent with a key', async () => {
  const seen = [], codes = new Map();
  const fetchImpl = async (url, o) => {
    const m = JSON.parse(o.body), ok = b => ({ ok: true, status: 200, json: async () => b }); seen.push([url.split('/').pop(), m.action, m.key || '']);
    if (m.action === 'make') { codes.set('ABCD2345', 'c'); return ok({ code: 'ABCD-2345', minutes: 30 }); }
    if (m.action === 'use') { const c = String(m.code).toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!codes.delete(c)) return { ok: false, status: 403, json: async () => ({ error: 'Codul nu e bun sau a expirat. Cere unul nou.' }) };
      return ok({ key: 'n'.repeat(32), church: { id: 'c', name: 'B' } }); }
    if (m.action === 'pull') return ok({ church: { id: 'c', name: 'B' }, doc: { services: [], departments: [], volunteers: [] }, version: 1, people: [] });
    return ok({ version: 2 });
  };
  const pc = () => { const files = {}; return createReverbSync({ file: '/z', fs: { readFileSync: f => { if (!files[f]) throw new Error('x'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } },
    getPlan: () => ({ services: [], departments: [], volunteers: [] }), liveId: () => null, applied: () => {}, newToken, hubUrl: () => '', fetchImpl, every: 1e9 }); };
  const a = pc(), b = pc();
  await assert.rejects(() => a.makeCode(), /nu e legat/);
  await a.link('k'.repeat(30), 'c'); const made = await a.makeCode(); assert.equal(made.code, 'ABCD-2345');
  await b.useCode('abcd 2345', 'loc', 'Laptop'); assert.equal(b.status().linked, true);
  assert.deepEqual(seen.find(x => x[1] === 'use'), ['reverb-code', 'use', ''], 'no key travels with the code');
  assert.ok(seen.some(x => x[1] === 'pull' && x[2] === 'n'.repeat(32)), 'the new computer talks with its own key');
  await assert.rejects(() => pc().useCode('ABCD-2345', 'loc'), /nu e bun|expirat/, 'a code works once');
});

test('📷 a QR links a computer: it asks until the coordinator agrees on the phone, and nobody types or sees a key', async () => {
  const seen = [], agreed = new Set();
  const ok = b => ({ ok: true, status: 200, json: async () => b });
  const fetchImpl = async (url, o) => {
    const m = JSON.parse(o.body); seen.push([url.split('/').pop(), m.action, m.key || '', m.code || '', !!m.peek]);
    if (m.action === 'use') { if (!agreed.has(m.code)) return ok({ waiting: true }); if (m.peek) return ok({ church: { id: 'c2', name: 'Altă biserică' }, main: true });
      agreed.delete(m.code); return ok({ key: 'q'.repeat(32), church: { id: 'c2', name: 'Altă biserică' }, main: true }); }
    if (m.action === 'pull') return ok({ church: { id: 'c2', name: 'Altă biserică' }, doc: { services: [], departments: [], volunteers: [] }, version: 1, people: [] });
    return ok({ version: 2 });
  };
  const pc = () => { const files = {}; return createReverbSync({ file: '/z', fs: { readFileSync: f => { if (!files[f]) throw new Error('x'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } },
    getPlan: () => ({ services: [], departments: [], volunteers: [] }), liveId: () => null, applied: () => {}, newToken, hubUrl: () => '', fetchImpl, every: 1e9 }); };
  const a = pc(), p = a.pairStart({ local: 'loc', name: 'Calculator', every: 1e9 });
  assert.match(p.code, /^[A-HJKMNP-Z2-9]{24}$/, 'a long code of its own, with letters that are not mistaken');
  assert.equal(p.link, 'https://app.reverbw.com/#leaga=' + p.code, 'after #: the code reaches no server log');
  await a.pairStep(); assert.equal(a.status().pair.state, 'waiting'); assert.equal(a.status().linked, false, 'nothing happens until the phone agrees');
  agreed.add(p.code); await a.pairStep();
  assert.equal(a.status().pair.state, 'done'); assert.equal(a.status().linked, true); assert.equal(a.status().church.name, 'Altă biserică');
  assert.ok(seen.filter(x => x[1] === 'use').every(x => x[2] === ''), 'no key travels with the code');
  assert.ok(seen.some(x => x[1] === 'pull' && x[2] === 'q'.repeat(32)), 'the computer talks with a key of its own');
  a.pairStop(); assert.equal(a.status().pair, undefined);
  // 🛡 this computer holds another church: it stops and asks; the code is not used up until the person says yes
  const b = pc(), guard = c => ({ kind: 'linked', here: 'Biserica de aici', there: c.name });
  const q = b.pairStart({ local: 'loc', name: 'Calculator', guard, every: 1e9 }); agreed.add(q.code); await b.pairStep();
  assert.deepEqual([b.status().pair.state, b.status().pair.why.there, b.status().linked], ['ask', 'Altă biserică', false]);
  assert.ok(agreed.has(q.code), 'asking used nothing up');
  await b.pairYes(); assert.deepEqual([b.status().pair.state, b.status().linked], ['done', true]);
  // the same warning for the short code typed by hand; „sure” is the person's yes
  const c = pc(); agreed.add('ABCD2345');
  assert.deepEqual(await c.codeLink('ABCD2345', 'loc', 'Calculator', { guard }), { ask: { kind: 'linked', here: 'Biserica de aici', there: 'Altă biserică' }, church: { id: 'c2', name: 'Altă biserică' } });
  assert.equal(c.status().linked, false);
  assert.deepEqual(await c.codeLink('ABCD2345', 'loc', 'Calculator', { guard, sure: true }), { linked: true });
  // a QR nobody scanned stops by itself
  const d = pc(); d.pairStart({ local: 'loc', name: 'Calculator', every: 1e9, minutes: -1 }); await d.pairStep(); assert.equal(d.status().pair.state, 'expired');
  // an online function older than „peek” gives the key at once: it is kept for the yes, not asked for twice
  let uses = 0; const old = createReverbSync({ file: '/z', fs: { readFileSync: () => { throw new Error('x'); }, writeFileSync: () => {} }, getPlan: () => ({ services: [], departments: [], volunteers: [] }), liveId: () => null, applied: () => {}, newToken, hubUrl: () => '', every: 1e9,
    fetchImpl: async (url, o) => { const m = JSON.parse(o.body); if (m.action === 'use') { uses++; return ok({ key: 'o'.repeat(32), church: { id: 'c2', name: 'Altă biserică' } }); } return m.action === 'pull' ? ok({ church: { id: 'c2', name: 'Altă biserică' }, doc: null, version: 0, people: [] }) : ok({ version: 1 }); } });
  assert.ok((await old.codeLink('ABCD2345', 'loc', 'Calculator', { guard })).ask); assert.equal(old.status().linked, false);
  await old.codeLink('ABCD2345', 'loc', 'Calculator', { guard, sure: true }); assert.equal(uses, 1); assert.equal(old.status().linked, true);
});

test('🔑 the online side of the short code and the QR: made by the coordinator, kept as a hash, whose it is before it is used', () => {
  const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
  const link = read('../../../supabase/functions/reverb-link/index.ts'), code = read('../../../supabase/functions/reverb-code/index.ts'), mig = read('../../../supabase/migrations/20261223120000_reverb_hub_code_main.sql');
  const hc = link.slice(link.indexOf("m.action === 'hubCode'"), link.indexOf("m.action === 'hubList'"));
  assert.match(hc, /canManage\(me\.id, church\)/, 'only the coordinator of that church');
  assert.match(hc, /code_hash: await sha256\(pair \? 'pair:' \+ pair : code\)/, 'never the code itself'); assert.doesNotMatch(hc, /token_hash|hub_devices'\)\.insert/, 'no key is made on the phone');
  assert.match(hc, /\/\^\[A-Z2-9\]\{24\}\$\/\.test\(pair\)/); assert.match(hc, /minutes = pair \? 3 : 15/);
  assert.match(hc, /!\(devs \|\| \[\]\)\.some\(d => d\.main && d\.last_seen\)/, 'the first computer that ever connects is the church\'s own');
  const use = code.slice(code.indexOf("m.action === 'use'"));
  assert.match(use, /if \(pair\) return out\(200, \{ waiting: true \}\);/, 'a QR not agreed yet is not a wrong guess');
  assert.ok(use.indexOf('if (m.peek) return') < use.indexOf("update({ used_at"), 'peek answers before the code is used up');
  assert.match(use, /if \(!pair\) \{[\s\S]*?>= 30\) return out\(429/, 'short codes are still counted against guessing');
  assert.match(mig, /add column if not exists main boolean not null default false/); assert.doesNotMatch(mig, /drop |delete /i);
  // the pages
  const web = read('../../web/index.html'), ctl = read('../public/control.html');
  assert.match(web, /action: 'hubCode', church_id: church/); assert.doesNotMatch(web, /action: 'hubKey'/, 'the phone shows no long key any more');
  assert.match(web, /get\('leaga'\)/); assert.match(web, /sessionStorage\.setItem\('rv\.leaga', k\)/);
  assert.match(web, /Apasă doar dacă tu ai deschis Reverb pe acel calculator/, 'the phone says what agreeing means');
  assert.match(ctl, /post\(\{ pair: true \}\)/); assert.match(ctl, /Un calculator ține o singură biserică/, 'the computer warns before it mixes two churches');
});
