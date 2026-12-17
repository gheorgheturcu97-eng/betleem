import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, rebaseItems } from '../src/plan.js';

const A = { id: 'a', kind: 'song', title: 'Cântarea A' }, B = { id: 'b', kind: 'sermon', title: 'Predica' }, C = { id: 'c', kind: 'prayer', title: 'Rugăciune' };

test('✍️ telefonul mută un moment: lumina pusă între timp pe Mac rămâne', () => {
  const base = [A, B, C], now = [A, { ...B, light: 'Predică cald' }, C], mine = [B, A, C];
  assert.deepEqual(rebaseItems(now, base, mine), [{ ...B, light: 'Predică cald' }, A, C]);
});
test('✍️ un moment adăugat în altă parte rămâne la locul lui; unul scos în altă parte rămâne scos', () => {
  const D = { id: 'd', kind: 'announcement', title: 'Anunțuri' };
  assert.deepEqual(rebaseItems([A, D, B, C], [A, B, C], [A, B]).map(x => x.id), ['a', 'd', 'b'], 'telefonul a scos C, altcineva a pus D după A');
  assert.deepEqual(rebaseItems([A, C], [A, B, C], [A, B, C]).map(x => x.id), ['a', 'c'], 'B scos pe Mac, telefonul nu l-a atins');
  assert.deepEqual(rebaseItems([A, C], [A, B, C], [A, { ...B, title: 'Predica nouă' }, C]).map(x => x.id), ['a', 'b', 'c'], 'B schimbat pe telefon: rămâne');
  assert.deepEqual(rebaseItems([D, A], [A], [A]).map(x => x.id), ['d', 'a'], 'pus în față');
});
test('✍️ doar câmpurile schimbate de telefon: tonalitatea nouă intră, textul de pe slide pus pe Mac rămâne', () => {
  const now = [{ ...A, key: 'G', slideText: { 0: 'Mac' } }], base = [{ ...A, key: 'G' }], mine = [{ ...A, key: 'A' }];
  assert.deepEqual(rebaseItems(now, base, mine), [{ ...A, key: 'A', slideText: { 0: 'Mac' } }]);
  assert.deepEqual(rebaseItems([{ ...A, notes: 'x' }], [{ ...A, notes: 'x' }], [{ ...A }]), [{ ...A }], 'nota ștearsă pe telefon');
});
test('✍️ setItems cu base în plan, și un loc schimbat între timp nu se suprascrie', () => {
  const p = defaultPlan(); p.departments = [{ id: 'dm', name: 'Media', color: '#000000', positions: [{ id: 'cam', name: 'Cameră', needed: 1 }] }];
  p.volunteers = [{ id: 'v1', name: 'Andrei Test', positions: ['cam'] }, { id: 'v2', name: 'Maria Probă', positions: ['cam'] }];
  p.services = [{ id: 's1', title: 'Duminică', date: '2030-01-06T08:00:00Z', assignments: {}, items: [A, { ...B, light: 'Cald' }, C] }];
  assert.equal(applyPlanOp(p, { op: 'setItems', id: 's1', base: [A, B, C], items: [C, A, B] }), null);
  assert.deepEqual(p.services[0].items.map(x => [x.id, x.light || '']), [['c', ''], ['a', ''], ['b', 'Cald']]);
  assert.equal(applyPlanOp(p, { op: 'assign', id: 's1', position: 'cam', slot: 0, volunteer: 'v1', was: '' }), null);
  assert.match(applyPlanOp(p, { op: 'assign', id: 's1', position: 'cam', slot: 0, volunteer: 'v2', was: '' }), /schimbat între timp/);
  assert.equal(applyPlanOp(p, { op: 'assign', id: 's1', position: 'cam', slot: 0, volunteer: 'v1', status: 'confirmed', was: '' }), null, 'același om: nu e conflict');
  assert.equal(applyPlanOp(p, { op: 'assign', id: 's1', position: 'cam', slot: 0, volunteer: 'v2', was: 'v1' }), null);
});
