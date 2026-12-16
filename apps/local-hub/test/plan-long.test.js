// 🌊 the plan over several years (the 2026–2030 shape of the pastor's document): same import, richer document
import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPlanOp, defaultPlan } from '../src/plan.js';

const doc = () => ({
  biserica: { nume: 'Biserica Exemplu din Peștera', serviciu: { zi: 'duminică', ora: '17:00' }, jurnal_online: 'https://exemplu.test', viziune: 'O viziune', misiune: 'O misiune', valori: ['Rugăciunea', 'Cuvântul'] },
  etape: [{ id: 'K', nume: 'Consolidare', descriere: 'x', culoare: '#27AE60' }, { id: 'T', nume: 'Trimitere', descriere: 'y', culoare: '#C9A227' }],
  plan_multianual: { nume: 'Planul 2000–2002', imagine: 'Râul', verset: 'Ezechiel 47:9', ani: [
    { id: 'AN1', start: '2000-09-01', sfarsit: '2001-08-31', tema: 'Prima', apa: 'glezne', verset: 'Psalmul 51:12', etape: ['K'], status: 'realizat' },
    { id: 'AN2', start: '2001-09-01', sfarsit: '2099-08-31', tema: 'A doua', apa: 'genunchi', verset: 'Neemia 2:18', etape: ['T'], status: 'in_curs' }] },
  perioade: [{ id: 'AN1-P1', an: 'AN1', nume: 'Unu', start: '2000-09-01', sfarsit: '2001-08-31', status: 'realizat' }, { id: 'AN2-P1', an: 'AN2', nume: 'Doi', start: '2001-09-01', sfarsit: '2099-08-31', status: 'in_curs' }],
  obiective: [{ id: 'OBJ-1.1', perioada: 'AN1-P1', titlu: 'Primul', indicator: 'câți', tinta: null, status: 'realizat' }, { id: 'OBJ-2.1', perioada: 'AN2-P1', titlu: 'Al doilea', indicator: 'câte', tinta: 1, status: 'propunere' }],
  activitati: [{ id: 'ACT-1.01', perioada: 'AN1-P1', data: '2000-10-11', titlu: 'Lansare', obiectiv: 'OBJ-1.1', status: 'realizat' }, { id: 'ACT-2.01', perioada: 'AN2-P1', data: '2001-09', titlu: 'Duminica viziunii', obiectiv: null, status: 'propunere' }],
  momente_anuale: [{ luna: 9, titlu: 'Duminica viziunii' }, { luna: 99, titlu: 'În afara anului' }],
  indicatori: [{ id: 'IND-01', titlu: 'Botezați', sursa: 'Registrul', an: 'toti', tinta: null }],
  resurse: [{ id: 'RES-01', titlu: 'Jurnalul online', unde: 'https://exemplu.test', status: 'realizat' }],
  decizii_deschise: ['Stabilim țintele'],
});

test('🌊 the plan over several years comes in with its years, and the year we are in gives the theme', () => {
  const plan = defaultPlan(); assert.ok(!applyPlanOp(plan, { op: 'importYear', data: doc() }));
  const Y = plan.year;
  assert.equal(Y.church, 'Biserica Exemplu', 'the name comes from the church object, without the village');
  assert.equal(Y.vision, 'O viziune'); assert.equal(Y.service.time, '17:00'); assert.deepEqual(Y.values, ['Rugăciunea', 'Cuvântul']);
  assert.equal(Y.years.length, 2); assert.equal(Y.long.now, 'AN2'); assert.equal(Y.theme, 'A doua'); assert.equal(Y.year, '2001–2099');
  assert.deepEqual(Y.periods.map(p => [p.id, p.year, p.stages[0]]), [['AN1-P1', 'AN1', 'K'], ['AN2-P1', 'AN2', 'T']], 'a period takes the stages of its year');
  assert.equal(Y.indicators[0].target, null); assert.equal(Y.resources[0].status, 'realizat'); assert.deepEqual(Y.moments.map(m => m.month), [9, 12]);
  assert.deepEqual(Y.questions, ['Stabilim țintele']); assert.equal(Y.decisions, true);
  assert.equal(plan.goals.find(g => g.code === 'OBJ-2.1').target, 1); assert.equal(plan.tasks.find(t => t.code === 'ACT-1.01').done, true);
  applyPlanOp(plan, { op: 'importYear', data: doc() });
  assert.equal(plan.goals.length, 2); assert.equal(plan.tasks.filter(t => t.code).length, 2, 'a second import updates, it does not double');
});

test('📅 the first shape of the document (one year, flat) still comes in', () => {
  const plan = defaultPlan();
  applyPlanOp(plan, { op: 'importYear', data: { biserica: 'Biserica Exemplu Peștera', an: '2026-2027', tema: 'Tema', viziune: 'V', perioade: [{ id: 'P1', nume: 'Unu', start: '2026-09-01', sfarsit: '2027-01-31', etape: ['K'] }], obiective: [], intrebari_deschise: ['Ce?'] } });
  assert.equal(plan.year.church, 'Biserica Exemplu'); assert.equal(plan.year.year, '2026-2027'); assert.equal(plan.year.theme, 'Tema'); assert.equal(plan.year.long, null);
  assert.deepEqual(plan.year.periods[0].stages, ['K']); assert.equal(plan.year.decisions, false);
});
