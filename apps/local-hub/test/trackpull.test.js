import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchTracks, filesOf, takeTracks, takeItem, byHand, followsOrder, pullReport, netHelp } from '../src/trackpull.js';

const SONGS = () => [{ id: 's1', title: 'Lumina lumii', body: 'x', lights: { Chorus: 'a' } }, { id: 's2', title: 'Noel', body: 'y' }, { id: 's3', title: 'Dublă', body: 'z' }, { id: 's4', title: 'Dubla', body: 'z' }];
const THEIR = [
  { kind: 'song', songId: 's1', title: 'Lumina lumii', key: 'A', bpm: 158, arrangement: ['Verse 1', 'Chorus'], maxLines: 2, slideCount: 9,
    stems: [{ file: 'stem-s1-01 Click.wav', name: 'Click', vol: 0.8, muted: false, pan: -1 }, { file: '../x/stem-s1-02 Drums.wav', name: 'Drums', vol: 3 }],
    cues: [{ t: 12.345, slide: 2 }, { t: 0, slide: 0, mark: true, src: 'mana', lock: true }], trackBpm: 157.98, origBpm: 158, trackKey: 'A', beatOffset: 0.4321, trackBeats: 3 },
  { kind: 'song', songId: 'altul', title: 'NOEL ', stems: [{ file: 'noel.wav', name: 'Instrumental' }], cues: [] },
  { kind: 'song', songId: 'zz', title: 'Dubla', stems: [{ file: 'd.wav', name: 'D' }] },
  { kind: 'song', songId: 'q', title: 'Fără track-uri', stems: [] }, { kind: 'sermon', title: 'Predică' },
  { kind: 'song', songId: 'nu', title: 'Necunoscută', stems: [{ file: 'n.wav', name: 'N' }] }];

