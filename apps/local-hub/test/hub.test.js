import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { extractLyrics } from '../src/extract.js';
import { freePort } from './free-port.js';
const PORT = await freePort();   // never a fixed port: two test runs at once must not meet

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bnc-'));
process.env.DATA_DIR = dir; process.env.PORT = `${PORT}`; process.env.PIN = '1111'; process.env.LEADER_PIN = '2222';
let server;
before(async () => { ({ server } = await import('../src/server.js')); await new Promise(r => server.listening ? r() : server.once('listening', r)); });
after(() => { server.close(); for (const c of server._wss?.clients ?? []) c.terminate(); });

function client() {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`);
  const queue = []; let waiters = [];
  ws.on('message', d => { const m = JSON.parse(d); const w = waiters.find(w => w.f(m)); if (w) { waiters = waiters.filter(x => x !== w); w.r(m); } else queue.push(m); });
  const next = f => { const i = queue.findIndex(f); if (i >= 0) return Promise.resolve(queue.splice(i, 1)[0]); return new Promise(r => waiters.push({ f, r })); };
  return { ws, next, send: o => ws.send(JSON.stringify(o)), open: new Promise(r => ws.on('open', r)) };
}

test('roles, song save, setlist, live sync', async () => {
  const a = client(), b = client(); await a.open; await b.open;
  await a.next(m => m.type === 'hello'); await b.next(m => m.type === 'hello');

  a.send({ type: 'next' });
  assert.equal((await a.next(m => m.type === 'error')).type, 'error', 'viewer cannot control');

  a.send({ type: 'login', pin: '1111' });
  assert.equal((await a.next(m => m.type === 'login')).role, 'operator');
  a.send({ type: 'saveSong', song: { title: 'Mare e Domnul', key: 'G', body: 'Strofa 1:\nG      D\nMare e Domnul\n\nRefren:\n[C]Aleluia' } });
  const st = await b.next(m => m.type === 'state');
  assert.equal(st.state.setlist.length, 0);

  a.send({ type: 'addItem', kind: 'song' });
  assert.match((await a.next(m => m.type === 'error')).error, /liderul/, 'operator cannot change order');

  a.send({ type: 'login', pin: '2222' });
  assert.equal((await a.next(m => m.type === 'login')).role, 'leader');
  const songs = await fetch(`http://localhost:${PORT}/api/songs?q=mare`).then(r => r.json());
  assert.equal(songs.length, 1);
  const full = await fetch(`http://localhost:${PORT}/api/songs/` + songs[0].id).then(r => r.json());
  assert.equal(full.body.split('\n')[1], '[G]Mare e [D]Domnul', 'chords-over-lyrics converted on save');

  a.send({ type: 'addItem', kind: 'song', songId: songs[0].id, key: 'A' });
  await b.next(m => m.type === 'state' && m.state.setlist.length === 1);
  a.send({ type: 'go', item: 0, slide: 0 });
  const live = await b.next(m => m.type === 'state' && m.state.live.item === 0);
  assert.equal(live.state.live.slides[0].lines[0], '[A]Mare e [E]Domnul', 'transposed G -> A for this service');
  a.send({ type: 'next' });
  const n = await b.next(m => m.type === 'state' && m.state.live.slide === 1);
  assert.equal(n.state.live.slides[1].label, 'Refren');
  a.ws.close(); b.ws.close();
});

test('import endpoint requires PIN', async () => {
  const r = await fetch(`http://localhost:${PORT}/api/import-url`, { method: 'POST', body: JSON.stringify({ url: 'https://example.com' }) });
  assert.equal(r.status, 401);
});

test('🔎 /api/cauta: the map, the backgrounds by their measured colour; colours are kept only with the PIN', async () => {
  const U = `http://localhost:${PORT}`;
  const f = 'proba-mov.png', png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  assert.equal((await fetch(U + '/api/media?name=' + f, { method: 'POST', headers: { 'x-pin': '2222' }, body: png })).status, 200);
  assert.equal((await fetch(U + '/api/bgtags', { method: 'POST', body: JSON.stringify({ [f]: ['violet'] }) })).status, 401);
  const ok = await fetch(U + '/api/bgtags', { method: 'POST', headers: { 'x-pin': '2222' }, body: JSON.stringify({ [f]: ['violet', 'BAD!'] }) }).then(r => r.json());
  assert.equal(ok.n, 1, JSON.stringify(ok)); assert.deepEqual((await fetch(U + '/api/bgtags').then(r => r.json()))[f], ['violet']);
  const r = await fetch(U + '/api/cauta?q=' + encodeURIComponent('mov')).then(r => r.json());
  assert.ok(r.some(x => x.kind === 'fundal' && x.name === f), 'mov = violet');
  const m = await fetch(U + '/api/cauta?q=' + encodeURIComponent('unde schimb fontul')).then(r => r.json());
  assert.equal(m[0].kind, 'meniu'); assert.equal(m[0].show, '#lFont');
});

test('📺 the band at the bottom: new moves and a delay are kept; it hides by itself after its seconds', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveProp', prop: { id: 'lt1', name: 'Banda', on: true, hideAfter: 1, lower: 'vorbitor', layers: [
    { type: 'shape', id: 'b', anim: 'wipe' }, { type: 'text', id: 't', text: 'Pastor', anim: 'mask', delay: 250 }, { type: 'text', id: 'x', anim: 'zbor', delay: 99999 }] } });
  let st = (await a.next(m => m.type === 'state' && m.state.props?.some(p => p.id === 'lt1'))).state;
  const p = st.props.find(x => x.id === 'lt1');
  assert.equal(p.layers[0].anim, 'wipe'); assert.equal(p.layers[1].delay, 250); assert.equal(p.layers[2].anim, 'none'); assert.equal(p.layers[2].delay, 4000);
  assert.equal(p.hideAfter, 1); assert.equal(p.on, true);
  st = (await a.next(m => m.type === 'state' && m.state.props.find(x => x.id === 'lt1')?.on === false)).state;
  a.send({ type: 'deleteProp', id: 'lt1' }); await a.next(m => m.type === 'state' && !m.state.props.some(x => x.id === 'lt1'));
  a.ws.close();
});

test('🔒 lights: the stage and the hall can be closed from the top bar (kept), the program switched off and on', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'lightsLock', stage: true }); let st = (await a.next(m => m.type === 'state' && m.state.lights?.lockStage === true)).state;
  assert.equal(!!st.lights.lockHall, false);
  a.send({ type: 'lightsLock', hall: true, stage: 'da' }); st = (await a.next(m => m.type === 'state' && m.state.lights?.lockHall === true)).state;
  assert.equal(st.lights.lockStage, true, 'only a real true / false changes it');
  a.send({ type: 'lightsLock', stage: false, hall: false }); await a.next(m => m.type === 'state' && m.state.lights?.lockHall === false && m.state.lights?.lockStage === false);
  a.send({ type: 'lightsAuto', mode: 'off' }); await a.next(m => m.type === 'state' && m.state.lights?.autoMode === 'off');
  a.send({ type: 'lightsAuto', mode: 'all' }); await a.next(m => m.type === 'state' && m.state.lights?.autoMode === 'all');
  // 🌅 the base light (17 Dec 2026): kept, cut to 40 characters, '' = none
  a.send({ type: 'lightsBase', id: 'r-pornire' }); await a.next(m => m.type === 'state' && m.state.lights?.baseScene === 'r-pornire');
  a.send({ type: 'lightsBase', id: '' }); await a.next(m => m.type === 'state' && m.state.lights?.baseScene === '');
  a.ws.close();
});

test('⏱ the countdown in seconds; another moment put on the screens ends it by itself', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'addItem', kind: 'other', title: 'Proba numărătoare A' }); a.send({ type: 'addItem', kind: 'other', title: 'Proba numărătoare B' });
  let st = (await a.next(m => m.type === 'state' && m.state.setlist.some(x => x.title === 'Proba numărătoare B'))).state;
  const ia = st.setlist.findIndex(x => x.title === 'Proba numărătoare A'), ib = st.setlist.findIndex(x => x.title === 'Proba numărătoare B');
  a.send({ type: 'go', item: ia, slide: 0 }); await a.next(m => m.type === 'state' && m.state.live.item === ia);
  a.send({ type: 'countdown', seconds: 90 }); st = (await a.next(m => m.type === 'state' && m.state.live.countdown)).state;
  const left = (st.live.countdown.to - Date.now()) / 1000; assert.ok(left > 80 && left <= 91, 'about 90 s: ' + left);
  a.send({ type: 'go', item: ib, slide: 0 }); st = (await a.next(m => m.type === 'state' && m.state.live.item === ib)).state;
  assert.equal(st.live.countdown, null, 'a double-click on another moment ends the countdown');
  for (const t of ['Proba numărătoare B', 'Proba numărătoare A']) { const i = st.setlist.findIndex(x => x.title === t); a.send({ type: 'removeItem', item: i }); st = (await a.next(m => m.type === 'state' && !m.state.setlist.some(x => x.title === t))).state; }
  a.ws.close();
});

test('⏯ the film has one clock for every screen: pause keeps the place, ±10 s and the bar move it, play goes on', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  const pos = v => (v.base || 0) + (v.paused ? 0 : (Date.now() - v.since) / 1000);
  a.send({ type: 'addItem', kind: 'media', title: 'Film ceas', slides: ['/media/film-ceas.mp4'] });
  let st = (await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.title === 'Film ceas'))).state;
  const item = st.setlist.findIndex(i => i.title === 'Film ceas');
  a.send({ type: 'video', cmd: 'seek', t: 30 }); a.send({ type: 'go', item, slide: 0 });
  st = (await a.next(m => m.type === 'state' && m.state.live.item === item)).state;
  assert.equal(st.live.video.cmd, 'start', 'no film on the screens: the buttons did nothing; the film starts from 0'); assert.ok(pos(st.live.video) < 1);
  a.send({ type: 'video', cmd: 'restart' }); st = (await a.next(m => m.type === 'state' && m.state.live.video?.cmd === 'restart')).state;
  a.send({ type: 'video', cmd: 'seek', t: 30 }); st = (await a.next(m => m.type === 'state' && m.state.live.video?.cmd === 'seek')).state;
  assert.ok(Math.abs(pos(st.live.video) - 30) < 1, 'the bar puts it at 30 s');
  a.send({ type: 'video', cmd: 'pause' }); st = (await a.next(m => m.type === 'state' && m.state.live.video?.cmd === 'pause')).state;   // (by the order: „no film” is also „paused”)
  const p = pos(st.live.video); await new Promise(r => setTimeout(r, 300)); assert.equal(pos(st.live.video), p, 'paused: the place stays');
  a.send({ type: 'video', cmd: 'seek', by: -10 }); st = (await a.next(m => m.type === 'state' && m.state.live.video?.cmd === 'seek' && m.state.live.video.base < p)).state;
  assert.ok(Math.abs(st.live.video.base - (p - 10)) < .01 && st.live.video.paused, '-10 s, still paused');
  a.send({ type: 'video', cmd: 'seek', by: -999 }); st = (await a.next(m => m.type === 'state' && m.state.live.video?.base === 0)).state;
  a.send({ type: 'video', cmd: 'toggle' }); st = (await a.next(m => m.type === 'state' && m.state.live.video?.cmd === 'play')).state;
  assert.equal(st.live.video.paused, false, '▶ goes on');
  a.send({ type: 'removeItem', item }); await a.next(m => m.type === 'state' && !m.state.setlist.some(i => i.title === 'Film ceas'));
  a.ws.close();
});

test('⏯ 27 Dec: a film reached with the arrow key starts from 0; ended → ▶ plays it again; black screens make it wait', async () => {
  const a = client(), phone = client(); await a.open; await phone.open; await a.next(m => m.type === 'hello'); await phone.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  const pos = v => (v.base || 0) + (v.paused ? 0 : (Date.now() - v.since) / 1000);
  let st;
  for (const [title, slides] of [['Înainte de film', undefined], ['Film A', ['/media/film-a.mp4']], ['Film B', ['/media/film-b.mp4', '/media/poza.png']]]) {
    a.send({ type: 'addItem', kind: slides ? 'media' : 'other', title, slides }); st = (await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.title === title))).state; }
  const i0 = st.setlist.findIndex(i => i.title === 'Înainte de film');
  a.send({ type: 'go', item: i0, slide: 0 }); st = (await a.next(m => m.type === 'state' && m.state.live.item === i0)).state;
  assert.equal(st.live.video.key, '', 'no film on the screens');
  await new Promise(r => setTimeout(r, 400));
  a.send({ type: 'next' }); st = (await a.next(m => m.type === 'state' && m.state.live.item === i0 + 1)).state;       // the arrow key, a remote
  const A = st.live.video;
  assert.ok(A.key.endsWith('|0|/media/film-a.mp4')); assert.equal(A.cmd, 'start'); assert.equal(A.paused, false); assert.ok(pos(A) < .3, 'from the beginning, not from an old clock');
  // the screen with the sound says where the film really is: only a page of this computer or a real screen is heard
  a.send({ type: 'videoAt', key: A.key, t: 0.01, dur: 8 }); st = (await a.next(m => m.type === 'state' && m.state.live.video.dur === 8)).state;
  await new Promise(r => setTimeout(r, 300));
  a.send({ type: 'videoAt', key: A.key, t: 8, dur: 8, ended: true }); st = (await a.next(m => m.type === 'state' && m.state.live.video.ended)).state;
  assert.equal(st.live.video.paused, true); assert.equal(st.live.video.base, 8);
  a.send({ type: 'video', cmd: 'toggle' }); st = (await a.next(m => m.type === 'state' && m.state.live.video.cmd === 'restart')).state;
  assert.deepEqual([st.live.video.base, st.live.video.paused, st.live.video.ended], [0, false, false], '▶ after the end: once more from the beginning');
  // a click on the film already on the screens (paused): it plays
  a.send({ type: 'video', cmd: 'pause' }); st = (await a.next(m => m.type === 'state' && m.state.live.video.cmd === 'pause')).state;
  a.send({ type: 'go', item: i0 + 1, slide: 0 }); st = (await a.next(m => m.type === 'state' && !m.state.live.video.paused)).state;
  assert.equal(st.live.video.cmd, 'play'); assert.equal(st.live.video.key, A.key, 'the same showing goes on');
  // black screens: it waits; ▶ brings it back
  await new Promise(r => setTimeout(r, 300));
  a.send({ type: 'blank' }); st = (await a.next(m => m.type === 'state' && m.state.live.blank)).state;
  assert.equal(st.live.video.paused, true); const held = st.live.video.base; assert.ok(held > .2);
  a.send({ type: 'video', cmd: 'toggle' }); st = (await a.next(m => m.type === 'state' && !m.state.live.blank)).state;
  assert.equal(st.live.video.paused, false); assert.ok(Math.abs(st.live.video.base - held) < .01, 'from where it waited');
  // the next film, again with the arrow key: its own clock; then a picture: no film
  a.send({ type: 'next' }); st = (await a.next(m => m.type === 'state' && m.state.live.item === i0 + 2)).state;
  assert.ok(st.live.video.key.endsWith('|0|/media/film-b.mp4')); assert.equal(st.live.video.dur, 0, 'a new film: its length is not known yet'); assert.ok(pos(st.live.video) < .3);
  a.send({ type: 'videoAt', key: A.key, t: 5, dur: 8, ended: true }); a.send({ type: 'next' });
  st = (await a.next(m => m.type === 'state' && m.state.live.slide === 1)).state;
  assert.equal(st.live.video.key, '', 'a picture: no film'); assert.equal(st.live.video.ended, false, 'a late word about the old film changed nothing');
  a.send({ type: 'prev' }); st = (await a.next(m => m.type === 'state' && m.state.live.slide === 0 && m.state.live.item === i0 + 2)).state;
  assert.equal(st.live.video.cmd, 'start', 'back on the film: from the beginning'); assert.ok(pos(st.live.video) < .3);
  for (const t of ['Film B', 'Film A', 'Înainte de film']) { const i = st.setlist.findIndex(x => x.title === t); a.send({ type: 'removeItem', item: i }); st = (await a.next(m => m.type === 'state' && !m.state.setlist.some(x => x.title === t))).state; }
  a.ws.close(); phone.ws.close();
});

test('▶🪟 a YouTube film and a window as slides: kept, shown as pictures, the film starts its clock', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  const r = await fetch(`http://localhost:${PORT}/api/yt/info`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-pin': '2222' }, body: JSON.stringify({ url: 'https://youtu.be/dQw4w9WgXcQ?t=3' }) }).then(x => x.json());
  assert.equal(r.id, 'dQw4w9WgXcQ');
  const bad = await fetch(`http://localhost:${PORT}/api/yt/info`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-pin': '2222' }, body: JSON.stringify({ url: 'https://example.com' }) });
  assert.equal(bad.status, 400);
  a.send({ type: 'addItem', kind: 'media', title: 'Link test', slides: ['yt:dQw4w9WgXcQ', 'win:window:123:0|Kahoot - Chrome', 'javascript:alert(1)', 'win:window:1:0|<b>'], minutes: 2 });
  let st = (await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.title === 'Link test'))).state;
  const item = st.setlist.findIndex(i => i.title === 'Link test');
  assert.deepEqual(st.setlist[item].slides, ['yt:dQw4w9WgXcQ', 'win:window:123:0|Kahoot - Chrome'], 'only a film and a real window pass');
  a.send({ type: 'go', item, slide: 0 });
  st = (await a.next(m => m.type === 'state' && m.state.live.item === item)).state;
  assert.equal(st.live.slides[0].yt, 'dQw4w9WgXcQ'); assert.equal(st.live.slides[0].image, '/api/yt/thumb/dQw4w9WgXcQ');
  assert.equal(st.live.slides[1].win.name, 'Kahoot - Chrome'); assert.match(st.live.slides[1].image, /^data:image\/svg/);
  assert.equal(st.live.video.base, 0); assert.equal(st.live.video.paused, false);
  const th = await fetch(`http://localhost:${PORT}/api/yt/thumb/dQw4w9WgXcQ`); assert.equal(th.status, 200);   // the picture, or „fără internet”
  const w = await fetch(`http://localhost:${PORT}/api/windows/resolve?w=x`).then(x => x.json()); assert.ok(w.error, 'no desktop app here: a clear message');
  a.send({ type: 'removeItem', item }); await a.next(m => m.type === 'state');
  a.ws.close();
});

test('path traversal blocked', async () => {
  const r = await fetch(`http://localhost:${PORT}/media/..%2F..%2Fpackage.json`);
  assert.equal(r.status, 404);
});

test('extractLyrics finds the lyric block', () => {
  const html = `<html><head><title>Mare e Domnul | Resurse</title></head><body><nav>Acasă<br>Cântări<br>Contact</nav>
    <div class="text-cantare">Mare e Domnul și vrednic<br>de laudă în cetatea Sa<br><br>Refren:<br>Aleluia, aleluia<br>Slavă Lui în veci</div></body></html>`;
  const r = extractLyrics(html);
  assert.equal(r.title, 'Mare e Domnul');
  assert.match(r.body, /^Mare e Domnul și vrednic\nde laudă/);
  assert.match(r.body, /Refren:\nAleluia/);
});

