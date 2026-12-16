import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, mayDo, cleanHtml, SQUALITIES } from '../src/plan.js';
import { periodReview, thermometer } from '../public/analyze-core.js';

const setup = () => { const p = defaultPlan(); p.departments = [{ id: 'dm', name: 'Media', color: '#000000', positions: [] }, { id: 'dl', name: 'Laudă', color: '#000000', positions: [] }]; return p; };

test('📒 sesiunea: cadrul, rândurile celor patru întrebări (câte unul, mai mulți lideri deodată), termometrul fără nume', () => {
  const p = setup(), o = { op: 'saveSession', session: { title: 'Retreat ianuarie', date: '2027-01-15T09:00:00Z', kind: 'retreat' } };
  assert.equal(applyPlanOp(p, o), null); const id = o.session.id, S = () => p.sessions.find(x => x.id === id);
  applyPlanOp(p, { op: 'sessionLine', id, list: 'merge', text: 'Repetițiile de joi' });
  applyPlanOp(p, { op: 'sessionLine', id, list: 'merge', text: 'Echipa de sunet nouă' });
  assert.equal(S().lines.merge.length, 2);
  applyPlanOp(p, { op: 'sessionLine', id, list: 'merge', remove: S().lines.merge[0].id }); assert.deepEqual(S().lines.merge.map(l => l.text), ['Echipa de sunet nouă']);
  assert.match(applyPlanOp(p, { op: 'sessionLine', id, list: 'altceva', text: 'x' }), /necunoscută/);
  for (const v of [4, 2, 3]) applyPlanOp(p, { op: 'sessionVote', id, quality: 5, value: v });
  applyPlanOp(p, { op: 'sessionVote', id, quality: 0, value: 5 });
  assert.match(applyPlanOp(p, { op: 'sessionVote', id, quality: 0, value: 9 }), /Notă/);
  const th = thermometer(S(), SQUALITIES); assert.equal(th.rows[5].avg, 3); assert.equal(th.rows[5].n, 3); assert.equal(th.min, 5, 'factorul minim');
  applyPlanOp(p, { op: 'saveSession', session: { id, title: 'Retreat ianuarie 2027' } });
  assert.equal(S().lines.merge.length, 1, 'cadrul schimbat nu șterge ce au scris liderii'); assert.equal(S().kind, 'retreat');
});

test('📎 atașamente: linkuri http(s) sau fișiere păstrate pe calculatorul bisericii', () => {
  const p = setup(), o = { op: 'saveSession', session: { title: 'X' } }; applyPlanOp(p, o); const id = o.session.id;
  assert.equal(applyPlanOp(p, { op: 'sessionFile', id, file: { url: 'https://exemplu.ro/plan.pdf', name: 'Planul' } }), null);
  assert.match(applyPlanOp(p, { op: 'sessionFile', id, file: { url: 'javascript:alert(1)' } }), /http/);
  assert.equal(applyPlanOp(p, { op: 'sessionFile', id, file: { stored: 'raport anual.pdf', size: 1200 } }), null);
  assert.match(applyPlanOp(p, { op: 'sessionFile', id, file: { stored: '../../etc/passwd' } }), /lipsă/);
  assert.equal(p.sessions[0].files.length, 2);
});

test('🧼 notițele: rămân titlurile, listele și linkurile; scripturile și atributele periculoase dispar', () => {
  const h = cleanHtml('<h2 onclick="x()">Titlu</h2><p>Text <b>tare</b> &amp; <a href="https://a.ro/x?y=1&z=2" onmouseover="x">link</a></p><script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">rău</a><ul><li>unu</li></ul> 3 < 5');
  assert.ok(h.includes('<h2>Titlu</h2>')); assert.ok(h.includes('<b>tare</b>')); assert.ok(h.includes('<ul><li>unu</li></ul>'));
  assert.ok(h.includes('<a href="https://a.ro/x?y=1&amp;z=2" target="_blank" rel="noopener">link</a>'));
  assert.ok(!/script|onerror|onclick|onmouseover|javascript|<img/i.test(h)); assert.ok(h.includes('3 &lt; 5'));
});

test('🔐 sesiunea unui departament o ține liderul lui; a bisericii, orice lider', () => {
  const p = setup(), o = { op: 'saveSession', session: { title: 'Evaluare Laudă', dept: 'dl' } }; applyPlanOp(p, o);
  const media = { role: 'leader', leads: ['Media'] };
  assert.match(mayDo(media, { op: 'sessionLine', id: o.session.id, list: 'nu', text: 'x' }, p), /Laudă/);
  assert.equal(mayDo(media, { op: 'saveSession', session: { title: 'Retreat' } }, p), '');
  assert.match(mayDo({ role: 'member' }, { op: 'sessionVote', id: o.session.id, quality: 1, value: 3 }, p), /liderii/);
});

