import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readMessages, readTimers, readMacros, readPlaylists, messageText, readConfig, readMediaPlaylists, findMediaFile, readMediaConfig } from '../src/ppconfig.js';

// a tiny Protocol Buffers writer, only for these tests (the files ProPresenter writes have the same shape)
const vint = n => { const b = []; do { let x = n % 128; n = Math.floor(n / 128); if (n) x |= 128; b.push(x); } while (n); return Buffer.from(b); };
const L = (n, v) => { const b = Buffer.isBuffer(v) ? v : Buffer.from(String(v), 'utf8'); return Buffer.concat([vint(n * 8 + 2), vint(b.length), b]); };
const V = (n, v) => Buffer.concat([vint(n * 8), vint(v)]);
const D = (n, v) => { const b = Buffer.alloc(8); b.writeDoubleLE(v); return Buffer.concat([vint(n * 8 + 1), b]); };
const F = (n, v) => { const b = Buffer.alloc(4); b.writeFloatLE(v); return Buffer.concat([vint(n * 8 + 5), b]); };
const M = (...p) => Buffer.concat(p);
const id = name => M(L(2, name));

const messages = M(L(1, 'app'), L(2, M(L(2, 'Părinți'), L(10, 'Părinții lui {Nume} · {Predica}'), L(11, M(L(2, L(1, 'Nume')))), L(11, M(L(3, L(1, 'Predica')))))));
const timers = M(L(3, M(L(2, 'Predica'), L(10, L(1, D(1, 1800))))), L(3, M(L(2, 'Început'), L(10, L(2, M(D(1, 10 * 3600 + 30 * 60), V(2, 0)))))), L(3, M(L(2, 'Cronometru'), L(10, L(3, Buffer.alloc(0))))));
const macros = M(L(2, M(L(1, L(1, 'u1')), L(2, 'Rugăciune'), L(3, M(F(1, 1), F(2, 0.5), F(3, 0))),
  L(4, M(V(9, 5), L(26, V(2, 2)))), L(4, M(V(9, 3), D(4, 2), L(25, M(V(2, 0), L(4, id('Predica')))))), L(4, M(V(9, 8), L(30, L(1, id('Părinți'))))), L(4, M(V(9, 10))))));
const hdr = L(1, M(L(2, 'Început'), L(3, Buffer.alloc(0))));
const pres = L(1, M(L(2, 'Lumina dimineții'), L(4, L(1, L(1, 'file:///Users/x/Documents/ProPresenter/Libraries/Default/Lumina%20diminetii.pro')))));
const sunday = M(L(2, 'Duminică 6 dec'), L(13, M(hdr, pres)));
const playlists = L(3, M(L(2, 'root'), L(12, L(1, sunday))));

test('⇪ ProPresenter: messages, timers, commands and playlists are read from its own files', () => {
  const m = readMessages(messages);
  assert.equal(m[0].title, 'Părinți'); assert.equal(messageText(m[0]), 'Părinții lui {Nume} · {timer:Predica}');
  const t = readTimers(timers);
  assert.deepEqual(t.map(x => [x.name, x.kind, x.minutes || x.at || '']), [['Predica', 'down', 30], ['Început', 'until', '10:30'], ['Cronometru', 'up', '']]);
  const mc = readMacros(macros)[0];
  assert.equal(mc.name, 'Rugăciune'); assert.equal(mc.color, '#ff8000');
  assert.deepEqual(mc.actions.map(a => a.do), ['clear', 'wait', 'timer', 'smsg']);
  assert.equal(mc.actions[0].what, 'background'); assert.equal(mc.actions[2].ref.name, 'Predica'); assert.equal(mc.skipped, 1);
  const p = readPlaylists(playlists);
  assert.equal(p[0].name, 'Duminică 6 dec'); assert.deepEqual(p[0].items.map(i => i.kind), ['header', 'presentation']);
});

test('⇪ ProPresenter: the files are found in a copy of its folder, even in sub-folders', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-')); fs.mkdirSync(path.join(d, 'Workspaces/ProPresenter-1'), { recursive: true });
  fs.writeFileSync(path.join(d, 'Workspaces/ProPresenter-1/Macros'), macros); fs.writeFileSync(path.join(d, 'Workspaces/ProPresenter-1/Messages'), messages);
  fs.writeFileSync(path.join(d, 'Workspaces/ProPresenter-1/Timers'), timers); fs.mkdirSync(path.join(d, 'Playlists')); fs.writeFileSync(path.join(d, 'Playlists/Library'), playlists);
  // the bins of backgrounds and music next to it (CMG Backgrounds, Motion…) are not programs: never read
  const bin = L(3, M(L(2, 'root'), L(12, L(1, M(L(2, 'CMG Backgrounds'), L(13, M(L(1, M(L(2, 'CMG - Remix 01'), L(5, Buffer.alloc(0)))))))))));
  fs.writeFileSync(path.join(d, 'Playlists/Media'), bin); fs.writeFileSync(path.join(d, 'Playlists/Audio'), bin);
  assert.deepEqual(readPlaylists(bin)[0].items.map(i => i.kind), ['other'], 'a background is not a presentation');
  const c = readConfig([d]);
  assert.deepEqual([c.macros.length, c.messages.length, c.timers.length, c.playlists.length, c.bad], [1, 1, 3, 1, 0]);
});

test('🖼 ProPresenter media bins: each list with its files, found on this computer even when added on another one', () => {
  const item = (name, ...paths) => L(1, M(L(2, name), L(5, L(10, L(20, L(5, M(...paths.map((x, i) => L(i + 1, x)))))))));
  const bin = L(3, M(L(2, 'root'), L(12, M(
    L(1, M(L(2, 'Motion'), L(13, M(item('Val', 'C:\\Users\\Alt PC\\Documents\\ProPresenter\\Media\\Assets\\val.mp4', 'Media/Assets/val.mp4'),
      item('Țărm', 'file:///Users/x/Documents/ProPresenter/Media/Assets/%C8%9A%C4%83rm%201.jpg'), item('Pierdut', 'C:\\Users\\Alt PC\\Documents\\ProPresenter\\Media\\Assets\\pierdut.png'))))),
    L(1, M(L(2, 'Gol'), L(13, Buffer.alloc(0))))))));
  const lists = readMediaPlaylists(bin);
  assert.deepEqual(lists.map(l => [l.name, l.files.length]), [['Motion', 3]]);
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ppm-')); fs.mkdirSync(path.join(d, 'Media/Assets'), { recursive: true }); fs.mkdirSync(path.join(d, 'Playlists'));
  fs.writeFileSync(path.join(d, 'Media/Assets/val.mp4'), 'v'); fs.writeFileSync(path.join(d, 'Media/Assets/Țărm 1.jpg'), 'j'); fs.writeFileSync(path.join(d, 'Playlists/Media'), bin);
  assert.equal(findMediaFile(d, lists[0].files[0]), path.join(d, 'Media/Assets/val.mp4'), 'a Windows path of the old computer: found by its place in ProPresenter');
  assert.equal(path.basename(findMediaFile(d, lists[0].files[1])).normalize('NFC'), 'Țărm 1.jpg');
  assert.equal(findMediaFile(d, lists[0].files[2]), null, 'a file that stayed on the old computer');
  assert.deepEqual(readMediaConfig([d]).map(l => [l.name, l.root]), [['Motion', d]]);
});
