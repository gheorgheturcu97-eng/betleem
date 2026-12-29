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

test('„Nu e cazul” și cei care n-au slujit: formularul scurt, din sală', async () => {
  const FB = await import('../public/feedback-core.js'), all = [...FB.THEMES, ...FB.LEADER_THEMES];
  const hall = FB.themesFor(all, 'sala');
  assert.deepEqual(hall.map(t => t.id), ['tehnic', 'structura', 'relevanta', 'impact'], 'fără organizare, slujitori și buget');
  assert.equal(hall.reduce((n, t) => n + t.qs.length, 0), 27); assert.ok(!hall.flatMap(t => t.qs).some(q => ['sunet_scena', 'gata', 'noi', 'regasim'].includes(q.id)), 'doar ce se vede din sală');
  assert.equal(FB.themesFor(all, 'echipa'), all); assert.equal(FB.themesFor(all, ''), all);
  const a = FB.cleanAnswer({ role: 'sala', notes: { sunet_sala: 4, rol: 5 }, na: ['versuri', 'sunet_sala', 'rol', 'nu-exista'] });
  assert.deepEqual(a, { role: 'sala', notes: { sunet_sala: 4 }, picks: {}, why: {}, na: ['versuri'] }, 'din sală nu intră întrebările echipei; un răspuns dat bate „Nu e cazul”');
  assert.match(FB.cleanAnswer({ na: ['rol'] }), /gol/, 'doar „Nu e cazul” nu e un răspuns');
  assert.equal(FB.cleanAnswer({ notes: { rol: 3 } }).role, 'echipa'); assert.equal(FB.cleanAnswer({ notes: { rol: 3 } }).na, undefined);
  const r = FB.openRound([], { id: 's1', title: 'Program de probă', date: '2026-12-20' }, { id: 'runda-0001', key: 'cheie-de-proba-0001' }, new Date('2026-12-21'));
  const put = (d, x) => assert.equal(FB.putAnswer(r, 'semn-inventat-000' + d, x, new Date('2026-12-21')), null);
  put(1, { notes: { rol: 5, sunet_sala: 4 } }); put(2, { notes: { sunet_sala: 3 }, na: ['rol'] }); put(3, { role: 'sala', notes: { sunet_sala: 5 }, na: ['versuri'] }); put(4, { role: 'sala', notes: { sunet_sala: 2 } });
  const s = FB.summaryOf(r, new Date('2026-12-21')), q = id => s.themes.flatMap(t => t.qs).find(x => x.id === id);
  assert.deepEqual(s.roles, { echipa: 2, sala: 2 }); assert.equal(q('rol').na, 1); assert.equal(q('rol').n, 1); assert.equal(q('versuri').na, 1); assert.equal(q('sunet_sala').n, 4); assert.equal(q('sunet_sala').na, 0);
  assert.deepEqual(FB.formOf(r).roles, FB.ROLES);
  const js = fs.readFileSync(path.join(HERE, '../public/feedback.js'), 'utf8');
  assert.ok(js.includes('data-na="') && js.includes('data-role="'), 'butonul „Nu e cazul” și alegerea de la început');
});

