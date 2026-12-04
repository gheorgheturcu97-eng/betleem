import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forSection, pulse, darkScene, endStart } from '../public/lightlane.js';

const G = { bar: 2, beats: 4, off: 1 };          // 120 BPM, 4/4, bar 1 starts at second 1
test('forSection: exact label, then the same name without its number', () => {
  const m = { 'Verse 1': 'a', Chorus: 'b' };
  assert.equal(forSection(m, 'Verse 1'), 'a'); assert.equal(forSection(m, 'Verse 2'), 'a'); assert.equal(forSection(m, 'Chorus 3'), 'b'); assert.equal(forSection(m, 'Bridge'), ''); assert.equal(forSection(null, 'x'), '');
});
test('pulse on the beat: lit on the beat, dark between beats, a new step every half beat', () => {
  assert.equal(pulse(0.5, G, 'beat'), null);                                   // before bar 1
  assert.deepEqual(pulse(1, G, 'beat'), { n: 0, on: true }); assert.deepEqual(pulse(1.3, G, 'beat'), { n: 1, on: false });
  assert.deepEqual(pulse(1.5, G, 'beat'), { n: 2, on: true }); assert.equal(pulse(1.2, G, 'beat').n, 0);
});
test('pulse on the bar: lit for the first beat of every bar', () => {
  assert.equal(pulse(1.2, G, 'bar').on, true); assert.equal(pulse(1.6, G, 'bar').on, false); assert.equal(pulse(2.9, G, 'bar').on, false); assert.equal(pulse(3.1, G, 'bar').on, true);
});
test('no tempo, no effect, or too fast: no pulse', () => {
  assert.equal(pulse(5, null, 'beat'), null); assert.equal(pulse(5, G, ''), null); assert.equal(pulse(5, { bar: 0.4, beats: 4, off: 0 }, 'half'), null);
});
test('darkScene and when the end starts', () => {
  const sc = [{ id: '1', name: 'Roșu', msgs: [{ type: 'note' }] }, { id: '2', name: 'Stins', msgs: [{ type: 'note' }] }];
  assert.equal(darkScene(sc).id, '2'); assert.equal(darkScene([sc[0]]), null);
  assert.equal(endStart(100, sc[1]), 99.8); assert.equal(endStart(100, { msgs: [{ type: 'cc' }] }), 96); assert.equal(endStart(0, sc[1]), Infinity);
});
