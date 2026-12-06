import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createZones, cleanZones, lanOrigin, ZONES, pickTargets, cleanIam, mergeConnected } from '../src/zones.js';
import WebSocket from 'ws';
import { freePort } from './free-port.js';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-zone-'));
const fakeOs = { cpus: () => new Array(8).fill({}), totalmem: () => 16 * 2 ** 30, loadavg: () => [2, 0, 0] };

test('🖥 zone: implicit toate (ca înainte), alegerea se ține minte în zone.json, „poate duce” fără dubluri', () => {
  const dir = tmp();
  let Z = createZones({ dataDir: dir, os: fakeOs });
  assert.deepEqual(Z.state().zones, ZONES.map(z => z.id));
  assert.equal(Z.state().chosen, false);
  assert.deepEqual(Z.state().cap, { ram: 16, cpus: 8, load: 0.25, displays: 0 });
  assert.equal(Z.set({ zones: [] }).ok, false, 'cel puțin o zonă');
  assert.equal(Z.set({ zones: ['md', 'nu-exista', 'plan', 'md'], can: ['lumini', 'md'] }).ok, true);
  assert.deepEqual(Z.state().zones, ['plan', 'md'], 'ordinea fixă, fără necunoscute și dubluri');
  assert.deepEqual(Z.state().can, ['lumini'], 'o zonă pe care o are nu e și „poate duce”');
  Z = createZones({ dataDir: dir, os: fakeOs });
  assert.deepEqual(Z.state().zones, ['plan', 'md']); assert.equal(Z.state().chosen, true);
  assert.ok(Z.has('md')); assert.ok(!Z.has('proiectie'));
  assert.deepEqual(cleanZones('md'), []);
});

test('🖥 zone: lista calculatoarelor, online/offline, versiunile vechi fac tot, zonele fără nimeni', () => {
  let t = 1_000_000;
  const Z = createZones({ dataDir: tmp(), os: fakeOs, now: () => t });
  Z.set({ zones: ['plan'] });
  const peers = new Map([
    ['a', { name: 'Mac mini', church: 'Betleem', address: '192.168.1.5', port: 4545, seen: t - 2000, ...Z.fromBeat({ zones: ['proiectie', 'lumini'], can: ['md'], cap: { ram: 32, cpus: 12 } }) }],
    ['b', { name: 'PC vechi', church: 'Betleem', address: '192.168.1.9', port: 4545, seen: t - 60000, ...Z.fromBeat({}) }],
    ['c', { name: 'Uitat', address: '192.168.1.7', port: 4545, seen: t - 2 * 3600e3, ...Z.fromBeat({ zones: ['md'] }) }],
  ]);
  const list = Z.list(peers, { name: 'MacBook', url: 'http://192.168.1.4:4545' });
  assert.deepEqual(list.map(c => [c.name, c.online]), [['MacBook', true], ['Mac mini', true], ['PC vechi', false]], 'cel uitat de o oră dispare');
  assert.equal(list[0].here, true);
  assert.deepEqual(list[1].cap, { ram: 32, cpus: 12, displays: 0 });
  assert.equal(list[2].zonesKnown, false); assert.equal(list[2].zones.length, 4, 'o versiune veche face tot');
  const who = Z.who(list);
  assert.deepEqual(who.plan.has, ['MacBook']); assert.deepEqual(who.proiectie.has, ['Mac mini']);
  assert.deepEqual(who.md, { has: [], can: ['Mac mini'] }, 'nimeni online nu are MD&TRACK; Mac mini poate duce');
  assert.deepEqual(Z.fromBeat({ zones: ['x', 'md'], cap: { ram: 'mult' } }).zones, ['md']);
  assert.deepEqual(Z.beat(), { zones: ['plan'], can: [], cap: { ram: 16, cpus: 8, displays: 0 } });
});

