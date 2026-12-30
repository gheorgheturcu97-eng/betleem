// 📣 „Anunțuri:” in the program: the heading and the list under it (30 Dec 2026). Pure rules; made-up words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newsHead, cleanNews, newsEnter } from '../public/anunturi-core.js';

test('📣 două puncte după „Anunțuri” fac titlul; ce urmează e primul anunț', () => {
  assert.deepEqual(newsHead('anunturi:'), { title: 'Anunturi:', rest: '' });
  assert.deepEqual(newsHead('Anunțuri : botez, ora 17:30'), { title: 'Anunțuri:', rest: 'botez, ora 17:30' });
  for (const t of ['Anunțuri', 'Predică: tema', 'Fără anunțuri: nu', '']) assert.equal(newsHead(t), null, t);
});
test('📣 Enter face un rând nou cu același semn; pe rând gol iese din listă', () => {
  assert.deepEqual(newsEnter('• unu', 5), { text: '• unu\n• ', at: 8 });
  assert.deepEqual(newsEnter('• unudoi', 5), { text: '• unu\n• doi', at: 8 });
  assert.deepEqual(newsEnter('• unu\n  - doi', 13), { text: '• unu\n  - doi\n  - ', at: 18 });
  assert.deepEqual(newsEnter('• unu\n• ', 8), { out: true, text: '• unu' });
  assert.equal(newsEnter('• ', 2).out, true); assert.equal(newsEnter('unu', 3).text, 'unu\n');
});
test('📣 se păstrează doar ce are cuvinte', () => { assert.equal(cleanNews('• a \n• \n\n  - b\r\n- '), '• a\n  - b'); assert.equal(cleanNews('• '), ''); });