test('pe internet: cine are linkul răspunde fără cont, liderii văd rezultatul; nimic despre cine a răspuns', async () => {
  const FB = await import('../public/feedback-core.js'), { handle } = await import('../../../supabase/functions/_shared/feedback-server.js');
  const R = [], A = [], crypto = await import('node:crypto');
  const store = { round: async id => R.find(r => r.id === id && !r.deleted_at) || null, rounds: async c => R.filter(r => r.church_id === c && !r.deleted_at),
    answers: async id => A.filter(a => a.round_id === id).map(a => a.answer), mine: async (id, mark) => A.find(a => a.round_id === id && a.mark === mark)?.answer || null, count: async id => A.filter(a => a.round_id === id).length,
    put: async (id, mark, answer) => { const i = A.findIndex(a => a.round_id === id && a.mark === mark); if (i >= 0) A[i].answer = answer; else A.push({ round_id: id, mark, answer }); return true; },
    insert: async row => { R.unshift({ closed_at: null, deleted_at: null, tasks: [], ...row }); return true; }, update: async (id, c, set) => { const r = R.find(x => x.id === id && x.church_id === c); if (!r) return false; Object.assign(r, set); return true; },
    services: async () => [{ id: 's1', title: 'Seara de probă', date: '2026-12-20T17:00:00.000Z', items: [] }, { id: 's2', title: 'Program viitor', date: '2027-02-01T17:00:00.000Z', items: [] }],
    leaderChurch: async (u, wanted) => u === 'lider' && (!wanted || wanted === '11111111-1111-4111-8111-111111111111') ? '11111111-1111-4111-8111-111111111111' : '' };
  let now = new Date('2026-12-22T10:00:00.000Z');
  const call = (m, user = '') => handle(FB, store, m, user, { now, uuid: () => crypto.randomUUID(), key: () => crypto.randomBytes(18).toString('base64url'), sha: async t => crypto.createHash('sha256').update(t).digest('base64url') });
  assert.equal((await call({ action: 'board' })).status, 401); assert.equal((await call({ action: 'board' }, 'membru')).status, 403); assert.equal((await call({ action: 'open', service: 's1' }, 'membru')).status, 403);
  assert.equal((await call({ action: 'open', service: 's2' }, 'lider')).status, 400, 'un program care încă n-a fost'); assert.equal((await call({ action: 'open' }, 'lider')).status, 400);
  const b = (await call({ action: 'open', service: 's1', days: 7 }, 'lider')).body, r = b.rounds[0];
  assert.equal(b.on, true); assert.equal(r.title, 'Seara de probă'); assert.match(r.key, /^[\w-]{16,64}$/); assert.equal(R[0].opened_by, 'lider'); assert.deepEqual(b.services, [], 'programul cu feedback deschis nu mai e de ales');
  assert.match((await call({ action: 'open', service: 's1' }, 'lider')).body.error, /deja deschis/);
  const t = (await call({ action: 'open', title: '  Concert de probă  ', days: 3 }, 'lider')).body.rounds[0]; assert.equal(t.title, 'Concert de probă'); assert.match(R[0].service_id, /^liber-[0-9a-f]{8}$/);
  const d = 'telefon-inventat-0001', bad = { error: 'Linkul de feedback nu mai e bun. Cere-l din nou liderului.' };
  for (const m of [{ r: r.id, k: 'x'.repeat(24) }, { r: 'nu-e-id', k: r.key }, { r: crypto.randomUUID(), k: r.key }, { r: r.id }]) assert.deepEqual((await call({ action: 'form', d, ...m })).body, bad);
  const f = (await call({ action: 'form', r: r.id, k: r.key, d })).body; assert.equal(f.open, true); assert.equal(f.mine, null); assert.equal(f.themes.length, 7); assert.equal(f.key, undefined, 'formularul nu poartă cheia');
  assert.equal((await call({ action: 'answer', r: r.id, k: r.key, answer: { notes: { rol: 4 } } })).status, 400, 'fără semnul telefonului');
  assert.match((await call({ action: 'answer', r: r.id, k: r.key, d, answer: {} })).body.error, /gol/);
  assert.deepEqual((await call({ action: 'answer', r: r.id, k: r.key, d, answer: { role: 'sala', notes: { sunet_sala: 2 }, na: ['versuri'], keep: 'Rând inventat', user: 'x', name: 'y' } })).body, { ok: true });
  assert.deepEqual((await call({ action: 'answer', r: r.id, k: r.key, d, answer: { role: 'sala', notes: { sunet_sala: 3 } } })).body, { ok: true }); assert.equal(A.length, 1, 'același telefon își rescrie răspunsul');
  assert.deepEqual(Object.keys(A[0]).sort(), ['answer', 'mark', 'round_id']); assert.deepEqual(Object.keys(A[0].answer).sort(), ['notes', 'picks', 'role', 'why']); assert.ok(!A[0].mark.includes(d) && A[0].mark.length === 32, 'în tabel ajunge doar un semn amestecat, fără nume, utilizator sau oră');
  assert.deepEqual((await call({ action: 'form', r: r.id, k: r.key, d })).body.mine.notes, { sunet_sala: 3 });
  for (const n of [2, 3]) await call({ action: 'answer', r: r.id, k: r.key, d: 'telefon-inventat-000' + n, answer: { notes: { rol: 5, sunet_sala: 4 } } });
  const s = (await call({ action: 'board' }, 'lider')).body.rounds.find(x => x.id === r.id); assert.equal(s.count, 3); assert.equal(s.enough, true); assert.deepEqual(s.roles, { echipa: 2, sala: 1 });
  assert.equal((await call({ action: 'close', round: t.id }, 'lider')).body.rounds.find(x => x.id === t.id).open, false);
  assert.match((await call({ action: 'answer', r: t.id, k: t.key, d, answer: { notes: { rol: 4 } } })).body.error, /s-a închis/);
  assert.equal((await call({ action: 'reopen', round: t.id }, 'lider')).body.rounds.find(x => x.id === t.id).open, true);
  now = new Date('2027-01-05T10:00:00.000Z'); assert.match((await call({ action: 'answer', r: r.id, k: r.key, d, answer: { notes: { rol: 4 } } })).body.error, /s-a închis/, 'se închide singură');
  assert.equal((await call({ action: 'remove', round: r.id }, 'lider')).body.rounds.some(x => x.id === r.id), false); assert.ok(R.find(x => x.id === r.id).deleted_at && A.length === 3, 'în coș: rândul și răspunsurile rămân');
  assert.deepEqual((await call({ action: 'form', r: r.id, k: r.key, d })).body, bad); assert.equal((await call({ action: 'remove', round: 'alta' }, 'lider')).status, 404); assert.equal((await call({ action: 'altceva' }, 'lider')).status, 400);
});

