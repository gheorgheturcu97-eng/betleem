// 🔐 30 Dec 2026: Planificarea and the documents behind a code, on the computer in the hall
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { freePort } from './free-port.js';
import { createPlanLock, isPlanPart, isPlanPage, IDLE } from '../src/planlock.js';

const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');

test('🔐 codul: se verifică, se închide după 15 minute, nu se păstrează, greșelile așteaptă', () => {
  let t = 1e6, kept = null; const L = createPlanLock({ get: () => kept, set: v => { kept = v; } }, () => t), req = c => ({ headers: { cookie: c ? 'x=1; rvplan=' + c : '' } });
  assert.equal(L.isOpen(req()), true, 'fără cod, ca înainte'); assert.match(L.set('12'), /4 semne/); assert.equal(L.set('codul-meu'), ''); assert.ok(!JSON.stringify(kept).includes('codul-meu'));
  assert.equal(L.isOpen(req()), false); assert.match(L.enter('altul').error, /nu e bun/); const { token } = L.enter('codul-meu'); assert.equal(L.isOpen(req(token)), true); assert.equal(L.isOpen(req('x'.repeat(32))), false);
  t += IDLE - 1000; assert.equal(L.isOpen(req(token)), true); t += IDLE - 1000; assert.equal(L.isOpen(req(token), false), true); t += 2000; assert.equal(L.isOpen(req(token)), false, 'doar privitul nu o ține deschisă');
  for (let i = 0; i < 5; i++) L.enter('gresit'); assert.match(L.enter('codul-meu').error, /Așteaptă/); t += 61000; assert.ok(L.enter('codul-meu').token);
  assert.match(L.set('nou-nou', 'gresit'), /nu e bun/); assert.equal(L.set('nou-nou', 'codul-meu'), ''); assert.match(L.off('codul-meu'), /nu e bun/); assert.equal(L.off('nou-nou'), ''); assert.equal(L.on(), false);
});

test('🔐 tot ce cere Planificarea e acoperit; proiecția nu e atinsă', () => {
  for (const p of ['/api/plan', '/api/plan/session-file', '/api/plan/year', '/api/contacts', '/api/people-key', '/api/agenda-feedback', '/api/program-feedback']) assert.ok(isPlanPart(p), p);
  for (const p of ['/api/plan-lock', '/api/songs', '/api/media', '/api/program-feedback/form', '/api/eu', '/api/slides/x', '/api/planuri']) assert.ok(!isPlanPart(p), p);
  assert.ok(isPlanPage('/planning.html') && isPlanPage('/pagini.html') && !isPlanPage('/control.html'));
  const c = rd('../public/control.html'); assert.match(c, /data-s="planlock"/); assert.match(c, /r\.keepsLook && !\(await lockApi\(\)\)\.on/); assert.doesNotMatch(rd('../public/incuiat.html'), /[\u{1F000}-\u{1FAFF}]/u);
});

test('🔐 pe calculatorul din sală: fără cod nu iese nimic din Planificare, nici pe ocolite', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rv-lock-')), PORT = await freePort(), U = `http://127.0.0.1:${PORT}`;
  const hub = spawn(process.execPath, ['src/server.js'], { cwd: new URL('..', import.meta.url), env: { ...process.env, PORT, DATA_DIR: dir, TRUST_LOCALHOST: '1', PIN: '1111', LEADER_PIN: '2222', REVERB_SYNC: '0' }, stdio: 'ignore' });
  t.after(() => { hub.kill(); fs.rmSync(dir, { recursive: true, force: true }); });
  for (let i = 0; i < 80; i++) { if (await fetch(U + '/api/plan-lock').then(r => r.ok, () => false)) break; await new Promise(r => setTimeout(r, 100)); }
  const get = (p, h = {}) => fetch(U + p, { headers: h, redirect: 'manual' }), post = (p, b, h = {}) => fetch(U + p, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) });
  await post('/api/plan', { op: 'savePage', page: { title: 'Doar liderii', items: [] } }); assert.equal((await get('/api/plan')).status, 200);
  assert.equal((await post('/api/plan-lock', { set: 'cheia mea' }, { origin: 'http://rau.example' })).status, 403); assert.equal((await post('/api/plan-lock', { set: 'cheia mea' })).status, 200);
  for (const p of ['/planning.html', '/pagini.html']) { const r = await get(p); assert.equal(r.status, 302); assert.match(r.headers.get('location'), /^\/incuiat\.html\?la=\/(planning|pagini)\.html$/); }
  for (const p of ['/api/plan', '/api/contacts', '/api/plan/year', '/api/people-key']) { const r = await get(p); assert.equal(r.status, 401, p); assert.ok(!(await r.text()).includes('Doar liderii')); }
  assert.equal((await post('/api/plan', { op: 'savePage', page: { title: 'x' } })).status, 401); assert.equal((await get('/api/plan', { 'x-pin': '1111' })).status, 401, 'PIN-ul echipei nu ajunge');
  assert.equal((await (await get('/api/this')).json()).leaderPin, '', 'PIN-ul liderului nu se mai vede aici'); assert.equal((await post('/api/reverb', { makeCode: true })).status, 401); assert.equal((await post('/api/plan-lock', { off: 'alt cod' })).status, 400);
  for (const p of ['/control.html', '/api/songs', '/api/media', '/incuiat.html', '/api/reverb']) assert.equal((await get(p)).status, 200, p);
  assert.ok(!fs.readdirSync(dir).filter(f => f.endsWith('.json')).some(f => fs.readFileSync(path.join(dir, f), 'utf8').includes('cheia mea')));
  assert.equal((await post('/api/plan-lock', { open: 'gresit' })).status, 401); const ok = await post('/api/plan-lock', { open: 'cheia mea' }), ck = ok.headers.get('set-cookie'); assert.match(ck, /HttpOnly; SameSite=Strict/);
  const me = { cookie: ck.split(';')[0] }; assert.equal((await get('/planning.html', me)).status, 200); assert.ok((await (await get('/api/plan', me)).text()).includes('Doar liderii')); assert.equal((await get('/api/plan', { 'x-pin': '2222' })).status, 200, 'liderul, de pe alt calculator, cu PIN-ul lui');
  await post('/api/plan-lock', { close: true }, me); assert.equal((await get('/api/plan', me)).status, 401);
});

