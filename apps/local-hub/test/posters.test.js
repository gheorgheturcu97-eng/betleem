// 🖼 The small picture of a video background (2026.12.5.10). The slide list, Fundaluri and the inspector show one small
// JPEG per film, kept by the hub, instead of opening the film once per slide and per tile (which ran the control window
// out of memory with 4K backgrounds). This checks the hub's side: /api/poster. The page's side is in public/control.html
// (posterOf: one film open at a time) and is covered by pages-syntax.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { freePort } from './free-port.js';
const PORT = await freePort();   // never a fixed port: two test runs at once must not meet

test('🖼 the hub keeps one small JPEG per film, keyed by the file; only a JPEG, only with the PIN, only for files in media/', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bnc-poster-'));
  fs.mkdirSync(path.join(dir, 'media')); fs.writeFileSync(path.join(dir, 'media', 'film.mp4'), Buffer.alloc(1000));
  fs.writeFileSync(path.join(dir, 'library.json'), JSON.stringify({ songs: [], setlist: [] }));
  const hub = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, DATA_DIR: dir, PORT: `${PORT}`, PIN: '1', LEADER_PIN: '2', DISCOVERY: '0', REVERB_SYNC: '0' }, stdio: 'ignore' });
  const U = `http://localhost:${PORT}/api/poster?f=film.mp4`;
  const jpeg = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]), Buffer.alloc(400, 7)]);
  try {
    let r = null; for (let k = 0; k < 100 && !r; k++) { await new Promise(ok => setTimeout(ok, 150)); r = await fetch(U).catch(() => null); }
    assert.equal(r.status, 204, 'none yet: the page makes it (no error line in the console)');
    assert.equal((await fetch(U, { method: 'PUT', body: jpeg })).status, 401, 'writing needs the PIN');
    assert.equal((await fetch(U, { method: 'PUT', body: Buffer.alloc(500, 1), headers: { 'x-pin': '1' } })).status, 400, 'only a JPEG');
    assert.equal((await fetch(U, { method: 'PUT', body: jpeg.subarray(0, 50), headers: { 'x-pin': '1' } })).status, 400, 'not an empty one');
    assert.equal((await fetch(U, { method: 'PUT', body: jpeg, headers: { 'x-pin': '1' } })).status, 200);
    const back = await fetch(U);
    assert.equal(back.status, 200); assert.equal(back.headers.get('content-type'), 'image/jpeg');
    assert.deepEqual(Buffer.from(await back.arrayBuffer()), jpeg);
    assert.equal(fs.readdirSync(path.join(dir, 'cache', 'posters')).length, 1, 'kept in Documents/Betleem/cache/posters');
    fs.writeFileSync(path.join(dir, 'media', 'film.mp4'), Buffer.alloc(2000));
    assert.equal((await fetch(U)).status, 204, 'a changed film: the old picture is not used');
    assert.equal((await fetch(`http://localhost:${PORT}/api/poster?f=../library.json`)).status, 404, 'only files in media/');
    assert.equal((await fetch(`http://localhost:${PORT}/api/poster?f=nu-exista.mp4`)).status, 404);
  } finally { hub.kill(); }
});