test('pe internet: pagina, funcția și tabelele sunt pregătite, cu aceleași reguli ca pe calculatorul bisericii', () => {
  const rd = f => fs.readFileSync(path.join(HERE, f), 'utf8');
  for (const f of ['feedback.js', 'feedback.css', 'feedback-core.js']) assert.equal(rd('../../web/feedback/' + f), rd('../public/' + f), 'cp apps/local-hub/public/' + f + ' apps/web/feedback/');
  assert.equal(rd('../../../supabase/functions/_shared/feedback-core.js'), rd('../public/feedback-core.js'), 'cp apps/local-hub/public/feedback-core.js supabase/functions/_shared/');
  assert.match(rd('../../web/feedback/index.html'), /<html lang="ro" data-online>/); assert.match(rd('../../web/feedback/index.html'), /noindex/);
  const fn = rd('../../../supabase/functions/reverb-feedback/index.ts'), srv = rd('../../../supabase/functions/_shared/feedback-server.js'), sql = rd('../../../supabase/migrations/20261222210000_reverb_feedback.sql');
  assert.ok(!/console\./.test(fn + srv), 'nimic în jurnal'); assert.ok(fn.includes('upsert({ round_id: id, mark, answer })'), 'în tabelul de răspunsuri intră doar runda, semnul și răspunsul');
  assert.ok(/m\?\.action !== 'form' && m\?\.action !== 'answer'/.test(fn), 'la răspuns nu se uită cine cheamă');
  assert.equal((sql.match(/enable row level security/g) || []).length, 2); assert.match(sql, /revoke all on public\.reverb_feedback, public\.reverb_feedback_answers from public, anon, authenticated/);
  assert.ok(!/create policy|to anon|to authenticated/.test(sql), 'la tabele ajunge doar funcția'); assert.ok(!/user|created|_at/.test(sql.split('create table public.reverb_feedback_answers')[1].split(');')[0]), 'răspunsul: fără utilizator, fără oră');
  assert.ok(!fs.existsSync(path.join(HERE, '../../../supabase/ciorne/feedback.sql')), 'migrarea e aplicată (22 dec. 2026): nu mai e ciornă');
});

