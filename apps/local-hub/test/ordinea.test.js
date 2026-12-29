// 📋 „Ordinea de zi” (29 Dec 2026): what the team talks about at its weekly meeting, and the short feedback after a program.
// The rules are pure (plan.js, puls-core.js). A made-up church: no real name anywhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { applyPlanOp, applyLogged, undoLogged, mayDo, defaultPlan, churchProfile, nextMeetDay, meetDayOf, teamMeetingOn, teamLinesOn, agendaOrder, agendaView, AGENDA_WEIGHTS, MEET_DAYS, FEATURES } from '../src/plan.js';
import { mergeDoc } from '../src/reverb-sync.js';
import { PULSE_QUESTIONS, PULSE_MIN, cleanPulse, pulseSummary, pulseCards, pulseDue } from '../public/puls-core.js';

const rd = f => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
const D = '2027-01-05';                                   // a Tuesday
const add = (plan, id, text, extra = {}, day = D) => applyPlanOp(plan, { op: 'agendaItem', day, item: { id, text, ...extra } });
const lines = (plan, day = D) => teamMeetingOn(plan, day)?.agenda || [];

test('ordinea: ziua întâlnirii e marți până spune biserica altfel; azi se numără', () => {
  const P = defaultPlan();
  assert.equal(meetDayOf(P), 2); assert.equal(MEET_DAYS[2], 'Marți'); assert.deepEqual(Object.keys(AGENDA_WEIGHTS), ['1', '2', '3']);
  assert.equal(nextMeetDay(P, '2027-01-05'), '2027-01-05', 'marți = azi');
  assert.equal(nextMeetDay(P, '2027-01-06'), '2027-01-12'); assert.equal(nextMeetDay(P, '2027-01-03'), '2027-01-05');
  assert.equal(nextMeetDay(P, '2026-12-30'), '2027-01-05', 'trece peste an');
  assert.equal(nextMeetDay(P, 'ieri'), '');
  P.profile = { meetDay: 4 }; assert.equal(nextMeetDay(P, '2027-01-05'), '2027-01-07', 'joi');
  P.profile = { meetDay: 9 }; assert.equal(meetDayOf(P), 2, 'o zi greșită = marți');
});

test('ordinea: un rând nou face singur întâlnirea zilei; rândurile se schimbă, se scot și se mută câte unul', () => {
  const P = defaultPlan();
  assert.equal(add(P, 'a1', '  Primul lucru  ', { weight: 3, by: 'v1', note: 'de ce' }), null);
  const m = teamMeetingOn(P, D); assert.ok(m && m.weekly && !m.dept); assert.equal(m.title, 'Întâlnirea de echipă');
  assert.deepEqual({ ...lines(P)[0], at: '' }, { id: 'a1', text: 'Primul lucru', done: false, note: 'de ce', weight: 3, by: 'v1', at: '' });
  assert.ok(!isNaN(Date.parse(lines(P)[0].at)), 'când a fost scris');
  assert.equal(add(P, 'a2', 'Al doilea'), null); assert.equal(P.meetings.length, 1, 'aceeași întâlnire');
  assert.equal(lines(P)[1].weight, undefined, '„De discutat” nu se scrie');
  // schimbat: doar ce se trimite
  assert.equal(applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'a1', done: true } }), null);
  assert.equal(lines(P)[0].done, true); assert.equal(lines(P)[0].text, 'Primul lucru'); assert.equal(lines(P)[0].weight, 3); assert.equal(lines(P)[0].by, 'v1');
  assert.equal(applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'a1', weight: 1, note: '', by: 'altul' } }), null);
  assert.equal(lines(P)[0].weight, undefined, 'înapoi la „De discutat”'); assert.equal(lines(P)[0].note, undefined); assert.equal(lines(P)[0].by, 'v1', 'cine l-a scris nu se rescrie');
  assert.match(applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'a1', text: '   ' } }), /Scrie despre ce/);
  // „și eu”: o dată de om, luat înapoi la fel
  for (const who of ['v2', 'v3', 'v2']) assert.equal(applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'a2' }, plus: who }), null);
  assert.deepEqual(lines(P)[1].plus, ['v3']);
  assert.equal(applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'a2' }, plus: 'v3' }), null); assert.equal(lines(P)[1].plus, undefined);
  // ce a devenit
  assert.equal(applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'a2', task: 't1', goal: 'g1' } }), null); assert.equal(lines(P)[1].task, 't1');
  assert.equal(applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'a2', task: '' } }), null); assert.equal(lines(P)[1].task, undefined); assert.equal(lines(P)[1].goal, 'g1');
  // mutat la altă întâlnire (făcută atunci), apoi scos
  assert.equal(applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'a2' }, to: '2027-01-12' }), null);
  assert.deepEqual(lines(P).map(a => a.id), ['a1']); assert.deepEqual(lines(P, '2027-01-12').map(a => a.id), ['a2']); assert.equal(lines(P, '2027-01-12')[0].goal, 'g1');
  assert.deepEqual(P.meetings.map(x => x.date.slice(0, 10)), [D, '2027-01-12'], 'în ordinea zilelor');
  assert.equal(applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'a1' }, drop: true }), null); assert.deepEqual(lines(P), []);
  // refuzuri
  assert.match(applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'a1' }, drop: true }), /nu mai există/);
  assert.match(applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'zz' }, to: '2027-01-12' }), /nu mai există/);
  assert.match(applyPlanOp(P, { op: 'agendaItem', day: '2027-02-30', item: { id: 'x', text: 'ceva' } }), /Zi invalidă/);
  assert.match(applyPlanOp(P, { op: 'agendaItem', day: 'marți', item: { id: 'x', text: 'ceva' } }), /Zi invalidă/);
  assert.match(applyPlanOp(P, { op: 'agendaItem', day: '2027-03-02', item: { id: 'x' } }), /Scrie despre ce/);
  assert.equal(teamMeetingOn(P, '2027-03-02'), null, 'un rând gol nu face o întâlnire');
  for (let i = 0; i < 60; i++) assert.equal(add(P, 'n' + i, 'Rând ' + i, {}, '2027-02-02'), null);
  assert.match(add(P, 'n60', 'Unul în plus', {}, '2027-02-02'), /plină/);
  assert.match(applyPlanOp(P, { op: 'agendaItem', day: '2027-01-12', item: { id: 'a2' }, to: '2027-02-02' }), /plină/); assert.equal(lines(P, '2027-01-12').length, 1, 'rândul rămâne unde era');
});

