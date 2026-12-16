import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, mayDo, reviewPeriod, reviewOf } from '../src/plan.js';

const setup = () => { const p = defaultPlan(); p.departments = [{ id: 'dm', name: 'Media', color: '#000000', positions: [{ id: 'cam', name: 'Cameră', needed: 1 }] }, { id: 'dl', name: 'Laudă', color: '#000000', positions: [] }];
  p.volunteers = [{ id: 'v1', name: 'Andrei Test', positions: ['cam'] }];
  p.services = [{ id: 's1', title: 'Duminică', date: '2027-01-10T08:00:00Z', assignments: { cam: { volunteer: 'v1', status: 'confirmed' } }, items: [] }]; return p; };

test('📝 perioadele fișei: luna, trimestrul, anul, și cea dinainte', () => {
  const d = new Date(2027, 1, 14);
  assert.deepEqual(reviewPeriod('luna', d), { per: 'luna', from: '2027-02-01', to: '2027-02-28', label: reviewPeriod('luna', d).label });
  assert.equal(reviewPeriod('luna', d, 1).from, '2027-01-01'); assert.equal(reviewPeriod('luna', new Date(2027, 0, 5), 1).from, '2026-12-01');
  assert.deepEqual([reviewPeriod('trim', d).from, reviewPeriod('trim', d).to], ['2027-01-01', '2027-03-31']); assert.equal(reviewPeriod('trim', d, 1).from, '2026-10-01');
  assert.equal(reviewPeriod('trim', d).label, 'trimestrul 1, 2027'); assert.equal(reviewPeriod('an', d, 1).to, '2026-12-31');
});

test('📝 fișa departamentului: răspunsuri pe șablon, cifrele înghețate la salvare, una pe perioadă, cea de data trecută', () => {
  const p = setup(), o = { op: 'saveReview', review: { dept: 'dm', per: 'luna', from: '2027-01-01', to: '2027-01-31', template: 'start-evaluare', answers: { 'Ce a mers bine': 'Transmisiunea fără pauze' } } };
  assert.equal(applyPlanOp(p, o), null); assert.equal(p.reviews.length, 1);
  const r = p.reviews[0]; assert.equal(r.numbers.services, 1); assert.equal(r.numbers.confirmed, 1); assert.equal(r.answers['Ce a mers bine'], 'Transmisiunea fără pauze');
  applyPlanOp(p, { op: 'saveReview', review: { dept: 'dm', per: 'luna', from: '2027-01-01', to: '2027-01-31', answers: { 'Ce n-a mers': 'Sunetul' } } });
  assert.equal(p.reviews.length, 1, 'aceeași lună: aceeași fișă'); assert.equal(p.reviews[0].id, r.id);
  applyPlanOp(p, { op: 'saveReview', review: { dept: 'dm', per: 'luna', from: '2027-02-01', to: '2027-02-28', answers: {} } });
  const R = reviewOf(p, 'dm', 'luna', '2027-02-01'); assert.equal(R.now.from, '2027-02-01'); assert.equal(R.prev.id, r.id);
  assert.equal(reviewOf(p, 'dl', 'luna', '2027-02-01').prev, null);
  assert.match(applyPlanOp(p, { op: 'saveReview', review: { dept: 'nu', from: '2027-01-01', to: '2027-01-31' } }), /departamentul/);
  assert.match(applyPlanOp(p, { op: 'saveReview', review: { dept: 'dm', from: '2027-02-01', to: '2027-01-01' } }), /Perioadă/);
  assert.match(mayDo({ role: 'leader', leads: ['Laudă'] }, { op: 'saveReview', review: { dept: 'dm', from: '2027-01-01', to: '2027-01-31' } }, p), /Media/);
  assert.match(mayDo({ role: 'leader', leads: ['Laudă'] }, { op: 'deleteReview', id: r.id }, p), /Media/);
  assert.equal(mayDo({ role: 'leader', leads: ['Media'] }, { op: 'saveReview', review: { dept: 'dm', from: '2027-01-01', to: '2027-01-31' } }, p), '');
  assert.match(mayDo({ role: 'member' }, { op: 'saveReview', review: { dept: 'dm' } }, p), /liderii/);
  applyPlanOp(p, { op: 'deleteReview', id: r.id }); assert.equal(p.reviews.length, 1);
});
