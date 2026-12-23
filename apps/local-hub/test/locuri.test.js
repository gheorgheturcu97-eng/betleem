// 🙋 „Locurile se iau singure” (24 Dec 2026): the rule (canTake), the list (openPlaces), the operation (takePlace),
// who may do it, and that the database function says the same things as the rule. Made-up people only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { applyPlanOp, canTake, openPlaces, mayDo, FEATURES } from '../src/plan.js';

const NOW = new Date('2027-01-04T09:00:00Z');
const base = (on = ['locuri']) => ({
  profile: { on }, log: [],
  departments: [{ id: 'd1', name: 'Închinare', color: '#f5b301', positions: [{ id: 'chit', name: 'Chitară', needed: 1 }, { id: 'voc', name: 'Vocal', needed: 2 }, { id: 'vio', name: 'Vioară', needed: 1, optional: true }] }],
  volunteers: [
    { id: 'a', name: 'Ana Probă', positions: ['chit', 'voc'], away: [], maxPerMonth: 0 },
    { id: 'b', name: 'Bogdan Probă', positions: ['chit'], away: [], maxPerMonth: 0 },
    { id: 'c', name: 'Carmen Probă', positions: ['voc'], away: ['2027-01-10'], maxPerMonth: 0 },
    { id: 'd', name: 'Dan Probă', positions: ['chit'], away: [], maxPerMonth: 1 },
    { id: 'e', name: 'Ema Probă', positions: ['chit'], away: [], maxPerMonth: 0 }],
  services: [
    { id: 's1', date: '2027-01-10T10:00:00.000Z', title: 'Duminică dimineața', items: [], assignments: { 'chit#0': { volunteer: 'a', status: 'declined' }, 'voc#0': { volunteer: 'a', status: 'pending' } } },
    { id: 's2', date: '2027-01-17T10:00:00.000Z', title: 'Duminică dimineața', items: [], assignments: { 'chit#0': { volunteer: 'd', status: 'confirmed' } } },
    { id: 's0', date: '2027-01-03T10:00:00.000Z', title: 'Trecut', items: [], assignments: {} }],
});
const svc = (p, id) => p.services.find(s => s.id === id);

test('🙋 un loc se poate lua doar când e liber sau omul lui a spus „nu pot”, de cineva cu postul acela', () => {
  const p = base();
  assert.equal(canTake(p, svc(p, 's1'), 'chit#0', 'b', NOW), '', 'Ana a spus „nu pot” la chitară: Bogdan are postul, poate lua locul');
  assert.match(canTake(p, svc(p, 's1'), 'voc#0', 'c', NOW), /ocupat/, 'locul Anei la vocal e în așteptare, nu se ia');
  assert.match(canTake(p, svc(p, 's1'), 'voc#1', 'b', NOW), /nu ai postul/, 'Bogdan nu are postul de vocal');
  assert.match(canTake(p, svc(p, 's1'), 'voc#1', 'c', NOW), /Ai blocat/, 'Carmen și-a blocat ziua');
  assert.match(canTake(p, svc(p, 's1'), 'voc#1', 'a', NOW), /deja pe program/, 'Ana e deja pe program în ziua aceea (vocal 1)');
  assert.match(canTake(p, svc(p, 's1'), 'chit#0', 'a', NOW), /ocupat/, 'nimeni nu-și ia propriul loc refuzat: acolo are „Pot”');
  assert.match(canTake(p, svc(p, 's1'), 'chit#0', 'd', NOW), /maxim 1 dată pe lună \(limita ta\)/, 'Dan slujește deja o dată în ianuarie');
  assert.match(canTake(p, svc(p, 's1'), 'vio#0', 'b', NOW), /nu există/, 'un post de care nu e nevoie la acest program nu e loc liber');
  assert.match(canTake(p, svc(p, 's1'), 'chit#1', 'b', NOW), /nu există/, 'nu se inventează locuri peste câte cere programul');
  assert.match(canTake(p, svc(p, 's0'), 'chit#0', 'b', NOW), /a trecut/);
  svc(p, 's2').assignments['voc#0'] = { volunteer: 'c', status: 'declined' };
  assert.match(canTake(p, svc(p, 's2'), 'voc#1', 'c', NOW), /ai spus că nu poți/, 'cine a spus „nu pot” la vocal nu primește celălalt loc de vocal din aceeași zi');
  delete svc(p, 's2').assignments['voc#0'];
  assert.match(canTake(base([]), svc(p, 's1'), 'chit#0', 'b', NOW), /nu a pornit/, 'oprit, până când biserica îl pornește');
  svc(p, 's1').assignments['chit#0'].status = 'leave';
  assert.equal(canTake(p, svc(p, 's1'), 'chit#0', 'b', NOW), '', 'și locul celui care „cere să iasă” se poate lua');
  assert.ok(FEATURES.locuri, 'comutatorul apare la „Funcții noi”');
});

