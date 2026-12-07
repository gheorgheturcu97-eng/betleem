import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeTeams } from '../src/pco-team.js';
import { defaultPlan, placesOf } from '../src/plan.js';

test('👥 Planning Center teams: people placed in Reverb, answers kept, Reverb plans untouched, no phones', () => {
  const plan = defaultPlan();
  plan.volunteers.push({ id: 'v-ana', name: 'Ana Pop', phone: '07xx', positions: [], away: [], token: 't' });
  const pc = { id: 's1', pcoId: '99', date: '2026-12-13T08:00:00Z', items: [], assignments: { old: { volunteer: 'x', status: 'pending' } } };
  const mine = { id: 's2', date: '2026-12-20T08:00:00Z', items: [], assignments: { k: { volunteer: 'v-ana', status: 'confirmed' } } };
  plan.services.push(pc, mine);
  const team = [
    { personId: 'p1', name: 'Ana  Pop', team: 'Închinare', position: 'Vocal', status: 'confirmed' },
    { personId: 'p2', name: 'Ion Rus', team: 'Inchinare', position: 'Vocal', status: 'pending' },
    { personId: 'p3', name: 'Dan Matei', team: 'Tehnic', position: 'Lumini', status: 'declined' },
  ];
  const r = mergeTeams(plan, [{ svc: pc, team }]);
  assert.equal(r.people, 2, 'Ana found by name, Ion and Dan made');
  assert.equal(r.departments, 1, 'Închinare found (no diacritics needed), Tehnic made');
  assert.equal(plan.volunteers.find(v => v.name === 'Ana Pop').pcoPersonId, 'p1');
  assert.equal(plan.volunteers.find(v => v.name === 'Ion Rus').phone, '', 'no phone from Planning Center');
  const shown = placesOf(plan, pc).filter(x => pc.assignments[x.k]).map(x => [x.p.name, plan.volunteers.find(v => v.id === pc.assignments[x.k].volunteer).name, pc.assignments[x.k].status]);
  assert.deepEqual(shown.sort(), [['Lumini', 'Dan Matei', 'declined'], ['Vocal', 'Ana Pop', 'confirmed'], ['Vocal', 'Ion Rus', 'pending']]);
  assert.ok(!pc.assignments.old, 'Planning Center is the master for its plans');
  assert.deepEqual(mine.assignments, { k: { volunteer: 'v-ana', status: 'confirmed' } }, 'a Reverb plan is not touched');
  // a second sync changes nothing new
  const r2 = mergeTeams(plan, [{ svc: pc, team }]);
  assert.equal(r2.people + r2.departments, 0);
  // the team could not be read (null): the assignments stay
  const before = JSON.stringify(pc.assignments); mergeTeams(plan, [{ svc: pc, team: null }]); assert.equal(JSON.stringify(pc.assignments), before);
});
