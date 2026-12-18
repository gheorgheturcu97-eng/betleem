import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { open, parseList, cleanPhone } from '../src/contacts.js';
import { stats, followUps, fillTemplate, blocked, attendance, toCsv, docxLines } from '../public/guests-core.js';

const tmp = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-inv-')), 'contacte.json');
const TEAM = [{ id: 'm1', name: 'Membru Unu', phone: '0700 000 101' }, { id: 'm2', name: 'Membru Doi', phone: '' }];

test('💌 o listă lipită devine oameni cu telefon', () => {
  const l = parseList('Nume, Telefon\n1. Ana Test 0700 000 001\nIon Probă; +40 700 000 002; vecin\n\n- Fără Număr');
  assert.deepEqual(l.map(x => [x.name, x.phone]), [['Ana Test', '0700000001'], ['Ion Probă', '+40700000002'], ['Fără Număr', '']]);
  assert.equal(l[1].note, 'vecin'); assert.equal(cleanPhone('12'), '');
});

test('💌 un tabel Word: fiecare celulă e un om; vârsta de după telefon nu intră în număr; titlurile nu sunt oameni', () => {
  const tc = t => `<w:tc><w:p><w:r><w:t>${t}</w:t></w:r></w:p></w:tc>`, tr = (...c) => `<w:tr>${c.map(tc).join('')}</w:tr>`;
  const xml = `<w:p><w:r><w:t>Lista de la un eveniment de probă (2025)</w:t></w:r></w:p><w:tbl>${tr('Lider Unu', 'Lider Doi')}${tr('Ana', 'Ion')}${tr('Dan', '')}</w:tbl>`
    + `<w:tbl>${tr('Personale', 'Echipa')}${tr('Maria (de la școală) - 0700000011', 'Elena Test – 0700 000 012 (15 ani – elevă)')}${tr('Paul - 0700000013; 0700000014', '')}</w:tbl>`;
  const l = parseList(docxLines(xml));
  assert.deepEqual(l.map(x => [x.name, x.phone, x.friend || '', x.note]), [['Ana', '', 'Lider Unu', ''], ['Ion', '', 'Lider Doi', ''], ['Dan', '', 'Lider Unu', ''],
    ['Maria', '0700000011', '', 'de la școală'], ['Elena Test', '0700000012', '', '15 ani, elevă'], ['Paul', '0700000013', '', '0700000014']]);
});

