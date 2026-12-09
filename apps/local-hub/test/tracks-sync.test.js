import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tracksOf, tracksDoc, takeTracksDoc, missingFiles, applyEntry } from '../src/tracksync.js';
import { mergeDoc, createReverbSync } from '../src/reverb-sync.js';

const song = (id, extra = {}) => ({ id, title: 'Cântarea ' + id, body: 'v', updatedAt: '2026-12-01T00:00:00Z',
  stems: [{ file: id + '-Click.wav', name: 'Click', vol: 1, muted: false, pan: 0 }, { file: id + '-Keys.wav', name: 'Keys', vol: 0.8, muted: false, pan: 0 }],
  cues: [{ t: 2.5, slide: 0, mark: true, lock: true }, { t: 20, slide: 1, fix: true }], cueOrder: ['V1', 'C'], trackBpm: 72, beatOffset: 0.31, ...extra });

test('tracksOf: what travels (no lyrics, no audio), stems by file', () => {
  const e = tracksOf(song('a', { trackMap: { tempo: [{ bar: 1, bpm: 72 }] }, lights: { x: 1 } }));
  assert.deepEqual(Object.keys(e).sort(), ['beatOffset', 'cueOrder', 'cues', 'stems', 'trackBpm', 'trackMap']);
  assert.equal(e.stems[0].id, 'a-Click.wav');
  assert.equal(e.cues[0].lock, true); assert.equal(e.cues[1].fix, true);
  assert.equal(tracksOf({ id: 'x', title: 'fără track-uri', body: 'v' }), null);
});

test('two computers change two different tracks of the same song: both changes stay', () => {
  const b = { a: tracksOf(song('a')) };
  const home = structuredClone(b), church = structuredClone(b);
  home.a.stems[0].muted = true;                     // laptop: Click mute
  church.a.stems[1].vol = 0.5;                      // Mac mini: Keys lower
  church.a.cues[0].t = 2.7;                         // and a marker moved
  const m = mergeDoc(home, b, church);
  assert.equal(m.a.stems[0].muted, true); assert.equal(m.a.stems[1].vol, 0.5); assert.equal(m.a.cues[0].t, 2.7);
});

test('takeTracksDoc: applied when the files are here and nothing plays; backup first, once', () => {
  const lib = { songs: [song('a'), song('b')] }, want = tracksDoc(lib.songs);
  want.a.trackBpm = 74; want.b.stems[0].vol = 0.3;
  let backups = 0;
  const r = takeTracksDoc(lib, want, { backup: () => backups++ });
  assert.deepEqual(r.applied.sort(), ['Cântarea a', 'Cântarea b']); assert.equal(backups, 1);
  assert.equal(lib.songs[0].trackBpm, 74); assert.equal(lib.songs[1].stems[0].vol, 0.3);
  assert.equal(lib.songs[0].body, 'v');                                     // the lyrics are never touched
});

test('Sunday safety: while the tracks play, it waits; afterwards it comes in', () => {
  const lib = { songs: [song('a')] }, want = tracksDoc(lib.songs); want.a.cues[0].t = 3;
  let r = takeTracksDoc(lib, want, { busy: true });
  assert.equal(r.waiting[0].why, 'busy'); assert.equal(lib.songs[0].cues[0].t, 2.5);
  assert.deepEqual(tracksDoc(lib.songs, lib.pending), want);               // counts as taken: the next round does not send the old one back
  r = takeTracksDoc(lib, tracksDoc(lib.songs, lib.pending), { busy: false });
  assert.equal(lib.songs[0].cues[0].t, 3); assert.deepEqual(lib.pending, {});
});

test('WAVs missing here: the song stays as it was, the files are asked for, then it comes in', () => {
  const lib = { songs: [song('a')] }, want = tracksDoc(lib.songs);
  want.a.stems.push({ id: 'a-Bass.wav', name: 'Bass', vol: 1, muted: false, pan: 0 });
  const files = new Set(['a-Click.wav', 'a-Keys.wav']), have = f => files.has(f);
  const r = takeTracksDoc(lib, want, { have });
  assert.equal(r.waiting[0].why, 'files'); assert.deepEqual(r.waiting[0].missing, ['a-Bass.wav']);
  assert.equal(lib.songs[0].stems.length, 2);                               // nothing broken: the old tracks still play
  assert.deepEqual(missingFiles(lib.pending, have), ['a-Bass.wav']);
  files.add('a-Bass.wav');
  takeTracksDoc(lib, tracksDoc(lib.songs, lib.pending), { have });
  assert.equal(lib.songs[0].stems.length, 3); assert.deepEqual(lib.pending, {});
});

