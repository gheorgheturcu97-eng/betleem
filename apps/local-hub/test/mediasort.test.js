import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanFolder, motionPack, sortMotion, renameFolder } from '../src/mediasort.js';

test('motionPack: the pack a film comes from', () => {
  assert.equal(motionPack('Cathedral_03_4K.mp4'), 'Cathedral');
  assert.equal(motionPack('RiverInWinter_7_4K.mp4'), 'River In Winter');
  assert.equal(motionPack('GradientWindows_12_HD.mp4'), 'Gradient Windows');
  assert.equal(motionPack('ElementsV3_05_4K.mp4'), 'Elements V3');
  assert.equal(motionPack('Concert-07-tu-mi-esti-lumina.mp4'), 'Concert');
  assert.equal(motionPack('PP Untitled design (4).mp4'), 'PP Untitled design');
  assert.equal(motionPack('Art Alive Fresh - Medium - HD 1080p.mp4'), 'Art Alive Fresh');
  assert.equal(motionPack('Leaves of Lorien.mp4'), 'Leaves of Lorien');
});

test('sortMotion: only loose films move, single films go to Altele', () => {
  const files = ['Cathedral_01_4K.mp4', 'Cathedral_02_4K.mp4', 'Ringpop.mp4', 'Lumina 01 Noapte - centru.mp4', 'poza.jpg', 'miscare-aurora.mp4', 'pres-x-001.mp4'];
  const out = sortMotion(files, { 'Lumina 01 Noapte - centru.mp4': 'Lumina a coborât în lume' });
  assert.deepEqual(out, { 'Cathedral_01_4K.mp4': 'Motion/Cathedral', 'Cathedral_02_4K.mp4': 'Motion/Cathedral', 'Ringpop.mp4': 'Motion/Altele' });
});

test('cleanFolder and renameFolder keep subfolders', () => {
  assert.equal(cleanFolder('  Motion /  Cathedral  / x'), 'Motion/Cathedral');
  assert.equal(cleanFolder('/Anunțuri/'), 'Anunțuri');
  const f = renameFolder({ a: 'Motion/Cathedral', b: 'Motion', c: 'Motionx' }, 'Motion', 'Filme');
  assert.deepEqual(f, { a: 'Filme/Cathedral', b: 'Filme', c: 'Motionx' });
  assert.deepEqual(renameFolder({ a: 'Motion/Cathedral', b: 'Predici' }, 'Motion', ''), { b: 'Predici' });
});