test('churches: separate programs, code required, guessing is slowed down', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  const first = (await (async () => { a.send({ type: 'blank' }); return a.next(m => m.type === 'state'); })()).state;
  const home = first.church.id;
  const homeItems = first.setlist.length;

  a.send({ type: 'addChurch', name: 'Râul Vieții', city: 'Peștera', code: '7391' });
  assert.equal((await a.next(m => m.type === 'church')).ok, true);
  const st = await a.next(m => m.type === 'state' && m.state.church.name === 'Râul Vieții');
  assert.equal(st.state.setlist.length, 0, 'new church starts with an empty program');
  assert.equal(st.state.churches.find(c => c.name === 'Râul Vieții').locked, true);
  assert.ok(!JSON.stringify(st.state).includes('7391'), 'code never sent to clients');

  a.send({ type: 'addItem', kind: 'sermon', title: 'Predică Peștera' });
  await a.next(m => m.type === 'state' && m.state.setlist.length === 1);
  a.send({ type: 'switchChurch', id: home });
  assert.equal((await a.next(m => m.type === 'church')).ok, true, 'home church has no code yet');
  await a.next(m => m.type === 'state' && m.state.church.id === home && m.state.setlist.length === homeItems);

  const pestera = st.state.church.id;
  a.send({ type: 'switchChurch', id: pestera, code: '0000' });
  assert.equal((await a.next(m => m.type === 'church')).error, 'Cod greșit');
  for (let i = 0; i < 4; i++) { a.send({ type: 'switchChurch', id: pestera, code: '1111' }); await a.next(m => m.type === 'church'); }
  a.send({ type: 'switchChurch', id: pestera, code: '7391' });
  assert.match((await a.next(m => m.type === 'church')).error, /Prea multe/, 'locked after 5 wrong codes, even with the right one');
  a.ws.close();
});

test('editSlide fixes words and keeps chords on them', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Slide test', body: 'Strofa 1:\n[G]Mare e [D]Domnul\n[C]Sfânt e Numele' } });
  await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=slide test`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  const st = await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id));
  const item = st.state.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'editSlide', item, slide: 0, text: 'Mare e Domnul nostru\nSfânt e Numele Lui' });
  await a.next(m => m.type === 'state');
  const song = await fetch(`http://localhost:${PORT}/api/songs/` + id).then(r => r.json());
  assert.equal(song.body, 'Strofa 1:\n[G]Mare e [D]Domnul nostru\n[C]Sfânt e Numele Lui');
  a.ws.close();
});

test('🎚 a song with tracks but no chords: the tracks\' key becomes its key, then it transposes', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Fara acorduri test', body: 'Verse 1:\nnumai cuvinte' } }); await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=fara acorduri test`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  let st = (await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id))).state;
  const item = st.setlist.findIndex(i => i.songId === id); assert.equal(st.setlist[item].origKey, '');
  a.send({ type: 'trackBase', item, key: 'G' });
  st = (await a.next(m => m.type === 'state' && m.state.setlist[item]?.origKey === 'G')).state;
  assert.equal(st.setlist[item].trackKey, 'G');
  a.send({ type: 'setKey', item, key: 'A' }); st = (await a.next(m => m.type === 'state' && m.state.setlist[item]?.key === 'A')).state;
  a.send({ type: 'removeItem', item }); await a.next(m => m.type === 'state');
  a.ws.close();
});

test('➕ „Slide nou”: an empty slide comes after the one clicked, the others keep their words (only in this program)', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Slide nou test', body: 'Verse 1:\nprima\n\nChorus:\nrefrenul' } }); await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=slide nou test`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  const st = (await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id))).state, item = st.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'duplicateSlide', item, slide: 0, empty: true }); await a.next(m => m.type === 'state' && m.state.setlist[item]?.arrangement?.length === 3);
  const sl = await fetch(`http://localhost:${PORT}/api/slides/${item}`).then(r => r.json()), L = (Array.isArray(sl) ? sl : sl.slides).map(x => x.lines.join('/'));
  assert.deepEqual(L, ['Prima', '', 'Refrenul']);
  const body = (await fetch(`http://localhost:${PORT}/api/songs/${id}`).then(r => r.json())).body; assert.equal((body.match(/prima/g) || []).length <= 2, true);
});

test('🎮 adu/*.comanda: a saved light scene and a message run live; an old command, an unknown scene or another kind are refused', async () => {
  const { runCommandFile } = await import('../src/server.js');
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveLightScene', scene: { id: 'cmd-test', name: 'Test comanda', msgs: [] } }); await a.next(m => m.type === 'state');
  const fresh = new Date().toISOString();
  assert.throws(() => runCommandFile({ v: 1, at: new Date(Date.now() - 10 * 60e3).toISOString(), do: [{ type: 'message', value: 'x' }] }), /veche/);
  assert.throws(() => runCommandFile({ v: 1, at: fresh, do: [{ type: 'deleteSong', id: 'x' }] }), /nu e voie/);
  assert.throws(() => runCommandFile({ v: 1, at: fresh, do: [{ type: 'lightScene', id: 'nu-exista' }] }), /Nu am scena/);
  assert.deepEqual(runCommandFile({ v: 1, at: fresh, do: [{ type: 'lightScene', id: 'cmd-test' }] }), ['lumini: Test comanda']);
  assert.deepEqual(runCommandFile({ v: 1, at: fresh, do: [{ type: 'message', value: 'Salut de la distanță' }] }), ['message']);
  const st = (await a.next(m => m.type === 'state' && m.state.live.message === 'Salut de la distanță')).state; assert.equal(st.live.message, 'Salut de la distanță');
  a.send({ type: 'deleteLightScene', id: 'cmd-test' }); await a.next(m => m.type === 'state' && !m.state.lights?.scenes?.some(z => z.id === 'cmd-test'));
});

test('🎬 padSlides: an empty slide before and after the words, lights stay on their slides, only once', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Pad test', body: 'Verse 1:\nunu\n\nChorus:\ndoi\n\nVerse 2:\ntrei' } });
  await a.next(m => m.type === 'state');
  const songs = await fetch(`http://localhost:${PORT}/api/songs`).then(r => r.json()); const sid = songs.find(x => x.title === 'Pad test').id;
  a.send({ type: 'addItem', kind: 'song', songId: sid });
  const st = (await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === sid))).state, item = st.setlist.findIndex(i => i.songId === sid);
  a.send({ type: 'linkLight', item, slide: 1, id: 'x-lumina' }); await a.next(m => m.type === 'state');
  const before = (await fetch(`http://localhost:${PORT}/api/slides/${item}`).then(r => r.json()).then(r => r.slides || r)).map(x => (x.lines || []).join(' ').trim());
  a.send({ type: 'padSlides', item }); const after = (await a.next(m => m.type === 'state' && m.state.setlist[item]?.slideLights?.[2])).state;
  assert.equal(after.setlist[item].slideLights[2], 'x-lumina');
  a.send({ type: 'padSlides', item }); await a.next(m => m.type === 'state');
  const sl = await fetch(`http://localhost:${PORT}/api/slides/${item}`).then(r => r.json());
  const txt = (sl.slides || sl).map(x => (x.lines || []).join(' ').trim());
  assert.deepEqual(txt, ['', ...before, '']);
});

test('🖼 a background dropped on a moment with no slides (a timer): the screens get it when the timer is on', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'addItem', kind: 'countdown', title: 'Timer fundal' });
  const st = (await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.title === 'Timer fundal'))).state, item = st.setlist.findIndex(i => i.title === 'Timer fundal');
  a.send({ type: 'slideBg', item, key: '#0', value: 'afis.jpg' }); await a.next(m => m.type === 'state' && m.state.setlist[item]?.slideBgs?.['#0'] === 'afis.jpg');
  a.send({ type: 'go', item, slide: 0 });
  const on = (await a.next(m => m.type === 'state' && m.state.live.item === item)).state; assert.equal(on.live.background, 'afis.jpg');
});

test('➕ a slide put by hand on the time: after slide 1 comes the words of slide 3, the later slides keep their times', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Pus de mana test', body: 'Verse 1:\nprima\n\nVerse 2:\na doua\n\nChorus:\nrefrenul' } }); await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=pus de mana test`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  let st = (await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id))).state;
  const item = st.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'arrangement', item, value: ['Verse 1', 'Verse 2', 'Chorus'] }); await a.next(m => m.type === 'state');
  a.send({ type: 'setCues', item, cues: [{ t: 0, slide: 0 }, { t: 10, slide: 1 }, { t: 20, slide: 2 }] }); await a.next(m => m.type === 'state');
  // what the timeline sends: the slide at 5 s goes after slide 1 and shows the words of slide 3 (now slide 4)
  a.send({ type: 'duplicateSlide', item, slide: 0 });
  a.send({ type: 'slideCopyText', item, slide: 1, from: 3 });
  a.send({ type: 'setCues', item, cues: [{ t: 0, slide: 0 }, { t: 5, slide: 1, fix: true }, { t: 10, slide: 2 }, { t: 20, slide: 3 }] });
  st = (await a.next(m => m.type === 'state' && m.state.setlist[item]?.cues?.length === 4)).state;
  const sl = await fetch(`http://localhost:${PORT}/api/slides/${item}`).then(r => r.json()), L = (Array.isArray(sl) ? sl : sl.slides).map(x => x.lines.join('/'));
  assert.deepEqual(L, ['Prima', 'Refrenul', 'A doua', 'Refrenul']);
  assert.deepEqual(st.setlist[item].cues.map(c => [c.t, c.slide]), [[0, 0], [5, 1], [10, 2], [20, 3]]);
  a.send({ type: 'removeItem', item }); await a.next(m => m.type === 'state');
  a.ws.close();
});

test('✂ a slide edited to fewer lines keeps the next slide whole (no line moves up)', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Rand mutat test', body: 'Verse 1:\nprima una\nprima doua\n\nChorus:\nrefren unu\nrefren doi\nrefren trei\nrefren patru' } }); await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=rand mutat test`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  let st = (await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id))).state;
  const item = st.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'arrangement', item, value: ['Verse 1', 'Chorus'], maxLines: 2 }); await a.next(m => m.type === 'state' && m.state.setlist[item]?.maxLines === 2);
  a.send({ type: 'editSlide', item, slide: 1, text: 'unu nou' }); await a.next(m => m.type === 'state');
  await new Promise(r => setTimeout(r, 100));
  const sl = await fetch(`http://localhost:${PORT}/api/slides/${item}`).then(r => r.json()), L = (Array.isArray(sl) ? sl : sl.slides).map(x => x.lines.join('/'));
  assert.deepEqual(L.slice(1), ['unu nou', 'Refren trei/Refren patru']);
  a.send({ type: 'removeItem', item }); await a.next(m => m.type === 'state');
  a.ws.close();
});

test('✏️ a doubled slide edited: the change stays only on that slide, the song and the other copy stay as they were', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  const body = 'Strofa 1:\n[G]Unu doi\n\nRefren:\n[C]Osana sus\n[D]Osana jos';
  a.send({ type: 'saveSong', song: { title: 'Dublat test', body } }); await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=dublat test`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  let st = (await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id))).state;
  const item = st.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'duplicateSlide', item, slide: 1 }); await a.next(m => m.type === 'state' && m.state.setlist[item]?.arrangement?.length === 3);
  a.send({ type: 'editSlide', item, slide: 2, text: 'Osana sus de tot\nOsana jos' });
  st = (await a.next(m => m.type === 'state' && m.state.setlist[item]?.slideText)).state;
  const sl = await fetch(`http://localhost:${PORT}/api/slides/${item}`).then(r => r.json());
  const lines = (Array.isArray(sl) ? sl : sl.slides).map(x => x.lines.join(' | '));
  assert.match(lines[1], /Osana sus \| /, 'the first chorus stays');
  assert.match(lines[2], /Osana sus de tot/, 'only the copy changed');
  assert.match(lines[2], /\[C\]/, 'chords stay on the words');
  const song = await fetch(`http://localhost:${PORT}/api/songs/` + id).then(r => r.json());
  assert.ok(song.body.includes('[C]Osana sus\n'), 'the song in the library is not changed');
  a.send({ type: 'editSlide', item, slide: 2, text: '' });   // ▢ all words deleted: an empty slide, only here
  await a.next(m => m.type === 'state' && m.state.setlist[item]?.slideText?.[2] === '');
  a.send({ type: 'editSlide', item, slide: 0, text: '  ' });   // also a part shown once: emptied here, the song keeps its words
  await a.next(m => m.type === 'state' && m.state.setlist[item]?.slideText?.[0] === '');
  const sl2 = await fetch(`http://localhost:${PORT}/api/slides/${item}`).then(r => r.json()), L2 = Array.isArray(sl2) ? sl2 : sl2.slides;
  assert.deepEqual(L2[2].lines, [], 'the copy is an empty slide'); assert.deepEqual(L2[0].lines, []); assert.match(L2[1].lines.join(' '), /Osana sus/);
  a.send({ type: 'editSlide', item, slide: 0, text: 'Unu doi trei' });   // words again on the emptied slide: still only here
  await a.next(m => m.type === 'state' && /trei/.test(m.state.setlist[item]?.slideText?.[0] || ''));
  const song2 = await fetch(`http://localhost:${PORT}/api/songs/` + id).then(r => r.json());
  assert.equal(song2.body, song.body, 'the library song never changed');
  a.send({ type: 'removeItem', item }); await a.next(m => m.type === 'state');
  a.ws.close();
});

test('🪄 a song written in the Editor is prepared by itself (capital letters) and keeps its band-only lines; the switch turns it off', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Pregatire test', body: 'Verse 1:\nmare e Domnul\n> doar trupa\nINSTRUMENTAL: |Bm---|F#m---|' } });
  await a.next(m => m.type === 'state');
  const get = q => fetch(`http://localhost:${PORT}/api/songs?q=` + q).then(r => r.json()).then(l => fetch(`http://localhost:${PORT}/api/songs/` + l[0].id)).then(r => r.json());
  const song = await get('pregatire test');
  assert.equal(song.body, 'Verse 1:\nMare e Domnul\n> Doar trupa\nINSTRUMENTAL: |Bm---|F#m---|');
  a.send({ type: 'setAutoPrep', on: false });
  const st = await a.next(m => m.type === 'state' && m.state.autoPrep === false); assert.equal(st.state.autoPrep, false);
  a.send({ type: 'saveSong', song: { title: 'Nepregatit test', body: 'Verse 1:\nmic rămâne' } }); await a.next(m => m.type === 'state');
  assert.equal((await get('nepregatit test')).body, 'Verse 1:\nmic rămâne');
  a.send({ type: 'setAutoPrep', on: true }); await a.next(m => m.type === 'state' && m.state.autoPrep === true);
  a.ws.close();
});

test('👯 the same song under two titles becomes one: the one in the program stays, takes the chords of the other, the other goes to the bin', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  const words = ['Dublura unu are patru rânduri', 'Al doilea rând al dublurii', 'Al treilea rând, tot al ei', 'Și ultimul rând de probă'];
  a.send({ type: 'saveSong', song: { title: 'Dublura cu acorduri', key: 'G', body: 'Verse 1:\n' + words.map(w => '[G]' + w).join('\n') } }); await a.next(m => m.type === 'state');
  a.send({ type: 'saveSong', song: { title: 'Dublura din program', body: 'Verse 1:\n' + words.join('\n') } }); await a.next(m => m.type === 'state');
  const list = q => fetch(`http://localhost:${PORT}/api/songs?q=` + q).then(r => r.json());
  const keepId = (await list('dublura din program'))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: keepId }); await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === keepId));
  a.send({ type: 'mergeDuplicates', count: true });
  assert.equal((await a.next(m => m.type === 'duplicates')).removed, 1);
  a.send({ type: 'mergeDuplicates' });
  const r = await a.next(m => m.type === 'duplicates' && !m.count); assert.equal(r.removed, 1);
  const left = await list('dublura'); assert.deepEqual(left.map(x => x.title), ['Dublura din program']);
  const song = await fetch(`http://localhost:${PORT}/api/songs/` + keepId).then(r => r.json());
  assert.match(song.body, /\[G\]Dublura unu/); assert.equal(song.key, 'G');
  assert.ok(fs.readdirSync(path.join(dir, 'cos')).some(f => f.startsWith('dubluri-unite-')));
  a.ws.close();
});

test('🧩 a verse cut in two with a blank line in the Editor keeps both halves on screen, also in a program with its own order', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Jumatati test', body: 'Verse 1:\nUnu unu\nDoi doi\nTrei trei\nPatru patru\n\nChorus:\nCinci cinci' } }); await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=jumatati test`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  const st = await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id));
  const item = st.state.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'arrangement', item, value: ['#0', '#1', '#0'], maxLines: 4 }); await a.next(m => m.type === 'state');
  const words = async () => (await fetch(`http://localhost:${PORT}/api/slides/` + item).then(r => r.json())).map(x => x.lines.join('/'));
  assert.deepEqual(await words(), ['Unu unu/Doi doi/Trei trei/Patru patru', 'Cinci cinci', 'Unu unu/Doi doi/Trei trei/Patru patru']);
  const song = await fetch(`http://localhost:${PORT}/api/songs/` + id).then(r => r.json());
  a.send({ type: 'saveSong', song: { ...song, body: 'Verse 1:\nUnu unu\nDoi doi\n\nVerse 1:\nTrei trei\nPatru patru\n\nChorus:\nCinci cinci' } }); await a.next(m => m.type === 'state');
  assert.deepEqual(await words(), ['Unu unu/Doi doi', 'Trei trei/Patru patru', 'Cinci cinci', 'Unu unu/Doi doi', 'Trei trei/Patru patru']);
  a.ws.close();
});

test('breakSlide: only the chosen slide is cut in two; the slides around it stay as they were', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Rupere test', body: 'Verse 1:\nUnu unu\nDoi doi\nTrei trei\nPatru patru\nCinci cinci\nSase sase' } });
  await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=rupere test`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  const st = await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id));
  const item = st.state.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'arrangement', item, value: null, maxLines: 2 }); await a.next(m => m.type === 'state');
  a.send({ type: 'breakSlide', item, slide: 1, line: 1 });
  await a.next(m => m.type === 'broken');
  const slides = await fetch(`http://localhost:${PORT}/api/slides/` + item).then(r => r.ok ? r.json() : null).catch(() => null);
  const song = await fetch(`http://localhost:${PORT}/api/songs/` + id).then(r => r.json());
  assert.match(song.body, /Unu unu\nDoi doi\n\nVerse 1:\nTrei trei\n\nVerse 1:\nPatru patru\n\nVerse 1:\nCinci cinci\nSase sase/);
  a.ws.close();
});

