// 🗳 „Deciziile care nu se pierd” (29 Dec 2026): a decision has a person and a deadline, is written on its own, and stays in
// front of the team at every meeting until it is closed. A made-up church: no real name anywhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { applyPlanOp, applyLogged, undoLogged, mayDo, defaultPlan, decisionsView, teamMeetingOn } from '../src/plan.js';
import { LEAD_OPS } from '../../web/core/leadserver.js';

const rd = f => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
const D = '2027-01-05', W = '2026-12-29';                  // two Tuesdays
const dec = (plan, id, text, extra = {}, day = D) => applyPlanOp(plan, { op: 'decision', day, item: { id, text, ...extra } });
const of = (plan, day = D) => teamMeetingOn(plan, day)?.decisions || [];

test('decizii: una scrisă singură face întâlnirea zilei, cu om, termen și rândul de pe care a plecat', () => {
  const P = defaultPlan();
  assert.equal(dec(P, 'dec-0001', 'Pornim o clasă nouă', { who: 'Om Unu', due: '2027-02-01', line: 'rand-0001' }), null);
  assert.equal(teamMeetingOn(P, D).id, 'echipa-' + D);
  assert.deepEqual(of(P), [{ id: 'dec-0001', text: 'Pornim o clasă nouă', who: 'Om Unu', due: '2027-02-01', line: 'rand-0001' }]);
  assert.equal(dec(P, 'dec-0002', '   '), 'Scrie ce s-a hotărât');
  assert.equal(applyPlanOp(P, { op: 'decision', day: '2027-02-30', item: { id: 'dec-0003', text: 'x' } }), 'Zi invalidă');
  assert.equal(applyPlanOp(P, { op: 'decision', meeting: 'nu-exista', item: { id: 'dec-0003', text: 'x' } }), 'Întâlnirea nu există');
  assert.equal(dec(P, 'dec-0004', 'Alta', { due: 'mâine', closed: true }), null);
  assert.deepEqual(of(P)[1], { id: 'dec-0004', text: 'Alta' }, 'un termen greșit nu se ține; o decizie nouă e deschisă');
});

test('decizii: doi lideri care scriu deodată nu-și șterg unul altuia munca; schimbarea ține ce nu trimiți', () => {
  const P = defaultPlan(); dec(P, 'dec-0001', 'Prima', { who: 'Om Unu' }); dec(P, 'dec-0002', 'A doua');
  assert.equal(of(P).length, 2);
  assert.equal(dec(P, 'dec-0001', undefined, { due: '2027-03-01' }), null);
  assert.deepEqual(of(P)[0], { id: 'dec-0001', text: 'Prima', who: 'Om Unu', due: '2027-03-01' });
  assert.equal(applyPlanOp(P, { op: 'decision', day: D, item: { id: 'dec-0001', who: '', due: '', task: 'sarcina-1' } }), null);
  assert.deepEqual(of(P)[0], { id: 'dec-0001', text: 'Prima', task: 'sarcina-1' }, "'' golește câmpul");
  assert.equal(applyPlanOp(P, { op: 'decision', day: D, item: { id: 'dec-0001', text: '' } }), 'Scrie ce s-a hotărât');
  assert.equal(applyPlanOp(P, { op: 'decision', day: W, item: { id: 'dec-0002', text: 'A doua, schimbată' } }), null, 'o decizie e găsită după id, oricare ar fi ziua trimisă');
  assert.equal(of(P)[1].text, 'A doua, schimbată'); assert.ok(!teamMeetingOn(P, W), 'nu se face o a doua întâlnire');
  assert.equal(applyPlanOp(P, { op: 'decision', day: D, item: { id: 'dec-0002' }, drop: true }), null); assert.equal(of(P).length, 1);
  assert.equal(applyPlanOp(P, { op: 'decision', day: D, item: { id: 'dec-0002' }, drop: true }), 'Decizia nu mai există');
});

test('decizii: o pagină veche care salvează întâlnirea nu pierde termenul, sarcina și rândul', () => {
  const P = defaultPlan(); dec(P, 'dec-0001', 'Prima', { who: 'Om Unu', due: '2027-02-01', line: 'rand-0001' });
  applyPlanOp(P, { op: 'decision', day: D, item: { id: 'dec-0001', task: 'sarcina-1' } });
  const m = teamMeetingOn(P, D);
  assert.equal(applyPlanOp(P, { op: 'saveMeeting', meeting: { id: m.id, title: m.title, date: m.date, notes: 'n', agenda: [], decisions: [{ id: 'dec-0001', text: 'Prima' }, { text: 'Scrisă în pagina veche' }] } }), null);
  const [a, b] = of(P);
  assert.deepEqual(a, { id: 'dec-0001', text: 'Prima', who: 'Om Unu', due: '2027-02-01', task: 'sarcina-1', line: 'rand-0001' });
  assert.equal(b.text, 'Scrisă în pagina veche'); assert.ok(b.id);
});

