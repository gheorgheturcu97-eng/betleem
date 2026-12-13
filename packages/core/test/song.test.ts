import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseSong, stripChords, transpose, transposeChord, keyDistance, toSlides, arrange,
  isChordLine, chordsOverToChordPro, normalizeImported, readMeta, standardizeLabels, standardLabel, spokenKey, spokenSongs, spokenStructure, listedSongs, capLines,
  sectionSpans, joinSections, collapseArrangement, labelBlankSplits, isBandLine, hallLine, toggleBandLines, chordLineToHtml, similarSongs, alignEnglish, arrangementIndexes, remapArrangement, healArrangement } from '../src/song.ts';

const SONG = `{title: Mare e Domnul}
{key: G}
Strofa 1:
[G]Mare e [D]Domnul și [Em]vrednic de laudă
[C]Mare e [D]Domnul în [G]cetatea Sa

Refren:
[C]Aleluia, [D]aleluia
[Em]Slavă Lui în [C]veci
[G]Aleluia, [D]aleluia
[C]Domnul e [D]Rege
[G]Domnul e Rege`;

test('parseSong finds labelled sections and skips metadata', () => {
  const s = parseSong(SONG);
  assert.equal(s.length, 2);
  assert.equal(s[0].label, 'Strofa 1');
  assert.equal(s[1].label, 'Refren');
  assert.equal(s[1].lines.length, 5);
});

test('readMeta reads key', () => {
  assert.equal(readMeta(SONG).key, 'G');
});

test('stripChords leaves clean lyrics', () => {
  assert.equal(stripChords('[G]Mare e [D]Domnul'), 'Mare e Domnul');
});

test('transpose up and down, slash chords, flats', () => {
  assert.equal(transposeChord('G', 2), 'A');
  assert.equal(transposeChord('F#m7/C#', 1), 'Gm7/D');
  assert.equal(transposeChord('Bb', 2), 'C');
  assert.equal(transposeChord('C', -1, true), 'B');
  assert.equal(transposeChord('D', 1, true), 'Eb');
  assert.equal(transpose('[G]Mare [D/F#]e', 2), '[A]Mare [E/G#]e');
});

test('keyDistance', () => {
  assert.equal(keyDistance('G', 'A'), 2);
  assert.equal(keyDistance('A', 'G'), 10);
  assert.equal(keyDistance('Em', 'Gm'), 3);
});

test('toSlides splits long sections evenly', () => {
  const slides = toSlides(parseSong(SONG), 4);
  // verse 2 lines -> 1 slide; chorus 5 lines -> 3+2
  assert.deepEqual(slides.map(s => s.lines.length), [2, 3, 2]);
  assert.equal(slides[1].label, 'Refren');
});

test('arrange repeats sections by label', () => {
  const a = arrange(parseSong(SONG), ['Strofa 1', 'Refren', 'refren']);
  assert.equal(a.length, 3);
  assert.equal(a[2].label, 'Refren');
});

test('isChordLine recognises chord rows only', () => {
  assert.ok(isChordLine('G       D/F#    Em7   Csus4'));
  assert.ok(!isChordLine('Mare e Domnul'));
  assert.ok(!isChordLine('A venit Isus'));
});

test('chordsOverToChordPro places chords at their columns', () => {
  // D sits at column 7, exactly above "Domnul"
  assert.equal(chordsOverToChordPro('G      D\nMare e Domnul'), '[G]Mare e [D]Domnul');
  // chord past the end of the lyric line is kept at the end
  assert.equal(chordsOverToChordPro('G           D    Em\nMare e'), '[G]Mare e      [D]     [Em]');
  // a chord row with nothing under it stays as an instrumental line
  assert.equal(chordsOverToChordPro('G  D  Em\n\nStrofa'), '[G] [D] [Em]\n\nStrofa');
});

test('normalizeImported fixes Romanian cedilla diacritics and converts chords', () => {
  const t = normalizeImported('C\nŞi ţie\n\n\n\nRefren');
  assert.equal(t, 'Strofa 1:\n[C]Și ție', 'a block with no name gets one; an empty label is dropped');
});

test('labelStanzas turns site numbering into section labels', async () => {
  const { labelStanzas } = await import('../src/song.ts');
  assert.equal(labelStanzas('1. Ce se-aude\nÎn tăcere\n\nR1: Sfânt și vrednic\nGlorios\n\nR:\nMaranata'),
    'Strofa 1:\nCe se-aude\nÎn tăcere\n\nRefren 1:\nSfânt și vrednic\nGlorios\n\nRefren:\nMaranata');
  // chords before the number stay with the line; numbers inside a stanza are left alone
  assert.equal(labelStanzas('[D]1. Curând\n2. nu e label'), 'Strofa 1:\n[D]Curând\n2. nu e label');
});

// Real shapes from resursecrestine.ro (Nov 2026): a bare chord line above a wrapped line,
// aligned chords, "/:" repeat marks, no diacritics in places, different section order.
const RC_SHEET = `C
Pe câmpul de război Tu ești cu
mine,
Am
Mă-mbărbătezi să lupt ca un
viteaz.

  F                  C
/: Biruitor eu voi umbla,
Am                           G
Nu e dusman impotriva sa-mi stea!
F                       C
Tu mă conduci cu dreapta Ta,
Am                  G
Isuse, a Ta e victoria!  :/`;

