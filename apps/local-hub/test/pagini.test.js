import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyPlanOp, applyLogged, undoLogged, mayDo, FEATURES } from '../src/plan.js';
import { modelOf, rowsOf, itemsFor, saveOp, rawOp, deleteOp, whoId, statsOf, upcomingOf, boardOf, canon, isoDay } from '../public/pagini-core.js';

// 📄 The leaders' work pages (22 Dec 2026). Made-up data only.
const plan = () => ({ departments: [], services: [{ id: 's1', title: 'Program de probă', date: '2027-01-10T08:00:00.000Z', items: [], assignments: {} }], sessions: [{ id: 'z1', title: 'Bilanț de probă', date: '2027-03-01T00:00:00.000Z' }],
  volunteers: [{ id: 'v1', name: 'Om de Probă' }, { id: 'v2', name: 'Ștefan Încercare' }],
  tasks: [{ id: 'task-1', text: 'Sarcină veche', who: 'v1', due: '2026-12-01', done: false, code: 'A1', period: 'p2', files: [{ name: 'f.pdf' }], comments: [{ by: 'Lider', text: 'ok', at: '2026-12-01T10:00:00Z' }] }],
  goals: [{ id: 'goal-1', text: 'Obiectiv vechi', done: 4, target: 10, unit: 'oameni', owner: 'v2', year: 2026, dept: '' }],
  meetings: [{ id: 'meet-1', title: 'Întâlnire veche', date: '2027-01-09T07:30:00.000Z', notes: '', agenda: [{ id: 'a1', text: 'Punct', done: false }], decisions: [{ id: 'd1', text: 'Decizie' }] }] });
const ok = (p, op) => { const e = applyPlanOp(p, op); assert.equal(e, null, String(e)); return p; };
const page = p => p.pages[0];

test('pagini: o pagină ține rânduri de text și doar trimiteri la sarcinile, obiectivele și întâlnirile bisericii', () => {
  const p = plan();
  ok(p, { op: 'savePage', page: { id: 'page-0001', title: '  Retreat de probă ', tag: 'Viziune', items: [
    { id: 'row-head', type: 'head', text: 'Unde suntem?' }, { id: 'row-note', type: 'note', text: 'Un rând\ncu două linii', bold: true },
    { id: 'task-1', type: 'task', text: 'text care nu se ține aici' }, { id: 'nu-exista', type: 'goal' }, { id: 'row-head', type: 'note', text: 'id dublu' },
    { id: 'row-x', type: 'altceva', text: 'tip necunoscut' }, { id: 'row-idea', type: 'idea', text: 'O idee', who: 'Cineva', notes: 'de discutat', source: 'row-note' }] } });
  assert.equal(page(p).title, 'Retreat de probă');
  assert.deepEqual(page(p).items, [{ id: 'row-head', type: 'head', text: 'Unde suntem?' }, { id: 'row-note', type: 'note', text: 'Un rând\ncu două linii', bold: true },
    { id: 'task-1', type: 'task' }, { id: 'row-idea', type: 'idea', text: 'O idee', who: 'Cineva', notes: 'de discutat', source: 'row-note' }]);
  // o sarcină stă într-o singură pagină
  ok(p, { op: 'savePage', page: { id: 'page-0002', title: 'A doua', items: [{ id: 'task-1', type: 'task' }, { id: 'goal-1', type: 'goal' }] } });
  assert.deepEqual(page(p).items, [{ id: 'goal-1', type: 'goal' }]);
  assert.equal(applyPlanOp(p, { op: 'savePage', page: { title: ' ' } }), 'Scrie titlul paginii');
  // redenumirea nu atinge rândurile
  ok(p, { op: 'savePage', page: { id: 'page-0001', title: 'Alt titlu', tag: '' } });
  assert.equal(p.pages[1].title, 'Alt titlu'); assert.equal(p.pages[1].items.length, 4);
});