test('👥 membrii unei echipe: tabelul cu roluri scrie aceeași listă a omului, nu una nouă', () => {
  const pg = rd('../public/planning.html'), co = rd('../public/comunitate.js');
  assert.match(co, /tool\('members', 'people', 'Membri și roluri'\)/); assert.match(co, /members: \(\) => A\.members\(d\)/); assert.match(pg, /members: d => membersDialog\(d\)/);
  const f = pg.slice(pg.indexOf('function membersDialog'), pg.indexOf('function editVol'));
  assert.match(f, /op: 'saveVolunteer', volunteer: \{ \.\.\.v, positions: next \}/, 'the person keeps phone, days off and the roles in other teams');
  assert.match(f, /v\.positions\.filter\(x => !ids\.has\(x\)\)/); assert.doesNotMatch(f, /deleteVolunteer/, 'taking someone out of a team never deletes the person');
});

test('🔗 un om salvat din nou își păstrează linkul de calendar și legătura cu Planning Center', async () => {
  const { applyPlanOp, defaultPlan } = await import('../src/plan.js'), plan = defaultPlan();
  assert.equal(applyPlanOp(plan, { op: 'saveVolunteer', volunteer: { name: 'Om de probă', positions: [] } }) || '', '');
  const v = plan.volunteers[0]; Object.assign(v, { calHash: 'a'.repeat(64), pcoPersonId: '77' }); const token = v.token;
  assert.equal(applyPlanOp(plan, { op: 'saveVolunteer', volunteer: { id: v.id, name: 'Om de probă', phone: '', positions: [plan.departments[0].positions[0].id] } }) || '', '');
  const w = plan.volunteers[0]; assert.equal(w.calHash, 'a'.repeat(64)); assert.equal(w.pcoPersonId, '77'); assert.equal(w.token, token); assert.equal(w.positions.length, 1);
});

test('🧩 echipele din departament: Band, Voci, Media rămân pe roluri și se văd grupate', async () => {
  const { applyPlanOp, defaultPlan, bySub } = await import('../src/plan.js'), plan = defaultPlan(), d = plan.departments[0];
  const pos = [['Pian', 'Band'], ['Voce', 'Voci'], ['Tobe', 'band'], ['Sunet', 'Media'], ['Ajutor', '']].map(([name, sub]) => ({ name, sub, needed: 1 }));
  assert.equal(applyPlanOp(plan, { op: 'saveDepartment', department: { ...d, positions: pos, subteams: ['Voci', 'Band'] } }) || '', '');
  const g = bySub(plan.departments[0]); assert.deepEqual(g.map(x => [x.sub, x.positions.map(p => p.name).join('+')]), [['Voci', 'Voce'], ['Band', 'Pian+Tobe'], ['Media', 'Sunet'], ['', 'Ajutor']]);
  assert.ok(!('sub' in plan.departments[0].positions.find(p => p.name === 'Ajutor')), 'a place with no team carries nothing extra');
  assert.deepEqual(bySub({ positions: [{ id: 'a', name: 'x' }] }).map(x => x.sub), [''], 'a department with no teams is one group, as before');
  const pg = rd('../public/planning.html'); for (const w of ['bySub(d).flatMap(g => [g.sub', 'class="ps"', 'tr class="subs"']) assert.ok(pg.includes(w), w);
});