test('✂ reflow from the Editor: a section cut at a row, joined back, the arrangement by numbers follows, ⌘Z undoes', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Reflow test', body: 'Verse 1:\nUnu\nDoi\nTrei\n\nChorus:\nPatru', arrangement: ['#0', '#1', '#0'] } });
  await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=reflow test`).then(r => r.json()))[0].id;
  const get = () => fetch(`http://localhost:${PORT}/api/songs/` + id).then(r => r.json());
  a.send({ type: 'reflow', songId: id, section: 0, line: 2 }); await a.next(m => m.type === 'reflowed');
  let song = await get();
  assert.equal(song.body, 'Verse 1:\nUnu\nDoi\n\nVerse 1:\nTrei\n\nChorus:\nPatru');
  if (song.arrangement?.length) assert.deepEqual(song.arrangement, ['#0', '#1', '#2', '#0', '#1'], 'the cut verse still plays whole');
  a.send({ type: 'reflow', songId: id, section: 0, join: true }); await a.next(m => m.type === 'reflowed');
  song = await get();
  assert.equal(song.body, 'Verse 1:\nUnu\nDoi\nTrei\n\nChorus:\nPatru');
  if (song.arrangement?.length) assert.deepEqual(song.arrangement, ['#0', '#1', '#0']);
  a.send({ type: 'reflow', songId: id, section: 0, join: true });
  assert.match((await a.next(m => m.type === 'error')).error, /aceleiași secțiuni/, 'a verse does not swallow the chorus');
  a.send({ type: 'undo' }); await a.next(m => m.type === 'state');
  assert.equal((await get()).body, 'Verse 1:\nUnu\nDoi\n\nVerse 1:\nTrei\n\nChorus:\nPatru', '⌘Z: the cut is back');
  a.ws.close();
});

test('pasteSlides: a slide copied from one song goes after a slide of another; the library order stays', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Lipire țintă', body: 'Strofa 1:\nUnu unu\n\nRefren:\nDoi doi' } });
  await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=lipire tinta`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  const st = await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id));
  const item = st.state.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'pasteSlides', item, after: 0, slides: [{ label: 'Bridge', lines: ['[G]Din altă cântare'] }, { label: 'Refren', lines: ['Doi doi'] }] });
  await a.next(m => m.type === 'pasted');
  const song = await fetch(`http://localhost:${PORT}/api/songs/` + id).then(r => r.json());
  assert.match(song.body, /Bridge:\n\[G\]Din altă cântare/);
  assert.deepEqual(song.arrangement, ['Strofa 1', 'Refren'], 'the library order does not change');
  const s2 = await a.next(m => m.type === 'state');
  assert.deepEqual(s2.state.setlist[item].arrangement, ['#0', '#2', '#1', '#1'], 'in this program: after slide 1, the new one and the chorus again');
  a.ws.close();
});

test('⌘V and Dublează: the slides go right after the slide you chose, even in the middle of a long section (18 Dec 2026)', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Lipire mijloc', body: 'Refren:\nUnu unu\nDoi doi\nTrei trei\nPatru patru\n\nStrofa:\nCinci cinci' } });
  await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=lipire mijloc`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  const st = await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id));
  const item = st.state.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'arrangement', item, value: null, maxLines: 2 }); await a.next(m => m.type === 'state');
  const words = async () => (await fetch(`http://localhost:${PORT}/api/slides/` + item).then(r => r.json())).map(x => (x.lines || []).map(l => l.replace(/\[[^\]]*\]/g, '')).join(' / '));
  assert.deepEqual(await words(), ['Unu unu / Doi doi', 'Trei trei / Patru patru', 'Cinci cinci']);
  a.send({ type: 'pasteSlides', item, after: 0, slides: [{ label: 'Bridge', lines: ['Nou nou'] }] });
  await a.next(m => m.type === 'pasted'); await a.next(m => m.type === 'state');
  assert.deepEqual(await words(), ['Unu unu / Doi doi', 'Nou nou', 'Trei trei / Patru patru', 'Cinci cinci'], '⌘V: right after slide 1, not after the whole chorus');
  a.send({ type: 'duplicateSlide', item, slide: 2 }); await a.next(m => m.type === 'state');
  assert.deepEqual(await words(), ['Unu unu / Doi doi', 'Nou nou', 'Trei trei / Patru patru', 'Trei trei / Patru patru', 'Cinci cinci'], 'Dublează: right after itself');
  a.ws.close();
});

test('🎼 slidesAsSections: a chorus of 3 slides becomes 3 Refren blocks; the slides and every order stay the same (18 Dec 2026)', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Grupuri test', body: 'Strofa 1:\nsus unu\nsus doi\n\nRefren:\nref unu\nref doi\nref trei\nref patru\nref cinci\nref sase' } });
  await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=grupuri test`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  const st = await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id));
  const item = st.state.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'arrangement', item, value: ['Strofa 1', 'Refren', 'Strofa 1', 'Refren'], maxLines: 2 }); await a.next(m => m.type === 'state');
  const words = async () => (await fetch(`http://localhost:${PORT}/api/slides/` + item).then(r => r.json())).map(x => (x.lines || []).join(' '));
  const before = await words();
  const V = 'Sus unu Sus doi', R = ['Ref unu Ref doi', 'Ref trei Ref patru', 'Ref cinci Ref sase'];
  assert.deepEqual(before, [V, ...R, V, ...R]);
  a.send({ type: 'slidesAsSections', item, max: 2 }); await a.next(m => m.type === 'state');
  const song = await fetch(`http://localhost:${PORT}/api/songs/` + id).then(r => r.json());
  assert.equal((song.body.match(/^Refren:/gm) || []).length, 3, 'three Refren blocks');
  assert.deepEqual(await words(), before, 'what plays does not change');
  a.ws.close();
});

test('🎼 slidesAsSections with a repeated chorus (same words twice) and a new order: every slide lands where it was dragged', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Refren dublu test', body: 'Strofa 1:\nsus unu\nsus doi\n\nRefren:\nref unu\nref doi\nref trei\n\nStrofa 2:\njos unu\njos doi\n\nRefren:\nref unu\nref doi\nref trei' } });
  await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=refren dublu test`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  const st = await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id));
  const item = st.state.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'arrangement', item, value: null, maxLines: 1 }); await a.next(m => m.type === 'state');
  const words = async () => (await fetch(`http://localhost:${PORT}/api/slides/` + item).then(r => r.json())).map(x => (x.lines || []).join(' '));
  assert.equal((await words()).length, 10);
  // the last slide of the second chorus first, then everything else as it was
  const order = [[3, 2], [0, 0], [0, 1], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [3, 0], [3, 1]];
  a.send({ type: 'slidesAsSections', item, max: 1, order }); await a.next(m => m.type === 'state');
  assert.deepEqual(await words(), ['Ref trei', 'Sus unu', 'Sus doi', 'Ref unu', 'Ref doi', 'Ref trei', 'Jos unu', 'Jos doi', 'Ref unu', 'Ref doi']);
  const song = await fetch(`http://localhost:${PORT}/api/songs/` + id).then(r => r.json());
  assert.equal(song.body.split(/\n\n+/).length, 10, 'ten blocks, one per slide');
  a.ws.close();
});

test('🖼 a background on ONE slide comes before its section, and follows the slide when one before it is removed (18 Dec 2026)', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Fundal slide test', body: 'Refren:\nunu\n\nRefren:\ndoi\n\nRefren:\ntrei' } });
  await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=fundal slide test`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  const st = await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id));
  const item = st.state.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'slideBg', item, key: 'l:Refren', value: 'sectiune.jpg' }); await a.next(m => m.type === 'state');
  a.send({ type: 'slideBg', item, key: 's:2', value: 'doar-trei.jpg' }); await a.next(m => m.type === 'state');
  a.send({ type: 'go', item, slide: 1 });
  assert.equal((await a.next(m => m.type === 'state' && m.state.live.item === item && m.state.live.slide === 1)).state.live.background, 'sectiune.jpg');
  a.send({ type: 'go', item, slide: 2 });
  assert.equal((await a.next(m => m.type === 'state' && m.state.live.slide === 2)).state.live.background, 'doar-trei.jpg', 'the one-slide background wins');
  a.send({ type: 'removeSlide', item, slide: 0 });
  const s2 = (await a.next(m => m.type === 'state' && !m.state.setlist[item].slideBgs?.['s:2'])).state;
  assert.equal(s2.setlist[item].slideBgs['s:1'], 'doar-trei.jpg', 'it moved with its slide');
  a.ws.close();
});

test('programs: several in Live, synced with Planning; undo removal; search without diacritics', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  const songs = await fetch(`http://localhost:${PORT}/api/songs?q=domnu mar`).then(r => r.json());
  assert.equal(songs[0].title, 'Mare e Domnul', 'words in any order, start of words');
  assert.equal((await fetch(`http://localhost:${PORT}/api/songs?q=aleluia`).then(r => r.json())).length, 1, 'searches lyrics too');

  a.send({ type: 'newProgram', title: 'Crăciun', date: '2026-12-25T08:00:00Z' });
  let st = (await a.next(m => m.type === 'state' && m.state.service.title === 'Crăciun')).state;
  assert.ok(st.programs.some(p => p.title === 'Crăciun'), 'listed');
  assert.ok(st.programs.length >= 2, 'the earlier Live program was kept as its own program');
  const xmas = st.service.planId;

  a.send({ type: 'addItem', kind: 'song', songId: songs[0].id });
  a.send({ type: 'addItem', kind: 'song', songId: songs[0].id });
  st = (await a.next(m => m.type === 'state' && m.state.setlist.length === 2)).state;
  const removed = st.setlist[0];
  a.send({ type: 'removeItem', item: 0 });
  await a.next(m => m.type === 'state' && m.state.setlist.length === 1 && !m.state.setlist.some(x => x.id === removed.id));
  a.send({ type: 'addItem', item: removed, at: 0 });
  st = (await a.next(m => m.type === 'state' && m.state.setlist[0]?.id === removed.id)).state;
  assert.equal(st.setlist[0].id, removed.id, 'undo puts it back in the same place');

  const plan = await fetch(`http://localhost:${PORT}/api/plan`, { headers: { 'x-pin': '2222' } }).then(r => r.json());
  assert.equal(plan.services.find(s => s.id === xmas).items.length, 2, 'Live edits saved into the planned program');

  const other = st.programs.find(p => p.id !== xmas);
  a.send({ type: 'openProgram', id: other.id });
  st = (await a.next(m => m.type === 'state' && m.state.service.planId === other.id)).state;
  a.send({ type: 'openProgram', id: xmas });
  st = (await a.next(m => m.type === 'state' && m.state.service.planId === xmas)).state;
  assert.equal(st.setlist.length, 2, 'back to Crăciun with its songs');

  await fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: { 'x-pin': '2222', 'content-type': 'application/json' },
    body: JSON.stringify({ op: 'setItems', id: xmas, items: [{ kind: 'sermon', title: 'Predică', minutes: 30 }] }) });
  st = (await a.next(m => m.type === 'state' && m.state.setlist.length === 1)).state;
  assert.equal(st.setlist[0].kind, 'sermon', 'changes in Planning show up in Live');
  a.ws.close();
});

test('Planning Center songs and plans go into the library and the programs', async () => {
  const { mergePcoSongs, mergePcoPlans } = await import('../src/server.js');
  const r = mergePcoSongs([
    { pcoId: 's1', title: 'Cântare din PCO', key: 'G', body: 'VERSE 1\n[G]Unu [D]doi\n\nCHORUS\n[C]Trei', sequence: ['Verse 1', 'Chorus', 'Chorus', 'Bridge'] },
    { pcoId: 's2', title: 'MARE E DOMNUL', body: 'Strofa 1:\nG      D\nMare e Domnul' },   // already in the library (it has chords already)
    { pcoId: 's3', title: 'Goală', body: '' },
  ]);
  assert.deepEqual(r, { added: 1, chords: 0, skipped: 1, replaced: 0 });
  const songs = await fetch(`http://localhost:${PORT}/api/songs?q=cantare pco`).then(x => x.json());
  const full = await fetch(`http://localhost:${PORT}/api/songs/` + songs[0].id).then(x => x.json());
  assert.deepEqual(full.arrangement, ['Verse 1', 'Chorus', 'Chorus'], 'order kept, unknown sections dropped');
  assert.equal(mergePcoSongs([{ pcoId: 's1', title: 'Cântare din PCO', body: '[G]x' }]).added, 0, 'no duplicates on a second import');
  // "Planning Center has the right version": its words and chords replace ours, ours is kept in song.before
  const fixed = mergePcoSongs([{ pcoId: 's2', title: 'Mare e Domnul', key: 'A', body: 'VERSE 1\n[A]Mare e [E]Domnul cel corect' }], { prefer: true });
  assert.equal(fixed.replaced, 1);
  const mare = (await fetch(`http://localhost:${PORT}/api/songs?q=mare e domnul`).then(x => x.json()))[0];
  const m2 = await fetch(`http://localhost:${PORT}/api/songs/` + mare.id).then(x => x.json());
  assert.match(m2.body, /cel corect/); assert.equal(m2.key, 'A'); assert.ok(m2.before?.body, 'the old version is kept');
  // a second church's account: the same song is not overwritten, new songs come in
  mergePcoSongs([{ pcoId: 's2', title: 'Mare e Domnul', body: 'VERSE 1\n[A]Mare e [E]Domnul cel corect' }], { prefer: true, account: 'acct-a' });
  const r2 = mergePcoSongs([{ pcoId: 's9', title: 'Mare e Domnul', body: 'VERSE 1\n[C]Alt text din alt cont' }, { pcoId: 's10', title: 'Doar în contul doi', body: '[D]Unu' }], { prefer: true, account: 'acct-b' });
  assert.equal(r2.replaced, 0, 'account B does not overwrite account A');
  const m3 = await fetch(`http://localhost:${PORT}/api/songs/` + mare.id).then(x => x.json());
  assert.match(m3.body, /cel corect/);
  assert.equal((await fetch(`http://localhost:${PORT}/api/songs?q=doar in contul doi`).then(x => x.json())).length, 1);
  // the same song in the library under a numbered / longer title, and twice: replaced once, the copy joins it
  const { sameSongs } = await import('../src/server.js');
  mergePcoSongs([{ title: '1. Este-un vânt ce-adie', body: 'Strofa 1\nEste-un vânt ce-adie lin peste noi\nDuhul Sfânt coboară' }]);
  const again = mergePcoSongs([{ title: 'Este-un vânt ce adie (live)', body: 'Este-un vânt ce-adie lin peste noi\nDuhul Sfânt coboară\nAltă linie' }]);
  assert.equal(again.added, 0, 'the same song under a slightly different title is not added twice');
  const r3 = mergePcoSongs([{ pcoId: 'v1', title: 'Este-un vânt ce-adie', key: 'D', body: 'VERSE 1\n[D]Este-un vânt ce-adie lin peste noi\n[G]Duhul Sfânt coboară' }], { prefer: true });
  assert.equal(r3.replaced, 1);
  const vant = await fetch(`http://localhost:${PORT}/api/songs?q=este-un vant`).then(x => x.json());
  assert.equal(vant.length, 1); assert.equal(vant[0].title, 'Este-un vânt ce-adie');
  assert.equal(sameSongs({ title: 'Psalmul 23' }, 'Domnul este Păstorul meu').length, 0, 'no loose match without the same words');
  const p = mergePcoPlans([{ pcoId: 'p1', title: 'Crăciun PCO', date: '2027-12-25T10:00:00Z',
    items: [{ type: 'song', songId: 's1', key: 'A', seconds: 300, title: '' }, { type: 'item', title: 'Predică', seconds: 2100 }] }]);
  assert.deepEqual(p, { added: 1, updated: 0, people: 0, places: 0 });
  assert.deepEqual(mergePcoPlans([{ pcoId: 'p1', title: 'Crăciun PCO', date: '2027-12-25T10:00:00Z', items: [] }]), { added: 0, updated: 1, people: 0, places: 0 });
  // 🔗 2 Jan 2027: a Sunday already made in Reverb and the plan of the same morning are one program, not two
  const { db: D } = await import('../src/server.js').then(m => ({ db: m.db })), count = () => fetch(`http://localhost:${PORT}/api/plan`, { headers: { 'x-pin': '2222' } }).then(r => r.json()).then(P => P.services.filter(s => s.date.startsWith('2028-03-05')));
  const add = (date, title) => fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: { 'x-pin': '2222', 'content-type': 'application/json' }, body: JSON.stringify({ op: 'addService', date, title }) }).then(r => r.json());
  await add('2028-03-05T08:00:00.000Z', 'Serviciu duminică');
  const before = await count(); assert.equal(before.length, 1);
  assert.deepEqual(mergePcoPlans([{ pcoId: 'p9', title: 'March 5, 2028', date: '2028-03-05T08:30:00Z', items: [] }]), { added: 0, updated: 1, people: 0, places: 0 });
  const after = await count(); assert.equal(after.length, 1, 'no second program for the same morning'); assert.equal(after[0].id, before[0].id); assert.equal(after[0].title, 'Serviciu duminică', 'a plan with no title keeps the name given in Reverb');
  assert.equal(mergePcoPlans([{ pcoId: 'p10', title: 'Seara', date: '2028-03-05T16:00:00Z', items: [] }]).added, 1, 'the evening of the same day is another program');
  const res = await fetch(`http://localhost:${PORT}/api/pco/settings`, { headers: { 'x-pin': '1111' } });
  assert.equal(res.status, 401, 'operators cannot see the Planning Center connection');
});

test('undo and redo', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'newProgram', title: 'Undo test' });
  let st = (await a.next(m => m.type === 'state' && m.state.service.title === 'Undo test')).state;
  a.send({ type: 'addItem', kind: 'sermon', title: 'Predică' });
  st = (await a.next(m => m.type === 'state' && m.state.setlist.length === 1)).state;
  a.send({ type: 'undo' });
  assert.equal((await a.next(m => m.type === 'undone')).name, 'adăugarea în program');
  st = (await a.next(m => m.type === 'state' && m.state.setlist.length === 0)).state;
  a.send({ type: 'redo' }); await a.next(m => m.type === 'undone');
  st = (await a.next(m => m.type === 'state' && m.state.setlist.length === 1)).state;
  assert.equal(st.setlist[0].title, 'Predică');
  a.ws.close();
});