const OURS = `Strofa 3:
Biruitor eu voi umbla
Nu e dușman împotrivă să-mi stea
Tu mă conduci cu dreapta Ta
Isuse a Ta e victoria

Strofa 1:
Pe câmpul de război Tu ești cu mine
Mă-mbărbătezi să lupt ca un viteaz
Îmi pui în mână sabia și scutul`;

test('applyChords puts website chords on our own lyrics', async () => {
  const { applyChords, guessKey } = await import('../src/song.ts');
  const sheet = normalizeImported(RC_SHEET);
  const r = applyChords(OURS, sheet);
  const lines = r.body.split('\n');
  assert.equal(lines[1], '[F]Biruitor eu voi [C]umbla', 'chord after "/:" lands on the first word');
  assert.equal(lines[2], '[Am]Nu e dușman împotrivă să-mi [G]stea', 'our diacritics kept, chords matched without them');
  assert.equal(lines[4], '[Am]Isuse a Ta e [G]victoria');
  assert.equal(lines[7], '[C]Pe câmpul de război Tu ești cu mine', 'bare chord line above lyrics');
  assert.equal(lines[9], 'Îmi pui în mână sabia și scutul', 'lines missing on the website stay as they were');
  assert.equal(lines[0], 'Strofa 3:', 'labels untouched');
  assert.ok(r.match > 0.8 && r.match < 1, 'match ratio ' + r.match);
  assert.equal(r.chords, 10);
  assert.equal(guessKey(r.body), 'C', 'F C Am G … C: the key from all the chords (G is not in F), not the first chord');
});

test('applyChords does not touch lines that already have chords', async () => {
  const { applyChords } = await import('../src/song.ts');
  assert.equal(applyChords('[D]Mare e Domnul', '[G]Mare e Domnul').body, '[D]Mare e Domnul');
});

test('rankSongs: no diacritics, any word order, small typos, title first', async () => {
  const { rankSongs } = await import('../src/song.ts');
  const songs = [
    { title: 'Iubirea Ta este atât de mare', body: 'Iubirea Ta' },
    { title: 'Biruitor', body: 'Pe câmpul de război Tu ești cu mine' },
    { title: 'Ancora', body: 'Ești ancora mea, biruitor în viață' },
  ];
  assert.deepEqual(rankSongs(songs, 'atat de mare iubirea').map(s => s.title), ['Iubirea Ta este atât de mare']);
  assert.deepEqual(rankSongs(songs, 'razboi campul').map(s => s.title), ['Biruitor'], 'lyrics, other order, no diacritics');
  assert.deepEqual(rankSongs(songs, 'biruitr').map(s => s.title), ['Biruitor', 'Ancora'], 'one typo; title match ranks first');
  assert.deepEqual(rankSongs(songs, 'biru').map(s => s.title), ['Biruitor', 'Ancora'], 'start of a word');
  assert.deepEqual(rankSongs(songs, 'xyz'), []);
});

test('sectionKind and colors', async () => {
  const { sectionKind, sectionColor } = await import('../src/song.ts');
  assert.equal(sectionKind('Strofa 2'), 'verse');
  assert.equal(sectionKind('Refren 1'), 'chorus');
  assert.equal(sectionKind('Pre-refren'), 'prechorus');
  assert.equal(sectionKind('Punte'), 'bridge');
  assert.equal(sectionKind('Final'), 'outro');
  assert.notEqual(sectionColor('Refren'), sectionColor('Strofa 1'));
});

test('setSectionLabel renames or adds a label above a block', async () => {
  const { setSectionLabel, parseSong } = await import('../src/song.ts');
  const body = 'Strofa 1:\n[G]Unu\nDoi\n\nTrei\nPatru';
  assert.equal(setSectionLabel(body, ['[G]Unu', 'Doi'], 'Refren'), 'Refren:\n[G]Unu\nDoi\n\nTrei\nPatru');
  const added = setSectionLabel(body, ['Trei', 'Patru'], 'Bridge');
  assert.deepEqual(parseSong(added).map(s => s.label), ['Strofa 1', 'Bridge']);
  assert.equal(setSectionLabel(body, ['Nu exista'], 'Refren'), body);
});

test('setSlideLabel gives one slide of a long section its own tag', async () => {
  const { setSlideLabel, parseSong, toSlides } = await import('../src/song.ts');
  const body = 'Strofa 1:\nA\nB\nC\nD';
  const lines = ['A', 'B', 'C', 'D'];
  const out = setSlideLabel(body, lines, 2, 4, 'Refren', 'Strofa 1');
  assert.deepEqual(parseSong(out).map(s => [s.label, s.lines.join('')]), [['Strofa 1', 'AB'], ['Refren', 'CD']]);
  const mid = setSlideLabel('Refren:\n1\n2\n3\n4\n5\n6', ['1', '2', '3', '4', '5', '6'], 2, 4, 'Bridge', 'Refren');
  assert.deepEqual(parseSong(mid).map(s => s.label), ['Refren', 'Bridge', 'Refren']);
  assert.equal(toSlides(parseSong(mid), 2).length, 3, 'still one slide per part');
});

