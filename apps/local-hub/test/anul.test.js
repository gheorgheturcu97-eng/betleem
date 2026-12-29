// 📅 „Anul pe o pagină” (23 Dec 2026): the year as the church kept it in a spreadsheet: a column for every Sunday, the church's
// own rows. Which days get a column and what a cell shows is pure (anul-core.js); a cell is saved by `yearCell`, by day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sundaysOf, sundayTime, yearColumns, yearCell, postPeople, quarters, dayLines, dayOf } from '../public/anul-core.js';
import { applyPlanOp, applyLogged, undoLogged, yearRowsOf, mayDo, YEAR_KINDS } from '../src/plan.js';
import { shared } from '../src/reverb-sync.js';

const pub = f => readFileSync(fileURLToPath(new URL('../public/' + f, import.meta.url)), 'utf8');
const at = (y, m, d, h = 10) => new Date(y, m - 1, d, h, 0).toISOString();   // a moment of the church computer's own calendar
// a made-up church: no real name anywhere
const plan = () => ({
  departments: [{ id: 'd1', name: 'Echipa A', color: '#111111', positions: [{ id: 'p1', name: 'Loc 1', needed: 2 }, { id: 'p2', name: 'Loc 2', needed: 1 }] }],
  volunteers: [{ id: 'v1', name: 'Om Unu', positions: ['p1'], away: ['2027-01-17'] }, { id: 'v2', name: 'Om Doi', positions: ['p1', 'p2'], away: ['2027-01-17', '2027-02-07'] },
    { id: 'v3', name: 'Om Doi', positions: ['p1'], away: [] }, { id: 'v4', name: 'Om Patru', positions: [], away: [] }],
  services: [                                     // in the order of their dates, as the plan keeps them
    { id: 's6', date: at(2026, 12, 27), title: 'An vechi', status: 'draft', items: [], assignments: {} },
    { id: 's1', date: at(2027, 1, 10), title: 'Serviciu duminică', status: 'draft', items: [{ id: 'i1', kind: 'other', title: 'Început' }, { id: 'i2', kind: 'sermon', title: 'Predică' }], assignments: { 'p1#1': { volunteer: 'v3', status: 'confirmed' }, 'p1#0': { volunteer: 'v1', status: 'pending' } } },
    { id: 's2', date: at(2027, 1, 10, 18), title: 'Seară', status: 'draft', items: [], assignments: {} },
    { id: 's3', date: at(2027, 1, 13, 19), title: 'Seară de miercuri', status: 'draft', items: [], assignments: {} },
    { id: 's4', date: at(2027, 1, 17), title: 'Arhivat', status: 'draft', archived: true, items: [], assignments: {} },
    { id: 's5', date: at(2027, 1, 24), title: 'Serviciu duminică', status: 'draft', items: [{ id: 'i3', kind: 'sermon', title: 'Titlu pus în program' }], assignments: {} },
  ],
});
const ROWS = [{ id: 'seria', name: 'Seria', kind: 'text' }, { id: 'predica', name: 'Titlul predicii', kind: 'sermon' }, { id: 'post', name: 'Pe post', kind: 'post', pos: 'p1' }, { id: 'lipsa', name: 'Lipsă', kind: 'away' }];

test('anul: fiecare duminică are coloana ei; celelalte zile doar dacă s-a scris în ele, au fost adăugate de mână sau se cer toate programele', () => {
  assert.equal(sundaysOf(2027).length, 52); assert.equal(sundaysOf(2027)[0], '2027-01-03'); assert.equal(sundaysOf(2027).at(-1), '2027-12-26');
  assert.equal(sundaysOf(2028).length, 53, 'an cu 53 de duminici');
  const P = plan(), C = yearColumns(P, 2027, { today: new Date(2027, 0, 12) });
  assert.equal(C.length, 52); assert.ok(C.every(c => c.sunday));
  const c10 = C.find(c => c.day === '2027-01-10');
  assert.deepEqual(c10.services.map(s => s.id), ['s1', 's2'], 'două programe în aceeași zi = o coloană, primul e cel de dimineață');
  assert.deepEqual(C.find(c => c.day === '2027-01-17').services, [], 'un program arhivat nu apare');
  assert.equal(C.find(c => c.day === '2027-01-03').past, true); assert.equal(c10.past, true); assert.equal(C.find(c => c.day === '2027-01-17').next, true, 'următoarea zi de azi încolo');
  assert.equal(C.filter(c => c.next).length, 1);
  assert.ok(!C.some(c => c.day === '2027-01-13'), 'o zi din săptămână nu apare singură');
  assert.ok(yearColumns(P, 2027, { all: true }).some(c => c.day === '2027-01-13' && !c.sunday && c.services[0].id === 's3'), '„Toate programele” o aduce');
  P.yearGrid = { '2027-01-06': {}, '2027-01-13': { seria: 'x' }, '2026-12-25': { seria: 'alt an' } };
  const D = yearColumns(P, 2027);
  assert.deepEqual(D.slice(0, 4).map(c => c.day), ['2027-01-03', '2027-01-06', '2027-01-10', '2027-01-13'], 'zilele adăugate stau la locul lor, în ordine');
  assert.deepEqual([D[1].kept, D[1].written, D[3].written], [true, 0, 1]);
  assert.ok(!D.some(c => c.day.startsWith('2026')), 'doar anul cerut');
  assert.deepEqual(quarters(D).map(q => q[0].month), [0, 3, 6, 9], 'pe hârtie: câte o foaie pe trimestru');
});

