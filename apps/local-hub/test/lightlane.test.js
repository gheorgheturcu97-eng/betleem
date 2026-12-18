import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forSection, pulse, darkScene, endStart, nextIn, gameStep, colourScenes, parseFx, alt, pulseRate } from '../public/lightlane.js';

const G = { bar: 2, beats: 4, off: 1 };          // 120 BPM, 4/4, bar 1 starts at second 1
test('forSection: exact label, then the same name without its number', () => {
  const m = { 'Verse 1': 'a', Chorus: 'b' };
  assert.equal(forSection(m, 'Verse 1'), 'a'); assert.equal(forSection(m, 'Verse 2'), 'a'); assert.equal(forSection(m, 'Chorus 3'), 'b'); assert.equal(forSection(m, 'Bridge'), ''); assert.equal(forSection(null, 'x'), '');
});
test('pulse on the beat: lit on the beat, dark between beats, a new step every half beat', () => {
  assert.equal(pulse(0.5, G, 'beat'), null);                                   // before bar 1
  assert.deepEqual(pulse(1, G, 'beat'), { n: 0, on: true }); assert.deepEqual(pulse(1.3, G, 'beat'), { n: 1, on: false });
  assert.deepEqual(pulse(1.5, G, 'beat'), { n: 2, on: true }); assert.equal(pulse(1.2, G, 'beat').n, 0);
});
test('pulse on the bar: lit for the first beat of every bar', () => {
  assert.equal(pulse(1.2, G, 'bar').on, true); assert.equal(pulse(1.6, G, 'bar').on, false); assert.equal(pulse(2.9, G, 'bar').on, false); assert.equal(pulse(3.1, G, 'bar').on, true);
});
test('no tempo, no effect, or too fast: no pulse', () => {
  assert.equal(pulse(5, null, 'beat'), null); assert.equal(pulse(5, G, ''), null); assert.equal(pulse(5, { bar: 0.4, beats: 4, off: 0 }, 'half'), null);
});
test('darkScene and when the end starts', () => {
  const sc = [{ id: '1', name: 'Roșu', msgs: [{ type: 'note' }] }, { id: '2', name: 'Stins', msgs: [{ type: 'note' }] }];
  assert.equal(darkScene(sc).id, '2'); assert.equal(darkScene([sc[0]]), null);
  assert.equal(endStart(100, sc[1]), 99.8); assert.equal(endStart(100, { msgs: [{ type: 'cc' }] }), 96); assert.equal(endStart(0, sc[1]), Infinity);
});
test('nextIn: time to the next change of the pulse', () => {
  assert.ok(Math.abs(nextIn(1.1, G, 'beat') - 0.15) < 1e-6); assert.ok(Math.abs(nextIn(1.3, G, 'beat') - 0.2) < 1e-6); assert.ok(Math.abs(nextIn(1.2, G, 'bar') - 0.3) < 1e-6); assert.equal(nextIn(1, null, 'beat'), Infinity);
});
test('games: pulse, two colours, rainbow, random', () => {
  const c = { base: 'r', two: ['r', 'b'], colours: ['r', 'g', 'b'], dark: 'x' };
  assert.deepEqual([0, 1, 2, 3].map(n => gameStep('pulse', n, c)), ['r', 'x', 'r', 'x']);
  assert.deepEqual([0, 1, 2, 3, 4].map(n => gameStep('two', n, c)), ['r', '', 'b', '', 'r']);
  assert.deepEqual([0, 2, 4, 6].map(n => gameStep('rainbow', n, c)), ['r', 'g', 'b', 'r']);
  const rnd = []; for (const n of [0, 2, 4, 6, 8, 10, 12]) rnd.push(gameStep('random', n, { ...c, prev: rnd.at(-1) || '' })); assert.ok(rnd.every((x, i) => c.colours.includes(x) && x !== rnd[i - 1]));
  assert.equal(gameStep('two', 0, { base: 'r', colours: ['r', 'g'] }), 'r'); assert.equal(gameStep('two', 2, { base: 'r', colours: ['r', 'g'] }), 'g');
});
test('colourScenes: no dark scene, no „Scenă” / „Sala” / white', () => {
  const sc = [['1', 'Scenă (proiectoare)', '#ffe0a0'], ['2', 'Sala', '#fff0d0'], ['3', 'Roșu', '#ff0000'], ['4', 'Alb cald', '#ffe2b0'], ['5', 'Stins', '#000000'], ['6', 'Albastru', '#0050ff']].map(([id, name, color]) => ({ id, name, color }));
  assert.deepEqual(colourScenes(sc).map(z => z.id), ['3', '6']);
});
test('parseFx: a pulse, or two colours taking turns', () => {
  assert.deepEqual(parseFx('bar'), { rate: 'bar', partner: '' }); assert.deepEqual(parseFx('bar2>op192-5'), { rate: 'bar2', partner: 'op192-5' });
  assert.equal(parseFx(''), null); assert.equal(parseFx('bar3'), null); assert.equal(parseFx('bar>a b'), null); assert.equal(pulseRate('bar4'), 'bar'); assert.equal(pulseRate('beat'), 'beat');
});
test('alt: the colours change on the bar lines of the tracks', () => {
  assert.equal(alt(0.2, G, 'bar').k, 0);                                    // before bar 1: the section's own colour
  assert.equal(alt(1.1, G, 'bar').k, 0); assert.equal(alt(3.05, G, 'bar').k, 1); assert.equal(alt(5.01, G, 'bar').k, 2);
  assert.ok(Math.abs(alt(1.5, G, 'bar').next - 1.5) < 1e-4); assert.equal(alt(8.9, G, 'bar2').k, 1); assert.equal(alt(9.1, G, 'bar2').k, 2); assert.equal(alt(8.9, G, 'bar4').k, 0);
  assert.equal(alt(1.3, G, 'beat').k, 0); assert.equal(alt(1.6, G, 'beat').k, 1);
  assert.equal(alt(1, null, 'bar'), null); assert.equal(alt(1, { bar: 0.4, beats: 4, off: 0 }, 'half'), null); assert.equal(alt(1, G, 'x'), null);
});

test('💡 slideScene: this slide first, then its section, then the slide before, then the moment (18 Dec 2026)', async () => {
  const { slideScene } = await import('../public/lightlane.js');
  const slides = [{ label: 'Verse 1' }, { label: 'Verse 1' }, { label: 'Chorus' }, { label: 'Chorus' }, { label: 'Chorus' }, { label: 'Verse 2' }, { label: 'Chorus' }];
  const lights = { Chorus: 'rosu' }, base = { slides, lights, light: 'auriu' };
  assert.equal(slideScene({ ...base, slide: 0 }), 'auriu', 'nothing set: the moment');
  assert.equal(slideScene({ ...base, slide: 2 }), 'rosu', 'the section');
  const sl = { 3: 'alb' };
  assert.equal(slideScene({ ...base, slideLights: sl, slide: 3 }), 'alb', 'a slide with its own light: that one, not the section');
  assert.equal(slideScene({ ...base, slideLights: sl, slide: 4 }), 'rosu', 'the next chorus slide: the section again');
  assert.equal(slideScene({ ...base, slideLights: sl, slide: 5 }), 'alb', 'Verse 2 has no light: the slide before stays');
  assert.equal(slideScene({ ...base, slideLights: sl, slide: 6 }), 'rosu');
});