test('arrangement by section number, and renumbering after a split', async () => {
  const { arrange, parseSong, arrangementIndexes, expandArrangement } = await import('../src/song.ts');
  const secs = parseSong('Strofa 1:\nA\n\nRefren:\nB\n\nC');
  assert.deepEqual(arrange(secs, ['#2', 'Refren', '#0', '#9']).map(s => s.lines[0]), ['C', 'B', 'A']);
  assert.deepEqual(arrangementIndexes(secs, ['Refren', 'Strofa 1', 'nimic']), ['#1', '#0']);
  assert.deepEqual(arrangementIndexes(secs, null), ['#0', '#1', '#2']);
  assert.deepEqual(expandArrangement(['#1', '#0', '#2', '#1'], 1, 2), ['#1', '#2', '#0', '#3', '#1', '#2']);
});

test('autoLabel finds the chorus and numbers the verses', async () => {
  const { autoLabel, parseSong } = await import('../src/song.ts');
  const body = 'Unu doi trei patru\nCinci sase\n\n[G]Aleluia slava Lui\nIn veci de veci amin\n\nSapte opt noua zece\nUnspe doispe\n\nAleluia slava Lui\nIn veci de veci amin';
  assert.deepEqual(parseSong(autoLabel(body)).map(s => s.label), ['Strofa 1', 'Refren', 'Strofa 2', 'Refren']);
  assert.equal(parseSong(autoLabel(body))[1].lines[0], '[G]Aleluia slava Lui', 'chords kept');
  const r = autoLabel('Prima strofa aici acum\n\nR: Sfant sfant sfant Domnul\nEste vrednic');
  assert.deepEqual(parseSong(r).map(s => s.label), ['Strofa 1', 'Refren']);
  assert.equal(parseSong(r)[1].lines[0], 'Sfant sfant sfant Domnul', '"R:" mark removed');
  assert.deepEqual(parseSong(autoLabel('Bridge:\nX y z\n\nA b c d')).map(s => s.label), ['Bridge', 'Strofa 1'], 'existing names kept');
});

test('arrange by name takes the following sections with the same name', async () => {
  const { arrange, parseSong } = await import('../src/song.ts');
  const secs = parseSong('Strofa 1:\nA\n\nStrofa 1:\nB\n\nRefren:\nC');
  assert.deepEqual(arrange(secs, ['Refren', 'Strofa 1']).map(s => s.lines[0]), ['C', 'A', 'B']);
});

test('labels go on the right copy of a repeated block', async () => {
  const { setSectionLabel, parseSong, occurrenceOf } = await import('../src/song.ts');
  const body = 'Strofa 1:\nA\n\nR\n\nB\n\nR';
  const secs = parseSong(body);
  assert.equal(occurrenceOf(secs, 3), 1);
  assert.deepEqual(parseSong(setSectionLabel(body, ['R'], 'Refren', 1)).map(s => s.label), ['Strofa 1', '', '', 'Refren']);
});

test('autoLabel does not reuse names and follows named copies', async () => {
  const { autoLabel, parseSong } = await import('../src/song.ts');
  const body = 'Strofa 1:\nUnu doi trei patru\n\nRefren 1:\nSlava slava aleluia amin\n\nCinci sase sapte opt\n\nSlava slava aleluia amin';
  assert.deepEqual(parseSong(autoLabel(body)).map(s => s.label), ['Strofa 1', 'Refren 1', 'Strofa 2', 'Refren 1']);
});

test('lyric sites: marks become tags, repeat marks go away, chorus after every verse', async () => {
  const { normalizeImported, autoArrangement, parseSong, stripRepeatMarks } = await import('../src/song.ts');
  const site = '1. Ce se-aude\nÎn tăcere\n\nR: /: Sfânt și vrednic\nGlorios :/\n\n2. A doua\nRând\n\nStr3 A treia\nrând (x2)\n\nBridge: Punte aici\ngata\n\nFinalul vine curând';
  const n = normalizeImported(site);
  assert.deepEqual(parseSong(n).map(s => s.label), ['Strofa 1', 'Refren', 'Strofa 2', 'Strofa 3', 'Bridge', 'Strofa 4']);
  assert.ok(!/\/:|:\/|x2/.test(n), 'no repeat marks left');
  assert.equal(parseSong(n)[1].lines[0], 'Sfânt și vrednic');
  assert.deepEqual(autoArrangement(n), ['#0', '#1', '#2', '#1', '#3', '#1', '#4', '#1', '#5', '#1']);
  assert.equal(stripRepeatMarks('[A]/:[E] S-a născut'), '[A][E]S-a născut');
  assert.equal(autoArrangement('Strofa 1:\nA\n\nRefren:\nB\n\nStrofa 2:\nC\n\nRefren:\nB'), null, 'already written out');
});

