import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchTracks, filesOf, takeTracks, takeItem, pullReport } from '../src/trackpull.js';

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
});