test('ordinea: doi lideri care adaugă deodată nu-și strică unul altuia rândurile; întâlnirea unui departament nu e a echipei', () => {
  const P = defaultPlan();
  assert.equal(applyPlanOp(P, { op: 'saveMeeting', meeting: { id: 'md', title: 'Doar un departament', date: D + 'T17:00:00.000Z', dept: 'd1', agenda: [{ id: 'x', text: 'al lor' }] } }), null);
  add(P, 'a1', 'De la primul'); add(P, 'a2', 'De la al doilea');     // fiecare trimite doar rândul lui
  assert.deepEqual(lines(P).map(a => a.text), ['De la primul', 'De la al doilea']);
  assert.equal(P.meetings.find(m => m.id === 'md').agenda.length, 1, 'întâlnirea departamentului rămâne a lui');
  // o întâlnire a echipei făcută de mână în acea zi primește rândurile
  const Q = defaultPlan(); applyPlanOp(Q, { op: 'saveMeeting', meeting: { id: 'm1', title: 'Ședință', date: D + 'T17:00:00.000Z' } });
  add(Q, 'a1', 'Ceva'); assert.equal(Q.meetings.length, 1); assert.equal(Q.meetings[0].title, 'Ședință'); assert.equal(Q.meetings[0].agenda[0].text, 'Ceva');
});

test('ordinea: telefonul și calculatorul care scriu primul rând al săptămânii deodată fac O întâlnire; două întâlniri în aceeași zi se citesc împreună', () => {
  const base = defaultPlan(), pc = structuredClone(base), phone = structuredClone(base);
  add(pc, 'a1', 'De pe calculator'); add(phone, 'a2', 'De pe telefon', { weight: 3 });
  assert.equal(teamMeetingOn(pc, D).id, 'echipa-' + D); assert.equal(teamMeetingOn(phone, D).id, 'echipa-' + D, 'același id oriunde e făcută');
  const met = mergeDoc({ meetings: pc.meetings }, { meetings: base.meetings }, { meetings: phone.meetings });
  assert.equal(met.meetings.length, 1); assert.deepEqual(met.meetings[0].agenda.map(a => a.id).sort(), ['a1', 'a2'], 'niciun rând pierdut la sincronizare');
  // o întâlnire făcută de mână pe un calculator și una făcută de un rând pe altul: rămân două, dar ordinea de zi e una
  const P = defaultPlan(); applyPlanOp(P, { op: 'saveMeeting', meeting: { id: 'm1', title: 'Ședință', date: D + 'T17:00:00.000Z', agenda: [{ id: 'x1', text: 'Din ședință' }] } });
  P.meetings.push({ id: 'echipa-' + D, title: 'Întâlnirea de echipă', date: D + 'T12:00:00.000Z', notes: '', agenda: [{ id: 'x2', text: 'Din cealaltă', done: false, weight: 3 }], weekly: true });
  assert.deepEqual(agendaView(P, D).lines.map(a => a.id), ['x2', 'x1']); assert.equal(teamLinesOn(P, D).length, 2);
  assert.equal(applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'x2', done: true } }), null, 'un rând se schimbă în întâlnirea care îl ține');
  assert.equal(P.meetings.find(m => m.id === 'echipa-' + D).agenda[0].done, true);
  assert.equal(applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'x2' }, drop: true }), null); assert.deepEqual(agendaView(P, D).lines.map(a => a.id), ['x1']);
});

