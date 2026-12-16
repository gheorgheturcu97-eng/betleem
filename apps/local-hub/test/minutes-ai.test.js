import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maskNames, minutesParts, MINUTES_SYSTEM } from '../src/plan.js';

test('🤖 procesul-verbal la asistent: numele pleacă, apoi se pun la loc', () => {
  const names = ['Andrei Test', 'Ioana Proba', 'Al', ...Array.from({ length: 10 }, (_, i) => `Om${i} Exemplu${i}`)];
  const txt = 'Au participat: Andrei Test, Ioana Proba. Andrei aduce cheile. • Sună sala · Ioana Proba · până pe 20.12. Om9 Exemplu9 și Om0 Exemplu0. Altfel: Andreiana nu e nume.';
  const mk = maskNames(txt, names);
  for (const n of ['Andrei', 'Ioana', 'Om9', 'Om0']) assert.ok(!new RegExp(n + '(?![a-z])').test(mk.text), n + ' a ieșit din text');
  assert.ok(mk.text.includes('Andreiana'), 'doar cuvinte întregi');
  assert.equal(mk.back(mk.text), txt, 'înapoi la fel');
  assert.match(mk.back('Persoana 1 și Persoana 2'), /Test|Proba|Exemplu/);
  assert.equal(maskNames('fără nume', names).back('fără nume'), 'fără nume');
  assert.match(MINUTES_SYSTEM, /nu adăuga/);
  assert.deepEqual(minutesParts('*PV*\n\n*Decizii*\n• A\n\n*Notițe*\nsala ok'), { head: '*PV*\n\n*Decizii*\n• A\n', notes: 'sala ok' });
  assert.deepEqual(minutesParts('*PV*\n*Decizii*\n• A'), { head: '*PV*\n*Decizii*\n• A', notes: '' });
});
