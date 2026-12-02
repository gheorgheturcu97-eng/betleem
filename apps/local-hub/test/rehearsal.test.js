// 🎧 Repetițiile mele, etapa 2: kind of a track, compress → upload → row, same file twice = one copy, refusals.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { kindOf, createRehearsal } from '../src/rehearsal.js';

test('kindOf: the kind from the track name; click and cue are not sent', () => {
  assert.equal(kindOf('Click'), null);
  assert.equal(kindOf('Cues'), null);
  assert.equal(kindOf('Click Track.wav'), null);
  assert.equal(kindOf('Guide'), 'guide');
  assert.equal(kindOf('Lead Vocal'), 'guide');
  assert.equal(kindOf('Instrumental'), 'instrumental');
  assert.equal(kindOf('Playback'), 'instrumental');
  assert.equal(kindOf('Full Mix'), 'full');
  assert.equal(kindOf('Bass'), 'track');
  assert.equal(kindOf('Keys 1'), 'track');
});

function setup({ exists = false, platform = 'darwin' } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rep-'));
  const media = path.join(dir, 'media'); fs.mkdirSync(media);
  fs.writeFileSync(path.join(media, 'stem-ab-Guide.wav'), 'WAVDATA');
  const song = { id: 'song-1', title: 'Test', stems: [{ file: 'stem-ab-Guide.wav', name: 'Guide' }, { file: 'stem-ab-Click.wav', name: 'Click' }] };
  const calls = [], puts = [];
  const exec = async (cmd, args) => {
    if (cmd === 'afconvert') { fs.writeFileSync(args[args.length - 1], 'AACDATA-' + args[args.length - 2]); return ''; }
    if (cmd === 'afinfo') return 'estimated duration: 241.37 sec\n';
    throw new Error('unexpected ' + cmd);
  };
  const call = async (action, extra) => {
    calls.push({ action, ...extra });
    if (action === 'audioPut') return exists ? { exists: true } : { url: 'https://x.supabase.co/storage/v1/object/upload/sign/repetitii/a?token=t' };
    if (action === 'audioDone') return { ok: true, used: 123, quota: 999 };
    if (action === 'audioList') return { audio: [], used: 0, quota: 999 };
    if (action === 'audioDel') return { ok: true };
    return {};
  };
  const fetchImpl = async (url, opt) => { puts.push({ url, opt }); return { ok: true, status: 200 }; };
  const rep = createRehearsal({ mediaDir: media, tmpDir: path.join(dir, 'tmp'), fs, call, songOf: id => (id === song.id ? song : null), exec, fetchImpl, platform });
  return { rep, calls, puts, dir };
}

test('upload: compresses, sends to the signed link, then records it; the temporary copy is removed', async () => {
  const { rep, calls, puts, dir } = setup();
  const r = await rep.upload({ songId: 'song-1', file: 'stem-ab-Guide.wav', kind: 'guide' });
  assert.equal(r.ok, true);
  const put = calls.find(c => c.action === 'audioPut');
  assert.equal(put.song, 'song-1'); assert.equal(put.kind, 'guide'); assert.equal(put.name, 'Guide');
  assert.match(put.sha256, /^[0-9a-f]{64}$/); assert.equal(put.seconds, 241.4); assert.ok(put.bytes > 0);
  assert.equal(puts.length, 1); assert.equal(puts[0].opt.method, 'PUT'); assert.equal(puts[0].opt.headers['content-type'], 'audio/mp4');
  assert.deepEqual(calls.map(c => c.action), ['audioPut', 'audioDone']);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'tmp')), []);
});

test('the same file already online: nothing is uploaded again', async () => {
  const { rep, calls, puts } = setup({ exists: true });
  await rep.upload({ songId: 'song-1', file: 'stem-ab-Guide.wav', kind: 'guide' });
  assert.equal(puts.length, 0);
  assert.deepEqual(calls.map(c => c.action), ['audioPut', 'audioDone']);
});

test('refusals: a file that is not the song’s, a wrong kind, a missing file, not on a Mac', async () => {
  const { rep } = setup();
  await assert.rejects(rep.upload({ songId: 'song-1', file: '../../etc/passwd', kind: 'guide' }), /nu e al acestei/);
  await assert.rejects(rep.upload({ songId: 'song-1', file: 'stem-ab-Guide.wav', kind: 'click' }), /Alege ce fel/);
  await assert.rejects(rep.upload({ songId: 'song-1', file: 'stem-ab-Click.wav', kind: 'track' }), /lipsește/);
  await assert.rejects(rep.upload({ songId: 'nope', file: 'stem-ab-Guide.wav', kind: 'guide' }), /nu mai e/);
  const win = setup({ platform: 'win32' });
  await assert.rejects(win.rep.upload({ songId: 'song-1', file: 'stem-ab-Guide.wav', kind: 'guide' }), /doar pe Mac/);
});

test('handle: the list shows the song’s tracks with their guessed kind', async () => {
  const { rep } = setup();
  let out = null;
  const json = (res, code, o) => { out = { code, o }; };
  await rep.handle({ method: 'GET', url: '/api/rehearsal?song=song-1' }, {}, '/api/rehearsal', { json, readJson: async () => ({}) });
  assert.equal(out.code, 200);
  assert.deepEqual(out.o.stems.map(s => s.kind), ['guide', null]);
  assert.equal(out.o.quota, 999);
});

test('handle: not linked to Reverb online → the tracks are still listed, with the reason', async () => {
  const rep = createRehearsal({ mediaDir: os.tmpdir(), tmpDir: os.tmpdir(), fs, songOf: () => ({ id: 's', stems: [{ file: 'a.wav', name: 'Bass' }] }),
    call: async () => { throw Object.assign(new Error('Leagă întâi acest calculator'), { status: 403 }); } });
  let out = null;
  await rep.handle({ method: 'GET', url: '/api/rehearsal?song=s' }, {}, '/api/rehearsal', { json: (r, code, o) => { out = { code, o }; }, readJson: async () => ({}) });
  assert.equal(out.code, 200); assert.match(out.o.error, /Leagă/); assert.equal(out.o.stems[0].kind, 'track');
});

test('sync: the next services\' tracks, each sent once (not Click); a changed WAV is sent again', async () => {
  const { rep: r, dir } = setup(), media = path.join(dir, 'media');
  const sent = {};
  const a = await r.sync(['song-1', 'nu-exista'], sent);
  assert.deepEqual(a.sent, ['Test · Guide']); assert.equal(a.errors.length, 0);
  const b = await r.sync(['song-1'], sent);
  assert.equal(b.sent.length, 0); assert.equal(b.skipped, 1, 'already sent: not compressed again');
  fs.writeFileSync(path.join(media, 'stem-ab-Guide.wav'), 'WAVDATA-NOU');
  const c = await r.sync(['song-1'], sent);
  assert.equal(c.sent.length, 1, 'the WAV changed: sent again');
});

test('kindOf: one stereo file with instrumental + guide + click is the full mix', () => {
  assert.equal(kindOf('01 Why God - Instrumental + Guide + Click (174 BPM 3-4)'), 'full');
});
