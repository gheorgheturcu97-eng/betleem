import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, mayDo, calendarFeed } from '../src/plan.js';

const setup = () => { const p = defaultPlan();
  p.departments = [{ id: 'dm', name: 'Media', color: '#000000', positions: [{ id: 'pc', name: 'Cameră', needed: 1 }] }, { id: 'dl', name: 'Laudă', color: '#000000', positions: [{ id: 'pv', name: 'Voce', needed: 2 }] }];
  p.volunteers = [{ id: 'a', name: 'Ion Test', leader: true, positions: ['pc'] }, { id: 'b', name: 'Ana Test', positions: ['pv'] }];
  p.services = [{ id: 's1', date: '2026-12-20T15:00:00.000Z', title: 'Concert de colinde', items: [], assignments: { pc: { volunteer: 'a', status: 'confirmed' }, pv: { volunteer: 'b', status: 'declined' } } },
    { id: 's0', date: '2025-01-05T15:00:00.000Z', title: 'Demult', items: [], assignments: { pc: { volunteer: 'a', status: 'confirmed' } } }];
  p.meetings = [{ id: 'm1', title: 'Întâlnirea liderilor', date: '2026-12-22T17:00:00.000Z', agenda: [] }];
  p.tasks = [{ id: 't1', text: 'Verific camera, bateriile; cablurile', who: 'a', due: '2026-12-19' }, { id: 't2', text: 'Gata deja', who: 'a', due: '2026-12-18', done: true }];
  return p; };
const now = new Date('2026-12-16T12:00:00Z');

test('📅 calendarul unui om: slujirile lui, întâlnirile liderilor, sarcinile cu termen; fără numele altora', () => {
  const p = setup(), ics = calendarFeed(p, 'a', { now, church: 'Biserica de test' });
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/); assert.match(ics, /END:VCALENDAR\r\n$/);
  assert.match(ics, /SUMMARY:Concert de colinde · Cameră/); assert.match(ics, /DTSTART:20261220T150000Z/);
  assert.match(ics, /SUMMARY:Întâlnirea liderilor/);
  assert.match(ics, /DTSTART;VALUE=DATE:20261219/); assert.ok(ics.includes(String.raw`Verific camera\, bateriile\; cablurile`));
  assert.ok(!/Gata deja|Demult/.test(ics), 'nici ce e gata, nici ce a trecut demult');
  assert.ok(!/Ion Test|Ana Test/.test(ics), 'fără nume de oameni');
  assert.ok(ics.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75), 'rânduri de cel mult 75 de octeți');
  const b = calendarFeed(p, 'b', { now });
  assert.ok(!/Concert/.test(b), 'a refuzat: nu apare'); assert.ok(!/Întâlnirea/.test(b), 'nu e lider');
  assert.equal(calendarFeed(p, 'nimeni', { now }), '');
});

test('🔑 linkul de calendar: cheie separată, se poate opri; liderul unui departament doar pentru oamenii lui', () => {
  const p = setup(); applyPlanOp(p, { op: 'newLink', volunteer: 'a' }); const tok = p.volunteers[0].token;
  assert.equal(applyPlanOp(p, { op: 'newCalKey', volunteer: 'a' }), null);
  const k = p.volunteers[0].calKey; assert.ok(k.length >= 20); assert.notEqual(k, tok);
  applyPlanOp(p, { op: 'dropCalKey', volunteer: 'a' }); assert.equal(p.volunteers[0].calKey, undefined); assert.equal(p.volunteers[0].token, tok, 'linkul personal rămâne');
  assert.equal(mayDo({ role: 'leader', leads: ['Media'] }, { op: 'newCalKey', volunteer: 'a' }, p), '');
  assert.ok(mayDo({ role: 'leader', leads: ['Media'] }, { op: 'newCalKey', volunteer: 'b' }, p));
  // 29 dec. 2026: fiecare om își face și își oprește singur linkul, dar numai pe al lui
  assert.equal(mayDo({ role: 'member', person: 'b' }, { op: 'newCalKey', volunteer: 'b' }, p), '');
  assert.equal(mayDo({ role: 'member', person: 'b' }, { op: 'dropCalKey', volunteer: 'b' }, p), '');
  assert.ok(mayDo({ role: 'member', person: 'b' }, { op: 'newCalKey', volunteer: 'a' }, p), 'nu și pe al altcuiva');
  assert.ok(mayDo({ role: 'member' }, { op: 'newCalKey', volunteer: 'b' }, p), 'fără să se știe cine e omul, nu');
  assert.ok(mayDo({ role: 'member', person: 'b' }, { op: 'newLink', volunteer: 'b' }, p), 'linkul personal (cheia de intrare) rămâne la lideri');
});

test('🔒 online pleacă doar amprenta cheii de calendar, nu cheia', async () => {
  const { pub } = await import('../src/reverb-sync.js');
  const { createHash } = await import('node:crypto');
  const o = pub({ id: 'a', name: 'Ion Test', token: 'x'.repeat(24), calKey: 'k'.repeat(24), calHash: 'vechi' });
  assert.equal(o.calKey, undefined); assert.equal(o.token, undefined);
  assert.equal(o.calHash, createHash('sha256').update('k'.repeat(24)).digest('hex'));
  assert.equal(pub({ id: 'b', name: 'Ana Test', calHash: 'vechi' }).calHash, undefined, 'cheia oprită: nici amprenta');
});

