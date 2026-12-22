import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FEATURES } from '../src/plan.js';
import { MIN, THEMES, LEADER_THEMES, OPEN, isOpen, openRound, cleanAnswer, putAnswer, mineOf, formOf, summaryOf, numbersOf, pastOf } from '../public/feedback-core.js';

// 💬 Feedback după program (22 Dec 2026). Made-up data only.
const NOW = new Date('2026-12-22T18:00:00Z'), ID = 'runda-de-proba-1', KEY = 'cheie-de-proba-0123456789';
const svc = { id: 's1', title: 'Program de probă', date: '2026-12-20T16:00:00.000Z' };
const round = () => openRound([], svc, { days: 7, id: ID, key: KEY }, NOW);
const dev = n => 'semn-de-dispozitiv-' + String(n).padStart(4, '0');

test('feedback: o rundă se deschide pentru un program, o singură dată, și se închide singură', () => {
  const r = round(); assert.equal(r.title, 'Program de probă'); assert.equal(r.date, '2026-12-20'); assert.deepEqual(r.answers, []);
  assert.equal(r.until, '2026-12-29T18:00:00.000Z'); assert.ok(isOpen(r, NOW)); assert.ok(!isOpen(r, new Date('2026-12-30T00:00:00Z')));
  assert.match(openRound([r], svc, { id: 'runda-de-proba-2', key: KEY }, NOW), /deja deschis/);
  assert.equal(typeof openRound([{ ...r, closed: NOW.toISOString() }], svc, { id: 'runda-de-proba-2', key: KEY }, NOW), 'object', 'după închidere se poate cere din nou');
  assert.equal(openRound([], null, { id: ID, key: KEY }, NOW), 'Alege programul');
  assert.equal(openRound([], svc, { id: ID, key: 'scurt' }, NOW), 'Rundă fără cheie');
  assert.equal(openRound([], svc, { days: 900, id: ID, key: KEY }, NOW).until, '2027-01-21T18:00:00.000Z', 'cel mult 30 de zile');
});

test('feedback: răspunsul e curățat și nu poartă niciun nume', () => {
  const c = cleanAnswer({ role: 'echipa', name: 'Om de Probă', phone: '0700', notes: { pregatire: 4, tehnic: 9, buget: 5, altceva: 3, comunicare: '2' }, why: { comunicare: '  Am aflat   târziu.  ', buget: 'x' }, keep: ' Rugăciunea. ', change: '', extra: 'x' });
  assert.deepEqual(c, { role: 'echipa', notes: { pregatire: 4, comunicare: 2 }, why: { comunicare: 'Am aflat târziu.' }, keep: 'Rugăciunea.' }, 'doar temele echipei, note 1–5, fără nume și fără câmpuri străine');
  assert.deepEqual(cleanAnswer({ role: 'lider', notes: { buget: 5 } }).notes, { buget: 5 }, 'liderul are două teme în plus');
  assert.match(cleanAnswer({ notes: { tehnic: 0 } }), /gol/); assert.match(cleanAnswer({}), /gol/);
  assert.equal(cleanAnswer({ why: { tehnic: 'x'.repeat(5000) } }).why.tehnic.length, 600);
});

test('feedback: un om are un singur răspuns, pe care îl poate schimba până la închidere', () => {
  const r = round();
  assert.equal(putAnswer(r, dev(1), { notes: { tehnic: 2 } }, NOW), null); assert.equal(putAnswer(r, dev(1), { notes: { tehnic: 5 }, keep: 'Tot.' }, NOW), null);
  assert.equal(r.answers.length, 1); assert.deepEqual(mineOf(r, dev(1)), { role: 'echipa', notes: { tehnic: 5 }, why: {}, keep: 'Tot.' }); assert.equal(mineOf(r, dev(2)), null);
  assert.match(putAnswer(r, 'scurt', { notes: { tehnic: 2 } }, NOW), /semn/);
  assert.match(putAnswer(r, dev(2), { notes: { tehnic: 2 } }, new Date('2027-01-05T00:00:00Z')), /închis/);
  r.closed = NOW.toISOString(); assert.match(putAnswer(r, dev(2), { notes: { tehnic: 2 } }, NOW), /închis/); assert.equal(r.answers.length, 1);
});

