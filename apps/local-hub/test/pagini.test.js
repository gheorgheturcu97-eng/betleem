import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyPlanOp, applyLogged, undoLogged, mayDo, FEATURES, STAGE_CARD } from '../src/plan.js';
import { stagesOf } from '../public/analyze-core.js';
import { modelOf, rowsOf, itemsFor, saveOp, rawOp, deleteOp, whoId, statsOf, upcomingOf, boardOf, canon, isoDay, goalRow, taskRow, VIEWS, bornOf, originOf, roadOf } from '../public/pagini-core.js';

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
  assert.match(server, /LEAD_KEYS = \[[^\]]*'pages'/); assert.match(server, /LEAD_KEEP = \[[^\]]*'pages'/); assert.match(server, /travel: \['pages', 'stageCards', 'yearGrid', 'yearRows'\]/);   // paginile merg între calculatoare, cu paza pentru versiuni vechi (pagini-sincron.test.js)
  const js = fs.readFileSync(new URL('../public/pagini.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /Exemplu local|localStorage\.setItem\(key|seed\(\)/);
  assert.match(fs.readFileSync(new URL('../public/planning.html', import.meta.url), 'utf8'), /k !== 'pag' \|\| churchProfile\(P\)\.on\.includes\('pagini'\)/);
});

// 🛤 idee → obiectiv → viziune (22 Dec 2026)
test('pagini: un obiectiv sau o sarcină născute dintr-o idee țin minte de unde vin, și după reîncărcare', () => {
  const p = plan();
  ok(p, { op: 'savePage', page: { id: 'page-0001', title: 'Retreat de probă', items: [{ id: 'row-idea', type: 'idea', text: 'O idee de probă' },
    { id: 'goal-1', type: 'goal', source: 'row-idea' }, { id: 'task-1', type: 'task', source: 'task-1' }] } });
  assert.deepEqual(page(p).items.slice(1), [{ id: 'goal-1', type: 'goal', source: 'row-idea' }, { id: 'task-1', type: 'task' }], 'sursa rămâne; un rând nu e propria lui sursă');
  ok(p, { op: 'pageItems', id: 'page-0001', items: [...page(p).items.slice(0, 2), { id: 'task-1', type: 'task', source: 'ceva cu spații <b>' }] });
  assert.equal(page(p).items[2].source, undefined, 'o sursă care nu e un id nu se păstrează');
  const m = modelOf(p), g = rowsOf(m).find(r => r.id === 'goal-1');
  assert.equal(g.source, 'row-idea'); assert.equal(g.text, 'Obiectiv vechi', 'restul vine tot din obiectivul bisericii');
  assert.deepEqual(itemsFor(m.pages[0].items)[1], { id: 'goal-1', type: 'goal', source: 'row-idea' }, 'pagina o trimite înapoi la salvare');
});

test('pagini: obiectivul spune ce pas din drumul uceniciei slujește, fără să piardă altceva', () => {
  const p = plan(); p.goals[0].stages = ['e1']; p.goals[0].indicator = 'semn'; p.goals[0].period = 'p2';
  const row = goalRow(p.goals[0]); assert.deepEqual(row.stages, ['e1']);
  ok(p, saveOp('goal', p.goals[0], { ...row, stages: ['e2', 'e3'] }));
  assert.deepEqual(p.goals[0].stages, ['e2', 'e3']); assert.equal(p.goals[0].period, 'p2'); assert.equal(p.goals[0].indicator, 'semn'); assert.equal(p.goals[0].done, 4);
  ok(p, saveOp('goal', p.goals[0], { id: 'goal-1', text: 'Obiectiv rescris' }));
  assert.deepEqual(p.goals[0].stages, ['e2', 'e3'], 'un rând rescris în pagină nu șterge pașii');
});

