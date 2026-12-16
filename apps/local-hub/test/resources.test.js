import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, mayDo, deptStats } from '../src/plan.js';

// invented names only
const media = p => p.departments.find(d => d.name === 'Media');

test('📚 resursele departamentului: dat unui om, bifat „parcurs”; voluntarul doar pe al lui; liderul doar departamentul lui', () => {
  const p = defaultPlan(), d = media(p), music = p.departments.find(x => x.name === 'Închinare');
  assert.equal(applyPlanOp(p, { op: 'saveResource', resource: { title: 'Cum pornești mixerul', kind: 'procedura', dept: d.id, url: 'https://exemplu.ro/mixer', given: [{ person: 'v1' }] } }), null);
  const r = p.resources[0];
  assert.equal(r.kind, 'procedura'); assert.equal(r.url, 'https://exemplu.ro/mixer');
  applyPlanOp(p, { op: 'saveResource', resource: { title: 'Rău', url: 'javascript:alert(1)' } });
  assert.equal(p.resources[1].url, undefined, 'doar linkuri http(s)');
  assert.equal(mayDo({ role: 'member', person: 'v1' }, { op: 'resourceDone', id: r.id, person: 'v1' }, p), '');
  assert.ok(mayDo({ role: 'member', person: 'v2' }, { op: 'resourceDone', id: r.id, person: 'v1' }, p));
  assert.equal(applyPlanOp(p, { op: 'resourceDone', id: r.id, person: 'v1' }), null);
  assert.equal(p.resources[0].given[0].done, true);
  assert.match(applyPlanOp(p, { op: 'resourceDone', id: r.id, person: 'v9' }), /nu i-a fost dat/);
  assert.equal(mayDo({ role: 'leader', leads: ['Media'] }, { op: 'saveResource', resource: { ...r, title: 'x' } }, p), '');
  assert.match(mayDo({ role: 'leader', leads: ['Închinare'] }, { op: 'deleteResource', id: r.id }, p), /liderul lui/);
  assert.equal(mayDo({ role: 'leader', leads: ['Închinare'] }, { op: 'saveResource', resource: { title: 'Acorduri', dept: music.id } }, p), '');
});

test('📊 statisticile: doar din date, pe departament, fără scor pe om', () => {
  const p = defaultPlan(), d = media(p), [p1, p2] = d.positions;
  p.volunteers = [{ id: 'v1', name: 'Test Unu', positions: [p1.id] }, { id: 'v2', name: 'Test Doi', positions: [p1.id, p2.id] }];
  applyPlanOp(p, { op: 'addService', title: 'Duminică', date: '2026-11-29T10:00:00' });
  applyPlanOp(p, { op: 'addService', title: 'Duminică', date: '2026-12-06T10:00:00' });
  const [s1, s2] = p.services;
  applyPlanOp(p, { op: 'assign', id: s1.id, position: p1.id, slot: 0, volunteer: 'v1', status: 'confirmed' });
  applyPlanOp(p, { op: 'assign', id: s2.id, position: p1.id, slot: 0, volunteer: 'v1', status: 'confirmed' });
  applyPlanOp(p, { op: 'assign', id: s2.id, position: p2.id, slot: 0, volunteer: 'v2', status: 'pending' });
  applyPlanOp(p, { op: 'saveTask', task: { text: 'Cabluri', dept: d.id, done: true } });
  const st = deptStats(p, '2026-12-01', '2099-12-31').find(x => x.id === d.id);
  assert.equal(st.services, 1); assert.equal(st.filled, 2); assert.equal(st.confirmed, 1); assert.equal(st.people, 2);
  assert.equal(st.newPeople, 1, 'v2 a slujit prima dată în decembrie, v1 din noiembrie');
  assert.equal(st.tasksDone, 1);
  assert.ok(st.noBackup.includes(p2.name), 'un singur om poate sta pe al doilea post');
  assert.ok(!('scores' in st) && !Object.values(st).some(v => Array.isArray(v) && v.some(x => /Test/.test(x))), 'fără nume de oameni');
});
