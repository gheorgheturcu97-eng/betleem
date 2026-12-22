import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
import { FEATURES } from '../src/plan.js';
import { MIN, THEMES, LEADER_THEMES, OPEN, SUGGEST, SCALES, weak, isOk, isOpen, openRound, cleanAnswer, putAnswer, mineOf, formOf, summaryOf, numbersOf, pastOf } from '../public/feedback-core.js';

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

test('feedback: șase perspective cu întrebări precise, fiecare cu un id al ei', () => {
  assert.deepEqual(THEMES.map(t => t.name), ['Organizare', 'Cei care au slujit', 'Tehnicul', 'Structura', 'Relevanța', 'Impactul evanghelistic']);
  const all = [...THEMES, ...LEADER_THEMES].flatMap(t => t.qs), ids = all.map(q => q.id);
  assert.equal(new Set(ids).size, ids.length, 'niciun id de două ori'); assert.ok(THEMES.every(t => t.qs.length >= 6), 'multe întrebări la fiecare perspectivă');
  for (const q of all) { assert.ok(q.q.endsWith('?') && q.name, q.id); if (q.kind === 'pick') assert.equal(q.opts.length, 3, q.id); else assert.ok(SCALES[q.scale]?.length === 6, q.id); }
  const tech = THEMES.find(t => t.id === 'tehnic').qs.map(q => q.id).join(' '); for (const k of ['sunet', 'lumini', 'versuri', 'video']) assert.ok(tech.includes(k), 'tehnic: ' + k);
  for (const k of ['tema', 'evanghelie', 'durata_mesaj', 'atmosfera', 'rol', 'organizate', 'acasa']) assert.ok(ids.includes(k), k);   // cerute anume de proprietar
  assert.ok(!ids.includes('program') && !ids.includes('cantat'), 'scoase la cererea lui'); assert.equal(THEMES[0].qs[0].id, 'rol', 'prima întrebare e despre rol'); assert.equal(THEMES[0].qs[2].id, 'organizate');
  assert.match(all.find(x => x.id === 'grija').q, /la repetiții și la program/);
  const q = id => all.find(x => x.id === id);
  assert.ok(weak(q('sunet_sala'), 3) && !weak(q('sunet_sala'), 4) && !weak(q('sunet_sala'), undefined), 'sub o notă slabă întrebăm „Ce anume?”');
  assert.ok(weak(q('durata_mesaj'), 'lung') && !weak(q('durata_mesaj'), 'potrivit'));
  assert.ok(!weak(q('noi'), 'cativa') && weak(q('noi'), 'nu'), 'o alegere poate avea mai multe răspunsuri bune'); assert.ok(!weak(q('invitat'), 'nu') && isOk(q('invitat'), 'nu'), 'sau niciunul: doar se numără');
});

test('feedback: răspunsul e curățat și nu poartă niciun nume', () => {
  const c = cleanAnswer({ role: 'echipa', name: 'Om de Probă', phone: '0700', notes: { rol: 4, sunet_sala: 9, cost: 5, altceva: 3, schimbari: '2', durata_mesaj: 4 }, picks: { durata_mesaj: 'lung', incarcare: 'habar', rol: 'lung' },
    why: { schimbari: '  Am aflat   târziu.  ', cost: 'x' }, keep: ' Rugăciunea. ', change: '', extra: 'x' });
  assert.deepEqual(c, { role: 'echipa', notes: { rol: 4, schimbari: 2, cost: 5 }, picks: { durata_mesaj: 'lung' }, why: { schimbari: 'Am aflat târziu.', cost: 'x' }, keep: 'Rugăciunea.' }, 'un singur formular: și întrebările despre buget și decizii; note 1–5, alegeri din listă, fără nume și fără câmpuri străine');
  assert.deepEqual(cleanAnswer({ role: 'lider', notes: { cost: 5 } }).notes, { cost: 5 }, 'răspunsurile vechi, date ca lider, rămân bune');
  assert.match(cleanAnswer({ notes: { sunet_sala: 0 } }), /gol/); assert.match(cleanAnswer({}), /gol/); assert.equal(typeof cleanAnswer({ picks: { invitat: 'nu' } }), 'object');
  assert.equal(cleanAnswer({ why: { sunet_sala: 'x'.repeat(5000) } }).why.sunet_sala.length, 400);
  assert.deepEqual(cleanAnswer({ why: { ordine: 'O notiță fără notă.' } }).why, { ordine: 'O notiță fără notă.' }, 'o notiță se poate lăsa la orice întrebare, și fără notă');
  assert.equal(cleanAnswer({ suggest: '  O întrebare despre parcare. ' }).suggest, 'O întrebare despre parcare.', 'o sugestie de întrebare e un răspuns de sine stătător');
});