test('ordinea de zi: runda adunată devine un cartonaș cu puncte; fiecare punct devine un rând care ține minte de unde vine', async () => {
  const FB = await import('../public/feedback-core.js');
  const round = FB.openRound([], { id: 's1', title: 'Seara de probă', date: '2026-12-20T17:00:00.000Z' }, { days: 14, id: '11111111-2222-4333-8444-555555555555', key: 'cheie-de-proba-0123456789' }, new Date('2026-12-21T10:00:00Z'));
  const put = (d, a) => assert.equal(FB.putAnswer(round, 'telefon-inventat-' + d, a, new Date('2026-12-22T10:00:00Z')), null);
  put('t1', { notes: { rol: 2, ora: 5, sunet_sala: 3 }, why: { rol: 'Am aflat în ultima zi' }, change: 'Lista de cântări să vină mai devreme', keep: 'Repetiția generală' });
  put('t2', { notes: { rol: 3, ora: 5, sunet_sala: 4 }, change: 'Mai puține anunțuri', stop: 'Schimbări în ultima clipă' });
  put('t3', { role: 'sala', notes: { sunet_sala: 2 }, change: 'Lista de cântări să vină mai devreme' });
  put('t4', { notes: { rol: 2, ora: 4 } });
  const sum = FB.summaryOf(round, new Date('2026-12-29T10:00:00Z')), card = FB.agendaCard(sum);
  assert.equal(card.id, round.id); assert.equal(card.count, 4); assert.equal(card.enough, true); assert.equal(card.open, true); assert.deepEqual(card.roles, { echipa: 3, sala: 1 });
  assert.equal(JSON.stringify(card).includes('cheie-de-proba'), false, 'cheia rundei (linkul) nu ajunge în cartonaș');
  assert.deepEqual(card.low.map(q => q.id), ['rol', 'sunet_sala'], 'cele mai slabe întâi'); assert.equal(card.low[0].avg, 2.3); assert.deepEqual(card.low[0].why, ['Am aflat în ultima zi']); assert.equal(card.low[0].theme, 'Organizare');
  assert.deepEqual(card.texts.map(g => g.id), ['change', 'stop', 'keep'], '„Ce schimbăm?” e primul'); assert.deepEqual(card.texts[0].lines, ['Lista de cântări să vină mai devreme', 'Mai puține anunțuri'], 'același rând scris de doi apare o dată');
  assert.ok(card.themes.find(x => x.id === 'organizare').low);
  const a = FB.agendaPoint(card, 'low:0', '20 dec.');
  assert.equal(a.text, 'Rolul meu: nota 2,3 din 5'); assert.match(a.note, /Ai știut care e rolul tău/); assert.match(a.note, /Ce au scris: Am aflat în ultima zi\./); assert.match(a.note, /Seara de probă, 20 dec\.$/);
  assert.deepEqual(a.from, { kind: 'feedback', service: round.id, q: 'rol' }); assert.equal(a.weight, 2);
  const b = FB.agendaPoint(card, 'change:1', '20 dec.'); assert.deepEqual(b, { text: 'Mai puține anunțuri', note: 'Ce schimbăm? · Seara de probă, 20 dec.', from: { kind: 'feedback', service: round.id, q: 'change' } });
  assert.equal(FB.agendaPoint(card, 'change:9'), null); assert.equal(FB.agendaPoint(card, 'low:7'), null); assert.equal(FB.agendaPoint(card, 'altceva:0'), null);
  // the line, once written through the plan's own rule, is recognised: the button is not offered twice
  const { applyPlanOp, defaultPlan, teamMeetingOn } = await import('../src/plan.js'), P = defaultPlan();
  assert.equal(applyPlanOp(P, { op: 'agendaItem', day: '2027-01-05', item: { id: 'rand-0001', text: a.text, note: a.note, from: a.from, weight: a.weight } }), null);
  const lines = teamMeetingOn(P, '2027-01-05').agenda; assert.deepEqual(lines[0].from, a.from);
  assert.equal(FB.onAgenda(card, 'low:0', lines, '20 dec.'), true); assert.equal(FB.onAgenda(card, 'low:1', lines, '20 dec.'), false); assert.equal(FB.onAgenda(card, 'change:0', lines), false);
  // too few answers: nothing but the count
  const few = FB.agendaCard(FB.summaryOf({ ...round, answers: round.answers.slice(0, 2) }, new Date('2026-12-29T10:00:00Z'))); assert.equal(few.enough, false); assert.deepEqual(few.low, []); assert.deepEqual(few.themes, []); assert.deepEqual(few.texts.map(g => g.lines.length), [0, 0, 0]);
  // which rounds the meeting looks at
  const R = [{ id: 'a', open: false, opened: '2026-10-01T10:00:00.000Z' }, { id: 'b', open: false, opened: '2026-12-10T10:00:00.000Z' }, { id: 'c', open: true, opened: '2026-09-01T10:00:00.000Z' }, null];
  assert.deepEqual(FB.roundsFor(R, '2027-01-05').map(r => r.id), ['b', 'c'], 'deschise sau din ultimele 5 săptămâni, cele mai noi întâi');
});