test('autoLabel: pre-chorus before each chorus, bridge late, B: is a bridge', async () => {
  const { autoLabel, parseSong, normalizeImported } = await import('../src/song.ts');
  const V = n => n === 'a' ? 'Noaptea nu va domni\nRaul se va sfarsi' : 'Peste toti va domni\nSi nu se va sfarsi niciodata';
  const P = 'Si acum ne ridicam\nspre cer privim';
  const C = 'Aleluia slava Lui\nIn veci de veci amin';
  const body = [V('a'), P, C, V('b'), P, C, 'Doar Tu esti Domn\nDoar Tu esti Rege\nPentru totdeauna', C].join('\n\n');
  assert.deepEqual(parseSong(autoLabel(body)).map(s => s.label), ['Strofa 1', 'Pre-refren', 'Refren', 'Strofa 2', 'Pre-refren', 'Refren', 'Bridge', 'Refren']);
  assert.deepEqual(parseSong(normalizeImported('1. Unu doi trei\npatru\n\nB: Punte aici\nsi aici')).map(s => s.label), ['Strofa 1', 'Bridge']);
});

import { fillChords, syllableStarts, chordsOnSameSyllables } from '../src/song.ts';

test('chords on every verse and chorus: the same syllables as the first one', () => {
  assert.deepEqual(syllableStarts('Mare e Domnul'), [0, 2, 5, 7, 10]);
  assert.equal(chordsOnSameSyllables('[G]Mare e [D]Domnul în [Em]slavă', 'Tare e Domnul în ceruri'), '[G]Tare e [D]Domnul în [Em]ceruri');
  const body = `Strofa 1:\n[G]Tu ești [D]Domnul\n[Em]Tu ești [C]Rege\n\nRefren:\n[C]Aleluia [D]Doamne\n\nStrofa 2:\nEu sunt robul\nTu ești Tatăl\n\nRefren:\nAleluia Doamne\n\nBridge:\nNumai Tu`;
  const r = fillChords(body);
  assert.equal(r.filled, 2, 'verse 2 and the second chorus; the bridge has no model, it stays as it was');
  assert.match(r.body, /Strofa 2:\n\[G\]Eu sunt \[D\]robul\n\[Em\]Tu ești \[C\]Tatăl/);
  assert.match(r.body, /Refren:\n\[C\]Aleluia \[D\]Doamne\n\nBridge:\nNumai Tu$/);
  assert.equal(fillChords('Strofa 1:\nfără acorduri').filled, 0, 'a song without chords is left alone');
  assert.equal(fillChords(r.body).body, r.body, 'running it again changes nothing');
  assert.match(normalizeImported(body), /Strofa 2:\n\[G\]Eu sunt/, 'imports get it too');
  // a band-only line stays a band-only line: no chord is put inside it (the hall would start to see "Instrumental")
  const band = fillChords('Strofa 1:\n[G]Tu ești [D]Domnul\n\nInstrumental\n\nStrofa 2:\nEu sunt robul\n> Ooo ooo').body;
  assert.match(band, /\n\nInstrumental\n\n/); assert.match(band, /\[G\]Eu sunt \[D\]robul\n> Ooo ooo$/);
  assert.equal(hallLine(band.split('\n')[3]), '', 'still hidden from the hall');
});

import { chordName, splitInlineLabels } from '../src/song.ts';

test('lower-case minor chords and section names written on the same line', () => {
  assert.equal(chordName('f'), 'Fm'); assert.equal(chordName('c#7'), 'C#m7'); assert.equal(chordName('h'), 'Bm'); assert.equal(chordName('Ab'), 'Ab');
  assert.ok(isChordLine('Eb f Db Ab')); assert.ok(isChordLine('f')); assert.ok(!isChordLine('Este Isus, Mesia!'));
  assert.equal(splitInlineLabels('Intro: Ab Db'), 'Intro:\nAb Db');
  assert.equal(splitInlineLabels('Ab   f\nR: Cel născut'), 'Refren:\nAb f\nCel născut');
  const out = normalizeImported('Intro: Ab Db Ab Db\n\nAb\nCine-i pruncul\nf\nMagi, păstori\n\nEb f\nPre: Isus S-a născut');
  assert.match(out, /^Intro:\n\[Ab\] \[Db\] \[Ab\] \[Db\]/);
  assert.match(out, /\[Fm\]Magi, păstori/);
  assert.match(out, /Pre-refren:\n\[Eb\]/);
  assert.ok(!/^f$/m.test(out), 'no chord letter left as a line of words');
});

test('half-converted chord lines, bars and "B:" leave the words alone', () => {
  const out = normalizeImported('Strofa 1:\nA                 [F]e\nCELUI CE ȘADE PE TRON\n\nIntro:\n|G - - -|C - G -|\n\nRefren:\nB: [G]Sfânt, Sfânt');
  assert.match(out, /\[A\]CELUI/); assert.ok(!/^A\s+\[F\]e$/m.test(out));
  assert.match(out, /\[\|G\] \[-\] \[-\] \[-\|C\] \[-\] \[G\] \[-\|\]/, 'the bars stay for the stage');
  assert.match(out, /Bridge:\n\[G\]Sfânt, Sfânt/);
  assert.equal(chordName('b'), 'Bm');
});

