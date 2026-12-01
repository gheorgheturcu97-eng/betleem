import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cleanAction, cleanMacro, toCommands, runMacro } from '../src/macros.js';
import { cleanScene } from '../src/lights/scenes.js';
import { createLights } from '../src/lights/index.js';

test('⚡ DMX steps in a command: Blackout (on / off / toggle), automat on / off; a DMX scene goes through „💡 Lumini”', () => {
  assert.deepEqual(cleanAction({ do: 'dmxbo', on: 'toggle' }), { do: 'dmxbo', on: 'toggle' });
  assert.deepEqual(cleanAction({ do: 'dmxbo', on: 'false' }), { do: 'dmxbo', on: false });
  assert.deepEqual(cleanAction({ do: 'dmxauto' }), { do: 'dmxauto', on: true });
  assert.deepEqual(toCommands({ do: 'dmxbo', on: 'toggle' }), [{ type: 'dmxBlackout' }]);
  assert.deepEqual(toCommands({ do: 'dmxbo', on: true }), [{ type: 'dmxBlackout', on: true }]);
  assert.deepEqual(toCommands({ do: 'dmxauto', on: false }), [{ type: 'dmxAuto', on: false }]);
  assert.deepEqual(toCommands({ do: 'light', id: '@dmx-auto' }), [{ type: 'lightScene', id: '@dmx-auto' }]);
  assert.equal(cleanMacro({ actions: [{ do: 'dmxbo', on: true }, { do: 'dmxauto', on: false }] }).actions.length, 2);
});

test('🎹 a scene keeps its MIDI note (Ableton); bad notes are cleaned; the hub finds the scene by its note', () => {
  assert.deepEqual(cleanScene({ midi: { type: 'note', ch: 99, n: 300 } }).midi, { type: 'note', ch: 16, n: 127 });
  assert.equal(cleanScene({ midi: { type: 'pc', ch: 1, n: 1 } }).midi, undefined);
  const L = createLights({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-mac-')) });
  L.handle({ type: 'dmxScene', scene: { id: 'refren', name: 'Refren', midi: { type: 'note', ch: 2, n: 60 } } }, 'operator');
  assert.equal(L.midiScene('note', 2, 60), 'refren');
  assert.equal(L.midiScene('note', 1, 60), '');
  assert.equal(L.isScene('refren'), true); assert.equal(L.isScene('midi-scene'), false); assert.equal(L.isScene(''), false);
  L.close();
});

test('⚡ a command with DMX steps runs through the same rules as the buttons (as operator)', async () => {
  const L = createLights({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-mac-')) });
  L.handle({ type: 'dmxFixture', fixture: { id: 'a', name: 'A', profile: 'generic-dimmer', universe: 1, address: 1 } }, 'leader');
  L.handle({ type: 'dmxScene', scene: { id: 'plin', name: 'Plin', fadeIn: 0, fadeOut: 0, items: [{ fixture: 'a', intensity: 1 }] } }, 'operator');
  // the hub's lightScene: a DMX scene goes to the light engine (what server.js does)
  const run = c => {
    if (c.type === 'lightScene') { const r = L.handle({ type: 'dmxGo', id: c.id === '@dmx-auto' ? '' : c.id }, 'operator'); return r.ok ? '' : r.error; }
    const r = L.handle(c, 'operator'); return r && !r.ok ? r.error : '';
  };
  const mac = cleanMacro({ name: 'Colind 1', actions: [{ do: 'dmxauto', on: false }, { do: 'light', id: 'plin' }, { do: 'dmxbo', on: false }] });
  const out = await runMacro(mac, { run, macros: [mac], context: () => ({}) });
  assert.deepEqual(out, ['dmxAuto', 'lightScene', 'dmxBlackout']);
  assert.equal(L.snapshot().active, 'plin'); assert.equal(L.snapshot().autoOn, false);
  assert.equal(L.engine.frame().get(1)[0], 255);
  await runMacro(cleanMacro({ actions: [{ do: 'dmxbo', on: 'toggle' }, { do: 'light', id: '@dmx-auto' }] }), { run, macros: [], context: () => ({}) });
  assert.equal(L.snapshot().blackout, true); assert.equal(L.snapshot().active, '');
  L.close();
});