test('pagini: rândurile se schimbă pe rând, iar o listă veche nu calcă peste una mai nouă', () => {
  const p = plan();
  ok(p, { op: 'savePage', page: { id: 'page-0001', title: 'P', items: [{ id: 'row-a', type: 'note', text: 'a' }, { id: 'row-b', type: 'note', text: 'b' }] } });
  ok(p, { op: 'pageLine', page: 'page-0001', item: { id: 'row-b', text: 'b scris' } });
  assert.equal(page(p).items[1].text, 'b scris');
  assert.equal(page(p).items[0].text, 'a');
  ok(p, { op: 'pageItems', id: 'page-0001', was: ['row-a', 'row-b'], items: [{ id: 'row-b', type: 'head', text: 'b scris' }, { id: 'row-a', type: 'note', text: 'a' }, { id: 'meet-1', type: 'event' }] });
  assert.deepEqual(page(p).items.map(r => r.type + ':' + r.id), ['head:row-b', 'note:row-a', 'event:meet-1']);
  assert.match(applyPlanOp(p, { op: 'pageItems', id: 'page-0001', was: ['row-a', 'row-b'], items: [] }), /s-a schimbat/);
  assert.equal(page(p).items.length, 3);
  assert.equal(applyPlanOp(p, { op: 'pageLine', page: 'page-0001', item: { id: 'meet-1', text: 'x' } }), 'Rândul nu mai există');   // o întâlnire se schimbă prin saveMeeting
});

test('pagini: ștergerea unei pagini se poate anula din istoric, iar scrisul nu umple istoricul', () => {
  const p = plan(), t0 = new Date('2026-12-22T10:00:00Z');
  applyLogged(p, { op: 'savePage', page: { id: 'page-0001', title: 'P', items: [{ id: 'row-a', type: 'note', text: 'a' }, { id: 'task-1', type: 'task' }] } }, { kind: 'om', name: 'Lider' }, t0);
  for (let i = 0; i < 5; i++) applyLogged(p, { op: 'pageLine', page: 'page-0001', item: { id: 'row-a', text: 'a' + i } }, { kind: 'om', name: 'Lider' }, new Date(+t0 + i * 60e3));
  assert.equal(p.log.filter(e => e.op === 'pageLine').length, 1);
  applyLogged(p, { op: 'pageLine', page: 'page-0001', item: { id: 'row-a', text: 'mai târziu' } }, { kind: 'om', name: 'Lider' }, new Date(+t0 + 3600e3));
  assert.equal(p.log.filter(e => e.op === 'pageLine').length, 2);
  applyLogged(p, { op: 'deletePage', id: 'page-0001' }, { kind: 'om', name: 'Lider' });
  assert.equal(p.pages.length, 0); assert.equal(p.tasks.length, 1);   // sarcina rămâne în lista bisericii
  assert.equal(undoLogged(p, p.log.at(-1).id, { kind: 'om', name: 'Lider' }), null);
  assert.deepEqual(page(p).items, [{ id: 'row-a', type: 'note', text: 'mai târziu' }, { id: 'task-1', type: 'task' }]);
});

test('pagini: ce vede liderul e chiar sarcina, obiectivul și întâlnirea din Planificare', () => {
  const p = plan();
  ok(p, { op: 'savePage', page: { id: 'page-0001', title: 'P', items: [{ id: 'row-a', type: 'note', text: 'a' }, { id: 'task-1', type: 'task' }, { id: 'meet-1', type: 'event' }] } });
  const m = modelOf(p), [note, task, ev] = m.pages[0].items;
  assert.equal(note.page, 'page-0001');
  assert.deepEqual({ text: task.text, who: task.who, due: task.due, done: task.done }, { text: 'Sarcină veche', who: 'Om de Probă', due: '2026-12-01', done: false });
  assert.equal(ev.text, 'Întâlnire veche'); assert.equal(ev.due, isoDay(new Date('2027-01-09T07:30:00.000Z')));
  assert.deepEqual(m.loose.map(r => r.type + ':' + r.who), ['goal:Ștefan Încercare']);   // obiectivul nu e în nicio pagină
  assert.deepEqual(m.extra.map(r => r.type).sort(), ['service', 'session']);
  assert.deepEqual(itemsFor(m.pages[0].items), [{ id: 'row-a', type: 'note', text: 'a' }, { id: 'task-1', type: 'task' }, { id: 'meet-1', type: 'event' }]);
  assert.deepEqual(statsOf(rowsOf(m), '2026-12-22'), { tasks: 1, done: 0, pct: 0, late: 1 });
  assert.deepEqual(upcomingOf(m, '2026-12-22').map(x => x.type), ['event', 'service', 'session']);
  assert.equal(boardOf(m, 'task', { page: '-' }).length, 0); assert.equal(boardOf(m, 'goal', { page: '-' }).length, 1);
  assert.equal(boardOf(m, 'task', { status: 'late', today: '2026-12-22' }).length, 1);
  assert.equal(canon(modelOf(p)), canon(modelOf(structuredClone(p))));
});

