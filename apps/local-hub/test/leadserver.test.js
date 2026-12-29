// 🌉 The bridge phone ↔ computer for the leaders' part (29 Dec 2026): what each person may see, what a phone may change,
// and that the people list never leaves. Pure: the database is two fake rows. No real names, no real church.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { leadView, saveLeadOps, LEAD_OPS, LEAD_SEEN } from '../../web/core/leadserver.js';
import { mergeDoc } from '../src/reverb-sync.js';
import { wipe } from '../../web/core/church.js';

const lead0 = () => ({
  vision: 'O biserică de probă care crește.', contacts: { people: [{ id: 'c1', name: 'Om Privat', phone: '0700' }] }, contactsSealed: 'XXXX',
  year: { year: 2027, theme: 'Tema de probă', vision: 'Viziune de probă', mission: 'Misiune', values: ['a'], decisions: ['doar pentru lideri'], prayer: 'privat' },
  profile: { vision: 'Viziune de probă', style: 'echipa', secret: 'nu pleacă' },
  goals: [{ id: 'g1', text: 'Obiectiv de probă', year: 2027 }],
  tasks: [{ id: 't1', text: 'Sarcina Anei', who: 'p1', done: false, at: '2026-12-01T10:00:00.000Z' }, { id: 't2', text: 'Sarcina altcuiva', who: 'p2', done: false, at: '2026-12-01T10:00:00.000Z' }],
  meetings: [{ id: 'm1', title: 'Întâlnirea liderilor', date: '2027-01-05T17:00:00.000Z', agenda: [] }],
  groups: [{ id: 'gr1', name: 'Grup de probă', leader: 'p2', helper: '', over: '', members: ['p1'] }, { id: 'gr2', name: 'Alt grup', leader: 'p3', members: [] }],
  health: [{ secret: 1 }], reviews: [{ secret: 1 }], swot: { secret: 1 }, sessions: [{ secret: 1 }],
});
const plan0 = () => ({ services: [{ id: 's1', date: '2027-01-03T08:00:00.000Z', title: 'Duminică', items: [], assignments: {} }],
  departments: [{ id: 'd1', name: 'Închinare', color: '#000000', positions: [{ id: 'pv', name: 'Vocal', needed: 1 }] }],
  volunteers: [{ id: 'p1', name: 'Ana Test', positions: ['pv'] }, { id: 'p2', name: 'Ion Test', positions: [] }], tasks: [], meetings: [] });
function db(lead = lead0(), plan = plan0()) {
  const row = { doc: structuredClone(lead), version: 4 }, p = { doc: structuredClone(plan) };
  return { row, p, loadPlan: async () => structuredClone(p), loadLead: async () => structuredClone(row),
    storeLead: async (d, v) => { if (row.version !== v) return 0; row.doc = structuredClone(d); row.version = v + 1; return row.version; } };
}
const member = { role: 'member', leads: [], person: 'p1' }, leader = { role: 'leader', leads: [] }, coord = { role: 'coordinator', leads: [] };

test('🌉 ce vede fiecare: viziunea la toți, obiectivele doar la lideri, voluntarul doar sarcinile și grupurile lui', () => {
  const m = leadView(lead0(), member);
  assert.equal(m.vision, 'O biserică de probă care crește.'); assert.deepEqual(m.year, { year: 2027, theme: 'Tema de probă', vision: 'Viziune de probă', mission: 'Misiune', values: ['a'] });
  assert.deepEqual(m.profile, { vision: 'Viziune de probă', style: 'echipa' });
  assert.equal(m.goals, undefined, 'obiectivele nu ajung la un voluntar'); assert.equal(m.meetings, undefined);
  assert.deepEqual(m.tasks.map(t => t.id), ['t1']); assert.deepEqual(m.groups.map(g => g.id), ['gr1']);
  for (const who of [leader, coord, { role: 'member', admin: true }]) { const l = leadView(lead0(), who);
    assert.equal(l.goals.length, 1); assert.equal(l.tasks.length, 2); assert.equal(l.meetings.length, 1); assert.equal(l.groups.length, 2); assert.equal(l.year.prayer, 'privat'); }
  const nobody = leadView(lead0(), { role: 'member', leads: [], person: '' });
  assert.deepEqual(nobody.tasks, []); assert.deepEqual(nobody.groups, []); assert.equal(nobody.vision, 'O biserică de probă care crește.');
  assert.deepEqual(leadView(null, member), { tasks: [], groups: [] });
});

test('🔒 lista oamenilor și foile liderilor nu pleacă pe telefon, nici la coordonator', () => {
  for (const who of [member, leader, coord]) { const v = leadView(lead0(), who), text = JSON.stringify(v);
    assert.ok(Object.keys(v).every(k => LEAD_SEEN.includes(k)), Object.keys(v).join());
    for (const no of ['contacts', 'contactsSealed', 'Om Privat', '0700', 'health', 'reviews', 'swot', 'sessions']) assert.ok(!text.includes(no), no + ' → ' + who.role); }
  assert.ok(!JSON.stringify(leadView(lead0(), member)).includes('nu pleacă'));
});

