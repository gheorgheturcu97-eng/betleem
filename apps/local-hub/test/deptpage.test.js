import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, mayDo, deptPage } from '../src/plan.js';

const day = n => new Date(Date.now() + n * 864e5).toISOString();
const setup = () => { const p = defaultPlan(); p.departments = [{ id: 'dm', name: 'Media', color: '#000000', positions: [{ id: 'cam', name: 'Cameră', needed: 1 }, { id: 'sun', name: 'Sunet', needed: 1 }], purpose: 'Slujba se vede și se aude' }, { id: 'dl', name: 'Laudă', color: '#000000', positions: [{ id: 'voc', name: 'Voce', needed: 1 }] }];
  p.volunteers = [{ id: 'v1', name: 'Andrei Test', positions: ['cam'] }, { id: 'v2', name: 'Maria Probă', positions: ['sun', 'cam'] }];
  p.services = [{ id: 's1', title: 'Duminică', date: day(3), assignments: { 'cam#0': { volunteer: 'v1', status: 'confirmed' }, 'sun#0': { volunteer: 'v2' } }, items: [] },
    { id: 's2', title: 'Duminică', date: day(10), assignments: {}, items: [] }, { id: 's0', title: 'Trecut', date: day(-4), assignments: {}, items: [] }];
  p.tasks = [{ id: 't1', text: 'Cablu nou', dept: 'dm', due: day(-2).slice(0, 10), done: false }, { id: 't2', text: 'Inventar', dept: 'dm', done: false }, { id: 't3', text: 'Altul', dept: 'dl', done: false }];
  p.meetings = [{ id: 'm1', title: 'Media', date: day(-7), dept: 'dm', agenda: [], decisions: [{ id: 'x', text: 'Cumpărăm un trepied' }, { id: 'y', text: 'Gata', closed: true }] }];
  p.goals = [{ id: 'g1', text: '3 operatori noi', dept: 'dm', target: 3, done: 1 }]; return p; };

test('🏠 pagina departamentului: ce are liderul de făcut, în ordine', () => {
  const p = setup(), x = deptPage(p, 'dm');
  assert.equal(x.purpose, 'Slujba se vede și se aude'); assert.equal(x.team, 2);
  assert.deepEqual(x.services.map(s => s.id), ['s1', 's2'], 'doar ce urmează, în 3 săptămâni');
  assert.deepEqual(x.services[0].empty, []); assert.equal(x.services[0].wait, 1); assert.deepEqual(x.services[1].empty, ['Cameră', 'Sunet']);
  assert.deepEqual(x.tasks.late, ['t1']); assert.deepEqual(x.tasks.open, ['t1', 't2']);
  assert.deepEqual(x.decisions.map(d => d.text), ['Cumpărăm un trepied']); assert.equal(x.goals.length, 1);
  assert.deepEqual(x.noBackup, ['Sunet']); assert.equal(x.sheet.done, false);
  assert.equal(deptPage(p, 'nu-e'), null);
});

test('📎 fișiere la sarcină: link sau fișier pe calculator, păstrate la salvare, nu trec pe sarcina repetată', () => {
  const p = setup();
  assert.equal(applyPlanOp(p, { op: 'taskFile', id: 't2', file: { url: 'https://exemplu.ro/lista' } }), null);
  assert.equal(applyPlanOp(p, { op: 'taskFile', id: 't2', file: { stored: 'factura.pdf', name: 'factura.pdf', size: 10 } }), null);
  assert.equal(applyPlanOp(p, { op: 'taskFile', id: 't2', file: { url: 'javascript:alert(1)' } }), 'Doar linkuri http(s)');
  assert.equal(applyPlanOp(p, { op: 'taskFile', id: 't2', file: { stored: '../x' } }), 'Fișier lipsă');
  const t = p.tasks.find(x => x.id === 't2'); assert.equal(t.files.length, 2);
  applyPlanOp(p, { op: 'saveTask', task: { id: 't2', text: 'Inventar', dept: 'dm', files: [] } }); assert.equal(p.tasks.find(x => x.id === 't2').files.length, 2, 'saveTask nu le atinge');
  applyPlanOp(p, { op: 'saveTask', task: { id: 't2', text: 'Inventar', dept: 'dm', repeat: 'week', due: '2027-01-04', done: true } });
  assert.equal(p.tasks.filter(x => x.text === 'Inventar').length, 2); assert.equal(p.tasks.find(x => x.text === 'Inventar' && !x.done).files, undefined);
  const fid = p.tasks.find(x => x.id === 't2').files[0].id; applyPlanOp(p, { op: 'taskFile', id: 't2', remove: fid }); assert.equal(p.tasks.find(x => x.id === 't2').files.length, 1);
});

test('📎 cine are voie la fișierele sarcinii: liderul departamentului', () => {
  const p = setup();
  assert.equal(mayDo({ role: 'leader', leads: ['Media'] }, { op: 'taskFile', id: 't1', file: { url: 'https://a.ro' } }, p), '');
  assert.match(mayDo({ role: 'leader', leads: ['Laudă'] }, { op: 'taskFile', id: 't1', file: { url: 'https://a.ro' } }, p), /liderul lui/);
  assert.notEqual(mayDo({ role: 'member', person: 'v1' }, { op: 'taskFile', id: 't1' }, p), '');
});