test('pe internet: calculatorul bisericii primește, cu cheia lui, doar răspunsurile adunate (fără cheile rundelor)', async () => {
  const FB = await import('../public/feedback-core.js'), { handle } = await import('../../../supabase/functions/_shared/feedback-server.js');
  const C = '11111111-1111-4111-8111-111111111111', now = new Date('2026-12-29T10:00:00.000Z');
  const row = (id, opened, until, extra = {}) => ({ id, church_id: C, key: 'cheia-rundei-' + id, service_id: 's-' + id, title: 'Runda ' + id, service_date: '2026-12-20', opened_at: opened, until, closed_at: null, tasks: [], ...extra });
  const R = [row('noua', '2026-12-22T10:00:00.000Z', '2027-01-05T10:00:00.000Z'), row('veche', '2026-09-01T10:00:00.000Z', '2026-09-08T10:00:00.000Z'), row('inchisa', '2026-12-01T10:00:00.000Z', '2026-12-08T10:00:00.000Z', { closed_at: '2026-12-05T10:00:00.000Z' })];
  const A = { noua: [{ notes: { rol: 2 }, change: 'Rând inventat' }, { notes: { rol: 3 } }, { notes: { rol: 4 } }] };
  const store = { rounds: async c => R.filter(r => r.church_id === c), answers: async id => A[id] || [], hubChurch: async key => key === 'cheia-calculatorului-de-proba-0001' ? C : '' };
  const call = m => handle(FB, store, m, '', { now });
  assert.equal((await call({ action: 'hub' })).status, 403); assert.equal((await call({ action: 'hub', key: 'alta-cheie-inventata-000000000' })).status, 403);
  assert.equal((await handle(FB, { ...store, hubChurch: undefined }, { action: 'hub', key: 'cheia-calculatorului-de-proba-0001' }, '', { now })).status, 403);
  const r = await call({ action: 'hub', key: 'cheia-calculatorului-de-proba-0001' });
  assert.equal(r.status, 200); assert.deepEqual(r.body.rounds.map(x => x.id), ['noua', 'inchisa'], 'runda deschisă și cea din ultimele 5 săptămâni; cea veche nu');
  assert.equal(JSON.stringify(r.body).includes('cheia-rundei'), false, 'linkurile rundelor nu pleacă spre calculator');
  assert.equal(r.body.rounds[0].count, 3); assert.deepEqual(r.body.rounds[0].change, ['Rând inventat']); assert.equal(r.body.rounds[1].enough, false);
  const idx = fs.readFileSync(path.join(HERE, '../../../supabase/functions/reverb-feedback/index.ts'), 'utf8');
  assert.match(idx, /hubChurch: async/); assert.match(idx, /m\?\.action !== 'hub'/);
});
