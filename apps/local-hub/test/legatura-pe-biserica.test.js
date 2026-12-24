// 🏠 25 Dec 2026: a link of its own for each church kept on one computer. The computer's own church travels whole (program,
// songs, look, tracks); a second church only with its program and the songs of its own programs. Made-up churches and songs.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { freePort } from './free-port.js';
import { createReverbSync, REVERB } from '../src/reverb-sync.js';
import { defaultPlan, newToken } from '../src/plan.js';

const PORT = await freePort(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bnc-legatura-'));
process.env.DATA_DIR = dir; process.env.PORT = `${PORT}`; process.env.PIN = '1111'; process.env.LEADER_PIN = '2222';

// Reverb online, made up: two churches, each with its key; a code for each (and one of a third church)
const KEY = { alfa: 'A'.repeat(30), beta: 'B'.repeat(30) }, CHURCH = { [KEY.alfa]: { id: 'cloud-alfa', name: 'Alfa' }, [KEY.beta]: { id: 'cloud-beta', name: 'Beta' } };
const CODES = { BBBB2345: { church: CHURCH[KEY.beta], key: KEY.beta }, GGGG2345: { church: { id: 'cloud-gama', name: 'Gama' }, key: 'G'.repeat(30) } };
const calls = [], realFetch = globalThis.fetch;
globalThis.fetch = async (url, o) => {
  if (!String(url).startsWith(REVERB.url)) return realFetch(url, o);
  const m = JSON.parse(o.body), res = b => ({ status: 200, ok: true, json: async () => b });
  calls.push({ fn: String(url).split('/').pop(), key: m.key, action: m.action, songs: (m.songs || []).map(x => x.title) });
  if (m.action === 'use') { const c = CODES[String(m.code).replace(/[^A-Z0-9]/gi, '').toUpperCase()]; if (!c) return res({}); return res(m.peek ? { church: c.church } : { key: c.key, church: c.church }); }
  if (m.action === 'pull') return res({ church: CHURCH[m.key], doc: null, version: 0, people: [] });
  if (/Push$|^push$/.test(m.action)) return res({ version: 1, saved: 1 });
  if (/Pull$/.test(m.action)) return res(m.action === 'songsPull' ? { songs: [] } : { doc: null, version: 0 });
  return res({ ok: true });
};

let server;
before(async () => { ({ server } = await import('../src/server.js')); await new Promise(r => server.listening ? r() : server.once('listening', r)); });
after(() => { server.close(); for (const c of server._wss?.clients ?? []) c.terminate(); globalThis.fetch = realFetch; });

const H = { 'content-type': 'application/json', 'x-pin': '2222' }, base = `http://localhost:${PORT}`;
const get = p => realFetch(base + p, { headers: H }).then(r => r.json());
const post = (p, b) => realFetch(base + p, { method: 'POST', headers: H, body: JSON.stringify(b) }).then(r => r.json());
function client() {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`), queue = []; let waiters = [];
  ws.on('message', d => { const m = JSON.parse(d); const w = waiters.find(w => w.f(m)); if (w) { waiters = waiters.filter(x => x !== w); w.r(m); } else queue.push(m); });
  const next = f => { const i = queue.findIndex(f); if (i >= 0) return Promise.resolve(queue.splice(i, 1)[0]); return new Promise(r => waiters.push({ f, r })); };
  return { ws, next, send: o => ws.send(JSON.stringify(o)), open: new Promise(r => ws.on('open', r)) };
}
const of = (key, action) => calls.filter(c => c.key === key && (!action || c.action === action));

test('a second church on the same computer gets a link of its own, for its program only', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'blank' }); const home = (await a.next(m => m.type === 'state')).state.church.id;

  // the computer's own church: linked whole, as before
  const mine = await post('/api/songs', { title: 'Cântare de acasă', body: 'Un rând de probă\nAl doilea rând' });
  const st1 = await post('/api/reverb', { key: KEY.alfa });
  assert.equal(st1.linked, true); assert.equal(st1.church.name, 'Alfa'); assert.ok(!st1.lite, 'the first link is the whole one');
  assert.ok(of(KEY.alfa, 'settingsPull').length, 'the look travels with the computer\'s own church');
  assert.ok(of(KEY.alfa, 'songsPush').some(c => c.songs.includes('Cântare de acasă')), 'its whole library goes up');

  // a second church is opened: it is not linked, and the page says where the computer belongs
  a.send({ type: 'addChurch', name: 'Beta', city: 'Undeva', code: '7391' });
  assert.equal((await a.next(m => m.type === 'church')).ok, true);
  const beta = (await a.next(m => m.type === 'state' && m.state.church.name === 'Beta')).state.church.id;
  const st2 = await get('/api/reverb');
  assert.deepEqual([st2.linked, st2.lite, st2.home, st2.here], [false, true, 'Alfa', 'Beta']);

  // a code from another church than the one open here: asked first, nothing linked
  const wrong = await post('/api/reverb', { code: 'GGGG-2345' });
  assert.match(wrong.ask.text, /„Gama”.*„Beta”/s); assert.equal((await get('/api/reverb')).linked, false);

  // the church has a program with one song; the right code links it
  const hers = await post('/api/songs', { title: 'Cântare din programul Beta', body: 'Alt rând de probă\nȘi încă unul' });
  await post('/api/plan', { op: 'addService', date: '2027-01-10T08:00:00.000Z', title: 'Duminică la Beta' });
  const svc = (await get('/api/plan')).services.find(s => s.title === 'Duminică la Beta');
  await post('/api/plan', { op: 'setItems', id: svc.id, items: [{ id: 'm1', kind: 'song', songId: hers.id, title: 'Cântare din programul Beta', minutes: 4 }] });
  calls.length = 0;
  const st3 = await post('/api/reverb', { code: 'BBBB-2345' });
  assert.deepEqual([st3.linked, st3.lite, st3.church.name, st3.home], [true, true, 'Beta', 'Alfa']);
  assert.ok(fs.existsSync(path.join(dir, `reverb-online-${beta}.json`)), 'its link has a file of its own');
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'reverb-online.json'), 'utf8')).key, KEY.alfa, 'the computer\'s own link is untouched');
  assert.ok(of(KEY.beta, 'push').length, 'the program of the second church goes up');
  const up = of(KEY.beta, 'songsPush').flatMap(c => c.songs);
  assert.deepEqual(up, ['Cântare din programul Beta'], 'only the songs of its own programs go up');
  for (const act of ['settingsPull', 'settingsPush', 'tracksPull', 'tracksPush', 'hello', 'mediaList'])
    assert.equal(of(KEY.beta, act).length, 0, act + ': the look, the tracks and the address stay with the computer\'s own church');
  assert.ok(mine.id !== hers.id);

  // back home: the page shows the computer's own link; both go on side by side
  a.send({ type: 'switchChurch', id: home }); assert.equal((await a.next(m => m.type === 'church')).ok, true);
  await a.next(m => m.type === 'state' && m.state.church.id === home);
  const st4 = await get('/api/reverb');
  assert.deepEqual([st4.linked, !!st4.lite, st4.church.name], [true, false, 'Alfa']);

  // unlinking the second church takes only its link away
  a.send({ type: 'switchChurch', id: beta, code: '7391' }); assert.equal((await a.next(m => m.type === 'church')).ok, true);
  await a.next(m => m.type === 'state' && m.state.church.id === beta);
  const st5 = await post('/api/reverb', { off: true });
  assert.deepEqual([st5.linked, st5.lite, st5.home], [false, true, 'Alfa']);
  assert.ok(!fs.existsSync(path.join(dir, `reverb-online-${beta}.json`)));
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'reverb-online.json'), 'utf8')).key, KEY.alfa);
  a.ws.close();
});

test('the songs of a second church: its programs\' songs go up once; from online come only the ones it has or asks for', async () => {
  const files = {}, fsx = { readFileSync: f => { if (!(f in files)) throw new Error('none'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } };
  const cloud = [{ local_id: 'strain', title: 'A altei biserici', body: 'x', updated_at: '2026-12-01T10:00:00.000Z' },
    { local_id: 's1', title: 'Din program', body: 'corectată pe telefon', updated_at: '2026-12-20T10:00:00.000Z' }];
  const pushed = [], pulls = [];
  const fetchImpl = async (url, o) => {
    const m = JSON.parse(o.body), res = b => ({ status: 200, ok: true, json: async () => b });
    if (m.action === 'pull') return res({ church: { id: 'c', name: 'B' }, doc: { services: [], departments: [], volunteers: [] }, version: 1, people: [] });
    if (m.action === 'push') return res({ version: 2 });
    if (m.action === 'songsPull') { pulls.push(m.since); return res({ songs: cloud.filter(x => !m.since || x.updated_at > m.since) }); }
    if (m.action === 'songsPush') { pushed.push(...m.songs.map(x => x.local_id)); return res({ saved: m.songs.length }); }
    return res({ ok: true });
  };
  const lib = [{ id: 's1', title: 'Din program', body: 'veche', updatedAt: '2026-11-01T10:00:00.000Z' }, { id: 's2', title: 'Adăugată mai târziu', body: 'y', updatedAt: '2026-10-01T10:00:00.000Z' },
    { id: 'acasa', title: 'Doar a bisericii de acasă', body: 'z', updatedAt: '2026-12-24T10:00:00.000Z' }];
  const asked = new Set(['s1']);
  const songs = { scoped: true, saved: () => {}, list: () => lib.filter(x => asked.has(x.id)), missing: () => [...asked].filter(id => !lib.some(x => x.id === id)),
    apply: c => { const s = lib.find(x => x.id === c.local_id); if (!s && !asked.has(c.local_id)) return 'skip';
      if (!s) { lib.push({ id: c.local_id, title: c.title, body: c.body, updatedAt: c.updated_at }); return true; }
      if (Date.parse(c.updated_at) > Date.parse(s.updatedAt)) { s.body = c.body; s.updatedAt = c.updated_at; return true; } return false; } };
  const r = createReverbSync({ file: '/lite', fs: fsx, getPlan: () => defaultPlan(), liveId: () => null, applied: () => {}, newToken, hubUrl: () => '', songs, fetchImpl, every: 1e9 });
  await r.link('K'.repeat(30), 'local');
  assert.deepEqual(pushed, ['s1'], 'only the song of its program; the home church\'s newest song stays home');
  assert.equal(lib.find(x => x.id === 's1').body, 'corectată pe telefon', 'a song it has is corrected from online');
  assert.ok(!lib.some(x => x.id === 'strain'), 'a song of the other library does not come in');

  pushed.length = 0; asked.add('s2'); await r.syncNow();
  assert.deepEqual(pushed, ['s2'], 'a song put in a program later goes up, even if it was last changed long ago');
  pushed.length = 0; await r.syncNow(); assert.deepEqual(pushed, [], 'and only once');

  pulls.length = 0; asked.add('strain'); await r.syncNow();
  assert.equal(pulls[0], '', 'a program asks for a song left online: everything is read once more');
  assert.ok(lib.some(x => x.id === 'strain'), 'and the song comes in');
  r.unlink();
});
