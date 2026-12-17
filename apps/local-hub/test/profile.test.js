import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPlan, applyPlanOp, mayDo, churchProfile, templatesOf, exportTemplates, STARTER_TEMPLATES, groupsOf } from '../src/plan.js';

test('🏛 „Cum lucrăm noi”: pornește din planul anului, se scrie de coordonator, nu de lider', () => {
  const p = defaultPlan();
  p.year = { vision: 'O biserică vie', mission: 'Ducem vestea bună', values: ['Rugăciune'], stages: [{ name: 'Vine' }, { name: 'Crește' }] };
  let pr = churchProfile(p);
  assert.equal(pr.vision, 'O biserică vie'); assert.deepEqual(pr.stages, ['Vine', 'Crește']); assert.equal(pr.style, 'echipa'); assert.equal(pr.modules.statistici, true);
  assert.equal(applyPlanOp(p, { op: 'saveProfile', profile: { ...pr, style: 'autonome', roles: { leader: 'Slujitor responsabil' }, stages: 'Vine\nCrește\nSlujește', modules: { statistici: false } } }), null);
  pr = churchProfile(p);
  assert.equal(pr.style, 'autonome'); assert.equal(pr.roles.leader, 'Slujitor responsabil'); assert.equal(pr.roles.member, 'Voluntar');
  assert.deepEqual(pr.stages, ['Vine', 'Crește', 'Slujește']); assert.equal(pr.modules.statistici, false); assert.equal(pr.modules.sarcini, true);
  assert.equal(mayDo({ role: 'coordinator' }, { op: 'saveProfile', profile: {} }, p), '');
  assert.ok(mayDo({ role: 'leader', leads: [] }, { op: 'saveProfile', profile: {} }, p), 'online: doar coordonatorul');
  assert.ok(mayDo({ role: 'leader', leads: ['Media'] }, { op: 'saveProfile', profile: {} }, p), 'liderul unui departament: nu');
  assert.ok(mayDo({ role: 'member' }, { op: 'saveTemplate', template: {} }, p));
  // 🧭 B1: the new features are off until the church switches them on; only the known ones are kept
  assert.deepEqual(churchProfile(p).on, []);
  applyPlanOp(p, { op: 'saveProfile', profile: { ...churchProfile(p), on: ['meniu', 'nope'] } });
  assert.deepEqual(churchProfile(p).on, ['meniu']);
  applyPlanOp(p, { op: 'saveProfile', profile: { ...churchProfile(p), on: [] } });
  assert.deepEqual(churchProfile(p).on, []);
});

test('📋 șabloanele: cele generale, copiate și schimbate, export / import fără să le calce pe ale noastre', () => {
  const p = defaultPlan();
  assert.equal(templatesOf(p).length, STARTER_TEMPLATES.length);
  const plan = templatesOf(p).find(t => t.kind === 'plan');
  assert.ok(plan.fields.includes('Strategia') && plan.fields.includes('Evaluarea'));
  assert.deepEqual(churchProfile(p).stages, ['Convertit', 'Integrat', 'Stabilizat', 'Specializat'], 'fără etape în planul anului: cele din ProLider');
  applyPlanOp(p, { op: 'saveTemplate', template: { ...plan, fields: 'Viziune\nScop\nActivități' } });
  assert.deepEqual(p.templates.find(t => t.id === plan.id).fields, ['Viziune', 'Scop', 'Activități']);
  assert.match(applyPlanOp(p, { op: 'saveTemplate', template: { kind: 'agenda', name: 'Gol', fields: [] } }), /rubrică/);
  const file = JSON.parse(exportTemplates(p));
  assert.equal(file.reverbTemplates, 1); assert.ok(file.templates.every(t => !t.id));
  const q = defaultPlan(), op = { op: 'importTemplates', templates: file.templates };
  assert.equal(applyPlanOp(q, op), null); assert.equal(op.added, 5);
  assert.equal(templatesOf(q).length, 10, 'cele aduse se adaugă lângă cele generale');
  applyPlanOp(q, { op: 'deleteTemplate', id: 'start-plan' });
  assert.ok(!templatesOf(q).some(t => t.id === 'start-plan'));
});

