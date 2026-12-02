// 🧠 the local model always gets the same memory size (8k), and a long talk is shortened to fit (src/ai.js fitOllama)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitOllama } from '../src/ai.js';

const tools = [{ type: 'function', function: { name: 'x', description: 'd'.repeat(3000), parameters: {} } }];

test('a normal request keeps everything, at 8k', () => {
  const m = [{ role: 'system', content: 'reguli' }, { role: 'user', content: 'pune Noel' }];
  assert.equal(fitOllama({}, m, tools), 8192);
  assert.equal(m.length, 2);
});

test('a long talk drops the oldest messages, never the rules or the last question', () => {
  const m = [{ role: 'system', content: 'reguli' }];
  for (let i = 0; i < 12; i++) m.push({ role: i % 2 ? 'assistant' : 'user', content: `mesaj ${i} ` + 'x'.repeat(3000) });
  m.push({ role: 'user', content: 'ultima întrebare' });
  fitOllama({}, m, tools);
  assert.equal(m[0].content, 'reguli');
  assert.equal(m.at(-1).content, 'ultima întrebare');
  assert.ok(m.length < 14);
  assert.ok(JSON.stringify(m).length + JSON.stringify(tools).length <= (8192 - 1500) * 3);
});

test('one huge message is cut, and ai.json can choose another size', () => {
  const m = [{ role: 'system', content: 'reguli' }, { role: 'user', content: 'y'.repeat(60000) }];
  fitOllama({}, m, tools);
  assert.ok(m[1].content.length < 20000);
  assert.equal(fitOllama({ ollamaContext: 16384 }, [{ role: 'user', content: 'a' }], tools), 16384);
});
