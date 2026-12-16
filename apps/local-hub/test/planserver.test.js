import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { savePlanOps } from '../../web/core/planserver.js';
import { defaultPlan, applyPlanOp } from '../src/plan.js';

// a fake database: one row { doc, version }; `other` simulates someone saving between our read and our write
function db(doc) {
  const row = { doc: structuredClone(doc), version: 1 }, ops = [];
  return { row, ops,
    load: async () => structuredClone(row),
    store: async (d, v) => { if (row.version !== v) return 0; row.doc = structuredClone(d); row.version = v + 1; return row.version; } };
}
function base() {
  const p = defaultPlan();
  applyPlanOp(p, { op: 'addService', title: 'Duminică', date: '2027-01-03T10:00:00' });
  const pos = n => p.departments.flatMap(d => d.positions).find(x => x.name === n).id;
  applyPlanOp(p, { op: 'saveVolunteer', volunteer: { name: 'Test Unu', positions: [pos('Sunet'), pos('Vocal')] } });
  return { p, s: p.services[0], pos, v: p.volunteers[0] };
}
const leaderMedia = { role: 'leader', leads: ['Media'] };

test('🔐 server: liderul își schimbă departamentul (merge și se salvează)', async () => {
  const { p, s, pos, v } = base(), d = db(p);
  const r = await savePlanOps({ actor: leaderMedia, ops: [{ op: 'assign', id: s.id, position: pos('Sunet'), slot: 0, volunteer: v.id }], load: d.load, store: d.store });
  assert.equal(r.error, undefined); assert.equal(r.version, 2);
  assert.equal(d.row.doc.services[0].assignments[pos('Sunet') + '#0'].volunteer, v.id);
});

test('🔐 server: liderul NU schimbă alt departament (refuzat, cu motivul) și nu se salvează nimic', async () => {
  const { p, s, pos, v } = base(), d = db(p);
  const r = await savePlanOps({ actor: leaderMedia, ops: [{ op: 'assign', id: s.id, position: pos('Vocal'), slot: 0, volunteer: v.id }], load: d.load, store: d.store });
  assert.equal(r.status, 403); assert.match(r.error, /doar echipa departamentului tău/);
  assert.equal(d.row.version, 1, 'nimic salvat');
});

test('🔐 server: voluntarul nu poate schimba programul; un pachet cu o singură operație interzisă cade întreg', async () => {
  const { p, s, pos, v } = base(), d = db(p);
  const r = await savePlanOps({ actor: { role: 'member' }, ops: { op: 'updateService', id: s.id, title: 'X' }, load: d.load, store: d.store });
  assert.equal(r.status, 403);
  const r2 = await savePlanOps({ actor: leaderMedia, ops: [{ op: 'assign', id: s.id, position: pos('Sunet'), slot: 0, volunteer: v.id }, { op: 'deleteService', id: s.id }], load: d.load, store: d.store });
  assert.equal(r2.status, 403); assert.equal(d.row.version, 1);
});

test('🔐 server: două salvări în același timp, niciuna pierdută (a doua se reface pe copia nouă)', async () => {
  const { p, s, pos, v } = base(), d = db(p);
  let first = true;
  const load = async () => { const x = await d.load();
    if (first) { first = false; const y = structuredClone(d.row.doc); applyPlanOp(y, { op: 'updateService', id: s.id, end: '11:30' }); d.row.doc = y; d.row.version++; }   // someone saves meanwhile
    return x; };
  const r = await savePlanOps({ actor: { role: 'coordinator' }, ops: [{ op: 'assign', id: s.id, position: pos('Sunet'), slot: 0, volunteer: v.id }], load, store: d.store });
  assert.equal(r.error, undefined); assert.equal(r.version, 3);
  assert.equal(d.row.doc.services[0].end, '11:30', 'salvarea celuilalt a rămas');
  assert.equal(d.row.doc.services[0].assignments[pos('Sunet') + '#0'].volunteer, v.id, 'și a noastră');
});

test('🔐 server: dacă cineva salvează mereu între timp, după 3 încercări spune asta; operații greșite = 400', async () => {
  const { p, s } = base(), d = db(p);
  const r = await savePlanOps({ actor: { role: 'coordinator' }, ops: [{ op: 'updateService', id: s.id, title: 'X' }], load: d.load, store: async () => 0 });
  assert.equal(r.status, 409);
  assert.equal((await savePlanOps({ actor: { role: 'coordinator' }, ops: [], load: d.load, store: d.store })).status, 400);
});

test('🔐 aceeași logică pe telefon și în funcția Supabase (copii identice)', () => {
  const rd = u => fs.readFileSync(new URL(u, import.meta.url), 'utf8');
  assert.equal(rd('../../../supabase/functions/_shared/planserver.js'), rd('../../web/core/planserver.js'), 'cp apps/web/core/planserver.js supabase/functions/_shared/');
  assert.equal(rd('../../../supabase/functions/_shared/plan.js'), rd('../src/plan.js'), 'cp apps/local-hub/src/plan.js supabase/functions/_shared/plan.js');
});
