import { test } from 'node:test';
import assert from 'node:assert/strict';
import { styleRange, styleAt, tidyRuns, runsText, runsOf } from '../public/layers.js';

// ✍️ 18 Dec 2026: rich text in a text layer (public/layers.js), the part that has no screen
test('✍️ a look on any letters: split, set, merge back; null takes a setting away', () => {
  const r = [{ t: 'Sunday Worship' }];
  const a = styleRange(r, 0, 1, { f: 'Bebas Neue', s: 1.6 });
  assert.deepEqual(a, [{ t: 'S', f: 'Bebas Neue', s: 1.6 }, { t: 'unday Worship' }]);
  const b = styleRange(a, 7, 14, { c: '#ff6b4a', i: 1 });
  assert.deepEqual(b.map(x => x.t), ['S', 'unday ', 'Worship']);
  assert.equal(runsText(b), 'Sunday Worship', 'the words never change');
  assert.deepEqual(styleRange(b, 0, 14, { c: null, i: null, s: null, f: null }), [{ t: 'Sunday Worship' }], 'everything taken away = one plain run');
  assert.deepEqual(styleRange(a, 0, 3, { s: 1.6, f: 'Bebas Neue' }), [{ t: 'Sun', f: 'Bebas Neue', s: 1.6 }, { t: 'day Worship' }], 'the same look merges');
});
test('✍️ the bar shows what all the chosen letters share', () => {
  const r = [{ t: 'Ab', c: '#ff0000', w: 700 }, { t: 'cd', c: '#ff0000' }];
  assert.deepEqual(styleAt(r, 0, 2), { c: '#ff0000', w: 700 });
  assert.deepEqual(styleAt(r, 1, 3), { c: '#ff0000' }, 'only what every letter has');
  assert.deepEqual(tidyRuns([{ t: '' }, { t: 'a', i: false }, { t: 'b' }]), [{ t: 'ab' }]);
  assert.deepEqual(runsOf({ text: 'Simplu' }), [{ t: 'Simplu' }]);
});
