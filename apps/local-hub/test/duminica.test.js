// 🛟 „Duminica în siguranță” (29 Dec 2026): the six faults from the audit of 28 Dec that could spoil a service.
// A real hub on a free port, with its own empty data folder.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { freePort } from './free-port.js';

const PORT = await freePort();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-duminica-'));
process.env.DATA_DIR = dir; process.env.PORT = `${PORT}`; process.env.PIN = '1111'; process.env.LEADER_PIN = '2222';
process.env.REVERB_SYNC = '0'; process.env.DISCOVERY = '0'; process.env.UPDATES = '0'; process.env.WATCH_AIRDROP = '0';
let server;
before(async () => { ({ server } = await import('../src/server.js')); await new Promise(r => server.listening ? r() : server.once('listening', r)); });
after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

const sleep = ms => new Promise(r => setTimeout(r, ms));
const PUB = path.join(import.meta.dirname, '..', 'public');
function client() {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`);
  const c = { ws, all: [], state: null, send: o => ws.send(JSON.stringify(o)), open: new Promise(r => ws.on('open', r)) };
  ws.on('message', d => { const m = JSON.parse(d); c.all.push(m); if (m.state) c.state = m.state; });
  return c;
}

test('a moment that is no longer there cannot be moved or removed, and the program keeps working', async () => {
  const L = client(); await L.open; await sleep(80);
  L.send({ type: 'login', pin: '2222' }); await sleep(80);
  for (const title of ['Unu', 'Doi', 'Trei']) L.send({ type: 'addItem', kind: 'other', title });
  await sleep(200);
  assert.deepEqual(L.state.setlist.map(x => x.title), ['Unu', 'Doi', 'Trei']);
  const errors = () => L.all.filter(m => m.type === 'error').length;
  let n = errors();
  L.send({ type: 'moveItem', item: 7, to: 0 }); await sleep(120);            // the list got shorter meanwhile
  assert.equal(errors(), n + 1, 'refused, with a message');
  assert.deepEqual(L.state.setlist.map(x => x.title), ['Unu', 'Doi', 'Trei'], 'no hole in the program');
  n = errors();
  for (const bad of [{ type: 'moveItem', to: 1 }, { type: 'moveItem', item: 0, to: 'x' }, { type: 'moveItem', item: 1.5, to: 0 },
    { type: 'removeItem' }, { type: 'removeItem', item: -1 }, { type: 'removeItem', item: 9 }, { type: 'removeItem', item: '0' }]) L.send(bad);
  await sleep(200);
  assert.equal(errors(), n + 7, 'each of them refused');
  assert.deepEqual(L.state.setlist.map(x => x.title), ['Unu', 'Doi', 'Trei'], 'nothing removed by a command without a position');
  // the good ones still work, and so does everything after
  L.send({ type: 'moveItem', item: 2, to: 0 }); await sleep(120);
  assert.deepEqual(L.state.setlist.map(x => x.title), ['Trei', 'Unu', 'Doi']);
  L.send({ type: 'moveItem', item: 0, dir: 1 }); await sleep(120);
  assert.deepEqual(L.state.setlist.map(x => x.title), ['Unu', 'Trei', 'Doi']);
  L.send({ type: 'removeItem', item: 1 }); await sleep(120);
  assert.deepEqual(L.state.setlist.map(x => x.title), ['Unu', 'Doi']);
  n = errors(); L.send({ type: 'blank' }); await sleep(120);
  assert.equal(errors(), n); assert.equal(L.state.live.blank, true, 'the commands after it are not broken');
  L.send({ type: 'blank' }); await sleep(80);
  L.ws.close();
});

test('the PIN given in an address is counted too: after 5 wrong ones, even the right one waits', async () => {
  const get = pin => fetch(`http://localhost:${PORT}/api/inbox/file?name=nu-exista.jpg&pin=${pin}`).then(r => r.status);
  assert.notEqual(await get('1111'), 401, 'the right PIN passes (the file itself is missing)');
  for (let i = 0; i < 5; i++) assert.equal(await get(String(3000 + i)), i < 4 ? 401 : 429);
  assert.equal(await get('1111'), 429, 'locked: the right PIN does not pass now');
  assert.equal(await get('7777'), 429);
});

test('the pages: text transition, Esc, the buttons on the rows and the two dead buttons', () => {
  const main = fs.readFileSync(path.join(PUB, 'main.html'), 'utf8'), ctl = fs.readFileSync(path.join(PUB, 'control.html'), 'utf8');
  // ✨ the animated words start again only when the words or their fit change, never on any other news from the hub
  const st = main.slice(main.indexOf('function style(d) {'), main.indexOf('const LOOKS = {'));
  assert.doesNotMatch(st.replace(/\/\/.*$/gm, ''), /kinKey\s*=/, 'style() runs on every state: it must not reset the words');
  assert.match(main, /const fit = JSON\.stringify\(\[mk, b \|\| null, d\.size/); assert.match(main, /\+ fit \+ '\|' \+ JSON\.stringify\(\[d\.words/);
  // ⎋ Esc with a window open closes that window; it reaches „blank the screens” only with no window open
  const keys = ctl.slice(ctl.indexOf("// a key already used by a window"), ctl.indexOf('// service + program'));
  assert.match(keys, /const win = \[\.\.\.document\.querySelectorAll\('\.modal\.show'\)\]\.pop\(\);\s*if \(win && e\.key === 'Escape'\) \{ e\.preventDefault\(\); return void win\.querySelector/);
  assert.ok(keys.indexOf("if (win && e.key === 'Escape')") < keys.indexOf("if (e.key === 'Escape' && !document.querySelector('.pop.show"), 'the window comes first');
  assert.match(keys, /pickedSlide >= 0 && !win\)/, 'Delete does not remove a slide hidden under a window');
  // every window has a button Esc can press (the small question box and the slide editor have their own Esc)
  for (const [, id, body] of ctl.matchAll(/<div class="modal" id="(\w+)">([\s\S]*?)(?=<div class="modal" id=|<script)/g)) {
    if (['palette', 'brandModal'].includes(id)) continue;                    // the palette has its own Esc; the church look is saved or left with its own buttons
    assert.match(body, /id="\w+(Close|Cancel)"/, `${id} has a close button`);
  }
  // 📎 the picture inside a row button counts as the button
  assert.match(ctl, /const a = e\.target\.closest\?\.\('\[data-a\]'\)\?\.dataset\.a;/);
  // ▶ one id, one element: the timer button and the „copy now” button answer again
  const ids = [...ctl.matchAll(/<[a-zA-Z][^<>]*?\sid="([^"${}]+)"/g)].map(m => m[1]);
  const twice = [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))].filter(x => !['cpOk', 'cpPlay', 'cpNo'].includes(x));   // (those three: two drafts of one panel, only one drawn at a time)
  assert.deepEqual(twice, [], 'no id used twice in the control page');
  assert.match(ctl, /\$\('svcGo'\)\.onclick = \(\) => \{ send\(\{ type: 'serviceTimer', cmd: 'start' \}\)/);
  assert.match(ctl, /\$\('secCopyNow'\)\.onclick = \(\) => secSet\(\{ backupNow: true \}\)/);
});
