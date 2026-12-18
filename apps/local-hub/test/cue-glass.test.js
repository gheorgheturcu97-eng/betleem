import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { scenePalette, cgAttrs } from '../public/cue-glass.js';

test('💠 Chromatic Liquid Glass: culorile vin din scena reală; Blackout fără culoare; oprit = nimic', () => {
  assert.deepEqual(scenePalette({ name: 'Albastru profund', color: '#2F5BFF' }), { cols: ['#2f5bff'] });
  assert.deepEqual(scenePalette({ name: 'Concert', color: '#2f5bff', items: [{ intensity: 1, color: '#8a2be2' }, { intensity: 0, color: '#ff0000' }, { intensity: .5, color: '' }] }), { cols: ['#2f5bff', '#8a2be2'] });   // a light that is off gives no colour
  for (const z of [{ name: 'Blackout', color: '#f5b301' }, { name: 'Stins', color: '#ffffff' }, { name: 'X', color: '#000000' }, { name: 'Y', color: '#fff', items: [{ intensity: 0 }] }]) assert.deepEqual(scenePalette(z), { dark: true });
  assert.equal(scenePalette(null), null);
  const on = { on: true, spec: true, edge: 100, inner: 100 };
  assert.deepEqual(cgAttrs([{ cols: ['#2f5bff'] }, { cols: ['#8a2be2'] }], on), { cls: 'cue-glass', style: '--light-primary:#2f5bff;--light-secondary:#8a2be2' });   // the moment's scene, then the one on a slide
  assert.deepEqual(cgAttrs([{ cols: ['#ffb547'] }], on).style, '--light-primary:#ffb547;--light-secondary:#ffb547');
  assert.equal(cgAttrs([{ dark: true }, { cols: ['#fff000'] }], on).cls, 'cue-glass cg-dark');
  assert.equal(cgAttrs([null], on).cls, 'cue-glass cg-plain');
  assert.deepEqual(cgAttrs([{ cols: ['#2f5bff'] }], { ...on, on: false }), { cls: '', style: '' });
  const css = fs.readFileSync(new URL('../public/cue-glass.css', import.meta.url), 'utf8');
  assert.ok(!/animation|@keyframes/.test(css), 'no moving RGB'); assert.ok(/html\.cg-nospec/.test(css));
});
