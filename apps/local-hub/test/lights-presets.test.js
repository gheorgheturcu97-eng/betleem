import { test } from 'node:test';
import assert from 'node:assert/strict';
import { operator192Scenes, OPERATOR_192 } from '../public/lights-presets.js';

test('📥 the Eurolite DMX Operator buttons: 16 scenes, notes 0–15 in bank/scene order, fixed ids, valid colours', () => {
  const z = operator192Scenes(1);
  assert.equal(z.length, 16);
  assert.deepEqual(z.map(x => x.msgs[0].n), [...Array(16).keys()]);
  assert.deepEqual([z[0].name, z[1].name, z[2].name, z[15].name], ['Scenă (proiectoare)', 'Sala', 'Roșu', 'Stins']);
  assert.deepEqual([z[2].bank, z[2].scene, z[8].bank, z[8].scene], [1, 3, 2, 1], 'Roșu = Bank 1 / 3, Albastru deschis = Bank 2 / 1');
  assert.ok(z.every(x => /^#[0-9a-f]{6}$/.test(x.color) && x.msgs[0].type === 'note' && x.msgs[0].v === 127 && x.fade === 0));
  assert.equal(new Set(z.map(x => x.id)).size, 16);
  assert.equal(new Set(OPERATOR_192.map(x => x[0])).size, 16, 'names are unique');
  assert.equal(operator192Scenes(5)[3].msgs[0].ch, 5);
  assert.equal(operator192Scenes(99)[0].msgs[0].ch, 16, 'channel kept in 1–16');
});

import { colorKey, colorScene, sceneForColor, dominantColor } from '../public/lights-presets.js';

test('🗣 a colour said in any form finds its scene', () => {
  const sc = operator192Scenes(1);
  assert.equal(colorKey('roșie'), 'rosu'); assert.equal(colorKey('Albastră'), 'albastru'); assert.equal(colorKey('mov'), 'violet'); assert.equal(colorKey('masa'), '');
  assert.equal(colorScene('roșie', sc).name, 'Roșu');
  assert.equal(colorScene('albastru deschis', sc).name, 'Albastru deschis');
  assert.equal(colorScene('albastră', sc).name, 'Albastru');
  assert.equal(colorScene('alb cald', sc).name, 'Alb cald');
  assert.equal(colorScene('verde', []), null);
});

test('🎨 the LEDs follow the background: the colour scene of the nearest hue', () => {
  const sc = operator192Scenes(1), name = (hex, b) => sceneForColor(hex, sc, b)?.name ?? null;
  assert.equal(name('#ff7a10'), 'Portocaliu');
  assert.equal(name('#d01020'), 'Roșu');
  assert.equal(name('#1030c0'), 'Albastru');
  assert.equal(name('#20a040'), 'Verde');
  assert.equal(name('#7a30d0'), 'Violet');
  assert.equal(name('#f0f0f0'), 'Alb');
  assert.equal(name('#f3e2c8'), 'Alb cald');
  assert.equal(name('#202020', 0.1), null, 'a dark grey background changes nothing');
  assert.ok(!['Scenă (proiectoare)', 'Sala', 'Stins'].includes(name('#fff3c4')), 'never the projectors / hall / off scenes');
  // a dark picture with an orange glow is orange
  const px = []; for (let i = 0; i < 90; i++) px.push(10, 10, 12, 255); for (let i = 0; i < 10; i++) px.push(255, 120, 20, 255);
  assert.equal(sceneForColor(dominantColor(px).hex, sc).name, 'Portocaliu');
});
