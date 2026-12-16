import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guideMix, instrStem, extraStem, preferStems, pitchRisk } from '../public/stem-pick.js';

const mix = { file: 'trk-o-cine-04_O_cine_este_-_Instrumental___Guide___Click__120_BPM_3-4_.wav', name: '04 O cine este - Instrumental ' };
const st = n => ({ file: 'trk-x-' + n + '.wav', name: n });

test('🎚 a mix „Instrumental + Guide + Click” is a guide mix; Drums, Bass, Others are instrument stems; click, guide, vocals are not', () => {
  assert.equal(guideMix(mix), true, 'by its file name, even when the shown name is cut');
  assert.equal(guideMix({ file: 'trk-why-god-01_Why_God_-_Instrumental___Guide___Cl' }), true);
  for (const n of ['01 Click', '02 Guide', '02 Cues', '06 Vocals', '03 Drums']) assert.equal(guideMix(st(n)), false, n);
  for (const n of ['03 Drums', '04 Bass', '05 Others', '06 Piano']) assert.equal(instrStem(st(n)), true, n);
  for (const n of ['01 Click', '02 Guide', '06 Vocals']) assert.equal(instrStem(st(n)), false, n);
  assert.equal(instrStem(mix), false);
});

test('🎚 import: with separate stems the guide mix comes in muted; alone it stays on', () => {
  const both = preferStems([mix, st('01 Click'), st('02 Guide'), st('03 Drums'), st('04 Bass')]);
  assert.equal(both.muted, 1); assert.equal(both.stems[0].muted, true); assert.ok(both.stems.slice(1).every(x => !x.muted));
  const alone = preferStems([mix]); assert.equal(alone.muted, 0); assert.ok(!alone.stems[0].muted);
  const clickGuideOnly = preferStems([mix, st('01 Click'), st('02 Guide')]); assert.equal(clickGuideOnly.muted, 0, 'no instruments apart: the mix is the band');
});

test('🎚 a key change: only the guide mix sounding → offer the separate stems, else warn; separate instruments sounding → fine', () => {
  assert.equal(pitchRisk([mix], [st('01 Click'), st('03 Drums')]), 'swap');
  assert.equal(pitchRisk([mix], [st('01 Click'), st('02 Guide')]), 'warn', 'WHY GOD?: only click and guide apart');
  assert.equal(pitchRisk([mix]), 'warn');
  assert.equal(pitchRisk([st('03 Drums'), st('02 Guide')]), 'ok');
  assert.equal(pitchRisk([{ name: 'Instrumental', file: 'x.wav' }]), 'ok', 'a mix without guide or click');
});

test('🎚 putting the separate stems: a voice and the whole original song come in muted, instruments, click and guide on', () => {
  for (const n of ['06 Vocals', '03 Original']) assert.equal(extraStem(st(n)), true, n);
  for (const n of ['01 Click', '02 Guide', '03 Bass', '04 EG']) assert.equal(extraStem(st(n)), false, n);
});
