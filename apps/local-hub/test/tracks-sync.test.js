import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tracksOf, tracksDoc, takeTracksDoc, missingFiles, applyEntry, mergeTracks, stampTracks } from '../src/tracksync.js';
import { mergeDoc, createReverbSync } from '../src/reverb-sync.js';

const song = (id, extra = {}) => ({ id, title: 'Cântarea ' + id, body: 'v', updatedAt: '2026-12-01T00:00:00Z',
  stems: [{ file: id + '-Click.wav', name: 'Click', vol: 1, muted: false, pan: 0 }, { file: id + '-Keys.wav', name: 'Keys', vol: 0.8, muted: false, pan: 0 }],
  cues: [{ t: 2.5, slide: 0, mark: true, lock: true }, { t: 20, slide: 1, fix: true }], cueOrder: ['V1', 'C'], trackBpm: 72, beatOffset: 0.31, ...extra });

test('tracksOf: what travels (no lyrics, no audio), stems by file', () => {
  const e = tracksOf(song('a', { trackMap: { tempo: [{ bar: 1, bpm: 72 }] }, lights: { x: 1 } }));
  assert.deepEqual(Object.keys(e).sort(), ['at', 'beatOffset', 'cueOrder', 'cues', 'stems', 'trackBpm', 'trackMap']);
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

// 🐞 2026-12-16 (hubul real, 2026.12.14.1): a track taken out came back at the next round and the song was rewritten
// every minute. The online copy comes back from Postgres (jsonb) with its keys in another order.
const jsonb = v => JSON.parse(JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map(y => [y, x[y]])) : x));

test('a copy with its keys in another order is the same copy: nothing is applied again', () => {
  const lib = { songs: [song('a')], seen: {} }, cloud = jsonb(tracksDoc(lib.songs));
  const before = JSON.stringify(lib.songs[0]);
  const r = takeTracksDoc(lib, cloud);
  assert.deepEqual(r.applied, []); assert.equal(JSON.stringify(lib.songs[0]), before, 'updatedAt and the song stay as they are');
});

test('a long track name or a volume out of range goes and comes back the same (no rewrite every round)', () => {
  const lib = { songs: [song('a', { stems: [{ file: 'a-Mix.wav', name: '04_O_cine_este_-_Instrumental___Guide___Click', vol: 2, pan: 3 }] })], seen: {} };
  const out = tracksDoc(lib.songs), other = { songs: [song('a', { stems: [] })], seen: {} };
  takeTracksDoc(other, out);                                                     // the other computer takes it
  assert.deepEqual(takeTracksDoc(other, jsonb(tracksDoc(other.songs))).applied, []);
  assert.deepEqual(takeTracksDoc(lib, jsonb(tracksDoc(other.songs))).applied, [], 'nor back here');
});

