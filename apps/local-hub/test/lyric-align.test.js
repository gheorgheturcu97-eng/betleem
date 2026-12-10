// ✦ 2026-12-04: the slides after the voice: the guide places the sections, the sung words fix and fill the rest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { score, wordsOf, bestMatch, vocalRuns, mergeSections, placeSlides, alignSong, snapOnset } from '../public/lyric-align.js';

const SONG = [
  { label: 'Strofa 1', lines: ['Tăcere-n infinit', 'Se naște un erou', 'Se-aude un ecou printre șoapte', 'Să fie pace peste noi'] },
  { label: 'Refren', lines: ['Azi s-a născut lumina lumii', 'Cerul cântă osanale', 'Isus, Isus', 'Lumina lumii ești'] },
  { label: 'Strofa 2', lines: ['Păstori pe câmp veghează', 'O stea le arată drumul', 'Îngerii vestesc', 'Bucurie mare'] },
  { label: 'Bridge', lines: ['Slavă, slavă', 'Domnului în ceruri'] },
];
const slidesOf = l => { const s = SONG.find(x => x.label === l); return s ? [{ lines: s.lines.slice(0, 2) }, { lines: s.lines.slice(2) }] : []; };
const G = { bar: 2, beat: 0.5, off: 0 };               // 120 BPM, 4/4

test('the words Whisper hears in singing still find their line', () => {
  assert.ok(score(wordsOf('azi sa nascut lumina lumi'), wordsOf('Azi s-a născut lumina lumii')) > 0.7);
  assert.ok(score(wordsOf('pastori pe camp vegheaza'), wordsOf('Azi s-a născut lumina lumii')) < 0.2);
  const m = bestMatch('cerul canta osanale isus isus', SONG);
  assert.deepEqual([m.label, m.line, m.last], ['Refren', 1, 2], 'one phrase, two lines');
});

test('runs: a section sung, then the chorus twice (a repeat is a new run)', () => {
  const ph = [
    { a: 10, b: 13, text: 'Tacere in infinit' }, { a: 13.5, b: 16, text: 'se naste un erou' }, { a: 18, b: 21, text: 'Se aude un ecou printre soapte' },
    { a: 26, b: 29, text: 'Azi sa nascut lumina lumii' }, { a: 30, b: 33, text: 'Cerul canta osanale' },
    { a: 42, b: 45, text: 'Azi s-a nascut lumina lumii' }, { a: 46, b: 48, text: 'cerul canta' },
    { a: 50, b: 51, text: 'Thank you.' },
  ];
  const r = vocalRuns(ph, SONG);
  assert.deepEqual(r.map(x => [x.label, x.t, x.first]), [['Strofa 1', 10, 0], ['Refren', 26, 0], ['Refren', 42, 0]]);
  assert.deepEqual(r[0].hits.map(h => h.line), [0, 1, 2]);
});

test('the voice confirms the guide, fixes what it did not understand, adds what it did not announce', () => {
  const guide = [
    { t: 2, label: 'Intro', conf: 0.9 },                      // instrumental: no voice, kept
    { t: 8, label: 'Strofa 1', conf: 0.9 },                   // confirmed by the voice
    { t: 24, label: '', conf: 0.2, why: ['am auzit „course”'] },  // not understood: the voice says Refren
  ];
  const runs = vocalRuns([
    { a: 10, b: 13, text: 'Tacere in infinit' }, { a: 13.5, b: 16, text: 'se naste un erou' },
    { a: 26, b: 29, text: 'Azi sa nascut lumina lumii' }, { a: 30, b: 33, text: 'Cerul canta osanale' },
    { a: 50.2, b: 53, text: 'Pastori pe camp vegheaza' }, { a: 54, b: 57, text: 'o stea le arata drumul' },
  ], SONG);
  const s = mergeSections(guide, runs, { grid: G, duration: 120 });
  assert.deepEqual(s.map(x => [x.label, x.t, x.src]), [['Intro', 2, 'ghid'], ['Strofa 1', 8, 'ghid+voce'], ['Refren', 24, 'ghid+voce'], ['Strofa 2', 50, 'voce']]);
  assert.ok(s[1].conf >= 0.95 && s[1].why.includes('confirmat de voce'));
  assert.match(s[2].why[0], /ghidul: neînțeles, vocea cântă Refren/);
  assert.equal(s[3].bar, 26, 'the bar where the singing starts');
});