test('📊 „Unde suntem”: perioada de la sesiunea trecută, sarcini încheiate și întârziate, decizii deschise, fără nume', () => {
  const p = setup();
  p.sessions = [{ id: 'old', title: 'Retreat 2026', date: '2026-09-01T09:00:00Z', dept: '' }];
  p.tasks = [{ id: 't1', text: 'A', done: true, doneAt: '2026-10-02T10:00:00Z', who: 'v1', session: 'old' }, { id: 't2', text: 'B', due: '2026-11-01', who: 'v1', session: 'old' }, { id: 't3', text: 'C', done: true, doneAt: '2026-08-01T10:00:00Z' }];
  p.meetings = [{ id: 'm', title: 'Lideri', date: '2026-10-10T17:00:00Z', agenda: [], decisions: [{ id: 'd', text: 'Facem tabăra' }, { id: 'e', text: 'Gata', closed: true }] }];
  const r = periodReview(p, { id: 'new', date: '2026-12-16T09:00:00Z', dept: '' });
  assert.equal(r.from, '2026-09-01'); assert.equal(r.to, '2026-12-16');
  assert.equal(r.closed, 1); assert.equal(r.late, 1); assert.equal(r.meetings, 1); assert.deepEqual(r.decisions.map(d => d.text), ['Facem tabăra']);
  assert.deepEqual(r.prev, { id: 'old', title: 'Retreat 2026', date: '2026-09-01T09:00:00Z', done: 1, of: 2 });
  assert.ok(!JSON.stringify(r).includes('v1'));
});

import { sessionSwotDraft, swotCompare, sessionBrief } from '../public/analyze-core.js';
test('📒 pasul 2: SWOT-ul sesiunii, propunerile din ce s-a scris, compararea cu sesiunea trecută', () => {
  const p = setup(), mk = (title, date) => { const o = { op: 'saveSession', session: { title, date } }; applyPlanOp(p, o); return o.session.id; };
  const a = mk('Retreat 2026', '2026-01-10T09:00:00Z'), b = mk('Retreat 2027', '2027-01-10T09:00:00Z');
  applyPlanOp(p, { op: 'sessionSwot', id: a, swot: { s: [{ text: 'Echipa unită' }], w: [{ text: 'Puțini voluntari' }, { text: 'Sunet slab' }] } });
  assert.equal(applyPlanOp(p, { op: 'sessionSwot', id: b, swot: { s: [{ text: 'echipa  UNITĂ' }], w: [{ text: 'Puțini voluntari', prio: true }], o: [{ text: 'Școala din cartier', src: 'ai' }] } }), null);
  const B = p.sessions.find(x => x.id === b); assert.equal(B.swot.w[0].prio, true); assert.equal(B.swot.o[0].src, 'ai');
  const c = swotCompare(p, B); assert.equal(c.prev.title, 'Retreat 2026');
  assert.deepEqual(c.s.kept, ['echipa  UNITĂ']); assert.deepEqual(c.w.gone, ['Sunet slab']); assert.deepEqual(c.o.added, ['Școala din cartier']);
  assert.equal(swotCompare(p, p.sessions.find(x => x.id === a)), null, 'prima sesiune n-are cu ce compara');
  applyPlanOp(p, { op: 'sessionLine', id: b, list: 'merge', text: 'Cântările noi' }); applyPlanOp(p, { op: 'sessionLine', id: b, list: 'lipseste', text: 'un plan de formare' });
  applyPlanOp(p, { op: 'sessionVote', id: b, quality: 5, value: 2 }); applyPlanOp(p, { op: 'sessionVote', id: b, quality: 4, value: 5 });
  const d = sessionSwotDraft(p.sessions.find(x => x.id === b), SQUALITIES);
  assert.ok(d.s.includes('Cântările noi')); assert.ok(d.s.some(t => t.startsWith('Închinare care inspiră'))); assert.ok(d.w.includes('Lipsește: un plan de formare')); assert.ok(d.w.some(t => t.startsWith('Grupe mici')));
  const brief = sessionBrief(p, p.sessions.find(x => x.id === b), SQUALITIES); assert.ok(brief.includes('Ce lipsește:')); assert.ok(brief.includes('Grupe mici: 2'));
});