// 📱 29 dec. 2026, found on the owner's iPhone: a link made on the phone answered „nu mai e valabil” until a church computer
// had picked the key up, and „Link nou” pressed meanwhile lost it. Now the phone keeps the key and the plan only its fingerprint.
test('📱 linkul făcut pe telefon: în plan intră doar amprenta, iar omul și-o pune doar lui', async () => {
  const { createHash } = await import('node:crypto'); const sha = k => createHash('sha256').update(k).digest('hex');
  const p = setup(); p.volunteers[1].calKey = 'veche'.repeat(5);
  assert.ok(!applyPlanOp(p, { op: 'setCalHash', volunteer: 'b', hash: sha('cheia de pe telefon 0001') }));
  assert.equal(p.volunteers[1].calHash, sha('cheia de pe telefon 0001')); assert.equal(p.volunteers[1].calKey, undefined, 'cheia veche nu rămâne în plan');
  assert.ok(applyPlanOp(p, { op: 'setCalHash', volunteer: 'b', hash: 'nu e amprentă' }), 'altceva decât o amprentă e refuzat');
  assert.equal(mayDo({ role: 'member', person: 'b' }, { op: 'setCalHash', volunteer: 'b' }, p), '');
  assert.ok(mayDo({ role: 'member', person: 'b' }, { op: 'setCalHash', volunteer: 'a' }, p), 'altuia nu');
  applyPlanOp(p, { op: 'dropCalKey', volunteer: 'b' }); assert.equal(p.volunteers[1].calHash, undefined, 'oprit: nici amprenta');
});

test('📱 calculatorul păstrează amprenta făcută pe telefon și își lasă cheia când telefonul o schimbă sau o oprește', async () => {
  const { pub, mergePlan } = await import('../src/reverb-sync.js');
  const { createHash } = await import('node:crypto'); const sha = k => createHash('sha256').update(k).digest('hex');
  const newToken = () => 't'.repeat(24), opt = { liveId: null, newToken };
  const mk = vols => ({ services: [], departments: [], volunteers: vols });
  const h2 = sha('cheia de pe telefon 0002');
  assert.equal(pub({ id: 'b', name: 'Ana Test', calHash: h2 }).calHash, h2, 'amprenta de pe telefon pleacă mai departe neschimbată');
  // 1) made on the phone; this computer has no key for her: the fingerprint stays, round after round
  { const plan = mk([{ id: 'b', name: 'Ana Test', token: 'x'.repeat(24) }]), base = mk([{ id: 'b', name: 'Ana Test' }]);
    let agreed = mergePlan(plan, base, mk([{ id: 'b', name: 'Ana Test', calHash: h2 }]), opt);
    assert.equal(agreed.volunteers[0].calHash, h2);
    agreed = mergePlan(plan, structuredClone(agreed), structuredClone(agreed), opt);
    assert.equal(agreed.volunteers[0].calHash, h2, 'nu se pierde la a doua sincronizare'); assert.equal(plan.volunteers[0].calKey, undefined); }
  // 2) she had a link made on this computer and made a new one on the phone: the computer's key goes
  { const k1 = 'k'.repeat(24), plan = mk([{ id: 'b', name: 'Ana Test', token: 'x'.repeat(24), calKey: k1 }]), base = mk([{ id: 'b', name: 'Ana Test', calHash: sha(k1) }]);
    const agreed = mergePlan(plan, base, mk([{ id: 'b', name: 'Ana Test', calHash: h2 }]), opt);
    assert.equal(agreed.volunteers[0].calHash, h2); assert.equal(plan.volunteers[0].calKey, undefined, 'cheia veche de pe calculator nu mai pune amprenta ei la loc'); }
  // 3) stopped from the phone: gone here too
  { const k1 = 'k'.repeat(24), plan = mk([{ id: 'b', name: 'Ana Test', token: 'x'.repeat(24), calKey: k1 }]), base = mk([{ id: 'b', name: 'Ana Test', calHash: sha(k1) }]);
    const agreed = mergePlan(plan, base, mk([{ id: 'b', name: 'Ana Test' }]), opt);
    assert.equal(agreed.volunteers[0].calHash, undefined); assert.equal(plan.volunteers[0].calKey, undefined); }
  // 4) a link just made on this computer (not online yet) is not taken for a stopped one
  { const k1 = 'n'.repeat(24), plan = mk([{ id: 'b', name: 'Ana Test', token: 'x'.repeat(24), calKey: k1 }]), base = mk([{ id: 'b', name: 'Ana Test' }]);
    const agreed = mergePlan(plan, base, mk([{ id: 'b', name: 'Ana Test' }]), opt);
    assert.equal(agreed.volunteers[0].calHash, sha(k1)); assert.equal(plan.volunteers[0].calKey, k1); }
  // 5) a phone still on the old page puts the key itself in the plan: taken here, only the fingerprint goes back (as before)
  { const k3 = 'p'.repeat(24), plan = mk([{ id: 'b', name: 'Ana Test', token: 'x'.repeat(24) }]), base = mk([{ id: 'b', name: 'Ana Test' }]);
    const agreed = mergePlan(plan, base, mk([{ id: 'b', name: 'Ana Test', calKey: k3 }]), opt);
    assert.equal(agreed.volunteers[0].calKey, undefined); assert.equal(agreed.volunteers[0].calHash, sha(k3)); }
});
