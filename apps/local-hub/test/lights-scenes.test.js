import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { colorToAttrs, cleanScene, cleanGroup, sceneValues, scenePreview } from '../src/lights/scenes.js';
import { createLights } from '../src/lights/index.js';

function fakeTime() {
  let t = 1000; const q = [];
  return { now: () => t, timers: { setTimeout: (fn, ms) => { const h = { fn, at: t + ms }; q.push(h); return h; }, clearTimeout: h => { const i = q.indexOf(h); if (i >= 0) q.splice(i, 1); } },
    go(ms) { const end = t + ms; for (;;) { q.sort((a, b) => a.at - b.at); const h = q[0]; if (!h || h.at > end) break; q.shift(); t = h.at; h.fn(); } t = end; } };
}
const near = (a, b) => Math.abs(a - b) < 0.01;
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-scene-'));

test('🎨 a colour becomes each light\'s own channels (RGB, RGBW, RGBWW, CMY, dimmer)', () => {
  assert.deepEqual(colorToAttrs('#ff8000', new Set(['red', 'green', 'blue'])), { red: 1, green: 128 / 255, blue: 0 });
  const w = colorToAttrs('#ffffff', new Set(['red', 'green', 'blue', 'white']));
  assert.deepEqual(w, { white: 1, red: 0, green: 0, blue: 0 }, 'white goes on the W channel');
  const warm = colorToAttrs('#ffd8a8', new Set(['red', 'green', 'blue', 'warm', 'cool']));
  assert.ok(warm.warm > warm.cool, 'a warm white uses the warm LEDs more');
  assert.deepEqual(colorToAttrs('#ff0000', new Set(['intensity', 'cyan', 'magenta', 'yellow'])), { cyan: 0, magenta: 1, yellow: 1 });
  assert.deepEqual(colorToAttrs('#ff0000', new Set(['intensity'])), {}, 'a plain dimmer has no colour');
});

test('🎬 scenes are cleaned; later rows win; overlapping groups; lights not in the patch are skipped', () => {
  const sc = cleanScene({ name: '', fadeIn: 999, items: [{ group: 'all', intensity: 0.4, color: '#FFFFFF' }, { fixture: 'b', intensity: 2, color: 'red' }, { nothing: 1 }] });
  assert.equal(sc.name, 'Scenă'); assert.equal(sc.fadeIn, 60); assert.equal(sc.items.length, 2);
  assert.equal(sc.items[0].color, '#ffffff'); assert.equal(sc.items[1].intensity, 1); assert.equal(sc.items[1].color, '');
  const groups = [cleanGroup({ id: 'all', fixtures: ['a', 'b', 'gone', 'a'] }), cleanGroup({ id: 'front', fixtures: ['b'] })];
  assert.deepEqual(groups[0].fixtures, ['a', 'b', 'gone']);
  const attrs = { a: new Set(['intensity', 'red', 'green', 'blue']), b: new Set(['intensity', 'red', 'green', 'blue']) };
  const v = sceneValues({ items: [{ group: 'all', intensity: 0.4, color: '#ffffff' }, { group: 'front', intensity: 1, color: '' }] }, groups, id => attrs[id] || null);
  assert.deepEqual(Object.keys(v).sort(), ['a', 'b']);
  assert.equal(v.a.intensity, 0.4); assert.equal(v.b.intensity, 1, 'the later row wins');
  assert.equal(v.b.red, 1, 'a row without colour keeps the colour from before');
  assert.deepEqual(scenePreview({ items: [{ fixture: 'a', intensity: 0.5, color: '#0000ff' }] }, groups), { a: { intensity: 0.5, color: '#0000ff' } });
});