test('decizii: închisă ține ziua; redeschisă o pierde; lista din ordinea de zi pune întâi termenele trecute', () => {
  const P = defaultPlan();
  dec(P, 'dec-0001', 'Fără termen, veche', {}, '2026-12-01'); dec(P, 'dec-0002', 'Termen trecut', { due: '2026-12-20' }, '2026-12-15');
  dec(P, 'dec-0003', 'Termen departe', { due: '2027-03-01' }, W); dec(P, 'dec-0004', 'Termen aproape', { due: '2027-01-10' }, W);
  dec(P, 'dec-0005', 'De la o întâlnire viitoare', {}, '2027-01-12');
  let V = decisionsView(P, D);
  assert.deepEqual(V.open.map(x => x.id), ['dec-0002', 'dec-0004', 'dec-0003', 'dec-0001'], 'trecute, apoi cu termen (cel mai aproape), apoi fără; cele viitoare nu apar');
  assert.equal(V.late, 1); assert.equal(V.open[0].late, true); assert.equal(V.closed, 0); assert.equal(V.open[0].title, 'Întâlnirea de echipă');
  const m = teamMeetingOn(P, '2026-12-15');
  assert.equal(applyPlanOp(P, { op: 'closeDecision', meeting: m.id, decision: 'dec-0002', day: D }), null);
  assert.deepEqual(m.decisions[0], { id: 'dec-0002', text: 'Termen trecut', due: '2026-12-20', closed: true, closedAt: D });
  V = decisionsView(P, D); assert.equal(V.open.length, 3); assert.equal(V.late, 0); assert.equal(V.closed, 1);
  assert.equal(decisionsView(P, '2027-03-01').closed, 0, 'după 5 săptămâni nu se mai numără');
  assert.equal(applyPlanOp(P, { op: 'decision', meeting: m.id, item: { id: 'dec-0002', text: 'Termen trecut, rescrisă' } }), null);
  assert.equal(m.decisions[0].closed, true, 'o schimbare nu redeschide'); assert.equal(m.decisions[0].closedAt, D);
  assert.equal(applyPlanOp(P, { op: 'closeDecision', meeting: m.id, decision: 'dec-0002', open: true }), null);
  assert.deepEqual(m.decisions[0], { id: 'dec-0002', text: 'Termen trecut, rescrisă', due: '2026-12-20' });
});

test('decizii: lista arată ce s-a ales de sarcina făcută din decizie', () => {
  const P = defaultPlan(); dec(P, 'dec-0001', 'Cu sarcină', {}, W);
  assert.equal(applyPlanOp(P, { op: 'saveTask', task: { id: 'sarcina-0001', text: 'De făcut', who: '', due: '' } }), null);
  applyPlanOp(P, { op: 'decision', day: W, item: { id: 'dec-0001', task: 'sarcina-0001' } });
  assert.equal(decisionsView(P, D).open[0].taskDone, false);
  P.tasks.find(t => t.id === 'sarcina-0001').done = true;
  assert.equal(decisionsView(P, D).open[0].taskDone, true);
  applyPlanOp(P, { op: 'decision', day: W, item: { id: 'dec-0001', task: 'sarcina-stearsa' } });
  assert.equal(decisionsView(P, D).open[0].task, undefined, 'o sarcină care nu mai există nu e arătată');
});

test('decizii: se pot da înapoi din istoric; puntea le primește de pe telefon; pagina are butoanele', () => {
  const P = defaultPlan(), who = { name: 'Lider de probă' };
  dec(P, 'dec-0001', 'Prima', { who: 'Om Unu', due: '2027-02-01' });
  const m = teamMeetingOn(P, D);
  assert.equal(applyLogged(P, { op: 'decision', meeting: m.id, item: { id: 'dec-0001', text: 'Schimbată', who: '' } }, who), null);
  assert.equal(undoLogged(P, P.log.at(-1).id, who), null); assert.deepEqual(of(P)[0], { id: 'dec-0001', text: 'Prima', who: 'Om Unu', due: '2027-02-01' });
  assert.equal(applyLogged(P, { op: 'decision', meeting: m.id, item: { id: 'dec-0001' }, drop: true }, who), null); assert.equal(of(P).length, 0);
  assert.equal(undoLogged(P, P.log.at(-1).id, who), null); assert.equal(of(P)[0].text, 'Prima');
  assert.equal(applyLogged(P, { op: 'closeDecision', meeting: m.id, decision: 'dec-0001' }, who), null); assert.equal(of(P)[0].closed, true);
  assert.equal(undoLogged(P, P.log.at(-1).id, who), null); assert.equal(of(P)[0].closed, undefined);
  const o = { op: 'decision', day: D, item: { id: 'dec-0009', text: 'x' } };
  assert.equal(mayDo({ role: 'coordinator' }, o, P), ''); assert.equal(mayDo({ role: 'leader', leads: [] }, o, P), ''); assert.match(mayDo({ role: 'member', person: 'v1' }, o, P), /Doar liderii/);
  assert.ok(LEAD_OPS.includes('decision')); assert.equal(rd('../../web/core/leadserver.js'), rd('../../../supabase/functions/_shared/leadserver.js'));
  const page = rd('../public/ordinea.js');
  for (const a of ['decide', 'decClose', 'decEdit', 'decDrop', 'decTask']) { assert.ok(page.includes(`data-act="${a}"`), a + ' are buton'); assert.ok(new RegExp(`\\b${a}: `).test(page), a + ' face ceva'); }
});

test('anul pe o pagină: o celulă ține și un anunț lung (2000 de semne)', () => {
  const P = defaultPlan(), long = 'a'.repeat(1500);
  assert.equal(applyPlanOp(P, { op: 'yearCell', day: '2027-01-03', row: 'anunturi', text: long }), null);
  assert.equal(P.yearGrid['2027-01-03'].anunturi.length, 1500);
  applyPlanOp(P, { op: 'yearCell', day: '2027-01-03', row: 'anunturi', text: 'b'.repeat(2500) });
  assert.equal(P.yearGrid['2027-01-03'].anunturi.length, 2000);
});