test('anul: o căsuță arată textul scris; un rând legat de un post arată omul din program, după ID; „lipsă” adună zilele blocate', () => {
  const P = plan(); P.yearGrid = { '2027-01-10': { seria: 'O serie', post: 'un invitat' } };
  const C = yearColumns(P, 2027), c10 = C.find(c => c.day === '2027-01-10'), c17 = C.find(c => c.day === '2027-01-17'), c24 = C.find(c => c.day === '2027-01-24');
  assert.equal(yearCell(P, ROWS[0], c10).text, 'O serie'); assert.equal(yearCell(P, ROWS[0], c17).text, '');
  const x = yearCell(P, ROWS[2], c10);
  assert.deepEqual([x.service, x.first.id, x.first.name, x.first.status], ['s1', 'v1', 'Om Unu', 'pending'], 'primul loc de pe post, din primul program al zilei');
  assert.deepEqual(x.more.map(a => a.id), ['v3'], 'al doilea loc se vede, dar nu se schimbă de aici'); assert.equal(x.text, 'un invitat');
  const none = yearCell(P, ROWS[2], c17); assert.deepEqual([none.service, none.first, none.more.length], ['', null, 0], 'o zi fără program: nimeni, fără eroare');
  assert.deepEqual(postPeople(P, 'p1').map(p => p.id).sort(), ['v1', 'v2', 'v3'], 'doi oameni cu același nume rămân doi');
  assert.deepEqual(yearCell(P, ROWS[3], c17).away, ['Om Doi', 'Om Unu'], 'cine a blocat ziua, în ordine'); assert.deepEqual(yearCell(P, ROWS[3], c10).away, []);
  assert.equal(yearCell(P, ROWS[1], c24).hint, 'Titlu pus în program', 'titlul din program apare ca indiciu');
  assert.equal(yearCell(P, ROWS[1], c10).hint, '', '„Predică” nu e un titlu');
  P.yearGrid['2027-01-24'] = { predica: 'Scris în an' }; assert.equal(yearCell(P, ROWS[1], c24).hint, '', 'ce e scris în an are întâietate');
  assert.deepEqual(dayLines(P, ROWS, '2027-01-10'), [{ name: 'Seria', text: 'O serie' }, { name: 'Pe post', text: 'un invitat' }], 'pagina programului arată ce e scris pentru ziua lui');
  assert.equal(dayOf(at(2027, 1, 10, 23)), '2027-01-10', 'ziua e cea din calendarul calculatorului');
  assert.equal(sundayTime(P), '10:00'); assert.equal(sundayTime({ ...P, year: { service: { time: '17:00' } } }), '17:00', 'ora din planul anului are întâietate');
  assert.equal(sundayTime({ services: [] }), '10:00');
});

