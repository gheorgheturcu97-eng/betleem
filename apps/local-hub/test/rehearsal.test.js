// 🎧 Repetițiile mele, pachetul 2: the group of a track, what a song becomes online (Click / Guide / Trupa / tracks / Mix),
// sent once and again only when the tracks change, the copies no longer wanted removed, the section map, the refusals.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { groupOf, plan, sectionMap, createRehearsal } from '../src/rehearsal.js';
import { parseSong, arrange } from '../../web/core/song.js';

test('groupOf: Click, Guide, Trupa, a fader of its own, the whole mix', () => {
  assert.equal(groupOf('Click'), 'click');
  assert.equal(groupOf('Click Track.wav'), 'click');
  assert.equal(groupOf('Guide'), 'guide');
  assert.equal(groupOf('Cues'), 'guide');
  assert.equal(groupOf('Instrumental'), 'band');
  assert.equal(groupOf('08 Peste pământ - Instrument'), 'band');       // the names cut short on 2 December
  assert.equal(groupOf('03 Lumina lumii (Reprise) - In'), 'band');
  assert.equal(groupOf('Bass'), 'band');
  assert.equal(groupOf('Lead Vocal'), 'track');
  assert.equal(groupOf('BGV'), 'track');
  assert.equal(groupOf('07 Noel - Instrumental + Guide'), 'full');
  assert.equal(groupOf('Instrumental + Guide + Click'), 'full');
  assert.equal(groupOf('Full Mix'), 'full');
  assert.equal(groupOf('Pad'), '');
});

const multi = { id: 's1', title: 'Multi', stems: [
  { file: 'click.wav', name: 'Click' }, { file: 'guide.wav', name: 'Guide' }, { file: 'drums.wav', name: 'Drums', vol: 0.8 },
  { file: 'bass.wav', name: 'Bass' }, { file: 'keys.wav', name: 'Keys' }, { file: 'vox.wav', name: 'Lead Vocal' }] };

test('plan: a multitrack → Click, Guide, Trupa (summed), the vocal on its own, and a Mix without the click', () => {
  const p = plan(multi);
  assert.deepEqual(p.map(o => `${o.kind}:${o.name}:${o.files.length}`), ['click:Click:1', 'guide:Guide:1', 'band:Trupa:3', 'track:Lead Vocal:1', 'full:Mix:5']);
  assert.equal(p.find(o => o.kind === 'full').files.some(f => f.file === 'click.wav'), false);
  assert.equal(p.find(o => o.kind === 'band').files.find(f => f.file === 'drums.wav').vol, 0.8);
});

test('plan: the choice made in the window wins over the name (bass on its own fader, keys not sent)', () => {
  const p = plan({ ...multi, repGroups: { 'bass.wav': 'track', 'keys.wav': '' } });
  assert.deepEqual(p.map(o => `${o.kind}:${o.name}:${o.files.length}`), ['click:Click:1', 'guide:Guide:1', 'band:Trupa:1', 'track:Bass:1', 'track:Lead Vocal:1', 'full:Mix:4']);
});

test('plan: a bounce "Instrumental + Guide" plus a click → Click and the Mix (no Mix made again); one instrumental alone → no Mix', () => {
  assert.deepEqual(plan({ stems: [{ file: 'a.wav', name: '07 Noel - Instrumental + Guide' }, { file: 'c.wav', name: 'Click' }] }).map(o => o.kind), ['click', 'full']);
  assert.deepEqual(plan({ stems: [{ file: 'a.wav', name: 'Instrumental' }] }).map(o => o.kind), ['band']);
  assert.deepEqual(plan({ stems: [{ file: 'a.wav', name: 'Instrumental' }, { file: 'b.wav', name: 'Guide' }] }).map(o => o.kind), ['guide', 'band', 'full']);
});

const body = 'Strofa 1:\na\nb\nc\nd\ne\n\nRefren:\nf\ng\n\nStrofa 2:\nh\ni';
test('sectionMap: the marks of MD&TRACK → seconds per section of the arranged song, ends at the next one', () => {
  // 4 lines per slide: Strofa 1 = slides 0,1 (5 lines → 3+2), Refren = 2, Strofa 2 = 3, Refren = 4
  const song = { body, cueOrder: ['Strofa 1', 'Refren', 'Strofa 2', 'Refren'], cues: [
    { t: 4, slide: 0, mark: true, conf: 0.9 }, { t: 10, slide: 1 }, { t: 20, slide: 2, mark: true, lock: true },
    { t: 30, slide: 3, mark: true, conf: 0.3 }, { t: 40, slide: 4, mark: true }] };
  const m = sectionMap(song, { arrange, parseSong, lines: 4, dur: 55 });
  assert.deepEqual(m.order, ['Strofa 1', 'Refren', 'Strofa 2', 'Refren']);
  assert.deepEqual(m.sec.map(s => [s.i, s.n, s.t, s.e]), [[0, 'Strofa 1', 4, 20], [1, 'Refren', 20, 30], [2, 'Strofa 2', 30, 40], [3, 'Refren', 40, 55]]);
  assert.equal(m.sec[0].c, 0.9); assert.equal(m.sec[1].l, true); assert.equal(m.sec[2].c, 0.3);
});

