// MD&TRACK etapa 11 (2026-12-02): MIDI Learn for the transport, sections, click and loop; no button does two things.
import test from 'node:test';
import assert from 'node:assert/strict';
import { midiPress, actionFor, usedBy, cleanMap, midiLabel, MD_ACTIONS } from '../public/md-midi.js';

test('a press: note on or CC above 0; note off and CC 0 are not presses', () => {
  assert.deepEqual(midiPress([0x99, 36, 100]), { type: 'note', ch: 10, n: 36 });
  assert.deepEqual(midiPress([0xb0, 64, 127]), { type: 'cc', ch: 1, n: 64 });
  assert.equal(midiPress([0x89, 36, 0]), null); assert.equal(midiPress([0x99, 36, 0]), null); assert.equal(midiPress([0xb0, 64, 0]), null);
  assert.equal(midiLabel({ type: 'note', ch: 10, n: 36 }), 'Nota 36 · canalul 10');
});

test('the map runs the right action; a press already used elsewhere is named before it is taken', () => {
  const map = cleanMap({ play: { type: 'note', ch: 10, n: 36 }, sec2: { type: 'note', ch: 10, n: 38 }, nimic: { type: 'note', ch: 1, n: 1 }, loop: { type: 'cc', ch: 99, n: 1 } });
  assert.deepEqual(Object.keys(map), ['play', 'sec2'], 'unknown actions and bad channels are dropped');
  assert.equal(actionFor(map, { type: 'note', ch: 10, n: 38 }), 'sec2');
  assert.equal(actionFor(map, { type: 'note', ch: 9, n: 38 }), null, 'another channel is another button');
  const p = { type: 'note', ch: 10, n: 36 };
  assert.deepEqual(usedBy(p, { map, macros: [{ name: 'Lumini sală', midi: p }], scenes: [{ name: 'Închinare', midi: p }] }), ['▶ / ❚❚ Pornește / pauză', '⚡ Lumini sală', '💡 Închinare']);
  assert.deepEqual(usedBy(p, { map, except: 'play' }), [], 'learning the same action again is not a conflict');
  assert.equal(MD_ACTIONS.filter(a => a.id.startsWith('sec')).length, 8);
});
