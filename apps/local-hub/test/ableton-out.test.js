import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchLocators, notesFor, noteName, pulse, score, PLAY, STOP, CH } from '../public/ableton-out.js';

const LOCS = ['01 Veniți să ne-nchinăm Lui (flashmob, live, fără negativ)', '02 Intrare: bun venit (Flaviu Coman)', '05 Lumina să o urmezi - 127bpm',
  '06 Monolog: bunica singură (Mioara Durduc)', '09 Why God −1 (B♭m) - 174bpm 3/4', '10 Lumina să o urmezi (refren, copiii) - 127bpm',
  '12 O cine este −2 (Cm) - 120bpm 3/4', '14 Predică și ministry', '15 ACT III · Lumina lumii (Revers) - 78bpm 6/8', '16 Intervenție (Timotei Moldovan)'];
const PROG = [
  { id: 'a', title: 'Veniți să ne-nchinăm Lui (flashmob cu copiii)' }, { id: 'b', title: 'Bun venit (prezentatorul)' },
  { id: 'c', title: 'Lumina să o urmezi' }, { id: 'd', title: 'Monolog: Singurătatea bunicii (sora Durduc)' }, { id: 'e', title: 'Why God?' },
  { id: 'f', title: 'Lumina să o urmezi (refrenul cu copiii)' }, { id: 'g', title: 'Lumina lumii (Revers)' }, { id: 'h', title: 'O, cine este acest copil' },
  { id: 'i', title: 'Cuvântul s-a făcut trup: predică' }, { id: 'j', title: 'Predică' }, { id: 'k', title: 'Intervenție' }, { id: 'l', title: '⏱ Timer: Începem în…' }];

test('🎹 programul se leagă de locatorii din Ableton după titlu, fiecare locator o singură dată, chiar în altă ordine', () => {
  const m = matchLocators(PROG, LOCS);
  assert.deepEqual(m, { a: 0, b: 1, c: 2, d: 3, e: 4, f: 5, g: 8, h: 6, j: 7, k: 9 });
  assert.equal(m.i, undefined);                       // „Cuvântul s-a făcut trup: predică” nu ia locatorul „Predică”: îl are „Predică”
  assert.equal(m.l, undefined);                       // timerul n-are locator
  assert.ok(score('Lumina să o urmezi', LOCS[2]) > score('Lumina să o urmezi', LOCS[5]));   // piesa întreagă ≠ refrenul cu copiii
});

test('🎹 notele: locatorul k = nota k, Play 120, Stop 121 (și pauza = Stop), pe canalul 16', () => {
  assert.deepEqual(notesFor('loc', 4), [4]); assert.deepEqual(notesFor('loc', 100), []); assert.deepEqual(notesFor('loc', undefined), []);
  assert.deepEqual(notesFor('play'), [PLAY]); assert.deepEqual(notesFor('stop'), [STOP]); assert.deepEqual(notesFor('pause'), [STOP]);
  assert.equal(noteName(0), 'C-2'); assert.equal(noteName(60), 'C3'); assert.equal(noteName(PLAY), 'C8');
  const sent = []; const o = { send: m => sent.push(m) };
  assert.equal(pulse(o, [5]), true); assert.deepEqual(sent[0], [0x90 | (CH - 1), 5, 127]);
  assert.equal(pulse(null, [5]), false); assert.equal(pulse(o, []), false);
});

test('🎹 „ne-nchinăm” se potrivește cu „ne închinăm”, și fără diacritice', () => {
  assert.deepEqual(matchLocators([{ id: 'v', title: 'Veniti sa ne inchinam lui' }], LOCS), { v: 0 });
});
