import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLearner } from '../src/learn.js';

test('🧠 a short phrase the AI did with safe tools is learned; the next time it runs without AI; „uită” removes it', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'learn-')), sent = [];
  const L = createLearner(dir, { send: x => sent.push(x) });
  assert.equal(L.route('pune lumina caldă pe scenă'), null);
  assert.equal(L.note('Pune lumina caldă pe scenă!', { reply: 'Am pus scena Caldă. Altceva?', done: [{ tool: 'run_command', args: { name: 'Caldă', kind: 'light' } }] }, { engine: 'ollama' }), true);
  const r = L.route('pune lumina calda pe scena');
  assert.deepEqual(r.calls, [{ tool: 'run_command', args: { name: 'Caldă', kind: 'light' } }]); assert.equal(r.say, 'Am pus scena Caldă.');
  assert.equal(sent.length, 1); assert.match(sent[0].text, /Comandă prin AI \(ollama\): „Pune lumina caldă pe scenă!”/);
  // not learned: a change of the program or the library, a question that waits for „da”, a long text
  assert.equal(L.note('scoate cântarea 3', { done: [{ tool: 'remove_from_program', args: { position: 3 } }] }), false);
  assert.equal(L.note('golește programul', { confirm: { tool: 'clear_program' }, done: [] }), false);
  assert.equal(L.note('x'.repeat(120), { done: [{ tool: 'screen', args: { mode: 'black' } }] }), false);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'comenzi-noi.json'), 'utf8')).length, 3);   // the long one is not even written down
  assert.equal(L.forget('Pune lumina caldă pe scenă'), true); assert.equal(L.route('pune lumina calda pe scena'), null);
  // it survives a restart
  L.note('fundal stelar', { reply: 'Gata.', done: [{ tool: 'set_background', args: { name: 'stele.jpg' } }] });
  assert.ok(createLearner(dir).route('Fundal stelar'));
});