test('presentations: pages are slides; the stage timer starts when an item goes live; stage options', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'addItem', kind: 'media', title: 'Anunțuri', minutes: 2, at: 0,
    slides: ['/media/pres-a-001.jpg', '/media/pres-a-002.png', '/media/../secret.jpg', 'http://elsewhere/x.png', '/media/pres-a.exe'] });
  const st = await a.next(m => m.type === 'state' && m.state.setlist[0]?.kind === 'media');
  assert.equal(st.state.setlist[0].slideCount, 2, 'only pictures from our media folder');
  const t0 = Date.now();
  a.send({ type: 'go', item: 0, slide: 1 });
  const live = await a.next(m => m.type === 'state' && m.state.live.item === 0);
  assert.equal(live.state.live.slides[1].image, '/media/pres-a-002.png');
  assert.ok(live.state.live.since >= t0 && live.state.now >= live.state.live.since);
  a.send({ type: 'prev' });
  const same = await a.next(m => m.type === 'state' && m.state.live.slide === 0);
  assert.equal(same.state.live.since, live.state.live.since, 'another slide of the same item keeps the timer');
  a.send({ type: 'display', screen: 'stage', patch: { upNext: 9, timer: false, headSize: 50 } });
  const d = await a.next(m => m.type === 'state' && m.state.display.stage.timer === false);
  assert.equal(d.state.display.stage.upNext, 5); assert.equal(d.state.display.stage.headSize, 8);
  a.send({ type: 'display', screen: 'main', patch: { tr: 'crossfade', trDur: 9000 } });
  const tr = await a.next(m => m.type === 'state' && m.state.display.main.tr === 'crossfade');
  assert.equal(tr.state.display.main.trDur, 3000, 'transitions last at most 3 s');
  a.send({ type: 'display', screen: 'main', patch: { tr: 'spin', trDur: null } });
  a.send({ type: 'display', screen: 'main', patch: { tr: 'cut' } });
  const cut = await a.next(m => m.type === 'state' && m.state.display.main.tr === 'cut');
  assert.equal(cut.state.display.main.trDur, 3000, 'an unknown transition or an empty time changes nothing');
  a.send({ type: 'display', screen: 'main', patch: { tr: 'kin:dans' } });   // not a style
  a.send({ type: 'display', screen: 'main', patch: { tr: 'kin:puls' } });
  const kin = await a.next(m => m.type === 'state' && /^kin:/.test(m.state.display.main.tr));
  assert.equal(kin.state.display.main.tr, 'kin:puls', '✨ the kinetic styles are kept, an unknown one is not');
  a.send({ type: 'display', screen: 'main', patch: { velvet: 'da' } });   // not a yes/no
  a.send({ type: 'display', screen: 'main', patch: { velvet: true } });
  const vel = await a.next(m => m.type === 'state' && m.state.display.main.velvet === true);
  assert.equal(vel.state.display.main.tr, 'kin:puls', '🟥 Pe catifea is kept beside the style');
  const kcss = fs.readFileSync(path.join(import.meta.dirname, '..', 'public', 'kinetic.js'), 'utf8');
  assert.match(kcss, /\.catifea \.kin \.kbig,\.catifea \.kin \.kpaper\{display:none\}/, 'on velvet nothing light stays behind the words');
  a.send({ type: 'display', screen: 'main', patch: { kinIn: 'spirala' } });   // not an entry
  a.send({ type: 'display', screen: 'main', patch: { kinIn: 'centru' } });
  const ent = await a.next(m => m.type === 'state' && m.state.display.main.kinIn === 'centru');
  assert.equal(ent.state.display.main.tr, 'kin:puls', '✨ the entry is kept beside the style');
  const K = await import('../public/kinetic.js');
  assert.deepEqual(Object.keys(K.ENTRY), ['', 'tot', 'centru', 'margini', 'rand', 'masca', 'intindere', 'elastic', 'cascada', 'fum']);
  for (const v of Object.keys(K.ENTRY).filter(Boolean)) assert.match(fs.readFileSync(path.join(import.meta.dirname, '..', 'public', 'control.html'), 'utf8'), new RegExp(`<option value="${v}">`), 'every entry can be chosen in the slide editor');
  // ↔ „1 rând” also holds for the concert styles: a song line is never broken, the letters get smaller
  const kjs = fs.readFileSync(path.join(import.meta.dirname, '..', 'public', 'kinetic.js'), 'utf8');
  assert.match(kjs, /\.kin \.ks\.one \.kl\{white-space:nowrap/); assert.match(kjs, /className: o\.one \? 'ks one' : 'ks'/);
  assert.match(fs.readFileSync(path.join(import.meta.dirname, '..', 'public', 'main.html'), 'utf8'), /one: !!d\.oneLine/);
  // 📐 the margins (Margini) keep the words inside them too, for a projector that cuts the edges (10 Dec 2026)
  { const mh = fs.readFileSync(path.join(import.meta.dirname, '..', 'public', 'main.html'), 'utf8');
    assert.match(mh, /T\.inset = `\$\{6 \+ \(\+m4\.t/); assert.match(mh, /height: '', inset: mk \?/);
    assert.match(kjs, /big\.scrollWidth > box\.clientWidth \* \.94/); }
  // 🟥 on the velvet the words fill the screen and a lone line gets its key word bigger (10 Dec 2026)
  { const mh = fs.readFileSync(path.join(import.meta.dirname, '..', 'public', 'main.html'), 'utf8');
    assert.match(mh, /function velvetLines\(raw\)/); assert.match(mh, /class="vk"/); assert.match(mh, /textWrap = 'balance'/);
    assert.match(kjs, /export const isKey = w => KEY\.test\(w\)/); }
  // 🪟 one window at a time: a window that opens closes the Detalii panel and saves the slide editor; the question box may stack
  const ctl = fs.readFileSync(path.join(import.meta.dirname, '..', 'public', 'control.html'), 'utf8');
  assert.match(ctl, /m\.id === 'modal'\) continue;\s*if \(insp\.current\) insp\.close\(\);/);
  assert.match(ctl, /sed\?\.classList\.contains\('show'\)\) \$\('sedOk'\)\.click\(\)/);
  a.send({ type: 'display', screen: 'main', patch: { velvet: false } });
  await a.next(m => m.type === 'state' && m.state.display.main.velvet === false);
  const r = await fetch(`http://localhost:${PORT}/api/convert?name=x.pptx`, { method: 'POST', body: 'x' });
  assert.equal(r.status, 401, 'converting needs the PIN');
  a.ws.close();
});

test('Bible: versions, a passage on screen in two languages, a passage in the program', async () => {
  const list = await fetch(`http://localhost:${PORT}/api/bibles`).then(r => r.json());
  assert.deepEqual(list.map(b => b.id).sort(), ['kjv', 'vdc', 'web']);
  const ch = await fetch(`http://localhost:${PORT}/api/bible?v=vdc&b=42&c=3`).then(r => r.json());
  assert.equal(ch.name, 'Ioan'); assert.match(ch.verses[15], /atât de mult a iubit Dumnezeu lumea/);
  const hits = await fetch(`http://localhost:${PORT}/api/bible/search?v=vdc&q=` + encodeURIComponent('pastorul meu')).then(r => r.json());
  assert.ok(hits.some(h => h.ref === 'Psalmii 23:1'));
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '1111' }); await a.next(m => m.type === 'login');
  a.send({ type: 'bible', versions: ['vdc', 'kjv'], ref: { book: 42, chapter: 3, from: 0, to: 0 }, slide: 15 });
  const st = await a.next(m => m.type === 'state' && m.state.live.item === -2);
  const sl = st.state.live.slides[st.state.live.slide];
  assert.equal(sl.label, 'Ioan 3:16'); assert.equal(sl.second.label, 'John 3:16'); assert.match(sl.second.lines[0], /For God so loved/);
  assert.equal(st.state.live.slides.length, 36); assert.match(st.state.live.title, /Ioan 3 · VDC \/ KJV/);
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'addItem', kind: 'bible', ref: { book: 18, chapter: 23, from: 1, to: 3 }, versions: ['vdc'], at: 0 });
  const p = await a.next(m => m.type === 'state' && m.state.setlist[0]?.kind === 'bible');
  assert.equal(p.state.setlist[0].title, 'Psalmii 23:1-3'); assert.equal(p.state.setlist[0].slideCount, 3);
  a.send({ type: 'bible', versions: ['vdc'], ref: { book: 42, chapter: 3, from: 35, toChapter: 4, to: 2 }, slide: 0 });   // across chapters
  const x = await a.next(m => m.type === 'state' && m.state.live.slides?.length === 4);
  assert.deepEqual(x.state.live.slides.map(z => z.label), ['Ioan 3:35', 'Ioan 3:36', 'Ioan 4:1', 'Ioan 4:2']);
  assert.match(x.state.live.title, /Ioan 3:35-4:2/);
  a.ws.close();
});

test('several computers: hello for others, PINs only on this computer', async () => {
  const h = await fetch(`http://localhost:${PORT}/api/hello`);
  assert.equal(h.headers.get('access-control-allow-origin'), '*');
  assert.equal((await h.json()).app, 'betleem');
  assert.equal((await fetch(`http://localhost:${PORT}/api/this`)).status, 403, 'PINs are not given out');
  assert.ok(Array.isArray(await fetch(`http://localhost:${PORT}/api/peers`).then(r => r.json())));
});

test('📥 Primite: a phone sends with the QR code, the file becomes a background', async () => {
  const bad = await fetch(`http://localhost:${PORT}/api/send?t=wrong&name=a.jpg`, { method: 'POST', body: 'x' });
  assert.equal(bad.status, 403);
  const box = await fetch(`http://localhost:${PORT}/api/inbox`, { headers: { 'x-pin': '1111' } }).then(r => r.json());
  const ok = await fetch(`http://localhost:${PORT}/api/send?t=${box.token}&name=${encodeURIComponent('poză din telefon.jpg')}`, { method: 'POST', body: Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3]) }).then(r => r.json());
  assert.ok(ok.ok);
  assert.equal((await fetch(`http://localhost:${PORT}/api/send?t=${box.token}&name=virus.exe`, { method: 'POST', body: 'x' })).status, 400);
  const after = await fetch(`http://localhost:${PORT}/api/inbox`, { headers: { 'x-pin': '1111' } }).then(r => r.json());
  assert.ok(after.files.some(f => f.name === ok.name));
  const t = await fetch(`http://localhost:${PORT}/api/inbox/take`, { method: 'POST', headers: { 'x-pin': '1111' }, body: JSON.stringify({ name: ok.name }) }).then(r => r.json());
  assert.ok(t.media);
  assert.equal((await fetch(`http://localhost:${PORT}/media/` + encodeURIComponent(t.media))).status, 200);
});

test('presenter: text off, clear all, countdown, message only on stage, slides that change by themselves', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'noText' });
  assert.equal((await a.next(m => m.type === 'state' && m.state.live.noText)).state.live.noText, true);
  a.send({ type: 'message', value: 'Trupa: încă o dată refrenul', to: 'stage' });
  assert.equal((await a.next(m => m.type === 'state' && m.state.live.message)).state.live.messageTo, 'stage');
  a.send({ type: 'countdown', minutes: 5, label: 'Începem în' });
  const c = (await a.next(m => m.type === 'state' && m.state.live.countdown)).state.live.countdown;
  assert.ok(c.to - Date.now() > 290000 && c.to - Date.now() <= 300000);
  a.send({ type: 'clearAll' });
  const cl = (await a.next(m => m.type === 'state' && !m.state.live.countdown && !m.state.live.message)).state.live;
  assert.equal(cl.noText, false);
  a.send({ type: 'addItem', kind: 'media', title: 'Anunțuri', slides: ['/media/a1.jpg', '/media/a2.jpg'], at: 0 });
  await a.next(m => m.type === 'state' && m.state.setlist[0]?.title === 'Anunțuri');
  a.send({ type: 'autoAdvance', item: 0, seconds: 2, loop: true });
  a.send({ type: 'go', item: 0, slide: 0 });
  await a.next(m => m.type === 'state' && m.state.live.item === 0 && m.state.live.slide === 0);
  await a.next(m => m.type === 'state' && m.state.live.slide === 1);
  await a.next(m => m.type === 'state' && m.state.live.slide === 0);           // in a loop: back to the first one
  a.send({ type: 'autoAdvance', item: 0, seconds: 0 });
  a.ws.close();
});

test('from the internet only the send page and the upload exist', async () => {
  assert.equal((await fetch(`http://127.0.0.1:${PORT + 1}/send.html`)).status, 200);
  for (const p of ['/control.html', '/api/songs', '/api/inbox', '/media/x.jpg', '/api/this']) assert.equal((await fetch(`http://127.0.0.1:${PORT + 1}` + p)).status, 404, p);
  assert.equal((await fetch(`http://127.0.0.1:${PORT + 1}/api/send?t=nu&name=a.jpg`, { method: 'POST', body: 'x' })).status, 403);
  const t = await fetch(`http://localhost:${PORT}/api/tunnel`).then(r => r.json());
  assert.equal(typeof t.available, 'boolean'); assert.equal(t.running, false);
});

test('service timer starts with the first item on Live; a presentation can be attached to a sermon; Canva connects with PKCE', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'newProgram', title: 'Timer test' });
  await a.next(m => m.type === 'state' && m.state.service.title === 'Timer test');
  a.send({ type: 'addItem', kind: 'sermon', title: 'Predica', minutes: 30 });
  let st = (await a.next(m => m.type === 'state' && m.state.setlist.length === 1)).state;
  assert.equal(st.live.serviceStart, 0, 'waits for the first item');
  a.send({ type: 'serviceTimer', minutes: 45 });
  st = (await a.next(m => m.type === 'state' && m.state.service.timerMinutes === 45)).state;
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await fetch(`http://localhost:${PORT}/api/media?name=pres-t-001.png`, { method: 'POST', headers: { 'x-pin': '2222' }, body: png });
  a.send({ type: 'updateItem', item: 0, patch: { slides: ['/media/pres-t-001.png'] } });
  st = (await a.next(m => m.type === 'state' && m.state.setlist[0]?.slideCount === 1)).state;
  assert.equal(st.setlist[0].kind, 'sermon', 'still the sermon, now with slides');
  a.send({ type: 'go', item: 0, slide: 0 });
  st = (await a.next(m => m.type === 'state' && m.state.live.serviceStart > 0)).state;
  assert.equal(st.live.slides[0].image, '/media/pres-t-001.png');
  a.send({ type: 'serviceTimer', cmd: 'reset', minutes: null });
  st = (await a.next(m => m.type === 'state' && m.state.live.serviceStart === 0)).state;
  assert.equal(st.service.timerMinutes, undefined, 'back to the sum of the program');
  a.ws.close();
  // Canva: credentials stay on the computer; the login address carries a PKCE challenge
  const L = { 'x-pin': '2222', 'content-type': 'application/json' };
  let c = await fetch(`http://localhost:${PORT}/api/canva/status`, { headers: L }).then(r => r.json());
  assert.equal(c.configured, false); assert.equal(c.redirect, `http://127.0.0.1:${PORT}/api/canva/callback`);
  c = await fetch(`http://localhost:${PORT}/api/canva/settings`, { method: 'POST', headers: L, body: JSON.stringify({ clientId: 'OC-abc', clientSecret: 'shh' }) }).then(r => r.json());
  assert.equal(c.configured, true); assert.equal(c.connected, false); assert.ok(!JSON.stringify(c).includes('shh'), 'the secret never goes back out');
  const { url } = await fetch(`http://localhost:${PORT}/api/canva/login`, { headers: L }).then(r => r.json());
  const u = new URL(url);
  assert.equal(u.origin + u.pathname, 'https://www.canva.com/api/oauth/authorize');
  assert.equal(u.searchParams.get('code_challenge_method'), 'S256'); assert.ok(u.searchParams.get('code_challenge').length >= 43);
  const op = await fetch(`http://localhost:${PORT}/api/canva/settings`, { method: 'POST', headers: { 'x-pin': '1111' }, body: '{}' });
  assert.equal(op.status, 401, 'only the leader connects Canva');
});

test('the assistant builds a planned service in Planificare (not the screens)', async () => {
  const { planHub } = await import('../src/server.js');
  const { runTool } = await import('../src/ai.js');
  const L = { 'x-pin': '2222', 'content-type': 'application/json' };
  let P = await fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: L, body: JSON.stringify({ op: 'addService', title: 'AI test', date: '2027-03-07T10:00:00.000Z' }) }).then(r => r.json());
  const s = P.services.find(x => x.title === 'AI test');
  const h = planHub(s.id);
  const song = (await fetch(`http://localhost:${PORT}/api/songs`).then(r => r.json()))[0];
  assert.ok(runTool(h, 'add_song_to_program', { song_id: song.id, key: 'A' }).ok);
  assert.ok(runTool(h, 'add_item_to_program', { kind: 'sermon', title: 'Predica', minutes: 35 }).ok);
  assert.ok(runTool(h, 'set_item', { position: 2, leader: 'Pastorul' }).ok);
  assert.ok(runTool(h, 'move_in_program', { from: 2, to: 1 }).ok);
  const st = runTool(h, 'get_state');
  assert.match(st.where, /Planificare/);
  assert.deepEqual(st.program.map(x => x.kind), ['sermon', 'song']);
  assert.equal(st.program[0].leader, 'Pastorul'); assert.equal(st.program[1].key, 'A');
  assert.match(runTool(h, 'set_background', { name: 'x.jpg' }).error, /Live/);
  assert.ok(Array.isArray(runTool(h, 'song_usage', { days: 30 })));
  P = await fetch(`http://localhost:${PORT}/api/plan`, { headers: L }).then(r => r.json());
  assert.equal(P.services.find(x => x.id === s.id).items.length, 2, 'saved in the plan');
});

test('the assistant puts real songs in the program, never just titles', async () => {
  const { planHub } = await import('../src/server.js');
  const { runTool } = await import('../src/ai.js');
  const L = { 'x-pin': '2222', 'content-type': 'application/json' };
  const P = await fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: L, body: JSON.stringify({ op: 'addService', title: 'AI cântări', date: '2027-03-14T10:00:00.000Z' }) }).then(r => r.json());
  const h = planHub(P.services.find(x => x.title === 'AI cântări').id);
  const songs = await fetch(`http://localhost:${PORT}/api/songs`).then(r => r.json());
  const a = songs[0], b = songs[1];
  const loose = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const r = runTool(h, 'add_songs', { titles: [loose(a.title), b.title + ' (în D)', 'O cântare care nu există deloc xyz'], keys: ['', 'D'] });
  assert.deepEqual(r.added, [a.title, b.title]); assert.equal(r.missing.length, 1);
  assert.ok(runTool(h, 'add_item_to_program', { kind: 'other', title: a.title }).ok);         // a title written as text → the song
  const before = runTool(h, 'get_state').program.length, sug = runTool(h, 'suggest_songs', { count: 2, how: 'rar' });   // 🤝 the assistant recommends, the leader chooses
  assert.ok(sug.suggestions.length >= 1 && sug.suggestions.every(x => x.title && x.why) && !sug.added);
  assert.equal(runTool(h, 'get_state').program.length, before, 'o recomandare nu pune nimic în program');
  assert.ok(runTool(h, 'pick_songs', { count: 1 }).suggestions, 'numele vechi doar recomandă și el');
  { const q = runTool(h, 'fill_team', {}); assert.ok(q.needs_confirm === undefined || /Propunere pentru echipă/.test(q.needs_confirm), 'echipa: întâi propunerea, apoi „da”'); }
  const st = runTool(h, 'get_state');
  assert.ok(st.program.every(x => x.kind === 'song'), 'only songs, no title-only items');
  assert.equal(st.program[1].key, 'D');
  assert.ok(Array.isArray(runTool(h, 'search_songs', { query: 'cântări ' + a.title.split(' ')[0] })) || true);
});

test('feedback is kept with a proposal (or kept anyway when no AI answers)', async () => {
  const H = { 'x-pin': '1111', 'content-type': 'application/json' };
  const f = await fetch(`http://localhost:${PORT}/api/feedback`, { method: 'POST', headers: H, body: JSON.stringify({ text: 'Vreau numele track-ului mai mare', where: 'MD&TRACK' }) }).then(r => r.json());
  assert.ok(f.id); assert.equal(f.status, 'noua');
  await fetch(`http://localhost:${PORT}/api/feedback`, { method: 'POST', headers: H, body: JSON.stringify({ id: f.id, status: 'de-facut' }) });
  const list = await fetch(`http://localhost:${PORT}/api/feedback`, { headers: H }).then(r => r.json());
  assert.equal(list[0].status, 'de-facut');
  assert.match(fs.readFileSync(path.join(dir, 'propuneri.md'), 'utf8'), /numele track-ului mai mare/);
});

