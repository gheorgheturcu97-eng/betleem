import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { mergeLibrary, nasReady, readNas, writeNas, mediaPlan } from '../src/naslib.js';

const S = (id, at, body = 'Verse 1:\nunu') => ({ id, title: id, body, updatedAt: at });

test('📚 NAS: missing songs come, newer ones win, both ways', () => {
  const r = mergeLibrary({ songs: [S('a', '2026-12-01'), S('b', '2026-12-03', 'nou aici')] }, { songs: [S('b', '2026-12-02', 'vechi'), S('c', '2026-12-01')] });
  assert.deepEqual(r.songs.map(x => x.id).sort(), ['a', 'b', 'c']);
  assert.equal(r.songs.find(x => x.id === 'b').body, 'nou aici');
  assert.deepEqual([r.added, r.updated, r.sent, r.removed.length], [1, 0, 2, 0]);
  const back = mergeLibrary({ songs: [S('b', '2026-12-02', 'vechi')] }, { songs: r.songs });
  assert.equal(back.songs.find(x => x.id === 'b').body, 'nou aici'); assert.equal(back.updated, 1);
});

test('📚 NAS: a song deleted on one computer does not come back; one edited after that stays', () => {
  const nas = { songs: [S('a', '2026-12-01')], gone: { b: { at: '2026-12-03' }, c: '2026-12-03' } };
  const r = mergeLibrary({ songs: [S('a', '2026-12-01'), S('b', '2026-12-02'), S('c', '2026-12-04')] }, nas);
  assert.deepEqual(r.songs.map(x => x.id).sort(), ['a', 'c']); assert.deepEqual(r.removed.map(x => x.song.id), ['b']);
  assert.ok(r.gone.b && !r.gone.c);
  const mine = mergeLibrary({ songs: [S('a', '2026-12-01')], gone: { z: { at: '2026-12-03' } } }, { songs: [S('z', '2026-12-02')] });
  assert.deepEqual(mine.songs.map(x => x.id), ['a'], 'deleted here: it is not taken back from the NAS'); assert.ok(mine.gone.z);
});

test('📚 NAS: a duplicate merged elsewhere: its programs follow the kept song; without a target, a song in a program stays', () => {
  const nas = { songs: [S('keep', '2026-12-03')], gone: { dup: { at: '2026-12-03', into: 'keep' }, lone: { at: '2026-12-03' } } };
  const r = mergeLibrary({ songs: [S('dup', '2026-12-01'), S('lone', '2026-12-01')] }, nas, { used: new Set(['dup', 'lone']) });
  assert.deepEqual(r.removed.map(x => [x.song.id, x.into]), [['dup', 'keep']]);
  assert.deepEqual(r.songs.map(x => x.id).sort(), ['keep', 'lone']); assert.ok(!r.gone.lone, 'still needed here: alive again for everyone');
  const hold = mergeLibrary({ songs: [S('dup', '2026-12-01')] }, nas, { hold: new Set(['dup']) });
  assert.deepEqual(hold.removed, [], 'on screen now: left alone until later');
});

test('📚 NAS: two computers merged the same pair the other way round: one song is left, not none', () => {
  const A = { songs: [S('y', '2026-12-04T01:00')], gone: { x: { at: '2026-12-04T01:00', into: 'y' } } };
  const B = { songs: [S('x', '2026-12-04T02:00')], gone: { y: { at: '2026-12-04T02:00', into: 'x' } } };
  const nas1 = mergeLibrary(A, { songs: [], gone: {} });
  const b = mergeLibrary(B, { songs: nas1.songs, gone: nas1.gone });
  assert.deepEqual(b.songs.map(s => s.id), ['x']);
  const a = mergeLibrary(A, { songs: b.songs, gone: b.gone }, { used: new Set(['y']) });
  assert.deepEqual(a.songs.map(s => s.id), ['x']); assert.deepEqual(a.removed.map(r => [r.song.id, r.into]), [['y', 'x']]);
});

test('📚 NAS: the folder, the file and which backgrounds go which way', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nas-')), nas = path.join(dir, 'Biblioteca'), loc = path.join(dir, 'media');
  assert.equal(nasReady(nas), ''); assert.match(nasReady(path.join(dir, 'nu', 'exista')), /NAS/);
  assert.deepEqual(readNas(nas), { songs: [], gone: {}, mediaFolders: {} });
  writeNas(nas, { songs: [S('a', '2026-12-01')], gone: {}, mediaFolders: { 'm.mp4': 'Motions' } });
  assert.equal(readNas(nas).songs[0].id, 'a'); assert.equal(readNas(nas).mediaFolders['m.mp4'], 'Motions');
  fs.mkdirSync(loc); fs.mkdirSync(path.join(nas, 'media'));
  fs.writeFileSync(path.join(loc, 'aici.jpg'), 'x'); fs.writeFileSync(path.join(nas, 'media', 'm.mp4'), 'yy'); fs.writeFileSync(path.join(loc, 'ambele.jpg'), 'z'); fs.writeFileSync(path.join(nas, 'media', 'ambele.jpg'), 'z');
  const p = mediaPlan(loc, path.join(nas, 'media'), ['aici.jpg', 'ambele.jpg']);
  assert.deepEqual([p.up.map(x => x.name), p.down.map(x => x.name)], [['aici.jpg'], ['m.mp4']]);
});

test('📚 another church, from a stick: it only receives; its own edits and its songs stay, nothing is deleted', () => {
  const stick = { songs: [S('a', '2026-12-05', 'nou la sursă'), S('b', '2026-12-05', 'nou la sursă'), S('n', '2026-12-05')], gone: { x: { at: '2026-12-06' } } };
  const here = { songs: [S('a', '2026-12-01', 'vechi'), { ...S('b', '2026-12-03', 'schimbat aici'), fromSrc: '2026-12-01' }, S('x', '2026-12-01'), S('own', '2026-12-02')] };
  const r = mergeLibrary(here, stick, { receiveOnly: true });
  const by = Object.fromEntries(r.songs.map(x => [x.id, x.body]));
  assert.equal(by.a, 'nou la sursă'); assert.equal(by.b, 'schimbat aici'); assert.ok(by.x && by.own && by.n);
  assert.deepEqual([r.added, r.updated, r.removed.length, r.sent], [1, 1, 0, 0]);
  const again = mergeLibrary({ songs: r.songs }, stick, { receiveOnly: true }); assert.deepEqual([again.added, again.updated], [0, 0]);
});