test('pagini: drumul de la idee la obiectiv, la sarcini și la pașii viziunii', () => {
  const p = plan(); p.goals[0].stages = ['e1']; p.goals.push({ id: 'goal-2', text: 'Obiectiv fără pas', done: 0, target: null, year: 2026 }); p.tasks[0].goal = 'goal-1';
  p.tasks.push({ id: 'task-2', text: 'Gata deja', goal: 'goal-1', done: true });
  ok(p, { op: 'savePage', page: { id: 'page-0001', title: 'Retreat de probă', items: [{ id: 'row-idea', type: 'idea', text: 'Ideea de la care a pornit' }, { id: 'row-id2', type: 'idea', text: 'Idee nefolosită' },
    { id: 'goal-1', type: 'goal', source: 'row-idea' }, { id: 'task-1', type: 'task', source: 'goal-1' }] } });
  const m = modelOf(p), ids = l => l.map(r => r.id);
  assert.deepEqual(ids(bornOf(m, 'row-idea')), ['goal-1']);
  assert.deepEqual(ids(bornOf(m, 'goal-1')).sort(), ['task-1', 'task-2'], 'și sarcina din afara paginii, legată de obiectiv');
  assert.deepEqual(ids(originOf(m, 'task-1')), ['goal-1', 'row-idea'], 'înapoi, din aproape în aproape');
  assert.deepEqual(ids(originOf(m, 'row-idea')), []);
  const R = roadOf(m, [{ id: 'e1', name: 'Primul pas' }, { id: 'e2', name: 'Al doilea pas' }]);
  assert.deepEqual(R.stages.map(s => [s.name, ids(s.goals)]), [['Primul pas', ['goal-1']], ['Al doilea pas', []]], 'un pas fără obiective se vede gol');
  assert.equal(R.stages[0].goals[0].tasks, 1, 'doar sarcinile nefăcute'); assert.deepEqual(ids(R.none), ['goal-2']); assert.deepEqual(ids(R.ideas), ['row-id2']);
  const js = fs.readFileSync(new URL('../public/pagini.js', import.meta.url), 'utf8');
  for (const k of ["'aim:'", "'stg:'", 'data-act="stage:', 'Fă un obiectiv', 'Drumul viziunii', 'smartCheck(']) assert.ok(js.includes(k), k);
});

