import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, mayDo } from '../src/plan.js';

// invented names only
const media = p => p.departments.find(d => d.name === 'Media');

test('🏠 departamentul: scop, lider, responsabili, subechipe, roluri, proceduri; o pagină veche nu le șterge', () => {
  const p = defaultPlan(), d = media(p);
  assert.equal(applyPlanOp(p, { op: 'saveDepartment', department: { ...d, purpose: 'Ca toți să audă și să vadă', lead: 'Test Lider', helpers: 'Test Unu, Test Doi',
    subteams: ['Sunet', 'Video'], roles: 'Sunetistul vine la 9:00.', procedures: '1. Pornește mixerul.' } }), null);
  let x = media(p);
  assert.equal(x.purpose, 'Ca toți să audă și să vadă'); assert.deepEqual(x.helpers, ['Test Unu', 'Test Doi']); assert.deepEqual(x.subteams, ['Sunet', 'Video']);
  applyPlanOp(p, { op: 'saveDepartment', department: { id: x.id, name: 'Media', color: x.color, positions: x.positions } });   // an older page
  x = media(p);
  assert.equal(x.lead, 'Test Lider', 'păstrat'); assert.equal(x.procedures, '1. Pornește mixerul.');
  applyPlanOp(p, { op: 'saveDepartment', department: { ...x, helpers: [] } });
  assert.equal(media(p).helpers, undefined, 'golit când e golit de lider');
});

test('🏠 sarcini: departament, repetare, „am preluat”, comentarii; o sarcină care se repetă se rescrie cu data următoare', () => {
  const p = defaultPlan(); p.tasks = [];
  const d = media(p);
  applyPlanOp(p, { op: 'saveTask', task: { text: 'Verifică microfoanele', due: '2027-01-07', dept: d.id, repeat: 'week' } });
  const t = p.tasks[0];
  assert.equal(t.dept, d.id); assert.equal(t.repeat, 'week');
  applyPlanOp(p, { op: 'saveTask', task: { ...t, taken: 'Test Unu', comments: [{ by: 'Test Unu', text: 'Le iau eu' }] } });
  assert.equal(p.tasks[0].taken, 'Test Unu'); assert.equal(p.tasks[0].comments[0].text, 'Le iau eu');
  applyPlanOp(p, { op: 'saveTask', task: { id: t.id, text: t.text, due: t.due, done: true } });   // an older page: keeps dept, repeat, comments
  assert.equal(p.tasks[0].dept, d.id); assert.equal(p.tasks[0].comments.length, 1);
  assert.equal(p.tasks.length, 2, 'următoarea s-a scris');
  assert.equal(p.tasks[1].due, '2027-01-14'); assert.equal(p.tasks[1].done, false); assert.equal(p.tasks[1].taken, undefined);
  applyPlanOp(p, { op: 'saveTask', task: { ...p.tasks[0], done: true } });
  assert.equal(p.tasks.length, 2, 'bifată din nou: nu se mai scrie una');
});

test('🏠 permisiuni: liderul doar sarcinile departamentului lui; voluntarul doar bifează / preia / comentează sarcina lui', () => {
  const p = defaultPlan(); p.tasks = [];
  const d = media(p), music = p.departments.find(x => x.name === 'Închinare');
  applyPlanOp(p, { op: 'saveTask', task: { text: 'Media', dept: d.id, who: 'v1' } });
  applyPlanOp(p, { op: 'saveTask', task: { text: 'Muzica', dept: music.id } });
  const [tm, tz] = p.tasks, leadMedia = { role: 'leader', leads: ['Media'] };
  assert.equal(mayDo(leadMedia, { op: 'saveTask', task: { ...tm, done: true } }, p), '');
  assert.match(mayDo(leadMedia, { op: 'saveTask', task: { ...tz, done: true } }, p), /liderul lui/);
  assert.match(mayDo(leadMedia, { op: 'saveTask', task: { ...tm, dept: music.id } }, p), /liderul lui/, 'nu o mută la alt departament');
  assert.equal(mayDo(leadMedia, { op: 'saveTask', task: { text: 'Fără departament' } }, p), '');
  const vol = { role: 'member', person: 'v1' };
  assert.equal(mayDo(vol, { op: 'saveTask', task: { ...tm, done: true, taken: 'Test Unu' } }, p), '');
  assert.ok(mayDo(vol, { op: 'saveTask', task: { ...tm, text: 'Altceva' } }, p), 'nu schimbă textul');
  assert.ok(mayDo(vol, { op: 'saveTask', task: { ...tz, done: true } }, p), 'nu bifează sarcina altuia');
});