test('anul: o căsuță se salvează singură, pe zi; nu pe program, deci rămâne pe calculatorul bisericii', () => {
  const P = plan(), before = JSON.stringify(P.services);
  assert.equal(applyPlanOp(P, { op: 'yearCell', day: '2027-03-07', row: 'seria', text: '  O serie \r\n nouă  ' }), null);
  assert.equal(P.yearGrid['2027-03-07'].seria, 'O serie \n nouă', 'o zi fără program se poate planifica');
  assert.equal(JSON.stringify(P.services), before, 'nu se face niciun program și nu se scrie nimic în programe');
  assert.deepEqual(Object.keys(shared(P)).sort(), ['departments', 'services', 'volunteers'], 'ce pleacă online: doar programele, departamentele și voluntarii');
  assert.doesNotMatch(JSON.stringify(shared(P)), /O serie/);
  assert.match(applyPlanOp(P, { op: 'yearCell', day: '2027-03-07', row: 'seria', text: 'a mea', was: 'altceva' }), /schimbată între timp/, 'doi lideri în aceeași căsuță: al doilea află');
  assert.equal(applyPlanOp(P, { op: 'yearCell', day: '2027-03-07', row: 'seria', text: 'a mea', was: 'O serie \n nouă' }), null);
  assert.equal(applyPlanOp(P, { op: 'yearCell', day: '2027-03-07', row: 'seria', text: '' }), null); assert.ok(!('seria' in P.yearGrid['2027-03-07']), 'golită = ștearsă');
  assert.match(applyPlanOp(P, { op: 'yearCell', day: '2027-3-7', row: 'seria', text: 'x' }), /Zi invalidă/);
  assert.match(applyPlanOp(P, { op: 'yearCell', day: '2027-03-07', row: 'nu-exista', text: 'x' }), /Rândul nu există/);
  assert.equal(applyPlanOp(P, { op: 'yearCell', day: '2027-03-07', row: 'anunturi', text: 'x'.repeat(2900) }), null); assert.equal(P.yearGrid['2027-03-07'].anunturi.length, 2000);
  // a day added by hand, and taken out
  assert.equal(applyPlanOp(P, { op: 'yearCell', day: '2027-12-25', pin: true }), null); assert.deepEqual(P.yearGrid['2027-12-25'], {});
  applyPlanOp(P, { op: 'yearCell', day: '2027-12-25', row: 'special', text: 'Crăciun' });
  assert.match(applyPlanOp(P, { op: 'yearCell', day: '2027-12-25', pin: false }), /Șterge întâi/, 'o zi cu ceva scris nu dispare dintr-o apăsare');
  applyPlanOp(P, { op: 'yearCell', day: '2027-12-25', row: 'special', text: '' });
  assert.equal(applyPlanOp(P, { op: 'yearCell', day: '2027-12-25', pin: false }), null); assert.ok(!('2027-12-25' in P.yearGrid));
  // „Anulează” from the history puts the cell back
  applyLogged(P, { op: 'yearCell', day: '2027-03-14', row: 'seria', text: 'întâi' }); applyLogged(P, { op: 'yearCell', day: '2027-03-14', row: 'seria', text: 'apoi' });
  const e = P.log.at(-1); assert.match(e.text, /Anul pe o pagină/); assert.ok(e.undo);
  assert.equal(undoLogged(P, e.id, { kind: 'om', name: 'Lider' }), null); assert.equal(P.yearGrid['2027-03-14'].seria, 'întâi');
});

test('anul: titlul predicii ajunge și în programul zilei, dar niciodată peste un titlu scris acolo', () => {
  const P = plan(), sermon = id => P.services.find(s => s.id === id).items.find(i => i.kind === 'sermon').title;
  applyPlanOp(P, { op: 'yearCell', day: '2027-01-10', row: 'predica', text: 'Primul titlu', id: 's1' }); assert.equal(sermon('s1'), 'Primul titlu', '„Predică” se înlocuiește');
  applyPlanOp(P, { op: 'yearCell', day: '2027-01-10', row: 'predica', text: 'Titlu corectat', id: 's1' }); assert.equal(sermon('s1'), 'Titlu corectat', 'cât e tot cel venit din an, se ține la zi');
  applyPlanOp(P, { op: 'yearCell', day: '2027-01-24', row: 'predica', text: 'Altul', id: 's5' }); assert.equal(sermon('s5'), 'Titlu pus în program', 'un titlu scris în program rămâne');
  applyPlanOp(P, { op: 'yearCell', day: '2027-02-07', row: 'predica', text: 'Nu aici', id: 's1' }); assert.equal(sermon('s1'), 'Titlu corectat', 'programul altei zile nu e atins');
  applyPlanOp(P, { op: 'yearCell', day: '2027-01-10', row: 'seria', text: 'O serie', id: 's1' }); assert.equal(sermon('s1'), 'Titlu corectat', 'doar rândul cu titlul predicii');
  P.services.find(x => x.id === 's1').items.push({ id: 'i9', kind: 'sermon', title: 'Predică' });
  applyPlanOp(P, { op: 'yearCell', day: '2027-01-10', row: 'predica', text: 'Două predici', id: 's1' }); assert.equal(sermon('s1'), 'Titlu corectat', 'cu două predici în program nu ghicește care');
});

