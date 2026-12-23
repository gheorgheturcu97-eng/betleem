// 🧑‍🤝‍🧑 Comunitate (23 Dec 2026): Departamente, Ucenicie and the groups as cards and pages, in the owner's chosen look.
// The counting is pure (comunitate-core.js); the page only draws and calls the operations that already exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deptCards, deptTasks, pathCards, groupCards } from '../public/comunitate-core.js';
import { deptPage, applyPlanOp } from '../src/plan.js';

const pub = f => readFileSync(fileURLToPath(new URL('../public/' + f, import.meta.url)), 'utf8');
const NOW = new Date('2026-12-23T10:00:00'), day = n => new Date(NOW.getTime() + n * 864e5).toISOString().slice(0, 10), at = n => new Date(NOW.getTime() + n * 864e5).toISOString();
// a made-up church: no real name anywhere
const plan = () => ({
  volunteers: [{ id: 'v1', name: 'Om Unu', positions: ['p1'] }, { id: 'v2', name: 'Om Doi', positions: ['p1', 'p2'] }, { id: 'v3', name: 'Om Trei', positions: [] }],
  departments: [{ id: 'd1', name: 'Echipa A', color: '#111111', positions: [{ id: 'p1', name: 'Loc 1', needed: 1 }], team: [{ role: 'Lider', who: 'v1' }], lead: 'scris de mână' },
    { id: 'd2', name: 'Echipa B', color: '#222222', positions: [{ id: 'p2', name: 'Loc 2', needed: 1 }], lead: 'Nume Scris' }, { id: 'd3', name: 'Echipa C', color: '#333333', positions: [] }],
  tasks: [{ id: 't1', text: 'întârziată', dept: 'd1', due: day(-2) }, { id: 't2', text: 'viitoare', dept: 'd1', due: day(4) }, { id: 't3', text: 'făcută ieri', dept: 'd1', done: true, doneAt: at(-1) },
    { id: 't4', text: 'făcută de mult', dept: 'd1', done: true, doneAt: at(-90) }, { id: 't5', text: 'a altei echipe', dept: 'd2' }, { id: 't6', text: 'a nimănui' }],
  meetings: [{ id: 'm0', title: 'trecută', date: at(-5), dept: 'd1' }, { id: 'm2', title: 'mai târziu', date: at(9), dept: 'd1' }, { id: 'm1', title: 'următoarea', date: at(2), dept: 'd1', place: 'Sala' }],
  services: [], goals: [], resources: [{ dept: 'd1', given: [{ person: 'v3', done: true }, { person: 'v3' }] }],
  paths: [{ id: 'q1', dept: 'd1', person: 'v3', mentor: 'v1', name: 'Integrare', state: 'activ', start: day(-40), steps: [{ t: 'unu', done: true, at: at(-35) }, { t: 'doi' }, { t: 'trei' }], note: 'nota liderului, doar pe pagina parcursului' },
    { id: 'q2', dept: 'd2', person: 'v2', name: 'Integrare', state: 'activ', start: day(-3), steps: [{ t: 'unu' }] }, { id: 'q3', dept: 'd1', person: 'v2', name: 'Integrare', state: 'integrat', start: day(-80), end: day(-10), steps: [{ t: 'unu', done: true, at: at(-20) }] }],
  groups: [{ id: 'g1', name: 'Grup nenotat', leader: 'v1', helper: '', members: ['v2', 'c:abc'], day: 2, time: '19:00', place: 'Acasă', seats: 5, meets: [] },
    { id: 'g2', name: 'Grup gol o dată', leader: 'v2', members: ['v3'], day: '', meets: [{ date: day(-9), present: ['v2', 'v3'], guests: 1, note: 'o notă' }, { date: day(-2), present: [] }] }],
});

test('departamente: fișa numără sarcinile deschise și pe cele făcute în ultimele 30 de zile, arată liderul și următoarea întâlnire', () => {
  const P = plan(), T = deptTasks(P, 'd1', NOW);
  assert.deepEqual(T.open.map(t => t.id), ['t1', 't2']); assert.deepEqual(T.done.map(t => t.id), ['t3']); assert.deepEqual(T.late.map(t => t.id), ['t1']);
  assert.equal(T.total, 3); assert.equal(T.pct, 33);
  const [a, b, c] = deptCards(P, NOW, id => deptPage(P, id, NOW));
  assert.equal(a.lead, 'Om Unu', 'the person of the first role of the leading team, by id');
  assert.equal(b.lead, 'Nume Scris', 'else the name written by hand');
  assert.equal(c.lead, ''); assert.equal(c.total, 0); assert.equal(c.meet, null); assert.equal(c.members, 0);
  assert.equal(a.members, 2); assert.equal(a.done, 1); assert.equal(a.total, 3); assert.equal(a.late, 1); assert.equal(a.next, 'întârziată');
  assert.equal(a.meet.id, 'm1', 'the next one, not a past one and not a later one'); assert.equal(a.meet.place, 'Sala');
  assert.equal(b.total, 1); assert.equal(b.next, 'a altei echipe');
  assert.equal(deptCards(P, NOW)[0].service, null, 'without deptPage the card knows only the meetings');
});

