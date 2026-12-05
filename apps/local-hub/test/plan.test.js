import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, serviceWarnings, nextSundays, needFor, placesOf, urgency, timeLevel, offerFor, noBreak, parseNews } from '../src/plan.js';

test('nextSundays gives Sundays at the chosen hour', () => {
  const d = nextSundays(new Date('2026-11-17T12:00:00'), 3, '10:30');
  assert.deepEqual(d.map(x => [x.getDay(), x.getHours(), x.getMinutes(), x.getDate()]), [[0, 10, 30, 22], [0, 10, 30, 29], [0, 10, 30, 6]]);
});

test('plan: services, program, volunteers, assignments, warnings', () => {
  const p = defaultPlan();
  assert.equal(applyPlanOp(p, { op: 'addSundays', count: 4 }), null);
  assert.equal(p.services.length, 4);
  applyPlanOp(p, { op: 'addSundays', count: 4 });
  assert.equal(p.services.length, 4, 'no duplicates for the same Sunday');
  const s = p.services[0];
  applyPlanOp(p, { op: 'setItems', id: s.id, items: [{ kind: 'song', songId: 'x', key: 'G', minutes: 5 }, { kind: 'sermon', title: 'Predică', minutes: 35 }, { kind: 'hack', title: '<b>' }] });
  assert.equal(s.items.length, 3); assert.equal(s.items[2].kind, 'other');
  const vocal = p.departments[0].positions.find(x => x.name === 'Vocal');
  applyPlanOp(p, { op: 'saveVolunteer', volunteer: { name: 'Ana', phone: '0722', positions: [vocal.id], away: [s.date.slice(0, 10)] } });
  const ana = p.volunteers[0];
  assert.match(applyPlanOp(p, { op: 'assign', id: s.id, position: vocal.id, slot: 0, volunteer: ana.id }), /a blocat ziua/, 'a blocked day cannot be scheduled');
  applyPlanOp(p, { op: 'saveVolunteer', volunteer: { ...ana, away: [] } });
  applyPlanOp(p, { op: 'assign', id: s.id, position: vocal.id, slot: 0, volunteer: ana.id });
  applyPlanOp(p, { op: 'assign', id: s.id, position: vocal.id, slot: 1, volunteer: ana.id, status: 'confirmed' });
  applyPlanOp(p, { op: 'saveVolunteer', volunteer: { ...ana, away: [s.date.slice(0, 10)] } });   // blocked after being put: a warning
  const w = serviceWarnings(p, s);
  assert.ok(w.includes('Ana e pus de două ori'));
  assert.ok(w.includes('Ana a spus că lipsește în ziua asta'));
  assert.ok(w.some(x => /poziții neocupate/.test(x)));
  applyPlanOp(p, { op: 'copyItems', id: p.services[1].id, from: s.id });
  assert.equal(p.services[1].items.length, 3); assert.notEqual(p.services[1].items[0].id, s.items[0].id);
  applyPlanOp(p, { op: 'deleteVolunteer', id: ana.id });
  assert.equal(Object.keys(s.assignments).length, 0, 'removing a volunteer clears their slots');
  assert.equal(applyPlanOp(p, { op: 'nope' }), 'Operație necunoscută');
});

test('✕ / ＋ posts per service: the standard stays, one service needs only some posts; optional posts are added when needed', () => {
  const plan = defaultPlan();
  applyPlanOp(plan, { op: 'addService', date: '2030-01-06T08:00:00Z', title: 'Seară de închinare' });
  const s = plan.services[0], wor = plan.departments.find(d => d.name === 'Închinare');
  const tobe = wor.positions.find(p => p.name === 'Tobe'), ch2 = wor.positions.find(p => p.name === 'Chitară 2');
  assert.equal(needFor(s, ch2), 0); assert.equal(needFor(s, tobe), 1);
  const before = placesOf(plan, s).length;
  assert.equal(applyPlanOp(plan, { op: 'assign', id: s.id, position: tobe.id, slot: 0, volunteer: null }), null);
  applyPlanOp(plan, { op: 'setNeed', id: s.id, position: tobe.id, needed: 0 });
  applyPlanOp(plan, { op: 'setNeed', id: s.id, position: ch2.id, needed: 1 });
  assert.equal(placesOf(plan, s).length, before);
  assert.ok(!placesOf(plan, s).some(x => x.p.id === tobe.id)); assert.ok(placesOf(plan, s).some(x => x.p.id === ch2.id));
  applyPlanOp(plan, { op: 'setNeed', id: s.id, department: wor.id, name: 'Saxofon', needed: 1 });
  assert.ok(wor.positions.find(p => p.name === 'Saxofon').optional);
  applyPlanOp(plan, { op: 'addService', date: '2030-01-13T08:00:00Z', title: 'Duminică' });
  assert.equal(needFor(plan.services[1], tobe), 1);                       // the other services keep the standard
  applyPlanOp(plan, { op: 'setNeed', id: s.id, position: tobe.id, needed: 1 });
  assert.equal(s.need[tobe.id], undefined);                                 // back to the standard: nothing stored
  assert.equal(urgency('2030-01-06T08:00:00Z', new Date('2030-01-02T12:00:00Z')), 0);
  assert.equal(urgency('2030-01-06T08:00:00Z', new Date('2030-01-03T12:00:00Z')), 1);
  assert.equal(urgency('2030-01-06T08:00:00Z', new Date('2030-01-04T12:00:00Z')), 2);
  assert.equal(urgency('2030-01-06T08:00:00Z', new Date('2030-01-05T12:00:00Z')), 3);
  assert.equal(timeLevel(100, 600), 0); assert.equal(timeLevel(460, 600), 1); assert.equal(timeLevel(550, 600), 2); assert.equal(timeLevel(610, 600), 3);
});

