import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, deptPage } from '../src/plan.js';
import { stagesOf, discipleRoute, leadGaps, whatISee } from '../public/analyze-core.js';

const setup = () => { const p = defaultPlan(); p.departments = [{ id: 'dm', name: 'Media', color: '#000000', positions: [{ id: 'cam', name: 'Cameră', needed: 1 }] }];
  p.volunteers = [{ id: 'v1', name: 'Andrei Test', positions: ['cam'] }, { id: 'v2', name: 'Maria Probă', positions: ['cam'] }]; return p; };

test('🛤 etapele uceniciei: din planul anului, altfel din Cum lucrăm noi, altfel cele patru de început', () => {
  assert.deepEqual(stagesOf({}).map(s => s.id + ':' + s.name), ['u1:Convertit', 'u2:Integrat', 'u3:Stabilizat', 'u4:Specializat']);
  assert.deepEqual(stagesOf({ profile: { stages: ['Vizitator', 'Membru'] } }).map(s => s.name), ['Vizitator', 'Membru']);
  assert.deepEqual(stagesOf({ year: { stages: [{ id: 'E1', name: 'Evanghelizare', color: '#ff0000' }] } }).map(s => s.id), ['E1']);
});

test('🛤 drumul uceniciei planificat: obiectivele deschise și pașii lor; o etapă goală apare în „Ce văd”', () => {
  const p = setup();
  p.goals = [{ id: 'g1', text: '10 oameni noi în grupe', stages: ['u1'], dept: 'dm' }, { id: 'g2', text: 'Gata', stages: ['u2'], status: 'realizat' }];
  p.tasks = [{ id: 't1', text: 'Pas 1', goal: 'g1', done: false }, { id: 't2', text: 'Pas 2', goal: 'g1', done: true }];
  const r = discipleRoute(p); assert.deepEqual(r.map(s => [s.name, s.goals, s.tasks]), [['Convertit', 1, 1], ['Integrat', 0, 0], ['Stabilizat', 0, 0], ['Specializat', 0, 0]]);
  assert.equal(discipleRoute(p, 'altul')[0].goals, 0);
  const W = whatISee(p, []).find(w => /drumul uceniciei/.test(w.text)); assert.match(W.text, /3 etape .*„Integrat”/);
  assert.equal(whatISee({ ...p, goals: [] }, []).some(w => /drumul uceniciei/.test(w.text)), false, 'fără obiective nu cicălește');
});

test('👥 echipa de conducere: salvată la departament, păstrată de o pagină veche, rolul fără înlocuitor se vede', () => {
  const p = setup();
  applyPlanOp(p, { op: 'saveDepartment', department: { id: 'dm', name: 'Media', color: '#000000', positions: p.departments[0].positions, team: [{ role: 'Liderul departamentului', who: 'v1', trains: 'v2' }, { role: '', who: 'v2' }] } });
  assert.deepEqual(p.departments[0].team, [{ role: 'Liderul departamentului', who: 'v1', trains: 'v2' }]);
  applyPlanOp(p, { op: 'saveDepartment', department: { id: 'dm', name: 'Media', color: '#000000', positions: p.departments[0].positions } });
  assert.equal(p.departments[0].team.length, 1, 'o pagină care nu știe de echipă nu o șterge');
  assert.deepEqual(leadGaps(p), [{ dept: 'dm', deptName: 'Media', role: 'Liderul departamentului', who: 'v1' }]);
  assert.match(whatISee(p, []).find(w => /înlocuitor/.test(w.text)).text, /Rolul „Liderul departamentului” din Media nu are înlocuitor/);
  assert.equal(deptPage(p, 'dm').leaders[0].trains, 'v2');
});
