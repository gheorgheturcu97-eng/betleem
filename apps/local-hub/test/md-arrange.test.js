// MD&TRACK etapa 4 (2026-12-02): a loop on a section on the audio clock; waveform peaks cached on the hub's disk.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { StemCore } from '../public/stem-worklet.js';
import { freePort } from './free-port.js';
const PORT = await freePort();   // never a fixed port: two test runs at once must not meet

const SR = 48000, N = 128;
test('🔁 a section loops: at its end the song goes back to its start, crossfaded, and says so', () => {
  const ramp = Float32Array.from({ length: SR * 10 }, (_, i) => i / (SR * 10));   // the value tells where we are in the song
  const k = new StemCore(SR); k.load([[ramp]]); k.loop = { a: SR * 2, b: SR * 3 }; k.seek(SR * 2.5); k.playing = true;
  const out = new Float32Array(SR * 2);
  for (let i = 0; i < out.length; i += N) { const o = [[new Float32Array(N), new Float32Array(N)]]; k.render(o, N); out.set(o[0][0], i); }
  const looped = k.events.filter(e => e.t === 'looped');
  assert.equal(looped.length, 2, 'from 2.5 s, two seconds: looped at 3 s and again a second later');
  assert.ok(Math.max(...out) <= 0.3 + 1e-3, 'never past the end of the section (3 s)');
  assert.ok(out.slice(SR * 0.6).some(v => Math.abs(v - 0.2) < 0.002), 'back at the start (2 s)');
  assert.ok(k.pos >= SR * 2 && k.pos <= SR * 3, 'still inside the section');
  k.loop = null; for (let i = 0; i < SR * 2; i += N) k.render([[new Float32Array(N), new Float32Array(N)]], N);
  assert.ok(k.pos > SR * 3, 'loop off: the song goes on');
});

test('〰 the hub keeps waveform peaks on disk, keyed by the file (a changed file has none)', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bnc-pk-'));
  fs.mkdirSync(path.join(dir, 'media')); fs.writeFileSync(path.join(dir, 'media', 'bas.wav'), Buffer.alloc(1000));
  fs.writeFileSync(path.join(dir, 'library.json'), JSON.stringify({ songs: [], setlist: [] }));
  const hub = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, DATA_DIR: dir, PORT: `${PORT}`, PIN: '1', LEADER_PIN: '2' }, stdio: 'ignore' });
  const U = `http://localhost:${PORT}/api/peaks?f=bas.wav`;
  try {
    let r = null; for (let k = 0; k < 100 && !r; k++) { await new Promise(ok => setTimeout(ok, 150)); r = await fetch(U).catch(() => null); }
    assert.equal(r.status, 404, 'nothing cached yet');
    const pk = Float32Array.from([0.1, 0.5, 0.25]);
    assert.equal((await fetch(U, { method: 'PUT', body: pk.buffer })).status, 401, 'writing needs the PIN');
    assert.equal((await fetch(U, { method: 'PUT', body: Buffer.from('abc'), headers: { 'x-pin': '1' } })).status, 400, 'only Float32 numbers');
    assert.equal((await fetch(U, { method: 'PUT', body: pk.buffer, headers: { 'x-pin': '1' } })).status, 200);
    const back = new Float32Array(await (await fetch(U)).arrayBuffer());
    assert.deepEqual([...back], [...pk]);
    fs.writeFileSync(path.join(dir, 'media', 'bas.wav'), Buffer.alloc(2000));
    assert.equal((await fetch(U)).status, 404, 'a changed file: the old peaks are not used');
    assert.equal((await fetch(`http://localhost:${PORT}/api/peaks?f=../library.json`)).status, 404, 'only files in media/');
    // 🩺 etapa 13: the check's report kept in rapoarte/
    const R = `http://localhost:${PORT}/api/md-report`;
    assert.equal((await fetch(R, { method: 'POST', body: '{}' })).status, 401, 'saving needs the PIN');
    assert.equal((await fetch(R, { method: 'POST', body: '[1]', headers: { 'x-pin': '1' } })).status, 400);
    const sv = await (await fetch(R, { method: 'POST', body: JSON.stringify({ minutes: 121, glitch: { glitches: 0 } }), headers: { 'x-pin': '1' } })).json();
    assert.match(sv.file, /^rapoarte\/md-verificare-.*\.json$/);
    assert.ok(fs.existsSync(path.join(dir, sv.file)));
    const ls = await (await fetch(R)).json(); assert.equal(ls.reports[0].minutes, 121);
  } finally { hub.kill(); }
});
