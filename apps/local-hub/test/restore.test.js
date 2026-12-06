import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import { freePort } from './free-port.js';
const PORT = await freePort();   // never a fixed port: two test runs at once must not meet

test('🛟 after a crash Reverb comes back on the same moment, slide, background and message', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bnc-r-'));
  fs.writeFileSync(path.join(dir, 'library.json'), JSON.stringify({ songs: [], setlist: [{ id: 'a', kind: 'other', title: 'Bun venit', minutes: 5 }, { id: 'b', kind: 'sermon', title: 'Predica', minutes: 30 }] }));
  fs.writeFileSync(path.join(dir, 'live-now.json'), JSON.stringify({ at: Date.now() - 60000, itemId: 'b', slide: 0, background: 'apus.jpg', message: 'Părinții lui Andrei', messageTo: 'main' }));
  const hub = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, DATA_DIR: dir, PORT: `${PORT}`, PIN: '1', LEADER_PIN: '2' }, stdio: 'ignore' });
  try {
    let st = null;
    for (let k = 0; k < 100 && !st; k++) {
      await new Promise(r => setTimeout(r, 150));
      st = await new Promise(r => { const ws = new WebSocket(`ws://localhost:${PORT}/ws`); ws.on('error', () => r(null)); ws.on('message', d => { const m = JSON.parse(d); if (m.state) { r(m.state); ws.close(); } }); });
    }
    assert.ok(st, 'the hub started');
    assert.equal(st.live.item, 1); assert.equal(st.live.background, 'apus.jpg'); assert.equal(st.live.message, 'Părinții lui Andrei');
  } finally { hub.kill(); }
});
