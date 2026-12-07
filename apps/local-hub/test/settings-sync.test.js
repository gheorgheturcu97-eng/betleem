import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeDoc, createReverbSync } from '../src/reverb-sync.js';

test('mergeDoc: each side keeps its own changes', () => {
  const base = { display: { main: { size: 6, font: 'Montserrat' } }, mediaFolders: { 'a.jpg': 'Anunțuri' } };
  const home = { display: { main: { size: 7, font: 'Montserrat' } }, mediaFolders: { 'a.jpg': 'Anunțuri' } };                     // laptop: text bigger
  const church = { display: { main: { size: 6, font: 'Inter' } }, mediaFolders: { 'a.jpg': 'Anunțuri', 'b.mp4': 'Motion/Cathedral' } };   // Mac mini: font + folder
  assert.deepEqual(mergeDoc(home, base, church), { display: { main: { size: 7, font: 'Inter' } }, mediaFolders: { 'a.jpg': 'Anunțuri', 'b.mp4': 'Motion/Cathedral' } });
});

test('mergeDoc: lists with id merge item by item; deletions stay deleted', () => {
  const base = { stageLayouts: [{ id: 'a', name: 'Trupa' }, { id: 'b', name: 'Vechi' }] };
  const home = { stageLayouts: [{ id: 'a', name: 'Trupa mare' }, { id: 'b', name: 'Vechi' }, { id: 'c', name: 'Nou acasă' }] };
  const church = { stageLayouts: [{ id: 'a', name: 'Trupa' }] };                                                              // 'b' deleted at church
  assert.deepEqual(mergeDoc(home, base, church), { stageLayouts: [{ id: 'a', name: 'Trupa mare' }, { id: 'c', name: 'Nou acasă' }] });
});

test('sync: two computers meet through the online copy', async () => {
  let online = { doc: null, version: 0 };
  const fetchImpl = async (u, o) => { const m = JSON.parse(o.body); let j = {};
    if (m.action === 'pull') j = { church: { id: 'c', name: 'B' }, doc: { services: [], departments: [], volunteers: [] }, version: 1, people: [] };
    if (m.action === 'settingsPull') j = online;
    if (m.action === 'settingsPush') { if (m.version !== online.version) return { status: 409, ok: false, json: async () => ({}) }; online = { doc: m.doc, version: online.version + 1 }; j = { version: online.version }; }
    return { status: 200, ok: true, json: async () => j }; };
  const mem = {}, fsx = { readFileSync: f => { if (!(f in mem)) throw new Error('no'); return mem[f]; }, writeFileSync: (f, d) => { mem[f] = d; } };
  const mk = (name, look) => { const plan = { services: [], departments: [], volunteers: [] };
    const sync = createReverbSync({ file: name, fs: fsx, getPlan: () => plan, applied: () => {}, liveId: () => null, newToken: () => 'x', hubUrl: () => '', fetchImpl, every: 1e9,
      settings: { ready: () => true, get: () => structuredClone(look), apply: d => { Object.keys(look).forEach(k => delete look[k]); Object.assign(look, d); return true; } } });
    return { sync, look }; };
  const mini = mk('mini', { mediaFolders: { 'a.jpg': 'Anunțuri' } }), mac = mk('mac', {});
  await mini.sync.link('k'.repeat(30), 'c'); await mac.sync.link('k'.repeat(30), 'c');
  assert.deepEqual(mac.look, { mediaFolders: { 'a.jpg': 'Anunțuri' } });                 // the laptop got the church's folders
  mac.look.mediaFolders['p.jpg'] = 'Predici'; await mac.sync.syncNow(); await mini.sync.syncNow();
  assert.equal(mini.look.mediaFolders['p.jpg'], 'Predici');                                // and the church got the laptop's change
});