import { priorityCheck, starred } from '../public/analyze-core.js';
test('📒 pasul 3 „Încotro”: orizonturile, cel mult 3 priorități, SMART pe loc, prioritatea devine obiectiv legat de sesiune', () => {
  const p = setup(), o = { op: 'saveSession', session: { title: 'Retreat', dept: 'dm' } }; applyPlanOp(p, o); const id = o.session.id, S = () => p.sessions.find(x => x.id === id);
  applyPlanOp(p, { op: 'sessionSwot', id, swot: { w: [{ text: 'Puțini voluntari', prio: true }, { text: 'Altceva' }] } });
  assert.deepEqual(starred(S()), [{ k: 'w', text: 'Puțini voluntari' }]);
  assert.match(applyPlanOp(p, { op: 'sessionDirection', id, direction: { priorities: [1, 2, 3, 4].map(i => ({ text: 'P' + i })) } }), /Cel mult 3/);
  assert.equal(applyPlanOp(p, { op: 'sessionDirection', id, direction: { dream: 'O biserică pentru oraș', accents: ['Ucenicie', 'Familii', '', 'Tineri', 'Al cincilea'], main: 'Fiecare membru într-o echipă',
    priorities: [{ text: 'Să formăm 6 voluntari noi pentru media', target: 6, unit: 'voluntari', measure: 'o seară de formare pe săptămână', owner: 'v1', due: '2027-04-01', from: 'Puțini voluntari' }] } }), null);
  assert.deepEqual(S().direction.accents, ['Ucenicie', 'Familii', 'Tineri', 'Al cincilea']);
  const q = S().direction.priorities[0], c = priorityCheck(q);
  assert.equal(c.letters.find(l => l.k === 'A').ok, true); assert.equal(c.letters.find(l => l.k === 'M').ok, true); assert.equal(c.letters.find(l => l.k === 'T').ok, true);
  assert.equal(priorityCheck({ text: 'Mai mult' }).score < 2, true);
  assert.equal(applyPlanOp(p, { op: 'sessionGoal', id, priority: q.id }), null);
  const g = p.goals.find(x => x.id === S().direction.priorities[0].goal);
  assert.equal(g.session, id); assert.equal(g.dept, 'dm'); assert.equal(g.target, 6); assert.match(g.indicator, /Săptămânal/);
  assert.match(applyPlanOp(p, { op: 'sessionGoal', id, priority: q.id }), /deja/);
  applyPlanOp(p, { op: 'sessionDirection', id, direction: { ...S().direction } }); assert.equal(S().direction.priorities[0].goal, g.id, 'legătura cu obiectivul rămâne');
  applyPlanOp(p, { op: 'saveGoal', goal: { ...g, done: 2 } }); assert.equal(p.goals.find(x => x.id === g.id).session, id);
  assert.match(mayDo({ role: 'leader', leads: ['Laudă'] }, { op: 'sessionGoal', id, priority: q.id }, p), /Media/);
});

import { issueDraft } from '../public/analyze-core.js';
test('📒 pasul 4 „Ce rezolvăm acum”: ordinea e importanța, fiecare se închide cu hotărâre, sarcină sau „nu acum”', () => {
  const p = setup(), o = { op: 'saveSession', session: { title: 'Retreat', dept: 'dm', date: '2027-01-10T09:00:00Z' } }; applyPlanOp(p, o); const id = o.session.id, S = () => p.sessions.find(x => x.id === id);
  applyPlanOp(p, { op: 'sessionSwot', id, swot: { w: [{ text: 'Puțini voluntari' }], t: [{ text: 'Oboseala echipei' }] } });
  applyPlanOp(p, { op: 'sessionLine', id, list: 'confuz', text: 'Cine aprobă afișele' });
  assert.deepEqual(issueDraft(p, S()).map(z => z.text), ['Puțini voluntari', 'Oboseala echipei', 'Cine aprobă afișele']);
  applyPlanOp(p, { op: 'sessionIssue', id, issue: { text: 'Puțini voluntari', src: 'swot' } });
  applyPlanOp(p, { op: 'sessionIssue', id, issue: { text: 'Cine aprobă afișele', urgent: true } });
  assert.equal(issueDraft(p, S()).length, 1, 'ce e deja în listă nu mai e propus');
  const [a, b] = S().issues; applyPlanOp(p, { op: 'sessionIssue', id, move: b.id, by: -1 }); assert.deepEqual(S().issues.map(z => z.id), [b.id, a.id]);
  assert.match(applyPlanOp(p, { op: 'sessionIssue', id, issue: { id: b.id, state: 'hotarat' } }), /hotărârea/);
  assert.equal(applyPlanOp(p, { op: 'sessionIssue', id, issue: { id: b.id, state: 'hotarat', decision: 'Le aprobă liderul de media' } }), null);
  assert.match(applyPlanOp(p, { op: 'issueTask', id, issue: a.id, task: { who: 'v1' } }), /până când/);
  assert.equal(applyPlanOp(p, { op: 'issueTask', id, issue: a.id, task: { who: 'v1', due: '2027-02-01' } }), null);
  const t = p.tasks.find(x => x.id === S().issues[1].task); assert.equal(t.session, id); assert.equal(t.dept, 'dm'); assert.equal(S().issues[1].state, 'sarcina');
  applyPlanOp(p, { op: 'saveTask', task: { ...t, done: true } }); assert.equal(p.tasks.find(x => x.id === t.id).session, id, 'sarcina rămâne legată de sesiune');
  assert.match(mayDo({ role: 'leader', leads: ['Laudă'] }, { op: 'sessionIssue', id, issue: { text: 'x' } }, p), /Media/);
});