test('ordinea: o pagină veche care salvează întâlnirea (doar text și bifă) nu pierde importanța, autorul și legăturile', () => {
  const P = defaultPlan(); add(P, 'a1', 'Un lucru', { weight: 2, by: 'v1', from: { kind: 'puls', service: 's1', q: 'bine' } });
  applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'a1', task: 't1' } }); applyPlanOp(P, { op: 'agendaItem', day: D, item: { id: 'a1' }, plus: 'v2' });
  const m = teamMeetingOn(P, D), at = m.agenda[0].at;
  assert.equal(applyPlanOp(P, { op: 'saveMeeting', meeting: { id: m.id, title: m.title, date: m.date, notes: 'notițe', agenda: [{ id: 'a1', text: 'Un lucru, rescris', done: true }, { text: 'Rând nou, din pagina veche' }] } }), null);
  const n = teamMeetingOn(P, D);
  assert.deepEqual(n.agenda[0], { id: 'a1', text: 'Un lucru, rescris', done: true, weight: 2, by: 'v1', at, plus: ['v2'], task: 't1', from: { kind: 'puls', service: 's1', q: 'bine' } });
  assert.equal(n.agenda[1].text, 'Rând nou, din pagina veche'); assert.equal(n.weekly, true); assert.equal(n.notes, 'notițe');
});

test('ordinea: la întâlnire rândurile stau în ordinea importanței; ce a rămas nediscutat în ultimele 5 săptămâni se vede dedesubt', () => {
  const P = defaultPlan(), T = ['2027-01-01T08:00:00.000Z', '2027-01-02T08:00:00.000Z', '2027-01-03T08:00:00.000Z'];
  const L = [{ id: 'vechi', text: 'a', at: T[0] }, { id: 'urgent', text: 'b', weight: 3, at: T[2] }, { id: 'cerut', text: 'c', plus: ['x', 'y'], at: T[2] }, { id: 'important', text: 'd', weight: 2, at: T[1] },
    { id: 'gata', text: 'e', weight: 3, done: true, at: T[0] }, { id: 'nou', text: 'f', at: T[1] }];
  assert.deepEqual(agendaOrder(L).map(a => a.id), ['urgent', 'important', 'cerut', 'vechi', 'nou', 'gata']);
  assert.deepEqual(agendaOrder(null), []);
  add(P, 'r1', 'Rămas de acum o săptămână', { weight: 2 }, '2026-12-29'); add(P, 'r2', 'Discutat atunci', {}, '2026-12-29'); applyPlanOp(P, { op: 'agendaItem', day: '2026-12-29', item: { id: 'r2', done: true } });
  add(P, 'r3', 'Rămas de acum două luni', {}, '2026-11-03'); add(P, 'a1', 'De azi'); add(P, 'v1', 'De săptămâna viitoare', {}, '2027-01-12');
  applyPlanOp(P, { op: 'saveMeeting', meeting: { id: 'md', title: 'Departament', date: '2026-12-30T17:00:00.000Z', dept: 'd1', agenda: [{ id: 'x', text: 'al lor' }] } });
  const V = agendaView(P, D);
  assert.equal(V.day, D); assert.equal(V.meeting, teamMeetingOn(P, D).id); assert.deepEqual(V.lines.map(a => a.id), ['a1']);
  assert.deepEqual(V.left.map(a => [a.id, a.day]), [['r1', '2026-12-29']], 'doar nediscutatele echipei, din ultimele 5 săptămâni, niciodată din viitor');
  assert.deepEqual(agendaView(P, '2027-03-02'), { day: '2027-03-02', meeting: '', lines: [], left: [] });
});

