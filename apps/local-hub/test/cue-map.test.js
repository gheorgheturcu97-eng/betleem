// MD&TRACK etapa 6 (2026-12-02): the guide's cues → sections on the bars, with a confidence, confirmed by a person.
import test from 'node:test';
import assert from 'node:assert/strict';
import { proposeSections, proposeFromPauses } from '../public/cue-map.js';
globalThis.window ??= {};                            // voice.js looks for the browser's speech recognition at load
const { cuesFromWords } = await import('../public/voice.js');

const G = { bar: 2, beat: 0.5, off: 1 };              // 120 BPM, 4/4, bar 1 at 1 s
const LAB = { strofa: 'Strofa 1', refren: 'Refren', bridge: 'Bridge' };
const label = h => LAB[h.kind] || '';

test('a cue said during the bar before → the section starts on the next bar line, sure', () => {
  const p = proposeSections([{ t: 1.05, kind: 'strofa', n: 1, word: 'verse' }, { t: 16.9, kind: 'refren', n: null, word: 'chorus' }], { grid: G, duration: 60, label });
  assert.deepEqual(p.map(x => [x.t, x.bar, x.label]), [[3, 2, 'Strofa 1'], [19, 10, 'Refren']], 'a voice a hair before the bar line (16.9) announces the bar 17–19, so the section is at 19');
  assert.ok(p.every(x => x.conf >= 0.85 && x.use));
});

test('less sure: a mis-heard word, no tempo, a section that is not in the lyrics, a very short section', () => {
  const [a] = proposeSections([{ t: 5, kind: 'refren', word: 'chess' }], { grid: G, duration: 60, label });
  assert.ok(a.conf < 0.75 && a.why.some(w => w.includes('chess')));
  const [b] = proposeSections([{ t: 5, kind: 'refren', word: 'chorus' }], { grid: null, duration: 60, label });
  assert.equal(b.t, 6.5); assert.equal(b.bar, null); assert.ok(b.conf < 0.7);
  const [c] = proposeSections([{ t: 5, kind: 'tag', word: 'tag' }], { grid: G, duration: 60, label });
  assert.equal(c.label, ''); assert.equal(c.use, false, 'not in the lyrics: offered, not ticked');
  const s = proposeSections([{ t: 5, kind: 'strofa', n: 1, word: 'verse' }, { t: 7.2, kind: 'refren', word: 'chorus' }], { grid: G, duration: 60, label });
  assert.ok(s[0].why.includes('ține mai puțin de 2 măsuri'));
});

test('the same cue said twice is one section; a cue at the very end is dropped', () => {
  const p = proposeSections([{ t: 5, kind: 'refren', word: 'chorus' }, { t: 6, kind: 'refren', word: 'chorus' }, { t: 59.5, kind: 'bridge', word: 'bridge' }], { grid: G, duration: 60, label });
  assert.equal(p.length, 1);
});

test('only the pauses of the guide: names from the song order, never ticked as sure', () => {
  const p = proposeFromPauses([1.1, 9.2], ['Strofa 1', 'Refren'], { grid: G, duration: 60 });
  assert.deepEqual(p.map(x => [x.label, x.bar]), [['Strofa 1', 2], ['Refren', 6]]);
  assert.ok(p.every(x => x.conf <= 0.45 && x.use));
});

test('the words of the guide keep what was heard (for the confidence)', () => {
  const h = cuesFromWords([{ text: 'Verse two', start: 3, end: 4 }, { text: 'chess', start: 20, end: 21 }]);
  assert.deepEqual(h.map(x => [x.kind, x.n, x.word, x.end]), [['strofa', 2, 'verse', 4], ['refren', null, 'chess', 21]]);
});