test('fișa pasului: pentru cine, unde, cu ce, cât ține, cine coordonează', () => {
  assert.deepEqual(STAGE_CARD.map(x => x[0]), ['group', 'setting', 'materials', 'length', 'lead']);
  const p = { ...plan(), year: { stages: [{ id: 'C', name: 'Pasul unu', color: '#5aa0ff' }, { id: 'K', name: 'Pasul doi', color: '#32d074', desc: 'O descriere' }] } };
  assert.equal(applyPlanOp(p, { op: 'saveStageCard', id: 'un pas!', card: { group: 'x' } }), 'Alege pasul'); assert.equal(applyPlanOp(p, { op: 'saveStageCard', card: { group: 'x' } }), 'Alege pasul'); assert.equal(p.stageCards, undefined);
  ok(p, { op: 'saveStageCard', id: 'K', card: { group: '  Oameni noi  ', setting: 'De la om la om', materials: 'Un manual\nUn curs', length: '', lead: 'Lider de probă', junk: 'x', name: 'y' } });
  assert.deepEqual(p.stageCards, { K: { group: 'Oameni noi', setting: 'De la om la om', materials: 'Un manual\nUn curs', lead: 'Lider de probă' } }, 'doar cele cinci rânduri, curățate; ce e gol nu se păstrează');
  ok(p, { op: 'saveStageCard', id: 'C', card: { length: 'x'.repeat(900) } }); assert.equal(p.stageCards.C.length.length, 400);
  const S = stagesOf(p); assert.deepEqual(S.map(s => [s.id, !!s.card]), [['C', true], ['K', true]]); assert.equal(S[1].card.lead, 'Lider de probă'); assert.equal(S[1].desc, 'O descriere', 'descrierea pasului rămâne a planului');
  ok(p, { op: 'saveStageCard', id: 'C', card: { group: ' ', lead: '' } }); assert.deepEqual(Object.keys(p.stageCards), ['K'], 'o fișă golită dispare'); assert.equal(stagesOf(p)[0].card, null);
  const q = { ...plan(), profile: { stages: ['Întâi', 'Apoi'] } }; ok(q, { op: 'saveStageCard', id: 'u2', card: { lead: 'Cineva de probă' } });
  assert.equal(stagesOf(q)[1].card.lead, 'Cineva de probă', 'merge și cu pașii scriși în „Cum lucrăm noi”'); assert.equal(stagesOf({})[0].card, null);
  const full = { ...plan(), stageCards: Object.fromEntries(Array.from({ length: 12 }, (_, i) => ['s' + i, { lead: 'x' }])) }; assert.match(applyPlanOp(full, { op: 'saveStageCard', id: 'nou', card: { lead: 'x' } }), /prea multe/);
  assert.equal(mayDo({ role: 'coordinator' }, { op: 'saveStageCard' }, p), ''); assert.equal(mayDo({ role: 'leader', leads: [] }, { op: 'saveStageCard' }, p), '', 'un lider al întregii biserici');
  assert.match(mayDo({ role: 'leader', leads: ['Tineret'] }, { op: 'saveStageCard' }, p), /întregii biserici/); assert.notEqual(mayDo({ role: 'member' }, { op: 'saveStageCard' }, p), '');
  const js = fs.readFileSync(new URL('../public/pagini.js', import.meta.url), 'utf8'), srv = fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8');
  assert.match(js, /data-act="stage:/); assert.ok(js.includes("btn('card:' + s.id") && js.includes("op: 'saveStageCard'"), 'fișa se vede și se scrie sub „Drumul viziunii”');
  assert.ok(/LEAD_KEEP = \[[^\]]*'stageCards'/.test(srv), 'fișele merg între calculatoare, cu paza pentru versiuni vechi');
});

test('🔎 fiecare obiectiv trece singur prin SMART și SWOT; un lider hotărăște ce devine sarcină, iar ce a hotărât nu se mai întoarce', async () => {
  const { goalReview, swotHints } = await import('../public/analyze-core.js');
  const { applyPlanOp, defaultPlan } = await import('../src/plan.js');
  const P = defaultPlan(), dept = P.departments[0].id;
  P.swot = { s: [{ id: '1', text: 'Echipa de primire e stabilă' }], w: [{ id: '2', text: 'Puțini voluntari la grupa mică' }], o: [], t: [{ id: '3', text: 'Vine vacanța' }] };
  assert.equal(applyPlanOp(P, { op: 'saveGoal', goal: { id: 'g1', text: 'Să avem 12 voluntari noi la grupa mică', target: 12, unit: 'voluntari', dept } }), null);
  const R = goalReview(P), keys = R.map(p => p.key);
  assert.ok(keys.includes('goal:g1:T') && keys.includes('goal:g1:A'), 'ce îi lipsește ca să fie SMART');
  assert.ok(!keys.includes('goal:g1:M') && !keys.includes('goal:g1:S'), 'ce are nu se mai cere');
  const t = R.find(p => p.key === 'goal:g1:T');
  assert.deepEqual([t.kind, t.task.goal, t.task.dept], ['smart', 'g1', dept], 'sarcina propusă rămâne legată de obiectiv și de departamentul lui');
  const sw = R.find(p => p.key === 'goal:g1:swot'); assert.ok(sw && !sw.task, 'nu a trecut prin SWOT: se deschide obiectivul, nu se face nimic singur');
  assert.match(sw.text, /e un rând care îl atinge/);
  assert.deepEqual(swotHints(P, P.goals[0]), { s: [], w: ['Puțini voluntari la grupa mică'], o: [], t: [] }, 'doar rândurile din SWOT-ul bisericii care îl ating');
  // the goal's own SWOT: kept clean, and each weakness or threat asks for an answer
  applyPlanOp(P, { op: 'saveGoal', goal: { ...P.goals[0], swot: { w: ['Puțini voluntari la grupa mică', '  '], t: ['x'.repeat(400)], altceva: ['nu'], s: 'nu e listă' } } });
  assert.deepEqual(Object.keys(P.goals[0].swot), ['s', 'w', 'o', 't']); assert.deepEqual(P.goals[0].swot.w, ['Puțini voluntari la grupa mică']); assert.equal(P.goals[0].swot.t[0].length, 160);
  assert.deepEqual(swotHints(P, P.goals[0]).w, [], 'ce a fost luat nu mai e propus');
  const R2 = goalReview(P); assert.ok(!R2.some(p => p.key === 'goal:g1:swot')); const w = R2.find(p => p.letter === 'w');
  assert.match(w.title, /slăbiciune fără răspuns/); assert.match(w.task.text, /^Răspuns la „Puțini voluntari/);
  // a leader's decision stays decided; a change of the page that does not send „swot” keeps it
  applyPlanOp(P, { op: 'autoDone', key: w.key }); applyPlanOp(P, { op: 'autoDone', key: 'goal:g1:T', how: 'nu' });
  assert.ok(!goalReview(P).some(p => p.key === w.key || p.key === 'goal:g1:T'));
  const { swot, ...fara } = P.goals[0]; applyPlanOp(P, { op: 'saveGoal', goal: { ...fara, text: 'Să avem 12 voluntari noi la grupa mică până în mai' } });
  assert.deepEqual(P.goals[0].swot.w, ['Puțini voluntari la grupa mică']);
  applyPlanOp(P, { op: 'saveGoal', goal: { ...P.goals[0], done: 12 } }); assert.deepEqual(goalReview(P), [], 'un obiectiv atins nu mai cere nimic');
  assert.deepEqual(goalReview({}), []);
});

test('🔎 pagina: departamentul și SWOT-ul obiectivului merg cu rândul; „Analiză” e o listă a paginilor; un cuvânt selectat devine sarcină', () => {
  const g = goalRow({ id: 'g', text: 'Un obiectiv', dept: 'd1', swot: { s: ['a'], w: [], o: [], t: [] } }), t = taskRow({ id: 't', text: 'O sarcină', dept: 'd1' });
  assert.deepEqual([g.dept, g.swot.s, t.dept], ['d1', ['a'], 'd1']);
  assert.equal(saveOp('task', { id: 't', text: 'O sarcină', files: ['f'] }, { id: 't', dept: 'd2' }).task.dept, 'd2');
  assert.deepEqual(saveOp('task', { id: 't', text: 'O sarcină', dept: 'd1' }, { id: 't', text: 'Altfel' }).task.dept, 'd1', 'ce nu arată pagina rămâne cum era');
  const og = saveOp('goal', { id: 'g', text: 'Un obiectiv' }, { id: 'g', dept: 'd1', swot: { s: ['a'], w: [], o: [], t: [] } }).goal; assert.deepEqual([og.dept, og.swot.s], ['d1', ['a']]);
  assert.equal(VIEWS.analysis, 'Analiză SWOT și SMART'); assert.deepEqual(boardOf({ pages: [], loose: [] }, 'analysis'), []);
  const js = fs.readFileSync(new URL('../public/pagini.js', import.meta.url), 'utf8');
  assert.match(js, /if \(view === 'analysis'\) return analysis\(\);/);
  assert.match(js, /document\.addEventListener\('selectionchange'/); assert.match(js, /details\(null, k, '', p\.row, p\.text\)/, 'rândul nou ține minte de unde a fost luat');
  assert.match(js, /select\('Trimite la departamentul', 'dept'/);
  const ops = [...new Set([...js.matchAll(/op: '(\w+)'/g)].map(m => m[1]))], rules = fs.readFileSync(new URL('../src/plan.js', import.meta.url), 'utf8');
  for (const o of ops) assert.match(rules, new RegExp(`case '${o}'`), o + ' există în plan.js');
  assert.ok(['saveSwot', 'autoDone', 'saveTask', 'saveGoal'].every(o => ops.includes(o)));
  assert.doesNotMatch(js, /goalReview\(P\)[\s\S]{0,400}send\(\{ op: 'saveTask'/, 'nicio sarcină nu se face singură la desenare');
});