test('🗓 "Când pot sluji": autofill takes who offered that day for the department, never who left the day out', () => {
  const plan = defaultPlan();
  applyPlanOp(plan, { op: 'addService', date: '2030-01-06T08:00:00Z', title: 'Duminică' });
  const s = plan.services[0], tobe = plan.departments[0].positions.find(p => p.name === 'Tobe');
  for (const n of ['Ana', 'Bogdan', 'Cristi']) applyPlanOp(plan, { op: 'saveVolunteer', volunteer: { name: n, positions: [tobe.id] } });
  const [ana, bog, cri] = plan.volunteers;
  Object.assign(ana, { offerFrom: '2030-01-01', offerTo: '2030-02-28', offer: { '2030-01-06': [] } });   // said „Nu pot” for the 6th
  Object.assign(cri, { offerFrom: '2030-01-01', offerTo: '2030-02-28', offer: { '2030-01-06': [plan.departments[0].id] } });   // offered Închinare that day
  applyPlanOp(plan, { op: 'autoAssign', id: s.id, department: plan.departments[0].id });
  assert.equal(s.assignments[`${tobe.id}#0`].volunteer, cri.id);
  assert.equal(offerFor(ana, '2030-01-06', plan.departments[0].id), 'no'); assert.equal(offerFor(bog, '2030-01-06', plan.departments[0].id), '');
  s.assignments[`${tobe.id}#0`].status = 'leave';
  assert.ok(serviceWarnings(plan, s).some(w => /cere să fie scos/.test(w)));
});

test('🗓 one Sunday, two programs: the answer for each program counts; 🔋 who serves every Sunday of a month is found', () => {
  const plan = defaultPlan(), wor = plan.departments[0].id, media = plan.departments[1].id;
  const v = { id: 'x', name: 'Andrei', offerFrom: '2030-01-01', offerTo: '2030-01-31', offer: { 's:am': [wor], 's:pm': [], '2030-01-13': [media] } };
  assert.equal(offerFor(v, '2030-01-06', wor, 'am'), 'yes'); assert.equal(offerFor(v, '2030-01-06', wor, 'pm'), 'no');
  assert.equal(offerFor(v, '2030-01-13', media, 'later'), 'yes'); assert.equal(offerFor(v, '2030-01-20', wor, 'new'), '');
  plan.volunteers.push({ id: 'x', name: 'Andrei', positions: [] }, { id: 'y', name: 'Bianca', positions: [] });
  for (const [i, d] of ['2030-01-06', '2030-01-13', '2030-01-20', '2030-01-27'].entries())
    plan.services.push({ id: 's' + i, date: d + 'T10:00:00', title: 'Duminică', items: [], assignments: { 'p#0': { volunteer: 'x', status: 'confirmed' }, ...(i % 2 ? { 'q#0': { volunteer: 'y', status: 'pending' } } : {}) } });
  assert.deepEqual(noBreak(plan, '2030-01').map(x => x.name), ['Andrei']);
});

test('↩ a deleted program comes back with „Anulează”, as it was', () => {
  const plan = defaultPlan();
  applyPlanOp(plan, { op: 'addService', date: '2030-01-06T08:00:00Z', title: 'Duminică' });
  const s = structuredClone(plan.services[0]); s.items = [{ kind: 'song', title: 'Aleluia' }];
  applyPlanOp(plan, { op: 'deleteService', id: s.id }); assert.equal(plan.services.length, 0);
  assert.equal(applyPlanOp(plan, { op: 'restoreService', service: s }), null);
  assert.equal(plan.services[0].id, s.id); assert.equal(plan.services[0].items[0].title, 'Aleluia');
});