test('💌 oamenii din echipe nu se copiază; invitații nu se dublează; acordul oprește invitația', () => {
  const f = tmp(), db = open(f);
  assert.equal(db.apply('b1', { op: 'import', text: 'Ana Test 0700000001\nIon Probă 0700000002\nCopie Membru +40700000101', source: 'Eveniment', consent: false }, TEAM), '');
  let g = db.list('b1', TEAM);
  assert.deepEqual(g.people.map(p => p.name).sort(), ['Ana Test', 'Ion Probă', 'Membru Doi', 'Membru Unu'], 'numărul unui om din echipe nu intră a doua oară');
  assert.ok(!fs.readFileSync(f, 'utf8').includes('Membru Unu'), 'echipele rămân doar în plan');
  assert.equal(db.list('b2', []).people.length, 0, 'altă biserică nu îi vede');
  const ana = g.people.find(p => p.name === 'Ana Test'), m1 = g.people.find(p => p.id === 'v:m1'), m2 = g.people.find(p => p.id === 'v:m2');
  assert.equal(blocked(ana), 'Fără acord'); assert.equal(blocked(m1), ''); assert.equal(blocked(m2), 'Fără telefon');
  assert.match(db.apply('b1', { op: 'select', event: 'e1', ids: [ana.id] }, TEAM), /acord/);
  assert.equal(db.apply('b1', { op: 'pref', ids: [ana.id], consent: true, category: 'familie', addGroup: 'Vecini' }, TEAM), '');
  assert.equal(db.apply('b1', { op: 'select', event: 'e1', ids: [ana.id, m1.id, m2.id] }, TEAM), '');
  assert.match(db.apply('b1', { op: 'select', event: 'e1', ids: [ana.id] }, TEAM), /deja/, 'nu de două ori la același eveniment');
  assert.match(db.apply('b1', { op: 'status', event: 'e1', ids: [m2.id], status: 'sent' }, TEAM), /telefon/i, 'fără telefon nu se poate trimite');
  assert.equal(db.apply('b1', { op: 'status', event: 'e1', ids: [ana.id], status: 'app' }, TEAM), '');
  g = db.list('b1', TEAM);
  assert.equal(g.ev.e1[ana.id].status, 'app', 'WhatsApp deschis nu înseamnă trimis'); assert.equal(g.ev.e1[ana.id].sentAt, undefined);
  assert.equal(db.apply('b1', { op: 'status', event: 'e1', ids: [ana.id, m1.id], status: 'sent' }, TEAM), '');
  assert.equal(db.apply('b1', { op: 'status', event: 'e1', ids: [ana.id], status: 'app' }, TEAM), '');
  assert.equal(db.list('b1', TEAM).ev.e1[ana.id].status, 'sent', 'redeschiderea WhatsApp nu dă starea înapoi');
  assert.equal(db.apply('b1', { op: 'status', event: 'e1', ids: [ana.id], status: 'yes' }, TEAM), '');
  assert.match(db.apply('b1', { op: 'select', event: 'e1', ids: [ana.id], on: false }, TEAM), /rămân/, 'o invitație trimisă nu se șterge din evidență');
  assert.equal(db.apply('b1', { op: 'attend', event: 'e1', ids: [ana.id], party: 2 }, TEAM), '');
  assert.equal(db.apply('b1', { op: 'walkin', event: 'e1', name: 'Vizitator Nou', phone: '0700000009', party: 1 }, TEAM), '');
  assert.equal(db.apply('b1', { op: 'walkin', event: 'e1', name: 'Altfel Scris', phone: '+40700000002' }, TEAM), '', 'un număr cunoscut nu face un om nou');
  g = db.list('b1', TEAM);
  assert.equal(g.people.length, 5);
  const past = Date.now() - 864e5, s = stats(g.people, g.ev.e1, past);
  assert.deepEqual({ db: s.db, selected: s.selected, sent: s.sent, answered: s.answered, yes: s.yes, came: s.came, party: s.party, walkins: s.walkins, fresh: s.fresh, invitedCame: s.invitedCame, noreply: s.noreply },
    { db: 5, selected: 3, sent: 2, answered: 1, yes: 1, came: 3, party: 3, walkins: 2, fresh: 1, invitedCame: 1, noreply: 1 });
  assert.deepEqual(attendance(g.ev)[ana.id], 1);
  const fu = followUps(g.people, g.ev.e1, g.ev, past).map(x => [x.p.name, x.why]);
  assert.deepEqual(fu.sort(), [['Ana Test', 'A venit prima dată'], ['Ion Probă', 'Vizitator nou'], ['Membru Unu', 'Are nevoie de un nou contact'], ['Vizitator Nou', 'Vizitator nou']].sort());
  assert.equal(db.apply('b1', { op: 'follow', event: 'e1', ids: [ana.id], fu: { status: 'contacted', owner: 'Membru Unu', note: 'sunat', at: '2026-12-21' } }, TEAM), '');
  assert.equal(db.list('b1', TEAM).ev.e1[ana.id].fu.hist.length, 1);
  assert.ok(db.list('b1', TEAM).ev.e1[ana.id].hist.length >= 4, 'istoricul stărilor se păstrează');
  assert.equal(db.apply('b1', { op: 'delete', ids: [ana.id] }, TEAM), ''); assert.deepEqual(db.list('b1', TEAM).bin.map(c => c.name), ['Ana Test']);
  assert.equal(db.apply('b1', { op: 'restore', ids: [ana.id] }, TEAM), '');
  assert.equal(db.apply('b1', { op: 'erase', ids: [ana.id] }, TEAM), '');
  assert.ok(!fs.readFileSync(f, 'utf8').includes(ana.id), 'șters de tot = dispar omul și tot istoricul lui');
  if (process.platform !== 'win32') assert.equal(fs.statSync(f).mode & 0o777, 0o600);
  assert.equal(open(f).list('b1', TEAM).people.length, 4, 'se păstrează după repornire');
});

