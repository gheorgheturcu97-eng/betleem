// 📝 a concert written as notes → the program for Planificare (src/program-text.js). Names are made up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readProgram, looksLikeProgram, parseRoDate, sameTitle } from '../src/program-text.js';

const NOTES = `// 01. 10. 2026
CONCERT de proba 2026
Tema: lumina

1. Veniți cu bucurie - flashmob cu copiii 70 bmp D apoi E
Refren x1 în D
Strofa 1

Psalmul 23:1-3 înregistrat

* ACT I: DRAMĂ & MUSICAL (frici)
* poezie copilul (Andrei) // un copil întreabă de ce
Strofe de poezie, fără nimic special
Și încă un vers

* Cântec de seară 120 bpm 2/4 F#
* singurătate - monolog bunica (sora Maria)
* personaj: bunica, telefon fix (deadline Ioana 1 nov)
Monolog de Crăciun
BUNICA: Alo?! E cineva?
Lumina închisă (comandă din Ableton)

2. [Tu](http://2.tu/)-mi ești cântarea (Ana) ? bpm 2/4 Am apoi A copii coboară
Cantec de sara - tot refrenul cu copiii

* ACT II: DIALOG ȘI PREDICĂ -30 minute
predică sub formă de dialog
Predică și ministry

* ACT III: COLINDE - 12 min
* 3. Steaua sus- Revers
Intervenție
* 4. Colind vesel (energic)

un microfon tb să fie la Andrei
de luat baterii de rezervă

Piese:
1. Veniți cu bucurie (Dan) 70 bmp D apoi E
Cântec de seară 120 bpm 2/4 F#(Radu)
3. Steaua sus- Revers (Mihai) 158 ¾ A
4. Colind vesel (Ana) 165 bpm 4/4 G#
5. Final cu toții (toți) 124 bpm D
`;
const library = [{ id: 's-steaua', title: 'Steaua sus (Revers)' }, { id: 's-final', title: 'Final cu toții' }];
const fold = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const findSong = t => library.find(s => fold(s.title) === fold(t) || fold(s.title).startsWith(fold(t))) || null;

test('a concert written as notes becomes a program with acts, songs, moments and cues', () => {
  assert.ok(looksLikeProgram(NOTES));
  const r = readProgram(NOTES, { findSong });
  assert.equal(r.title, 'Concert de proba 2026');
  assert.match(r.notes, /Tema: lumina/);
  const t = r.items.map(x => x.title);
  assert.deepEqual(t, ['Veniți cu bucurie', 'Psalmul 23:1-3 înregistrat', 'Poezie copilul', 'Cântec de seară', 'Singurătate - monolog bunica',
    'Tu-mi ești cântarea', 'Cântec de seară', 'Predică sub formă de dialog', 'Steaua sus (Revers)', 'Intervenție', 'Colind vesel', 'Final cu toții']);
  const [open, reading, poem, song, mono, tu, reprise, sermon, steaua, , colind, fin] = r.items;
  // a song: keys one after another, bpm, the structure lines, and the second list fills in who sings
  assert.equal(open.key, 'D-E'); assert.equal(open.leader, 'Dan'); assert.match(open.notes, /70 bpm/); assert.match(open.notes, /Refren x1 în D, Strofa 1/);
  assert.ok(open.cues.some(c => c.team === 'Copii'));
  assert.equal(reading.kind, 'reading'); assert.ok(reading.cues.some(c => c.team === 'Sunet'));
  assert.equal(poem.act, 'Act I · Dramă și musical'); assert.equal(poem.leader, 'Andrei');
  assert.equal(song.leader, 'Radu'); assert.equal(song.key, 'F#'); assert.match(song.notes, /120 bpm, 2\/4/);
  assert.equal(mono.leader, 'sora Maria'); assert.ok(mono.cues.some(c => c.team === 'Lumini'));            // the play's lines are not moments
  assert.equal(tu.key, 'Am-A'); assert.ok(tu.cues.some(c => c.team === 'Copii'));
  assert.equal(reprise.minutes, 2); assert.match(reprise.notes, /tot refrenul/);
  assert.equal(sermon.kind, 'sermon'); assert.equal(sermon.minutes, 30); assert.equal(sermon.act, 'Act II · Dialog și predică');
  assert.equal(steaua.kind, 'song'); assert.equal(steaua.songId, 's-steaua'); assert.equal(steaua.key, 'A'); assert.equal(steaua.leader, 'Mihai');
  assert.equal(colind.key, 'G#'); assert.match(colind.notes, /energic/);
  assert.equal(fin.songId, 's-final');                                                                         // only in the second list: added at the end
  assert.equal(r.items.filter(x => x.act === undefined || !x.act.startsWith('Act III')).length, r.items.length - 1);
  const act3 = r.items.slice(8).reduce((a, x) => a + x.minutes, 0);
  assert.ok(Math.abs(act3 - 12) <= 3, 'Act III keeps about its 12 minutes: ' + act3);
  assert.deepEqual(r.todo.filter(x => !/^personaj/.test(x)), ['un microfon tb să fie la Andrei', 'de luat baterii de rezervă']);
});

test('a short request is not a program', () => {
  assert.equal(looksLikeProgram('Pune 3 cântări de laudă'), false);
  assert.deepEqual(readProgram('').items, []);
});

test('the same title written a little differently', () => {
  assert.ok(sameTitle('Lumina să o umezi', 'Lumina sa o urmezi'));
  assert.ok(!sameTitle('Noel', 'Nu'));
});

test('dates in Romanian, in Romanian time', () => {
  const now = new Date('2026-12-01T10:00:00Z');
  assert.equal(parseRoDate('pune-l pe 20 decembrie la 18', now).date.toISOString(), '2026-12-20T16:00:00.000Z');
  assert.equal(parseRoDate('20.12 ora 18:30', now).date.toISOString(), '2026-12-20T16:30:00.000Z');
  assert.equal(parseRoDate('5 iulie la 10', now).date.toISOString(), '2027-07-05T07:00:00.000Z');          // summer time, next year
  const noHour = parseRoDate('concertul e pe 20 dec', now); assert.equal(noHour.time, false); assert.equal(noHour.date.toISOString(), '2026-12-20T16:00:00.000Z');
  assert.equal(parseRoDate('duminică', now), null);
});