test('🖥 zone: doar paginile din rețeaua bisericii pot schimba zonele', () => {
  for (const o of ['http://localhost:4545', 'http://192.168.1.20:4545', 'http://10.0.0.3:4545', 'http://172.20.1.1', 'http://mac-mini.local:4545']) assert.ok(lanOrigin(o), o);
  for (const o of ['https://exemplu.ro', 'http://172.40.1.1', 'nimic', '']) assert.ok(!lanOrigin(o), o);
});

test('🖥 zone: /api/zones pe hub (citire de oriunde, scriere doar pe acest calculator)', async () => {
  const dir = tmp(), PORT = await freePort();
  const hub = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, DATA_DIR: dir, PORT: String(PORT), PIN: '1', LEADER_PIN: '2', TRUST_LOCALHOST: '1', DISCOVERY: '0', REVERB_SYNC: '0', SEND_SERVER: '0' }, stdio: 'ignore' });
  const base = `http://localhost:${PORT}/api/zones`;
  try {
    let d = null;
    for (let k = 0; k < 100 && !d; k++) { await new Promise(r => setTimeout(r, 150)); d = await fetch(base).then(r => r.json()).catch(() => null); }
    assert.ok(d, 'hub-ul a pornit');
    assert.equal(d.this.chosen, false); assert.equal(d.computers.length, 1); assert.deepEqual(d.who.md.has.length, 1);
    const pre = await fetch(base, { method: 'OPTIONS', headers: { origin: 'http://192.168.1.5:4545' } });
    assert.equal(pre.status, 204); assert.equal(pre.headers.get('access-control-allow-origin'), 'http://192.168.1.5:4545');
    const bad = await fetch(base, { method: 'POST', headers: { origin: 'https://exemplu.ro', 'content-type': 'application/json' }, body: JSON.stringify({ zones: ['md'] }) });
    assert.equal(bad.status, 403, 'un site de pe internet nu schimbă nimic');
    const ok = await fetch(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ zones: ['md', 'lumini'], can: ['plan'] }) }).then(r => r.json());
    assert.equal(ok.ok, true); assert.deepEqual(ok.zones, ['md', 'lumini']);
    d = await fetch(base).then(r => r.json());
    assert.deepEqual(d.who.proiectie.has, []); assert.deepEqual(d.who.plan.can.length, 1);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'zone.json'), 'utf8')), { zones: ['md', 'lumini'], can: ['plan'] });
  } finally { hub.kill(); }
});

test('🖥 Z3: cine face comanda: zona, apoi „poate duce”, apoi aici cu avertisment; paginile vechi ca înainte', () => {
  const pc = (name, zones, can = []) => cleanIam({ computer: name.toLowerCase(), name, zones, can });
  const mb = { ref: 'mb', pc: pc('MacBook', ['md', 'plan']), local: false, ok: true }, mm = { ref: 'mm', pc: pc('Mac mini', ['proiectie', 'lumini'], ['md']), local: true, ok: true };
  const tel = { ref: 'tel', pc: null, local: false, ok: true }, viz = { ref: 'viz', pc: pc('Vizitator', ['md']), local: false, ok: false };
  let r = pickTargets([mb, mm, tel, viz], 'md');
  assert.deepEqual([r.targets, r.how, r.warn], [['mb'], 'zone', ''], 'doar MacBook-ul cu MD&TRACK; nu cine nu are drept de control');
  r = pickTargets([mm, tel], 'md');
  assert.deepEqual([r.targets, r.how], [['mm'], 'can']); assert.match(r.warn, /o preia Mac mini/);
  r = pickTargets([{ ...mm, pc: pc('Mac mini', ['proiectie']) }, { ...tel, local: false }], 'md');
  assert.deepEqual([r.targets, r.how], [['mm'], 'local']); assert.match(r.warn, /Niciun calculator cu MD&TRACK.*aici \(Mac mini\)/);
  r = pickTargets([{ ...tel }, { ref: 'vechi', pc: null, local: true, ok: true }], 'md');
  assert.deepEqual([r.targets, r.how, r.warn], [['tel', 'vechi'], 'all', ''], 'doar pagini vechi: ca înainte, la toate');
  assert.equal(cleanIam({}), null); assert.deepEqual(cleanIam({ computer: 'a b<c>', name: 'X', zones: ['md', 'zz'] }), { id: 'abc', name: 'X', zones: ['md'], can: [] });
  const merged = mergeConnected([{ id: 'h', name: 'Mac mini', here: true, online: true, zones: ['proiectie'], can: [] }], [cleanIam({ computer: 'h', name: 'Mac mini', zones: ['md'] }), { id: 'x', name: 'Laptop', zones: ['plan'], can: [] }]);
  assert.equal(merged.length, 2); assert.deepEqual(merged[0].zones, ['proiectie'], 'zonele de aici vin de la hub, nu de la pagină'); assert.equal(merged[0].joined, true);
  assert.deepEqual(merged[1], { id: 'x', name: 'Laptop', church: '', url: '', online: true, joined: true, zones: ['plan'], can: [], zonesKnown: true, cap: null });
});

