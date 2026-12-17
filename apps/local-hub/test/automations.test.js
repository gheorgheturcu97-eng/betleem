import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, applyLogged, automationProposals, mayDo, AUTOMATIONS } from '../src/plan.js';

const NOW = +new Date('2026-12-17T10:00:00');
const setup = () => { const p = defaultPlan(); p.volunteers = [{ id: 'v1', name: 'Andrei Test', positions: [] }, { id: 'v2', name: 'Maria Probă', positions: [] }];
  p.services = [{ id: 's1', title: 'Duminică', date: '2026-12-19T10:00:00', items: [], assignments: { a: { volunteer: 'v1', status: 'pending' }, b: { volunteer: 'v2', status: 'confirmed' } } },
    { id: 's0', title: 'Repetiție', date: '2026-12-16T18:00:00', items: [], assignments: { a: { volunteer: 'v1', status: 'confirmed' }, b: { volunteer: 'v2', status: 'declined' } } }];
  p.meetings = [{ id: 'm1', title: 'Lideri', date: '2026-12-15', dept: '', decisions: [{ id: 'd1', text: 'Cumpărăm un microfon nou' }, { id: 'd2', text: 'Gata', closed: true }] }];
  return p; };

test('⚡ toate automatizările sunt oprite din fabrică: nicio propunere', () => {
  assert.deepEqual(automationProposals(setup(), NOW), []);
  assert.equal(AUTOMATIONS.length, 3); for (const a of AUTOMATIONS) assert.ok(a.when.length > 30, 'fiecare spune ce face și când');
});

test('⚡ pornite: reminder (doar cine n-a confirmat), mulțumire (fără cine a refuzat), decizie → sarcină', () => {
  const p = setup(); for (const id of ['reminder', 'thanks', 'decisions']) assert.equal(applyPlanOp(p, { op: 'setAutomation', id, on: true }), null);
  const P = automationProposals(p, NOW), by = k => P.find(x => x.key === k);
  assert.deepEqual(by('reminder:s1').people, ['v1']);
  assert.deepEqual(by('thanks:s0').people, ['v1']);
  assert.equal(by('decision:m1:d1').op.task.text, 'Cumpărăm un microfon nou');
  assert.equal(P.some(x => x.key === 'decision:m1:d2'), false, 'decizia închisă nu');
  assert.equal(applyPlanOp(p, { op: 'setAutomation', id: 'altceva', on: true }), 'Nu știu automatizarea asta');
});

test('⚡ o propunere hotărâtă nu mai vine înapoi și nu se poate aproba de două ori; aprobarea apare în jurnal', () => {
  const p = setup(); applyPlanOp(p, { op: 'setAutomation', id: 'decisions', on: true });
  const pr = automationProposals(p, NOW)[0];
  assert.equal(applyLogged(p, { ...pr.op, auto: 'decisions' }, { kind: 'auto', name: 'Deciziile întâlnirii devin sarcini (aprobat de Lider)' }), null);
  assert.equal(applyPlanOp(p, { op: 'autoDone', key: pr.key }), null);
  assert.equal(applyPlanOp(p, { op: 'autoDone', key: pr.key }), 'Propunerea a fost deja hotărâtă.');
  assert.deepEqual(automationProposals(p, NOW), []);
  assert.equal(p.log.at(-1).who.kind, 'auto');
  const q = setup(); applyPlanOp(q, { op: 'saveTask', task: { text: 'cumparam un microfon nou', meeting: 'm1' } }); applyPlanOp(q, { op: 'setAutomation', id: 'decisions', on: true });
  assert.deepEqual(automationProposals(q, NOW), [], 'decizia care are deja sarcină nu mai e propusă');
});

test('⚡ doar un lider al întregii biserici pornește automatizările', () => {
  const p = setup(); p.departments = [{ id: 'dm', name: 'Media', color: '#000000', positions: [] }];
  assert.match(mayDo({ role: 'leader', leads: ['Media'] }, { op: 'setAutomation', id: 'thanks', on: true }, p), /întregii biserici/);
  assert.equal(mayDo({ role: 'leader', leads: [] }, { op: 'setAutomation', id: 'thanks', on: true }, p), '');
  assert.match(mayDo({ role: 'member' }, { op: 'setAutomation', id: 'thanks', on: true }, p), /Doar liderii/);
});