test('a voice section never lands on top of a guide section; a clear voice names it, a weak one leaves the guide name', () => {
  // 9 Dec 2026 (A6, „Prințul Păcii”): the pack's names are not the lyrics' names; two lines clearly sung are the slides
  const runs = vocalRuns([{ a: 21, b: 24, text: 'Azi sa nascut lumina lumii' }, { a: 25, b: 28, text: 'Cerul canta osanale' }], SONG);
  const s = mergeSections([{ t: 20, label: 'Bridge', conf: 0.9 }], runs, { grid: G, duration: 120 });
  assert.deepEqual(s.map(x => x.label), ['Refren']); assert.equal(s.length, 1);
  const weak = vocalRuns([{ a: 21, b: 24, text: 'Azi sa nascut lumina lumii' }], SONG);
  assert.deepEqual(mergeSections([{ t: 20, label: 'Bridge', conf: 0.9 }], weak, { grid: G, duration: 120 }).map(x => x.label), ['Bridge']);
});

test('no lyrics where the Vocals track is silent: the band plays the chorus before anyone sings', () => {
  const sections = [{ label: 'Refren', lines: ['Azi s-a nascut lumina lumii', 'Cerul canta osanale'] }], slidesOf = l => [{ lines: sections.find(x => x.label === l).lines }];
  const onsets = [40, 42, 44, 46, 48, 50, 52, 54, 56, 58];       // the voice comes in at 40
  const res = alignSong({ guide: [{ t: 10, label: 'Refren', conf: 0.9 }, { t: 40, label: 'Refren', conf: 0.9 }], phrases: [], sections, slidesOf, duration: 70, onsets });
  assert.deepEqual(res.map(x => x.t), [40], 'the chorus at 10 s is only the band');
  const intro = alignSong({ guide: [{ t: 0, label: 'Intro', conf: 0.9 }, { t: 40, label: 'Refren', conf: 0.9 }], phrases: [], sections: [...sections, { label: 'Intro', lines: ['(titlul)'] }], slidesOf: l => [{ lines: ['x'] }], duration: 70, onsets });
  assert.deepEqual(intro.map(x => x.label), ['Intro', 'Refren'], 'an intro keeps its place');
});

test('the slides: each a moment before its first line is sung; one not heard goes between its neighbours', () => {
  const runs = vocalRuns([
    { a: 10, b: 13, text: 'Tacere in infinit' }, { a: 13.5, b: 16, text: 'se naste un erou' }, { a: 18.3, b: 21, text: 'Se aude un ecou printre soapte' },
  ], SONG);
  const secs = mergeSections([{ t: 8, label: 'Strofa 1', conf: 0.9 }, { t: 24, label: 'Refren', conf: 0.9 }], runs, { grid: G, duration: 60 });
  const p = placeSlides(secs, slidesOf, { grid: G, duration: 60 });
  assert.deepEqual(p[0].map(x => [x.t, x.found]), [[8, true], [18.05, true]], 'line 3 sung at 18.3 → the slide a quarter of a second before (half a beat at most), not rounded to the beat');
  assert.deepEqual(p[1].map(x => x.found), [false, false]);
  assert.ok(p[1][1].t > 24 && p[1][1].t < 60, 'no voice: spread in the section');
  const all = alignSong({ guide: [{ t: 8, label: 'Strofa 1', conf: 0.9 }], phrases: [{ a: 10, b: 13, text: 'Tacere in infinit' }, { a: 18.3, b: 21, text: 'Se aude un ecou printre soapte' }], sections: SONG, slidesOf, grid: G, duration: 60 });
  assert.match(all[0].why.join(' '), /slide-uri după voce: 2 din 2/);
});

test('where the voice really starts: the rise of the loudness near Whisper\'s time', () => {
  const rms = new Array(200).fill(0.001); for (let i = 64; i < 120; i++) rms[i] = 0.2;   // the singing starts at 3.2 s
  assert.equal(snapOnset(3.6, rms), 3.2);
  assert.equal(snapOnset(8, rms), 8, 'nothing near: Whisper\'s time');
});

test('the sung phrases from the loudness: a breath ends one; a long one is cut where it is quietest; Whisper\'s loops squashed', async () => {
  const { phrasesOf } = await import('../public/lyric-align.js');
  const rms = new Array(600).fill(0.001);
  for (const [a, b] of [[20, 60], [70, 100], [200, 480]]) for (let i = a; i < b; i++) rms[i] = 0.3;
  rms[340] = 0.05;                                       // a softer moment inside the long phrase (10–24 s)
  const p = phrasesOf(rms);
  assert.deepEqual(p.slice(0, 2), [{ a: 1, b: 3 }, { a: 3.5, b: 5 }]);
  assert.deepEqual(p.slice(2).map(x => [x.a, x.b]), [[10, 17], [17, 24]]);
  assert.deepEqual(wordsOf('Lumina lumii esti de la de la de la de la de la'), ['lumina', 'lumii', 'esti', 'de', 'la']);
});

