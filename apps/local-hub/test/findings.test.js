import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, findings } from '../src/plan.js';

// a plan with 4 Sundays from 2027-01-03, one volunteer per test (invented names, no personal data)
const now = new Date('2027-01-02T09:00:00');
function plan() {
  const p = defaultPlan();
  for (const d of ['2027-01-03', '2027-01-10', '2027-01-17', '2027-01-24', '2027-01-31']) applyPlanOp(p, { op: 'addService', title: 'Duminică', date: d + 'T10:00:00' });
  return p;
}
const vol = (p, name, posName, extra = {}) => {
  const pos = p.departments.flatMap(d => d.positions).find(x => x.name === posName);
  applyPlanOp(p, { op: 'saveVolunteer', volunteer: { name, positions: [pos.id], ...extra } });
  return { v: p.volunteers.at(-1), pos };
};

test('🧭 constatări: o singură listă, cea mai urgentă prima, cu motivul fiecăreia', () => {
  const p = plan(), [s1] = p.services;
  const { v, pos } = vol(p, 'Test Unu', 'Sunet');
  s1.assignments[pos.id + '#0'] = { volunteer: v.id, status: 'pending' };
  const f = findings(p, now);
  assert.ok(f.length > 0);
  for (let i = 1; i < f.length; i++) assert.ok(f[i - 1].level >= f[i].level, 'ordonate după gravitate');
  const pend = f.find(x => x.kind === 'pending');
  assert.equal(pend.level, 3, 'programul e mâine: roșu');
  assert.match(pend.text, /Test Unu n-a răspuns \(Sunet\)/);
  assert.ok(f.every(x => x.why), 'fiecare are motivul scris');
  assert.ok(f.some(x => x.kind === 'empty' && x.serviceId === s1.id), 'locurile libere de mâine');
});

test('🧭 constatări: cere să fie scos, lipsește, pus de două ori', () => {
  const p = plan(), s1 = p.services[0];
  const { v, pos } = vol(p, 'Test Doi', 'Sunet', { away: ['2027-01-03'] });
  const live = p.departments.flatMap(d => d.positions).find(x => x.name === 'Live stream');
  s1.assignments[pos.id + '#0'] = { volunteer: v.id, status: 'leave' };
  s1.assignments[live.id + '#0'] = { volunteer: v.id, status: 'confirmed' };
  const kinds = findings(p, now).map(x => x.kind);
  for (const k of ['leave', 'away', 'double']) assert.ok(kinds.includes(k), k);
});

test('🧭 constatări noi: post gol 3 programe la rând; „nu pot” des (fără scor, doar o discuție)', () => {
  const p = plan();
  assert.ok(!findings(p, now).some(x => x.kind === 'emptyRun'), 'un post pe care biserica nu l-a folosit niciodată nu e semnalat');
  const { v, pos } = vol(p, 'Test Trei', 'Foto');
  p.services[0].assignments[pos.id + '#0'] = { volunteer: v.id, status: 'confirmed' };
  const run = findings(p, now).filter(x => x.kind === 'emptyRun');
  assert.equal(run.length, 1, 'un singur rând pentru toate posturile goale');
  assert.deepEqual(run[0].posts, ['Foto']);
  for (const s of p.services.slice(0, 3)) s.assignments[pos.id + '#0'] = { volunteer: v.id, status: 'declined' };
  const d = findings(p, new Date('2027-01-25T09:00:00')).find(x => x.kind === 'declines');
  assert.equal(d.level, 0, 'doar informație');
  assert.match(d.why, /întreabă-l/);
});

test('🧭 constatări: un program arhivat sau trecut nu mai cere nimic; un plan gol nu dă erori', () => {
  assert.deepEqual(findings(defaultPlan(), now), []);
  const p = plan(); p.services.forEach(s => { s.archived = true; });
  assert.deepEqual(findings(p, now), []);
});

test('⏱ constatări: programul trece de ora la care trebuie să se termine (aceleași praguri ca timeLevel)', () => {
  const p = plan(), s = p.services[0];
  assert.equal(applyPlanOp(p, { op: 'updateService', id: s.id, end: '11:30' }), null);
  assert.equal(s.end, '11:30');
  applyPlanOp(p, { op: 'setItems', id: s.id, items: [{ kind: 'other', title: 'A', minutes: 60 }, { kind: 'sermon', title: 'B', minutes: 45 }] });
  const long = findings(p, now).find(x => x.kind === 'long');
  assert.equal(long.level, 2); assert.match(long.text, /durează 105 min: trece de ora 11:30/); assert.match(long.why, /15 min peste/);
  applyPlanOp(p, { op: 'setItems', id: s.id, items: [{ kind: 'other', title: 'A', minutes: 85 }] });
  assert.equal(findings(p, now).find(x => x.kind === 'long').level, 1, 'aproape plin: galben');
  applyPlanOp(p, { op: 'updateService', id: s.id, end: '' });
  assert.equal(s.end, undefined); assert.ok(!findings(p, now).some(x => x.kind === 'long'));
});
