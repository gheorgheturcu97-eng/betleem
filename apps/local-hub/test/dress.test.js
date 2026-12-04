import { test } from 'node:test';
import assert from 'node:assert/strict';
import { family, bgSets, dressProgram } from '../src/dress.js';

const MEDIA = ['Cathedral_01_4K.mp4', 'Cathedral_02_4K.mp4', 'Cathedral_03_4K.mp4', 'Chroma_01_4K.mp4', 'Chroma_02_4K.mp4', 'miscare-apus.mp4', 'miscare-aurora.mp4',
  '01 Noapte violet.jpg', 'logo.png', 'trk-ceva-click.wav', '._Chroma_01_4K.mp4'];
const song = (title, extra = {}) => ({ kind: 'song', title, labels: ['Verse 1', 'Chorus', 'Verse 2', 'Chorus', 'Bridge'], ...extra });

test('family: the name of the set, without numbers', () => {
  assert.equal(family('Cathedral_03_4K.mp4'), 'cathedral'); assert.equal(family('miscare-apus.mp4'), 'miscare'); assert.equal(family('01 Noapte violet.jpg'), 'poze');
});
test('bgSets: motions only, no tracks, no logo, no hidden files', () => {
  const s = bgSets(MEDIA); assert.equal(s.length, 3); assert.ok(s.flat().every(n => /\.mp4$/.test(n) && !n.startsWith('._')));
});
test('every song gets a background, the chorus another one from the same set, neighbours differ', () => {
  const items = [song('A'), { kind: 'sermon', title: 'Predică' }, song('B'), song('C')], r = dressProgram(items, MEDIA);
  assert.deepEqual(r.map(x => x.i), [0, 2, 3]);
  for (const x of r) { assert.ok(x.background); assert.ok(x.slideBgs['l:Chorus']); assert.notEqual(x.slideBgs['l:Chorus'], x.background);
    assert.equal(family(x.slideBgs['l:Chorus']), family(x.background)); assert.equal(x.slideBgs['l:Verse 1'], undefined); }
  assert.notEqual(family(r[0].background), family(r[1].background)); assert.notEqual(family(r[1].background), family(r[2].background));
  assert.deepEqual(dressProgram(items, MEDIA), r);                                      // the same every time
});
test('what was chosen by hand stays; overwrite replaces it', () => {
  const items = [song('A', { background: 'mea.jpg', slideBgs: { 'l:Chorus': 'refren.jpg' } })];
  const r = dressProgram(items, MEDIA)[0];
  assert.equal(r.background, undefined); assert.equal(r.slideBgs['l:Chorus'], 'refren.jpg'); assert.ok(r.slideBgs['l:Bridge']);
  const o = dressProgram(items, MEDIA, { overwrite: true })[0];
  assert.notEqual(o.background, 'mea.jpg'); assert.notEqual(o.slideBgs['l:Chorus'], 'refren.jpg');
});
test('no backgrounds: nothing to do', () => { assert.deepEqual(dressProgram([song('A')], ['logo.png']), []); });
test('Crăciun: only the sets that fit (snow, cathedral…), or all of them when none fits', () => {
  const m = [...MEDIA, 'SnowWoods_01_HD.mp4', 'SnowWoods_02_HD.mp4'], items = [song('A'), song('B'), song('C')];
  for (const x of dressProgram(items, m, { theme: 'craciun' })) assert.match(x.background, /^(SnowWoods|Cathedral)/);
  assert.equal(dressProgram(items, ['Chroma_01_4K.mp4', 'Chroma_02_4K.mp4', 'Valley_01.mp4', 'Valley_02.mp4', 'Valley_03.mp4'], { theme: 'craciun' }).length, 3);
});
