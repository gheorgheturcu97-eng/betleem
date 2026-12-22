// 📋 Desfășurătorul pe care îl citesc oamenii (22 Dec 2026): a program written for the projection (a moment for every
// „lights out”) is read as parts, moments with who leads them, and the cue as a note under the moment before it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { runSheet, runSheetHtml, isCue, plainTitle, RUNSHEET_CSS } from '../public/runsheet.js';

const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const off = () => ({ kind: 'other', title: '⬛ Stingem luminile', minutes: 0, light: 'r-stins' });
const svc = { date: '2026-12-20T18:00:00', items: [
  { kind: 'other', title: '✨ Afișul, la început', minutes: 0, act: 'Deschidere', light: 'r-stins' },
  { kind: 'other', title: '⏱ Timer: Începem în…', minutes: 5, countdown: { minutes: 5 } }, off(),
  { kind: 'song', title: 'Prima cântare', minutes: 4, key: 'D', songId: 's1', leader: 'Ana', cues: [{ team: 'Copii', text: 'intră din spate' }] }, off(), off(),
  { kind: 'other', title: 'Poezie (Ionuț)', minutes: 3, act: 'Actul I', leader: 'Ionuț' }, off(),
  { kind: 'song', title: '', minutes: 5, key: 'F#', songId: 's2' },
  { kind: 'sermon', title: 'Cuvântul s-a făcut trup', minutes: 35, act: 'Actul II', leader: 'pastorul', notes: 'cu traducere' },
  { kind: 'announcement', title: 'Anunțuri', minutes: 3, news: '• cardul participantului\n• duminica viitoare' },
  { kind: 'other', title: 'Copiii urcă', minutes: 0 }, off(),
] };

test('📋 a cue moment becomes a note under the moment before it; the same cue is not said twice', () => {
  const sh = runSheet(svc, { songTitle: it => ({ s2: 'A doua cântare' })[it.songId] });
  assert.equal(svc.items.length, 13); assert.equal(sh.moments, 7); assert.equal(sh.songs, 2);
  const rows = sh.rows.filter(r => r.type === 'row');
  assert.deepEqual(rows.map(r => r.title), ['Afișul, la început', 'Timer: Începem în…', 'Prima cântare', 'Poezie (Ionuț)', 'A doua cântare', 'Cuvântul s-a făcut trup', 'Anunțuri']);
  assert.deepEqual(rows[1].notes, ['Stingem luminile']);
  assert.deepEqual(rows[2].notes, ['Stingem luminile'], 'two „lights out” in a row are one note');
  assert.deepEqual(rows[6].notes, ['• cardul participantului', '• duminica viitoare', 'Copiii urcă', 'Stingem luminile']);
  assert.deepEqual(rows[5].notes, ['cu traducere'], 'the moment\'s own note comes first');
});

test('📋 the parts of the program are its headings; the first moment of a part stays a row even when it is only a cue', () => {
  const sh = runSheet(svc);
  assert.deepEqual(sh.rows.filter(r => r.type === 'part').map(r => r.title), ['Deschidere', 'Actul I', 'Actul II']);
  assert.equal(sh.rows[0].type, 'part'); assert.equal(sh.rows[1].title, 'Afișul, la început');
  assert.equal(isCue(svc.items[0]), true); assert.equal(isCue(svc.items[1]), false, 'a countdown is a moment');
  assert.equal(isCue({ kind: 'other', title: 'Bun venit', minutes: 0, leader: 'Ana' }), false, 'somebody leads it');
  assert.equal(isCue({ kind: 'song', title: 'x', minutes: 0 }), false);
});

test('📋 songs are counted, the leader is not repeated when the title already names him, the hours add up', () => {
  const sh = runSheet(svc), rows = sh.rows.filter(r => r.type === 'row');
  assert.deepEqual(rows.filter(r => r.n).map(r => [r.label, r.who, r.key]), [['Piesa 1', 'Ana', 'D'], ['Piesa 2', '', 'F#']]);
  assert.equal(rows[3].who, '', '„Poezie (Ionuț)” already says who');
  assert.equal(rows[5].label, 'Predică'); assert.equal(rows[6].label, '', '„Anunțuri” is already the title');
  assert.equal(rows[4].title, '', 'a song without a title and without the library: the label stands for it');
  assert.deepEqual([sh.start, rows[2].at, rows[5].at, sh.end, sh.total], ['18:00', '18:05', '18:17', '18:55', 55]);
  assert.equal(plainTitle('⬛  Stingem   luminile'), 'Stingem luminile'); assert.equal(plainTitle('▶ [HQ] Film'), '[HQ] Film');
  assert.equal(JSON.stringify(svc.items[2]), JSON.stringify(off()), 'the program itself is not changed');
});

test('📋 the page: clean by default; hours, key and structure, and the cues of the teams only when asked', () => {
  const esc = x => String(x).replace(/</g, '&lt;');
  const sh = runSheet(svc, { structure: () => 'V1 · C×2' });
  const plain = runSheetHtml(sh, {}, esc);
  assert.equal((plain.match(/class="rs-row/g) || []).length, 7); assert.equal((plain.match(/class="rs-part"/g) || []).length, 3);
  assert.ok(!/rs-t"|rs-k"|rs-m"|rs-cue|rs-st/.test(plain), 'nothing extra');
  assert.ok(plain.includes('<b>Prima cântare</b><i>Ana</i><small>Stingem luminile</small>'));
  assert.ok(plain.includes('<b>Piesa 2</b>'), 'an untitled song is named by its number');
  const full = runSheetHtml(sh, { times: true, band: true, cues: true, attr: r => `data-i="${r.i}"` }, esc);
  for (const w of ['<span class="rs-t">18:05</span>', '<span class="rs-k">D</span>', '<span class="rs-m">35 min</span>', 'V1 · C×2', '<b>Copii</b> intră din spate', '<b data-i="3">Prima cântare</b>'])
    assert.ok(full.includes(w), w);
  assert.ok(runSheetHtml(runSheet({ items: [] }), {}, esc).includes('Programul nu e scris încă'));
  assert.ok(runSheetHtml(runSheet({ date: 'x', items: [{ kind: 'other', title: '<b>x', minutes: 0 }] }), {}, esc).includes('&lt;b>x'), 'titles are escaped');
  assert.ok(RUNSHEET_CSS.includes('.rs-row'));
});

test('📋 the same sheet everywhere: the page printed from the computer, the phone, and its PDF', () => {
  assert.equal(rd('../../web/core/runsheet.js'), rd('../public/runsheet.js'), 'cp apps/local-hub/public/runsheet.js apps/web/core/runsheet.js');
  const print = rd('../public/print.html'), phone = rd('../../web/index.html');
  assert.ok(print.includes("from '/runsheet.js'") && print.includes('runSheetHtml(sheet, o, esc)') && !print.includes('<table>'));
  for (const id of ['oTimes', 'oBand', 'oCues', 'oTeam', 'oChords']) assert.ok(print.includes(`id="${id}"`), id);
  assert.ok(phone.includes("from './core/runsheet.js'"));
  assert.ok(phone.includes('pedit ? prog + add : sheet'), 'the phone reads the sheet; who writes the program presses Editează');
  assert.ok(/async function programPdf\(s, v = 'simplu'\)/.test(phone) && phone.includes('const sheet = runSheet(s, { news: parseNews'));
  assert.ok(!phone.includes('DESFĂȘURĂTOR (continuare)'), 'the old timeline is gone from the PDF');
});
