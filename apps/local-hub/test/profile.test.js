import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, mayDo, churchProfile, templatesOf, exportTemplates, STARTER_TEMPLATES } from '../src/plan.js';

test('🏛 „Cum lucrăm noi”: pornește din planul anului, se scrie de coordonator, nu de lider', () => {
  const p = defaultPlan();
  p.year = { vision: 'O biserică vie', mission: 'Ducem vestea bună', values: ['Rugăciune'], stages: [{ name: 'Vine' }, { name: 'Crește' }] };
  let pr = churchProfile(p);
  assert.equal(pr.vision, 'O biserică vie'); assert.deepEqual(pr.stages, ['Vine', 'Crește']); assert.equal(pr.style, 'echipa'); assert.equal(pr.modules.statistici, true);
  assert.equal(applyPlanOp(p, { op: 'saveProfile', profile: { ...pr, style: 'autonome', roles: { leader: 'Slujitor responsabil' }, stages: 'Vine\nCrește\nSlujește', modules: { statistici: false } } }), null);
  pr = churchProfile(p);
  assert.equal(pr.style, 'autonome'); assert.equal(pr.roles.leader, 'Slujitor responsabil'); assert.equal(pr.roles.member, 'Voluntar');
  assert.deepEqual(pr.stages, ['Vine', 'Crește', 'Slujește']); assert.equal(pr.modules.statistici, false); assert.equal(pr.modules.sarcini, true);
  assert.equal(mayDo({ role: 'coordinator' }, { op: 'saveProfile', profile: {} }, p), '');
  assert.ok(mayDo({ role: 'leader', leads: [] }, { op: 'saveProfile', profile: {} }, p), 'online: doar coordonatorul');
  assert.ok(mayDo({ role: 'leader', leads: ['Media'] }, { op: 'saveProfile', profile: {} }, p), 'liderul unui departament: nu');
  assert.ok(mayDo({ role: 'member' }, { op: 'saveTemplate', template: {} }, p));
  // 🧭 B1: the new features are off until the church switches them on; only the known ones are kept
  assert.deepEqual(churchProfile(p).on, []);
  applyPlanOp(p, { op: 'saveProfile', profile: { ...churchProfile(p), on: ['meniu', 'nope'] } });
  assert.deepEqual(churchProfile(p).on, ['meniu']);
  applyPlanOp(p, { op: 'saveProfile', profile: { ...churchProfile(p), on: [] } });
  assert.deepEqual(churchProfile(p).on, []);
});

test('📋 șabloanele: cele generale, copiate și schimbate, export / import fără să le calce pe ale noastre', () => {
  const p = defaultPlan();
  assert.equal(templatesOf(p).length, STARTER_TEMPLATES.length);
  const plan = templatesOf(p).find(t => t.kind === 'plan');
  assert.ok(plan.fields.includes('Strategia') && plan.fields.includes('Evaluarea'));
  assert.deepEqual(churchProfile(p).stages, ['Convertit', 'Integrat', 'Stabilizat', 'Specializat'], 'fără etape în planul anului: cele din ProLider');
  applyPlanOp(p, { op: 'saveTemplate', template: { ...plan, fields: 'Viziune\nScop\nActivități' } });
  assert.deepEqual(p.templates.find(t => t.id === plan.id).fields, ['Viziune', 'Scop', 'Activități']);
  assert.match(applyPlanOp(p, { op: 'saveTemplate', template: { kind: 'agenda', name: 'Gol', fields: [] } }), /rubrică/);
  const file = JSON.parse(exportTemplates(p));
  assert.equal(file.reverbTemplates, 1); assert.ok(file.templates.every(t => !t.id));
  const q = defaultPlan(), op = { op: 'importTemplates', templates: file.templates };
  assert.equal(applyPlanOp(q, op), null); assert.equal(op.added, 5);
  assert.equal(templatesOf(q).length, 10, 'cele aduse se adaugă lângă cele generale');
  applyPlanOp(q, { op: 'deleteTemplate', id: 'start-plan' });
  assert.ok(!templatesOf(q).some(t => t.id === 'start-plan'));
});
