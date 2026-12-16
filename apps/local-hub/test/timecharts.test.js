import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp } from '../src/plan.js';
import { tasksByMonth, goalSeries, parseSwotLines, planBrief, SWOT_SYSTEM } from '../public/analyze-core.js';

test('📈 obiectivul își ține istoricul: un punct pe zi, doar când se schimbă „Am ajuns la”', () => {
  const p = defaultPlan();
  applyPlanOp(p, { op: 'saveGoal', goal: { id: 'g', text: 'Grupe noi', target: 4, done: 1 } });
  applyPlanOp(p, { op: 'saveGoal', goal: { id: 'g', text: 'Grupe noi', target: 4, done: 2 } });
  applyPlanOp(p, { op: 'saveGoal', goal: { id: 'g', text: 'Grupe noi (redenumit)', target: 4, done: 2 } });
  assert.equal(p.goals[0].hist.length, 1, 'aceeași zi: un singur punct'); assert.equal(p.goals[0].hist[0].v, 2);
  p.goals[0].hist = [{ d: '2026-10-03', v: 1 }, { d: '2026-12-01', v: 3 }];
  const S = goalSeries(p.goals[0], 4, Date.parse('2026-12-16'));
  assert.deepEqual(S.map(x => x.month), ['2026-09', '2026-10', '2026-11', '2026-12']);
  assert.deepEqual(S.map(x => x.pct), [null, 25, 25, 75]);
  assert.deepEqual(goalSeries({ text: 'fără țintă', target: null }), []);
});

test('📈 sarcinile pe luni: câte s-au încheiat și câte au început, fără oameni', () => {
  const p = { tasks: [{ done: true, doneAt: '2026-12-02T10:00:00Z', at: '2026-11-20T10:00:00Z', who: 'x' }, { done: false, at: '2026-12-05T10:00:00Z' }] };
  const M = tasksByMonth(p, 2, Date.parse('2026-12-16'));
  assert.deepEqual(M, [{ month: '2026-11', closed: 0, opened: 1 }, { month: '2026-12', closed: 1, opened: 1 }]);
});

test('🤖 SWOT de la asistent: vede doar planul fără nume; se iau doar rândurile S: W: O: T:', () => {
  const p = { year: { vision: 'O biserică vie', theme: 'Restaurarea' }, goals: [{ text: 'Grupe noi', target: 4, done: 1 }], tasks: [{ text: 'Sun pe cineva', who: 'v1', due: '2026-01-01' }], volunteers: [{ id: 'v1', name: 'Ion Test' }] };
  assert.ok(!planBrief(p).includes('Ion Test'));
  assert.match(SWOT_SYSTEM, /fără nume de oameni/);
  const r = parseSwotLines('Iată:\nS: Viziunea e clară\n- **O:** Sărbătorile aduc oameni noi\nT: Oboseala de după concert\nAlt text\nW: Puține ținte');
  assert.deepEqual(r, { s: ['Viziunea e clară'], w: ['Puține ținte'], o: ['Sărbătorile aduc oameni noi'], t: ['Oboseala de după concert'] });
});