test('🌉 voluntarul își bifează sarcina lui; pe a altuia nu, și nu-i schimbă textul', async () => {
  const d = db();
  const r = await saveLeadOps({ actor: member, ops: [{ op: 'saveTask', task: { ...lead0().tasks[0], done: true } }], ...d });
  assert.equal(r.error, undefined); assert.equal(r.version, 5); assert.equal(d.row.doc.tasks[0].done, true); assert.ok(d.row.doc.tasks[0].doneAt);
  assert.deepEqual(r.lead.tasks.map(t => t.id), ['t1'], 'primește înapoi tot doar partea lui');
  const no = await saveLeadOps({ actor: member, ops: [{ op: 'saveTask', task: { ...lead0().tasks[1], done: true } }], ...d });
  assert.equal(no.status, 403); assert.equal(d.row.version, 5, 'nimic salvat');
  const no2 = await saveLeadOps({ actor: member, ops: [{ op: 'saveTask', task: { ...lead0().tasks[0], text: 'Altceva' } }], ...d });
  assert.equal(no2.status, 403);
  assert.equal((await saveLeadOps({ actor: member, ops: [{ op: 'saveGoal', goal: { text: 'Obiectivul meu' } }], ...d })).status, 403);
});

test('🌉 liderul dă o sarcină și scrie un obiectiv de pe telefon; restul documentului rămâne neatins', async () => {
  const d = db();
  const r = await saveLeadOps({ actor: leader, ops: [{ op: 'saveTask', task: { text: 'Verifică microfoanele', who: 'p2', due: '2027-01-02' } }, { op: 'saveGoal', goal: { text: 'Voluntari noi', target: 8, year: 2027 } }], ...d });
  assert.equal(r.error, undefined); assert.equal(d.row.doc.tasks.length, 3); assert.equal(d.row.doc.goals.length, 2); assert.equal(r.done.length, 2);
  for (const k of ['contacts', 'contactsSealed', 'year', 'profile', 'vision', 'health', 'reviews', 'swot', 'sessions']) assert.deepEqual(d.row.doc[k], lead0()[k], k);
  assert.deepEqual(d.p.doc, plan0(), 'programul nu e scris prin această ușă');
  assert.equal(r.lead.contacts, undefined);
});

test('📋 liderul scrie pe ordinea de zi de pe telefon: numele lui îl pune serverul, nu telefonul; un voluntar nu poate', async () => {
  const d = db(), me = { role: 'leader', leads: ['Închinare'], person: 'p2' }, day = '2027-01-12';
  let r = await saveLeadOps({ actor: me, ops: { op: 'agendaItem', day, item: { id: 'a1', text: 'De discutat marți', weight: 3, by: 'altcineva' } }, ...d });
  assert.equal(r.error, undefined); const line = () => d.row.doc.meetings.find(m => m.date.startsWith(day)).agenda[0];
  assert.equal(line().by, 'p2', 'cine a scris = omul conectat'); assert.equal(line().weight, 3); assert.equal(d.row.doc.meetings.length, 2);
  assert.equal(d.row.doc.contactsSealed, 'XXXX', 'restul documentului rămâne');
  r = await saveLeadOps({ actor: { role: 'leader', leads: [], person: 'p1' }, ops: { op: 'agendaItem', day, item: { id: 'a1' }, plus: 'p9' }, ...d });
  assert.equal(r.error, undefined); assert.deepEqual(line().plus, ['p1'], '„și eu” e al celui conectat'); assert.equal(line().by, 'p2', 'autorul nu se rescrie');
  r = await saveLeadOps({ actor: coord, ops: { op: 'agendaItem', day, item: { id: 'a1' }, plus: 'p9' }, ...d });
  assert.equal(r.status, 400); assert.match(r.error, /legat de numele tău/); assert.deepEqual(line().plus, ['p1']);
  r = await saveLeadOps({ actor: coord, ops: { op: 'agendaItem', day, item: { id: 'a1', done: true } }, ...d }); assert.equal(r.error, undefined); assert.equal(line().done, true);
  r = await saveLeadOps({ actor: member, ops: { op: 'agendaItem', day, item: { id: 'a2', text: 'De la un voluntar' } }, ...d });
  assert.equal(r.status, 403); assert.equal(d.row.doc.meetings.find(m => m.date.startsWith(day)).agenda.length, 1);
});

