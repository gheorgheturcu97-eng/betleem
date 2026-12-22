import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseCsv, xlsxRows, guessColumns, hasHeader, tableToPeople, readText, readRows, readDocx, markSame, pcoPeople, peopleCsv } from '../public/people-import.js';
import { open } from '../src/contacts.js';
import { fetchPeople } from '../src/pco.js';

// 📥 B7a (22 Dec 2026): people come in easily. Made-up names and numbers only.
test('📥 a CSV from another program: the separator, the quotes and the columns are understood', () => {
  const pco = 'First Name,Last Name,Home Phone Number,Mobile Phone Number,Household Name,Status,Membership\n"Ana","Test","021 000 0001","0700 000 101","Familia Test",active,Member\nIon,"Probă, jr",,+40 700 000 102,,active,Visitor\n';
  const rows = parseCsv(pco); assert.equal(rows.length, 3); assert.equal(rows[2][1], 'Probă, jr', 'a comma inside quotes stays in the cell');
  const cols = guessColumns(rows[0]);
  assert.deepEqual(cols, ['first', 'last', 'skip', 'phone', 'family', 'skip', 'category'], 'the mobile phone wins; Membership says more than Status');
  const L = tableToPeople(rows.slice(1), cols);
  assert.deepEqual(L[0], { name: 'Ana Test', phone: '0700000101', family: 'Familia Test', note: '', category: 'membru' });
  assert.equal(L[1].phone, '+40700000102'); assert.equal(L[1].category, 'vizitator');
  const ro = readText('Nume;Telefon;Familia\nMaria Exemplu;0700 000 103;Exemplu\nDan Exemplu;;Exemplu');
  assert.ok(ro.table, 'a Romanian table kept by hand, with semicolons'); assert.deepEqual(ro.table.cols, ['name', 'phone', 'family']); assert.equal(ro.people.length, 2); assert.equal(ro.people[1].phone, '');
  assert.deepEqual(guessColumns(['First name', 'Last name', 'Mobile', 'Telephone']), ['first', 'last', 'phone', 'skip'], 'ChurchSuite');
  assert.deepEqual(guessColumns(['First Name', 'Last Name', 'Cell Phone', 'Family']), ['first', 'last', 'phone', 'family'], 'Breeze / ChurchTrac');
});

test('📥 a plain list is still a plain list (a title line does not make it a table)', () => {
  const r = readText('Nume, Telefon\n1. Ana Test 0700 000 001\nIon Probă; +40 700 000 002; vecin\n\n- Fără Număr');
  assert.equal(r.table, null); assert.deepEqual(r.people.map(p => p.name), ['Ana Test', 'Ion Probă', 'Fără Număr']); assert.equal(r.people[1].note, 'vecin');
  assert.equal(hasHeader([['Ana Test', '0700 000 001'], ['Ion Probă', '0700 000 002']]), false);
});

test('📥 Excel and Word: a sheet and a table with one person per row', () => {
  const shared = '<sst><si><t>Nume</t></si><si><t>Telefon</t></si><si><r><t>Ana </t></r><r><t>Test</t></r></si><si><t>Ion &amp; Fiii</t></si></sst>';
  const sheet = '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2"><v>700000201</v></c></row>'
    + '<row r="3"><c r="A3" t="inlineStr"><is><t>Dan Probă</t></is></c><c r="C3" t="s"><v>3</v></c></row></sheetData></worksheet>';
  const rows = xlsxRows(sheet, shared);
  assert.deepEqual(rows, [['Nume', 'Telefon'], ['Ana Test', '700000201'], ['Dan Probă', '', 'Ion & Fiii']], 'shared and inline texts, an empty cell keeps its place');
  assert.deepEqual(readRows(rows).people.map(p => [p.name, p.phone]), [['Ana Test', '700000201'], ['Dan Probă', '']]);
  const cell = t => `<w:tc><w:p><w:r><w:t>${t}</w:t></w:r></w:p></w:tc>`, tr = (...c) => `<w:tr>${c.map(cell).join('')}</w:tr>`;
  const withHead = readDocx(`<w:tbl>${tr('Nume', 'Telefon', 'Familia')}${tr('Ana Test', '0700 000 301', 'Test')}${tr('Ion Probă', '0700 000 302', '')}</w:tbl>`);
  assert.ok(withHead.table); assert.deepEqual(withHead.people.map(p => [p.name, p.phone, p.family]), [['Ana Test', '0700000301', 'Test'], ['Ion Probă', '0700000302', '']]);
  const noHead = readDocx(`<w:tbl>${tr('Ana Test', '0700 000 301')}${tr('Ion Probă', '0700 000 302')}</w:tbl>`);
  assert.deepEqual(noHead.people.map(p => [p.name, p.phone]), [['Ana Test', '0700000301'], ['Ion Probă', '0700000302']], 'the phone of a row stays with the name of that row');
});