test('sectionMap: the marks made with 2 lines per slide are still found; no cues → null', () => {
  // 2 lines per slide: Strofa 1 = 0,1,2 (5 lines → 2+2+1), Refren = 3, Strofa 2 = 4
  const song = { body, cues: [{ t: 1, slide: 0, mark: true }, { t: 9, slide: 3, mark: true }, { t: 15, slide: 4, mark: true }] };
  const m = sectionMap(song, { arrange, parseSong, lines: 4, dur: 20 });
  assert.deepEqual(m.sec.map(s => [s.n, s.t, s.e]), [['Strofa 1', 1, 9], ['Refren', 9, 15], ['Strofa 2', 15, 20]]);
  assert.equal(sectionMap({ body, cues: [] }, { arrange, parseSong }), null);
});

test('sectionMap: a section start that was not marked is still found (guessed); lyrics changed after the map → stale, nothing sent', () => {
  // 4 lines per slide: Strofa 1 = 0,1 · Refren = 2 · Strofa 2 = 3 · Refren = 4; the Refren at 20 s was never marked
  const song = { body, cueOrder: ['Strofa 1', 'Refren', 'Strofa 2', 'Refren'], cues: [
    { t: 4, slide: 0, mark: true }, { t: 10, slide: 1 }, { t: 20, slide: 2 }, { t: 30, slide: 3, mark: true }, { t: 40, slide: 4, mark: true }] };
  const m = sectionMap(song, { arrange, parseSong, lines: 4, dur: 55 });
  assert.deepEqual(m.sec.map(s => [s.n, s.t, s.c]), [['Strofa 1', 4, undefined], ['Refren', 20, 0.4], ['Strofa 2', 30, undefined], ['Refren', 40, undefined]]);
  const gone = sectionMap({ ...song, cueOrder: ['Strofa 1', 'Bridge'] }, { arrange, parseSong, lines: 4 });
  assert.match(gone.stale, /Bridge/); assert.deepEqual(gone.sec, []);
  const past = sectionMap({ body, cues: [{ t: 1, slide: 0, mark: true }, { t: 9, slide: 40, mark: true }] }, { arrange, parseSong, lines: 4 });
  assert.match(past.stale, /slide-uri/);
});

function setup({ online = [], platform = 'darwin', song = multi } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rep-'));
  const media = path.join(dir, 'media'); fs.mkdirSync(media);
  for (const st of song.stems) fs.writeFileSync(path.join(media, st.file), 'WAV-' + st.file);
  const calls = [], puts = [], mixes = [];
  let have = online.slice();
  const exec = async (cmd, args) => {
    if (cmd === 'afconvert') { fs.writeFileSync(args[args.length - 1], 'AAC-' + fs.readFileSync(args[args.length - 2], 'utf8')); return ''; }
    if (cmd === 'afinfo') return 'estimated duration: 241.37 sec\n';
    throw new Error('unexpected ' + cmd);
  };
  const mix = async (_fs, inputs, out) => { mixes.push(inputs.map(i => path.basename(i.file))); fs.writeFileSync(out, 'MIX-' + inputs.length); return { seconds: 1 }; };
  const call = async (action, extra) => {
    calls.push({ action, ...extra });
    if (action === 'audioList') return { audio: have, used: 0, quota: 999 };
    if (action === 'audioPut') return { url: 'https://x.supabase.co/storage/v1/object/upload/sign/repetitii/a?token=t' };
    if (action === 'audioDone') { have = have.filter(a => !(a.kind === extra.kind && a.name === extra.name)).concat({ id: extra.kind + extra.name, kind: extra.kind, name: extra.name }); return { ok: true }; }
    if (action === 'audioDel') { have = have.filter(a => a.id !== extra.id); return { ok: true }; }
    return {};
  };
  const fetchImpl = async (url, opt) => { puts.push({ url, opt }); return { ok: true, status: 200 }; };
  const rep = createRehearsal({ mediaDir: media, tmpDir: path.join(dir, 'tmp'), fs, call, songOf: id => (id === song.id ? song : null),
    mapOf: () => ({ v: 1, order: ['A'], sec: [{ i: 0, n: 'A', t: 0, e: 9 }] }), sentFile: path.join(dir, 'sent.json'), exec, fetchImpl, platform, mix });
  return { rep, calls, puts, mixes, dir, media };
}