test('🙋 lista „Locuri pe care le poți lua”: doar ale mele, cele mai apropiate întâi, nimic când e oprit', () => {
  const p = base();
  assert.deepEqual(openPlaces(p, 'b', NOW).map(x => `${x.s.id}:${x.k}:${x.from}`), ['s1:chit#0:a']);
  assert.deepEqual(openPlaces(p, 'c', NOW).map(x => `${x.s.id}:${x.k}`), ['s2:voc#0', 's2:voc#1'], 'Carmen: nu în ziua blocată, da în cea următoare');
  assert.deepEqual(openPlaces(base([]), 'b', NOW), []);
  assert.deepEqual(openPlaces(p, '', NOW), []);
});

test('🙋 „Iau locul”: omul e trecut ca venind, se vede că l-a luat singur și în locul cui, iar cel care n-a putut rămâne notat', () => {
  const p = base();
  assert.equal(applyPlanOp(p, { op: 'takePlace', id: 's1', place: 'chit#0', person: 'b', now: NOW.toISOString() }), null);
  assert.deepEqual(svc(p, 's1').assignments['chit#0'], { volunteer: 'b', status: 'confirmed', took: true, from: 'a' });
  assert.deepEqual(svc(p, 's1').no, ['a']);
  assert.match(applyPlanOp(p, { op: 'takePlace', id: 's1', place: 'chit#0', person: 'd', now: NOW.toISOString() }), /ocupat/, 'al doilea vine prea târziu: nimic nu se suprascrie');
  assert.equal(applyPlanOp(p, { op: 'takePlace', id: 's2', place: 'voc#1', person: 'c', now: NOW.toISOString() }), null, 'un loc liber');
  assert.deepEqual(svc(p, 's2').assignments['voc#1'], { volunteer: 'c', status: 'confirmed', took: true });
  // the leader puts someone else there afterwards: the mark goes away with the old person
  assert.equal(applyPlanOp(p, { op: 'assign', id: 's1', position: 'chit', slot: 0, volunteer: 'e', status: 'pending' }), null);
  assert.equal(svc(p, 's1').assignments['chit#0'].took, undefined);
});

test('🙋 un loc îl ia doar omul însuși, nu altcineva în numele lui', () => {
  const p = base(), op = { op: 'takePlace', id: 's1', place: 'chit#0', person: 'b' };
  assert.equal(mayDo({ role: 'volunteer', person: 'b' }, op, p), '');
  assert.match(mayDo({ role: 'volunteer', person: 'd' }, op, p), /doar pentru tine/);
  assert.match(mayDo({ role: 'leader', person: 'a', leads: [] }, op, p), /omul însuși/);
  assert.equal(mayDo({ role: 'coordinator' }, op, p), '');
});

test('🙋 funcția din baza de date spune aceleași lucruri ca regula, iar telefonul și calculatorul o arată', () => {
  const rd = f => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
  const sql = rd('../../../supabase/migrations/20261224090000_reverb_plan_take.sql'), rules = rd('../src/plan.js');
  for (const words of ['Locul e ocupat', 'Locul nu există', 'Serviciul a trecut', 'Ești deja pe program în ziua asta.', 'La postul acesta ai spus că nu poți. Dacă poți totuși, apasă „Pot” la locul tău.', 'iar tu nu ai postul acesta. Vorbește cu liderul.', 'Biserica nu a pornit încă „locurile care se iau singure”.'])
    assert.ok(sql.includes(words) && rules.includes(words), `aceleași cuvinte în regulă și în baza de date: ${words}`);
  assert.match(sql, /security definer set search_path = ''/);
  assert.match(sql, /revoke all on function public\.reverb_plan_take\(uuid, text, text\) from public, anon;/);
  assert.match(sql, /me text := public\.reverb_me\(c\)/, 'omul e mereu cel care a intrat, niciodată un nume trimis de telefon');
  assert.doesNotMatch(sql, /person\s+text/, 'funcția nu primește pentru cine se ia locul');
  const web = rd('../../web/index.html'), hub = rd('../public/planning.html');
  assert.match(web, /Locuri pe care le poți lua/); assert.match(web, /rpc\('reverb_plan_take'/); assert.match(web, /Caută înlocuitor/);
  assert.match(web, /openPlaces\(doc, G\.me\)/);
  assert.match(hub, /a luat singur locul/);
  assert.equal(rd('../../web/core/plan.js'), rules); assert.equal(rd('../../../supabase/functions/_shared/plan.js'), rules);
});
