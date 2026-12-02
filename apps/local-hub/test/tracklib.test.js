// MD&TRACK etapa 9 (2026-12-02): the tracks library on the computer and the NAS: incremental index, names, matching.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseName, scanLibrary, matchSong, wavSeconds } from '../src/tracklib.js';

function wav(file, seconds, rate = 48000) {                 // a silent 16-bit stereo WAV
  const data = Math.round(seconds * rate) * 4, b = Buffer.alloc(44 + data);
  b.write('RIFF', 0); b.writeUInt32LE(36 + data, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(data, 40);
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, b);
}

test('names: title, BPM and key from the folder name', () => {
  assert.deepEqual(parseName('Domnul Miracolelor - 72 BPM - G'), { title: 'Domnul Miracolelor', bpm: 72, key: 'G' });
  assert.deepEqual(parseName('Way Maker (Bb) 68bpm'), { title: 'Way Maker', bpm: 68, key: 'Bb' });
  assert.deepEqual(parseName('Tu ești vrednic'), { title: 'Tu ești vrednic', bpm: null, key: null });
  assert.deepEqual(parseName('Goodness of God - Key of Ab - 63.5 BPM'), { title: 'Goodness of God', bpm: 63.5, key: 'Ab' });
});

test('incremental scan: local + NAS, a sub-folder of stems, only changed files are opened again', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bnc-lib-')), loc = path.join(dir, 'trackuri'), nas = path.join(dir, 'nas');
  wav(path.join(loc, 'Tu ești vrednic', 'Click.wav'), 2); wav(path.join(loc, 'Tu ești vrednic', 'Guide.wav'), 3);
  wav(path.join(nas, 'Domnul Miracolelor - 72 BPM - G', 'Stems', 'Drums.wav'), 4); fs.writeFileSync(path.join(nas, 'Domnul Miracolelor - 72 BPM - G', 'readme.txt'), 'x');
  fs.mkdirSync(path.join(nas, 'gol'));
  const roots = [{ id: 'local', dir: loc }, { id: 'nas', dir: nas }, { id: 'lipsa', dir: path.join(dir, 'nu-exista') }];
  const a = scanLibrary(roots);
  assert.deepEqual(a.folders.map(f => [f.root, f.rel, f.title, f.files.length, f.dur]), [['local', 'Tu ești vrednic', 'Tu ești vrednic', 2, 3], ['nas', 'Domnul Miracolelor - 72 BPM - G/Stems', 'Domnul Miracolelor', 1, 4]]);
  assert.deepEqual(a.stats.missing, ['lipsa']); assert.equal(a.stats.read, 3);
  const b = scanLibrary(roots, a);
  assert.equal(b.stats.read, 0); assert.equal(b.stats.reused, 3, 'nothing changed: nothing opened');
  wav(path.join(loc, 'Tu ești vrednic', 'Guide.wav'), 5); fs.utimesSync(path.join(loc, 'Tu ești vrednic', 'Guide.wav'), new Date(), new Date(Date.now() + 5000));
  const c = scanLibrary(roots, b);
  assert.equal(c.stats.read, 1, 'only the changed file'); assert.equal(c.folders[0].dur, 5);
  assert.equal(wavSeconds(path.join(dir, 'nas', 'Domnul Miracolelor - 72 BPM - G', 'readme.txt')), null);
});

test('matching: same title wins; BPM and key make it surer or warn; unrelated folders stay unmatched', () => {
  const songs = [{ id: 1, title: 'Domnul miracolelor', bpm: 72, origKey: 'G' }, { id: 2, title: 'Tu ești vrednic' }, { id: 3, title: 'Domnul e bun', bpm: 120 }];
  const m = matchSong({ title: 'Domnul Miracolelor', bpm: 72, key: 'G' }, songs);
  assert.equal(m.song.id, 1); assert.ok(m.score >= 0.95); assert.ok(m.why.includes('același BPM'));
  const k = matchSong({ title: 'Domnul Miracolelor', bpm: 90, key: 'A' }, songs);
  assert.equal(k.song.id, 1); assert.ok(k.score < 0.8 && k.why.some(w => w.startsWith('alt BPM')));
  assert.equal(matchSong({ title: 'Tu esti vrednic (live)' }, songs).song.id, 2);
  assert.equal(matchSong({ title: 'Oceans' }, songs), null);
});

test('names with underscores and „maj”; a folder that only groups songs gives each song', async () => {
  const { parseName, scanLibrary } = await import('../src/tracklib.js');
  assert.deepEqual(parseName('Mii de laude_130 BPM_C maj'), { title: 'Mii de laude', bpm: 130, key: 'C' });
  assert.equal(parseName('Song_74_Bb minor').key, 'Bbm');
  const fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-'));
  for (const p of ['Piese/Noel - 90 BPM/Guide.wav', 'Piese/Peste pamant - 125 BPM/Bass.wav', 'Why God - 174 BPM/Mix.wav', 'Solo/Stems/Keys.wav'])
    { fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true }); fs.writeFileSync(path.join(dir, p), 'x'); }
  const r = scanLibrary([{ id: 'nas', dir }]);
  assert.deepEqual(r.folders.map(f => f.title).sort(), ['Noel', 'Peste pamant', 'Solo', 'Why God']);
});