test('💌 forma veche (invitațiile pe om) trece în evidența evenimentului', () => {
  const f = tmp(); fs.writeFileSync(f, JSON.stringify({ contacts: [{ id: 'c1', name: 'Vechi', phone: '0700000003', consent: true, church: 'b1', inv: { e9: { status: 'came', at: '2026-12-15T10:00:00.000Z' } } }], bin: [] }));
  const g = open(f).list('b1', []); assert.equal(g.ev.e9.c1.status, 'yes'); assert.ok(g.ev.e9.c1.att); assert.equal(g.people[0].inv, undefined);
});

test('💌 mesajul și exportul', () => {
  const t = fillTemplate('Bună, {nume}! „{eveniment}”, {data}, ora {ora}, la {loc}. {link}', { name: 'Ana Maria Test' }, { title: 'Concert', date: '2026-12-20T16:00:00.000Z', place: 'Biserica' });
  assert.ok(t.startsWith('Bună, Ana! „Concert”,') && t.includes('la Biserica.') && !t.includes('{') && !t.includes('undefined'));
  assert.equal(toCsv([['a;b', 'c"d']]), '﻿"a;b";"c""d"');
});

test('🧭 one church\'s guests go out and come in whole; another church\'s guests on the same computer stay where they are', () => {
  const f = tmp(), a = open(f);
  a.apply('c1', { op: 'save', contact: { name: 'Oaspete Unu', phone: '0700 000 201' } }); a.apply('c2', { op: 'save', contact: { name: 'Oaspete Doi', phone: '0700 000 202' } });
  const out = a.exportChurch('c1'); assert.equal(out.contacts.length, 1); assert.equal(out.contacts[0].church, undefined, 'the local church id does not travel');
  const g = tmp(), b = open(g); b.apply('zz', { op: 'save', contact: { name: 'Al Altei Biserici', phone: '0700 000 203' } });
  b.importChurch('k9', out); assert.deepEqual(b.list('k9').people.map(p => p.name), ['Oaspete Unu']); assert.equal(b.list('zz').people.length, 1);
  assert.equal(fs.statSync(g).mode & 0o777, 0o600);
});

test('👥 B7: oamenii bisericii: membri și vizitatori, familia (și la cei din echipe), nimic din ei în plan', async () => {
  const fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path');
  const { open } = await import('../src/contacts.js');
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'b7-')), 'c.json'), db = open(f), team = [{ id: 'a1', name: 'Om Echipă', phone: '0711111111' }];
  assert.equal(db.apply('', { op: 'save', contact: { name: 'Om Unu', phone: '0722222222', category: 'vizitator', family: 'Familia Unu', consent: true } }, team), '');
  assert.equal(db.apply('', { op: 'save', contact: { name: 'Om Doi', category: 'membru', family: 'Familia Unu' } }, team), '');
  let L = db.list('', team).people; const one = L.find(p => p.name === 'Om Unu');
  assert.equal(one.category, 'vizitator'); assert.equal(one.family, 'Familia Unu'); assert.equal(L.find(p => p.id === 'v:a1').family, '');
  assert.equal(db.apply('', { op: 'pref', ids: ['v:a1', one.id], family: 'Altă familie' }, team), '');           // a team member's family is kept here, not in the plan
  L = db.list('', team).people; assert.equal(L.find(p => p.id === 'v:a1').family, 'Altă familie'); assert.equal(L.find(p => p.id === one.id).family, 'Altă familie');
  assert.equal(db.apply('', { op: 'save', contact: { id: one.id, name: 'Om Unu', category: 'nimic' } }, team), ''); assert.equal(db.list('', team).people.find(p => p.id === one.id).category, 'vizitator');   // an unknown kind falls back
  assert.equal(fs.statSync(f).mode & 0o777, 0o600);                                                              // the file is this user's only
  assert.equal(db.apply('', { op: 'erase', ids: [one.id] }, team), ''); assert.ok(!JSON.stringify(db.exportChurch('')).includes('Om Unu'));   // asked to be forgotten: gone for good
});