test('a track taken out here does not come back from the other computer\'s old copy (jsonb order, base agreed)', async () => {
  // the real case: one mix, replaced here by 6 separate tracks; the online copy still has the mix (keys reordered)
  const mix = song('o', { stems: [{ file: 'o-Mix.wav', name: 'Mix', vol: 1 }] });
  const lib = { songs: [structuredClone(mix)], pending: {}, seen: {} };
  let online = { doc: null, version: 0 };
  const fetchImpl = async (u, o) => { const m = JSON.parse(o.body); let j = {};
    if (m.action === 'pull') j = { church: { id: 'c', name: 'B' }, doc: { services: [], departments: [], volunteers: [] }, version: 1, people: [] };
    if (m.action === 'tracksPull') j = { doc: online.doc ? jsonb(online.doc) : null, version: online.version };
    if (m.action === 'tracksPush') { if (m.version !== online.version) return { status: 409, ok: false, json: async () => ({}) }; online = { doc: m.doc, version: online.version + 1 }; j = { version: online.version }; }
    return { status: 200, ok: true, json: async () => j }; };
  const mem = {}, fsx = { readFileSync: f => { if (!(f in mem)) throw new Error('no'); return mem[f]; }, writeFileSync: (f, d) => { mem[f] = d; } };
  const plan = { services: [], departments: [], volunteers: [] };
  let pushes = 0; const counting = async (u, o) => { if (JSON.parse(o.body).action === 'tracksPush') pushes++; return fetchImpl(u, o); };
  const sync = createReverbSync({ file: 'r', fs: fsx, getPlan: () => plan, applied: () => {}, liveId: () => null, newToken: () => 'x', hubUrl: () => '', fetchImpl: counting, every: 1e9,
    tracks: { get: () => { stampTracks(lib.songs, lib.seen); return tracksDoc(lib.songs, lib.pending); }, merge: mergeTracks,
      apply: d => takeTracksDoc(lib, d), settle: () => takeTracksDoc(lib, tracksDoc(lib.songs, lib.pending)) } });
  await sync.link('k'.repeat(30)); await sync.syncNow();
  assert.equal(online.doc.o.stems.length, 1);
  const six = ['Click', 'Guide', 'Drums', 'Bass', 'Others', 'Vocals'].map(n => ({ file: 'o-' + n + '.wav', name: n, vol: 1, muted: false, pan: 0 }));
  lib.songs[0].stems = six;                                                      // setStems: updatedAt does not change
  await sync.syncNow(); await sync.syncNow(); await sync.syncNow();
  assert.deepEqual(lib.songs[0].stems.map(x => x.name), six.map(x => x.name), 'the mix does not come back');
  assert.deepEqual(online.doc.o.stems.map(x => x.id), six.map(x => x.file));
  const p = pushes; const at = lib.songs[0].updatedAt;
  await sync.syncNow(); await sync.syncNow();
  assert.equal(pushes, p, 'nothing changed: nothing goes up again'); assert.equal(lib.songs[0].updatedAt, at);
});

test('a track taken out on one computer stays out even if the other changed its volume', () => {
  const B = { o: tracksOf(song('o')) };
  const L = structuredClone(B); L.o.stems = L.o.stems.filter(x => x.name !== 'Keys');      // here: Keys taken out
  const C = structuredClone(B); C.o.stems[1].vol = 0.5; C.o.stems[0].muted = true;          // there: Keys quieter, Click muted
  const m = mergeTracks(mergeDoc, L, B, C);
  assert.deepEqual(m.o.stems.map(x => x.name), ['Click']); assert.equal(m.o.stems[0].muted, true);
});

test('no agreed copy for a song: the one changed last wins whole (no union of two old lists)', () => {
  const old = tracksOf(song('o', { mdAt: Date.parse('2026-12-10T10:00:00Z') }));
  const neu = tracksOf(song('o', { mdAt: Date.parse('2026-12-14T10:00:00Z'), stems: [{ file: 'o-Vocals.wav', name: 'Vocals' }] }));
  assert.deepEqual(mergeTracks(mergeDoc, { o: neu }, {}, { o: old }).o.stems.map(x => x.id), ['o-Vocals.wav']);
  assert.deepEqual(mergeTracks(mergeDoc, { o: old }, {}, { o: neu }).o.stems.map(x => x.id), ['o-Vocals.wav']);
});

test('stampTracks: MD&TRACK changed here gets its time; a song seen first, or taken from the other computer, does not', () => {
  const s = song('a'), seen = {};
  assert.equal(stampTracks([s], seen, 1000), false); assert.equal(s.mdAt, undefined);
  s.stems.pop(); assert.equal(stampTracks([s], seen, 2000), true); assert.equal(s.mdAt, 2000);
  applyEntry(s, { ...tracksOf(song('a')), at: 5000 }, undefined, seen);
  assert.equal(s.mdAt, 5000); assert.equal(stampTracks([s], seen, 9000), false, 'what came in is not a change made here');
});

test('something waiting does not hide a change made here meanwhile (setStems does not touch updatedAt)', () => {
  const lib = { songs: [song('a')], seen: {} }, want = tracksDoc(lib.songs); want.a.trackBpm = 80;
  takeTracksDoc(lib, want, { busy: true });
  lib.songs[0].stems = [lib.songs[0].stems[0]];                                  // here: one track taken out, same updatedAt
  assert.equal(tracksDoc(lib.songs, lib.pending).a.stems.length, 1);
  takeTracksDoc(lib, tracksDoc(lib.songs, lib.pending));
  assert.deepEqual(lib.pending, {}); assert.equal(lib.songs[0].stems.length, 1);
});