test('📥 the same person never twice: the phone first, then the name; saved only as checked on the screen', () => {
  const have = [{ name: 'Ana Test', phone: '0700000401' }, { name: 'Ion Probă', phone: '' }];
  const L = markSame([{ name: 'Ana T.', phone: '+40 700 000 401' }, { name: 'ION PROBA', phone: '0700000402' }, { name: 'Om Nou', phone: '0700000403' }, { name: 'Om Nou Doi', phone: '0700 000 403' }, { name: 'Fără Telefon', phone: '' }, { name: 'fara telefon', phone: '' }], have);
  assert.deepEqual(L.map(p => p.same), ['phone', 'name', '', 'list', '', 'list']);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ppl-')), db = open(path.join(dir, 'c.json')), team = [{ id: 'v1', name: 'Vasile Echipă', phone: '0700 000 500' }];
  assert.equal(db.apply('c1', { op: 'addPeople', people: [{ name: 'Ana Test', phone: '0700 000 401', family: 'Test', category: 'membru' }, { name: 'Ion Probă' }, { name: 'Vasile E.', phone: '0700000500' }, { name: '' }], consent: true, category: 'vizitator', source: 'lista.csv' }, team), '');
  let P = db.list('c1', team).people;
  assert.deepEqual(P.filter(p => !p.member).map(p => [p.name, p.category, p.family, p.consent, p.source]), [['Ana Test', 'membru', 'Test', true, 'lista.csv'], ['Ion Probă', 'vizitator', '', true, 'lista.csv']], 'the team member (same phone) is not copied');
  assert.match(db.apply('c1', { op: 'addPeople', people: [{ name: 'ana test', phone: '+40700000401' }, { name: 'Ion Proba' }] }, team), /N-am găsit oameni noi/);
  assert.equal(db.apply('c1', { op: 'addPeople', people: [{ name: 'Ion Probă', force: true }] }, team), '', 'the same name goes in only when the person said it is someone else');
  assert.equal(db.list('c1', team).people.filter(p => p.name === 'Ion Probă').length, 2);
  assert.equal(db.list('c2', []).people.length, 0, 'another church sees none of them');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('📥 Planning Center People (read only) and the export back to CSV', async () => {
  const page = { data: [
      { id: '1', attributes: { first_name: 'Ana', last_name: 'Test', status: 'active', membership: 'Member', child: false }, relationships: { phone_numbers: { data: [{ type: 'PhoneNumber', id: 'p1' }, { type: 'PhoneNumber', id: 'p2' }] }, households: { data: [{ type: 'Household', id: 'h1' }] } } },
      { id: '2', attributes: { name: 'Copil Test', status: 'active', membership: null, child: true }, relationships: { phone_numbers: { data: [] }, households: { data: [{ type: 'Household', id: 'h1' }] } } },
      { id: '3', attributes: { first_name: 'Plecat', last_name: 'Demult', status: 'inactive' }, relationships: {} }],
    included: [{ type: 'PhoneNumber', id: 'p1', attributes: { number: '021 000 0001', location: 'Home', primary: false } }, { type: 'PhoneNumber', id: 'p2', attributes: { number: '0700 000 601', location: 'Mobile', primary: true } }, { type: 'Household', id: 'h1', attributes: { name: 'Familia Test' } }], links: {} };
  assert.deepEqual(pcoPeople(page), [{ name: 'Ana Test', phone: '0700000601', family: 'Familia Test', note: '', category: 'membru' }, { name: 'Copil Test', phone: '', family: 'Familia Test', note: 'copil' }]);
  const asked = [], fetchImpl = async (url, o) => { asked.push(url); assert.match(o.headers.authorization, /^Basic /); return { status: 200, ok: true, headers: new Map(), json: async () => page }; };
  assert.equal((await fetchPeople({ appId: 'a', secret: 's' }, { fetchImpl })).length, 2); assert.match(asked[0], /\/people\/v2\/people\?include=phone_numbers,households/);
  await assert.rejects(fetchPeople({ appId: 'a', secret: 's' }, { fetchImpl: async () => ({ status: 403, ok: false, headers: new Map() }) }), /nu are acces la People/);
  await assert.rejects(fetchPeople({}, { fetchImpl }), /Client ID/);
  const csv = peopleCsv([{ name: 'Zoe Test', phone: '0700000701', family: 'Test', consent: true, note: 'vine "rar"' }, { name: 'Ana Test', member: true }], p => p.member ? 'Voluntar' : 'Membru', () => 'Grupul de probă');
  const back = readText(csv);
  assert.deepEqual(back.table.cols, ['name', 'phone', 'family', 'category', 'skip', 'skip', 'note'], 'our own export comes back in through the same reader');
  assert.deepEqual(back.people.map(p => [p.name, p.category, p.note]), [['Ana Test', 'membru', ''], ['Zoe Test', 'membru', 'vine "rar"']]);
});

test('📥 the page: the buttons, the check before saving, and the photo that leaves the computer is said out loud', () => {
  const html = fs.readFileSync(new URL('../public/planning.html', import.meta.url), 'utf8'), srv = fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8');
  for (const id of ['bImpPpl', 'bCsvPpl']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(html, /function reviewPpl\(/); assert.match(html, /op: 'addPeople'/); assert.match(html, /Poza pleacă din calculator/);
  assert.match(srv, /'\/api\/contacts\/pco' && req\.method === 'GET'[\s\S]{0,200}req\.viaDoor \|\| !checkLeader\(req\)/, 'leaders only, never through the public door');
  assert.doesNotMatch(fs.readFileSync(new URL('../public/people-import.js', import.meta.url), 'utf8'), /console\.|fetch\(/, 'the reader logs nothing and calls nobody');
});