test('parseNews turns a pasted list into announcements with details, dates and icons', () => {
  const n = parseNews(`•\u2060  Invitație pe sate seara: slujire și încurajare
• Lanțul de rugăciune (miercuri, joi, vineri)
• Evenimente din decembrie (slide ppt)
  - Crăciunul tinerilor, 11 dec. Ora 17:30
- Concertul de colinde 20 dec. Ora 17.00
• Departament ospitalitate: nevoie (familia X)`);
  assert.equal(n.length, 4);
  assert.deepEqual([n[0].title, n[0].detail, n[0].icon], ['Invitație pe sate seara', 'slujire și încurajare', '🚐']);
  assert.deepEqual(n[1].when, ['miercuri, joi, vineri']); assert.equal(n[1].title, 'Lanțul de rugăciune');
  assert.equal(n[2].slide, true); assert.equal(n[2].sub.length, 2);
  assert.deepEqual(n[2].sub[0], { title: 'Crăciunul tinerilor', detail: '', when: ['11 dec', '17:30'], slide: false, icon: '🎄' });
  assert.deepEqual(n[2].sub[1].when, ['20 dec', '17:00']);
  assert.equal(n[3].detail, 'nevoie (familia X)');
  assert.deepEqual(parseNews('Botez\nCina'), parseNews('Botez\nCina'));
  assert.equal(parseNews('Botez\nCina').length, 2);
  // the announcements stay on the moment when the program is saved
  const plan = defaultPlan(); applyPlanOp(plan, { op: 'addService', date: '2026-12-06T08:00:00.000Z', title: 'S' });
  applyPlanOp(plan, { op: 'setItems', id: plan.services[0].id, items: [{ kind: 'announcement', title: 'Anunțuri', news: '• Botez' }, { kind: 'song', title: 'A', news: 'x' }] });
  assert.equal(plan.services[0].items[0].news, '• Botez'); assert.equal(plan.services[0].items[1].news, undefined);
});

test('teamSong keeps the newest song sent to the team', () => {
  const plan = defaultPlan(); applyPlanOp(plan, { op: 'addService', date: '2026-12-06T08:00:00.000Z', title: 'S' });
  const sv = plan.services[0]; applyPlanOp(plan, { op: 'setItems', id: sv.id, items: [{ id: 'a', kind: 'song', songId: 'x1', title: 'Aleluia', key: 'G' }, { id: 'b', kind: 'prayer', title: 'R' }] });
  assert.equal(applyPlanOp(plan, { op: 'teamSong', id: sv.id, item: 'b' }), 'Nu găsesc cântarea în program');
  assert.equal(applyPlanOp(plan, { op: 'teamSong', id: sv.id, item: 'a', by: 'Ghiță', at: '2026-12-06T08:01:00.000Z' }), null);
  assert.deepEqual(plan.shout, { svc: sv.id, item: 'a', songId: 'x1', title: 'Aleluia', key: 'G', by: 'Ghiță', at: '2026-12-06T08:01:00.000Z' });
});

test('✕ kept: who said no and was replaced stays written on the service; put back → forgotten; never picked again by „Completează”', () => {
  const p = defaultPlan();
  applyPlanOp(p, { op: 'addSundays', count: 2 });
  const s = p.services[0], pos = p.departments[0].positions[0];
  for (const n of ['Ana', 'Bogdan', 'Cristi']) applyPlanOp(p, { op: 'saveVolunteer', volunteer: { name: n, positions: [pos.id] } });
  const [ana, bogdan, cristi] = p.volunteers;
  applyPlanOp(p, { op: 'assign', id: s.id, position: pos.id, slot: 0, volunteer: ana.id });
  s.assignments[`${pos.id}#0`].status = 'declined';                                   // Ana answered "Nu pot" (from her phone)
  applyPlanOp(p, { op: 'assign', id: s.id, position: pos.id, slot: 0, volunteer: bogdan.id });
  assert.deepEqual(s.no, [ana.id], 'the leader put Bogdan instead: Ana\'s no is kept');
  s.assignments[`${pos.id}#0`].status = 'leave';                                      // Bogdan had said yes, then asked to be taken off
  applyPlanOp(p, { op: 'assign', id: s.id, position: pos.id, slot: 0, volunteer: null });
  assert.deepEqual(s.no, [ana.id, bogdan.id], 'a leave that was approved counts too');
  applyPlanOp(p, { op: 'autoAssign', id: s.id });
  assert.equal(s.assignments[`${pos.id}#0`]?.volunteer, cristi.id, 'the automatic fill never asks again someone who said no for that day');
  applyPlanOp(p, { op: 'assign', id: s.id, position: pos.id, slot: 0, volunteer: ana.id });
  assert.deepEqual(s.no, [bogdan.id], 'Ana can come after all: put back by the leader, her no is forgotten (Cristi was only waiting: not a no)');
  applyPlanOp(p, { op: 'deleteVolunteer', id: bogdan.id });
  assert.equal(s.no, undefined, 'a deleted volunteer leaves no trace');
  assert.equal(p.services[1].no, undefined, 'other days are not touched');
});
