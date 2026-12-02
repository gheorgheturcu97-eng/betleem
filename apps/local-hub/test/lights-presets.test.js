import { test } from 'node:test';
import assert from 'node:assert/strict';
import { operator192Scenes, OPERATOR_192 } from '../public/lights-presets.js';

test('📥 the Eurolite DMX Operator buttons: 16 scenes, notes 0–15 in bank/scene order, fixed ids, valid colours', () => {
  const z = operator192Scenes(1);
  assert.equal(z.length, 16);
  assert.deepEqual(z.map(x => x.msgs[0].n), [...Array(16).keys()]);
  assert.deepEqual([z[0].name, z[1].name, z[2].name, z[15].name], ['Scenă (proiectoare)', 'Sala', 'Roșu', 'Stins']);
  assert.deepEqual([z[2].bank, z[2].scene, z[8].bank, z[8].scene], [1, 3, 2, 1], 'Roșu = Bank 1 / 3, Albastru deschis = Bank 2 / 1');
  assert.ok(z.every(x => /^#[0-9a-f]{6}$/.test(x.color) && x.msgs[0].type === 'note' && x.msgs[0].v === 127 && x.fade === 0));
  assert.equal(new Set(z.map(x => x.id)).size, 16);
  assert.equal(new Set(OPERATOR_192.map(x => x[0])).size, 16, 'names are unique');
  assert.equal(operator192Scenes(5)[3].msgs[0].ch, 5);
  assert.equal(operator192Scenes(99)[0].msgs[0].ch, 16, 'channel kept in 1–16');
});
