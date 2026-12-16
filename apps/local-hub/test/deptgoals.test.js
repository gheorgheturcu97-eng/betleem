import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, mayDo, workRubrics } from '../src/plan.js';

const setup = () => { const p = defaultPlan();
  p.departments = [{ id: 'dm', name: 'Media', color: '#000000', positions: [] }, { id: 'dl', name: 'Laudă', color: '#000000', positions: [] }];
  return p; };

test('🎯 obiectiv pe departament: departamentul rămâne când pagina veche nu-l trimite; unul inexistent nu se ține', () => {
  const p = setup();
  applyPlanOp(p, { op: 'saveGoal', goal: { id: 'g1', text: 'Doi operatori noi', target: 2, dept: 'dm', work: { Scopul: 'Echipă de rezervă', Metodele: '' } } });
  assert.equal(p.goals[0].dept, 'dm'); assert.deepEqual(p.goals[0].work, { Scopul: 'Echipă de rezervă' });
  applyPlanOp(p, { op: 'saveGoal', goal: { id: 'g1', text: 'Doi operatori noi', target: 3 } });
  assert.equal(p.goals[0].dept, 'dm', 'păstrat'); assert.equal(p.goals[0].work.Scopul, 'Echipă de rezervă');
  applyPlanOp(p, { op: 'saveGoal', goal: { id: 'g1', text: 'Doi operatori noi', dept: 'nu-exista' } });
  assert.equal(p.goals[0].dept, undefined);
});

test('🔐 liderul de departament schimbă doar obiectivele lui; cele ale bisericii rămân ale tuturor liderilor', () => {
  const p = setup(); applyPlanOp(p, { op: 'saveGoal', goal: { id: 'g1', text: 'X', dept: 'dl' } });
  const media = { role: 'leader', leads: ['Media'] };
  assert.equal(mayDo(media, { op: 'saveGoal', goal: { text: 'Y', dept: 'dm' } }, p), '');
  assert.match(mayDo(media, { op: 'saveGoal', goal: { id: 'g1', text: 'X', dept: 'dl' } }, p), /Laudă/);
  assert.match(mayDo(media, { op: 'saveGoal', goal: { id: 'g1', text: 'X', dept: 'dm' } }, p), /Laudă/, 'nu-l poate muta la el');
  assert.match(mayDo(media, { op: 'deleteGoal', id: 'g1' }, p), /Laudă/);
  assert.equal(mayDo(media, { op: 'saveGoal', goal: { text: 'Al bisericii' } }, p), '');
  assert.equal(mayDo({ role: 'leader', leads: [] }, { op: 'deleteGoal', id: 'g1' }, p), '');
});

test('📋 rubricile planului de lucrare vin din șablonul bisericii, fără viziune / misiune / valori', () => {
  const p = setup(), R = workRubrics(p);
  assert.ok(R.includes('Scopul') && R.includes('Evaluarea')); assert.ok(!R.some(f => /Viziun|Valori/.test(f)));
  applyPlanOp(p, { op: 'saveTemplate', template: { id: 'start-plan', kind: 'plan', name: 'Plan', fields: ['Viziune', 'Ținta', 'Pașii'] } });
  assert.deepEqual(workRubrics(p), ['Ținta', 'Pașii']);
});
