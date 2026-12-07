// ⏱ Click + Guide automat 6.7: where the cues go (public/cue-rules.js), on per-bar features made here.
// The check against the pro Cues.wav of the 7 songs stays local (8.2), never in the repo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeSection, downbeatOf, novelty, firstMusicBar, introBar, endingBar, dropClose, placeCues, barLevels } from '../public/cue-rules.js';

test('⏱ 6.7 R6: a mark in the middle of a bar goes to the next bar line; one on the bar line stays', () => {
  assert.equal(placeSection(8.5, { first: 0 }), 9);
  assert.equal(placeSection(8.3, { first: 1 }), 9, 'even against the pair rule');
  assert.equal(placeSection(8.0, { first: 0 }), 8);
});

test('⏱ 6.7 R1: a line starting after 45 % of its bar is a pickup of the next bar (up to 3 beats)', () => {
  assert.equal(downbeatOf(7.3), 7); assert.equal(downbeatOf(7.5), 8); assert.equal(downbeatOf(7.75), 8);
});

test('⏱ 6.7 R5: pairs of 2 bars from the first music bar, and the music change wins over the mark', () => {
  assert.equal(placeSection(9.05, { first: 0 }), 10, 'a mark just after bar 9 → bar 10 (even from bar 0)');
  assert.equal(placeSection(9.05, { first: 1 }), 9, 'from bar 1, bar 9 is on the pair');
  const level = Array.from({ length: 24 }, (_, k) => k < 11 ? -30 : -12);            // the band comes in at bar 11
  assert.equal(placeSection(10.1, { first: 1, nov: k => novelty(k, { level }) }), 11);
});

test('⏱ 6.7 R7 + R4: the first music bar (a fraction over half → the next), an intro only with 2 bars before the voice', () => {
  const frames = Array.from({ length: 200 }, (_, i) => i < 50 ? -80 : -10), barOf = t => t / 2;   // 2 s bars, music at 2.5 s
  assert.equal(firstMusicBar(frames, barOf), 1);
  assert.equal(firstMusicBar(Array.from({ length: 200 }, (_, i) => i < 30 ? -80 : -10), barOf), 1, '0.75 of bar 0 → bar 1');
  assert.equal(introBar(1, 5), 1); assert.equal(introBar(1, 2), null, 'the count-in is the intro');
});

test('⏱ 6.7 R8 + the end: the ending before a 6 dB drop; a section under 2 bars after another goes', () => {
  const level = [-12, -12, -12, -12, -13, -25, -40];
  assert.equal(endingBar(level, 2), 4); assert.equal(endingBar([-12, -12, -13], 0), null);
  assert.deepEqual(dropClose([{ bar: 0 }, { bar: 8 }, { bar: 9 }, { bar: 16 }]).map(m => m.bar), [0, 8, 16]);
});

test('⏱ 6.7 placeCues: the marks moved after the music, with what moved and why', () => {
  const level = Array.from({ length: 40 }, (_, k) => k < 17 ? -20 : -10), sung = level.map((_, k) => k >= 3);
  const r = placeCues([{ x: 3, p: 0, line: 2.6 }, { x: 16.5, p: 1 }, { x: 17.2, p: 2 }], { level, sung });
  assert.deepEqual(r.marks.map(m => m.bar), [3, 17]);
  assert.deepEqual(r.moved.map(m => [m.p, m.to]), [[1, 17]]);
  const pcm = new Float32Array(22050 * 4).map((_, i) => i > 22050 * 2 ? 0.5 * Math.sin(i / 3) : 0);
  const L = barLevels(pcm, 22050, [0, 1, 2, 3, 4]); assert.ok(L.bars[3] - L.bars[0] > 40);
});
