import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bgCategory, hiddenMedia, presentationOf, CATS } from '../public/bgcats.js';

test('🗂 backgrounds sorted into clear categories by their names (18 Dec 2026)', () => {
  assert.deepEqual(bgCategory('SFL 09 Bridge - Noel.jpg', 'Crăciun'), { cat: 'concert', sub: 'Noel', ord: 9 }, 'a folder Reverb made itself does not decide');
  assert.equal(bgCategory('SFL2 01 Refren - Veniti sa ne-nchinam Lui.jpg').sub, 'Veniți să ne-nchinăm Lui');
  assert.equal(bgCategory('D5 Lumina peste iesle - O cine este acest copil 4K.mp4').sub, 'O, cine este acest copil');
  assert.equal(bgCategory('Sa fie lumina - afis in miscare 4K.mp4').sub, 'Afiș și titlu');
  assert.equal(bgCategory('Lumina 04 Aur - centru.mp4', 'Lumina a coborât în lume').cat, 'lumina');
  assert.equal(bgCategory('miscare-9-nasterea.viu').cat, 'viu');
  assert.equal(bgCategory('Premium 05 Smarald.mp4', 'Crăciun').cat, 'video');
  assert.equal(bgCategory('fundal-ocean.jpg').cat, 'poze');
  assert.equal(bgCategory('03 Rasarit.jpg').cat, 'poze');
  assert.equal(bgCategory('Colecta QR.jpg').cat, 'anunturi');
  assert.equal(bgCategory('ceva.jpg', 'Botez').cat, 'f:Botez', 'a folder made by hand stays a category');
  assert.equal(bgCategory('x.jpg', 'Predici').cat, 'predici');
  assert.equal(bgCategory('pres-ziua-a-doua-mx0k133p-004.jpg').sub, 'Ziua a doua');
  assert.equal(presentationOf('pres-3-mxki5ueo.jpg'), 'Alte pagini');
  for (const n of ['trk-x-Drums.flac', 'trk-y-03_Bass.wav.new', 'logo-echipa-a.png', 'logo.png', 'muzica.mp3']) assert.ok(hiddenMedia(n), n);
  assert.ok(!hiddenMedia('fundal-ocean.jpg'));
  assert.equal(CATS.find(c => c.id === 'predici').all, false, 'pages of a presentation are not among „Toate”');
});
