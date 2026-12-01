import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLights } from '../src/lights/index.js';

function fakeTime() {
  let t = 1000; const q = [];
  return { now: () => t, timers: { setTimeout: (fn, ms) => { const h = { fn, at: t + ms }; q.push(h); return h; }, clearTimeout: h => { const i = q.indexOf(h); if (i >= 0) q.splice(i, 1); } },
    go(ms) { const end = t + ms; for (;;) { q.sort((a, b) => a.at - b.at); const h = q[0]; if (!h || h.at > end) break; q.shift(); t = h.at; h.fn(); } t = end; } };
}
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-lumini-'));
const watcher = () => { const got = []; return { got, readyState: 1, send: s => got.push(JSON.parse(s)) }; };

test('💡 hub: off by default, roles, fixtures get the first free address, saved in lights.json and read back', () => {
  const dir = tmp(), ft = fakeTime();
  let L = createLights({ dataDir: dir, timers: ft.timers, now: ft.now });
  assert.equal(L.snapshot().on, false);
  assert.equal(L.handle({ type: 'dmxFixture', fixture: { profile: 'generic-rgbw' } }, 'operator').ok, false, 'the installation is for leaders');
  assert.equal(L.handle({ type: 'dmxBlackout', on: true }, 'viewer').ok, false);
  assert.equal(L.handle({ type: 'nothing' }, 'leader'), null);
  L.handle({ type: 'dmxFixture', fixture: { name: 'Bară 1', profile: 'generic-rgbw' } }, 'leader');
  L.handle({ type: 'dmxFixture', fixture: { name: 'Bară 2', profile: 'generic-rgbw' } }, 'leader');
  L.handle({ type: 'dmxFixture', fixture: { name: 'Fără profil', profile: 'nu-exista' } }, 'leader');
  const s = L.snapshot();
  assert.deepEqual(s.fixtures.map(f => [f.name, f.universe, f.address, f.channels]), [['Bară 1', 1, 1, 4], ['Bară 2', 1, 5, 4]]);
  L.handle({ type: 'dmxOutput', output: { kind: 'sim' } }, 'leader');
  L.handle({ type: 'dmxEnable', on: true }, 'leader');
  ft.go(500);
  L.close();
  const saved = JSON.parse(fs.readFileSync(path.join(dir, 'lights.json'), 'utf8'));
  assert.equal(saved.fixtures.length, 2); assert.equal(saved.on, true); assert.match(saved.cid, /^[0-9a-f]{32}$/);
  L = createLights({ dataDir: dir, timers: ft.timers, now: ft.now });
  assert.equal(L.snapshot().fixtures[1].address, 5); assert.equal(L.snapshot().running, true, 'after a restart it goes on by itself');
  L.close();
});

test('💡 hub: an overlap is shown as an error and the lights keep the last good patch', () => {
  const ft = fakeTime(), L = createLights({ dataDir: tmp(), timers: ft.timers, now: ft.now });
  L.handle({ type: 'dmxFixture', fixture: { id: 'a', name: 'A', profile: 'generic-dimmer', universe: 1, address: 1 } }, 'leader');
  L.handle({ type: 'dmxFixture', fixture: { id: 'b', name: 'B', profile: 'generic-rgb', universe: 1, address: 2 } }, 'leader');
  L.handle({ type: 'dmxFixture', fixture: { id: 'b', address: 1 } }, 'leader');
  const s = L.snapshot();
  assert.equal(s.errors.length, 1); assert.match(s.errors[0].msg, /B: se suprapune cu „A”/);
  assert.equal(L.engine.state().fixtures, 2, 'the engine still has the good patch (B at 2)');
  L.close();
});

test('💡 hub: Blackout, Master, test de canal and Identifică reach the map watchers; Identifică lets go by itself', () => {
  const ft = fakeTime(), L = createLights({ dataDir: tmp(), timers: ft.timers, now: ft.now }), w = watcher();
  L.handle({ type: 'dmxFixture', fixture: { id: 'd', name: 'D', profile: 'generic-dimmer', universe: 1, address: 10 } }, 'leader');
  L.handle({ type: 'dmxWatch', on: true }, 'viewer', w);
  L.handle({ type: 'dmxChannel', universe: 2, channel: 7, value: 200 }, 'operator'); ft.go(300);
  let f = w.got.at(-1); assert.equal(f.type, 'dmxFrame'); assert.equal(f.frames[2][6], 200); assert.equal(f.engine.raw, 1);
  assert.equal(L.handle({ type: 'dmxChannel', universe: 1, channel: 999, value: 1 }, 'operator').ok, false);
  L.handle({ type: 'dmxIdentify', id: 'd' }, 'operator'); ft.go(250);
  assert.equal(w.got.at(-1).frames[1][9], 255, 'blinks: on');
  ft.go(350); assert.equal(w.got.at(-1).frames[1][9], 0, 'blinks: off');
  ft.go(5000); assert.equal(L.engine.state().layers.manual, 0, 'released after the blinks');
  L.handle({ type: 'dmxBlackout', on: true }, 'operator'); ft.go(300);
  f = w.got.at(-1); assert.equal(f.frames[2]?.[6] ?? 0, 0, 'Blackout wins over the channel test too');
  assert.equal(L.snapshot().blackout, true);
  L.handle({ type: 'dmxBlackout' }, 'operator'); L.handle({ type: 'dmxChannelsOff' }, 'operator'); ft.go(300);
  assert.equal(w.got.at(-1).engine.raw, 0);
  L.handle({ type: 'dmxMaster', value: 0.5 }, 'operator'); assert.equal(L.snapshot().master, 0.5);
  L.handle({ type: 'dmxWatch', on: false }, 'viewer', w); const n = w.got.length;
  L.handle({ type: 'dmxMaster', value: 1 }, 'operator'); ft.go(500); assert.equal(w.got.length, n, 'no more frames after closing the map');
  L.close();
});

test('💡 hub: a deleted light comes back with undo (same id, same place)', () => {
  const ft = fakeTime(), L = createLights({ dataDir: tmp(), timers: ft.timers, now: ft.now });
  L.handle({ type: 'dmxFixture', fixture: { id: 'x', name: 'X', profile: 'generic-rgb', universe: 3, address: 100, limit: { intensity: 80 } } }, 'leader');
  const f = L.snapshot().fixtures[0];
  L.handle({ type: 'dmxFixtureDelete', id: 'x' }, 'leader'); assert.equal(L.snapshot().fixtures.length, 0);
  L.handle({ type: 'dmxFixture', fixture: f }, 'leader');
  const g = L.snapshot().fixtures[0];
  assert.deepEqual([g.id, g.universe, g.address, g.limit.intensity], ['x', 3, 100, 80]);
  L.handle({ type: 'dmxFixture', fixture: { id: 'x', limit: null } }, 'leader'); assert.equal(L.snapshot().fixtures[0].limit, undefined);
  L.close();
});
