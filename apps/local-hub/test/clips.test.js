// ✂ point 9, step 4: audio clips on a song's tracks (public/clips.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanClips, clipsOf, isWhole, clipAt, splitAt, moveClip, trimClip, removeClip, duplicateClip, renderClips, wavOf, clipsName, keepClips, clipsEnd, MAX_CLIPS } from '../public/clips.js';

test('✂ cleanClips: numbers in range, sorted, no overlap', () => {
  assert.deepEqual(cleanClips([{ at: 10, a: 10, b: 20 }, { at: 0, a: 0, b: 5 }]), [{ at: 0, a: 0, b: 5 }, { at: 10, a: 10, b: 20 }]);
  assert.equal(cleanClips([]), null); assert.equal(cleanClips(null), null);
  assert.equal(cleanClips([{ at: 0, a: 0, b: 5 }, { at: 4, a: 0, b: 5 }]), null);       // overlap
  assert.equal(cleanClips([{ at: -1, a: 0, b: 5 }]), null);
  assert.equal(cleanClips([{ at: 0, a: 5, b: 5 }]), null);                             // empty
  assert.equal(cleanClips([{ at: 0, a: 0, b: 'x' }]), null);
  assert.equal(cleanClips(Array.from({ length: MAX_CLIPS + 1 }, (_, k) => ({ at: k, a: 0, b: 0.5 }))), null);
});

test('✂ a stem never cut is the whole file; whole clips send it back to the original', () => {
  assert.deepEqual(clipsOf({ file: 'x.wav' }, 60), [{ at: 0, a: 0, b: 60 }]);
  assert.deepEqual(clipsOf({ file: 'y.wav', src: 'x.wav', clips: [{ at: 2, a: 0, b: 5 }] }, 60), [{ at: 2, a: 0, b: 5 }]);
  assert.ok(isWhole([{ at: 0, a: 0, b: 60 }], 60)); assert.ok(!isWhole([{ at: 0, a: 0, b: 30 }], 60)); assert.ok(!isWhole([{ at: 1, a: 0, b: 60 }], 60));
});

test('✂ cut, move, trim, remove, duplicate', () => {
  let cl = [{ at: 0, a: 0, b: 60 }];
  cl = splitAt(cl, 20); assert.deepEqual(cl, [{ at: 0, a: 0, b: 20 }, { at: 20, a: 20, b: 60 }]);
  assert.equal(splitAt(cl, 20.01), null);              // too near an edge
  assert.equal(clipAt(cl, 19.99), 0); assert.equal(clipAt(cl, 20), 1); assert.equal(clipAt(cl, 61), -1);
  cl = removeClip(cl, 0); assert.deepEqual(cl, [{ at: 20, a: 20, b: 60 }]);
  cl = moveClip(cl, 0, 8); assert.equal(cl[0].at, 8);
  cl = moveClip(cl, 0, -5); assert.equal(cl[0].at, 0);  // not before the song
  // between neighbours: never over another clip
  let two = [{ at: 0, a: 0, b: 10 }, { at: 20, a: 30, b: 40 }];
  assert.equal(moveClip(two, 1, 2)[1].at, 10); assert.equal(moveClip(two, 0, 15)[0].at, 10);
  // trims: the start takes the file's part with it, never before the file nor over the clip before
  let t = trimClip(two, 1, 'a', 25); assert.deepEqual(t[1], { at: 25, a: 35, b: 40 });
  t = trimClip(two, 1, 'a', 5); assert.deepEqual(t[1], { at: 10, a: 20, b: 40 });
  t = trimClip(two, 0, 'b', 4); assert.deepEqual(t[0], { at: 0, a: 0, b: 4 });
  t = trimClip(two, 0, 'b', 50, 60); assert.deepEqual(t[0], { at: 0, a: 0, b: 20 });   // up to the next clip
  t = trimClip(two, 1, 'b', 100, 45); assert.deepEqual(t[1], { at: 20, a: 30, b: 45 }); // up to the file's end
  // duplicate: right after it, only if there is room
  assert.deepEqual(duplicateClip([{ at: 0, a: 10, b: 20 }], 0), [{ at: 0, a: 10, b: 20 }, { at: 10, a: 10, b: 20 }]);
  assert.equal(duplicateClip([{ at: 0, a: 10, b: 20 }, { at: 15, a: 0, b: 1 }], 0), null);
  assert.equal(clipsEnd(two), 30);
});

test('✂ the audio of the clips: parts copied to their places, silence between, short fades at the edges', () => {
  const sr = 1000, ch = Float32Array.from({ length: 4000 }, () => 1);
  const [o] = renderClips([ch], sr, [{ at: 0, a: 0, b: 1 }, { at: 2, a: 3, b: 4 }]);
  assert.equal(o.length, 3000);
  assert.equal(o[500], 1); assert.equal(o[1500], 0); assert.equal(o[2500], 1);
  assert.ok(o[0] < 1 && o[999] < 1 && o[2000] < 1);   // 5 ms in and out
  const two = renderClips([ch, ch.map(() => 0.5)], sr, [{ at: 1, a: 0, b: 1 }]);
  assert.equal(two.length, 2); assert.equal(two[1][1500], 0.5); assert.equal(two[0][500], 0);
});

test('✂ the WAV of several channels', () => {
  const w = wavOf([new Float32Array([1, 0]), new Float32Array([-1, 0.5])], 44100), v = new DataView(w.buffer);
  assert.equal(v.getUint16(22, true), 2); assert.equal(v.getUint32(28, true), 44100 * 4); assert.equal(v.getUint32(40, true), 8);
  assert.equal(v.getInt16(44, true), 32767); assert.equal(v.getInt16(46, true), -32767); assert.equal(v.getInt16(50, true), 16384);
});

test('✂ the made file: the same name for the same clips; the stems sent again keep their clips', () => {
  const cl = [{ at: 0, a: 0, b: 5 }];
  assert.equal(clipsName('stem-x-Drums.wav', cl), clipsName('stem-x-Drums.wav', [{ at: 0, a: 0, b: 5 }]));
  assert.notEqual(clipsName('stem-x-Drums.wav', cl), clipsName('stem-x-Drums.wav', [{ at: 1, a: 0, b: 5 }]));
  assert.match(clipsName('stem-x-Drums.wav', cl), /^stem-x-Drums-bucati-[0-9a-z]+\.wav$/);
  assert.deepEqual(keepClips({ file: 'f', src: 's', clips: cl }), { src: 's', clips: cl });
  assert.deepEqual(keepClips({ file: 'f' }), {}); assert.deepEqual(keepClips({ file: 'f', src: 's', clips: [] }), {});
});