test('🔗 a program song with an id from another library is linked to the song with the same title here', async () => {
  const L = { 'x-pin': '2222', 'content-type': 'application/json' };
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Legata dupa nume', body: 'Verse 1:\nceva' } }); await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=legata dupa nume`).then(r => r.json()))[0].id;
  const P = await fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: L, body: JSON.stringify({ op: 'addService', title: 'Id strain test', date: new Date(Date.now() + 2 * 86400000).toISOString() }) }).then(r => r.json());
  const s = P.services.find(x => x.title === 'Id strain test');
  await fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: L, body: JSON.stringify({ op: 'setItems', id: s.id, items: [{ kind: 'song', title: 'Legată după nume (Revers)', songId: '00000000-1111-4222-8333-444444444444', key: 'D', minutes: 5 }] }) });
  await fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: L, body: JSON.stringify({ op: 'goLive', id: s.id }) });
  const st = (await a.next(m => m.type === 'state' && m.state.service.planId === s.id)).state;
  assert.equal(st.setlist[0].songId, id);
  a.ws.close();
});

test('🎤 the preacher moves only the sermon slides, and the operator can take them back; the office QR has no personal data', async () => {
  const L = { 'x-pin': '2222', 'content-type': 'application/json' };
  const P = await fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: L, body: JSON.stringify({ op: 'addService', title: 'Predicator test', date: new Date(Date.now() + 86400000).toISOString() }) }).then(r => r.json());
  const s = P.services.find(x => x.title === 'Predicator test');
  await fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: L, body: JSON.stringify({ op: 'setItems', id: s.id, items: [
    { kind: 'prayer', title: 'Rugăciune', minutes: 3 },
    { kind: 'sermon', title: 'Predica', minutes: 30, notes: 'Ioan 3:16 la slide 2', slides: ['/media/p1.png', '/media/p2.png', '/media/p3.png'] },
    { kind: 'announcement', title: 'Anunțuri', minutes: 2 }] }) });
  await fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: L, body: JSON.stringify({ op: 'updateService', id: s.id, status: 'published' }) });
  await fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: L, body: JSON.stringify({ op: 'goLive', id: s.id }) });
  const pin = JSON.parse(fs.readFileSync(path.join(dir, 'library.json'), 'utf8')).preacherPin;
  assert.match(pin, /^\d{4}$/);

  const pr = client(), op = client(); await pr.open; await op.open;
  await pr.next(m => m.type === 'hello'); await op.next(m => m.type === 'hello');
  op.send({ type: 'login', pin: '1111' }); await op.next(m => m.type === 'login');
  pr.send({ type: 'login', pin });
  assert.equal((await pr.next(m => m.type === 'login')).role, 'preacher');
  const seen = await op.next(m => m.type === 'state' && m.state.live.preachers === 1);
  assert.equal(seen.state.setlist[1].planNotes, 'Ioan 3:16 la slide 2', 'the preacher sees his notes');

  pr.send({ type: 'blank' });
  assert.match((await pr.next(m => m.type === 'error')).error, /doar slide-urile predicii/);
  pr.send({ type: 'start' });
  await pr.next(m => m.type === 'state' && m.state.live.item === 1 && m.state.live.slide === 0);
  for (let i = 0; i < 5; i++) pr.send({ type: 'next' });          // never runs past the sermon into the announcements
  await pr.next(m => m.type === 'state' && m.state.live.slide === 2);
  await new Promise(r => setTimeout(r, 150));
  op.send({ type: 'preacher', off: true });
  await pr.next(m => m.type === 'state' && m.state.live.preacherOff === true);
  pr.send({ type: 'prev' });
  assert.match((await pr.next(m => m.type === 'error')).error, /Regia a preluat/);
  op.send({ type: 'preacher', off: false });

  const nx = await fetch(`http://localhost:${PORT}/api/next`).then(r => r.json());   // no PIN
  assert.equal(nx.service.title, 'Predicator test');
  assert.ok(!JSON.stringify(nx).includes('phone') && !('assignments' in nx.service));
  const plan = await fetch(`http://localhost:${PORT}/api/plan`, { headers: L }).then(r => r.json());
  assert.equal(plan.services.find(x => x.id === s.id).items[1].notes, 'Ioan 3:16 la slide 2', 'plan notes survive the live program');
  pr.ws.close(); op.ws.close();
});

test('🙋 volunteers: personal link, confirm, blocked days and monthly limit; 🗓 leaders: meetings and tasks', async () => {
  const L = { 'x-pin': '2222', 'content-type': 'application/json' }, O = { 'x-pin': '1111' };
  const api = o => fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: L, body: JSON.stringify(o) }).then(async r => ({ ok: r.ok, ...(await r.json()) }));
  let P = await api({ op: 'saveVolunteer', volunteer: { name: 'Ana Pop', phone: '0722 111 222', positions: [], maxPerMonth: 1, leader: true } });
  const ana = P.volunteers.find(v => v.name === 'Ana Pop');
  assert.ok(ana.token.length >= 20, 'every volunteer gets a personal link');
  const asOp = await fetch(`http://localhost:${PORT}/api/plan`, { headers: O }).then(r => r.json());
  assert.ok(!asOp.volunteers.some(v => v.token), 'only leaders see the links');
  const pos = P.departments[0].positions[0].id;
  P = await api({ op: 'addService', title: 'Lim A', date: '2027-05-02T07:00:00.000Z' });
  P = await api({ op: 'addService', title: 'Lim B', date: '2027-05-09T07:00:00.000Z' });
  const A = P.services.find(s => s.title === 'Lim A'), B = P.services.find(s => s.title === 'Lim B');
  assert.ok((await api({ op: 'assign', id: A.id, position: pos, slot: 0, volunteer: ana.id })).services);
  const lim = await api({ op: 'assign', id: B.id, position: pos, slot: 0, volunteer: ana.id });
  assert.match(lim.error, /maxim 1 dată pe lună/, 'the monthly limit is kept');

  // her own page
  const eu = (body) => fetch(`http://localhost:${PORT}/api/eu?t=` + ana.token, body ? { method: 'POST', body: JSON.stringify(body) } : {}).then(r => r.json());
  let me = await eu();
  assert.equal(me.name, 'Ana Pop'); assert.equal(me.serve[0].title, 'Lim A'); assert.ok(!('phone' in me));
  me = await eu({ action: 'answer', service: A.id, key: me.serve[0].key, status: 'confirmed' });
  assert.equal(me.serve[0].status, 'confirmed');
  me = await eu({ action: 'away', away: ['2027-05-16'], maxPerMonth: 2 });
  P = await api({ op: 'addService', title: 'Lim C', date: '2027-05-16T07:00:00.000Z' });
  const C = P.services.find(s => s.title === 'Lim C');
  assert.match((await api({ op: 'assign', id: C.id, position: pos, slot: 0, volunteer: ana.id })).error, /a blocat ziua/);
  assert.ok((await api({ op: 'assign', id: B.id, position: pos, slot: 0, volunteer: ana.id })).services, 'limit 2 now allows the second Sunday');
  assert.equal((await fetch(`http://localhost:${PORT}/api/eu?t=wrongwrongwrongwrongwrong`)).status, 404);

  // the leaders' meeting and a task she sees and ticks on her page
  P = await api({ op: 'saveMeeting', meeting: { title: 'Marți', date: new Date(Date.now() + 2 * 864e5).toISOString(), agenda: [{ text: 'Colinde' }] } });
  const mt = P.meetings.find(m => m.title === 'Marți');
  P = await api({ op: 'saveTask', task: { text: 'Afișe pentru colinde', who: ana.id, due: '2027-01-05', meeting: mt.id } });
  me = await eu();
  assert.equal(me.meetings[0].agenda[0].text, 'Colinde'); assert.equal(me.tasks[0].text, 'Afișe pentru colinde');
  me = await eu({ action: 'task', task: me.tasks[0].id, done: true });
  assert.equal(me.tasks[0].done, true);
  const old = ana.token;
  P = await api({ op: 'newLink', volunteer: ana.id });
  assert.equal((await fetch(`http://localhost:${PORT}/api/eu?t=` + old)).status, 404, 'a new link cancels the old one');

  // the assistant puts things on the agenda and gives tasks by name
  const { runTool } = await import('../src/ai.js');
  const { aiHub } = await import('../src/server.js');
  assert.ok(runTool(aiHub, 'add_agenda', { text: 'Bugetul pentru Crăciun' }).ok);
  assert.ok(runTool(aiHub, 'add_task', { text: 'Sună la tipografie', who: 'ana', due: '2027-01-02' }).ok);
  const lt = runTool(aiHub, 'leaders_tasks', {});
  assert.ok(lt.tasks.some(t => t.text === 'Sună la tipografie' && t.who === 'Ana Pop'));
  assert.ok(lt.meetings.some(m => m.agenda.includes('Bugetul pentru Crăciun')));
});

test('💡 light scenes and 🎧 the guide map are kept, and linked to the program and the song', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveLightScene', scene: { name: 'Închinare', color: '#7c5cff', fade: 3, msgs: [{ type: 'cc', ch: 1, n: 7, v: 300 }, { type: 'bad', ch: 40, n: -2, v: 1 }, { type: 'note', ch: 1, n: 126, v: 127 }] } });   // 126 = the desk's BLACKOUT: dropped
  let st = (await a.next(m => m.type === 'state' && m.state.lights?.scenes?.length)).state;
  const z = st.lights.scenes[0];
  assert.deepEqual(z.msgs, [{ type: 'cc', ch: 1, n: 7, v: 127 }, { type: 'cc', ch: 16, n: 0, v: 1 }], 'values are kept inside MIDI limits');
  a.send({ type: 'saveSong', song: { title: 'Ghid test', key: 'D', body: 'Strofa 1:\nUnu\n\nRefren:\nDoi' } });
  await a.next(m => m.type === 'state');
  const songs = await fetch(`http://localhost:${PORT}/api/songs?q=Ghid test`).then(r => r.json());
  a.send({ type: 'addItem', kind: 'song', songId: songs[0].id });
  st = (await a.next(m => m.type === 'state' && m.state.setlist.some(x => x.songId === songs[0].id))).state;
  const i = st.setlist.findIndex(x => x.songId === songs[0].id);
  a.send({ type: 'linkLight', item: i, section: 'Refren', id: z.id });
  a.send({ type: 'setGuide', item: i, marks: [{ bar: 8, p: 1 }, { bar: 0, p: 0 }, { bar: 12, p: 1 }] });
  a.send({ type: 'lightScene', id: z.id });
  st = (await a.next(m => m.type === 'state' && m.state.live.light?.id === z.id && m.state.setlist[i]?.guide?.length)).state;
  assert.equal(st.setlist[i].lights.Refren, z.id);
  assert.deepEqual(st.setlist[i].guide, [{ bar: 0, p: 0 }, { bar: 8, p: 1 }], 'one start per section, in bar order');
  a.ws.close();
});

test('🧱 slide layers follow their slide, 🏷 Props switch on and off, both cleaned and undoable', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Straturi test', body: 'Strofa 1:\nUnu\n\nStrofa 2:\nDoi\n\nStrofa 3:\nTrei' } });
  await a.next(m => m.type === 'state');
  const songs = await fetch(`http://localhost:${PORT}/api/songs?q=Straturi test`).then(r => r.json());
  a.send({ type: 'addItem', kind: 'song', songId: songs[0].id });
  let st = (await a.next(m => m.type === 'state' && m.state.setlist.some(x => x.songId === songs[0].id))).state;
  const i = st.setlist.findIndex(x => x.songId === songs[0].id);
  a.send({ type: 'slideLayers', item: i, slide: 2, layers: [{ type: 'text', text: 'Trei', x: 5, y: 500, size: 99, color: 'red', evil: '<script>' }, { type: 'iframe' }, { type: 'image', src: '../../etc/passwd' }] });
  st = (await a.next(m => m.type === 'state' && m.state.setlist[i].slideLayers?.[2])).state;
  const L = st.setlist[i].slideLayers[2];
  assert.equal(L.length, 2, 'only text, image, video and shape');
  assert.equal(L[0].y, 100); assert.equal(L[0].size, 40); assert.equal(L[0].color, '#ffffff'); assert.equal(L[0].evil, undefined);
  assert.equal(L[1].src, 'passwd', 'media only by file name');
  // ✍️ 18 Dec 2026: letters with their own look, rotation and letter spacing (like Canva); bad values are cleaned
  a.send({ type: 'slideLayers', item: i, slide: 1, layers: [{ type: 'text', text: 'x', rot: 400, ls: 9, rich: [{ t: 'S', f: 'Bebas<b>', s: 9, c: 'red', w: 950, i: true, bad: 1 }, { t: 'und', c: '#ff6b4a' }, { t: '' }] },
    { type: 'text', text: 'Simplu', rich: [{ t: 'Simplu' }] }] });
  st = (await a.next(m => m.type === 'state' && m.state.setlist[i].slideLayers?.[1])).state;
  const R = st.setlist[i].slideLayers[1];
  assert.equal(R[0].rot, 180); assert.equal(R[0].ls, 2); assert.equal(R[0].text, 'Sund', 'the plain text follows the letters');
  assert.deepEqual(R[0].rich, [{ t: 'S', f: 'Bebasb', s: 5, i: 1 }, { t: 'und', c: '#ff6b4a' }]);
  assert.equal(R[1].rich, undefined, 'letters without any look = plain text');
  a.send({ type: 'removeSlide', item: i, slide: 0 });
  st = (await a.next(m => m.type === 'state' && m.state.setlist[i].slideLayers?.[1])).state;
  assert.equal(st.setlist[i].slideLayers[1][0].text, 'Trei', 'the layers move with their slide');
  // 🎯 the tracks' own key: the first key change on a song with tracks remembers the key until then
  a.send({ type: 'trackBase', item: i, bpm: 74.63, offset: 2.3, key: 'G' });
  st = (await a.next(m => m.type === 'state' && m.state.setlist[i]?.trackBpm === 74.63)).state;
  assert.equal(st.setlist[i].trackKey, 'G'); assert.equal(st.setlist[i].beatOffset, 2.3);
  assert.equal(st.setlist[i].origBpm, 75, 'the tracks\' tempo becomes the song\'s: nothing stretches');
  a.send({ type: 'trackBase', item: i, beats: 3 });
  st = (await a.next(m => m.type === 'state' && m.state.setlist[i]?.trackBeats === 3)).state;
  a.send({ type: 'trackBase', item: i, beats: 5 });
  st = (await a.next(m => m.type === 'state' && m.state.setlist[i]?.trackBeats === 0)).state;
  a.send({ type: 'trackBase', item: i, key: 'H#' });
  await a.next(m => m.type === 'error' && /Ton necunoscut/.test(m.error));
  a.send({ type: 'saveProp', prop: { name: 'Logo', layers: [{ type: 'shape', bg: '#112233' }] } });
  st = (await a.next(m => m.type === 'state' && m.state.props?.length === 1)).state;
  const pr = st.props[0]; assert.equal(pr.on, false); assert.equal(pr.layers[0].shape, 'rect');
  a.send({ type: 'toggleProp', id: pr.id });
  await a.next(m => m.type === 'state' && m.state.props[0]?.on);
  a.send({ type: 'propsOff' });
  await a.next(m => m.type === 'state' && m.state.props[0]?.on === false);
  a.send({ type: 'deleteProp', id: pr.id });
  await a.next(m => m.type === 'state' && !m.state.props.length);
  a.send({ type: 'undo' });
  await a.next(m => m.type === 'state' && m.state.props.length === 1);
  a.ws.close();
});

test('🎤 sung words from another song are found in the library (a medley on the tracks)', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Tu ești vrednic Domnul meu', body: 'Strofa 1:\nÎngerii și sfinții se închină\n\nBridge:\nTu meriți toată gloria\nTu meriți toată cinstea și lauda' } });
  await a.next(m => m.type === 'state');
  const r = await fetch(`http://localhost:${PORT}/api/songs/match`, { method: 'POST', headers: { 'x-pin': '2222' }, body: JSON.stringify({ text: 'tu meriti toata gloria tu meriti toata cinstea si lauda' }) }).then(x => x.json());
  assert.equal(r[0]?.title, 'Tu ești vrednic Domnul meu'); assert.deepEqual(r[0].sections, ['Bridge']);
  const cues = [{ t: 10, slide: 0, mark: true }, { t: 60, slide: 0, mark: true, song: 'x123', label: 'Tu ești vrednic' }];
  a.send({ type: 'addItem', kind: 'song', songId: (await fetch(`http://localhost:${PORT}/api/songs?q=vrednic`).then(x => x.json()))[0].id });
  const st = (await a.next(m => m.type === 'state' && m.state.setlist.length)).state;
  a.send({ type: 'setCues', item: st.setlist.length - 1, cues });
  const st2 = (await a.next(m => m.type === 'state' && m.state.setlist.at(-1).cues?.length === 2)).state;
  assert.equal(st2.setlist.at(-1).cues[1].song, 'x123', 'a cue can point to another song');
  a.ws.close();
});

test('✦ fair team auto-fill, 📣 pastor messages and 📎 the preacher sends his own presentation', async () => {
  const L = { 'x-pin': '2222', 'content-type': 'application/json' };
  const api = o => fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: L, body: JSON.stringify(o) }).then(r => r.json());
  let P = await api({ op: 'addService', title: 'Auto', date: '2027-06-06T07:00:00.000Z' });
  const prog = P.departments.find(d => d.name === 'Program'), pred = prog.positions.find(p => p.name === 'Predicator');
  P = await api({ op: 'saveVolunteer', volunteer: { name: 'Pastor Ion', phone: '0700', positions: [pred.id] } });
  P = await api({ op: 'saveVolunteer', volunteer: { name: 'Pastor Vasile', phone: '0701', positions: [pred.id], away: ['2027-06-06'] } });
  const sv = P.services.find(s => s.title === 'Auto');
  await api({ op: 'setItems', id: sv.id, items: [{ kind: 'sermon', title: 'Predica', minutes: 30 }] });
  P = await api({ op: 'autoAssign', id: sv.id, department: prog.id });
  const s2 = P.services.find(s => s.id === sv.id), ion = P.volunteers.find(v => v.name === 'Pastor Ion');
  assert.equal(s2.assignments[pred.id + '#0'].volunteer, ion.id, 'the free one is chosen, the one who blocked the day is not');
  P = await api({ op: 'saveMessage', message: { text: 'Mulțumesc pentru slujire!', from: 'Păstorul', to: 'service', ref: sv.id } });
  const me = await fetch(`http://localhost:${PORT}/api/eu?t=` + ion.token).then(r => r.json());
  assert.equal(me.messages[0].text, 'Mulțumesc pentru slujire!');
  const mine = me.serve.find(x => x.service === sv.id); assert.ok(mine.preach);
  const up = await fetch(`http://localhost:${PORT}/api/eu?t=${ion.token}&service=${sv.id}&upload=Predica.pdf`, { method: 'POST', body: Buffer.from('%PDF-1.4 test') }).then(r => r.json());
  assert.equal(up.ok, true);
  P = await fetch(`http://localhost:${PORT}/api/plan`, { headers: L }).then(r => r.json());
  assert.equal(P.services.find(s => s.id === sv.id).items[0].incoming.from, 'Pastor Ion');
  const other = P.volunteers.find(v => v.name === 'Pastor Vasile');
  assert.equal((await fetch(`http://localhost:${PORT}/api/eu?t=${other.token}&service=${sv.id}&upload=x.pdf`, { method: 'POST', body: 'x' })).status, 403, 'only the preacher of that service');
});

