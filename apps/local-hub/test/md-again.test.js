// ↺ „Încă o dată” (2026-12-22): a section repeated live by a jump back at its end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { addAgain, lessAgain, landedAgain, againHolds, keepsAgain, againBadge, againSay, MAX_AGAIN } from '../public/md-again.js';
import { voiceCommand } from '../public/voice-cmds.js';
import { MD_ACTIONS } from '../public/md-midi.js';

const ref = { start: 30, end: 46, label: 'Refren' }, str = { start: 46, end: 70, label: 'Strofa 2' };

test('pressed again = one more time; another section starts its own count', () => {
  let s = addAgain(null, ref);
  assert.deepEqual(s, { a: 30, b: 46, label: 'Refren', left: 1 });
  s = addAgain(s, ref); assert.equal(s.left, 2); assert.equal(againBadge(s), '↺ ×2');
  for (let k = 0; k < 20; k++) s = addAgain(s, ref);
  assert.equal(s.left, MAX_AGAIN);
  assert.deepEqual(addAgain(s, str), { a: 46, b: 70, label: 'Strofa 2', left: 1 });
  assert.equal(addAgain(null, { start: 5, end: 5.1 }), null, 'a section too short to jump');
  assert.equal(addAgain(null, null), null);
});

test('each jump back takes one; the last one leaves the song going on', () => {
  let s = addAgain(addAgain(null, ref), ref);
  s = landedAgain(s); assert.equal(s.left, 1);
  assert.equal(landedAgain(s), null);
  assert.equal(lessAgain(addAgain(null, ref)), null);
});

test('pressed ahead it waits; a move elsewhere drops it, inside the section (or its start) keeps it', () => {
  const s = addAgain(null, ref);
  assert.ok(againHolds(s, 31)); assert.ok(againHolds(s, 45.9)); assert.ok(againHolds(s, 10), 'a section further on waits for its end');
  assert.ok(!againHolds(s, 46), 'past the end: the waiting jump would fire at once');
  assert.ok(!againHolds(null, 31));
  assert.ok(keepsAgain(s, 30)); assert.ok(keepsAgain(s, 40)); assert.ok(!keepsAgain(s, 50)); assert.ok(!keepsAgain(s, 12));
});

test('the words on screen', () => {
  assert.equal(againSay(addAgain(null, ref)), '↺ „Refren” încă o dată, la final');
  assert.equal(againSay(addAgain(addAgain(null, ref), ref)), '↺ „Refren” încă 2 ori, la final');
  assert.equal(againSay(null), '↺ fără repetare');
});

test('by voice and from a MIDI button', () => {
  const cmd = t => voiceCommand(t).cmd;
  assert.deepEqual(cmd('încă o dată'), { do: 'again' });
  assert.deepEqual(cmd('mai o dată'), { do: 'again' });
  assert.deepEqual(cmd('repetă'), { do: 'again' });
  assert.deepEqual(cmd('Reverb încă o dată', ), { do: 'again' });
  assert.equal(voiceCommand('încă o dată', { allowAll: false }).cmd?.do, 'again', 'safe from the MD microphone');
  assert.deepEqual(cmd('fără repetare'), { do: 'againOff' });
  assert.deepEqual(cmd('repetă refrenul'), { do: 'repeat', kind: 'refren', n: null }, 'a named section: as before (the page decides live or in the order)');
  assert.ok(MD_ACTIONS.some(a => a.id === 'again'));
});
