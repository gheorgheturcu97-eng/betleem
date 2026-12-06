// ⚡ The Assistant on a real hub: short commands without AI, „Sigur…? (da / nu)”, one person on the team.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { freePort } from './free-port.js';
const PORT = await freePort();   // never a fixed port: two test runs at once must not meet

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bnc-cmd-'));
process.env.DATA_DIR = dir; process.env.PORT = `${PORT}`; process.env.PIN = '1111'; process.env.LEADER_PIN = '2222';
let server, aiHub;
before(async () => { ({ server, aiHub } = await import('../src/server.js')); await new Promise(r => server.listening ? r() : server.once('listening', r)); });
after(() => { server.close(); for (const c of server._wss?.clients ?? []) c.terminate(); });

const H = { 'x-pin': '2222', 'content-type': 'application/json' };
const chat = (content, extra = {}) => fetch(`http://localhost:${PORT}/api/ai/chat`, { method: 'POST', headers: H,
  body: JSON.stringify({ history: [{ role: 'user', content }], ...extra }) }).then(r => r.json());

test('short commands work with no AI at all (Ollama off, no key)', async () => {
  // a dead Ollama address: if the AI were asked, the answer would be an error
  await fetch(`http://localhost:${PORT}/api/ai/settings`, { method: 'POST', headers: H, body: JSON.stringify({ provider: 'ollama', ollamaUrl: 'http://127.0.0.1:9' }) });
  let r = await chat('negru');
  assert.equal(r.quick, true); assert.equal(r.say, 'Negru.');
  assert.equal(aiHub.live().blank, true);
  r = await chat('scoate negrul'); assert.equal(aiHub.live().blank, false);
  r = await chat('pune Ioan 3:16');
  assert.equal(r.quick, true, r.error || r.reply);
  assert.equal(aiHub.live().item, -2, 'the passage is on the screens');
  r = await chat('mesaj: Mașina albă B 12 ABC să fie mutată');
  assert.equal(aiHub.state().screens.message, 'Mașina albă B 12 ABC să fie mutată');
  r = await chat('numărătoare 5 minute'); assert.equal(aiHub.state().screens.countdown, true);
  r = await chat('stinge muzica'); assert.deepEqual(r.actions, ['play_media']);
  r = await chat('fă-mi o listă cu cântări de Crăciun');                 // not short: it goes to the AI, which is off
  assert.ok(r.error, 'the AI was asked (and is off here)');
});

test('a big change asks first; „nu” keeps everything, „da” does it', async () => {
  for (const title of ['Rugăciune', 'Anunțuri']) assert.equal(aiHub.run({ type: 'addItem', kind: 'other', title, minutes: 5 }), null);
  const n = aiHub.state().program.length; assert.ok(n >= 2);
  const r = await chat('golește programul');
  assert.match(r.reply, /Sigur golesc tot programul/); assert.deepEqual(r.confirm, { tool: 'clear_program', args: {} });
  assert.equal(aiHub.state().program.length, n, 'nothing removed yet');
  let a = await chat('nu', { confirm: r.confirm }); assert.match(a.reply, /n-am schimbat nimic/);
  assert.equal(aiHub.state().program.length, n);
  a = await chat('da', { confirm: r.confirm }); assert.match(a.reply, /Gata/);
  assert.equal(aiHub.state().program.length, 0);
});

test('👥 one person at one place: „pune-l pe Andrei la sunet”', async () => {
  const L = (op) => fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: H, body: JSON.stringify(op) }).then(r => r.json());
  let P = await L({ op: 'addService', title: 'Duminică test', date: '2027-04-04T07:00:00.000Z' });
  P = await L({ op: 'saveVolunteer', volunteer: { name: 'Andrei Popescu' } });
  const { runTool } = await import('../src/ai.js');
  const out = runTool(aiHub, 'schedule_person', { person: 'andrei', place: 'sunet', date: '2027-04-04' });
  assert.match(out.ok || out.error, /Andrei Popescu la Sunet/);
  P = await fetch(`http://localhost:${PORT}/api/plan`, { headers: H }).then(r => r.json());
  const s = P.services.find(x => x.title === 'Duminică test'), v = P.volunteers.find(x => x.name === 'Andrei Popescu');
  assert.ok(Object.values(s.assignments).some(a => a.volunteer === v.id));
  assert.match(runTool(aiHub, 'schedule_person', { person: 'Nimeni Altcineva', place: 'sunet' }).error, /Nu găsesc/);
  assert.ok(runTool(aiHub, 'schedule_person', { person: 'andrei', place: 'sunet', date: '2027-04-04', remove: true }).ok);
});

test('📝 Planificare: a Sunday said out loud goes into the open service, without AI (it froze waiting on Ollama)', async () => {
  const L = (op) => fetch(`http://localhost:${PORT}/api/plan`, { method: 'POST', headers: H, body: JSON.stringify(op) }).then(r => r.json());
  let P = await L({ op: 'addService', title: 'Duminică vocea', date: '2027-05-02T07:00:00.000Z' });
  const sid = P.services.find(x => x.title === 'Duminică vocea').id;
  const said = 'Fă structura duminicii: întâi rugăciune, apoi două cântări de laudă, anunțuri, predica și o cântare la final';
  let r = await chat(said, { serviceId: sid });
  assert.equal(r.quick, true, r.error || r.reply); assert.deepEqual(r.actions, ['set_outline']);
  P = await fetch(`http://localhost:${PORT}/api/plan`, { headers: H }).then(x => x.json());
  let s = P.services.find(x => x.id === sid);
  assert.deepEqual(s.items.map(x => x.title), ['Rugăciune', 'Cântare de laudă', 'Cântare de laudă', 'Anunțuri', 'Predica', 'Cântare de încheiere']);
  assert.equal(s.items[1].kind, 'song');
  r = await chat('Fă structura duminicii: rugăciune, predica', { serviceId: sid });            // not empty now: it asks
  assert.match(r.reply, /are deja 6 momente/); assert.equal(r.confirm.tool, 'set_outline');
  r = await chat('da', { serviceId: sid, confirm: r.confirm });
  P = await fetch(`http://localhost:${PORT}/api/plan`, { headers: H }).then(x => x.json());
  assert.deepEqual(P.services.find(x => x.id === sid).items.map(x => x.title), ['Rugăciune', 'Predica']);
});