// 🐞 2026-12-17 (hubul real): „Lumina să o urmezi” lost all its tracks a minute after its lyrics were saved. The laptop had
// no WAVs for it (the change waited there); the new lyrics (updatedAt) cancelled the wait, the laptop sent the song as
// „tracks taken out”, and the Mac mini took them out.
test('new lyrics do not cancel what waits for its WAVs', () => {
  const lib = { songs: [{ id: 'l', title: 'Lumina', body: 'v', updatedAt: '2026-12-17T10:00:00Z' }], seen: {} };
  const want = { l: tracksOf(song('l')) };
  takeTracksDoc(lib, want, { have: () => false, now: Date.parse('2026-12-17T10:30:00Z') });
  lib.songs[0].body = 'versurile întregi'; lib.songs[0].updatedAt = '2026-12-17T10:38:38Z';   // saveSong (or the songs sync)
  assert.deepEqual(tracksDoc(lib.songs, lib.pending).l.stems.map(x => x.id), want.l.stems.map(x => x.id));
});

test('sync: lyrics saved on a song with tracks never take its tracks out (Mac mini + a laptop without the WAVs)', async () => {
  let online = { doc: null, version: 0 };
  const fetchImpl = async (u, o) => { const m = JSON.parse(o.body); let j = {};
    if (m.action === 'pull') j = { church: { id: 'c', name: 'B' }, doc: { services: [], departments: [], volunteers: [] }, version: 1, people: [] };
    if (m.action === 'tracksPull') j = { doc: online.doc ? jsonb(online.doc) : null, version: online.version };
    if (m.action === 'tracksPush') { if (m.version !== online.version) return { status: 409, ok: false, json: async () => ({}) }; online = { doc: m.doc, version: online.version + 1 }; j = { version: online.version }; }
    return { status: 200, ok: true, json: async () => j }; };
  const mem = {}, fsx = { readFileSync: f => { if (!(f in mem)) throw new Error('no'); return mem[f]; }, writeFileSync: (f, d) => { mem[f] = d; } };
  const mk = (name, songs, have) => { const plan = { services: [], departments: [], volunteers: [] }, lib = { songs, pending: {}, seen: {} };
    const sync = createReverbSync({ file: name, fs: fsx, getPlan: () => plan, applied: () => {}, liveId: () => null, newToken: () => 'x', hubUrl: () => '', fetchImpl, every: 1e9,
      tracks: { get: () => { stampTracks(lib.songs, lib.seen); return tracksDoc(lib.songs, lib.pending); }, merge: mergeTracks,
        apply: d => takeTracksDoc(lib, d, { have }), settle: () => takeTracksDoc(lib, tracksDoc(lib.songs, lib.pending), { have }) } });
    return { sync, lib }; };
  const mini = mk('mini', [song('l')], () => true);
  const laptop = mk('laptop', [{ id: 'l', title: 'Cântarea l', body: 'v', updatedAt: '2026-12-01T00:00:00Z' }], () => false);   // no WAVs here
  await mini.sync.link('k'.repeat(30), 'c'); await laptop.sync.link('k'.repeat(30), 'c');
  assert.ok(laptop.lib.pending.l, 'the laptop waits for the WAVs');
  for (const c of [mini, laptop]) { c.lib.songs[0].body = 'versurile întregi'; c.lib.songs[0].updatedAt = new Date(Date.now() + 60e3).toISOString(); }   // saveSong + songs sync, a minute later
  for (let i = 0; i < 3; i++) { await laptop.sync.syncNow(); await mini.sync.syncNow(); }
  assert.equal(mini.lib.songs[0].stems.length, 2); assert.equal(mini.lib.songs[0].trackBpm, 72);
  assert.equal(online.doc.l.stems.length, 2); assert.ok(laptop.lib.pending.l, 'still waiting on the laptop, nothing lost');
});
