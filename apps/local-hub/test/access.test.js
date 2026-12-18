import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPlanOp, applyLogged, undoLogged, mayDo, stepOf, accessOf } from '../src/plan.js';

const base = () => {
  const p = { services: [{ id: 's1', date: '2027-01-03', title: 'Duminică', items: [], assignments: {} }], volunteers: [], departments: [] };
  applyPlanOp(p, { op: 'saveDepartment', department: { id: 'dW', name: 'Închinare', positions: [{ id: 'pV', name: 'Vocal' }] } });
  applyPlanOp(p, { op: 'saveDepartment', department: { id: 'dM', name: 'Media', positions: [{ id: 'pS', name: 'Sunet' }] } });
  for (const [id, positions, leader] of [['a', ['pV'], false], ['b', [], false], ['c', ['pS'], true]]) applyPlanOp(p, { op: 'saveVolunteer', volunteer: { id, name: 'Om ' + id, positions, leader } });
  return p;
};
const coord = { role: 'coordinator' }, worship = { role: 'leader', leads: ['Închinare'], person: 'c' }, vol = id => ({ role: 'member', person: id });

test('🔑 B7: accesul dat unui om (cântări și program, echipa), cine îl poate da și cine nu', () => {
  const p = base();
  assert.match(mayDo(vol('a'), { op: 'setItems', id: 's1', items: [] }, p), /liderii/);                       // nothing given yet
  assert.equal(mayDo(worship, { op: 'grantAccess', person: 'a', zone: 'program', dept: 'dW' }, p), '');      // the worship leader, in his department
  assert.match(mayDo(worship, { op: 'grantAccess', person: 'a', zone: 'echipa', dept: 'dM' }, p), /departamentul tău/);
  assert.match(mayDo(worship, { op: 'grantAccess', person: 'a', zone: 'oameni' }, p), /coordonator/);         // the people list: only a coordinator
  assert.match(mayDo(vol('b'), { op: 'grantAccess', person: 'a', zone: 'program', dept: 'dW' }, p), /coordonatorii/);
  assert.equal(mayDo(coord, { op: 'grantAccess', person: 'b', zone: 'oameni' }, p), '');

  const op = { op: 'grantAccess', person: 'a', zone: 'program', dept: 'dW', by: 'Lider' };
  assert.equal(applyLogged(p, op), null); const entry = p.log.at(-1);
  assert.deepEqual(accessOf(p, 'a').map(x => [x.zone, x.dept]), [['program', 'dW']]);
  assert.equal(mayDo(vol('a'), { op: 'setItems', id: 's1', items: [] }, p), '');                              // now he picks the songs and builds the program
  assert.match(mayDo(vol('a'), { op: 'deleteService', id: 's1' }, p), /liderii/);                        // but does not delete it
  assert.match(mayDo(vol('a'), { op: 'assign', id: 's1', position: 'pV', slot: 0, volunteer: 'a' }, p), /liderii/);

  applyPlanOp(p, { op: 'grantAccess', person: 'a', zone: 'echipa', dept: 'dW' });
  assert.equal(mayDo(vol('a'), { op: 'assign', id: 's1', position: 'pV', slot: 0, volunteer: 'a' }, p), '');  // his department's team
  assert.match(mayDo(vol('a'), { op: 'assign', id: 's1', position: 'pS', slot: 0, volunteer: 'a' }, p), /liderii/);   // not another one

  applyPlanOp(p, { op: 'saveVolunteer', volunteer: { id: 'a', name: 'Om a', positions: ['pV'] } });           // the person's card does not wipe or give access
  assert.equal(accessOf(p, 'a').length, 2);
  applyPlanOp(p, { op: 'saveVolunteer', volunteer: { id: 'b', name: 'Om b', positions: [], access: [{ zone: 'oameni', dept: '' }] } });
  assert.equal(accessOf(p, 'b').length, 0);

  assert.equal(entry.undo[0].op, 'dropAccess'); assert.equal(undoLogged(p, entry.id, { name: 'Lider' }), null);   // „Anulează”
  assert.deepEqual(accessOf(p, 'a').map(x => x.zone), ['echipa']);
  assert.match(applyPlanOp(p, { op: 'grantAccess', person: 'zz', zone: 'program' }), /Voluntari/);
  assert.match(applyPlanOp(p, { op: 'grantAccess', person: 'a', zone: 'tot' }), /necunoscută/);
  applyPlanOp(p, { op: 'deleteVolunteer', id: 'a' }); assert.equal(accessOf(p, 'a').length, 0);
});

test('🪜 B7: treptele oamenilor din echipe: lider, voluntar, nimic', () => {
  const p = base(); p.groups = [{ id: 'g', name: 'G', leader: 'b', helper: '', over: '', members: [], meets: [] }];
  assert.equal(stepOf(p, p.volunteers.find(v => v.id === 'a')), 'voluntar');
  assert.equal(stepOf(p, p.volunteers.find(v => v.id === 'b')), 'lider');      // leads a group
  assert.equal(stepOf(p, p.volunteers.find(v => v.id === 'c')), 'lider');      // marked leader
  p.groups = []; assert.equal(stepOf(p, p.volunteers.find(v => v.id === 'b')), '');
});

test('👥 B7: în grup pot fi și oamenii care nu slujesc (doar id-ul lor), iar „Șterge de tot” îi scoate de peste tot', () => {
  const p = base();
  assert.ok(!applyPlanOp(p, { op: 'saveGroup', group: { name: 'G', leader: 'c', members: ['a', 'c:abc-1', 'c:../x', 'nimeni'] } }));
  const g = p.groups[0]; assert.deepEqual(g.members, ['a', 'c:abc-1']);                                      // a team member and one from the list; nothing made up
  assert.ok(!applyPlanOp(p, { op: 'groupMeet', id: g.id, date: '2027-01-05', present: ['a', 'c:abc-1'] }));
  assert.deepEqual(g.meets[0].present, ['a', 'c:abc-1']);
  assert.match(mayDo(worship, { op: 'forgetPerson', id: 'c:abc-1' }, p), /coordonator/);
  assert.ok(!applyPlanOp(p, { op: 'forgetPerson', id: 'c:abc-1' }));
  assert.deepEqual(g.members, ['a']); assert.deepEqual(g.meets[0].present, ['a']);
  assert.ok(!JSON.stringify(p).includes('abc-1'));
});