test('🔐 doar operațiile părții liderilor trec; una de program e refuzată înainte de orice', async () => {
  const d = db();
  for (const op of [{ op: 'assign', id: 's1', position: 'pv', slot: 0, volunteer: 'p1' }, { op: 'setItems', id: 's1', items: [] }, { op: 'saveVolunteer', volunteer: { name: 'X' } }, { op: 'forgetPerson', id: 'c1' }, { op: 'setCalHash', volunteer: 'p1', hash: 'a'.repeat(64) }]) {
    const r = await saveLeadOps({ actor: coord, ops: [op], ...d }); assert.equal(r.status, 400, op.op); }
  assert.equal(d.row.version, 4); assert.ok(!LEAD_OPS.some(o => /Volunteer|Service|Items|assign|Person|Cal|Access|Link/.test(o)));
  assert.equal((await saveLeadOps({ actor: coord, ops: [], ...d })).status, 400);
});

test('🌉 dacă altcineva a salvat între timp, se reia pe copia nouă; schimbarea celuilalt nu se pierde', async () => {
  const d = db(); let once = true; const store = d.storeLead;
  d.storeLead = async (doc, v) => { if (once) { once = false; d.row.doc.goals.push({ id: 'g9', text: 'Pus de pe calculator', year: 2027 }); d.row.version++; } return store(doc, v); };
  const r = await saveLeadOps({ actor: leader, ops: [{ op: 'saveTask', task: { text: 'De pe telefon', who: 'p1' } }], ...d });
  assert.equal(r.error, undefined); assert.equal(d.row.version, 6);
  assert.ok(d.row.doc.goals.some(g => g.id === 'g9')); assert.ok(d.row.doc.tasks.some(t => t.text === 'De pe telefon'));
});

test('🖥 calculatorul primește la sincronizare ce s-a schimbat pe telefon, fără să piardă ce a schimbat el', async () => {
  const d = db(), base = structuredClone(d.row.doc);
  await saveLeadOps({ actor: member, ops: [{ op: 'saveTask', task: { ...lead0().tasks[0], done: true } }], ...d });
  const mine = structuredClone(base); mine.goals.push({ id: 'g2', text: 'Scris pe calculator', year: 2027 });   // meanwhile, on the computer
  const agreed = mergeDoc(mine, base, d.row.doc);
  assert.equal(agreed.tasks.find(t => t.id === 't1').done, true); assert.ok(agreed.goals.some(g => g.id === 'g2')); assert.deepEqual(agreed.contacts, base.contacts);
});

test('📄 cele două copii ale regulilor sunt la fel, iar funcția de pe server le folosește', () => {
  const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
  assert.equal(rd('../../../supabase/functions/_shared/leadserver.js'), rd('../../web/core/leadserver.js'), 'cp apps/web/core/leadserver.js supabase/functions/_shared/leadserver.js');
  const fnc = rd('../../../supabase/functions/reverb-lead-view/index.ts');
  assert.match(fnc, /admin\.auth\.getUser\(jwt\)/, 'cine e omul se află din intrarea lui, nu din ce spune telefonul');
  assert.match(fnc, /from\('members'\)\.select\('role, leads, person_id'\)\.eq\('church_id', church\)\.eq\('user_id', u\.user\.id\)/);
  assert.match(fnc, /leadView\(row\?\.doc \|\| \{\}, actor\)/); assert.doesNotMatch(fnc, /m\.(role|person|leads|actor)\b/, 'rolul nu se ia din cerere');
  assert.deepEqual(fnc.match(/console\.\w+\([^\n]*/g), ["console.error('reverb-lead-view', (e as Error).message);"], 'în jurnal ajunge doar mesajul erorii, nimic din conținut');
});

test('📱 pagina de telefon: partea liderilor vine doar prin punte și nu ajunge în planul pe care îl descarcă toți; la ieșire se șterge', () => {
  const page = fs.readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
  assert.match(page, /sb\.functions\.invoke\('reverb-lead-view', \{ body: \{ church_id: c, \.\.\.body \} \}\)/);
  assert.match(page, /if \(mine\.length && \(L\.on \|\| L\.lead\)\)/, 'o schimbare la partea liderilor merge la server, nu în plan');
  // the direct save still starts from the row read from the server (never from the copy on the screen, which has the leaders' part over it)
  assert.match(page, /const doc = withBase\(row\?\.doc\?\.services \? row\.doc : empty\(\)\), v = row\?\.version \|\| 0;/);
  assert.doesNotMatch(page, /docKeep\([^)]*withLead/, 'copia ținută a planului rămâne fără partea liderilor');
  const store = { m: new Map([['rv.lead.c1', '{}'], ['rv.doc.c1', '{}'], ['rv.theme', 'dark']]), get length() { return this.m.size; }, key(i) { return [...this.m.keys()][i]; }, removeItem(k) { this.m.delete(k); } };
  wipe(store); assert.deepEqual([...store.m.keys()], ['rv.theme']);
});