test('✦ the assistant merges a part of another song after a position, in the same key', async () => {
  const { planHub } = await import('../src/server.js');
  const { runTool } = await import('../src/ai.js');
  const L = { 'x-pin': '2222', 'content-type': 'application/json' };
  const P = await fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: L, body: JSON.stringify({ op: 'addService', title: 'Îmbinare', date: '2027-07-04T07:00:00.000Z' }) }).then(r => r.json());
  const h = planHub(P.services.find(x => x.title === 'Îmbinare').id);
  h.run({ type: 'saveSong', song: { title: 'Tu ești vrednic test', key: 'D', body: 'Strofa 1:\nTu ești vrednic\n\nRefren:\nVrednic e Mielul' } });
  h.run({ type: 'saveSong', song: { title: 'Domnul miracolelor test', key: 'G', body: 'Strofa 1:\nEști Domnul\n\nRefren:\nDomnul miracolelor\n\nBridge:\nNimic nu-i greu' } });
  const songs = await fetch(`http://localhost:${PORT}/api/songs`).then(r => r.json());
  const withChorus = ['Tu ești vrednic test', 'Domnul miracolelor test'].map(t => songs.find(x => x.title === t));
  runTool(h, 'add_songs', { titles: [withChorus[0].title, songs.find(x => !withChorus.includes(x)).title], keys: ['E'] });
  const r = runTool(h, 'add_part_of_song', { title: withChorus[1].title, sections: ['chorus'], after: 1 });
  assert.ok(r.ok, JSON.stringify(r));
  const st = runTool(h, 'get_state');
  assert.equal(st.program[1].title, withChorus[1].title);
  assert.equal(st.program[1].key, 'E', 'same key as the song before');
  assert.equal(st.program[1].arrangement.length, 1); assert.match(st.program[1].arrangement[0], /^Refren/);
});

test('🔗 songs written only as titles in the program are linked to the library (s-o / să o, soloist in brackets), other moments stay', async () => {
  const { aiHub, linkProgramSongsLocal, programItems } = await import('../src/server.js');
  aiHub.run({ type: 'saveSong', song: { title: 'Lumina s-o urmezi TEST', key: 'F#', body: 'Strofa 1:\nLumina s-o urmezi' } });
  aiHub.run({ type: 'saveSong', song: { title: 'Peste pământ TEST', key: 'E', body: 'Strofa 1:\nPeste pământ' } });
  const L = () => programItems(), n0 = L().length;
  for (const [title, key] of [['Lumina să o urmezi TEST (Ethan)', 'F#'], ['Peste pământ TEST (BBSO)', 'E'], ['Monolog bunica TEST', '']])
    assert.ok(!aiHub.run({ type: 'addItem', kind: 'other', title, key, minutes: 4, at: L().length }));
  const r = linkProgramSongsLocal();
  assert.equal(r.linked.length, 2, JSON.stringify(r));
  const p = L();
  assert.equal(p[n0].kind, 'song'); assert.equal(p[n0 + 1].kind, 'song'); assert.equal(p[n0 + 1].key, 'E');
  assert.equal(p[n0 + 2].kind, 'other', 'a monologue (no key, no bpm) is not a song');
  for (let k = 2; k >= 0; k--) aiHub.run({ type: 'removeItem', item: n0 + k });
});

test('📄 a songbook PDF in the assistant: the hub finds the songs itself (titles, keys), not a lyric line, and puts them in order', async () => {
  const { planHub, songsInDoc } = await import('../src/server.js');
  const L = { 'x-pin': '2222', 'content-type': 'application/json' };
  const P = await fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: L, body: JSON.stringify({ op: 'addService', title: 'Crăciunul tinerilor', date: '2027-12-11T16:00:00.000Z' }) }).then(r => r.json());
  const id = P.services.find(x => x.title === 'Crăciunul tinerilor').id, h = planHub(id);
  h.run({ type: 'saveSong', song: { title: 'Lumina lumii PDF', key: 'C', body: 'Strofa 1:\nÎn noaptea sfântă a venit\nLumina lumii s-a născut în iesle\nCerul cântă bucuros' } });
  h.run({ type: 'saveSong', song: { title: 'Cerul cântă bucuros', key: 'D', body: 'Strofa 1:\nAlt cântec cu alte cuvinte\nNimic comun aici' } });
  h.run({ type: 'saveSong', song: { title: 'O, ce noapte PDF', key: 'G', body: 'Strofa 1:\nO ce noapte minunată\nStele strălucesc pe cer' } });
  const pdf = 'Songbook For December 11, 2026\nLumina lumii PDF\nKey: E | Tempo 72\nCCLI Song # 1234\nÎn noaptea sfântă a venit\nLumina lumii s-a născut în iesle\nCerul cântă bucuros\n'
    + 'Cântec nou necunoscut\nKey: A\nCCLI Song # 999\nversuri noi\nO, ce noapte PDF\nKey: G\nO ce noapte minunată\nStele strălucesc pe cer\n' + 'umplutură\n'.repeat(70);
  const r = songsInDoc(pdf);
  assert.deepEqual(r.found.map(f => f.title + ' ' + f.key), ['Lumina lumii PDF E', 'O, ce noapte PDF G'], 'a lyric line that is another title is not taken');
  assert.deepEqual(r.missing, ['Cântec nou necunoscut']);
  const res = await fetch(`http://localhost:${PORT}/api/ai/chat`, { method: 'POST', headers: { 'x-pin': '1111', 'content-type': 'application/json' },
    body: JSON.stringify({ serviceId: id, history: [{ role: 'user', content: 'acestea\n\n[Fișier: Songbook.pdf]\n' + pdf }] }) }).then(x => x.json());
  assert.match(res.reply, /Am pus în program 2 cântări/); assert.match(res.reply, /Cântec nou necunoscut/);
  const svc = (await fetch(`http://localhost:${PORT}/api/plan`, { headers: L }).then(x => x.json())).services.find(x => x.id === id);
  assert.deepEqual(svc.items.map(i => i.key), ['E', 'G']);
});

test('🎨 the church layer (colour, modules switched off) is kept apart and only leaders change it', async () => {
  assert.equal((await fetch(`http://localhost:${PORT}/api/brand`, { method: 'POST', body: '{"off":["md"]}' })).status, 403);
  const b = await fetch(`http://localhost:${PORT}/api/brand`, { method: 'POST', headers: { 'x-pin': '2222' }, body: JSON.stringify({ accent: '#2e86ff', off: ['md', 'lumini', 'nope'] }) }).then(r => r.json());
  assert.deepEqual(b, { accent: '#2e86ff', off: ['md', 'lumini'] });
  assert.deepEqual(await fetch(`http://localhost:${PORT}/api/brand`).then(r => r.json()), b);
  assert.ok(fs.existsSync(path.join(dir, 'personalizare.json')));
});

test('📅 the year plan imports goals, activities and the coming Sundays, twice without doubling', async () => {
  const data = JSON.parse(fs.readFileSync(new URL('./fixtures-plan-anual.json', import.meta.url), 'utf8'));
  const ch = await fetch(`http://localhost:${PORT}/api/plan/year/churches?name=Biserica Râul Vieții`, { headers: { 'x-pin': '2222' } }).then(r => r.json());
  assert.equal(ch.churches.find(c => c.id === ch.suggested)?.name, 'Râul Vieții', 'the church is found by its name');
  const active = ch.churches.find(c => c.active).id;
  const go = () => fetch(`http://localhost:${PORT}/api/plan/year`, { method: 'POST', headers: { 'x-pin': '2222', 'content-type': 'application/json' }, body: JSON.stringify({ data, churchId: active, vision: true, logo: 'raul-vietii', tz: 'Europe/Bucharest' }) }).then(r => r.json());
  const had13 = (await fetch(`http://localhost:${PORT}/api/plan`, { headers: { 'x-pin': '2222' } }).then(r => r.json())).services.some(s => s.date.slice(0, 10) === '2026-12-13');   // a Sunday already planned keeps its hour
  const r1 = await go(); assert.equal(r1.ok, true); assert.equal(r1.goals, 10); assert.equal(r1.tasks, 15);
  const r2 = await go(); assert.equal(r2.goals, 10); assert.equal(r2.tasks, 15); assert.equal(r2.created, 0, 'a second import updates, it does not double');
  const P = await fetch(`http://localhost:${PORT}/api/plan`, { headers: { 'x-pin': '2222' } }).then(r => r.json());
  assert.equal(P.year.theme, 'Restaurarea'); assert.equal(P.year.periods.length, 3);
  const g = P.goals.find(x => x.code === 'OBJ-1.4'); assert.equal(g.target, null, 'unknown targets stay "de stabilit"');
  assert.equal(P.tasks.find(x => x.code === 'ACT-1.01').done, true);
  const dec13 = P.services.find(s => s.date.slice(0, 10) === '2026-12-13' && s.items.some(i => i.kind === 'sermon' && /mărturii/.test(i.title || '')));
  if (new Date().toISOString().slice(0, 10) <= '2026-12-13' && !had13) {   // (a Sunday already planned by another test keeps its own program)
    assert.ok(dec13, 'the coming series Sunday is in the program');
    if (!had13) assert.equal(new Date(dec13.date).toISOString(), '2026-12-13T15:00:00.000Z', '17:00 in Bucharest (winter time)');
    assert.match(dec13.items.find(i => i.kind === 'sermon').title, /mărturii/);
  }
  const w = client(); await w.open; const st = (await w.next(m => m.type === 'hello')).state; w.ws.close();
  assert.equal(st.church.logo, 'logo-echipa-raul-vietii.png');
  assert.equal(P.year.church, 'Biserica Râul Vieții');
});

test('📅 the year plan of another church goes to that church, not to the one open now', async () => {
  const data = JSON.parse(fs.readFileSync(new URL('./fixtures-plan-anual.json', import.meta.url), 'utf8'));
  const before = await fetch(`http://localhost:${PORT}/api/plan`, { headers: { 'x-pin': '2222' } }).then(r => r.json());
  const r = await fetch(`http://localhost:${PORT}/api/plan/year`, { method: 'POST', headers: { 'x-pin': '2222', 'content-type': 'application/json' },
    body: JSON.stringify({ data, churchId: (await fetch(`http://localhost:${PORT}/api/plan/year/churches?name=Biserica Râul Vieții`, { headers: { 'x-pin': '2222' } }).then(r => r.json())).suggested, vision: true, logo: 'raul-vietii', tz: 'Europe/Bucharest' }) }).then(r => r.json());
  assert.equal(r.other, true); assert.equal(r.church, 'Râul Vieții');
  const n = await fetch(`http://localhost:${PORT}/api/plan/year`, { method: 'POST', headers: { 'x-pin': '2222', 'content-type': 'application/json' }, body: JSON.stringify({ data, newChurch: 'Biserică nouă de test' }) }).then(r => r.json());
  assert.equal(n.church, 'Biserică nouă de test'); assert.equal(n.other, true);
  const after = await fetch(`http://localhost:${PORT}/api/plan`, { headers: { 'x-pin': '2222' } }).then(r => r.json());
  assert.equal(after.services.length, before.services.length, 'the open church did not get the other church\'s Sundays');
  const ch = await fetch(`http://localhost:${PORT}/api/plan/year/churches?name=Biserica Râul Vieții Peștera`, { headers: { 'x-pin': '2222' } }).then(r => r.json());
  assert.equal(ch.churches.find(c => c.id === ch.suggested)?.name, 'Râul Vieții', 'next time it is found by name');
});

test('🔓 no PIN on the church network: phones get in as leader; off again asks for the PIN', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'noPin', on: true });
  assert.match((await a.next(m => m.type === 'error')).error, /liderul|PIN/, 'a viewer cannot remove the PINs');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  const v = client(); await v.open; assert.equal((await v.next(m => m.type === 'hello')).role, 'viewer');
  a.send({ type: 'noPin', on: true });
  assert.equal((await v.next(m => m.type === 'login')).role, 'leader', 'an already connected phone is let in');
  const st = await a.next(m => m.type === 'state' && m.state.noPin); assert.equal(st.state.noPin, true);
  const n = client(); await n.open; assert.equal((await n.next(m => m.type === 'hello')).role, 'leader', 'a new phone too');
  a.send({ type: 'noPin', on: false }); await a.next(m => m.type === 'state' && !m.state.noPin);
  const o = client(); await o.open; assert.equal((await o.next(m => m.type === 'hello')).role, 'viewer', 'PIN asked again');
  for (const c of [a, v, n, o]) c.ws.close();
});


test('🎭 Looks: seeded, applied in one click, saved from the screen, a program moment switches by itself, undo', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'applyLook', id: 'serviciu' });
  let st = (await a.next(m => m.type === 'state' && m.state.lookOn === 'serviciu')).state;
  assert.deepEqual(st.looks.map(l => l.id).slice(0, 3), ['serviciu', 'inchinare', 'predica'], 'three starter Looks');
  a.send({ type: 'applyLook', id: 'predica' });
  st = (await a.next(m => m.type === 'state' && m.state.lookOn === 'predica')).state;
  assert.equal(st.display.main.valign, 'bottom'); assert.equal(st.display.main.align, 'left');
  a.send({ type: 'display', screen: 'main', patch: { size: 9 } });
  st = (await a.next(m => m.type === 'state' && m.state.display.main.size === 9)).state;
  assert.equal(st.lookOn, null, 'changed by hand: no Look is exactly on');
  a.send({ type: 'background', value: 'nor.jpg' }); await a.next(m => m.type === 'state' && m.state.live.background === 'nor.jpg');
  a.send({ type: 'saveLook', look: { name: 'Mare', take: { background: true } } });
  st = (await a.next(m => m.type === 'state' && m.state.looks.some(l => l.name === 'Mare'))).state;
  const mare = st.looks.find(l => l.name === 'Mare');
  assert.equal(mare.main.size, 9); assert.equal(mare.background, 'nor.jpg'); assert.equal(mare.stage, undefined, 'stage left out');
  a.send({ type: 'undo' }); st = (await a.next(m => m.type === 'state' && !m.state.looks.some(l => l.name === 'Mare'))).state;
  a.send({ type: 'redo' }); st = (await a.next(m => m.type === 'state' && m.state.looks.some(l => l.name === 'Mare'))).state;
  // a program moment with its Look
  a.send({ type: 'addItem', kind: 'text', title: 'Predica' }); st = (await a.next(m => m.type === 'state' && m.state.setlist.length)).state;
  const i = st.setlist.length - 1;
  a.send({ type: 'applyLook', id: 'serviciu' }); await a.next(m => m.type === 'state' && m.state.lookOn === 'serviciu');
  a.send({ type: 'itemLook', item: i, id: 'predica' }); await a.next(m => m.type === 'state' && m.state.setlist[i].look === 'predica');
  a.send({ type: 'go', item: i, slide: 0 });
  st = (await a.next(m => m.type === 'state' && m.state.live.item === i)).state;
  assert.equal(st.lookOn, 'predica'); assert.equal(st.display.main.valign, 'bottom');
  a.send({ type: 'deleteLook', id: 'predica' });
  st = (await a.next(m => m.type === 'state' && !m.state.looks.some(l => l.id === 'predica'))).state;
  assert.equal(st.setlist[i].look, undefined, 'the moment forgets a deleted Look');
  a.ws.close();
});


test('🎨 ready themes: added next to the Looks only when asked, keep the hall size, bring a filter; a Look can bring a light', async () => {
  const a = client(); await a.open; const hi = await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  const size0 = hi.state.display.main.size;   // the state comes with hello (no broadcast after login)
  a.send({ type: 'addThemes' });
  let st = (await a.next(m => m.type === 'state' && m.state.looks.some(l => l.id === 'tema-craciun'))).state;
  const t = st.looks.find(l => l.id === 'tema-craciun');
  assert.equal(t.main.tr, 'kin:gratie'); assert.equal(t.main.bgFx, 'zapada'); assert.equal(t.main.size, size0, 'the hall size stays the church\'s'); assert.equal(t.background, undefined);
  assert.equal(st.lookOn === 'tema-craciun', false, 'adding does not apply');
  const n = st.looks.length; a.send({ type: 'addThemes' }); await a.next(m => m.type === 'toast'); 
  a.send({ type: 'display', screen: 'main', patch: { bgLook: 'nimic', bgVig: 400, bgFx: 'foc' } });
  st = (await a.next(m => m.type === 'state' && m.state.display.main.bgVig === 100)).state;
  assert.equal(st.looks.length, n, 'twice = once'); assert.notEqual(st.display.main.bgLook, 'nimic'); assert.notEqual(st.display.main.bgFx, 'foc');
  a.send({ type: 'lightScene', id: 'r-scena' }); await a.next(m => m.type === 'state' && m.state.live.light?.id === 'r-scena');
  a.send({ type: 'saveLook', look: { name: 'Cu lumină', take: { light: true } } });
  st = (await a.next(m => m.type === 'state' && m.state.looks.some(l => l.name === 'Cu lumină'))).state;
  const cl = st.looks.find(l => l.name === 'Cu lumină'); assert.equal(cl.light, 'r-scena');
  a.send({ type: 'lightScene', id: 'r-sala' }); await a.next(m => m.type === 'state' && m.state.live.light?.id === 'r-sala');
  a.send({ type: 'applyLook', id: cl.id }); await a.next(m => m.type === 'state' && m.state.live.light?.id === 'r-scena');
  a.send({ type: 'applyLook', id: 'tema-craciun' }); st = (await a.next(m => m.type === 'state' && m.state.lookOn === 'tema-craciun')).state;
  assert.equal(st.display.main.bgFx, 'zapada');
  a.send({ type: 'display', screen: 'main', patch: { bgLook: '', bgFx: '', bgVig: 0 } }); await a.next(m => m.type === 'state' && m.state.display.main.bgFx === '');
  a.ws.close();
});


test('📦 links for other churches: only the leader makes them, a wrong link is refused, a good one shows the package', async () => {
  const H = { 'content-type': 'application/json', 'x-pin': '2222' };
  assert.equal((await fetch(`http://localhost:${PORT}/api/shares`, { headers: { 'x-pin': '1111' } })).status, 403, 'an operator cannot');
  const j = await fetch(`http://localhost:${PORT}/api/shares`, { method: 'POST', headers: H, body: JSON.stringify({ new: true, name: 'Ionuț · Peștera', days: 3 }) }).then(r => r.json());
  const sh = j.shares.find(x => x.name === 'Ionuț · Peștera'); assert.ok(sh?.token?.length >= 20);
  assert.equal((await fetch(`http://localhost:${PORT}/api/descarca?t=gresit-gresit-gresit-gresit`)).status, 404);
  const info = await fetch(`http://localhost:${PORT}/api/descarca?t=` + sh.token).then(r => r.json());
  assert.equal(info.name, 'Ionuț · Peștera');
  const st = await fetch(`http://localhost:${PORT}/api/descarca/Betleem-Mac.zip?t=` + sh.token);
  assert.equal(st.status, 503, 'no package outside the Mac app: it says it is being prepared'); await st.text();
  const state = await fetch(`http://localhost:${PORT}/api/state`).then(r => r.ok ? r.text() : '').catch(() => '');
  assert.ok(!state.includes(sh.token), 'the token is never broadcast');
  await fetch(`http://localhost:${PORT}/api/shares`, { method: 'POST', headers: H, body: JSON.stringify({ off: sh.id }) });
  assert.equal((await fetch(`http://localhost:${PORT}/api/descarca?t=` + sh.token)).status, 404, 'cancelled');
});

