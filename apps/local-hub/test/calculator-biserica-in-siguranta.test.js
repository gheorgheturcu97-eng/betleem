// 🔒 Redesign, stage 2 (data safety), the church computer. The scenarios found by the audit of 29 Dec 2026, run for real
// against the server: a Planning page left open on church A never writes into church B after the church was switched, the
// open pages are told to load the plan of the church of now, and the church is not switched under a program that is on the
// screen unless asked twice. Made-up churches.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { freePort } from './free-port.js';

const PORT = await freePort(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bnc-siguranta-'));
process.env.DATA_DIR = dir; process.env.PORT = `${PORT}`; process.env.PIN = '1111'; process.env.LEADER_PIN = '2222';
let server;
before(async () => { ({ server } = await import('../src/server.js')); await new Promise(r => server.listening ? r() : server.once('listening', r)); });
after(() => { server.close(); for (const c of server._wss?.clients ?? []) c.terminate(); });

const base = `http://localhost:${PORT}`;
const call = async (p, body, church) => { const r = await fetch(base + p, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', 'x-pin': '2222', ...(church ? { 'x-church': church } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, church: r.headers.get('x-church'), json: await r.json() }; };
function client() {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`), queue = []; let waiters = [];
  ws.on('message', d => { const m = JSON.parse(d); const w = waiters.find(w => w.f(m)); if (w) { waiters = waiters.filter(x => x !== w); w.r(m); } else queue.push(m); });
  const next = f => { const i = queue.findIndex(f); if (i >= 0) return Promise.resolve(queue.splice(i, 1)[0]); return new Promise(r => waiters.push({ f, r })); };
  return { ws, next, send: o => ws.send(JSON.stringify(o)), open: new Promise(r => ws.on('open', r)), drop: () => { queue.length = 0; } };
}
const goals = j => (j.goals || []).map(g => g.text);

test('a page that holds the plan of church A cannot write into church B after the switch', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'blank' }); const home = (await a.next(m => m.type === 'state')).state.church.id;

  const first = await call('/api/plan');
  assert.equal(first.status, 200); assert.equal(first.church, home, 'every answer says whose plan it is');

  a.drop(); a.send({ type: 'addChurch', name: 'Beta', city: 'Probă', code: '7391' });
  assert.equal((await a.next(m => m.type === 'church')).ok, true);
  const beta = (await a.next(m => m.type === 'state' && m.state.church.name === 'Beta')).state.church.id;
  await a.next(m => m.type === 'planChanged');        // the open Planning pages are told to load the plan of the church of now

  // the page still shows A (it has not reloaded yet) and the leader saves an objective
  const late = await call('/api/plan', { op: 'saveGoal', goal: { text: 'Obiectiv scris pentru A' } }, home);
  assert.equal(late.status, 409); assert.equal(late.json.moved, true); assert.equal(late.json.church, beta);
  assert.deepEqual(goals((await call('/api/plan')).json), [], 'nothing of A landed in B');

  // after the reload the page holds B and writes for B
  const ok = await call('/api/plan', { op: 'saveGoal', goal: { text: 'Obiectiv scris pentru B' } }, beta);
  assert.equal(ok.status, 200); assert.deepEqual(goals(ok.json), ['Obiectiv scris pentru B']);

  // the same on the other channel: what a page sends for a church that is no longer the active one is refused
  a.drop(); a.send({ type: 'churchProfile', vision: 'Viziune scrisă pentru A', church: home });
  const no = await a.next(m => m.type === 'error'); assert.equal(no.moved, true); assert.equal(no.church, beta);

  a.drop(); a.send({ type: 'switchChurch', id: home });
  assert.equal((await a.next(m => m.type === 'church')).ok, true);
  const back = await a.next(m => m.type === 'state' && m.state.church.id === home);
  await a.next(m => m.type === 'planChanged');
  assert.notEqual(back.state.church.vision, 'Viziune scrisă pentru A');
  assert.deepEqual(goals((await call('/api/plan')).json), [], 'and A does not have the objective of B');
  a.ws.close();
});

test('the church is not switched under a program that is on the screen, unless asked twice', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'blank' }); const st0 = (await a.next(m => m.type === 'state')).state, home = st0.church.id, beta = st0.churches.find(c => c.name === 'Beta').id;
  a.send({ type: 'addItem', kind: 'sermon', title: 'Predică de probă' });
  const n = (await a.next(m => m.type === 'state' && m.state.setlist.some(x => x.title === 'Predică de probă'))).state.setlist.findIndex(x => x.title === 'Predică de probă');
  a.send({ type: 'go', item: n, slide: 0 }); await a.next(m => m.type === 'state' && m.state.live.item === n);

  a.drop(); a.send({ type: 'switchChurch', id: beta, code: '7391' });
  const no = await a.next(m => m.type === 'church');
  assert.equal(no.ok, false); assert.equal(no.live, true); assert.match(no.error, /pe ecran/);
  a.send({ type: 'blank' }); const still = (await a.next(m => m.type === 'state')).state;
  assert.equal(still.church.id, home, 'the church stayed'); assert.equal(still.live.item, n, 'and so did what is on the screen');

  a.drop(); a.send({ type: 'addChurch', name: 'Gama', city: 'Probă', code: '5555' });
  const no2 = await a.next(m => m.type === 'church'); assert.equal(no2.live, true);
  a.send({ type: 'blank' }); assert.ok(!(await a.next(m => m.type === 'state')).state.churches.some(c => c.name === 'Gama'), 'no church was opened by accident');

  a.drop(); a.send({ type: 'switchChurch', id: beta, code: '0000' });
  assert.equal((await a.next(m => m.type === 'church')).error, 'Cod greșit', 'a wrong code is still just a wrong code');

  a.drop(); a.send({ type: 'switchChurch', id: beta, code: '7391', sure: true });
  assert.equal((await a.next(m => m.type === 'church')).ok, true);
  assert.equal((await a.next(m => m.type === 'state' && m.state.church.id === beta)).state.live.item, -1);
  a.ws.close();
});

test('the pages carry their church: Planificare and Pagini de lucru', () => {
  const read = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
  const plan = read('planning.html'), pag = read('pagini.js'), ctl = read('control.html');
  assert.match(plan, /h\.set\('x-church', planChurch\)/);
  assert.match(plan, /planChurch = r\.headers\.get\('x-church'\)/);
  assert.match(plan, /c\.id !== planChurch && P\) \{[^}]*load\(\); \}/, 'a switched church reloads the plan by itself');
  assert.match(plan, /hub\.send = o => send0\(planChurch && o && !o\.church \? \{ \.\.\.o, church: planChurch \}/);
  assert.match(pag, /'x-church': planChurch/);
  assert.match(ctl, /if \(e\.live\) churchLive\(e\)/);
  assert.match(ctl, /send\(\{ \.\.\.m, sure: true \}\)/);
});

test('the phone remote: a command that cannot leave is said, never answered with the „done” touch', async () => {
  const read = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'), m = read('m.html');
  assert.match(read('client.js'), /send: o => ws\?\.readyState === 1 \? \(ws\.send\(JSON\.stringify\(o\)\), true\) : false/);
  assert.match(m, /<div id="noLink" role="status" hidden><\/div>/);
  assert.match(m, /if \(hub\.send\(m\) === false\) \{ noLink\(true, true\);[^}]*return; \} navigator\.vibrate\?\.\(8\)/);
  assert.match(m, /noLink\(e\.type === 'offline'\)/);
  // the rule itself, run: the same lines as in the page, with a stand-in for the connection and for the phone
  const src = m.match(/const noLink = [^\n]+\n\s*const go = [^\n]+/)[0], buzz = [], bar = { hidden: true, textContent: '' }, sheet = { classList: { add() {} } };
  const mk = new Function('$', 'can', 'hub', 'navigator', src + '; return { go, noLink };');
  let open = false; const sent = [];
  const { go, noLink } = mk(id => id === 'noLink' ? bar : sheet, () => true, { send: o => open ? (sent.push(o), true) : false }, { vibrate: v => buzz.push(v) });
  go({ type: 'next' });
  assert.deepEqual(sent, []); assert.equal(bar.hidden, false); assert.match(bar.textContent, /Comanda nu a plecat/); assert.deepEqual(buzz, [[30, 60, 30]]);
  open = true; noLink(false); go({ type: 'next' });
  assert.deepEqual(sent, [{ type: 'next' }]); assert.equal(bar.hidden, true); assert.equal(buzz[1], 8);
});
