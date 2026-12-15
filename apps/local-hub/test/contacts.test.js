import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { open, parseList, cleanPhone, funnel } from '../src/contacts.js';

test('💌 Invitați: o listă lipită devine oameni cu telefon', () => {
  const l = parseList('Nume, Telefon\n1. Ana Test 0700 000 001\nIon Probă; +40 700 000 002; vecin\n\n- Fără Număr');
  assert.deepEqual(l.map(x => [x.name, x.phone]), [['Ana Test', '0700000001'], ['Ion Probă', '+40700000002'], ['Fără Număr', '']]);
  assert.equal(l[1].note, 'vecin');
  assert.equal(cleanPhone('12'), '');
});

test('💌 Invitați: acord, invitație, coș și ștergere de tot; fișier doar pentru proprietar', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-inv-')), 'contacte.json');
  const db = open(f);
  assert.equal(db.apply('b1', { op: 'import', text: 'Ana Test 0700000001\nIon Probă 0700000002', source: 'Eveniment', consent: false }), '');
  assert.match(db.apply('b1', { op: 'import', text: 'Ana Altfel +40700000001' }), /deja/);            // same phone, written differently
  let { contacts } = db.list('b1'); assert.equal(contacts.length, 2);
  assert.equal(db.list('b2').contacts.length, 0, 'altă biserică nu îi vede');
  const ana = contacts.find(c => c.name === 'Ana Test');
  assert.match(db.apply('b1', { op: 'mark', id: ana.id, service: 's1', status: 'invited' }), /acord/);   // no consent, no message
  assert.equal(db.apply('b1', { op: 'save', contact: { id: ana.id, consent: true } }), '');
  assert.equal(db.apply('b1', { op: 'mark', id: ana.id, service: 's1', status: 'invited' }), '');
  assert.equal(db.apply('b1', { op: 'mark', id: ana.id, service: 's1', status: 'came' }), '');
  contacts = db.list('b1').contacts;
  assert.equal(contacts.find(c => c.id === ana.id).name, 'Ana Test', 'salvarea parțială păstrează numele');
  assert.deepEqual(funnel(contacts, 's1'), { total: 2, consent: 1, invited: 1, opened: 1, yes: 1, no: 0, came: 1 });
  assert.equal(db.apply('b1', { op: 'delete', id: ana.id }), '');
  assert.deepEqual(db.list('b1').bin.map(c => c.name), ['Ana Test']);
  assert.equal(db.apply('b1', { op: 'restore', id: ana.id }), '');
  assert.equal(db.apply('b1', { op: 'erase', id: ana.id }), '');
  assert.ok(!fs.readFileSync(f, 'utf8').includes('0700000001'), 'șters de tot = nu mai e în fișier');
  if (process.platform !== 'win32') assert.equal(fs.statSync(f).mode & 0o777, 0o600);
  assert.equal(open(f).list('b1').contacts.length, 1, 'se păstrează după repornire');
});
