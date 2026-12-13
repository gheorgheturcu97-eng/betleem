import test from 'node:test';
import assert from 'node:assert/strict';
import { noPitch } from '../public/music.js';

test('🎚 the click and the guide are never transposed; instruments and whole mixes are', () => {
  for (const n of ['CLICK', 'Click (in-ear)', 'GUIDE', 'Guide + cues', 'Ghid', 'Cue', 'Metronom']) assert.equal(noPitch({ name: n }), true, n);
  for (const n of ['Vocals', 'Keys', 'Bass', 'DRUMS', 'PAD', 'Clickety', '01 Why God - Instrumental + Guide', 'Full mix']) assert.equal(noPitch({ name: n }), false, n);
});