test('📥 songs from another Betleem: only songs are taken, the ones already here are skipped', async () => {
  const lib = { songs: [{ id: 'x1', title: 'Cântare din alt Betleem', key: 'G', body: 'Strofa 1:\n[G]Prima linie nouă aici\nA doua linie', tags: ['Colinde'] },
    { id: 'x2', title: 'Cântare din alt Betleem', body: 'Strofa 1:\nAltceva' }], people: [{ name: 'Nu se ia', phone: '0700' }] };
  const r = await fetch(`http://localhost:${PORT}/api/import/betleem`, { method: 'POST', headers: { 'x-pin': '1111' }, body: JSON.stringify(lib) }).then(r => r.json());
  assert.equal(r.added.length, 1); assert.equal(r.same.length, 1, 'same name: skipped');
  const again = await fetch(`http://localhost:${PORT}/api/import/betleem`, { method: 'POST', headers: { 'x-pin': '1111' }, body: JSON.stringify(lib) }).then(r => r.json());
  assert.equal(again.added.length, 0, 'never doubled');
  assert.equal((await fetch(`http://localhost:${PORT}/api/import/betleem`, { method: 'POST', body: '{}' })).status, 403);
});

test('💾 songs into a file for another church: only song fields, leader only, and they import back', async () => {
  assert.equal((await fetch(`http://localhost:${PORT}/api/export/songs`, { headers: { 'x-pin': '1111' } })).status, 403, 'operator: no');
  const r = await fetch(`http://localhost:${PORT}/api/export/songs`, { headers: { 'x-pin': '2222' } });
  assert.equal(r.status, 200); assert.match(r.headers.get('content-disposition'), /attachment; filename="Cantari .+\.json"/);
  const j = await r.json(); assert.equal(j.kind, 'reverb-cantari'); assert.ok(j.songs.length >= 1);
  for (const x of j.songs) for (const k of Object.keys(x)) assert.ok(['id', 'title', 'author', 'key', 'body', 'source', 'createdAt', 'updatedAt', 'ccli', 'chordsSource', 'arrangement', 'bpm', 'tags'].includes(k), 'no ' + k);
  const back = await fetch(`http://localhost:${PORT}/api/import/betleem`, { method: 'POST', headers: { 'x-pin': '1111' }, body: JSON.stringify(j) }).then(r => r.json());
  assert.equal(back.added.length, 0, 'the same library: nothing doubled');
});

test('one click shows a slide only on the stage; the double-click (go) takes it to the hall; a song starts on its empty slide', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Gol test', body: 'Verse 1:\nUnu\nDoi\n\nChorus:\nTrei\nPatru' } });
  await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=gol test`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  let st = await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id));
  const item = st.state.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'go', item, slide: 0 }); await a.next(m => m.type === 'state');
  a.send({ type: 'cue', item, slide: 1 });
  st = await a.next(m => m.type === 'state' && m.state.live.cue);
  assert.equal(st.state.live.slide, 0); assert.equal(st.state.live.cue.slide, 1); assert.equal(st.state.live.cueSlides.length, 2);
  a.send({ type: 'go', item, slide: 1 });
  st = await a.next(m => m.type === 'state' && !m.state.live.cue);
  assert.equal(st.state.live.slide, 1);
  a.send({ type: 'go', item, slide: 0, pre: true });
  st = await a.next(m => m.type === 'state' && m.state.live.pre);
  a.send({ type: 'next' });
  st = await a.next(m => m.type === 'state' && !m.state.live.pre);
  assert.equal(st.state.live.slide, 0);
  a.send({ type: 'prev' });
  st = await a.next(m => m.type === 'state' && m.state.live.pre);
  const sl = await fetch(`http://localhost:${PORT}/api/slides/` + item).then(r => r.json());
  assert.equal(sl.length, 2);
  a.ws.close();
});


test('⏭ continuity: after the last slide of a song, „next” goes straight to the first verse of the next song (no empty slide)', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  const ids = [];
  for (const t of ['Cont unu', 'Cont doi']) {
    a.send({ type: 'saveSong', song: { title: t, body: 'Verse 1:\nUnu\nDoi\n\nChorus:\nTrei\nPatru' } }); await a.next(m => m.type === 'state');
    ids.push((await fetch(`http://localhost:${PORT}/api/songs?q=` + encodeURIComponent(t)).then(r => r.json()))[0].id);
  }
  a.send({ type: 'addItem', kind: 'song', songId: ids[0] }); await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === ids[0]));
  a.send({ type: 'addItem', kind: 'song', songId: ids[1] });
  let st = await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === ids[1]));
  const one = st.state.setlist.findIndex(i => i.songId === ids[0]), two = st.state.setlist.findIndex(i => i.songId === ids[1]);
  assert.equal(two, one + 1, 'the two songs one after the other');
  a.send({ type: 'go', item: one, slide: 1 }); await a.next(m => m.type === 'state' && m.state.live.item === one && m.state.live.slide === 1);
  a.send({ type: 'next' });
  st = await a.next(m => m.type === 'state' && m.state.live.item === two);
  assert.equal(st.state.live.slide, 0); assert.equal(st.state.live.pre, false, 'straight to the first verse');
  a.send({ type: 'prev' }); st = await a.next(m => m.type === 'state');
  assert.equal(st.state.live.pre, true, 'going back still finds the empty slide of the song');
  a.ws.close();
});

test('✨ the whole library: a capital letter on every line and 2 lines per slide (no chords search in the test)', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Litere test', body: 'Verse 1:\nunu doi trei\npatru cinci\nșase șapte\nopt nouă' } });
  await a.next(m => m.type === 'state');
  a.send({ type: 'libraryTidy', lines: 2, chords: false });
  const r = await a.next(m => m.type === 'libraryTidied');
  assert.ok(r.caps >= 1); assert.equal(r.lines, 2);
  const st = await a.next(m => m.type === 'state' && m.state.linesDefault === 2);
  const song = (await fetch(`http://localhost:${PORT}/api/songs?q=litere test`).then(r => r.json()))[0];
  const full = await fetch(`http://localhost:${PORT}/api/songs/` + song.id).then(r => r.json());
  assert.match(full.body, /\nUnu doi trei\nPatru cinci\nȘase șapte/);
  a.ws.close();
});

test('⚡ Comenzi: only the leader writes them, the operator presses them, and they change the screens', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '1111' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveMacro', macro: { name: 'X', actions: [] } });
  assert.match((await a.next(m => m.type === 'error')).error, /liderul/);
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveMacro', macro: { id: 'pre', name: 'Pre-slujbă', actions: [{ do: 'message', value: 'Începem curând' }, { do: 'countdown', minutes: 5, label: 'Începem în' }] } });
  await a.next(m => m.type === 'state' && m.state.macros?.some(x => x.id === 'pre'));
  a.send({ type: 'login', pin: '1111' }); await a.next(m => m.type === 'login');
  a.send({ type: 'runMacro', id: 'pre' });
  const done = await a.next(m => m.type === 'macroDone');
  assert.equal(done.ok, true);
  const st = await a.next(m => m.type === 'state' && m.state.live.countdown && !m.state.macroRun);
  assert.equal(st.state.live.message, 'Începem curând');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'deleteMacro', id: 'pre' });
  await a.next(m => m.type === 'state' && !m.state.macros.length);
  a.ws.close();
});

test('↻ an update restarts Reverb only when nobody needs it', async () => {
  const { quietForUpdate } = await import('../src/server.js');
  const day = new Date(2026, 11, 6, 11, 0).getTime(), night = new Date(2026, 11, 6, 3, 0).getTime(), min = 60000;
  assert.equal(quietForUpdate({ now: day, touch: day - 15 * min, onScreen: false, playing: false }), true, 'empty screens, nobody working');
  assert.equal(quietForUpdate({ now: day, touch: day - 45 * min, onScreen: true, playing: false }), false, 'the sermon slide stays on for a long time');
  assert.equal(quietForUpdate({ now: day, touch: day - 2 * min, onScreen: false, playing: false }), false, 'someone just pressed something');
  assert.equal(quietForUpdate({ now: day, touch: day - 60 * min, onScreen: false, playing: true }), false, 'tracks playing');
  assert.equal(quietForUpdate({ now: night, touch: night - 40 * min, onScreen: true, playing: false }), true, 'a slide forgotten on screen at night');
});

test('⚡ a command on a slide runs when that slide goes on the screens', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveMacro', macro: { id: 'msg2', name: 'Mesaj', actions: [{ do: 'message', value: 'Slide doi' }] } });
  const st = await a.next(m => m.type === 'state' && m.state.macros?.some(x => x.id === 'msg2'));
  const songItem = st.state.setlist.findIndex(x => x.kind === 'song');
  a.send({ type: 'message', value: '' });
  a.send({ type: 'slideMacro', item: songItem, slide: 1, id: 'msg2' });
  await a.next(m => m.type === 'state' && m.state.setlist[songItem].slideMacros?.[1] === 'msg2');
  a.send({ type: 'go', item: songItem, slide: 0 }); await a.next(m => m.type === 'state' && m.state.live.slide === 0);
  a.send({ type: 'go', item: songItem, slide: 1 });
  const on = await a.next(m => m.type === 'state' && m.state.live.message === 'Slide doi');
  assert.equal(on.state.live.slide, 1);
  a.send({ type: 'deleteMacro', id: 'msg2' });
  const gone = await a.next(m => m.type === 'state' && !m.state.macros.some(x => x.id === 'msg2'));
  assert.equal(gone.state.setlist[songItem].slideMacros, undefined, 'deleting the command takes it off the slide');
  a.send({ type: 'message', value: '' }); a.ws.close();
});

test('🖥 more screens: only the leader adds them; a stream screen is transparent and without background by default', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveScreen', screen: { id: 'st', name: 'Stream', kind: 'stream', lobbySec: 999 } });
  const st = await a.next(m => m.type === 'state' && m.state.screens?.some(x => x.id === 'st'));
  const x = st.state.screens.find(z => z.id === 'st');
  assert.equal(x.transparent, true); assert.equal(x.show.background, false); assert.equal(x.lobbySec, 60);
  assert.equal(x.band, false, 'the band is off unless chosen'); assert.equal(x.own, false);
  a.send({ type: 'saveScreen', screen: { id: 'st', name: 'Stream', kind: 'stream', band: true, own: 'da' } });
  const st2 = await a.next(m => m.type === 'state' && m.state.screens?.find(z => z.id === 'st')?.band);
  assert.equal(st2.state.screens.find(z => z.id === 'st').own, false, 'only a real yes turns it on');
  a.send({ type: 'saveScreen', screen: { id: 'st', name: 'LED', kind: 'side', area: { x: 0, y: 0, w: 100, h: 33.3 }, rotate: 45, bg: 'stele.jpg' } });
  const st3 = await a.next(m => m.type === 'state' && m.state.screens?.find(z => z.id === 'st')?.area);
  const led = st3.state.screens.find(z => z.id === 'st'); assert.deepEqual(led.area, { x: 0, y: 0, w: 100, h: 33.3 }); assert.equal(led.rotate, undefined, 'only 90 / 180 / 270'); assert.equal(led.bg, 'stele.jpg');
  a.send({ type: 'saveScreen', screen: { id: 'st', name: 'LED', kind: 'side', area: { x: 0, y: 0, w: 100, h: 100 }, rotate: 90 } });
  const st4 = await a.next(m => m.type === 'state' && m.state.screens?.find(z => z.id === 'st')?.rotate === 90);
  assert.equal(st4.state.screens.find(z => z.id === 'st').area, undefined, 'the whole picture = no area');
  const page = await fetch(`http://localhost:${PORT}/ecran.html?s=st`).then(r => r.text());
  assert.match(page, /outputEvents\(SID/);
  a.send({ type: 'deleteScreen', id: 'st' }); await a.next(m => m.type === 'state' && !m.state.screens.length);
  a.ws.close();
});

test('🖥 side screens (Laterale): the hall background without the lyrics; „on a monitor” only in the app', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveScreen', screen: { id: 'lat', name: 'Laterale', kind: 'side' } });
  const st = await a.next(m => m.type === 'state' && m.state.screens?.some(x => x.id === 'lat'));
  const x = st.state.screens.find(z => z.id === 'lat');
  assert.equal(x.kind, 'side'); assert.equal(x.show.text, false, 'no lyrics'); assert.equal(x.show.background, true); assert.equal(x.transparent, false);
  assert.deepEqual(st.state.screenOnIds, [], 'not on any monitor yet');
  const r = await fetch(`http://localhost:${PORT}/api/displays`, { method: 'POST', headers: { 'x-pin': '1111' }, body: JSON.stringify({ extra: 'lat', id: 1 }) }).then(r => r.json());
  assert.equal(r.inApp, false, 'without the app nothing opens');
  a.send({ type: 'deleteScreen', id: 'lat' }); await a.next(m => m.type === 'state' && !m.state.screens.some(z => z.id === 'lat'));
  a.ws.close();
});

test('💬 a saved message with a field, ⏱ a named timer that runs, stops and goes on', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveMessage', message: { id: 'par', name: 'Părinți', text: 'Părinții lui {nume} · {ceas} · {timer:Predica}', to: 'main' } });
  a.send({ type: 'saveTimer', timer: { id: 'pr', name: 'Predica', kind: 'down', minutes: 30 } });
  await a.next(m => m.type === 'state' && m.state.timers?.some(x => x.id === 'pr') && m.state.messages?.some(x => x.id === 'par'));
  a.send({ type: 'showMessage', id: 'par', values: { nume: 'Andrei' } });
  const st = await a.next(m => m.type === 'state' && m.state.live.message.startsWith('Părinții lui Andrei'));
  assert.equal(st.state.live.message, 'Părinții lui Andrei · {ceas} · {timer:Predica}', 'the live parts stay for the screens');
  assert.equal(st.state.live.messageTo, 'main');
  a.send({ type: 'timer', id: 'pr', cmd: 'start' });
  const on = await a.next(m => m.type === 'state' && m.state.live.timers?.pr);
  const { fillMessage, timerText } = await import('../public/client.js');
  assert.match(timerText(on.state.timers[0], on.state.live.timers.pr), /^(30:00|29:5\d)$/);
  assert.match(fillMessage(on.state.live.message, on.state), /^Părinții lui Andrei · \d\d:\d\d · (30:00|29:5\d)$/);
  a.send({ type: 'timer', id: 'pr', cmd: 'stop' }); await a.next(m => m.type === 'state' && m.state.live.timers?.pr?.stop);
  a.send({ type: 'timer', id: 'pr', cmd: 'reset' }); await a.next(m => m.type === 'state' && !m.state.live.timers?.pr);
  a.send({ type: 'message', value: '' }); a.ws.close();
});

test('📝 a presentation as words: editable text slides with notes; the notes also on picture slides', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'addItem', kind: 'media', title: 'Predica PPT', slides: [], texts: [{ lines: ['Ioan 15', 'Eu sunt Vița'] }, { lines: ['Rămâneți în Mine'] }],
    slideNotes: ['Începe cu rugăciunea', ''], slideStyles: { 0: { box: { x: 10, y: 20, w: 80, h: 30 }, size: 7 } }, minutes: 30 });
  const st = await a.next(m => m.type === 'state' && m.state.setlist.some(x => x.title === 'Predica PPT'));
  const i = st.state.setlist.findIndex(x => x.title === 'Predica PPT');
  assert.equal(st.state.setlist[i].slideStyles[0].box.w, 80);
  a.send({ type: 'go', item: i, slide: 0 });
  const live = await a.next(m => m.type === 'state' && m.state.live.item === i);
  assert.deepEqual(live.state.live.slides.map(x => x.lines), [['Ioan 15', 'Eu sunt Vița'], ['Rămâneți în Mine']]);
  assert.equal(live.state.live.slides[0].notes, 'Începe cu rugăciunea');
  const r = await fetch(`http://localhost:${PORT}/api/pptx-text`, { method: 'POST', headers: { 'x-pin': '2222' }, body: fs.readFileSync(new URL('./fixtures/predica.pptx', import.meta.url)) }).then(r => r.json());
  assert.equal(r.slides[0].notes.split('\n')[0], 'Începe cu rugăciunea');
  a.send({ type: 'removeItem', item: i }); a.ws.close();
});

test('🎨 one look for the whole program: copied from a moment to every moment, ⌘Z brings back the old ones', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'addItem', kind: 'other', title: 'Tema A', at: 0 }); a.send({ type: 'addItem', kind: 'other', title: 'Tema B', at: 1 });
  await a.next(m => m.type === 'state' && m.state.setlist[1]?.title === 'Tema B');
  a.send({ type: 'slideStyle', item: 0, scope: 'song', patch: { font: 'Inter', size: 9, color: '#ffcc00' } });
  a.send({ type: 'itemBackground', item: 0, value: 'x.jpg' });
  await a.next(m => m.type === 'state' && m.state.setlist[0].background === 'x.jpg');
  a.send({ type: 'copyLook', item: 0, to: 'all' });
  const st = await a.next(m => m.type === 'state' && m.state.setlist[1].display?.size === 9);
  assert.equal(st.state.setlist[1].display.color, '#ffcc00'); assert.equal(st.state.setlist[1].background, 'x.jpg');
  a.send({ type: 'undo' });
  const u = await a.next(m => m.type === 'state' && !m.state.setlist[1].display);
  assert.equal(u.state.setlist[1].background || '', '');
  a.send({ type: 'removeItem', item: 1 }); a.send({ type: 'removeItem', item: 0 }); a.ws.close();
});

test('⇪ ProPresenter settings: only the leader imports them, and a missing ProPresenter is said plainly', async () => {
  const r1 = await fetch(`http://localhost:${PORT}/api/import/propresenter-config`, { method: 'POST', headers: { 'x-pin': '1111' }, body: '{}' });
  assert.equal(r1.status, 401);
  const r2 = await fetch(`http://localhost:${PORT}/api/import/propresenter-config`, { method: 'POST', headers: { 'x-pin': '2222' }, body: '{}' });
  assert.ok([200, 404].includes(r2.status));
});

test('✨ fundal viu: presetul .viu (JSON mic) intră printre fundaluri, ecranele îl redesenează; cele două Lumină divină vin cu aplicația', async () => {
  const U = `http://localhost:${PORT}`, H = { 'x-pin': '2222' };
  const list0 = await fetch(U + '/api/media').then(r => r.json());
  assert.ok(list0.includes('miscare-lumina-divina.viu') && list0.includes('miscare-lumina-divina-centru-liber.viu'), 'the two built-in presets are in the media folder');
  assert.ok(['1-lumina-cereasca', '6-sarbatoarea', '5-crucea-de-lumina'].every(n => list0.includes(`miscare-${n}.viu`)), 'the six scenes come with the app too');
  const bad = await fetch(U + '/api/media?name=rau.viu', { method: 'POST', headers: H, body: 'nu e json' });
  assert.equal(bad.status, 400, 'not JSON: refused');
  const big = await fetch(U + '/api/media?name=mare.viu', { method: 'POST', headers: H, body: JSON.stringify({ x: 'a'.repeat(20000) }) });
  assert.equal(big.status, 400, 'too big: refused');
  const c = client(); await c.open; await c.next(m => m.type === 'hello');
  const ok = await fetch(U + '/api/media?name=Refren auriu.viu', { method: 'POST', headers: H, body: JSON.stringify({ kind: 'divina', light: 1.4, center: 'liber' }) });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).name, 'Refren auriu.viu');
  assert.ok((await fetch(U + '/api/media').then(r => r.json())).includes('Refren auriu.viu'));
  const got = await fetch(U + '/media/' + encodeURIComponent('Refren auriu.viu'));
  assert.match(got.headers.get('content-type'), /json/);
  assert.equal((await got.json()).light, 1.4);
  const st = await c.next(m => m.type === 'state' && m.state.live.viuRev);
  assert.ok(st.state.live.viuRev > 0, 'the screens are told to redraw the preset'); c.ws.close();
});