test('☀️ B2 „Azi”: serviciul care urmează, ce e de făcut săptămâna asta, deciziile deschise, unde suntem în plan', async () => {
  const { todayOf, findings } = await import('../src/plan.js');
  const p = defaultPlan(), now = new Date('2026-12-17T09:00:00'), d = n => new Date(now.getTime() + n * 864e5).toISOString().slice(0, 10);
  p.departments = [{ id: 'd1', name: 'Închinare', color: '#fff', positions: [{ id: 'pv', name: 'Vocal', needed: 2 }] }];
  p.volunteers = [{ id: 'v1', name: 'Ana Probă', positions: ['pv'] }, { id: 'v2', name: 'Bob Probă', positions: ['pv'] }];
  p.services = [{ id: 'old', date: d(-7) + 'T10:00', title: 'Trecut', items: [], assignments: {} },
    { id: 's1', date: d(3) + 'T10:00', title: 'Duminică', items: [], assignments: { 'pv#0': { volunteer: 'v1', status: 'confirmed' }, 'pv#1': { volunteer: 'v2', status: 'pending' } } }];
  p.tasks = [{ id: 't1', text: 'Târziu', due: d(-2), done: false }, { id: 't2', text: 'Săptămâna asta', due: d(4), done: false }, { id: 't3', text: 'Mai încolo', due: d(20), done: false }, { id: 't4', text: 'Gata', due: d(1), done: true }];
  p.meetings = [{ id: 'm1', title: 'Ședința', date: d(-3), decisions: [{ id: 'x', text: 'Cumpărăm stative' }, { id: 'y', text: 'Închis', closed: true }] }];
  p.year = { theme: 'Tema', periods: [{ id: 'P1', name: 'Iarna', start: d(-10), end: d(19) }] };
  p.goals = [{ id: 'g1', text: '10 oameni noi', period: 'P1', done: 4, target: 10 }, { id: 'g2', text: 'Gata', period: 'P1', status: 'realizat', done: 0, target: null }, { id: 'g3', text: 'Altă perioadă', period: 'P2' }];
  const a = todayOf(p, now);
  assert.equal(a.next.id, 's1'); assert.equal(a.next.places, 2); assert.equal(a.next.confirmed, 1);
  assert.deepEqual(a.next.waiting.map(w => w.volunteerId), ['v2']); assert.deepEqual(a.next.free, []);
  assert.deepEqual(a.tasks.map(t => t.id + (t.late ? '!' : '')), ['t1!', 't2']);
  assert.deepEqual(a.decisions.map(x => x.text), ['Cumpărăm stative']);
  assert.equal(a.plan.period.name, 'Iarna'); assert.equal(a.plan.period.day, 11); assert.equal(a.plan.period.days, 30);
  assert.equal(a.plan.total, 2); assert.equal(a.plan.reached, 1);
  assert.ok(findings(p, now).every(f => ['Închinare', 'Oameni'].includes(f.domain)), 'fiecare rând spune din ce domeniu vine');
  assert.equal(todayOf(defaultPlan(), now).next, null);
});

test('📄 B3 Planul ca document: locul rândului (order) și notițele rămân, și când o pagină veche salvează sarcina', () => {
  const p = defaultPlan();
  applyPlanOp(p, { op: 'saveTask', task: { id: 't1', text: 'Afișe', order: 2.5, notes: 'la tipografie' } });
  assert.equal(p.tasks[0].order, 2.5); assert.equal(p.tasks[0].notes, 'la tipografie');
  applyPlanOp(p, { op: 'saveTask', task: { id: 't1', text: 'Afișe mari' } });   // a page that does not know them
  assert.equal(p.tasks[0].order, 2.5); assert.equal(p.tasks[0].notes, 'la tipografie');
  applyPlanOp(p, { op: 'saveTask', task: { id: 't1', text: 'Afișe mari', order: -1, notes: '' } });
  assert.equal(p.tasks[0].order, -1); assert.equal(p.tasks[0].notes, undefined);
  applyPlanOp(p, { op: 'saveTask', task: { id: 't1', text: 'Afișe mari', order: 'x' } });
  assert.equal(p.tasks[0].order, undefined, 'un loc care nu e număr nu se scrie');
});