test('🖥 Z3: pe hub, comanda MD&TRACK de pe telefon ajunge doar la calculatorul cu zona; fără el, aici cu avertisment', async () => {
  // no fixed sleeps (2026-12-05): on a busy Mac 200 ms were sometimes not enough for the hub to notice a closed page, and the
  // test failed (it stopped two publishes). Each step now waits for what it expects, up to a generous limit; a random port
  // lets two test runs go at once.
  const dir = tmp(), PORT = await freePort();
  const hub = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, DATA_DIR: dir, PORT: String(PORT), PIN: '1', LEADER_PIN: '2', TRUST_LOCALHOST: '1', DISCOVERY: '0', REVERB_SYNC: '0', SEND_SERVER: '0' }, stdio: 'ignore' });
  const open = () => new Promise((ok, bad) => { const ws = new WebSocket(`ws://localhost:${PORT}/ws`); ws.got = []; ws.on('message', d => { const m = JSON.parse(d); if (!m.state) ws.got.push(m); }); ws.on('open', () => ok(ws)); ws.on('error', bad); });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  /** waits until cond() is true (checked every 25 ms), at most `ms`; returns whether it became true */
  const until = async (cond, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await cond()) return true; await wait(25); } return !!(await cond()); };
  const zones = () => fetch(`http://localhost:${PORT}/api/zones`).then(r => r.json(), () => ({ computers: [] }));
  const macbookOn = async () => (await zones()).computers.some(c => c.name === 'MacBook' && c.joined && c.online);
  const mdOf = w => w.got.filter(m => m.type === 'md');
  try {
    assert.ok(await until(() => fetch(`http://localhost:${PORT}/api/zones`).then(r => r.ok, () => false), 15000), 'hub-ul a pornit');
    const md = await open(), plan = await open(), tel = await open();
    md.send(JSON.stringify({ type: 'iam', computer: 'mb', name: 'MacBook', zones: ['md'] }));
    plan.send(JSON.stringify({ type: 'iam', computer: 'mm', name: 'Mac mini', zones: ['proiectie'] }));
    assert.ok(await until(macbookOn), 'în 🖥 apare și calculatorul conectat, fără UDP');
    await until(async () => (await zones()).computers.some(c => c.name === 'Mac mini' && c.joined));
    tel.send(JSON.stringify({ type: 'md', cmd: 'play' }));
    await until(() => mdOf(md).length >= 1); await wait(100);   // (a message the other page should not get: a moment more to show it does not come)
    assert.deepEqual(mdOf(md), [{ type: 'md', cmd: 'play', now: false, to: 'zone' }]);
    assert.equal(mdOf(plan).length, 0, 'calculatorul fără zonă nu primește nimic');
    tel.send(JSON.stringify({ type: 'md', cmd: 'bpm', value: 71.834, reset: true })); tel.send(JSON.stringify({ type: 'md', cmd: 'bpm', value: 9999 }));
    await until(() => md.got.filter(m => m.cmd === 'bpm').length >= 2);
    assert.deepEqual(md.got.filter(m => m.cmd === 'bpm'), [{ type: 'md', cmd: 'bpm', now: false, value: 71.83, reset: true, to: 'zone' }, { type: 'md', cmd: 'bpm', now: false, to: 'zone' }], '♩ tempo-ul de pe telefon trece, cel greșit nu');
    md.close();
    assert.ok(await until(async () => !(await macbookOn())), 'hub-ul vede că pagina MD&TRACK s-a închis');
    tel.send(JSON.stringify({ type: 'md', cmd: 'stop' }));
    await until(() => mdOf(plan).length >= 1 && plan.got.some(m => m.type === 'toast'));
    assert.deepEqual(mdOf(plan), [{ type: 'md', cmd: 'stop', now: false, wake: true }], 'nimeni nu are MD&TRACK: se face aici');
    assert.ok(plan.got.some(m => m.type === 'toast' && /Niciun calculator cu MD&TRACK/.test(m.text)), 'cu avertisment');
    for (const w of [plan, tel]) w.close();
  } finally { hub.kill(); }
});