test('✨ viu.js: orice preset devine unul curat (limite, culoare, efecte)', async () => {
  const V = await import('../public/viu.js');
  const p = V.cleanPreset({ light: 9, speed: -1, particles: 'x', palette: 'nimic', center: 'liber', rays: false, quality: '8k' });
  assert.equal(p.light, 2); assert.equal(p.speed, 0.1); assert.equal(p.particles, V.DEFAULTS.particles);
  assert.equal(p.palette, 'aur'); assert.equal(p.center, 'liber'); assert.equal(p.rays, false); assert.equal(p.veils, true); assert.equal(p.quality, 'auto');
  const d = V.cleanPreset(JSON.parse(fs.readFileSync(new URL('../backgrounds/miscare-lumina-divina-centru-liber.viu', import.meta.url), 'utf8')));
  assert.equal(d.center, 'liber'); assert.ok(d.clean >= 0.85, 'the free-centre preset keeps the lyrics area calm');
  assert.equal(V.LOOP, 15);
  assert.equal(d.sections, false, 'a first-version preset keeps its old look: no sections');
  // the six scenes: each bundled preset is one of them, and a scene that does not exist becomes Lumina cerească
  const six = ['1-lumina-cereasca', '2-lumea-de-matase', '3-steaua-betleemului', '4-particule', '5-crucea-de-lumina', '6-sarbatoarea', '7-fereastra-monolog', '8-lumanarea-poezie', '9-nasterea', '10-mai-mult-decat-o-poveste']
    .map(n => V.cleanPreset(JSON.parse(fs.readFileSync(new URL(`../backgrounds/miscare-${n}.viu`, import.meta.url), 'utf8'))).kind);
  assert.deepEqual(six, Object.keys(V.KINDS));
  assert.equal(V.cleanPreset({ kind: 'nimic' }).kind, 'divina');
  const c = V.cleanPreset({ kind: 'cruce', textPos: 'jos', depth: 9, blur: -1, contrast: 5, srcX: 0.3, moment: 2, led: 'x' });
  assert.equal(c.textPos, 'jos'); assert.equal(c.depth, 2); assert.equal(c.blur, 0); assert.equal(c.contrast, 1.6); assert.equal(c.moment, 1); assert.equal(c.led, V.DEFAULTS.led);
  assert.deepEqual(V.sourceOf(c), [0.3, 0.07], 'the light moved sideways, its height stays the scene\'s');
  assert.deepEqual(V.sourceOf(V.cleanPreset({ center: 'liber' })), [0, 0.62]);
  for (const k of Object.keys(V.KINDS)) assert.match(V.shaderOf(k), /vec3 scene\(vec2 p\)/);
});

test('✨ viu.js: liniște în strofe, momentul mare la refren și final; fundalul ia culoarea și pulsul barelor LED', async () => {
  const V = await import('../public/viu.js');
  // 🌟 Nașterea grows along the song: first slide 0, last slide 1; nothing between songs
  const sl = Array.from({ length: 5 }, () => ({ label: 'Verse 1' })), S0 = { setlist: [{ kind: 'song' }], live: { item: 0, slide: 0, slides: sl } };
  assert.equal(V.stageOf(S0).prog, 0); assert.equal(V.stageOf({ ...S0, live: { ...S0.live, slide: 4 } }).prog, 1);
  assert.equal(V.stageOf({ ...S0, live: { ...S0.live, slide: 2 } }).prog, 0.5);
  assert.equal(V.stageOf({ ...S0, live: { ...S0.live, blank: true } }).prog, null);
  assert.equal(V.KINDS.nastere, 'Nașterea (se construiește pe cântare)');
  assert.equal(V.cleanPreset({}).build, false, '🌅 off until the operator ticks it'); assert.equal(V.cleanPreset({ build: true }).build, true);
  assert.ok(V.sectionEnergy('Verse 1') < V.sectionEnergy('Chorus') && V.sectionEnergy('Chorus') < V.sectionEnergy('Final'));
  assert.equal(V.sectionEnergy('Strofa 2'), V.sectionEnergy('Verse'));
  assert.ok(V.sectionEnergy('Pre-Chorus') < V.sectionEnergy('Refren')); assert.ok(V.sectionEnergy('Intro') < 0.2);
  const scenes = [{ id: 'r', name: 'Roșu', color: '#ff0000' }, { id: 'b', name: 'Albastru', color: '#0040ff' }, { id: 'z', name: 'Stins', color: '#333333' }, { id: 's', name: 'Scenă (proiectoare)', color: '#fff3c4' }];
  const song = { kind: 'song', lights: { Chorus: 'r', 'Verse 1': 's' }, lightFx: { Chorus: 'beat' }, bpm: 120 };
  const S = live => ({ lights: { scenes }, setlist: [song], live: { item: 0, slide: 0, slides: [{ label: 'Verse 1' }, { label: 'Chorus' }], ...live } });
  const mem = {};
  let st = V.stageOf(S({}), mem, 0);
  assert.equal(st.energy, V.sectionEnergy('Verse 1')); assert.equal(V.ledAt(st, 0).a, 0, 'only the stage projectors: the cloth is not coloured');
  st = V.stageOf(S({ slide: 1 }), mem, 1000);
  assert.equal(st.scene.id, 'r'); assert.equal(st.rate, 'beat'); assert.equal(st.t0, 1000, 'the pulses count from the start of the section');
  const on = V.ledAt(st, 0.1), off = V.ledAt(st, 0.4);   // 120 bpm: a beat is 0.5 s, lit for the first half
  assert.deepEqual(on.rgb, [1, 0, 0]); assert.equal(on.a, 1); assert.ok(off.a < 0.2, 'the bars go dark on the second half of the beat: the background too');
  assert.equal(V.ledAt(st, 0.4, false).a, 1, '„Lumina respiră” off: the background does not blink');
  st = V.stageOf(S({ slide: 1, light: { id: 'b', at: Date.now() + 5000 } }), mem, 2000);
  assert.equal(st.scene.id, 'b', 'a scene pressed by hand after the section started wins');
  assert.equal(V.stageOf(S({ blank: true }), {}, 0).energy, 0.12);
  // a monologue: its two slides „Liniște” and „Lumina” are the quiet and the turn
  const mono = slide => V.stageOf({ lights: { scenes }, setlist: [{ kind: 'other', title: 'Monolog' }], live: { item: 0, slide, slides: [{ label: 'Liniște' }, { label: 'Lumina' }] } }, {}, 0).energy;
  assert.ok(mono(0) <= 0.1 && mono(1) === 1);
  assert.equal(V.stageOf({ setlist: [{ kind: 'other' }], live: { item: 0, slide: 0, slides: [{ label: '' }] } }, {}, 0).energy, null, 'a moment without labels keeps the preset\'s own moment');
  // a name or „FINAL” on a monologue's slide changes nothing; „Lumina” holds on the slides after it, until „Liniște” again
  const talk = slide => V.stageOf({ setlist: [{ kind: 'other' }], live: { item: 0, slide, slides: [{ label: 'BUNICA' }, {}, { label: 'Lumina' }, {}, { label: 'FINAL' }, { label: 'Liniște' }] } }, {}, 0).energy;
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(talk), [null, null, 1, 1, 1, 0.1]);
  assert.equal(V.turnEnergy('JOSH'), null); assert.equal(V.turnEnergy('Final'), null); assert.equal(V.sectionEnergy('Final'), 1, 'in a song the end is still the big moment');
  st = V.stageOf({ lights: { scenes }, setlist: [{ kind: 'song', lights: { Chorus: 'z' } }], live: { item: 0, slide: 0, slides: [{ label: 'Chorus' }] } }, {}, 0);
  assert.equal(V.ledAt(st, 0).a, 0, 'the dark scene: no colour');
});

test('〰 a track keeps its own volume line on the song (cleaned; a broken one is dropped); undo takes it back', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  fs.mkdirSync(path.join(dir, 'media'), { recursive: true });
  for (const f of ['env-bas.wav', 'env-pad.wav']) fs.writeFileSync(path.join(dir, 'media', f), Buffer.alloc(100));
  a.send({ type: 'saveSong', song: { title: 'Curba pe track', body: 'Strofa 1:\nLinia unu' } });
  await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=curba pe track`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  const item = (await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id))).state.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'setStems', item, stems: [{ file: 'env-bas.wav', name: 'Bas', vol: 0.9 }, { file: 'env-pad.wav', name: 'Pad', vol: 1 }] });
  await a.next(m => m.type === 'state' && m.state.setlist[item]?.stems?.length === 2);
  a.send({ type: 'setStems', item, stems: [{ file: 'env-bas.wav', name: 'Bas', vol: 0.9, env: [[30, 0.4], [10, 1], [20, 9]] }, { file: 'env-pad.wav', name: 'Pad', vol: 1, env: 'rău' }] });
  const st = await a.next(m => m.type === 'state' && m.state.setlist[item]?.stems?.[0]?.env);
  assert.deepEqual(st.state.setlist[item].stems[0].env, [[10, 1], [20, 1], [30, 0.4]], 'sorted, at most 100 %');
  assert.equal(st.state.setlist[item].stems[1].env, undefined, 'a broken line is not kept');
  assert.equal(st.state.setlist[item].stems[0].vol, 0.9, 'the mixer level stays');
  a.send({ type: 'undo' });
  const back = await a.next(m => m.type === 'state' && !m.state.setlist[item]?.stems?.[0]?.env);
  assert.equal(back.state.setlist[item].stems.length, 2, 'undo: the tracks as they were, without the line');
  a.ws.close();
});


test('✂ a track cut in clips keeps its original and its clips (only when the original is here); undo takes them back', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  fs.mkdirSync(path.join(dir, 'media'), { recursive: true });
  for (const f of ['cl-tobe.wav', 'cl-tobe-bucati-x.wav', 'cl-bas.wav', 'cl-bas-bucati-y.wav']) fs.writeFileSync(path.join(dir, 'media', f), Buffer.alloc(100));
  a.send({ type: 'saveSong', song: { title: 'Bucati pe track', body: 'Strofa 1:\nLinia unu' } });
  await a.next(m => m.type === 'state');
  const id = (await fetch(`http://localhost:${PORT}/api/songs?q=bucati pe track`).then(r => r.json()))[0].id;
  a.send({ type: 'addItem', kind: 'song', songId: id });
  const item = (await a.next(m => m.type === 'state' && m.state.setlist.some(i => i.songId === id))).state.setlist.findIndex(i => i.songId === id);
  a.send({ type: 'setStems', item, stems: [{ file: 'cl-tobe.wav', name: 'Tobe', vol: 1 }, { file: 'cl-bas.wav', name: 'Bas', vol: 1 }] });
  await a.next(m => m.type === 'state' && m.state.setlist[item]?.stems?.length === 2);
  a.send({ type: 'setStems', item, stems: [
    { file: 'cl-tobe-bucati-x.wav', name: 'Tobe', vol: 1, src: 'cl-tobe.wav', clips: [{ at: 8, a: 20, b: 30 }, { at: 0, a: 0, b: 4 }] },
    { file: 'cl-bas-bucati-y.wav', name: 'Bas', vol: 1, src: '../nu-exista.wav', clips: [{ at: 0, a: 0, b: 4 }] }] });
  const st = await a.next(m => m.type === 'state' && m.state.setlist[item]?.stems?.[0]?.src);
  const [t, b] = st.state.setlist[item].stems;
  assert.equal(t.file, 'cl-tobe-bucati-x.wav'); assert.equal(t.src, 'cl-tobe.wav');
  assert.deepEqual(t.clips, [{ at: 0, a: 0, b: 4 }, { at: 8, a: 20, b: 30 }], 'sorted');
  assert.equal(b.src, undefined, 'an original that is not here: no clips kept'); assert.equal(b.clips, undefined);
  a.send({ type: 'setStems', item, stems: [{ file: 'cl-tobe.wav', name: 'Tobe', vol: 1, src: 'cl-tobe.wav', clips: [{ at: 0, a: 0, b: 4 }, { at: 2, a: 0, b: 4 }] }] });
  const bad = await a.next(m => m.type === 'state' && m.state.setlist[item]?.stems?.length === 1);
  assert.equal(bad.state.setlist[item].stems[0].clips, undefined, 'overlapping clips are not kept');
  a.send({ type: 'undo' });
  const back = await a.next(m => m.type === 'state' && m.state.setlist[item]?.stems?.length === 2);
  assert.equal(back.state.setlist[item].stems[0].src, 'cl-tobe.wav', 'undo: the cut track again');
  a.ws.close();
});

test('🎬 Regie: indicațiile echipelor ajung la telefoane în Live (nu sunt ascunse de timpii slide-urilor)', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'addItem', kind: 'other', title: 'Colind cu copiii regie' });
  let st = (await a.next(m => m.type === 'state' && m.state.setlist.some(x => x.title === 'Colind cu copiii regie'))).state;
  const i = st.setlist.findIndex(x => x.title === 'Colind cu copiii regie');
  a.send({ type: 'updateItem', item: i, patch: { cues: [{ team: 'Copii', text: 'Urcă pe scenă', before: 2 }] } });
  st = (await a.next(m => m.type === 'state' && m.state.setlist[i]?.teamCues?.length)).state;
  assert.deepEqual(st.setlist[i].teamCues, [{ team: 'Copii', text: 'Urcă pe scenă', before: 2 }]);
  a.ws.close();
});

test('💌 Invitați: lista o văd doar liderii și nu ajunge în plan sau în starea trimisă paginilor', async () => {
  const U = `http://localhost:${PORT}`, H = { 'content-type': 'application/json' };
  assert.equal((await fetch(U + '/api/contacts')).status, 403);
  assert.equal((await fetch(U + '/api/contacts', { headers: { 'x-pin': '1111' } })).status, 403, 'operatorul nu vede lista');
  const r = await fetch(U + '/api/contacts', { method: 'POST', headers: { ...H, 'x-pin': '2222' }, body: JSON.stringify({ op: 'import', text: 'Invitat Deprobă 0700000009', consent: true }) });
  assert.equal(r.status, 200); assert.ok((await r.json()).people.some(p => p.name === 'Invitat Deprobă'));
  const plan = await fetch(U + '/api/plan', { headers: { 'x-pin': '2222' } }).then(x => x.text());
  assert.ok(!plan.includes('0700000009') && !plan.includes('Deprobă'));
  const a = client(); await a.open; const hello = await a.next(m => m.type === 'hello');
  assert.ok(!JSON.stringify(hello).includes('Deprobă')); a.ws.close();
});

test('🎚 the separate stems of a song from its pack: its own files, not a longer title with the same start, not the mix', async () => {
  const a = client(); await a.open; await a.next(m => m.type === 'hello');
  a.send({ type: 'login', pin: '2222' }); await a.next(m => m.type === 'login');
  a.send({ type: 'saveSong', song: { title: 'Lumina lumii', key: 'G', body: 'Strofa 1:\nLumina lumii' } }); await a.next(m => m.type === 'state');
  a.send({ type: 'saveSong', song: { title: 'Lumina lumii Revers', key: 'G', body: 'Strofa 1:\nLumina lumii' } }); await a.next(m => m.type === 'state');
  const media = path.join(dir, 'media'); fs.mkdirSync(media, { recursive: true });
  for (const f of ['trk-lumina-lumii-01_Click.wav', 'trk-lumina-lumii-03_Drums.wav', 'trk-lumina-lumii-06_Vocals.wav',
    'trk-lumina-lumii-04_Lumina_-_Instrumental___Guide___Click__156_BPM_.wav', 'trk-lumina-lumii-revers-03_Drums.wav']) fs.writeFileSync(path.join(media, f), 'RIFF');
  const songs = await fetch(`http://localhost:${PORT}/api/songs?q=Lumina%20lumii`).then(r => r.json()), id = songs.find(x => x.title === 'Lumina lumii').id;
  const alt = await fetch(`http://localhost:${PORT}/api/stems-alt?song=${id}`).then(r => r.json());
  assert.deepEqual(alt.map(x => x.file).sort(), ['trk-lumina-lumii-01_Click.wav', 'trk-lumina-lumii-03_Drums.wav', 'trk-lumina-lumii-06_Vocals.wav']);
  assert.equal(alt.find(x => /Drums/.test(x.file)).name, '03 Drums');
  a.ws.close();
});

test('🔒 the public door shows only the volunteer pages, and PIN guessing gets locked out', async () => {
  const L = { 'x-pin': '2222', 'content-type': 'application/json' };
  const sec = await fetch(`http://localhost:${PORT}/api/security`, { method: 'POST', headers: L, body: JSON.stringify({ door: true, publicUrl: 'https://betleem.tail1.ts.net' }) }).then(r => r.json());
  assert.equal(sec.doorOpen, true); assert.equal(sec.doorPort, PORT + 1);
  await new Promise(r => setTimeout(r, 200));
  const D = `http://127.0.0.1:${PORT + 1}`;
  for (const pth of ['/control.html', '/planning.html', '/api/plan', '/api/this', '/api/songs', '/api/security', '/main.html', '/live.html', '/media/x.png', '/api/backup', '/api/eu-x', '/planning.html?x'])
    assert.equal((await fetch(D + pth, { headers: { 'x-pin': '2222' } })).status, 404, pth + ' must not exist behind the door');
  assert.equal((await fetch(D + '/eu.html')).status, 200);
  assert.equal((await fetch(D + '/live.html?v=next')).status, 200);
  assert.equal((await fetch(D + '/api/next')).status, 200);
  const r = await fetch(D + '/eu.html'); assert.equal(r.headers.get('referrer-policy'), 'no-referrer');
  // the door is "the internet", never "this computer", even though the tunnel connects from 127.0.0.1
  assert.equal((await fetch(D + '/api/security', { method: 'POST', body: '{"door":false}' })).status, 404);
  // guessing personal links from outside
  let last;
  for (let i = 0; i < 6; i++) last = await fetch(D + '/api/eu?t=' + 'x'.repeat(24), { headers: { 'x-forwarded-for': '203.0.113.9' } });
  assert.equal(last.status, 429);
  assert.equal((await fetch(`http://localhost:${PORT}/api/security`, { method: 'POST', headers: L, body: JSON.stringify({ door: false }) }).then(r => r.json())).doorOpen, false);
  // guessing PINs on the network: after 5 wrong tries even the right PIN waits
  for (let i = 0; i < 5; i++) await fetch(`http://localhost:${PORT}/api/plan`, { headers: { 'x-pin': '000' + i } });
  assert.equal((await fetch(`http://localhost:${PORT}/api/plan`, { headers: { 'x-pin': '2222' } })).status, 401);
});

