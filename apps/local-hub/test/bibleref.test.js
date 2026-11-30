import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRef, formatRef, refParts } from '../public/bibleref.js';

test('📖 references: one chapter, and across chapters', () => {
  assert.deepEqual(parseRef('Ioan 3:16-18'), { book: 42, chapter: 3, from: 16, to: 18 });
  assert.deepEqual(parseRef('Ioan 3:16-4:3'), { book: 42, chapter: 3, from: 16, toChapter: 4, to: 3 });
  assert.deepEqual(parseRef('Ioan 3-4'), { book: 42, chapter: 3, from: 0, toChapter: 4, to: 0 });
  assert.deepEqual(parseRef('Ioan 3:16-3:20'), { book: 42, chapter: 3, from: 16, to: 20 });
  assert.equal(formatRef(parseRef('ioan 3:16-4:3')), 'Ioan 3:16-4:3');
  assert.equal(formatRef(parseRef('Ps 23')), 'Psalmii 23');
  assert.deepEqual(refParts(parseRef('Ioan 3:34-4:2'), c => ({ 3: 36, 4: 54 })[c]), [{ chapter: 3, from: 34, to: 36 }, { chapter: 4, from: 1, to: 2 }]);
  assert.equal(refParts({ book: 18, chapter: 1, toChapter: 150 }, () => 10).length, 10);   // never more than 10 chapters at once
});
