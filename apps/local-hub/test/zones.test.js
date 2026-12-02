import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createZones, cleanZones, lanOrigin, ZONES } from '../src/zones.js';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-zone-'));
const fakeOs = { cpus: () => new Array(8).fill({}), totalmem: () => 16 * 2 ** 30, loadavg: () => [2, 0, 0] };

test('🖥 zone: implicit toate (ca înainte), alegerea se ține minte în zone.json, „poate duce” fără dubluri', () => {
  const dir = tmp();
  let Z = createZones({ dataDir: dir, os: fakeOs });
  assert.deepEqual(Z.state().zones, ZONES.map(z => z.id));
  assert.equal(Z.state().chosen, false);
  assert.deepEqual(Z.state().cap, { ram: 16, cpus: 8, load: 0.25 });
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
  assert.deepEqual(list[1].cap, { ram: 32, cpus: 12 });
  assert.equal(list[2].zonesKnown, false); assert.equal(list[2].zones.length, 4, 'o versiune veche face tot');
  const who = Z.who(list);
  assert.deepEqual(who.plan.has, ['MacBook']); assert.deepEqual(who.proiectie.has, ['Mac mini']);
  assert.deepEqual(who.md, { has: [], can: ['Mac mini'] }, 'nimeni online nu are MD&TRACK; Mac mini poate duce');
  assert.deepEqual(Z.fromBeat({ zones: ['x', 'md'], cap: { ram: 'mult' } }).zones, ['md']);
  assert.deepEqual(Z.beat(), { zones: ['plan'], can: [], cap: { ram: 16, cpus: 8 } });
});

test('🖥 zone: doar paginile din rețeaua bisericii pot schimba zonele', () => {
  for (const o of ['http://localhost:4545', 'http://192.168.1.20:4545', 'http://10.0.0.3:4545', 'http://172.20.1.1', 'http://mac-mini.local:4545']) assert.ok(lanOrigin(o), o);
  for (const o of ['https://exemplu.ro', 'http://172.40.1.1', 'nimic', '']) assert.ok(!lanOrigin(o), o);
});

test('🖥 zone: /api/zones pe hub (citire de oriunde, scriere doar pe acest calculator)', async () => {
  const dir = tmp(), PORT = 4583;
  const hub = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, DATA_DIR: dir, PORT: String(PORT), PIN: '1', LEADER_PIN: '2', TRUST_LOCALHOST: '1', DISCOVERY: '0', REVERB_SYNC: '0', SEND_SERVER: '0' }, stdio: 'ignore' });
  const base = `http://localhost:${PORT}/api/zones`;
  try {
    let d = null;
    for (let k = 0; k < 40 && !d; k++) { await new Promise(r => setTimeout(r, 150)); d = await fetch(base).then(r => r.json()).catch(() => null); }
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
