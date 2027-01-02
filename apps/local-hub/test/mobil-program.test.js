import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyPlanOp } from '../src/plan.js';
import { outline, draftRows, whoAndNote } from '../../web/dictate.js';

// 📱 The program on the phone (Reverb Mobil v3, 22 Dec 2026). Made-up data only.
const URL_OK = 'https://exemplu.supabase.co/storage/v1/object/public/prezentari/c1/s/f-predica.pptx';
const plan = () => ({ departments: [], volunteers: [], services: [{ id: 's', date: '2026-12-27T10:00:00Z', items: [
  { id: 'a', kind: 'sermon', title: 'Mesaj', minutes: 30, incoming: { name: 'Predica.pptx', url: URL_OK } },
  { id: 'b', kind: 'song', title: 'Cântare de probă', songId: 's1', key: 'G', minutes: 5 },
  { id: 'c', kind: 'other', title: 'Rugăciune', minutes: 3, incoming: { file: 'local.pdf', from: 'Om de Probă', at: '2026-12-20T10:00:00Z' } }] }] });

test('📎 a change of the program never loses the presentation waiting on a moment (it was lost before 22 Dec)', () => {
  const P = plan(), base = structuredClone(P.services[0].items), mine = structuredClone(base);
  mine[1].key = 'A'; [mine[0], mine[2]] = [mine[2], mine[0]];                       // a new key and a new order, as from the phone
  assert.equal(applyPlanOp(P, { op: 'setItems', id: 's', base, items: mine }), null);
  const by = Object.fromEntries(P.services[0].items.map(x => [x.id, x]));
  assert.deepEqual(by.a.incoming, { name: 'Predica.pptx', url: URL_OK }); assert.equal(by.b.key, 'A');
  assert.deepEqual(by.c.incoming, { file: 'local.pdf', from: 'Om de Probă', at: '2026-12-20T10:00:00Z' }, 'what the church computer wrote stays as it is');
  const bare = P.services[0].items.map(({ incoming, ...x }) => x);                    // a list sent without the links (an older page)
  assert.equal(applyPlanOp(P, { op: 'setItems', id: 's', items: bare }), null); assert.equal(P.services[0].items.find(x => x.id === 'a').incoming.url, URL_OK);
});

test('📎 a link written by a page is accepted only from the church\'s own file place, with a known kind of file', () => {
  for (const bad of [{ name: 'x.pptx', url: 'https://exemplu.com/x.pptx' }, { name: 'x.exe', url: URL_OK }, { name: 'x.pptx', url: URL_OK + '?a=1' }, { name: 'x.pptx', url: 'javascript:alert(1)' }]) {
    const P = plan(), items = structuredClone(P.services[0].items); items[1].incoming = bad;
    assert.equal(applyPlanOp(P, { op: 'setItems', id: 's', items }), 'Fișier neacceptat.'); assert.equal(P.services[0].items[1].incoming, undefined);
  }
  const P = plan(), items = structuredClone(P.services[0].items); items[1].incoming = { name: 'Foaie.pdf', url: URL_OK.replace('f-predica.pptx', 'foaie.pdf'), altceva: 1 };
  assert.equal(applyPlanOp(P, { op: 'setItems', id: 's', items }), null); assert.deepEqual(Object.keys(P.services[0].items[1].incoming), ['name', 'url']);
});

test('≋ a dictated program: titles come only from the library; an unknown or doubtful title stops the adding', () => {
  const lib = [{ title: 'Mii de laude', key: 'G', local_id: 's1' }, { title: 'Cântarea a doua', key: 'D', local_id: 's2' }, { title: 'Lumină în noapte', key: 'Am', local_id: 's3' }, { title: 'Mii de mulțumiri', key: 'C', local_id: 's9' }];
  const rows = draftRows(outline('Închinare, cântarea Mii de laude, cântarea a doua, cântarea lumina in noapte, predică cu Om de Probă, anunțuri: duminică la ora 10, repetiție joi la ora 19', lib));
  assert.deepEqual(rows.map(r => [r.kind, r.title, r.key || r.leader || '', r.act || '']), [['song', 'Mii de laude', 'G', 'Închinare'], ['song', 'Cântarea a doua', 'D', ''], ['song', 'Lumină în noapte', 'Am', ''], ['sermon', 'Predică', 'Om de Probă', 'Mesaj'], ['announcement', 'Anunțuri', '', '']]);
  assert.equal(rows[4].news, 'duminică la ora 10\nrepetiție joi la ora 19'); assert.equal(rows[0].songId, 's1');
  assert.deepEqual(outline('închinare cântarea mii de laude cântarea Lumină în noapte predică anunțuri', lib).map(x => x.title || x.act), ['Închinare', 'Mii de laude', 'Lumină în noapte', 'Predică', 'Anunțuri'], 'without commas too');
  const doubt = outline('cântarea Mii de, cântarea Nu există, cântarea Lumină', lib);
  assert.deepEqual(doubt.map(x => x.unknown || x.title), ['Mii de', 'Nu există', 'Lumină în noapte']); assert.equal(doubt[0].many, 2); assert.equal(draftRows(doubt), null, 'nothing is added while a title is not settled');
  assert.deepEqual(outline('', lib), []); assert.deepEqual(draftRows(outline('Închinare', lib)), [{ kind: 'other', title: 'Închinare', minutes: 0 }]);
});