test('a change made here after something waited wins (it goes up on the next round)', () => {
  const lib = { songs: [song('a')] }, want = tracksDoc(lib.songs); want.a.trackBpm = 80;
  takeTracksDoc(lib, want, { busy: true, now: Date.parse('2026-12-09T10:00:00Z') });
  lib.songs[0].trackBpm = 70; lib.songs[0].updatedAt = '2026-12-09T10:05:00Z';    // the MD changed it here meanwhile
  assert.equal(tracksDoc(lib.songs, lib.pending).a.trackBpm, 70);
});

test('a song not here yet waits; tracks taken out on the other computer go here too', () => {
  const lib = { songs: [song('a')] }, want = { ...tracksDoc(lib.songs), z: tracksOf(song('z')) };
  let r = takeTracksDoc(lib, want);
  assert.equal(r.waiting[0].why, 'song'); assert.ok(lib.pending.z);
  r = takeTracksDoc(lib, { z: want.z });                                     // 'a' without tracks now
  assert.equal(lib.songs[0].stems, undefined); assert.equal(lib.songs[0].cues, undefined); assert.equal(lib.songs[0].body, 'v');
});

test('applyEntry keeps clips only with their original and cleans values', () => {
  const s = { id: 'q', title: 'q' };
  applyEntry(s, { stems: [{ id: 'dir/x.wav', name: 'X', vol: 9, pan: -4, src: 'orig.wav', clips: [{ a: 1 }] }], trackBpm: 90 });
  assert.deepEqual(s.stems, [{ file: 'x.wav', name: 'X', vol: 1.5, muted: false, pan: -1, src: 'orig.wav', clips: [{ a: 1 }] }]);
});

test('sync: the laptop and the Mac mini meet through the online copy (tracksPull / tracksPush)', async () => {
  let online = { doc: null, version: 0 };
  const fetchImpl = async (u, o) => { const m = JSON.parse(o.body); let j = {};
    if (m.action === 'pull') j = { church: { id: 'c', name: 'B' }, doc: { services: [], departments: [], volunteers: [] }, version: 1, people: [] };
    if (m.action === 'tracksPull') j = online;
    if (m.action === 'tracksPush') { if (m.version !== online.version) return { status: 409, ok: false, json: async () => ({}) }; online = { doc: m.doc, version: online.version + 1 }; j = { version: online.version }; }
    return { status: 200, ok: true, json: async () => j }; };
  const mem = {}, fsx = { readFileSync: f => { if (!(f in mem)) throw new Error('no'); return mem[f]; }, writeFileSync: (f, d) => { mem[f] = d; } };
  const mk = (name, songs, opt) => { const plan = { services: [], departments: [], volunteers: [] }, lib = { songs, pending: {} };
    const sync = createReverbSync({ file: name, fs: fsx, getPlan: () => plan, applied: () => {}, liveId: () => null, newToken: () => 'x', hubUrl: () => '', fetchImpl, every: 1e9,
      tracks: { get: () => tracksDoc(lib.songs, lib.pending), apply: d => takeTracksDoc(lib, d, opt()), settle: () => takeTracksDoc(lib, tracksDoc(lib.songs, lib.pending), opt()) } });
    return { sync, lib }; };
  let playing = false;
  const mac = mk('mac', [song('a')], () => ({}));
  const mini = mk('mini', [{ id: 'a', title: 'Cântarea a', body: 'v' }], () => ({ busy: playing }));
  await mac.sync.link('k'.repeat(30), 'c'); await mini.sync.link('k'.repeat(30), 'c');
  assert.equal(mini.lib.songs[0].trackBpm, 72);                              // the Mac mini got the laptop's work
  playing = true;
  mac.lib.songs[0].cues[0].t = 4; mac.lib.songs[0].updatedAt = new Date().toISOString();
  await mac.sync.syncNow(); await mini.sync.syncNow();
  assert.equal(mini.lib.songs[0].cues[0].t, 2.5);                           // while the tracks play: nothing moves
  playing = false; await mini.sync.syncNow();
  assert.equal(mini.lib.songs[0].cues[0].t, 4);                             // after: it came in
  assert.equal(online.doc.a.cues[0].t, 4);
});
