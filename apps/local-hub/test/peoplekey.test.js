import test from 'node:test';
import assert from 'node:assert/strict';
import { createReverbSync } from '../src/reverb-sync.js';
import { newToken } from '../src/plan.js';
import { seal, unseal, openDoc, sealDoc, keyStore, keyCode, parseKey } from '../src/peoplekey.js';

const K1 = 'a1'.repeat(32), K2 = 'b2'.repeat(32);

test('🔒 cheia oamenilor: se deschide doar cu cheia ei; textul schimbat nu se deschide', () => {
  const b = seal({ contacts: [{ name: 'Om Unu', phone: '0700000001' }] }, K1);
  assert.ok(!b.includes('Om Unu') && !b.includes('0700000001'));
  assert.equal(unseal(b, K1).contacts[0].name, 'Om Unu');
  assert.equal(unseal(b, K2), null);                                                   // another key
  assert.equal(unseal(b.slice(0, -4) + 'AAAA', K1), null);                             // changed on the way
  assert.equal(parseKey(keyCode(K1)), K1); assert.equal(parseKey('scurt'), '');
  const files = {}, fs = { readFileSync: f => { if (!files[f]) throw new Error('x'); return files[f]; }, writeFileSync: (f, d, o) => { files[f] = d; files.mode = o?.mode; }, chmodSync() {} };
  const ks = keyStore('/k', fs); assert.equal(ks.get('c'), ''); const k = ks.make('c'); assert.match(k, /^[0-9a-f]{64}$/); assert.equal(ks.make('c'), k); assert.equal(files.mode, 0o600);
  assert.equal(keyStore('/k', fs).get('c'), k); assert.ok(!keyStore('/k', fs).set('c', 'nu')); assert.equal(keyStore('/k', fs).get('c'), k);
  const d = sealDoc({ goals: [1], contacts: { contacts: [{ name: 'X' }] } }, K1); assert.ok(!('contacts' in d) && d.contactsSealed && d.goals);
  assert.deepEqual(openDoc(d, K1).doc.contacts, { contacts: [{ name: 'X' }] }); assert.equal(openDoc(d, '').blind, true); assert.equal(openDoc(d, K2).bad, true);
  assert.deepEqual(sealDoc({ contacts: 1 }, ''), { contacts: 1 });                    // no key here: as before
});

test('🔒 două calculatoare cu aceeași cheie: online stă doar textul criptat; un al treilea fără cheie nu strică lista', async () => {
  const cloud = { doc: { services: [], departments: [], volunteers: [] }, version: 1, lead: null, leadV: 0 };
  const fetchImpl = async (url, o) => {
    const m = JSON.parse(o.body), ok = b => ({ ok: true, status: 200, json: async () => b });
    if (m.action === 'pull') return ok({ church: { id: 'c', name: 'B' }, doc: cloud.doc, version: cloud.version, people: [] });
    if (m.action === 'push') { cloud.doc = m.doc; return ok({ version: ++cloud.version }); }
    if (m.action === 'leadPull') return ok({ doc: cloud.lead, version: cloud.leadV });
    if (m.action === 'leadPush') { if (m.version !== cloud.leadV) return { ok: false, status: 409, json: async () => ({ conflict: true }) }; cloud.lead = m.doc; return ok({ version: ++cloud.leadV }); }
    return ok({});
  };
  const pc = (name, key) => { const files = {}, box = { goals: [], contacts: { contacts: [], bin: [], state: { prefs: {}, ev: {}, meta: {}, templates: [] } } };
    const r = createReverbSync({ file: '/' + name, fs: { readFileSync: f => { if (!files[f]) throw new Error('x'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } },
      getPlan: () => ({ services: [], departments: [], volunteers: [] }), liveId: () => null, applied: () => {}, newToken, hubUrl: () => '', fetchImpl, every: 1e9,
      lead: { get: () => structuredClone(box.d || box), apply: (id, d) => { const n = structuredClone(d); if (!d.contacts) n.contacts = (box.d || box).contacts; box.d = n; },   // like the hub: no list → its own stays
        open: (id, doc) => openDoc(doc, key), seal: (id, doc) => sealDoc(doc, key) } });
    return { r, box, now: () => box.d || box }; };
  const a = pc('a', K1), b = pc('b', K1), c = pc('c', '');
  a.box.contacts.contacts = [{ id: 'ca', name: 'Om Unu', phone: '0700000001' }];
  for (const x of [a, b, c]) await x.r.link('k'.repeat(30), 'c');
  await a.r.syncNow(); await b.r.syncNow();
  const online = JSON.stringify(cloud.lead);
  assert.ok(!online.includes('Om Unu') && !online.includes('0700000001') && cloud.lead.contactsSealed, 'online there is only the sealed list');
  assert.deepEqual(b.now().contacts.contacts.map(x => x.name), ['Om Unu']);                // the other coordinator's computer opens it
  // a change on each computer, both survive (merged here, plain)
  const da = a.now(); da.contacts.contacts.push({ id: 'cb', name: 'Om Doi' }); a.box.d = da;
  const db = b.now(); db.contacts.contacts[0].phone = '0711111111'; b.box.d = db;
  await a.r.syncNow(); await b.r.syncNow(); await a.r.syncNow();
  for (const x of [a, b]) assert.deepEqual(x.now().contacts.contacts.map(p => [p.id, p.phone || '']).sort(), [['ca', '0711111111'], ['cb', '']]);
  // a computer without the key: its own list stays, the one online stays sealed and whole, its goals still travel
  c.box.contacts.contacts = [{ id: 'zz', name: 'Doar la C' }];
  const before = cloud.lead.contactsSealed; await c.r.syncNow();
  const dc = c.now(); dc.goals = [...(dc.goals || []), { id: 'gc', text: 'De la C' }]; c.box.d = dc; await c.r.syncNow();
  assert.equal(cloud.lead.contactsSealed, before); assert.ok(!JSON.stringify(cloud.lead).includes('Doar la C'));
  assert.deepEqual(c.now().contacts.contacts.map(p => p.id), ['zz']);
  await a.r.syncNow(); assert.ok(a.now().goals.some(g => g.id === 'gc')); assert.equal(a.now().contacts.contacts.length, 2);
});
