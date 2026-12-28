// 🎚 Atmosferă: the background and the starting light of a moment are saved together, or not at all.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { atmosphereCheck, atmosphereApply } from '../src/atmosfera.js';
import { freePort } from './free-port.js';

// --- on a real hub, with two operators ---------------------------------------------------------------------------------
const PORT = await freePort();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bnc-atmos-'));
process.env.DATA_DIR = dir; process.env.PORT = `${PORT}`; process.env.PIN = '1111'; process.env.LEADER_PIN = '2222';
let server;
before(async () => { ({ server } = await import('../src/server.js')); await new Promise(r => server.listening ? r() : server.once('listening', r)); });
after(() => { server.close(); for (const c of server._wss?.clients ?? []) c.terminate(); });

// --- the rules alone -------------------------------------------------------------------------------------------------
const list = () => [{ id: 'a', title: 'Unu' }, { id: 'b', title: 'Doi', background: 'vechi.jpg', light: 'z1' }, { id: 'c', title: 'Trei' }];
const have = { church: 'bis', program: 'p1', mediaOk: n => ['nou.jpg', 'vechi.jpg'].includes(n), sceneOk: id => ['z1', 'z2'].includes(id) };
const cmd = (o = {}) => ({ type: 'itemAtmosphere', id: 'b', church: 'bis', program: 'p1', expect: { background: 'vechi.jpg', light: 'z1' }, set: { background: 'nou.jpg', light: 'z2' }, ...o });

test('🎚 the rules: both are accepted together; the moment goes by its id, wherever it is in the list', () => {
  const r = atmosphereCheck(cmd(), { ...have, setlist: list(), liveItem: 0 });
  assert.deepEqual(r, { ok: true, index: 1, patch: { background: 'nou.jpg', light: 'z2' } });
  const moved = list().reverse();                                       // another operator moved the program
  assert.equal(atmosphereCheck(cmd(), { ...have, setlist: moved, liveItem: 2 }).index, 1);
  assert.equal(atmosphereCheck(cmd({ id: 'c', expect: { background: '', light: '' } }), { ...have, setlist: moved, liveItem: 2 }).index, 0, 'by id, not by the place the page saw');
  const it = atmosphereApply({ id: 'b', background: 'vechi.jpg', light: 'z1' }, { background: '', light: '' });
  assert.deepEqual(it, { id: 'b', background: '' }, 'taken off: the background stays an empty name, the light is removed');
  assert.deepEqual(atmosphereCheck(cmd({ set: { light: 'z2' } }), { ...have, setlist: list() }).patch, { light: 'z2' }, 'only one of them is fine too');
});

test('🎚 the rules: anything wrong refuses the whole save', () => {
  const at = (o, more = {}) => atmosphereCheck(cmd(o), { ...have, setlist: list(), liveItem: -1, ...more }).code;
  assert.equal(at({}, { liveItem: 1 }), 'live', 'a moment on the screens is not touched');
  assert.equal(at({ id: 'zz' }), 'gone');
  assert.equal(at({ expect: { background: 'altul.jpg', light: 'z1' } }), 'changed', 'someone changed it in between');
  assert.equal(at({ expect: { background: 'vechi.jpg', light: '' } }), 'changed');
  assert.equal(at({ church: 'alta' }), 'church');
  assert.equal(at({ program: 'p2' }), 'program');
  assert.equal(at({ set: { background: 'lipsa.jpg', light: 'z2' } }), 'media', 'a good light does not save when the background is missing');
  assert.equal(at({ set: { background: 'nou.jpg', light: 'nu-exista' } }), 'scene', 'a good background does not save when the scene is missing');
  assert.equal(at({ set: { background: '../x.jpg' } }), 'media');
  assert.equal(at({ set: {} }), 'bad'); assert.equal(at({ set: { background: 5 } }), 'bad'); assert.equal(at({ set: { title: 'x' } }), 'bad');
  assert.equal(at({ expect: null }), 'bad'); assert.equal(at({ id: '' }), 'bad');
  assert.equal(at({ set: { background: 'vechi.jpg', light: 'z1' } }), 'same');
  assert.equal(atmosphereCheck(cmd(), { ...have, setlist: [...list(), { id: 'b' }] }).code, 'gone', 'two moments with one id: refused');
  for (const bad of [null, undefined, {}, { id: 'b' }]) assert.equal(atmosphereCheck(bad, { ...have, setlist: list() }).ok, false);
});

