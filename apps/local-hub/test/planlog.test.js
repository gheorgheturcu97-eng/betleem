import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, applyLogged, undoLogged, LOG_MAX } from '../src/plan.js';

// invented names only
function plan() {
  const p = defaultPlan();
  applyPlanOp(p, { op: 'addService', title: 'Duminică', date: '2027-01-03T10:00:00' });
  const sunet = p.departments.flatMap(d => d.positions).find(x => x.name === 'Sunet');
  applyPlanOp(p, { op: 'saveVolunteer', volunteer: { name: 'Test Unu', positions: [sunet.id] } });
  applyPlanOp(p, { op: 'saveVolunteer', volunteer: { name: 'Test Doi', positions: [sunet.id] } });
  return { p, s: p.services[0], sunet, v1: p.volunteers[0], v2: p.volunteers[1] };
}

test('📜 jurnal: fiecare schimbare lasă o urmă: cine, ce, când; un loc schimbat se poate anula', () => {
  const { p, s, sunet, v1, v2 } = plan();
  assert.equal(applyLogged(p, { op: 'assign', id: s.id, position: sunet.id, slot: 0, volunteer: v1.id }, { kind: 'om', name: 'Lider' }), null);
  assert.equal(applyLogged(p, { op: 'assign', id: s.id, position: sunet.id, slot: 0, volunteer: v2.id }, { kind: 'asistent', name: 'Asistent' }), null);
  assert.equal(p.log.length, 2);
  const [a, b] = p.log;
  assert.match(a.text, /Test Unu pus pe Sunet \(așteaptă răspuns\) · Duminică, 2027-01-03/);
  assert.deepEqual(b.who, { kind: 'asistent', name: 'Asistent' });
  assert.equal(b.serviceId, s.id); assert.ok(b.at);
  assert.equal(undoLogged(p, b.id, { name: 'Lider' }), null);
  assert.equal(s.assignments[sunet.id + '#0'].volunteer, v1.id, 'înapoi la Test Unu');
  assert.ok(b.undone); assert.match(p.log.at(-1).text, /^a anulat: Test Doi pus pe Sunet/);
  assert.equal(undoLogged(p, b.id, {}), 'E deja anulat');
});

test('📜 jurnal: „Completează echipa” spune câte locuri a pus, iar „Anulează” le golește doar pe acelea', () => {
  const { p, s, sunet, v1 } = plan();
  const live = p.departments.flatMap(d => d.positions).find(x => x.name === 'Live stream');
  applyPlanOp(p, { op: 'saveVolunteer', volunteer: { ...v1, positions: [sunet.id, live.id] } });
  applyPlanOp(p, { op: 'assign', id: s.id, position: live.id, slot: 0, volunteer: v1.id, status: 'confirmed' });   // put by hand before
  assert.equal(applyLogged(p, { op: 'autoAssign', id: s.id }, { kind: 'echipa', name: 'Completează echipa' }), null);
  const e = p.log.at(-1);
  assert.match(e.text, /a completat echipa: 1 loc/);
  assert.equal(undoLogged(p, e.id, {}), null);
  assert.ok(!s.assignments[sunet.id + '#0'], 'locul pus singur e gol din nou');
  assert.equal(s.assignments[live.id + '#0'].volunteer, v1.id, 'locul pus de mână rămâne');
});

test('📜 jurnal: programul șters revine, ora de final și momentele se pot anula; ce nu se poate anula spune asta', () => {
  const { p, s } = plan();
  applyLogged(p, { op: 'setItems', id: s.id, items: [{ kind: 'sermon', title: 'Predică', minutes: 30 }] });
  applyLogged(p, { op: 'updateService', id: s.id, end: '11:30' });
  assert.match(p.log.at(-1).text, /ora de final 11:30/);
  assert.equal(undoLogged(p, p.log.at(-1).id, {}), null); assert.equal(s.end, undefined);
  applyLogged(p, { op: 'deleteService', id: s.id });
  assert.equal(p.services.length, 0);
  assert.equal(undoLogged(p, p.log.at(-1).id, {}), null);
  assert.equal(p.services[0].items[0].title, 'Predică', 'programul șters a revenit cu momentele lui');
  applyLogged(p, { op: 'addSundays', count: 1 });
  assert.equal(undoLogged(p, p.log.at(-1).id, {}), 'Pasul acesta nu se poate anula');
});

test('📜 jurnal: o operație greșită nu se scrie; jurnalul are capăt', () => {
  const { p } = plan();
  assert.ok(applyLogged(p, { op: 'assign', id: 'nu-exista', position: 'x', slot: 0, volunteer: 'y' }));
  assert.equal((p.log || []).length, 0);
  for (let i = 0; i < LOG_MAX + 5; i++) applyLogged(p, { op: 'updateService', id: p.services[0].id, title: 'T' + i });
  assert.equal(p.log.length, LOG_MAX);
  assert.match(p.log.at(-1).text, /a schimbat programul/);
});