test('🧰 B4 uneltele ca șabloane: pornite de la început, schimbate de biserică, păstrate de o pagină veche; obiectivul ține minte de unde vine', async () => {
  const { TOOLS } = await import('../src/plan.js');
  const p = defaultPlan();
  let t = churchProfile(p).tools;
  assert.equal(t.swot.on, true); assert.deepEqual(t.swot.parts, TOOLS.swot.parts);
  applyPlanOp(p, { op: 'saveProfile', profile: { ...churchProfile(p), tools: { swot: { on: true, parts: [{ name: 'Ce ne bucură', sub: '' }, {}, {}, {}] } } } });
  t = churchProfile(p).tools;
  assert.equal(t.swot.parts[0][1], 'Ce ne bucură'); assert.equal(t.swot.parts[0][2], TOOLS.swot.parts[0][2], 'ce lași gol rămâne cum era');
  assert.equal(t.swot.parts[1][1], 'Puncte slabe');
  const { tools, ...rest } = churchProfile(p);
  applyPlanOp(p, { op: 'saveProfile', profile: rest });   // a page that does not know the tools
  assert.equal(churchProfile(p).tools.swot.parts[0][1], 'Ce ne bucură');
  applyPlanOp(p, { op: 'saveProfile', profile: { ...rest, tools: { swot: { on: false } } } });
  assert.equal(churchProfile(p).tools.swot.on, false); assert.deepEqual(p.profile.tools, { swot: { on: false } }, 'se scrie doar ce diferă');
  applyPlanOp(p, { op: 'saveProfile', profile: { ...rest, tools: {} } });
  assert.equal(p.profile.tools, undefined);
  // a SWOT row becomes a goal and the goal remembers it, also when a page that does not know „from” saves it again
  applyPlanOp(p, { op: 'saveGoal', goal: { id: 'g1', text: 'Echipa de sunet e prea mică', from: { tool: 'swot', k: 'w', text: 'Echipa de sunet e prea mică' } } });
  assert.deepEqual(p.goals[0].from, { tool: 'swot', k: 'w', text: 'Echipa de sunet e prea mică' });
  applyPlanOp(p, { op: 'saveGoal', goal: { id: 'g1', text: 'Încă 2 oameni la sunet până în martie' } });
  assert.equal(p.goals[0].from.k, 'w');
  applyPlanOp(p, { op: 'saveGoal', goal: { id: 'g2', text: 'Altceva', from: { tool: 'nu-exista', text: 'x' } } });
  assert.equal(p.goals[1].from, undefined, 'o unealtă necunoscută nu se scrie');
});