test('standard names like ProPresenter: Strofa → Verse, Refren → Chorus, Final → Ending; words stay', () => {
  const body = 'Strofa 1:\nA [G]b\n\nRefren:\nC d\n\nPre-refren:\nE\n\nFinal:\nF';
  const out = standardizeLabels(body);
  assert.equal(out, 'Verse 1:\nA [G]b\n\nChorus:\nC d\n\nPre-Chorus:\nE\n\nEnding:\nF');
  assert.equal(standardLabel('Refren 2'), 'Chorus 2'); assert.equal(standardLabel('Strofa'), 'Verse 1'); assert.equal(standardLabel('Tag'), 'Tag');
  assert.deepEqual(parseSong(out).map(s => s.label), ['Verse 1', 'Chorus', 'Pre-Chorus', 'Ending']);
});

test('🎤 a spoken program: songs with their keys, in order', () => {
  const titles = ['Mii de laude (Lauda Celui ce a biruit)', 'Psalmul 8', 'Aleluia', 'Numele lui e Isus', 'Tu ești vrednic'];
  const r = spokenSongs('Pune mii de laude în G, apoi psalmul 8 în re, după aceea numele lui e Isus în la minor și apoi o cântare care nu există', titles);
  assert.deepEqual(r.picks.map(p => [titles[p.index], p.key]), [['Mii de laude (Lauda Celui ce a biruit)', 'G'], ['Psalmul 8', 'D'], ['Numele lui e Isus', 'Am']]);
  assert.equal(r.missed.length, 1);
  assert.equal(spokenKey('aleluia în fa diez').key, 'F#');
  assert.equal(spokenKey('aleluia tonul B bemol').key, 'Bb');
});

test('🎤 a spoken structure: verse 1, chorus, verse 2, chorus twice, bridge, ending', () => {
  const secs = parseSong('Strofa 1:\na\n\nStrofa 2:\nb\n\nPre-refren:\nc\n\nRefren:\nd\n\nPunte:\ne\n\nFinal:\nf');
  const r = spokenStructure('strofa unu, refren, a doua strofă, pre refren, refrenul de două ori, bridge și apoi final', secs);
  assert.deepEqual(r.order, ['#0', '#3', '#1', '#2', '#3', '#3', '#4', '#5']);
  assert.deepEqual(spokenStructure('strofa, refren, strofa, refren', secs).order, ['#0', '#3', '#1', '#3']);
});

test('📷 a song list read from a photo: numbers, keys next to the titles, headings skipped', () => {
  const titles = ['Mii de laude (Lauda Celui ce a biruit)', 'Psalmul 8', 'Aleluia', 'Numele lui e Isus'];
  const r = listedSongs('Program duminică\n29.11\n1. Mii de laude - G\n2) Psalmul 8 (D)\n• Numele lui e Isus Em\nAleluia\n', titles);
  assert.deepEqual(r.picks.map(p => [titles[p.index], p.key]), [['Mii de laude (Lauda Celui ce a biruit)', 'G'], ['Psalmul 8', 'D'], ['Numele lui e Isus', 'Em'], ['Aleluia', '']]);
});

test('🧹 every lyric line starts with a capital letter; chords, labels and empty lines stay', () => {
  assert.equal(capLines('Verse 1:\n[G]ce mare ești\n„tu ești” bun\n\n[C]  [D]  \n2 îngeri cântă\nȘtiu deja'), 'Verse 1:\n[G]Ce mare ești\n„Tu ești” bun\n\n[C]  [D]  \n2 îngeri cântă\nȘtiu deja');
});

