import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GENERIC } from '../src/lights/fixtures.js';
import { createEngine } from '../src/lights/engine.js';
import { cleanScene } from '../src/lights/scenes.js';
import { createLights } from '../src/lights/index.js';

function fakeTime() {
  let t = 1000; const q = [];
  return { now: () => t, timers: { setTimeout: (fn, ms) => { const h = { fn, at: t + ms }; q.push(h); return h; }, clearTimeout: h => { const i = q.indexOf(h); if (i >= 0) q.splice(i, 1); } },
    go(ms) { const end = t + ms; for (;;) { q.sort((a, b) => a.at - b.at); const h = q[0]; if (!h || h.at > end) break; q.shift(); t = h.at; h.fn(); } t = end; } };
}
const fx = (id, profile, address) => ({ id, name: id, profile, mode: GENERIC.find(p => p.id === profile).modes[0].name, universe: 1, address });
const four = [fx('a', 'generic-dimmer', 1), fx('b', 'generic-dimmer', 2), fx('c', 'generic-dimmer', 3), fx('d', 'generic-dimmer', 4)];

test('〰 chase: the lights come one after another, in the direction asked', () => {
  const ft = fakeTime(), e = createEngine({ now: ft.now, timers: ft.timers });
  e.setPatch(four, GENERIC);
  e.setLayer('scene', { a: { intensity: 1 }, b: { intensity: 1 }, c: { intensity: 1 }, d: { intensity: 1 } });
  e.setEffects([{ type: 'chase', fixtures: ['a', 'b', 'c', 'd'], period: 4, dir: 1, spread: 1 }]);
  const lit = () => { const u = e.frame().get(1); return [...u.slice(0, 4)].map(v => v > 200 ? 1 : 0).join(''); };
  assert.equal(lit(), '1000');
  ft.go(1000); assert.equal(lit(), '0100');
  ft.go(1000); assert.equal(lit(), '0010');
  ft.go(1000); assert.equal(lit(), '0001');
  ft.go(1000); assert.equal(lit(), '1000', 'round and round');
  e.setEffects([{ type: 'chase', fixtures: ['a', 'b', 'c', 'd'], period: 4, dir: -1, spread: 1 }]);
  ft.go(1000); assert.equal(lit(), '0001', 'the other way');
  e.setEffects([]); assert.equal(lit(), '1111', 'stopped: back to the scene');
});

test('〰 pulse breathes (all together), rainbow turns the colours and keeps the dimmer; unknown effects are dropped', () => {
  const ft = fakeTime(), e = createEngine({ now: ft.now, timers: ft.timers });
  e.setPatch([...four.slice(0, 2), fx('rgb', 'generic-drgb', 10)], GENERIC);
  e.setLayer('scene', { a: { intensity: 1 }, b: { intensity: 1 }, rgb: { intensity: 0.5, red: 1 } });
  e.setEffects([{ type: 'pulse', fixtures: ['a', 'b'], period: 2, spread: 0 }, { type: 'rainbow', fixtures: ['rgb'], period: 3, spread: 0 }, { type: 'laser', fixtures: ['a'] }]);
  assert.equal(e.state().effects, 2);
  let u = e.frame().get(1); assert.deepEqual([u[0], u[1]], [0, 0], 'pulse starts dark');
  assert.deepEqual([u[9], u[10], u[11], u[12]], [128, 255, 0, 0], 'rainbow starts at red, dimmer stays 50%');
  ft.go(1000); u = e.frame().get(1); assert.deepEqual([u[0], u[1]], [255, 255], 'full at half the round');
  assert.deepEqual([u[10], u[11], u[12]], [0, 255, 0], 'a third of the way round: green');
});

test('〰 the loop runs fast only while effects move; Blackout still wins', () => {
  const ft = fakeTime(), sent = [], out = { id: 'o', send: (u, b) => sent.push(Uint8Array.from(b)), status: () => ({ ok: true }) };
  const e = createEngine({ now: ft.now, timers: ft.timers, outputs: [out], fps: 40 });
  e.setPatch(four, GENERIC); e.setLayer('scene', { a: { intensity: 1 } }); e.start();
  let n = sent.length; ft.go(1000); assert.ok(sent.length - n <= 2, 'quiet: once a second');
  e.setEffects([{ type: 'pulse', fixtures: ['a'], period: 1 }]);
  n = sent.length; ft.go(1000); assert.ok(sent.length - n >= 39, 'moving: 40 frames a second');
  e.setBlackout(true); ft.go(500); assert.equal(sent.at(-1)[0], 0);
  e.stop();
});

test('〰 hub: a scene with an effect, „Stop efecte” keeps the lights on, the next scene brings effects back', () => {
  const ft = fakeTime(), L = createLights({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-fx-')), timers: ft.timers, now: ft.now });
  for (const f of four) L.handle({ type: 'dmxFixture', fixture: f }, 'leader');
  L.handle({ type: 'dmxGroup', group: { id: 'g', name: 'Toate', fixtures: ['a', 'b', 'c', 'd'] } }, 'leader');
  const sc = cleanScene({ id: 'colind', name: 'Colind', fadeIn: 0, items: [{ group: 'g', intensity: 1, fx: { type: 'chase', period: 4, dir: -1, spread: 1 } }] });
  assert.deepEqual(sc.items[0].fx, { type: 'chase', period: 4, dir: -1, spread: 1 });
  assert.equal(cleanScene({ items: [{ group: 'g', fx: { type: 'fum' } }] }).items[0].fx, undefined);
  L.handle({ type: 'dmxScene', scene: sc }, 'operator');
  L.handle({ type: 'dmxGo', id: 'colind' }, 'operator');
  assert.equal(L.snapshot().effects, 1);
  assert.equal([...L.engine.frame().get(1).slice(0, 4)].filter(v => v > 200).length, 1, 'one at a time');
  L.handle({ type: 'dmxFxStop' }, 'operator');
  assert.equal(L.snapshot().effects, 0); assert.equal(L.snapshot().fxStop, true);
  assert.deepEqual([...L.engine.frame().get(1).slice(0, 4)], [255, 255, 255, 255], 'effects stopped, lights stay on');
  L.handle({ type: 'dmxGo', id: 'colind' }, 'operator');
  assert.equal(L.snapshot().effects, 1, 'a scene pressed again starts its effects');
  L.close();
});
