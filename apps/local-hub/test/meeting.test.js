import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, openDecisions, minutesText } from '../src/plan.js';

// invented names only
test('🗳 întâlnirea: departament, participanți, decizii; o pagină veche nu le șterge; deciziile deschise revin', () => {
  const p = defaultPlan(); p.meetings = []; p.tasks = [];
  applyPlanOp(p, { op: 'saveMeeting', meeting: { title: 'Lideri dec', date: '2026-12-08T17:00:00Z', people: 'Test Unu, Test Doi', decisions: [{ text: 'Cumpărăm cabluri' }, { text: 'Repetiție vineri', closed: true }] } });
  const m1 = p.meetings[0];
  assert.deepEqual(m1.people, ['Test Unu', 'Test Doi']); assert.equal(m1.decisions.length, 2);
  applyPlanOp(p, { op: 'saveMeeting', meeting: { id: m1.id, title: m1.title, date: m1.date, notes: 'x', agenda: [] } });   // older page
  assert.equal(p.meetings[0].decisions.length, 2, 'păstrate');
  applyPlanOp(p, { op: 'saveMeeting', meeting: { title: 'Lideri ian', date: '2027-01-05T17:00:00Z' } });
  const m2 = p.meetings.find(m => m.title === 'Lideri ian');
  const open = openDecisions(p, m2);
  assert.equal(open.length, 1); assert.equal(open[0].decision.text, 'Cumpărăm cabluri');
  assert.equal(applyPlanOp(p, { op: 'closeDecision', meeting: m1.id, decision: open[0].decision.id }), null);
  assert.equal(openDecisions(p, m2).length, 0);
});

test('📝 procesul-verbal: doar ce a scris liderul (agenda, decizii, sarcini cu cine și termen, notițe)', () => {
  const p = defaultPlan(); p.meetings = []; p.tasks = [];
  p.volunteers.push({ id: 'v9', name: 'Test Unu' });
  applyPlanOp(p, { op: 'saveMeeting', meeting: { title: 'Lideri', date: '2026-12-08T17:00:00Z', people: ['Test Unu'], agenda: [{ text: 'Crăciun', done: true }, { text: 'Tabăra' }], decisions: [{ text: 'Concert pe 24' }], notes: 'Ne rugăm pentru sală.' } });
  const m = p.meetings[0];
  applyPlanOp(p, { op: 'saveTask', task: { text: 'Afișe', who: 'v9', due: '2026-12-15', meeting: m.id } });
  const t = minutesText(p, m);
  assert.match(t, /Proces-verbal: Lideri/); assert.match(t, /Au participat: Test Unu/);
  assert.match(t, /✓ 1\. Crăciun/); assert.match(t, /○ 2\. Tabăra/); assert.match(t, /• Concert pe 24/);
  assert.match(t, /• Afișe · Test Unu · până pe 15\.12\.2026/); assert.match(t, /Ne rugăm pentru sală\./);
});