test('feedback: un om are un singur răspuns, pe care îl poate schimba până la închidere', () => {
  const r = round();
  assert.equal(putAnswer(r, dev(1), { notes: { sunet_sala: 2 } }, NOW), null); assert.equal(putAnswer(r, dev(1), { notes: { sunet_sala: 5 }, keep: 'Tot.' }, NOW), null);
  assert.equal(r.answers.length, 1); assert.deepEqual(mineOf(r, dev(1)), { role: 'echipa', notes: { sunet_sala: 5 }, picks: {}, why: {}, keep: 'Tot.' }); assert.equal(mineOf(r, dev(2)), null);
  assert.match(putAnswer(r, 'scurt', { notes: { sunet_sala: 2 } }, NOW), /semn/);
  assert.match(putAnswer(r, dev(2), { notes: { sunet_sala: 2 } }, new Date('2027-01-05T00:00:00Z')), /închis/);
  r.closed = NOW.toISOString(); assert.match(putAnswer(r, dev(2), { notes: { sunet_sala: 2 } }, NOW), /închis/); assert.equal(r.answers.length, 1);
});

test('feedback: liderii văd rezultatul abia de la trei răspunsuri, fără nimic care să arate cine a scris', () => {
  const r = round();
  putAnswer(r, dev(1), { notes: { rol: 5, schimbari: 2, sunet_sala: 4 }, picks: { durata_mesaj: 'lung', invitat: 'nu' }, why: { schimbari: 'Zeta: prea târziu.' }, change: 'Anunțăm din timp.' }, NOW);
  putAnswer(r, dev(2), { notes: { rol: 4, schimbari: 1, sunet_sala: 5 }, picks: { durata_mesaj: 'lung', invitat: 'nu' }, why: { schimbari: 'Alfa: n-am știut.' }, change: 'anunțăm din timp.', keep: 'Repetiția.' }, NOW);
  putAnswer(r, dev(2), { ...mineOf(r, dev(2)), suggest: 'O întrebare despre parcare.' }, NOW);
  let s = summaryOf(r, NOW); assert.deepEqual(s.suggest, ['O întrebare despre parcare.'], 'sugestiile de întrebări sunt despre formular: se văd imediat'); assert.equal(s.count, 2); assert.equal(s.enough, false); assert.deepEqual([s.themes, s.keep, s.change, s.stop, s.lowest], [[], [], [], [], []], 'sub trei: doar câți au răspuns');
  putAnswer(r, dev(3), { role: 'lider', notes: { rol: 3, schimbari: 2, cost: 4 }, picks: { durata_mesaj: 'potrivit', invitat: 'venit' }, stop: 'Probe în timpul repetiției.' }, NOW);
  s = summaryOf(r, NOW); assert.equal(s.count, 3); assert.equal(s.enough, true); assert.equal(MIN, 3);
  const q = id => s.themes.flatMap(t => t.qs).find(x => x.id === id), th = id => s.themes.find(t => t.id === id);
  assert.equal(q('rol').avg, 4); assert.equal(q('schimbari').avg, 1.7); assert.deepEqual(q('schimbari').spread, [1, 2, 0, 0, 0]);
  assert.equal(q('sunet_sala').avg, null, 'o întrebare cu două note nu arată media'); assert.equal(q('sunet_sala').n, 2);
  assert.equal(th('organizare').avg, 2.9, 'media perspectivei, din întrebările care au medie'); assert.equal(th('tehnic').avg, null);
  assert.deepEqual(q('durata_mesaj').picks.map(p => [p.id, p.n, p.ok]), [['scurt', 0, false], ['potrivit', 1, true], ['lung', 2, false]]); assert.equal(q('durata_mesaj').off, true, 'cei mai mulți n-au ales răspunsul bun');
  assert.equal(q('invitat').off, false, 'o întrebare care doar numără nu e niciodată „de lucrat”'); assert.ok(q('invitat').picks.every(p => !p.ok));
  assert.equal(q('cost').avg, null); assert.ok(th('conducere') && th('conducere').leader, 'perspectiva liderilor apare doar dacă a răspuns cineva la ea');
  assert.deepEqual(s.lowest, ['schimbari'], 'doar întrebările sub 4, cel mult cinci'); assert.deepEqual(q('schimbari').why, ['Alfa: n-am știut.', 'Zeta: prea târziu.'], 'rândurile sunt în ordine alfabetică, nu în ordinea sosirii');
  assert.deepEqual(s.change, ['anunțăm din timp.'], 'același rând scris de doi apare o dată'); assert.deepEqual(s.stop, ['Probe în timpul repetiției.']);
  const out = JSON.stringify(s); assert.ok(!out.includes('semn-de-dispozitiv') && !out.includes(KEY) && !out.includes('"role"'), 'nici semnul dispozitivului, nici cheia, nici cine e lider');
  const f = JSON.stringify(formOf(r, NOW)); assert.ok(!f.includes('Alfa') && !f.includes(KEY) && !f.includes('answers'), 'cine răspunde primește doar întrebările');
  assert.equal(formOf(r, NOW).themes.length, 7, 'șase perspective + „Buget și decizii”, pentru toți'); assert.ok(formOf(r, NOW).themes[6].hint && !('leaderThemes' in formOf(r, NOW))); assert.deepEqual(formOf(r, NOW).suggest, SUGGEST); assert.equal(SUGGEST[0], 'suggest'); assert.equal(LEADER_THEMES.length, 1); assert.deepEqual(OPEN.map(o => o[0]), ['keep', 'change', 'stop']);
  const r2 = round(); for (let i = 1; i <= 3; i++) putAnswer(r2, dev(i), { notes: { rol: 5 } }, NOW); assert.ok(!summaryOf(r2, NOW).themes.some(t => t.leader));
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

test('feedback: formularul de probă pentru cei din afara rețelei e aceeași pagină și nu trimite nimic', () => {
  const hub = path.join(HERE, '..', 'public'), web = path.join(HERE, '..', '..', 'web', 'proba-feedback');
  for (const n of ['feedback.js', 'feedback.css', 'feedback-core.js']) assert.equal(fs.readFileSync(path.join(web, n), 'utf8'), fs.readFileSync(path.join(hub, n), 'utf8'), n + ' e copie identică');
  const page = fs.readFileSync(path.join(web, 'index.html'), 'utf8');
  assert.match(page, /<html lang="ro" data-proba>/); assert.match(page, /noindex/); assert.ok(!/(href|src)="\//.test(page), 'doar căi relative: pagina stă într-un folder');
  const js = fs.readFileSync(path.join(hub, 'feedback.js'), 'utf8'), trial = js.slice(js.indexOf('b.dataset.share !== undefined'), js.indexOf('b.dataset.go !== undefined'));
  assert.match(js, /from '\.\/feedback-core\.js'/); assert.ok(trial.length > 200 && !trial.includes('fetch('), 'în probă nu pleacă nimic la server');
  assert.match(js, /if \(PROBA\) F = \{/); assert.match(js, /if \(!PROBA\) try \{ d = localStorage/, 'nici semn pe dispozitiv');
});
