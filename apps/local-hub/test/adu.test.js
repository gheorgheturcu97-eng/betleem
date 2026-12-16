import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyProgram, programReport } from '../src/adu.js';

const DB = () => ({ songs: [{ id: 's1', title: 'Unu', body: 'Verse 1:\n[E]unu doi', key: 'E', tags: ['a'] }],
  plan: { services: [{ id: 'v1', title: 'Concert', items: [{ id: 'a', kind: 'song', songId: 's1', title: 'Unu', minutes: 4 }, { id: 'b', kind: 'other', title: 'Poezie', act: 'Act I', minutes: 3 }, { id: 'c', kind: 'sermon', title: 'Predică', minutes: 30 }] }] } });

test('order, new moments, completed moments; unnamed moments stay at the end', () => {
  const db = DB();
  const r = applyProgram(db, { v: 1, serviceId: 'v1', songs: [{ id: 's2', title: 'Doi', body: 'Chorus:\ntrei patru', key: 'Am', bpm: 135 }, { id: 's1', bpm: 63, tags: ['craciun'] }],
    items: [{ id: 'b', set: { texts: [{ label: 'JOSH', lines: ['> rând'] }] }, unset: ['act'] }, { new: { id: 'n1', kind: 'song', songId: 's2', title: 'Doi', leader: 'Emi' } }, { id: 'a' }, { id: 'zz', set: { title: 'nu există' } }] });
  assert.deepEqual(db.plan.services[0].items.map(x => x.id), ['b', 'n1', 'a', 'c']);
  assert.equal(db.plan.services[0].items[0].act, undefined); assert.equal(db.plan.services[0].items[0].texts[0].lines[0], '> rând');
  assert.equal(db.songs.length, 2); assert.equal(db.songs[0].bpm, 63); assert.equal(db.songs[0].body, 'Verse 1:\n[E]unu doi'); assert.deepEqual(db.songs[0].tags, ['a', 'craciun']);
  assert.deepEqual([r.added, r.changed, r.songsAdded, r.songsChanged, r.moved], [1, 1, 1, 1, true]); assert.match(programReport(r), /1 momente noi/);
});
test('applied twice: nothing is doubled', () => {
  const db = DB(), p = { v: 1, serviceId: 'v1', songs: [{ id: 's2', title: 'Doi', body: 'Chorus:\ntrei' }], items: [{ new: { id: 'n1', kind: 'song', songId: 's2', title: 'Doi' } }, { id: 'a' }] };
  applyProgram(db, p); const r = applyProgram(db, p);
  assert.equal(db.plan.services[0].items.length, 4); assert.equal(db.songs.length, 2); assert.equal(r.added, 0); assert.equal(r.moved, false);
});
test('refused: wrong file, missing service, a song moment without its song', () => {
  assert.throws(() => applyProgram(DB(), { v: 2 }), /program Reverb/); assert.throws(() => applyProgram(DB(), { v: 1, serviceId: 'x' }), /serviciul/);
  const db = DB(); assert.throws(() => applyProgram(db, { v: 1, serviceId: 'v1', items: [{ new: { id: 'n', kind: 'song', songId: 'lipsa', title: 'X' } }] }), /nu e în bibliotecă/);
  assert.equal(db.plan.services[0].items.length, 3);                                   // nothing was changed
});
test('lights: section links are added, the ones made by hand stay; new MIDI scenes are added once', () => {
  const db = DB(); db.songs[0].lights = { Chorus: 'mine' };
  const p = { v: 1, serviceId: 'v1', songs: [{ id: 's1', lights: { Chorus: 'x', 'Verse 1': 'y' }, lightFx: { Chorus: 'bar' } }], lightScenes: [{ id: 'c1', name: 'Joc 1', color: '#ff00aa', msgs: [{ type: 'note', ch: 1, n: 120, v: 127 }] }, { id: 'bad' }] };
  const r = applyProgram(db, p); applyProgram(db, p);
  assert.deepEqual(db.songs[0].lights, { Chorus: 'mine', 'Verse 1': 'y' }); assert.deepEqual(db.songs[0].lightFx, { Chorus: 'bar' });
  assert.equal(db.lights.scenes.length, 1); assert.equal(db.lights.scenes[0].msgs[0].n, 120); assert.equal(r.scenes, 1);
});
test('clear: the light links of a song are emptied (all of them), then the new ones of the same file are set; arrangement = the song\'s own order', () => {
  const db = DB(); Object.assign(db.songs[0], { lights: { Chorus: 'mine', 'Verse 1': 'old' }, lightFx: { Chorus: 'bar' }, lightEnd: true, arrangement: ['#0', '#0'] });
  const r = applyProgram(db, { v: 1, serviceId: 'v1', songs: [{ id: 's1', clear: ['lights', 'lightFx', 'lightEnd', 'body', 'stems'], lights: { 'Verse 1': 'new' }, arrangement: ['Verse 1'] }] });
  assert.deepEqual(db.songs[0].lights, { 'Verse 1': 'new' }); assert.equal(db.songs[0].lightFx, undefined); assert.equal(db.songs[0].lightEnd, undefined);
  assert.equal(db.songs[0].body, 'Verse 1:\n[E]unu doi', 'only the light links can be cleared'); assert.deepEqual(db.songs[0].arrangement, ['Verse 1']);
  assert.match(programReport(r), /luminile legate de secțiuni scoase/);
  applyProgram(db, { v: 1, serviceId: 'v1', songs: [{ id: 's1', arrangement: [] }] }); assert.equal(db.songs[0].arrangement, undefined);
  const again = applyProgram(db, { v: 1, serviceId: 'v1', songs: [{ id: 's1', clear: ['lightFx'] }] }); assert.equal(again.cleared, undefined, 'nothing left to clear: not reported');
});
test('mediaFolders: files that are in media go into the folder; a folder chosen by hand stays; files that are not here are skipped', () => {
  const db = DB(); db.mediaFolders = { 'a.mp4': 'Al meu' };
  const r = applyProgram(db, { v: 1, serviceId: 'v1', mediaFolders: { 'a.mp4': 'Concert', 'b - centru.mp4': 'Concert', '../c.mp4': 'Concert', 'lipsa.mp4': 'Concert', 'd.mp4': '' } }, undefined, f => f !== 'lipsa.mp4');
  assert.deepEqual(db.mediaFolders, { 'a.mp4': 'Al meu', 'b - centru.mp4': 'Concert', 'c.mp4': 'Concert' }); assert.equal(r.filed, 2); assert.match(programReport(r), /2 fundaluri puse în folder/);
  assert.equal(applyProgram(db, { v: 1, serviceId: 'v1', mediaFolders: { 'b - centru.mp4': 'Altul' } }).filed, undefined);
});
test('copyService: a new program next to the old one; the old one is not touched; applied twice = one copy', () => {
  const db = DB(), p = { v: 1, serviceId: 'v1', copyService: { id: 'v2', title: 'Concert actualizat' }, items: [{ id: 'c' }, { id: 'a', set: { background: 'x.mp4' } }] };
  const r = applyProgram(db, p); applyProgram(db, p);
  assert.equal(db.plan.services.length, 2); assert.deepEqual(db.plan.services[0].items.map(x => x.id), ['a', 'b', 'c']); assert.equal(db.plan.services[0].items[0].background, undefined);
  assert.deepEqual(db.plan.services[1].items.map(x => x.id), ['v2:c', 'v2:a', 'v2:b']); assert.equal(db.plan.services[1].items[1].background, 'x.mp4');
  assert.equal(db.plan.services[1].title, 'Concert actualizat'); assert.equal(r.serviceId, 'v2');
});
test('title + addServices: the service gets a new name, the old program is kept next to it (added once)', () => {
  const db = DB(), old = { id: 'old', title: 'Concert (cum era)', date: '2026-12-20', items: [{ id: 'old:a', kind: 'song', songId: 's1', title: 'Unu' }] };
  const p = { v: 1, serviceId: 'v1', title: 'Concert colinde actualizat', addServices: [old], items: [] };
  const r = applyProgram(db, p); applyProgram(db, p);
  assert.equal(db.plan.services.length, 2); assert.equal(db.plan.services[0].title, 'Concert colinde actualizat'); assert.equal(db.plan.services[0].items.length, 3);
  assert.equal(db.plan.services[1].items[0].id, 'old:a'); assert.equal(r.renamed, true);
  assert.throws(() => applyProgram(DB(), { v: 1, serviceId: 'v1', addServices: [{ id: 'x', items: [{ id: 'q', kind: 'song', songId: 'nu' }] }] }), /nu e în bibliotecă/);
});
test('tracks: the tracks of a song put back as another library has them; only with files that are here', () => {
  const db = DB(); db.songs[0].stems = [{ file: 'proba.wav', name: 'Probă', vol: 1 }]; db.songs[0].cues = [{ t: 8, slide: 0, mark: true }]; db.songs[0].trackBpm = 120; db.songs[0].bpm = 120; db.songs[0].beatOffset = 0.498;
  const tracks = { stems: [{ file: 'stem-s1-01 Click.wav', name: 'Click', vol: 0 }, { file: 'stem-s1-03 Drums.wav', name: 'Drums', vol: 1 }], cues: [{ t: 21.15, slide: 0, mark: true, conf: 0.7 }, { t: 30.38, slide: 1, fix: true }],
    cueOrder: ['Verse 1', 'Chorus'], trackBpm: 156, bpm: 156, trackBeats: 3 };
  const r = applyProgram(db, { v: 1, serviceId: 'v1', songs: [{ id: 's1', tracks }], items: [{ id: 'a', set: { arrangement: ['#0'] } }] }, 'acum', f => f !== 'lipsa.wav');
  const s = db.songs[0];
  assert.deepEqual(s.stems.map(x => x.name), ['Click', 'Drums']); assert.equal(s.cues.length, 2); assert.equal(s.cues[1].fix, true); assert.deepEqual(s.cueOrder, ['Verse 1', 'Chorus']);
  assert.equal(s.trackBpm, 156); assert.equal(s.bpm, 156); assert.equal(s.trackBeats, 3); assert.equal(s.beatOffset, undefined); assert.equal(s.body, 'Verse 1:\n[E]unu doi');
  assert.equal(r.tracks, 1); assert.match(programReport(r), /track-urile puse la 1 cântare/);
  assert.throws(() => applyProgram(DB(), { v: 1, serviceId: 'v1', songs: [{ id: 's1', tracks: { stems: [{ file: 'lipsa.wav', name: 'X' }] } }] }, 'acum', f => f !== 'lipsa.wav'), /nu sunt pe acest calculator/);
});
test('tracks.replaces: put back only over the tracks the file came to replace; the order of the sections comes with them', () => {
  const mk = stems => { const db = DB(); db.songs[0].stems = stems.map(f => ({ file: f, name: f })); db.plan.services[0].items[0].arrangement = ['Chorus']; return db; };
  const patch = { v: 1, serviceId: 'v1', songs: [{ id: 's1', tracks: { replaces: ['proba-2.wav', 'proba-1.wav'], stems: [{ file: 'bun.wav', name: 'Bun' }], cues: [], arrangement: ['#0', '#0'] } }] };
  const a = mk(['proba-1.wav', 'proba-2.wav']), ra = applyProgram(a, patch);
  assert.deepEqual(a.songs[0].stems.map(x => x.file), ['bun.wav']); assert.deepEqual(a.plan.services[0].items[0].arrangement, ['#0', '#0']); assert.equal(ra.tracks, 1);
  const b = mk(['noile-mele.wav']), rb = applyProgram(b, patch);                          // he brought his real tracks meanwhile
  assert.deepEqual(b.songs[0].stems.map(x => x.file), ['noile-mele.wav']); assert.deepEqual(b.plan.services[0].items[0].arrangement, ['Chorus']); assert.equal(rb.tracksKept, 1); assert.equal(rb.tracks, undefined);
  assert.match(programReport(rb), /1 cântare are între timp alte track-uri/);
});