test('ordinea: o scrie orice lider (și al unui singur departament), niciodată un voluntar; se poate anula din istoric', () => {
  const P = defaultPlan(), op = { op: 'agendaItem', day: D, item: { id: 'a1', text: 'Ceva' } };
  assert.equal(mayDo({ role: 'coordinator' }, op, P), ''); assert.equal(mayDo({ role: 'leader', leads: [] }, op, P), ''); assert.equal(mayDo({ role: 'leader', leads: ['Echipa A'] }, op, P), '');
  assert.match(mayDo({ role: 'member', person: 'v1' }, op, P), /Doar liderii/);
  assert.equal(applyLogged(P, op), null); assert.equal(applyLogged(P, { op: 'agendaItem', day: D, item: { id: 'a1', text: 'Altceva', weight: 3 } }), null);
  assert.match(P.log.at(-1).text || JSON.stringify(P.log.at(-1)), /ordinea de zi/);
  const e = P.log.at(-1); assert.ok(e.undo, 'schimbarea are drum înapoi');
  assert.equal(undoLogged(P, e.id, { kind: 'om', name: 'Lider' }), null); assert.equal(lines(P)[0].text, 'Ceva'); assert.equal(lines(P)[0].weight, undefined);
  assert.equal(applyLogged(P, { op: 'agendaItem', day: D, item: { id: 'a1' }, drop: true }), null); assert.deepEqual(lines(P), []);
  assert.equal(undoLogged(P, P.log.at(-1).id, { kind: 'om', name: 'Lider' }), null); assert.equal(lines(P)[0].text, 'Ceva', 'rândul scos se întoarce');
});

test('ordinea: ziua întâlnirii se ține în „Cum lucrăm noi”; comutatoarele sunt oprite la început', () => {
  const P = defaultPlan(), prof = () => ({ ...churchProfile(P) });
  assert.ok(FEATURES.ordinea && FEATURES.puls); assert.deepEqual(churchProfile(P).on, [], 'nimic pornit la început');
  assert.equal(applyPlanOp(P, { op: 'saveProfile', profile: { ...prof(), meetDay: 4, on: ['ordinea', 'puls'] } }), null);
  assert.equal(churchProfile(P).meetDay, 4); assert.deepEqual(churchProfile(P).on, ['ordinea', 'puls']);
  assert.equal(applyPlanOp(P, { op: 'saveProfile', profile: { vision: 'x' } }), null); assert.equal(churchProfile(P).meetDay, 4, 'o pagină care nu știe de zi o păstrează');
  assert.equal(applyPlanOp(P, { op: 'saveProfile', profile: { ...prof(), meetDay: 2 } }), null); assert.equal(P.profile.meetDay, undefined, 'marți nu se scrie');
  assert.equal(mayDo({ role: 'leader', leads: [] }, { op: 'saveProfile' }, P) !== '', true, '„Cum lucrăm noi” rămâne al coordonatorului');
});

test('puls: întrebările, curățarea răspunsurilor și adunarea lor fără nume', () => {
  assert.deepEqual(PULSE_QUESTIONS.map(q => q.id + ':' + q.kind), ['stare:scale', 'inima:scale', 'calitate:scale', 'pregatire:scale', 'bine:text', 'schimbam:text']);
  assert.deepEqual(cleanPulse({ stare: 4, inima: '5', calitate: 6, pregatire: 2.5, bine: '  a mers \t bine ', schimbam: '', altceva: 'x', nume: 'cineva' }), { stare: 4, inima: 5, bine: 'a mers bine' });
  assert.deepEqual(cleanPulse(null), {}); assert.equal(cleanPulse({ bine: 'x'.repeat(900) }).bine.length, 500);
  const rows = [{ answers: { stare: 4, inima: 5, calitate: 3, bine: 'Zeta' } }, { answers: { stare: 2, inima: 4, calitate: 3, schimbam: 'Mai devreme' } }, { answers: { stare: 5, calitate: 4, pregatire: 2, bine: 'Alfa' } }, { skipped: true }, { answers: {} }];
  const S = pulseSummary(rows);
  assert.equal(S.answered, 3); assert.equal(S.skipped, 1); assert.equal(S.enough, true);
  assert.deepEqual(S.scales.map(q => [q.id, q.avg, q.n, q.low]), [['stare', 3.7, 3, false], ['inima', 4.5, 2, false], ['calitate', 3.3, 3, true], ['pregatire', 2, 1, true]]);
  assert.deepEqual(S.texts.map(q => [q.id, q.lines]), [['bine', ['Alfa', 'Zeta']], ['schimbam', ['Mai devreme']]], 'textele în ordine alfabetică, nu a sosirii');
  assert.ok(!/user|person|"by"|"who"/.test(JSON.stringify(S)), 'nimic despre cine a răspuns');
  const few = pulseSummary(rows.slice(0, PULSE_MIN - 1));
  assert.deepEqual(few, { answered: 2, skipped: 0, enough: false, scales: [], texts: [] }, 'sub 3 răspunsuri nu se arată nimic din ele');
  assert.deepEqual(pulseSummary(undefined), { answered: 0, skipped: 0, enough: false, scales: [], texts: [] });
});