test('feedback: liderii văd rezultatul abia de la trei răspunsuri, fără nimic care să arate cine a scris', () => {
  const r = round();
  putAnswer(r, dev(1), { notes: { pregatire: 5, comunicare: 2, tehnic: 4 }, why: { comunicare: 'Zeta: prea târziu.' }, change: 'Anunțăm din timp.' }, NOW);
  putAnswer(r, dev(2), { notes: { pregatire: 4, comunicare: 1, tehnic: 5 }, why: { comunicare: 'Alfa: n-am știut.' }, change: 'anunțăm din timp.', keep: 'Repetiția.' }, NOW);
  let s = summaryOf(r, NOW); assert.equal(s.count, 2); assert.equal(s.enough, false); assert.deepEqual([s.themes, s.keep, s.change, s.stop, s.lowest], [[], [], [], [], []], 'sub trei: doar câți au răspuns');
  putAnswer(r, dev(3), { role: 'lider', notes: { pregatire: 3, comunicare: 2, buget: 4 }, stop: 'Probe în timpul repetiției.' }, NOW);
  s = summaryOf(r, NOW); assert.equal(s.count, 3); assert.equal(s.enough, true); assert.equal(MIN, 3);
  const t = id => s.themes.find(x => x.id === id);
  assert.equal(t('pregatire').avg, 4); assert.equal(t('comunicare').avg, 1.7); assert.deepEqual(t('comunicare').spread, [1, 2, 0, 0, 0]);
  assert.equal(t('tehnic').avg, null, 'o temă cu două note nu arată media'); assert.equal(t('tehnic').n, 2);
  assert.equal(t('buget').avg, null); assert.ok(!t('decizii'), 'tema liderilor fără niciun răspuns nu apare');
  assert.deepEqual(s.lowest, ['comunicare'], 'doar temele sub 4, cel mult două'); assert.deepEqual(t('comunicare').why, ['Alfa: n-am știut.', 'Zeta: prea târziu.'], 'rândurile sunt în ordine alfabetică, nu în ordinea sosirii');
  assert.deepEqual(s.change, ['anunțăm din timp.'], 'același rând scris de doi apare o dată'); assert.deepEqual(s.stop, ['Probe în timpul repetiției.']);
  const out = JSON.stringify(s); assert.ok(!out.includes('semn-de-dispozitiv') && !out.includes(KEY) && !out.includes('"role"'), 'nici semnul dispozitivului, nici cheia, nici cine e lider');
  const f = JSON.stringify(formOf(r, NOW)); assert.ok(!f.includes('Alfa') && !f.includes(KEY) && !f.includes('answers'), 'cine răspunde primește doar întrebările');
  assert.equal(formOf(r, NOW).themes.length, THEMES.length); assert.equal(LEADER_THEMES.length, 2); assert.deepEqual(OPEN.map(o => o[0]), ['keep', 'change', 'stop']);
});

test('feedback: cifrele vin din program, iar feedback se cere doar pentru ce a trecut', () => {
  assert.deepEqual(numbersOf({ items: [{ kind: 'song', minutes: 4 }, { kind: 'sermon', minutes: 30 }, { kind: 'song' }], assignments: { 'p1#0': { volunteer: 'v1', status: 'confirmed' }, 'p2#0': { volunteer: 'v1', status: 'pending' }, 'p3#0': { volunteer: 'v2', status: 'pending' } } }),
    { moments: 3, songs: 2, minutes: 34, team: 2, confirmed: 1 });
  assert.equal(numbersOf(null), null);
  const list = pastOf([svc, { id: 's2', title: 'Viitor', date: '2026-12-27T08:00:00Z' }, { id: 's3', title: 'Arhivat', date: '2026-12-01T08:00:00Z', archived: true }, { id: 's4', title: 'Mai vechi', date: '2026-12-13T08:00:00Z' }], NOW);
  assert.deepEqual(list.map(s => s.id), ['s1', 's4'], 'cele trecute, cel mai nou primul');
});

test('feedback: funcția e oprită până o pornește biserica, răspunsurile nu intră în plan și nu pleacă de pe calculator', () => {
  assert.ok(FEATURES.feedback);
  const server = fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8');
  assert.match(server, /p === '\/api\/program-feedback'\) \{[^\n]*\n\s+if \(!checkLeader\(req\) \|\| req\.viaDoor\)/, 'rezultatul: doar liderii, doar din rețeaua bisericii');
  assert.match(server, /const FB_FILE = path\.join\(DATA_DIR, 'feedback\.json'\)/); assert.doesNotMatch(server, /db\.plan\.feedback|plan\.feedback\b/);
  assert.doesNotMatch(server, /LEAD_KEYS = \[[^\]]*'feedback'/);
  assert.match(server, /if \(!on\) return json\(res, 400/); assert.match(server, /safeEq\(o\.k, r\.key\)/); assert.match(server, /feedback-\$\{r\.id\}\.json/, 'ștergerea merge în coș');
  const html = fs.readFileSync(new URL('../public/planning.html', import.meta.url), 'utf8');
  assert.match(html, /k !== 'fb' \|\| churchProfile\(P\)\.on\.includes\('feedback'\)/);
  const js = fs.readFileSync(new URL('../public/feedback.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /name=|"name"|telefon:/i, 'formularul nu cere nume'); assert.match(js, /\/api\/program-feedback\/answer/);
});