test('pagini: o schimbare făcută din pagină nu pierde nimic din ce pagina nu arată', () => {
  const p = plan();
  assert.equal(whoId(p, 'om de proba'), 'v1'); assert.equal(whoId(p, ''), ''); assert.equal(whoId(p, 'Necunoscut'), null);
  ok(p, saveOp('task', p.tasks[0], { id: 'task-1', done: true, who: whoId(p, 'Stefan Incercare') }));
  const t = p.tasks[0];
  assert.deepEqual({ text: t.text, who: t.who, done: t.done, code: t.code, period: t.period, files: t.files.length, comments: t.comments.length }, { text: 'Sarcină veche', who: 'v2', done: true, code: 'A1', period: 'p2', files: 1, comments: 1 });
  ok(p, saveOp('goal', p.goals[0], { id: 'goal-1', value: 7, notes: 'numărăm planurile scrise' }));
  assert.deepEqual({ done: p.goals[0].done, target: p.goals[0].target, owner: p.goals[0].owner, indicator: p.goals[0].indicator, year: p.goals[0].year }, { done: 7, target: 10, owner: 'v2', indicator: 'numărăm planurile scrise', year: 2026 });
  ok(p, saveOp('event', p.meetings[0], { id: 'meet-1', text: 'Retreat de probă', due: '2027-02-06', time: '09:30', place: 'Sala mare', who: 'Om de Probă' }));
  const mt = p.meetings[0], d = new Date(mt.date);
  assert.deepEqual({ title: mt.title, place: mt.place, who: mt.who, agenda: mt.agenda.length, decisions: mt.decisions.length, day: isoDay(d), h: d.getHours(), min: d.getMinutes() }, { title: 'Retreat de probă', place: 'Sala mare', who: 'Om de Probă', agenda: 1, decisions: 1, day: '2027-02-06', h: 9, min: 30 });
  // o pagină mai veche a Planificării, care nu știe de „loc”, nu îl șterge
  ok(p, { op: 'saveMeeting', meeting: { id: 'meet-1', title: 'Retreat de probă', date: mt.date, notes: 'x', agenda: mt.agenda } });
  assert.equal(p.meetings[0].place, 'Sala mare');
  // una nouă, apoi ștearsă și adusă înapoi cum era
  ok(p, saveOp('task', null, { id: 'task-nou', text: 'Sarcină nouă', who: 'v1', due: '2027-01-05', done: false, goal: 'goal-1', notes: '' }));
  const copy = structuredClone(p.tasks.find(x => x.id === 'task-nou')); ok(p, deleteOp('task', 'task-nou')); assert.equal(p.tasks.length, 1);
  ok(p, rawOp('task', copy)); assert.equal(p.tasks.find(x => x.id === 'task-nou').goal, 'goal-1');
});

test('pagini: funcția e oprită până o pornește biserica, liderii le scriu, iar pagina nu are nume de oameni', () => {
  assert.ok(FEATURES.pagini);
  assert.equal(mayDo({ role: 'leader', departments: ['d1'] }, { op: 'pageItems', id: 'x' }, plan()), '');
  assert.notEqual(mayDo({ role: 'member' }, { op: 'savePage', page: { title: 'x' } }, plan()), '');
  const server = fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8');
  assert.match(server, /if \(!lead\) delete shared\.pages/);
  assert.match(server, /'savePage', 'pageItems', 'pageLine', 'deletePage', 'restorePage'\]\.includes\(op\.op\) && !checkLeader\(req\)/);
  assert.doesNotMatch(server, /LEAD_KEYS = \[[^\]]*'pages'/);   // paginile rămân pe calculator până are sincronizarea o pază pentru versiuni vechi
  const js = fs.readFileSync(new URL('../public/pagini.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /Exemplu local|localStorage\.setItem\(key|seed\(\)/);
  assert.match(fs.readFileSync(new URL('../public/planning.html', import.meta.url), 'utf8'), /k !== 'pag' \|\| churchProfile\(P\)\.on\.includes\('pagini'\)/);
});