test('puls: cardurile din ordinea de zi sunt programele de la întâlnirea trecută încoace; formularul așteaptă de la 2 ore la 6 zile', () => {
  const at = (day, h = 10) => new Date(day + 'T' + String(h).padStart(2, '0') + ':00:00').toISOString();
  const P = { services: [{ id: 's0', date: at('2026-12-27'), title: 'Prea vechi' }, { id: 's1', date: at('2027-01-03'), title: 'Duminică' }, { id: 's2', date: at('2027-01-01', 18), title: 'Seară' },
    { id: 's3', date: at('2027-01-03', 18), title: 'Arhivat', archived: true }, { id: 's4', date: at('2027-01-10'), title: 'După întâlnire' }, { id: 's5', date: at('2027-01-05', 19), title: '' }] };
  const sums = [{ service: 's1', asked: 12, answered: 4, skipped: 1, enough: true, scales: [{ id: 'stare', name: 'Starea ta', avg: 4, n: 4, low: false }], texts: [{ id: 'bine', name: 'Ce a mers bine', lines: ['x'] }] }];
  const C = pulseCards(P, sums, { day: D, today: D });
  assert.deepEqual(C.map(c => c.service), ['s5', 's1', 's2'], 'cele mai noi întâi');
  assert.deepEqual({ ...C[1], date: '' }, { service: 's1', title: 'Duminică', date: '', answered: 4, skipped: 1, asked: 12, enough: true, scales: sums[0].scales, texts: sums[0].texts });
  assert.deepEqual({ ...C[2], date: '' }, { service: 's2', title: 'Seară', date: '', answered: 0, skipped: 0, asked: 0, enough: false, scales: [], texts: [] });
  assert.equal(C[0].title, 'Program');
  assert.deepEqual(pulseCards(P, sums, { day: '2027-01-12', today: D }).map(c => c.service), ['s5'], 'un program care încă n-a fost nu apare');
  assert.deepEqual(pulseCards(null, null, {}), []);
  const now = Date.parse(at('2027-01-03', 13));
  assert.deepEqual(pulseDue(P, [], now).map(x => x.service), ['s1', 's2'], 's0 e de 7 zile, s3 e arhivat, s4 și s5 n-au fost');
  assert.deepEqual(pulseDue(P, ['s1'], now).map(x => x.service), ['s2']);
  assert.deepEqual(pulseDue(P, [], Date.parse(at('2027-01-03', 11))).map(x => x.service), ['s2'], 'la o oră după început încă nu');
  assert.deepEqual(pulseDue(null, null), []);
});

test('ordinea și puls: copiile regulilor sunt la fel peste tot; pagina de calculator nu ține nume', () => {
  const core = rd('../public/puls-core.js');
  assert.equal(rd('../../web/core/puls-core.js'), core, 'cp apps/local-hub/public/puls-core.js apps/web/core/puls-core.js');
  assert.equal(rd('../../../supabase/functions/_shared/puls-core.js'), core, 'cp apps/local-hub/public/puls-core.js supabase/functions/_shared/puls-core.js');
  const rules = rd('../src/plan.js');
  assert.equal(rd('../../web/core/plan.js'), rules); assert.equal(rd('../../../supabase/functions/_shared/plan.js'), rules);
  const js = rd('../public/ordinea.js');
  for (const k of [...js.matchAll(/op: '(\w+)'/g)].map(m => m[1])) assert.match(rules, new RegExp(`case '${k}'`), 'operația ' + k + ' există în reguli');
  assert.doesNotMatch(js, /localStorage|fetch\(/, 'pagina doar desenează și trimite operații');
});