test('🩺 B5 Sănătatea bisericii: criteriile le scrie biserica, liderii notează fără nume, cel mai slab iese întâi', async () => {
  const { healthOf, toolsOf } = await import('../src/plan.js');
  const p = defaultPlan();
  let tl = churchProfile(p).tools.sanatate;
  assert.equal(tl.on, false); assert.deepEqual(tl.parts, []);            // oprită și fără criterii până le dă proprietarul
  const pr = churchProfile(p);
  assert.equal(applyPlanOp(p, { op: 'saveProfile', profile: { ...pr, tools: { sanatate: { on: true, parts: [{ name: 'Criteriul A', sub: 'Întrebarea A' }, { name: '' }, { name: 'Criteriul B' }] } } } }), null);
  tl = churchProfile(p).tools.sanatate;
  assert.equal(tl.on, true); assert.deepEqual(tl.parts.map(q => q[1]), ['Criteriul A', 'Criteriul B']);
  const [a, b] = tl.parts.map(q => q[0]); assert.ok(a && b && a !== b);
  assert.equal(churchProfile(p).tools.swot.on, true);                     // SWOT rămâne cum era
  // re-saving keeps the ids (the notes stay with their criterion)
  applyPlanOp(p, { op: 'saveProfile', profile: { ...churchProfile(p), tools: { sanatate: { on: true, parts: [{ id: b, name: 'Criteriul B' }, { id: a, name: 'Criteriul A' }] } } } });
  assert.deepEqual(churchProfile(p).tools.sanatate.parts.map(q => q[0]), [b, a]);
  // a round and anonymous notes
  assert.match(applyPlanOp(p, { op: 'healthRound', name: '' }), /numele/);
  const o = { op: 'healthRound', name: 'Decembrie 2026', date: '2026-12-17' }; assert.equal(applyPlanOp(p, o), null);
  const rid = o.round.id;
  for (const v of [4, 5]) applyPlanOp(p, { op: 'healthVote', id: rid, crit: a, value: v });
  for (const v of [2, 3]) applyPlanOp(p, { op: 'healthVote', id: rid, crit: b, value: v });
  assert.match(applyPlanOp(p, { op: 'healthVote', id: rid, crit: 'nimic', value: 3 }), /Notă/);
  assert.match(applyPlanOp(p, { op: 'healthVote', id: rid, crit: a, value: 7 }), /Notă/);
  assert.ok(!JSON.stringify(p.health).match(/person|name":"[^D]/));      // nicio urmă de om în note
  const H = healthOf(p.health[0], toolsOf(p.profile.tools).sanatate.parts);
  assert.equal(H.weakest.id, b); assert.equal(H.rows.find(r => r.id === a).avg, 4.5); assert.equal(H.votes, 2);
  // the weakest becomes a goal that remembers where it came from
  applyPlanOp(p, { op: 'saveGoal', goal: { id: 'g1', text: 'Criteriul B', from: { tool: 'sanatate', k: b, text: 'Criteriul B' } } });
  assert.equal(p.goals.find(g => g.id === 'g1').from.k, b);
  // who may: any leader votes; only a leader of the whole church starts a round
  assert.equal(mayDo({ role: 'leader', leads: ['Sunet'] }, { op: 'healthVote', id: rid, crit: a, value: 3 }, p), '');
  assert.match(mayDo({ role: 'leader', leads: ['Sunet'] }, { op: 'healthRound', name: 'X' }, p), /întregii biserici/);
  assert.match(mayDo({ role: 'member' }, { op: 'healthVote', id: rid, crit: a, value: 3 }, p), /liderii/);
  applyPlanOp(p, { op: 'healthRound', remove: rid }); assert.equal(p.health.length, 0);
});