function client() {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`);
  const queue = []; let waiters = [];
  const me = { ws, state: null };
  ws.on('message', d => { const m = JSON.parse(d); if (m.state) me.state = m.state; const w = waiters.find(w => w.f(m)); if (w) { waiters = waiters.filter(x => x !== w); w.r(m); } else queue.push(m); });
  const next = f => { const i = queue.findIndex(f); if (i >= 0) return Promise.resolve(queue.splice(i, 1)[0]); return new Promise(r => waiters.push({ f, r })); };
  return Object.assign(me, { next, send: o => ws.send(JSON.stringify(o)), open: new Promise(r => ws.on('open', r)) });
}

test('🎚 on the hub: one command saves both; LIVE, a moved program, a missing file and no right to control are refused whole; Ctrl+Z takes both back', async () => {
  fs.mkdirSync(path.join(dir, 'media'), { recursive: true });
  for (const f of ['atm-unu.jpg', 'atm-doi.jpg']) fs.writeFileSync(path.join(dir, 'media', f), Buffer.alloc(64));
  const a = client(), b = client(), v = client(); await Promise.all([a.open, b.open, v.open]);
  let st = (await a.next(m => m.type === 'hello')).state; await b.next(m => m.type === 'hello'); await v.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login' && m.ok);   // the leader: only a leader changes the program

  b.send({ type: 'login', pin: '1111' }); await b.next(m => m.type === 'login' && m.ok);   // an operator: enough for Atmosferă
  const state = async () => { await new Promise(r => setTimeout(r, 150)); return a.state; };   // (the answer comes before the new state)
  const last = async f => { for (let i = 0; i < 60; i++) { if (a.state && f(a.state)) return a.state; await new Promise(r => setTimeout(r, 50)); } assert.fail('the hub did not get there'); };
  const n0 = st.setlist.length;
  for (const t of ['Atm A', 'Atm B', 'Atm C']) a.send({ type: 'addItem', kind: 'other', title: t });
  a.send({ type: 'saveLightScene', scene: { id: 'atm-z1', name: 'Atm cald', color: '#ffaa00', msgs: [] } });
  a.send({ type: 'saveLightScene', scene: { id: 'atm-z2', name: 'Atm rece', color: '#0088ff', msgs: [] } });
  st = await last(s => s.setlist.length === n0 + 3 && s.lights?.scenes?.some(z => z.id === 'atm-z2'));
  const [A, B, C] = ['Atm A', 'Atm B', 'Atm C'].map(t => st.setlist.find(x => x.title === t));
  const at = t => st.setlist.findIndex(x => x.title === t);
  assert.ok(A.id && B.id && C.id && new Set([A.id, B.id, C.id]).size === 3, 'every moment has its own id');
  a.send({ type: 'go', item: at('Atm A'), slide: 0 }); st = await last(s => s.live.item === at('Atm A'));
  const base = { type: 'itemAtmosphere', church: st.church.id, program: st.service?.planId || '', expect: { background: '', light: '' } };
  const ask = async (c, o) => { const req = 'r' + Math.random().toString(36).slice(2); c.send({ ...base, ...o, req }); return c.next(m => m.type === 'atmosphere' && m.req === req); };

  // 1. both, in one go
  let r = await ask(b, { id: B.id, set: { background: 'atm-unu.jpg', light: 'atm-z1' } });
  assert.equal(r.ok, true); st = await state();
  assert.deepEqual([st.setlist[at('Atm B')].background, st.setlist[at('Atm B')].light], ['atm-unu.jpg', 'atm-z1']);
  assert.equal(st.live.background || '', '', 'nothing went to the screens: it is only kept on the moment');

  // 2. the other operator still has the old values on screen: refused, nothing changes
  r = await ask(a, { id: B.id, set: { background: 'atm-doi.jpg', light: 'atm-z2' } });
  assert.deepEqual([r.ok, r.code], [false, 'changed']);
  // 3. a missing file with a good light; a missing scene with a good file: neither half is kept
  const seen = { background: 'atm-unu.jpg', light: 'atm-z1' };
  r = await ask(a, { id: B.id, expect: seen, set: { background: 'nu-exista.jpg', light: 'atm-z2' } }); assert.equal(r.code, 'media');
  r = await ask(a, { id: B.id, expect: seen, set: { background: 'atm-doi.jpg', light: 'nu-exista' } }); assert.equal(r.code, 'scene');
  // 4. LIVE
  r = await ask(b, { id: A.id, set: { background: 'atm-doi.jpg', light: 'atm-z2' } }); assert.equal(r.code, 'live');
  // 5. no right to control: the usual answer, nothing saved
  v.send({ ...base, id: C.id, set: { background: 'atm-doi.jpg' }, req: 'v1' }); assert.equal((await v.next(m => m.type === 'error')).type, 'error');
  // 6. another church / another program on the page
  r = await ask(b, { id: C.id, church: 'alta-biserica', set: { light: 'atm-z2' } }); assert.equal(r.code, 'church');
  r = await ask(b, { id: C.id, program: 'alt-program', set: { light: 'atm-z2' } }); assert.equal(r.code, 'program');
  st = await state();
  assert.deepEqual([st.setlist[at('Atm B')].background, st.setlist[at('Atm B')].light], ['atm-unu.jpg', 'atm-z1'], 'after all the refusals B is as it was');
  assert.deepEqual([st.setlist[at('Atm A')].background || '', st.setlist[at('Atm A')].light || '', st.setlist[at('Atm C')].background || '', st.setlist[at('Atm C')].light || ''], ['', '', '', '']);

  // 7. the program is moved by the leader while the operator's window is open: the save still lands on the right moment
  const from = at('Atm C'), to = at('Atm A');
  a.send({ type: 'moveItem', item: from, to }); st = await last(s => s.setlist[to]?.title === 'Atm C');
  r = await ask(b, { id: C.id, set: { background: 'atm-doi.jpg', light: 'atm-z2' } });
  assert.equal(r.ok, true); st = await state();
  const c2 = st.setlist.find(x => x.id === C.id), b2 = st.setlist.find(x => x.id === B.id);
  assert.deepEqual([c2.background, c2.light], ['atm-doi.jpg', 'atm-z2']); assert.deepEqual([b2.background, b2.light], ['atm-unu.jpg', 'atm-z1'], 'the neighbour is untouched');
  // 8. the moment taken out meanwhile
  a.send({ type: 'removeItem', item: st.setlist.findIndex(x => x.id === B.id) }); await last(s => !s.setlist.some(x => x.id === B.id));
  r = await ask(b, { id: B.id, expect: seen, set: { light: 'atm-z2' } }); assert.equal(r.code, 'gone');

  // 9. Ctrl+Z: one step takes the background AND the light back (first the removal, then C's save)
  a.send({ type: 'undo' }); await a.next(m => m.type === 'undone' && m.ok); st = await last(s => s.setlist.some(x => x.id === B.id));
  a.send({ type: 'undo' }); const u = await a.next(m => m.type === 'undone' && m.ok);
  assert.equal(u.name, 'atmosfera momentului'); st = await state();
  const c3 = st.setlist.find(x => x.id === C.id);
  assert.deepEqual([c3.background || '', c3.light || ''], ['', ''], 'both came off in one step');
  // 10. taking both off
  r = await ask(b, { id: B.id, expect: seen, set: { background: '', light: '' } }); assert.equal(r.ok, true);
  st = await state(); const b3 = st.setlist.find(x => x.id === B.id);
  assert.deepEqual([b3.background || '', b3.light || ''], ['', '']);
  for (const c of [a, b, v]) c.ws.close();
});