test('🖥 Z4: propunerea din capacitate (tu decizi): monitoare, RAM, ieșiri audio, AI local', async () => {
  const { suggestZones } = await import('../public/zones.js');
  let g = suggestZones({ ram: 32, cpus: 12, displays: 3, load: 0.1 }, 4);
  assert.deepEqual(g.zones, ['plan', 'proiectie', 'md', 'lumini']); assert.equal(g.ai.ok, true); assert.match(g.say.md.why, /4 ieșiri audio/);
  g = suggestZones({ ram: 8, cpus: 4, displays: 1, load: 0.95 }, 1);
  assert.deepEqual(g.zones, ['plan', 'md', 'lumini'], 'un singur monitor: fără Proiecție'); assert.equal(g.ai.ok, false); assert.equal(g.busy, true);
  g = suggestZones({ ram: 4, displays: 0 }, -1);
  assert.deepEqual(g.zones, ['plan', 'proiectie', 'lumini'], '4 GB: fără MD&TRACK; monitoare necunoscute: Proiecție cu „?”'); assert.equal(g.say.proiectie.unsure, true);
  assert.equal(createZones({ dataDir: tmp(), os: fakeOs, displays: () => 2 }).state().cap.displays, 2);
  assert.deepEqual(createZones({ dataDir: tmp(), os: fakeOs, displays: () => { throw new Error('x'); } }).beat().cap, { ram: 16, cpus: 8, displays: 0 });
});

test('🖥 Z4: „Verifică” AI-ul local la adresa aleasă (răspunde / nu răspunde)', async () => {
  const http = await import('node:http');
  const fake = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ models: [{ name: 'qwen2.5:7b' }] })); });
  await new Promise(r => fake.listen(0, '127.0.0.1', r));
  const AI = fake.address().port, DEAD = await freePort();   // DEAD: a port where nothing answers
  const dir = tmp(), PORT = await freePort();
  const hub = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, DATA_DIR: dir, PORT: String(PORT), PIN: '1', LEADER_PIN: '2', TRUST_LOCALHOST: '1', DISCOVERY: '0', REVERB_SYNC: '0', SEND_SERVER: '0' }, stdio: 'ignore' });
  const base = `http://localhost:${PORT}`;
  try {
    let up = false; for (let k = 0; k < 100 && !up; k++) { await new Promise(r => setTimeout(r, 150)); up = await fetch(base + '/api/zones').then(r => r.ok, () => false); }
    await fetch(base + '/api/ai/settings', { method: 'POST', body: JSON.stringify({ ollamaUrl: `http://127.0.0.1:${AI}` }) });
    assert.deepEqual(await fetch(base + '/api/zones/ollama').then(r => r.json()), { ok: true, url: `http://127.0.0.1:${AI}`, models: ['qwen2.5:7b'] });
    await fetch(base + '/api/ai/settings', { method: 'POST', body: JSON.stringify({ ollamaUrl: `http://127.0.0.1:${DEAD}/` }) });
    assert.deepEqual(await fetch(base + '/api/zones/ollama').then(r => r.json()), { ok: false, url: `http://127.0.0.1:${DEAD}` });
  } finally { hub.kill(); fake.close(); }
});