test('🏘 B6: grupurile: lider, ajutor, supraveghetor, locuri libere, prezența bifată de lider', () => {
  const p = defaultPlan(); const pos = p.departments[0].positions[0].id;
  const add = name => { const o = { op: 'saveVolunteer', volunteer: { name, positions: [pos] } }; assert.equal(applyPlanOp(p, o), null); return p.volunteers.at(-1).id; };
  const [boss, lead, help, m1, m2] = ['Om Unu', 'Om Doi', 'Om Trei', 'Om Patru', 'Om Cinci'].map(add);
  assert.equal(churchProfile(p).groupWord, 'Grup de casă'); assert.ok(!churchProfile(p).on.includes('grupuri'));   // off until the church turns it on
  applyPlanOp(p, { op: 'saveProfile', profile: { groupWord: 'Grup de ucenicie', on: ['grupuri'] } });
  assert.equal(churchProfile(p).groupWord, 'Grup de ucenicie'); assert.ok(churchProfile(p).on.includes('grupuri'));
  applyPlanOp(p, { op: 'saveProfile', profile: { vision: 'x' } }); assert.equal(churchProfile(p).groupWord, 'Grup de ucenicie');   // a page that does not send it keeps it
  assert.match(applyPlanOp(p, { op: 'saveGroup', group: { name: '' } }), /numele/);
  const o = { op: 'saveGroup', group: { name: 'Marți seara', leader: lead, helper: help, over: boss, day: 2, time: '19:00', place: 'Acasă la lider', seats: 6, members: [m1, m2, lead, 'nimeni'] } };
  assert.equal(applyPlanOp(p, o), null); const gid = o.group.id, g = p.groups[0];
  assert.deepEqual(g.members, [m1, m2]);                                         // the leader is not counted twice; an unknown id is dropped
  let v = groupsOf(p)[0]; assert.equal(v.size, 4); assert.equal(v.free, 2); assert.equal(v.when, 'Marți, 19:00'); assert.equal(v.leaderName, 'Om Doi'); assert.equal(v.avg, null);
  assert.equal(applyPlanOp(p, { op: 'saveGroup', group: { id: gid, seats: 10 } }), null); assert.equal(p.groups[0].name, 'Marți seara'); assert.equal(groupsOf(p)[0].free, 6);
  // the sheet
  assert.match(applyPlanOp(p, { op: 'groupMeet', id: gid, date: 'ieri' }), /Dată/);
  assert.equal(applyPlanOp(p, { op: 'groupMeet', id: gid, date: '2026-12-15', present: [lead, m1, 'strain'], guests: 1 }), null);
  assert.equal(applyPlanOp(p, { op: 'groupMeet', id: gid, date: '2026-12-08', present: [lead, m1, m2, help] }), null);
  assert.equal(applyPlanOp(p, { op: 'groupMeet', id: gid, date: '2026-12-15', present: [lead, m1, m2], guests: 1 }), null);   // the same day again: replaced
  assert.equal(p.groups[0].meets.length, 2); assert.equal(p.groups[0].meets[0].date, '2026-12-08');
  v = groupsOf(p)[0]; assert.equal(v.avg, 4); assert.equal(v.lastDate, '2026-12-15');
  // who may
  const G = { op: 'groupMeet', id: gid, date: '2026-12-22', present: [] }, S = { op: 'saveGroup', group: { id: gid, place: 'Altundeva' } };
  assert.equal(mayDo({ role: 'member', person: lead }, G, p), ''); assert.equal(mayDo({ role: 'member', person: help }, G, p), ''); assert.equal(mayDo({ role: 'member', person: boss }, G, p), '');
  assert.match(mayDo({ role: 'member', person: m1 }, G, p), /liderul grupului/); assert.match(mayDo({ role: 'leader', leads: ['Media'], person: m1 }, G, p), /liderul grupului/);
  assert.equal(mayDo({ role: 'leader' }, G, p), ''); assert.equal(mayDo({ role: 'leader' }, S, p), '');
  assert.equal(mayDo({ role: 'member', person: boss }, S, p), ''); assert.match(mayDo({ role: 'member', person: lead }, S, p), /supraveghează/);
  assert.match(mayDo({ role: 'member', person: boss }, { op: 'saveGroup', group: { id: gid, over: lead } }, p), /supraveghează/);   // he does not hand the group over by himself
  assert.match(mayDo({ role: 'member', person: boss }, { op: 'deleteGroup', id: gid }, p), /supraveghează/);
  assert.match(mayDo({ role: 'member', person: boss }, { op: 'saveGroup', group: { name: 'Nou' } }, p), /supraveghează/);
  // a person who leaves the church leaves the group too
  applyPlanOp(p, { op: 'deleteVolunteer', id: m1 }); assert.deepEqual(p.groups[0].members, [m2]); assert.ok(p.groups[0].meets.every(m => !m.present.includes(m1)));
  applyPlanOp(p, { op: 'deleteVolunteer', id: lead }); assert.equal(p.groups[0].leader, '');
  // deleted, and brought back by „Anulează”
  const keep = structuredClone(p.groups[0]); applyPlanOp(p, { op: 'deleteGroup', id: gid }); assert.equal(p.groups.length, 0);
  assert.equal(applyPlanOp(p, { op: 'restoreGroup', group: keep }), null); assert.equal(p.groups[0].meets.length, 2);
});
