// 🚦 The publish gate (7 Dec 2026): before an update is signed, every page a volunteer opens is started in a real
// browser with no screen, on a hub with a small invented program, and must start without one JavaScript error.
// The unit tests check the server; this checks that control / planning / hall / stage / phones still open.
//   node tools/smoke/pages.mjs            → exit 0 = every page fine, 1 = a page broke (the errors are printed)
// Needs Playwright (npx playwright install chromium). Without it: a warning and exit 2 (the publish script decides).
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import net from 'node:net';

const HUB = path.resolve(import.meta.dirname, '../../apps/local-hub');
let chromium;
try { ({ chromium } = await import('playwright')); } catch {
  try { ({ chromium } = await import(path.join(process.env.NODE_TOOLS || '/opt/node-tools/node_modules', 'playwright/index.mjs'))); } catch {}
}
if (!chromium) { console.log('⚠ Playwright lipsește: nu pot porni paginile (npx playwright install chromium).'); process.exit(2); }

const port = await new Promise(r => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-smoke-'));
const env = { ...process.env, DATA_DIR: data, PORT: String(port), PIN: '1234', LEADER_PIN: '9999', TRUST_LOCALHOST: '1',
  UPDATES: '0', REVERB_SYNC: '0', DISCOVERY: '0', SEND_SERVER: '0' };
const hub = spawn(process.execPath, ['src/server.js'], { cwd: HUB, env, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; hub.stdout.on('data', d => log += d); hub.stderr.on('data', d => log += d);
const base = `http://127.0.0.1:${port}`;
for (let i = 0; i < 100; i++) { try { if ((await fetch(base + '/api/state')).status < 500) break; } catch {} await new Promise(r => setTimeout(r, 150)); }

// a small invented program (no real lyrics): two songs with chords, a reading, a sermon
const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json()).catch(() => ({}));
const a = await post('/api/songs', { title: 'Probă unu', body: 'Verse 1:\n[G]Prima linie de [C]probă\n[D]A doua linie [G]aici\n\nChorus:\n[C]Refren de [G]probă\n[D]Se termină [G]aici' });
const b = await post('/api/songs', { title: 'Probă doi', body: 'Verse 1:\n[Am]Altă cântare [F]scurtă\n[C]Doar pentru [G]test' });
const { default: WebSocket } = await import(path.join(HUB, 'node_modules/ws/wrapper.mjs'));
const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`); await new Promise(r => ws.on('open', r));
for (const s of [a, b]) if (s.id) ws.send(JSON.stringify({ type: 'addItem', kind: 'song', songId: s.id, title: s.title }));
await new Promise(r => setTimeout(r, 600)); ws.close();

const PAGES = ['control.html', 'planning.html', 'main.html', 'stage.html', 'live.html', 'm.html', 'eu.html', 'print.html', 'send.html', 'descarca.html']
  .filter(f => fs.existsSync(path.join(HUB, 'public', f)));
// what is not a fault of the page: the test machine has no internet, no sound card, no AI
const NOISE = /net::ERR_|Failed to load resource|ERR_INTERNET|ERR_NAME|AudioContext|NotAllowedError|getUserMedia|ollama|11434|favicon|the server responded with a status of 4\d\d/i;
const browser = await chromium.launch();
const bad = [];
for (const page of PAGES) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(), errs = [];
  await p.addInitScript(() => { try { localStorage.setItem('rv.tour.desktop', '1'); localStorage.setItem('rv.tour.phone', '1'); } catch {} });
  p.on('pageerror', e => errs.push('eroare: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !NOISE.test(m.text())) errs.push('consolă: ' + m.text().slice(0, 300)); });
  try { await p.goto(`${base}/${page}`, { waitUntil: 'load', timeout: 20000 }); await p.waitForTimeout(page === 'control.html' ? 3500 : 1800); }
  catch (e) { errs.push('nu se deschide: ' + e.message.split('\n')[0]); }
  if (page === 'control.html') {                               // the doors and the three zones open too
    for (const z of ['md', 'lumini', 'asistent']) {
      try { await p.evaluate(z => { const d = document.querySelector(`.door[data-mod="${z}"]`); d && d.click(); }, z); await p.waitForTimeout(900); } catch {}
    }
  }
  console.log((errs.length ? '✗ ' : '✓ ') + page + (errs.length ? '\n   ' + [...new Set(errs)].slice(0, 6).join('\n   ') : ''));
  if (errs.length) bad.push(page);
  await ctx.close();
}
await browser.close(); hub.kill(); fs.rmSync(data, { recursive: true, force: true });
if (/Error:|TypeError|ReferenceError/.test(log) && !/EADDRINUSE/.test(log)) console.log('⚠ serverul a scris erori:\n' + log.split('\n').filter(l => /Error/.test(l)).slice(0, 5).join('\n'));
console.log(bad.length ? `\n🚦 ${bad.length} pagini cu erori: NU se publică.` : `\n🚦 Toate cele ${PAGES.length} pagini pornesc fără erori.`);
process.exit(bad.length ? 1 : 0);