test('🎬 hub: a scene goes on with its fade, back to automat, a group fader wins over the scene until released', () => {
  const ft = fakeTime(), L = createLights({ dataDir: tmp(), timers: ft.timers, now: ft.now });
  L.handle({ type: 'dmxFixture', fixture: { id: 'a', name: 'A', profile: 'generic-drgbw', universe: 1, address: 1 } }, 'leader');
  L.handle({ type: 'dmxFixture', fixture: { id: 'b', name: 'B', profile: 'generic-dimmer', universe: 1, address: 10 } }, 'leader');
  L.handle({ type: 'dmxGroup', group: { id: 'g', name: 'Față', fixtures: ['a', 'b'] } }, 'leader');
  assert.equal(L.handle({ type: 'dmxGroup', group: { name: 'x' } }, 'operator').ok, false, 'groups are for leaders');
  const r = L.handle({ type: 'dmxScene', scene: { id: 's1', name: 'Închinare', fadeIn: 2, fadeOut: 2, items: [{ group: 'g', intensity: 1, color: '#0000ff' }] } }, 'operator');
  assert.equal(r.id, 's1');
  assert.equal(L.handle({ type: 'dmxGo', id: 's1' }, 'viewer').ok, false);
  L.handle({ type: 'dmxGo', id: 's1' }, 'operator');
  ft.go(1000); let u = L.engine.frame().get(1);
  assert.equal(u[0], 128, 'half way through the 2 s fade'); assert.equal(u[3], 128, 'the colour fades together with the dimmer');
  ft.go(1000); u = L.engine.frame().get(1); assert.deepEqual([u[0], u[3], u[9]], [255, 255, 255]);
  L.handle({ type: 'dmxGroupLevel', id: 'g', value: 0.2 }, 'operator');
  assert.equal(L.engine.frame().get(1)[9], 51, 'the fader by hand wins over the scene');
  assert.deepEqual(L.snapshot().manual, { g: 0.2 });
  L.handle({ type: 'dmxIdentify', id: 'b' }, 'operator'); ft.go(5000);
  assert.equal(L.engine.frame().get(1)[9], 51, 'after Identifică the hand fader is still there');
  L.handle({ type: 'dmxGroupLevel', id: 'g', value: null }, 'operator');
  assert.equal(L.engine.frame().get(1)[9], 255);
  L.handle({ type: 'dmxGo', id: '' }, 'operator'); ft.go(2000);
  assert.equal(L.engine.frame().get(1)[0], 0, 'automat (empty for now): dark');
  assert.equal(L.snapshot().active, '');
  L.close();
});

test('🎬 hub: the active scene comes back after a restart (no fade); deleting it lets go; undo brings it back', () => {
  const dir = tmp(), ft = fakeTime();
  let L = createLights({ dataDir: dir, timers: ft.timers, now: ft.now });
  L.handle({ type: 'dmxFixture', fixture: { id: 'a', name: 'A', profile: 'generic-dimmer', universe: 1, address: 1 } }, 'leader');
  L.handle({ type: 'dmxScene', scene: { id: 's', name: 'Predică', items: [{ fixture: 'a', intensity: 0.5 }] } }, 'operator');
  L.handle({ type: 'dmxScene', scene: { id: 't', name: 'Stins', items: [] } }, 'operator');
  L.handle({ type: 'dmxGo', id: 's', fade: 0 }, 'operator'); ft.go(300); L.close();
  L = createLights({ dataDir: dir, timers: ft.timers, now: ft.now });
  assert.equal(L.snapshot().active, 's'); assert.equal(L.engine.frame().get(1)[0], 128, 'back at once');
  L.handle({ type: 'dmxSceneMove', id: 't', to: 0 }, 'operator'); assert.deepEqual(L.snapshot().scenes.map(s => s.id), ['t', 's']);
  const s = L.snapshot().scenes.find(x => x.id === 's');
  L.handle({ type: 'dmxSceneDelete', id: 's' }, 'operator'); assert.equal(L.snapshot().active, '');
  L.handle({ type: 'dmxScene', scene: s }, 'operator'); assert.ok(L.snapshot().scenes.some(x => x.id === 's'));
  assert.equal(L.handle({ type: 'dmxGo', id: 'nu-exista' }, 'operator').ok, false);
  L.close();
});

test('🎚 hub: while a fader moves only the values go out; when it is let go every page is told', () => {
  const ft = fakeTime(), L = createLights({ dataDir: tmp(), timers: ft.timers, now: ft.now });
  L.handle({ type: 'dmxFixture', fixture: { id: 'a', name: 'A', profile: 'generic-dimmer', universe: 1, address: 1 } }, 'leader');
  L.handle({ type: 'dmxGroup', group: { id: 'g', name: 'G', fixtures: ['a'] } }, 'leader');
  assert.equal(L.handle({ type: 'dmxGroupLevel', id: 'g', value: 0.3, live: true }, 'operator').changed, false);
  assert.equal(L.engine.frame().get(1)[0], 77, 'the light follows at once');
  assert.equal(L.handle({ type: 'dmxGroupLevel', id: 'g', value: 0.4 }, 'operator').changed, true);
  assert.equal(L.handle({ type: 'dmxMaster', value: 0.5, live: true }, 'operator').changed, false);
  assert.equal(L.handle({ type: 'dmxMaster', value: 0.5 }, 'operator').changed, true);
  assert.equal(L.handle({ type: 'dmxRelease' }, 'operator').changed, true);
  assert.deepEqual(L.snapshot().manual, {});
  L.close();
});
