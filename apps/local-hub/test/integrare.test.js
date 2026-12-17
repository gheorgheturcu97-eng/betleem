import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, mayDo, deptStats, pathInfo, churchProfile } from '../src/plan.js';
import { whatISee } from '../public/analyze-core.js';

const setup = () => { const p = defaultPlan(); p.departments = [{ id: 'dm', name: 'Media', color: '#000000', positions: [{ id: 'cam', name: 'Cameră', needed: 1 }] }, { id: 'dl', name: 'Laudă', color: '#000000', positions: [] }];
  p.volunteers = [{ id: 'v1', name: 'Andrei Test', positions: ['cam'] }, { id: 'v2', name: 'Maria Probă', positions: [] }];
  p.resources = [{ id: 'r1', dept: 'dm', title: 'Cum pornești camera', kind: 'tutorial', given: [] }, { id: 'r2', dept: 'dl', title: 'Altceva', kind: 'doc', given: [] }]; return p; };

test('🌱 parcursul pornește din șablonul de integrare, cu mentor și cu materialele departamentului', () => {
  const p = setup(), o = { op: 'startPath', path: { dept: 'dm', person: 'v2', mentor: 'v1', give: true } };
  assert.equal(applyPlanOp(p, o), null); const q = p.paths[0];
  assert.equal(q.state, 'activ'); assert.equal(q.mentor, 'v1'); assert.equal(q.template, 'start-integrare'); assert.equal(q.steps.length, 7);
  assert.deepEqual(p.resources[0].given, [{ person: 'v2' }]); assert.deepEqual(p.resources[1].given, [], 'doar materialele departamentului lui');
  assert.equal(applyPlanOp(p, { op: 'startPath', path: { dept: 'dm', person: 'v2' } }), 'Omul are deja un parcurs în departamentul acesta');
  assert.equal(applyPlanOp(p, { op: 'startPath', path: { dept: 'dm', person: 'nimeni' } }), 'Alege omul');
  assert.equal(applyPlanOp(p, { op: 'startPath', path: { dept: 'dl', person: 'v2', mentor: 'v2' } }), null); assert.equal(p.paths[1].mentor, undefined, 'nu-și e singur mentor');
});

test('🌱 pașii se bifează, liderul spune „e integrat”, cifrele intră în statistici', () => {
  const p = setup(); applyPlanOp(p, { op: 'startPath', path: { dept: 'dm', person: 'v2', start: '2026-01-05' } }); const q = p.paths[0];
  applyPlanOp(p, { op: 'pathStep', id: q.id, i: 0 }); applyPlanOp(p, { op: 'pathStep', id: q.id, i: 1 }); applyPlanOp(p, { op: 'pathStep', id: q.id, i: 1, done: false });
  assert.equal(pathInfo(p, q).done, 1); assert.equal(pathInfo(p, q).total, 7);
  assert.equal(applyPlanOp(p, { op: 'pathStep', id: q.id, i: 99 }), 'Pasul nu există');
  const today = new Date().toISOString().slice(0, 10);
  let st = deptStats(p, '2026-01-01', today).find(x => x.id === 'dm'); assert.equal(st.training, 1); assert.equal(st.integrated, 0);
  applyPlanOp(p, { op: 'pathEnd', id: q.id, state: 'integrat', by: 'Liderul Test' });
  assert.equal(q.state, 'integrat'); assert.equal(q.end, today); assert.equal(q.by, 'Liderul Test');
  st = deptStats(p, today, today).find(x => x.id === 'dm'); assert.equal(st.integrated, 1); assert.equal(st.training, 0);
  applyPlanOp(p, { op: 'pathEnd', id: q.id, state: 'activ' }); assert.equal(q.end, undefined);
  applyPlanOp(p, { op: 'savePath', path: { id: q.id, mentor: 'v1', note: 'vine la repetiții' } }); assert.equal(q.mentor, 'v1'); assert.equal(q.note, 'vine la repetiții');
});

test('🌱 cine are voie: liderul departamentului; un voluntar nu', () => {
  const p = setup(); applyPlanOp(p, { op: 'startPath', path: { dept: 'dm', person: 'v2' } }); const q = p.paths[0];
  const media = { role: 'leader', leads: ['Media'] }, lauda = { role: 'leader', leads: ['Laudă'] };
  assert.equal(mayDo(media, { op: 'pathStep', id: q.id, i: 0 }, p), '');
  assert.match(mayDo(lauda, { op: 'pathStep', id: q.id, i: 0 }, p), /liderul lui/);
  assert.match(mayDo(lauda, { op: 'startPath', path: { dept: 'dm', person: 'v1' } }, p), /liderul lui/);
  assert.notEqual(mayDo({ role: 'member', person: 'v2' }, { op: 'pathStep', id: q.id, i: 0 }, p), '');
  assert.equal(churchProfile(p).modules.integrare, true);
});

test('🌱 un om scos din echipă își ia și parcursul; „Ce văd” spune când un parcurs stă pe loc, fără nume', () => {
  const p = setup(); applyPlanOp(p, { op: 'startPath', path: { dept: 'dm', person: 'v2', mentor: 'v1', start: '2027-01-01' } });
  const W = whatISee(p, [], Date.parse('2027-03-01T12:00:00Z')).filter(w => /formare/.test(w.text));
  assert.equal(W.length, 1); assert.match(W[0].text, /Un om în formare în Media stă pe loc/); assert.doesNotMatch(W[0].text + W[0].why, /Maria|Andrei/);
  assert.equal(whatISee(p, [], Date.parse('2027-01-10T12:00:00Z')).filter(w => /formare/.test(w.text)).length, 0);
  applyPlanOp(p, { op: 'deleteVolunteer', id: 'v1' }); assert.equal(p.paths[0].mentor, undefined);
  applyPlanOp(p, { op: 'deleteVolunteer', id: 'v2' }); assert.equal(p.paths.length, 0);
});
