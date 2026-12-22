import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyPlanOp } from '../src/plan.js';
import { outline, draftRows } from '../../web/dictate.js';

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