test('stage layouts by id (the old one kept as „înainte”), the one shown, and light scenes changed', () => {
  const db = DB(); db.stageLayouts = [{ id: 'L1', name: 'Muzicieni', bg: '#000000', els: [{ id: 'e1', type: 'now' }] }]; db.stageLayoutOn = 'L1';
  db.lights = { scenes: [{ id: 'k', name: 'Stins', color: '#444444', fade: 0, msgs: [] }] };
  const r = applyProgram(db, { v: 1, serviceId: 'v1', stageLayouts: [{ id: 'L1', name: 'Trupa', els: [{ id: 'e2', type: 'now', fit: 'fill' }] }, { id: 'L2', name: 'Nou', els: [] }],
    stageLayoutOn: 'L1', lightScenesSet: [{ id: 'k', name: 'Stins lin', fade: 3 }, { id: 'nu-e', fade: 2 }] });
  assert.equal(db.stageLayouts.find(x => x.id === 'L1').els[0].fit, 'fill');
  assert.equal(db.stageLayouts.find(x => x.id === 'L1-inainte').els[0].id, 'e1');
  assert.ok(db.stageLayouts.some(x => x.id === 'L2')); assert.equal(db.stageLayoutOn, 'L1');
  assert.deepEqual([db.lights.scenes[0].name, db.lights.scenes[0].fade], ['Stins lin', 3]);
  assert.match(programReport(r), /scenă pusă/); assert.match(programReport(r), /1 scene de lumini schimbate/);
});