test('sendSong: each group one file (Trupa summed, a single track as it is), the map, nothing left in tmp', async () => {
  const { rep, calls, puts, mixes, dir } = setup();
  const r = await rep.sendSong('s1');
  assert.equal(r.sent.length, 5); assert.deepEqual(r.errors, []);
  assert.deepEqual(calls.filter(c => c.action === 'audioPut').map(c => c.kind), ['click', 'guide', 'band', 'track', 'full']);
  assert.deepEqual(mixes, [['drums.wav', 'bass.wav', 'keys.wav'], ['guide.wav', 'drums.wav', 'bass.wav', 'keys.wav', 'vox.wav']]);
  assert.equal(puts.length, 5); assert.equal(puts[0].opt.headers['content-type'], 'audio/mp4');
  assert.equal(calls.filter(c => c.action === 'songMaps').length, 1);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'tmp')), []);
});

test('sendSong again: nothing made again; a changed WAV → only its files again; the map not sent twice', async () => {
  const { rep, calls, media } = setup();
  await rep.sendSong('s1'); calls.length = 0;
  const again = await rep.sendSong('s1');
  assert.equal(again.sent.length, 0); assert.equal(again.skipped, 5);
  assert.equal(calls.filter(c => c.action === 'songMaps').length, 0);
  fs.writeFileSync(path.join(media, 'bass.wav'), 'WAV-bass-new-and-longer');
  const r = await rep.sendSong('s1');
  assert.deepEqual(r.sent, ['Multi · Trupa', 'Multi · Mix']);
});

test('sendSong: the old copies online (one per track, before pachetul 2) are removed', async () => {
  const { rep } = setup({ online: [{ id: 'old1', kind: 'track', name: '03 Lumina lumii (Reprise) - In' }, { id: 'old2', kind: 'instrumental', name: 'X' }] });
  const r = await rep.sendSong('s1');
  assert.equal(r.removed, 2);
});

test('refusals: not on a Mac (said per file), a missing WAV, an unknown song, not linked', async () => {
  const win = setup({ platform: 'win32' });
  const r = await win.rep.sendSong('s1');
  assert.equal(r.sent.length, 0); assert.match(r.errors[0], /doar pe Mac/);
  const miss = setup(); fs.unlinkSync(path.join(miss.media, 'click.wav'));
  assert.match((await miss.rep.sendSong('s1')).errors[0], /lipsește/);
  await assert.rejects(miss.rep.sendSong('nope'), /nu mai e/);
  const rep = createRehearsal({ mediaDir: os.tmpdir(), tmpDir: os.tmpdir(), fs, songOf: () => multi,
    call: async () => { throw Object.assign(new Error('Leagă întâi acest calculator'), { status: 403 }); } });
  await assert.rejects(rep.sendSong('s1'), /Leagă/);
});

test('handle: the list shows each track with its group and what goes online; groups saved only when they differ', async () => {
  const song = JSON.parse(JSON.stringify(multi));
  const { rep } = setup({ song });
  let out = null; const json = (res, code, o) => { out = { code, o }; };
  await rep.handle({ method: 'GET', url: '/api/rehearsal?song=s1' }, {}, '/api/rehearsal', { json, readJson: async () => ({}) });
  assert.equal(out.code, 200);
  assert.deepEqual(out.o.stems.map(s => s.group), ['click', 'guide', 'band', 'band', 'band', 'track']);
  assert.deepEqual(out.o.plan.map(o => o.kind), ['click', 'guide', 'band', 'track', 'full']);
  assert.deepEqual(out.o.map, { sections: 1, sure: 1 });
  await rep.handle({ method: 'POST', url: '/api/rehearsal/groups' }, {}, '/api/rehearsal/groups',
    { json, readJson: async () => ({ song: 's1', groups: { 'bass.wav': 'track', 'drums.wav': 'band', 'nope.wav': 'click', 'keys.wav': 'weird' } }) });
  assert.deepEqual(song.repGroups, { 'bass.wav': 'track' });
  assert.deepEqual(out.o.plan.map(o => o.name), ['Click', 'Guide', 'Trupa', 'Bass', 'Lead Vocal', 'Mix']);
});

test('handle: not linked to Reverb online → the tracks are still listed, with the reason', async () => {
  const rep = createRehearsal({ mediaDir: os.tmpdir(), tmpDir: os.tmpdir(), fs, songOf: () => ({ id: 's', stems: [{ file: 'a.wav', name: 'Bass' }] }),
    call: async () => { throw Object.assign(new Error('Leagă întâi acest calculator'), { status: 403 }); } });
  let out = null;
  await rep.handle({ method: 'GET', url: '/api/rehearsal?song=s' }, {}, '/api/rehearsal', { json: (r, code, o) => { out = { code, o }; }, readJson: async () => ({}) });
  assert.equal(out.code, 200); assert.match(out.o.error, /Leagă/); assert.equal(out.o.stems[0].group, 'band');
});
