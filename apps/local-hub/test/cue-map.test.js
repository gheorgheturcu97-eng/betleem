// MD&TRACK etapa 6 (2026-12-02): the guide's cues → sections on the bars, with a confidence, confirmed by a person.
import test from 'node:test';
import assert from 'node:assert/strict';
import { proposeSections, proposeFromPauses, fillGaps } from '../public/cue-map.js';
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

// 2026-12-02, reported on the Mac mini („Lumina lumii”, 12 announcements, only 6 rows and no verse)
test('two cues in one piece of text are two cues, each at its place in the text', () => {
  const h = cuesFromWords([{ text: 'Verse one. Chorus', start: 10, end: 14 }, { text: 'Pre chorus', start: 30, end: 31 }]);
  assert.deepEqual(h.map(x => [x.kind, x.n, x.word]), [['strofa', 1, 'verse'], ['refren', null, 'chorus'], ['pre', null, 'pre chorus']]);
  assert.equal(h[0].t, 10); assert.ok(h[1].t > 12 && h[1].t < 14, 'the chorus later in the piece: ' + h[1].t);
});

test('„corus” is the chorus (sure); a part not in the lyrics says what to do', () => {
  const [a] = proposeSections([{ t: 5, kind: 'refren', word: 'corus' }], { grid: G, duration: 60, label });
  assert.ok(a.conf >= 0.85, a.conf);
  const [b] = proposeSections([{ t: 5, kind: 'pre', word: 'pre' }], { grid: G, duration: 60, label });
  assert.match(b.why.join(' '), /versurile cântării nu au Pre-refren: adaugă-l/);
  const [c] = proposeSections([{ t: 5, kind: 'intro', n: 1, word: 'intro' }], { grid: G, duration: 60, label });
  assert.match(c.why.join(' '), /Intro 1 nu are versuri/);
});

test('the guide\'s phrases: start and end of each announcement, for Whisper to listen to only those', async () => {
  const { burstsOf } = await import('../public/voice.js');
  const sr = 8000, d = new Float32Array(sr * 30);
  for (const [a, b] of [[2, 3.2], [10, 11], [20, 21.5]]) for (let i = a * sr; i < b * sr; i++) d[i] = 0.3 * Math.sin(i * 0.2);
  const r = burstsOf(d, sr);
  assert.deepEqual(r.spans.map(x => [Math.round(x.a * 10) / 10, Math.round(x.b * 10) / 10]), [[2, 3.2], [10, 11], [20, 21.5]]);
  assert.deepEqual(r.times.map(t => Math.round(t * 10) / 10), [2, 10, 20]);
});

test('the spellings Whisper writes for a guide spoken with an accent: „Versul”, „Coruse”, „Precorus”, „Bribge”', () => {
  const h = cuesFromWords([{ text: 'Versul ne.', start: 1 }, { text: 'Coruse', start: 9 }, { text: 'Precorus', start: 20 }, { text: 'Bribge', start: 30 }, { text: 'Versette WO', start: 40 }]);
  assert.deepEqual(h.map(x => x.kind), ['strofa', 'refren', 'pre', 'bridge', 'strofa']);
});

// 2026-12-02, second report („S-a născut Mesia”): „Pre-chorus” split in two, a chorus put on the Pre-Chorus, only Intro
test('„Pre-chorus” is one pre-chorus; a chorus is never the Pre-Chorus of the lyrics', async () => {
  const { sectionMatches } = await import('../public/voice.js');
  assert.deepEqual(cuesFromWords([{ text: 'Pre-chorus', start: 5 }]).map(x => x.kind), ['pre']);
  assert.equal(sectionMatches('Pre-Chorus', 'pre', null), true);
  assert.equal(sectionMatches('Pre-Chorus', 'refren', null), false);
  assert.equal(sectionMatches('Prerefren', 'pre', null), true);
  assert.equal(sectionMatches('Chorus 2', 'refren', 2), true);
});

test('every piece of the guide is a row: an announcement not understood is shown, unticked; a count-in is not', () => {
  const h = cuesFromWords([{ text: 'Verse one', start: 2, piece: true }, { text: 'Thursday', start: 20, piece: true }, { text: 'One, two, three, four', start: 1, piece: true }]);
  assert.deepEqual(h.map(x => [x.kind, x.t]), [['strofa', 2], ['?', 20]]);
  const [p] = proposeSections([h[1]], { grid: G, duration: 60, label: () => '' });
  assert.equal(p.use, false); assert.match(p.why.join(' '), /„Thursday”: nu știu ce secțiune anunță/);
});

test('fillGaps: the guide understood only at the start → the rest from its pauses, in the song order', () => {
  const props = [{ t: 2, label: 'Intro', conf: 0.9, why: [], use: true }, { t: 24, label: 'Verse 1', conf: 0.9, why: [], use: true }];
  const names = ['Intro', 'Verse 1', 'Chorus', 'Verse 2', 'Chorus', 'Bridge'];
  const out = fillGaps(props, [2, 24, 26, 60, 95, 130, 170, 200], names, { duration: 240 });
  assert.deepEqual(out.map(p => p.label), ['Intro', 'Verse 1', 'Chorus', 'Verse 2', 'Chorus', 'Bridge']);
  const ts = out.slice(2).map(p => p.t); assert.ok(ts[0] > 24 && ts.every((t, i) => !i || t > ts[i - 1]));   // after the voice's cues, in order
  assert.ok(out.slice(2).every(p => p.conf <= 0.45));
  assert.equal(fillGaps(props.concat([{ t: 200, label: 'Bridge', why: [] }]), [230], names, { duration: 240 }).length, 3);   // already covered: unchanged
});