test('anul: rândurile sunt ale bisericii; cele de pornire sunt cele zece din tabel', () => {
  const P = plan(), R0 = yearRowsOf(P);
  assert.equal(R0.length, 10); assert.deepEqual(R0.map(r => r.kind).filter(k => k !== 'text'), ['sermon', 'away']); assert.ok(R0.every(r => Object.hasOwn(YEAR_KINDS, r.kind)));
  assert.equal(applyPlanOp(P, { op: 'yearRows', rows: [{ id: 'seria', name: '  Seria mare ' }, { id: 'seria', name: 'Dublură de id', kind: 'away' }, { name: 'Pe post', kind: 'post', pos: 'p1' },
    { name: 'Post șters', kind: 'post', pos: 'nu-mai-e' }, { name: '', kind: 'text' }, { id: 'RĂU', name: 'Fel necunoscut', kind: 'altceva' }] }), null);
  const R = yearRowsOf(P);
  assert.deepEqual(R.map(r => r.name), ['Seria mare', 'Dublură de id', 'Pe post', 'Post șters', 'Fel necunoscut'], 'un rând fără nume cade');
  assert.equal(R[0].id, 'seria', 'id-ul rămâne, deci și ce era scris în rând'); assert.equal(new Set(R.map(r => r.id)).size, R.length, 'fiecare rând are id-ul lui');
  assert.ok(R.every(r => /^[a-z0-9]{1,12}$/.test(r.id)));
  assert.deepEqual([R[2].kind, R[2].pos, R[3].kind, R[3].pos, R[4].kind], ['post', 'p1', 'text', undefined, 'text'], 'un post care nu mai există devine text');
  assert.match(applyPlanOp(P, { op: 'yearRows', rows: [] }), /măcar un rând/);
  assert.equal(applyPlanOp(P, { op: 'yearRows', rows: Array.from({ length: 30 }, (_, i) => ({ name: 'R' + i })) }), null); assert.equal(yearRowsOf(P).length, 16);
  // who may: writing in the year is the leaders'; the rows are a whole-church leader's
  const lead = { role: 'leader', leads: ['Echipa A'] }, all = { role: 'leader', leads: [] };
  assert.equal(mayDo(lead, { op: 'yearCell' }, P), ''); assert.match(mayDo(lead, { op: 'yearRows' }, P), /lider al întregii biserici/); assert.equal(mayDo(all, { op: 'yearRows' }, P), '');
  assert.equal(mayDo({ admin: true }, { op: 'yearRows' }, P), ''); assert.notEqual(mayDo({ role: 'member', person: 'v1' }, { op: 'yearCell' }, P), '', 'un voluntar nu scrie în an');
});

test('anul: pagina doar desenează și trimite operații care există; apare doar în aspectul ales, pe calculator', () => {
  const html = pub('planning.html'), js = pub('anul.js'), core = pub('anul-core.js'), css = pub('atelier.css'), rules = readFileSync(fileURLToPath(new URL('../src/plan.js', import.meta.url)), 'utf8');
  assert.match(html, /\['an', 'Anul pe o pagină', \{ v: 'an', atOnly: 1 \}\]/, 'locul din meniu, doar în aspectul ales');
  assert.match(html, /sub0\?\.\[2\]\.v === 'an' && !AT\(\) \? d\.subs\[0\]/, '„Ca înainte” și telefonul nu ajung la el');
  assert.match(html, /id="v-an"/); assert.match(html, /id="anLine"/, 'pagina programului arată ce e scris pentru ziua lui');
  assert.match(html, /anTyping\(root\)\) \{ anLater = true; return; \}/, 'pagina nu se redesenează sub cine scrie');
  for (const src of [js, core]) { assert.doesNotMatch(src, /\bfetch\(|localStorage|XMLHttpRequest/, 'nu vorbește cu serverul și nu ține nimic'); }
  assert.doesNotMatch(core, /document\.|window\./, 'partea de socoteală e pură');
  const ops = [...new Set([...js.matchAll(/op: '(\w+)'/g)].map(m => m[1]))].sort();
  assert.deepEqual(ops, ['addService', 'assign', 'yearCell', 'yearRows']);
  for (const o of ops) assert.match(rules, new RegExp(`case '${o}'`), o + ' există în plan.js');
  assert.match(js, /c\.act\.cannot\(/, 'un refuz (zi blocată) nu lasă în urmă un program gol');
  assert.match(js, /contenteditable="plaintext-only" role="textbox"/); assert.match(js, /aria-label="\$\{esc\(row\.name \+ ', ' \+ long\(col\.day\)\)\}"/, 'fiecare căsuță își spune rândul și ziua');
  assert.match(css, /html\.at\.ui2\.og #v-an \.an-lab \{ position: sticky; left: 0;/, 'numele rândurilor rămân la vedere'); assert.match(css, /@page anul \{ size: A4 landscape/);
  assert.match(css, /html\.at\.an-print-on body > \*:not\(#anPrint\) \{ display: none !important; \}/, 'pe hârtie: doar foile anului');
  assert.equal(readFileSync(fileURLToPath(new URL('../../web/core/plan.js', import.meta.url)), 'utf8'), rules, 'cp apps/local-hub/src/plan.js apps/web/core/plan.js');
  assert.equal(readFileSync(fileURLToPath(new URL('../../../supabase/functions/_shared/plan.js', import.meta.url)), 'utf8'), rules, 'copia din funcția online rămâne identică (nepusă pe server fără acord)');
});