import { chordNumber, chordLineToHtml as chordHtml } from '../src/song.ts';
test('chordNumber: the chords as numbers of the key (Nashville)', () => {
  assert.equal(chordNumber('G', 'G'), '1');
  assert.equal(chordNumber('Em', 'G'), '6m');
  assert.equal(chordNumber('D/F#', 'G'), '5/7');
  assert.equal(chordNumber('C', 'G'), '4');
  assert.equal(chordNumber('Am7', 'G'), '2m7');
  assert.equal(chordNumber('Csus4', 'C'), '1sus');
  assert.equal(chordNumber('Bb', 'F'), '4');
  assert.equal(chordNumber('A#', 'F'), '4');
  assert.equal(chordNumber('F', 'G'), 'b7');
  assert.equal(chordNumber('Em', 'Em'), '6m');             // a minor key counts from its relative major
  assert.equal(chordNumber('Gmaj7', 'G'), '1maj7');
  assert.equal(chordNumber('N.C.', 'G'), '');
  assert.equal(chordNumber('G', ''), '');
  assert.match(chordHtml('[G]Sfânt [D/F#]e', s => s, 'G'), /G <small class="nn">\(1\)<\/small>.*D\/F# <small class="nn">\(5\/7\)<\/small>/);
  assert.doesNotMatch(chordHtml('[G]Sfânt', s => s), /nn/);
});

test('✂ reflow: where the sections are, joining two of them, the arrangement by numbers renumbered', () => {
  const body = '{key: G}\nVerse 1:\n[G]Unu\nDoi\n\nVerse 1:\nTrei\nPatru\n\nChorus:\nCinci\n\nȘase';
  const sp = sectionSpans(body);
  assert.deepEqual(sp.map(x => [x.label, x.lines.length, x.start, x.end, x.labelAt]), [['Verse 1', 2, 2, 3, 1], ['Verse 1', 2, 6, 7, 5], ['Chorus', 1, 10, 10, 9], ['', 1, 12, 12, -1]]);
  assert.deepEqual(sp.map(x => x.lines), parseSong(body).map(x => x.lines), 'the same sections as parseSong');
  const j = joinSections(body, 0);
  assert.equal(j, '{key: G}\nVerse 1:\n[G]Unu\nDoi\nTrei\nPatru\n\nChorus:\nCinci\n\nȘase');
  assert.deepEqual(parseSong(j).map(x => x.label), ['Verse 1', 'Chorus', '']);
  assert.equal(joinSections(j, 1), '{key: G}\nVerse 1:\n[G]Unu\nDoi\nTrei\nPatru\n\nChorus:\nCinci\nȘase', 'an unnamed part joins the one before');
  assert.equal(joinSections(body, 3), body, 'nothing after the last one');
  assert.deepEqual(collapseArrangement(['#0', '#1', '#2', '#0', '#1', 'Chorus', '#3'], 0), ['#0', '#1', '#0', 'Chorus', '#2']);
  assert.deepEqual(collapseArrangement(['#2', '#1'], 0), ['#1', '#0'], 'the second half alone now plays the whole');
});

test('✂ a blank line inside a section is a new slide of the same section (written from the Text editor)', () => {
  const body = 'Intro fără nume\n\nVerse 1:\nUnu\nDoi\n\nTrei\nPatru\n\nChorus:\nCinci\n\nȘase';
  const out = labelBlankSplits(body);
  assert.equal(out, 'Intro fără nume\n\nVerse 1:\nUnu\nDoi\n\nVerse 1:\nTrei\nPatru\n\nChorus:\nCinci\n\nChorus:\nȘase');
  assert.deepEqual(parseSong(out).map(x => x.label), ['', 'Verse 1', 'Verse 1', 'Chorus', 'Chorus']);
  assert.equal(labelBlankSplits(out), out, 'saving twice changes nothing');
  assert.equal(labelBlankSplits('Unu\n\nDoi'), 'Unu\n\nDoi', 'a song without labels stays as written');
});

test('🎸 a line only for the band: the hall does not see it, the stage does', () => {
  for (const l of ['INSTRUMENTAL: |Bm---|F#m---|Em---|D-F#-|', '|G - - -|C - G -|', 'Instrumental', 'Solo:', 'Interludiu x2', 'Instrumental: G D Em C x2', '> Cântă doar fetele', '> [G]Încet aici'])
    assert.equal(isBandLine(l), true, l), assert.equal(hallLine(l), '', l);
  for (const l of ['[G]Mare e [D]Domnul', 'Solo Tu ești vrednic', 'A venit Domnul', 'Intro în cer', 'E viu, e viu', 'G D Em C'])
    assert.equal(isBandLine(l), false, l);
  assert.equal(hallLine('[G]Mare e [D]Domnul'), 'Mare e Domnul');
  assert.equal(stripChords('> [G]Încet aici'), 'Încet aici', 'the mark itself is never shown');
  assert.ok(!chordLineToHtml('> [G]Încet', x => x).includes('&gt;') && !chordLineToHtml('> Încet', x => x).includes('>  '));
  assert.equal(chordLineToHtml('> Încet', x => x), '<span class="ly">Încet</span>');
});

test('🎸 the Editor marks and unmarks the selected lines as band-only', () => {
  const t = 'Verse 1:\nUnu\nDoi\n\nTrei';
  const on = toggleBandLines(t, 9, 16);                       // "Unu\nDoi"
  assert.equal(on, 'Verse 1:\n> Unu\n> Doi\n\nTrei');
  assert.equal(toggleBandLines(on, 9, 20), t, 'again takes the mark off');
  assert.equal(toggleBandLines(t, 10, 10), 'Verse 1:\n> Unu\nDoi\n\nTrei', 'no selection: the line with the cursor');
  assert.equal(toggleBandLines(t, 0, 8), t, 'a label is never marked');
  assert.deepEqual(parseSong(on)[0], { label: 'Verse 1', lines: ['> Unu', '> Doi'] });
});

test('👯 the same song under another title is found by its words; a medley or a short chorus is not', () => {
  const a = 'Strofa 1:\n[G]Mare e Domnul nostru\nVrednic de laudă este El\n\nRefren:\nAleluia, Îl lăudăm\nNumele Lui e sfânt în veci';
  const b = 'Verse 1:\nMare e Domnul nostru,\nVrednic de lauda este El!\n\nChorus:\nAleluia, il laudam\nNumele Lui e sfant in veci';
  const medley = a + '\n\nStrofa 2:\nAltă cântare lipită aici\nCu versurile ei cu totul\nȘi încă un rând lung\nȘi încă unul la final\nȘi al cincilea rând nou';
  const other = 'Strofa 1:\nO cu totul altă cântare\nFără nimic în comun aici\nDoar trei rânduri diferite';
  assert.deepEqual(similarSongs([a, other, b, medley]), [[0, 2, 1]]);
  assert.deepEqual(similarSongs([a, 'Aleluia, Îl lăudăm\nNumele Lui e sfânt în veci']), [], 'two lines are not a song to compare');
});

test('🎸 only some words of a line for the band: the hall sees the line without them', () => {
  const l = '[D]Doamne, ne vei călă[Bm]uzi, <<(Fie-Ți milă!)>>';
  assert.equal(hallLine(l), 'Doamne, ne vei călăuzi,');
  assert.equal(stripChords(l), 'Doamne, ne vei călăuzi, (Fie-Ți milă!)', 'the stage keeps the words, without the marks');
  assert.ok(!chordLineToHtml(l, x => x).includes('<<'));
  assert.equal(hallLine('<<Ooo>> Doamne <<(da)>> , vino'), 'Doamne, vino');
  const t = 'Verse 1:\nDoamne, vino (acum) aici';
  const on = toggleBandLines(t, t.indexOf('(acum)'), t.indexOf('(acum)') + 6);
  assert.equal(on, 'Verse 1:\nDoamne, vino <<(acum)>> aici');
  assert.equal(toggleBandLines(on, on.indexOf('(acum)'), on.indexOf('(acum)') + 6), t, 'the same words again: the marks come off');
  assert.equal(toggleBandLines(on, on.indexOf('<<'), on.indexOf('>>') + 2), t, 'also when the marks were selected with them');
  assert.equal(toggleBandLines(t, 9, t.length), 'Verse 1:\n> Doamne, vino (acum) aici', 'the whole line selected: the line mark, as before');
});

test('🌐 English next to each block: by name, by turn when a name repeats, shared by size when written once', () => {
  const ro = parseSong('Strofa 1:\nUnu\nDoi\n\nStrofa 1:\nTrei\nPatru\n\nRefren:\nCinci\n\nFără engleză:\nȘase');
  assert.deepEqual(alignEnglish(ro, 'Verse 1:\n[G]One\nTwo\n\nVerse 1:\nThree\nFour\n\nChorus:\nFive'), [['One', 'Two'], ['Three', 'Four'], ['Five'], []]);
  assert.deepEqual(alignEnglish(ro, 'Verse 1:\nOne\nTwo\nThree\nFour\n\nChorus:\nFive'), [['One', 'Two'], ['Three', 'Four'], ['Five'], []], 'written once: shared');
  assert.deepEqual(alignEnglish(ro, 'Verse 1:\n-\n\nVerse 1:\nThree'), [[], ['Three'], [], []], 'an empty place kept with "-"');
});

test('🧩 no slide gets lost: a name in the order means all its blocks; orders by number follow the edits', () => {
  const v1 = 'Verse 1:\nUnu\nDoi\nTrei\nPatru\n\nChorus:\nCinci\nȘase\n\nVerse 2:\nȘapte\nOpt';
  const v2 = 'Verse 1:\nUnu\nDoi\n\nVerse 1:\nTrei\nPatru\n\nChorus:\nCinci\nȘase\n\nVerse 2:\nȘapte\n\nVerse 2:\nOpt';
  const a = parseSong(v1), b = parseSong(v2);
  assert.deepEqual(arrangementIndexes(b, ['Verse 1', 'Chorus', 'Verse 2', 'Chorus']), ['#0', '#1', '#2', '#3', '#4', '#2'], 'as arrange plays it');
  assert.deepEqual(arrange(b, arrangementIndexes(b, ['Verse 1', 'Chorus'])), arrange(b, ['Verse 1', 'Chorus']));
  assert.deepEqual(remapArrangement(['#0', '#1', '#2', '#1'], a, b), ['#0', '#1', '#2', '#3', '#4', '#2'], 'blocks cut in two');
  assert.deepEqual(remapArrangement(['#0', '#1', '#2', '#3', '#4', '#2'], b, a), ['#0', '#1', '#2', '#1'], 'and joined back');
  assert.deepEqual(remapArrangement(['Verse 1', '#1'], a, b), ['Verse 1', '#2'], 'names stay names');
  assert.deepEqual(remapArrangement(['#0', '#0'], a, a), ['#0', '#0'], 'a block sung twice stays twice');
  assert.deepEqual(healArrangement(['#0', '#2', '#3', '#2'], b), ['#0', '#1', '#2', '#3', '#4', '#2'], 'the lost halves come back');
  assert.deepEqual(healArrangement(['#0', '#1', '#2', '#3', '#4', '#2'], b), ['#0', '#1', '#2', '#3', '#4', '#2'], 'a whole order is left alone');
});

test('lyricCues: lines from the Ableton "Versuri" track go to the slides in order', async () => {
  const { lyricCues } = await import('../src/song.ts');
  const slides = [
    { label: 'Intro', lines: [] as string[] },
    { label: 'Strofa 1', lines: ['[G]Mare e Domnul și vrednic', 'de laudă'] },
    { label: 'Refren', lines: ['Aleluia, aleluia', 'Domnul e Rege'] },
    { label: 'Strofa 2', lines: ['Sfânt e Domnul'] },
    { label: 'Refren', lines: ['Aleluia, aleluia', 'Domnul e Rege'] },
  ];
  const r = lyricCues(slides, [
    { t: 30, text: 'Aleluia, aleluia' }, { t: 0, text: '(Intro)' }, { t: 10, text: 'Mare e Domnul si vrednic' },
    { t: 40, text: 'Sfant e Domnul' }, { t: 20, text: 'cuvânt care nu e în cântare' }, { t: 50.123, text: 'Aleluia aleluia' },
  ]);
  assert.deepEqual(r.map(c => [c.t, c.slide]), [[0, 0], [10, 1], [30, 2], [40, 3], [50.12, 4]]);
  assert.deepEqual(lyricCues(slides, []), []);
});

test('chordLineToHtml: on the stage a line breaks between words, never inside one', () => {
  const id = (s: string) => s;
  const old = chordHtml('[G]Sfânt, sfânt e [D]Domnul', id);
  assert.equal(old, '<span class="seg"><b>G</b><i>Sfânt, sfânt e </i></span><span class="seg"><b>D</b><i>Domnul</i></span>');   // phones and paper: as before
  const h = chordHtml('[G]Sfânt, sfânt e Dom[D]nul [C]', id, '', true);
  assert.equal(h, '<span class="seg"><b>G</b><i>Sfânt, </i></span><span class="seg"><b></b><i>sfânt </i></span><span class="seg"><b></b><i>e </i></span>'
    + '<span class="w"><span class="seg j"><b></b><i>Dom</i></span><span class="seg"><b>D</b><i>nul </i></span></span><span class="seg"><b>C</b><i></i></span>');
  assert.equal(h.replace(/<b>[^<]*<\/b>/g, '').replace(/<[^>]+>/g, ''), 'Sfânt, sfânt e Domnul ');
});

test('✨ *cuvânt*: the kinetic screen keeps the marks, every other screen shows the words plain', async () => {
  const { hallLine, noMarks } = await import('../src/song.ts');
  assert.equal(hallLine('[G]Slavă *Împăratului* [D]născut'), 'Slavă Împăratului născut');
  assert.equal(hallLine('[G]Slavă *Împăratului* [D]născut', true), 'Slavă *Împăratului* născut');
  assert.equal(hallLine('*Lumina lumii* a venit'), 'Lumina lumii a venit');
  assert.equal(noMarks('[C]*Domnul* e aici'), '[C]Domnul e aici', 'chords stay for the stage');
  assert.equal(noMarks('Refren *'), 'Refren *', 'a lone star is not a mark');
});

test('🎼 detectKey: the key from all the chords, not the first one', async () => {
  const { detectKey, guessKey } = await import('../src/song.ts');
  // starts on Em, but G C D everywhere and ends on G: G major
  assert.equal(detectKey('[Em]a b [C]c d [G]e f [D]g\n[Em]a [C]b [G]c [D]d\n[C]x [D]y [G]z').key, 'G');
  // a G song with one Gm passing chord is still G, not Gm (the bug the owner saw)
  assert.equal(guessKey('[Gm]a [C]b [G]c [D]d [G]e [C]f [D]g [G]h'), 'G');
  // really minor: Am Dm E Am
  assert.equal(detectKey('[Am]a [Dm]b [E]c [Am]d [F]e [G]f [Am]g').key, 'Am');
  // relative minor that ends on its tonic
  assert.equal(detectKey('[Em]a [Am]b [B7]c [Em]d [C]e [D]f [Em]g').key, 'Em');
  assert.equal(detectKey('[D]a [G]b [A]c [Bm]d [G]e [A]f [D]g').key, 'D');
  assert.equal(detectKey('fără acorduri').key, '');
  assert.ok(detectKey('[C]a [F]b [G]c [C]d').sure > 0.2);
});

test('Planning Center section names: Instrumental, Interlude, Solo, Post-Chorus, Vamp, Refrain are sections', () => {
  const body = 'Chorus 1:\n[A9]a\n\nInterlude:\n[A9] [C#m7]\n\nPost-Chorus:\n[F#]b\n\nInstrumental:\n[B9]\n\nSolo:\n[E]\n\nVamp:\n[D]\n\nRefrain:\nc';
  assert.deepEqual(parseSong(body).map(s => s.label), ['Chorus 1', 'Interlude', 'Post-Chorus', 'Instrumental', 'Solo', 'Vamp', 'Refrain']);
  assert.equal(parseSong('Verse 1:\nSolo Tu ești Domn\nRefrain from nothing').length, 1, 'words in a verse stay words');
});

test('a song that is gone (no body): parseSong and readMeta give nothing, no error', () => {
  assert.deepEqual(parseSong(undefined as unknown as string), []);
  assert.deepEqual(readMeta(undefined as unknown as string), {});
});
