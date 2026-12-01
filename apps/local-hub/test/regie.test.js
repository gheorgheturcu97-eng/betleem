import { test } from 'node:test';
import assert from 'node:assert/strict';
import { schedule, dueCues, acts } from '../public/regie.js';

const M = 60000, T0 = Date.parse('2026-12-11T17:00:00');
const list = [
  { title: 'Veniți să ne-nchinăm', minutes: 5, act: 'ACT I · Dramă & musical', cues: [{ team: 'Copii', text: 'flashmob, intră din sală', before: 0 }] },
  { title: 'Poezie Josh', minutes: 4, cues: [{ team: 'Sunet', text: 'același microfon la Josh', before: 2 }] },
  { title: 'Tu-mi ești Lumina', minutes: 4, cues: [{ team: 'Copii', text: 'coboară', before: 3 }, { team: 'Lumini', text: 'cald', before: 0 }] },
  { title: 'Predica', minutes: 35, act: 'ACT II · Dialog și predică' },
];

test('🎬 acts: each with its moments and planned minutes', () => {
  assert.deepEqual(acts(list).map(a => [a.name, a.from, a.minutes]), [['ACT I · Dramă & musical', 0, 13], ['ACT II · Dialog și predică', 3, 35]]);
  assert.deepEqual(acts([{ minutes: 5 }, { minutes: 3 }]), [], 'no acts written: no headings');
});

test('🎬 regie: time left, how late against the plan, the end, the next moments with their times', () => {
  // the poem started 3 min late (17:08 instead of 17:05) and has run 5 of its 4 minutes
  const live = { item: 1, since: T0 + 8 * M, serviceStart: T0 + 2 * M };
  const s = schedule(list, live, '2026-12-11T17:00:00', T0 + 13 * M);
  assert.equal(s.left, -M); assert.equal(s.level, 3);
  assert.equal(s.late, 4 * M, '3 min late start + 1 min over');
  assert.equal(s.next[0].at, T0 + 13 * M, 'the next one starts now (this one is already over)');
  assert.equal(s.endAt, T0 + 52 * M);
  assert.equal(s.act.name, 'ACT I · Dramă & musical');
  assert.equal(schedule(list, { item: -1 }, '', T0), null);
});

test('🎬 cues: the ones of now, and the next ones when their warning time comes, only for my teams', () => {
  const live = { item: 1, since: T0 + 5 * M };
  const at = mins => dueCues(schedule(list, live, '2026-12-11T17:00:00', T0 + mins * M), ['Copii'], T0 + mins * M);
  assert.equal(at(5).length, 1); assert.equal(at(5)[0].due, false, '„coboară” is seen ahead, not yet due');
  assert.equal(at(6)[0].due, true, '3 minutes before „Tu-mi ești Lumina” (at 17:09) the children are told');
  const all = dueCues(schedule(list, live, '', T0 + 6 * M), [], T0 + 6 * M);
  assert.deepEqual(all.map(c => c.team + ':' + c.due), ['Sunet:true', 'Copii:true', 'Lumini:false']);
});

test('🎬 the cues are cleaned when saved: team, text, minutes 0–30, never more than 12', async () => {
  const { cleanItems } = await import('../src/plan.js');
  const [it] = cleanItems([{ kind: 'other', title: 'x', act: ' ACT I ', cues: [{ team: '', text: 'coboară', before: 99 }, { team: 'Copii', text: '' }, ...Array(20).fill({ team: 'Sunet', text: 'mic', before: 1 })] }]);
  assert.equal(it.act, 'ACT I');
  assert.deepEqual(it.cues[0], { team: 'Toți', text: 'coboară', before: 30 });
  assert.equal(it.cues.length, 11, 'empty ones dropped, at most 12 kept');
});
