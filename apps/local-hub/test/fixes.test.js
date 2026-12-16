import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, findings, fixesFor } from '../src/plan.js';

// invented names only
test('🧭 butoanele de rezolvare: scoate-l / rămâne / completează / amintește, și chiar rezolvă', () => {
  const p = defaultPlan(), now = new Date('2026-12-16T10:00:00Z');
  p.volunteers = [{ id: 'v1', name: 'Test Unu', positions: [] }];
  applyPlanOp(p, { op: 'addService', title: 'Duminică', date: '2026-12-20T10:00:00' });
  const s = p.services[0], pos = p.departments[0].positions[0].id;
  applyPlanOp(p, { op: 'assign', id: s.id, position: pos, slot: 0, volunteer: 'v1', status: 'leave' });
  const leave = findings(p, now).find(f => f.kind === 'leave');
  const fx = fixesFor(leave);
  assert.deepEqual(fx.map(x => x.label), ['Scoate-l', 'Rămâne']);
  for (const o of fx[1].ops) assert.equal(applyPlanOp(p, structuredClone(o)), null);
  assert.equal(s.assignments[`${pos}#0`].status, 'confirmed');
  assert.ok(!findings(p, now).some(f => f.kind === 'leave'), 'rezolvat');
  applyPlanOp(p, { op: 'assign', id: s.id, position: pos, slot: 0, volunteer: 'v1', status: 'pending' });
  assert.deepEqual(fixesFor(findings(p, new Date('2026-12-19T10:00:00Z')).find(f => f.kind === 'pending')).map(x => x.act || 'ops'), ['remind', 'open']);
  const empty = findings(p, now).find(f => f.kind === 'empty');
  assert.equal(fixesFor(empty)[0].ops[0].op, 'autoAssign');
  assert.deepEqual(fixesFor({ kind: 'declines', volunteerId: 'v1' }), []);
});
