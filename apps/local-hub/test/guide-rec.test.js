// 🎙 point 9, step 3: the guide recorded on the timeline (public/guide-rec.js, the parts that are plain maths)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isGuideStem, isVoiceGuide, clockOffset, placeTake, wavBytes, stemsWithTake, VOICE_NAME } from '../public/guide-rec.js';

test('🎙 which stems are a guide', () => {
  for (const n of ['Guide', 'Ghid MD', 'Cues', 'Count in', 'Guide (voce)', 'Numărătoare']) assert.ok(isGuideStem({ name: n }), n);
  for (const n of ['Click', 'Drums', 'Bas', 'Vocals', 'Click + Guide metronom']) assert.ok(!isGuideStem({ name: n }), n);
  assert.ok(isGuideStem({ file: 'stem-ab12-Guide.wav' }));
  assert.ok(isVoiceGuide({ file: 'stem-ab12cd34-ghid-voce-m1x.wav' }));
  assert.ok(!isVoiceGuide({ file: 'Noel - Guide.wav', name: 'Guide' }));
});

test('🎙 the clock offset: the middle pair, a slow frame does not move it', () => {
  assert.equal(clockOffset([]), null);
  assert.equal(clockOffset([[10, 2], [10.2, 2.2], [10.4, 2.4], [10.6, 2.9], [10.8, 2.8]]), -8);
});

test('🎙 a take lands on the song at its own time (clock + offset − input latency)', () => {
  const sr = 1000, data = new Float32Array(500).fill(0.5);
  // the clock was at 20 s when the song was at 3 s (offset −17); the first sample came at clock 21 s, 10 ms after it was sung
  const p = placeTake({ chunks: [{ frame: 21 * sr, data }], sr, offset: -17, inLat: 0.01, len: 10 });
  assert.equal(p.data.length, 10 * sr);
  assert.equal(p.a, 3.99); assert.equal(p.b, 4.49);
  assert.equal(p.data[3989], 0); assert.equal(p.data[3990], 0.5); assert.equal(p.data[4489], 0.5); assert.equal(p.data[4490], 0);
  assert.equal(p.peak, 0.5);
  // before the song or after its end: cut off; nothing in the song = null
  const q = placeTake({ chunks: [{ frame: 0, data }], sr, offset: -0.2, len: 10 });
  assert.equal(q.a, 0); assert.equal(q.b, 0.3);
  assert.equal(placeTake({ chunks: [{ frame: 50 * sr, data }], sr, offset: 0, len: 10 }), null);
  assert.equal(placeTake({ chunks: [], sr, offset: 0, len: 10 }), null);
});

test('🎙 a take over a recorded guide replaces only that part, with short crossfades', () => {
  const sr = 1000, base = new Float32Array(5000).fill(0.2), data = new Float32Array(1000).fill(0.8);
  const p = placeTake({ chunks: [{ frame: 2000, data }], sr, offset: 0, len: 4, base });
  assert.equal(p.data.length, 5000);                  // the old guide is longer than the tracks: it stays whole
  const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-6, x + ' ≠ ' + y);
  near(p.data[1500], 0.2); near(p.data[4500], 0.2);
  assert.ok(Math.abs(p.data[2500] - 0.8) < 1e-6);
  assert.ok(p.data[2000] > 0.2 && p.data[2000] < 0.8);   // in: 10 ms crossfade
  assert.ok(p.data[2999] > 0.2 && p.data[2999] < 0.8);   // out
  // a hole in the input (two pieces) keeps the old guide in it
  const h = placeTake({ chunks: [{ frame: 1000, data: new Float32Array(100).fill(0.8) }, { frame: 1300, data: new Float32Array(100).fill(0.8) }], sr, offset: 0, len: 4, base });
  near(h.data[1200], 0.2); assert.ok(Math.abs(h.data[1050] - 0.8) < 1e-6);
});

test('🎙 the WAV: 16-bit mono, the right length and rate', () => {
  const w = wavBytes(new Float32Array([0, 1, -1, 2]), 48000), v = new DataView(w.buffer);
  assert.equal(w.length, 44 + 8);
  assert.equal(String.fromCharCode(...w.slice(0, 4)), 'RIFF'); assert.equal(String.fromCharCode(...w.slice(8, 12)), 'WAVE');
  assert.equal(v.getUint16(22, true), 1); assert.equal(v.getUint32(24, true), 48000); assert.equal(v.getUint32(40, true), 8);
  assert.equal(v.getInt16(46, true), 32767); assert.equal(v.getInt16(48, true), -32767); assert.equal(v.getInt16(50, true), 32767);
});

test('🎙 the stems after a take: a new guide row (the other guides muted) or a punch-in on its row', () => {
  const st = [{ file: 'c.wav', name: 'Click', vol: 0.8 }, { file: 'g.wav', name: 'Guide', vol: 1, env: [[0, 1], [5, 0.5]] }, { file: 'd.wav', name: 'Drums', vol: 1, pan: -0.2 }];
  const a = stemsWithTake(st, 'stem-x-ghid-voce-1.wav');
  assert.equal(a.stems.length, 4); assert.deepEqual(a.muted, ['Guide']);
  assert.deepEqual(a.stems[3], { file: 'stem-x-ghid-voce-1.wav', name: VOICE_NAME, vol: 1 });
  assert.equal(a.stems[1].muted, true); assert.deepEqual(a.stems[1].env, [[0, 1], [5, 0.5]]);
  assert.equal(a.stems[0].muted, false); assert.equal(a.stems[2].pan, -0.2);
  const b = stemsWithTake([...st, { file: 'stem-x-ghid-voce-1.wav', name: VOICE_NAME, vol: 0.9 }], 'stem-x-ghid-voce-2.wav', { punch: 3 });
  assert.equal(b.stems.length, 4); assert.deepEqual(b.muted, []);
  assert.deepEqual(b.stems[3], { file: 'stem-x-ghid-voce-2.wav', name: VOICE_NAME, vol: 0.9, muted: false, pan: 0 });
  assert.equal(st[1].muted, undefined);                // the song's own list is not touched
});