test('🗑 light scenes are taken out into the bin and come back; a scene the program uses is refused', () => {
  const db = DB(); db.lights = { scenes: [{ id: 'old1', name: 'vechi 1', msgs: [] }, { id: 'old2', name: 'vechi 2', msgs: [] }, { id: 'keep', name: 'Scenă', msgs: [] }] };
  db.plan.services[0].items[0].light = 'keep'; db.setlist = [{ id: 'x', light: 'old2' }];
  assert.throws(() => applyProgram(structuredClone(db), { v: 1, serviceId: 'v1', items: [], lightScenesOff: ['keep'] }), /folosite în program/);
  assert.throws(() => applyProgram(structuredClone(db), { v: 1, serviceId: 'v1', items: [], lightScenesOff: ['old2'] }), /old2/, 'the program on the screens counts too');
  const n = db.plan.services[0].items.length, r = applyProgram(db, { v: 1, serviceId: 'v1', items: [], lightScenesOff: ['old1', 'nope'] });
  assert.equal(r.scenesOff, 1); assert.deepEqual(db.lights.scenes.map(x => x.id), ['old2', 'keep']); assert.equal(db.lights.bin[0].id, 'old1');
  assert.equal(db.plan.services[0].items.length, n, 'the program itself is untouched'); assert.match(programReport(r), /1 scene de lumini scoase/);
  const b = applyProgram(db, { v: 1, serviceId: 'v1', items: [], lightScenesBack: ['old1'] });
  assert.equal(b.scenesBack, 1); assert.equal(db.lights.scenes.length, 3); assert.equal(db.lights.bin.length, 0); assert.equal(db.lights.scenes[2].binnedAt, undefined);
});