test('ucenicie: parcursurile active întâi (cel care stă pe loc de cel mai mult, sus); nota liderului nu intră în fișă', () => {
  const C = pathCards(plan(), NOW.getTime());
  assert.deepEqual(C.map(q => q.id), ['q1', 'q2', 'q3']);
  const q = C[0];
  assert.equal(q.personName, 'Om Trei'); assert.equal(q.mentorName, 'Om Unu'); assert.equal(q.deptName, 'Echipa A');
  assert.equal(q.done, 1); assert.equal(q.total, 3); assert.equal(q.pct, 33); assert.equal(q.next, 'doi'); assert.equal(q.idle, 35);
  assert.equal(q.resGiven, 2); assert.equal(q.resDone, 1);
  assert.equal(C[1].mentorName, ''); assert.equal(C[1].idle, 2);
  assert.equal(C[2].state, 'integrat');
  assert.ok(!JSON.stringify(C).includes('nota liderului'), 'the note stays on the page of the path');
});

test('grupuri: prezența nenotată nu e totuna cu zero prezenți; următoarea zi se socotește din ziua grupului', () => {
  const [a, b] = groupCards(plan(), NOW);
  assert.equal(a.last, null, 'never written'); assert.equal(a.size, 3); assert.equal(a.free, 2); assert.equal(a.leaderName, 'Om Unu');
  assert.equal(a.day, 'Marți'); assert.equal(a.next, '2026-12-29', '23 Dec 2026 is a Wednesday: the next Tuesday'); assert.equal(a.avg, null);
  assert.deepEqual(b.last, { date: day(-2), present: 0, guests: 0, note: '' }, 'a meeting where nobody came is a written meeting');
  assert.equal(b.meets, 2); assert.equal(b.next, ''); assert.equal(b.avg, 1.5); assert.equal(b.free, null);
});

test('pagina: doar desenează; fiecare operație pe care o trimite există în plan.js și niciun nume nu stă în cod', () => {
  const js = pub('comunitate.js'), core = pub('comunitate-core.js'), rules = readFileSync(fileURLToPath(new URL('../src/plan.js', import.meta.url)), 'utf8');
  const ops = [...new Set([...js.matchAll(/op: '(\w+)'/g)].map(m => m[1]))].sort();
  assert.deepEqual(ops, ['closeDecision', 'deletePath', 'pathEnd', 'pathStep', 'saveDepartment', 'savePath', 'saveTask']);
  for (const o of ops) assert.ok(rules.includes(`case '${o}'`), o + ' is an operation of plan.js');
  for (const t of [js, core]) { assert.ok(!/fetch\(|localStorage|XMLHttpRequest|WebSocket/.test(t), 'no network and no storage of its own'); assert.ok(!/Betleem|Medgidia/.test(t), 'no church name'); }
  assert.ok(!/^import /m.test(core), 'the counting has no imports: it runs in the tests as it is');
  // a department saved from its page keeps its positions (saveDepartment replaces them) and everything it does not send
  assert.match(js, /department: \{ id: d\.id, name: d\.name, color: d\.color, positions: d\.positions, purpose: v \}/);
  const P = plan(); assert.ok(!applyPlanOp(P, { op: 'saveDepartment', department: { id: 'd1', name: 'Echipa A', color: '#111111', positions: P.departments[0].positions, purpose: 'scop nou' } }));
  assert.equal(P.departments[0].purpose, 'scop nou'); assert.equal(P.departments[0].team.length, 1); assert.equal(P.departments[0].lead, 'scris de mână'); assert.equal(P.departments[0].positions.length, 1);
  // the leader's note: on the page only, and never printed
  assert.match(js, /<div class="co-private">\$\{head\('Nota liderului'\)\}/);
  assert.match(pub('atelier.css'), /@media print \{\s*html\.at\.ui2\.og #v-com \.co-private,/);
});

test('meniul: locurile noi există doar în aspectul ales de proprietar; aspectul de dinainte și telefonul păstrează „Echipe”', () => {
  const plan = pub('planning.html');
  assert.match(plan, /\['dep', 'Departamente și echipe', \{ v: 'teams', com: 'dep' \}\]/);
  assert.match(plan, /\['uce', 'Ucenicie', \{ v: 'teams', com: 'uce', atOnly: 1 \}, 'integrare'\]/, 'Ucenicie follows the church\'s „integrare” switch');
  assert.match(plan, /\['grp', 'Grupuri', \{ v: 'teams', to: 'grp', com: 'grp' \}, '', 'grupuri'\]/, 'the groups stay behind their switch');
  assert.match(plan, /\(!x\[2\]\.atOnly \|\| AT\(\)\)/);
  assert.match(plan, /const com = go\.com && AT\(\) \? go\.com : '';/);
  assert.match(plan, /querySelector\(`#views \[data-v="\$\{com \? 'com' : go\.v\}"\]`\)/);
  assert.match(plan, /if \(view === 'com'\) renderCom\(\);/);
  assert.match(plan, /if \(comTyping\(root\)\) \{ comLater = true; return; \}/, 'the page is never drawn again under someone writing');
  for (const old of ['id="depts"', 'id="vols"', 'id="pplPanel"', 'id="grpPanel"', 'id="bAddDept"', 'id="bAddGrp"', 'function pathDialog(d', 'function editGroup(', 'function meetGroup(g, d0', 'function deskDep()']) assert.ok(plan.includes(old), old + ' stays');
  assert.match(pub('atelier.css'), /html\.at\.ui2\.og #v-teams\[data-only="vols"\] > \.panel:not\(:has\(#vols\)\)/);
});
