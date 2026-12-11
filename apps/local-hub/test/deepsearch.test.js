import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fold, search, synonyms, colorsOf, words } from '../public/deepsearch.js';
import { MANUAL, manualItems } from '../public/manual.js';

test('🔎 fold: Romanian with or without diacritics, both kinds of ș ț', () => {
  assert.equal(fold('Înșiră-te mărgărite ŞI Ţara'), 'insira-te margarite si tara');
  assert.deepEqual(words('unde schimb fontul?'), ['fontul'], 'how people ask is not what they look for'); assert.deepEqual(words('unde e stream-ul'), ['stream']);
});

test('🔎 one word finds its family, a typo, a beginning; every word must fit when something fits them all', () => {
  const bgs = [{ t: 'fundal auriu visiniu' }, { t: 'aurora albastru' }, { t: 'cruce lumina', k: ['alb', 'auriu'] }, { t: 'pădure', k: ['verde'] }];
  assert.deepEqual(search(bgs, 'roșu').map(x => x.t), ['fundal auriu visiniu'], 'vișiniu is a red');
  assert.deepEqual(search(bgs, 'albastu').map(x => x.t), ['aurora albastru'], 'a typo');
  assert.equal(search(bgs, 'cruc')[0].t, 'cruce lumina', 'a beginning');
  assert.equal(search(bgs, 'gold').length, 2, 'English too');
  assert.equal(search(bgs, 'verde lumina').length, 2, 'nothing fits both words: the partial ones come back');
  assert.ok(synonyms('Roșu').includes('red'));
});

test('🧭 the map answers the questions people ask', () => {
  const first = q => search(manualItems(), q)[0]?.t;
  assert.equal(first('unde schimb fontul'), 'Fontul versurilor');
  assert.equal(first('zapada'), 'Efect peste fundal');
  assert.equal(first('countdown'), 'Numărătoare inversă');
  assert.equal(first('obs'), 'Ecrane în plus (hol, stream, altă sală)');
  assert.match(first('nu se vede textul'), /contrast|Umbră/i);
  for (const m of MANUAL) assert.ok(m.t && m.w && m.h, m.t);
});

test('🎨 colorsOf names the colours of a picture', () => {
  const px = (rgb, n) => { const a = []; for (let i = 0; i < n; i++) a.push(...rgb, 255); return a; };
  assert.deepEqual(colorsOf(new Uint8ClampedArray([...px([200, 20, 30], 60), ...px([0, 0, 0], 40)])).slice(0, 2), ['rosu', 'negru']);
  assert.equal(colorsOf(new Uint8ClampedArray(px([30, 80, 220], 50)))[0], 'albastru');
  assert.equal(colorsOf(new Uint8ClampedArray(px([230, 180, 60], 50)))[0], 'auriu');
});

test('🗂 themes of the backgrounds: from the name, the folder, the church\'s own words and the colours', async () => {
  const { themesOf } = await import('../public/deepsearch.js');
  assert.deepEqual(themesOf('fundal-premium-craciun-stele.jpg'), ['craciun', 'cer']);
  assert.ok(themesOf('IMG_0042.jpg', 'Paște 2026').includes('paste'), 'the folder counts');
  assert.ok(themesOf('IMG_0042.jpg', '', ['craciun']).includes('craciun'), 'a word the church gave it');
  assert.ok(themesOf('IMG_0042.jpg', '', ['albastru', 'negru']).includes('rece'), 'its main colour');
  assert.deepEqual(themesOf('IMG_0042.jpg', '', ['negru', 'albastru', 'rosu']).includes('cald'), false, 'only the two biggest colours');
});