test('≋ dictation, 29 Dec: moments known by name, the person put on the moment, a close title marked, and adding with a title not found', () => {
  const lib = [{ title: 'Mii de laude', key: 'G', local_id: 's1' }, { title: 'Tată, Te laud și-Ți cânt mereu.', key: '', local_id: 's2' }, { title: 'Fii onorat / Lumină în noapte', key: 'Am', local_id: 's3' },
    { title: 'Rugăciune de seară', key: 'D', local_id: 's4' }, { title: 'Mii de mulțumiri (Cântăm cu toții)', key: 'C', local_id: 's9' }];
  const people = ['Probă Ana', 'Om de Probă'];
  const r = outline('mii de laude. Îndemn Ion Test. Tată te laud și îți cânt mereu. Predică ana probă. Încheiere Ion Test câteva lucruri despre viziune la anunțuri', lib, { people });
  assert.deepEqual(r.map(x => [x.kind, x.title, x.leader || '', x.notes || '']), [['song', 'Mii de laude', '', ''], ['other', 'Îndemn', 'Ion Test', ''], ['song', 'Tată, Te laud și-Ți cânt mereu.', '', ''],
    ['sermon', 'Predică', 'Probă Ana', ''], ['other', 'Încheiere', 'Ion Test', 'câteva lucruri despre viziune la anunțuri']]);
  assert.equal(r[2].said, 'Tată te laud și îți cânt mereu', 'a close title says what was heard'); assert.equal(draftRows(r)[2].said, undefined, 'the mark does not go into the program');
  assert.deepEqual(outline('cântarea Tată, Te laud și-Ți cânt mereu, cântarea lumină în noapte, cântarea cântăm cu toții, rugăciune de seară, rugăciune', lib).map(x => x.songId || x.title), ['s2', 's3', 's9', 's4', 'Rugăciune'], 'a comma inside a title, the other names of a song, a song that begins like a moment');
  assert.deepEqual(outline('cântarea mii de laude îndemn Ion Test poezie Ana Test anunțuri Ion Test', lib).map(x => [x.title, x.leader || '']), [['Mii de laude', ''], ['Îndemn', 'Ion Test'], ['Poezie', 'Ana Test'], ['Anunțuri', 'Ion Test']], 'without points');
  assert.deepEqual(whoAndNote('cu Om de Probă despre har', people), { leader: 'Om de Probă', notes: 'despre har' }); assert.deepEqual(whoAndNote('ana test', []), { leader: 'ana test', notes: '' });
  assert.deepEqual(whoAndNote('despre cum ne rugăm unii pentru alții', []), { leader: '', notes: 'despre cum ne rugăm unii pentru alții' });
  const u = outline('Închinare, cântarea Mii de laude, cântarea Mii de multe, cântarea Nu există deloc, predică', lib);
  assert.ok(u[2].maybe.some(c => c.id === 's9'), 'the closest titles are offered');
  assert.equal(outline('cântarea Mii de multumire', lib)[0].songId, 's9', 'one letter away from a single title: taken, and marked');
  assert.equal(draftRows(u), null, 'nothing is added by itself');
  assert.deepEqual(draftRows(u, { unknown: 'skip' }).map(x => x.title), ['Mii de laude', 'Predică']);
  const plain = draftRows(u, { unknown: 'plain' }); assert.deepEqual(plain.map(x => [x.kind, x.title]), [['song', 'Mii de laude'], ['other', 'Mii de multe'], ['other', 'Nu există deloc'], ['sermon', 'Predică']]);
  assert.match(plain[1].notes, /negăsită/); assert.equal(plain[3].act, 'Mesaj');
  const picked = outline('cântarea Mii de multe', lib, { picks: new Map([['mii de multe', 's9']]) }); assert.equal(picked[0].songId, 's9', 'the song the leader chose from the suggestions');
});