test('matchTracks: by id, then by a title that is only once here; the rest are reported', () => {
  const r = matchTracks(THEIR, SONGS());
  assert.deepEqual(r.take.map(t => t.song.id), ['s1', 's2']); assert.deepEqual(r.missing, ['Dubla', 'Necunoscută']);
  assert.deepEqual(filesOf(THEIR[0]), ['stem-s1-01 Click.wav', 'stem-s1-02 Drums.wav']);
});
test('matchTracks: the songs of the program open here are found first, by the title of the song or of its moment', () => {
  const songs = [...SONGS(), { id: 's5', title: 'Slava pentru imparat', body: 'a' }, { id: 's6', title: 'Slava pentru împărat', body: 'b' }, { id: 's7', title: 'O, cine este-acest Copil ?', body: 'c' }, { id: 's8', title: 'Lumina lumii (Revers)', body: 'd' }];
  const program = [{ kind: 'song', songId: 's6', title: 'Cum o piesă-n premieră' }, { kind: 'song', songId: 's4', title: 'Dubla (BBSO)' }, { kind: 'song', songId: 's7', title: 'O, cine este acest copil' },
    { kind: 'song', songId: 's1', title: 'Lumina lumii' }, { kind: 'song', songId: 's8', title: 'Lumina lumii (Revers)' }, { kind: 'sermon', title: 'Predică' }];
  const T = (title, songId = 'x' + title) => ({ kind: 'song', songId, title, stems: [{ file: 'a.wav', name: 'A' }] });
  const r = matchTracks([T('Cum o piesa-n premiera'), T('SLAVA PENTRU IMPARAT'), T('Dubla'), T('O cine este'), T('Lumina lumii - Revers'), T('Lumina lumii'), T('Lumina'), T('Necunoscută')], songs, program);
  // the moment's title; the song's title (two songs have it, the one in the program is meant: already taken); "Dubla" twice in the library, once in the program;
  // a part of one title of the program; exact titles win over parts; too short or part of two titles = not found
  assert.deepEqual(r.take.map(t => t.song.id), ['s6', 's4', 's7', 's8', 's1']); assert.deepEqual(r.missing, ['Lumina', 'Necunoscută']);
});
test('followsOrder: what was arranged here stays, unless the sections there were marked by hand', () => {
  const auto = { arrangement: ['Chorus 1', 'Verse 1'], cues: [{ t: 1, slide: 0, mark: true, conf: 0.6, src: 'ghid' }, { t: 5, slide: 1 }] };
  const hand = { arrangement: ['Chorus 1', 'Verse 1'], cues: [{ t: 1, slide: 0, mark: true, lock: true, src: 'mana' }] };
  assert.equal(byHand(auto), false); assert.equal(byHand(hand), true); assert.equal(byHand({ cues: [{ t: 2, slide: 3, fix: true }] }), true); assert.equal(byHand({}), false);
  assert.equal(followsOrder([{ arrangement: ['#0', '#1'] }], auto), false);                      // the order from the document stays
  assert.equal(followsOrder([{ arrangement: ['#0', '#1'] }], hand), true);                       // his work on the laptop wins
  assert.equal(followsOrder([{}], auto), true); assert.equal(followsOrder([], auto), true);      // nothing arranged here
  assert.equal(followsOrder([{ arrangement: ['Chorus 1', 'Verse 1'] }], auto), true);            // the same order: the cues fit
  assert.equal(followsOrder([{ arrangement: ['Chorus 1', 'Verse 1'], maxLines: 2 }], auto), false);
  const s = SONGS()[0]; s.cues = [{ t: 3, slide: 1 }]; s.cueOrder = ['#0'];
  assert.deepEqual(takeTracks(s, THEIR[0], () => true, 'acum', false), { stems: 2, lost: 0 }); assert.deepEqual(s.cues, [{ t: 3, slide: 1 }]); assert.deepEqual(s.cueOrder, ['#0']); assert.equal(s.trackBpm, 157.98);
  const mine = { id: 'i', kind: 'song', songId: 's1', arrangement: ['#0', '#1'], maxLines: 2, bpm: 120 };
  takeItem(mine, { ...THEIR[0], maxLines: 4 }, false); assert.deepEqual(mine.arrangement, ['#0', '#1']); assert.equal(mine.maxLines, 2); assert.equal(mine.bpm, 158); assert.equal(mine.key, 'A');
});
test('takeTracks: the mix, the cues, the tempo and the key come; the rest of the song stays', () => {
  const s = SONGS()[0], r = takeTracks(s, THEIR[0], () => true, 'acum');
  assert.deepEqual(r, { stems: 2, lost: 0 }); assert.equal(s.stems[1].file, 'stem-s1-02 Drums.wav'); assert.equal(s.stems[1].vol, 1.5); assert.equal(s.stems[0].pan, -1);
  assert.deepEqual(s.cues, [{ t: 0, slide: 0, mark: true, src: 'mana', lock: true }, { t: 12.35, slide: 2 }]); assert.deepEqual(s.cueOrder, ['Verse 1', 'Chorus']);
  assert.equal(s.trackBpm, 157.98); assert.equal(s.bpm, 158); assert.equal(s.trackKey, 'A'); assert.equal(s.beatOffset, 0.432); assert.equal(s.trackBeats, 3);
  assert.deepEqual(s.lights, { Chorus: 'a' }); assert.equal(s.body, 'x'); assert.equal(s.updatedAt, 'acum');
});
test('takeTracks: only the files that arrived; nothing arrived = the song is not touched', () => {
  const s = SONGS()[0]; assert.deepEqual(takeTracks(s, THEIR[0], f => /Click/.test(f)), { stems: 1, lost: 1 }); assert.equal(s.stems.length, 1);
  const t = SONGS()[0]; assert.deepEqual(takeTracks(t, THEIR[0], () => false), { stems: 0, lost: 2 }); assert.equal(t.stems, undefined); assert.equal(t.cues, undefined);
});
test('takeItem: order, lines, key and tempo follow; background and lights of the moment stay', () => {
  const mine = { id: 'i', kind: 'song', songId: 's1', background: 'b.mp4', light: 'x', maxLines: 4, bpm: 120 };
  takeItem(mine, THEIR[0]); assert.deepEqual(mine, { id: 'i', kind: 'song', songId: 's1', background: 'b.mp4', light: 'x', maxLines: 2, bpm: 158, arrangement: ['Verse 1', 'Chorus'], key: 'A' });
  takeItem(mine, { kind: 'song' }); assert.equal(mine.maxLines, undefined); assert.equal(mine.bpm, undefined); assert.equal(mine.key, 'A'); assert.equal(mine.background, 'b.mp4');
});
test('pullReport', () => {
  assert.match(pullReport({ from: 'MacBook', songs: 2, copied: 9, bytes: 52428800, lost: 0, missing: ['X'], differ: [] }), /2 cântări de la MacBook \(9 fișiere noi, 50 MB\); nu am găsit aici: X\./);
  assert.match(pullReport({ from: 'MacBook', songs: 1, copied: 0, bytes: 0, lost: 0, kept: ['Why God'] }), /ordinea secțiunilor a rămas cea de aici la: Why God\./);
});
test('netHelp: a network error in plain words, with what to try', () => {
  const e = Object.assign(new Error('connect EHOSTUNREACH 192.168.1.92:4613 - Local (192.168.1.197:64635)'), { code: 'EHOSTUNREACH' });
  assert.match(netHelp(e), /nu pot ajunge la el prin rețea.*Rețea locală.*hotspot/);
  assert.match(netHelp(new Error('connect EHOSTUNREACH 192.168.1.92:4613')), /Rețea locală/);                    // the code only in the text
  assert.match(netHelp(Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNREFUSED' } })), /nu e deschis/);
  assert.match(netHelp(new Error('The operation was aborted due to timeout')), /prin rețea/);
  assert.equal(netHelp(new Error('în programul deschis acolo nu sunt cântări cu track-uri')), 'în programul deschis acolo nu sunt cântări cu track-uri');
});