test('in a section, the phrases follow the lines in order: one heard badly still gets its line from its place', async () => {
  const { alignLines } = await import('../public/lyric-align.js');
  const P = [{ a: 8, text: 'Tot ce ran din finit' }, { a: 11.1, text: 'Se n-aste un nero' }, { a: 14.1, text: 'Se abut de un echoprint resoate' }, { a: 18.1, text: 'Sofie pe iub sa te nu-i' }];
  const h = alignLines(P, SONG[0].lines);
  assert.deepEqual(h.map(x => [x.line, x.t]), [[0, 8], [1, 11.1], [2, 14.1], [3, 18.1]]);
  const withAdlib = alignLines([{ a: 1, text: 'Tacere in infinit' }, { a: 3, text: 'yeah yeah oh' }, { a: 5, text: 'se naste un erou' }], SONG[0].lines);
  assert.deepEqual(withAdlib.map(x => [x.line, x.t]), [[0, 1], [1, 5]], 'an ad-lib is skipped');
});

test('chords inside the words of the lyrics („năs[D]cut”) do not cut them', () => {
  assert.deepEqual(wordsOf('Azi s-a năs[D]cut lumina [Bm]lumii'), ['azi', 'nascut', 'lumina', 'lumii']);
});

test('a line of the section before, sung over the border, is not taken as a slide of the next one', () => {
  const secs = [{ t: 0, label: 'Refren', conf: 0.9, why: [] }, { t: 40, label: 'Strofa 2', conf: 0.9, why: [] }];
  const P = [{ a: 2, b: 4, text: 'Azi s-a nascut lumina lumii' }, { a: 40, b: 42, text: 'Lumina lumii esti' }];
  const p = placeSlides(secs, slidesOf, { grid: G, duration: 80, phrases: P });
  assert.equal(p[1][0].found, false);
  assert.equal(p[0][0].found, true);
});

test('9 Dec 2026: two lines sung without a breath (one Whisper phrase): the second line gets its own time, on the voice', async () => {
  const { alignLines, onsetsOf } = await import('../public/lyric-align.js');
  // one phrase 10–18 s = lines 1+2 of Strofa 1; the voice dips at 13.6 s (between „infinit” and „se naște”)
  const P = [{ a: 10, b: 18, text: 'Tacere in infinit se naste un erou' }, { a: 19, b: 23, text: 'Se aude un ecou printre soapte' }];
  const h = alignLines(P, SONG[0].lines, { onsets: [10, 13.6, 19] });
  assert.deepEqual(h.map(x => [x.line, x.t]), [[0, 10], [1, 13.6], [2, 19]]);
  assert.equal(h[1].inside, true);
  const noOnsets = alignLines(P, SONG[0].lines);
  assert.ok(noOnsets[1].t > 12 && noOnsets[1].t < 15, 'without onsets: by where its words are in the phrase');
  // the slide that starts with line 3 when lines 2+3 are one phrase: before, it went to a guessed place
  const secs = [{ t: 8, label: 'Strofa 1', conf: 0.9, why: [] }];
  const P2 = [{ a: 10, b: 13, text: 'Tacere in infinit' }, { a: 13.5, b: 21, text: 'se naste un erou se aude un ecou printre soapte' }];
  const pl = placeSlides(secs, slidesOf, { grid: G, duration: 40, phrases: P2, onsets: [10, 13.5, 16.9] });
  assert.deepEqual(pl[0].map(x => [x.t, x.found]), [[8, true], [16.65, true]], 'line 3 starts at the dip 16.9 → slide 0.25 s before');
});

test('9 Dec 2026: the places where the voice starts again: after a breath and at a clear dip', async () => {
  const { onsetsOf } = await import('../public/lyric-align.js');
  const rms = new Array(400).fill(0.001);
  for (let i = 20; i < 100; i++) rms[i] = 0.3;           // 1–5 s
  for (let i = 103; i < 200; i++) rms[i] = 0.3;          // a short breath (0.15 s) → 5.15 s
  for (let i = 200; i < 300; i++) rms[i] = 0.3;
  rms[249] = 0.06; rms[250] = 0.02; rms[251] = 0.06;     // no silence, but a dip at 12.5 s → the rise at 12.55 s
  assert.deepEqual(onsetsOf(rms), [1, 5.15, 12.55]);
});

test('9 Dec 2026: a slide the voice did not understand goes where the voice starts again, not at an even spread', () => {
  const secs = [{ t: 0, label: 'Strofa 2', conf: 0.9, why: [] }, { t: 40, label: 'Bridge', conf: 0.9, why: [] }];
  const P = [{ a: 2, b: 6, text: 'Pastori pe camp vegheaza' }];      // the second slide („Îngerii vestesc”) was not heard
  const p = placeSlides(secs, slidesOf, { grid: G, duration: 80, phrases: P, onsets: [2, 7, 23.4] });
  assert.equal(p[0][1].found, false);
  assert.equal(p[0][1].t, 23.15, 'on the voice at 23.4 (the even spread would say 20)');
});