test('📱 the page: real data only; what waits for the server is hidden, not simulated', () => {
  const html = fs.readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8'), dj = fs.readFileSync(new URL('../../web/dictate.js', import.meta.url), 'utf8');
  assert.match(html, /const LIVE_CURSOR=false, MOMENT_FILES=false;/, 'both wait for the church computer and the server; switch on only after supabase/ciorne/live-cursor.sql is approved');
  assert.match(html, /\$\{LIVE_CURSOR&&!isOver\(s\)\?'<button data-follow>/); assert.match(html, /MOMENT_FILES\?\[\['media'/);
  for (const sim of ['__FIX', 'exerciseBytes', 'momentTest', 'Live simulat', 'liveDemo', 'musicDemo', 'Control de probă']) { assert.ok(!html.includes(sim), sim); assert.ok(!dj.includes(sim), sim); }
  assert.doesNotMatch(html, /setInterval\(advance/, 'the live place is never advanced on a timer');
  assert.match(html, /function saveDirect[\s\S]{0,900}snack\(label,'Anulează'/, 'every direct change can be undone');
  assert.match(html, /const writable=s=>s && canProgram\(\) && !isOver\(s\);/); assert.match(html, /\$\{pe\?`<button class="qGrip"/, 'only who writes the program gets the handle');
  assert.doesNotMatch(dj, /fetch\(|localStorage|sb\./, 'the dictation reads the library the page already holds and saves only through the page');
  assert.ok(fs.existsSync(new URL('../../../supabase/ciorne/live-cursor.sql', import.meta.url))); 
  assert.ok(!fs.readdirSync(new URL('../../../supabase/migrations/', import.meta.url)).some(f => /live_cursor/.test(f)), 'the table is a draft, not a migration');
});

test('📱 the program on the phone: big part titles, spoken moments look different, announcements are written in place', () => {
  const pg = fs.readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
  for (const w of ["class=\"qRow${song?'':' qTalk qK-'", 'data-pt="new"', 'function editPoint(s,b)', "news:pts.join('\\n')", 'data-deck', ".qFront button.rs-part{background:none", 'el.hidden=hide']) assert.ok(pg.includes(w), w);
  assert.ok(!/Adaugă un anunț[^<]*[\u{1F300}-\u{1FAFF}]/u.test(pg));
});

test('🎤 the voices of one song: kept on the song only, a few clean names per part, shown on the phone', () => {
  const P = plan(), items = structuredClone(P.services[0].items);
  items[1].voices = { solist: ['Ana', 'Ana', ''], alto: ['Ioana'], tenor: [], sustinere: Array.from({ length: 12 }, (_, i) => 'Om ' + i), altceva: ['x'] };
  items[0].voices = { solist: ['Ana'] };                                                // a sermon has no voices
  assert.equal(applyPlanOp(P, { op: 'setItems', id: 's', items }), null);
  const by = Object.fromEntries(P.services[0].items.map(x => [x.id, x]));
  assert.deepEqual(Object.keys(by.b.voices), ['solist', 'alto', 'sustinere']); assert.deepEqual(by.b.voices.solist, ['Ana']); assert.equal(by.b.voices.sustinere.length, 8);
  assert.ok(!('voices' in by.a));
  const pg = fs.readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
  for (const w of ['data-voices', 'function chooseVoices(s,i)', "saveDirect(s,list,'Voci salvate')"]) assert.ok(pg.includes(w), w);
});

test('📱 an open program is alone on the phone screen, with the other dates as tabs', () => {
  const pg = fs.readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
  for (const w of ['const oneProgram = last =>', '#gList.one>:not(details[open]):not(.svcTabs){display:none}', 'data-tab=""', "G.open.delete(d.dataset.svc)"]) assert.ok(pg.includes(w), w);
});

test('📱 the team of a program on the phone: departments with big titles, places grouped by the teams inside', () => {
  const pg = fs.readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
  for (const w of ['bySub as subsOf', 'const groups = subsOf(dep)', '<div class="subT">${esc(sub)}</div>', 'class="slot many"', 'data-remind=']) assert.ok(pg.includes(w), w);
});

