// 🎯 SMART and SWOT over the plan: rules only, every sentence counted from what is written
import test from 'node:test';
import assert from 'node:assert/strict';
import { smartCheck, pace, planFacts, swotDraft } from '../public/analyze-core.js';
import { applyPlanOp, defaultPlan, mayDo } from '../src/plan.js';

test('🎯 SMART: a goal with a number, an activity with an owner, a period and a deadline passes all five', () => {
  const year = { periods: [{ id: 'P1', start: '2026-09-01', end: '2027-01-31' }], stages: [] };
  const g = { id: 'g1', text: 'Să vizităm 30 de familii din sat', target: 30, done: 10, unit: 'familii', period: 'P1' };
  const full = smartCheck(g, { tasks: [{ goal: 'g1', who: 'v1' }], year }); assert.equal(full.score, 5);
  const thin = smartCheck({ id: 'g2', text: 'Mai bine', target: null }, { tasks: [], year });
  assert.deepEqual(thin.letters.filter(x => !x.ok).map(x => x.k), ['S', 'M', 'A', 'R', 'T']);
  assert.equal(pace(g, year, +new Date('2026-11-15')).state, 'behind'); assert.equal(pace({ target: null }, year).state, 'unknown');
});

test('🧭 SWOT: the draft speaks only from counts; the leaders\' lists are saved by a leader', () => {
  const plan = defaultPlan(); applyPlanOp(plan, { op: 'saveGoal', goal: { text: 'Un obiectiv fără cifră aici', target: null } });
  const d = swotDraft(planFacts(plan).f); assert.ok(d.w.some(x => /țintă în cifre/.test(x))); assert.deepEqual(d.o, [], 'opportunities are for people to write');
  assert.ok(!applyPlanOp(plan, { op: 'saveSwot', swot: { s: [{ text: 'Echipă unită' }], w: [{ text: '' }], o: [{ text: 'Satul vecin', src: 'ai' }, { text: 'x', src: 'altceva' }] } }));
  assert.equal(plan.swot.s[0].text, 'Echipă unită'); assert.equal(plan.swot.w.length, 0); assert.deepEqual(plan.swot.o.map(x => x.src), ['ai', '']);
  applyPlanOp(plan, { op: 'saveGoal', goal: { ...plan.goals[0], owner: 'v1', due: '2027-01-31' } }); assert.equal(plan.goals[0].due, '2027-01-31'); assert.equal(plan.goals[0].owner, 'v1');
  assert.equal(mayDo({ role: 'leader', leads: [] }, { op: 'saveSwot' }, plan), ''); assert.match(mayDo({ role: 'member' }, { op: 'saveSwot' }, plan), /./);
});
