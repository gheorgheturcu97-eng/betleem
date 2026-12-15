import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { planSession, runPlanAgent, songFinder, sectionLabels, matchSection, splitCommand } from '../public/planai.js';

// a made-up library (no real lyrics) and a plan with two Sundays
const lib = [
  { id: 's1', title: 'Întoarce-te', key: 'G', body: 'Strofa 1:\nla la unu\n\nRefren:\nla la refren\n\nBridge:\nla la punte' },
  { id: 's2', title: 'Isus cu slavă îmbrăcat', key: 'D', body: 'Strofa 1:\nprimul rand\nStrofa 2:\nal doilea\nRefren:\naleluia' },
  { id: 's3', title: 'Colinda de probă', key: 'A', body: 'Strofa 1:\n[A]stea mare pe cer\nBridge:\ncaci un [E]rege nu un prunc a venit sa ne salveze\nRefren:\nslava' },
];
const doc = { services: [
  { id: 'a', title: 'Serviciu duminică', date: '2026-12-06T08:00:00.000Z', items: [], assignments: {} },
  { id: 'b', title: 'Serviciu duminică', date: '2026-12-13T08:00:00.000Z', items: [], assignments: {} }],
  departments: [{ id: 'd1', name: 'Trupa', positions: [{ id: 'bas', name: 'Bas', needed: 1 }, { id: 'voce', name: 'Voce', needed: 2 }] }],
  volunteers: [{ id: 'v1', name: 'Eddie Pop', positions: ['bas'] }, { id: 'v2', name: 'Eliza Ion', positions: ['voce'] }] };
const finder = songFinder(lib, s => sectionLabels(s.body));

test('✦ the shared planning brain: a service by date, songs, structure, a part found by a verse, the team; nothing saved', async () => {
  const S = planSession({ doc, findSongs: finder, now: new Date('2026-12-01') });
  assert.equal((await S.run('open_service', { date: '2026-12-06' })).program.length, 0);
  const add = await S.run('add_songs', { titles: ['intoarce te', 'Iisus cu slava imbracat', 'Schimbă inima'] });
  assert.deepEqual(add.missing, ['Schimbă inima']);
  assert.deepEqual((await S.run('set_arrangement', { position: 1, sections: ['refren', 'Refren', 'strofa'] })).arrangement, ['Refren', 'Refren', 'Strofa 1']);
  const part = await S.run('add_part', { song: 'Căci un rege nu un prunc a venit să ne salveze', sections: ['bridge'] });
  assert.equal(part.title, 'Colinda de probă'); assert.equal(part.key, 'D', 'in the key of the song before it');
  assert.ok((await S.run('assign_person', { person: 'Eddie', place: 'bas' })).ok);
  assert.ok((await S.run('assign_person', { person: 'eliza', place: 'voce' })).ok);
  const r = S.result();
  assert.equal(r.service.id, 'a');
  assert.deepEqual(r.ops.map(o => o.op), ['setItems', 'assign', 'assign']);
  assert.deepEqual(r.ops[0].items.map(i => i.title), ['Întoarce-te', 'Isus cu slavă îmbrăcat', 'Colinda de probă']);
  assert.deepEqual(r.ops[1], { op: 'assign', id: 'a', position: 'bas', slot: 0, volunteer: 'v1' });
  assert.deepEqual(r.missing, ['Schimbă inima']);
  assert.equal(doc.services[0].items.length, 0, 'the plan itself is not touched');
});

test('the loop runs the tools the AI asks for, then answers', async () => {
  const S = planSession({ doc, findSongs: finder, now: new Date('2026-12-01') });
  const said = [];
  const chat = async m => { said.push(m.at(-1).role);
    return m.length === 1 ? { text: '', calls: [{ id: '1', name: 'open_service', args: { date: '2026-12-13' } }, { id: '2', name: 'add_songs', args: { titles: ['Întoarce-te'] } }] } : { text: 'Gata.', calls: [] }; };
  const r = await runPlanAgent({ text: 'programul de pe 13, pune Întoarce-te', chat, session: S });
  assert.equal(r.reply, 'Gata.'); assert.equal(r.service.id, 'b'); assert.deepEqual(r.changes, ['➕ Întoarce-te · G']); assert.deepEqual(said, ['user', 'tool']);
});

test('sections, splitting and the copies stay the same', () => {
  assert.deepEqual(sectionLabels(lib[1].body), ['Strofa 1', 'Strofa 2', 'Refren']);
  assert.equal(matchSection('chorus', ['Strofa 1', 'Refren']), 'Refren');
  assert.equal(matchSection('strofa a doua', ['Strofa 1', 'Strofa 2']), 'Strofa 2');
  assert.deepEqual(splitCommand('deschide programul de pe 6 decembrie, apoi pune Întoarce-te. Pe Eddie la bas'), ['deschide programul de pe 6 decembrie', 'pune Întoarce-te', 'Pe Eddie la bas']);
  const me = fs.readFileSync(new URL('../public/planai.js', import.meta.url), 'utf8');
  for (const f of ['../../web/core/planai.js', '../../../supabase/functions/_shared/planai.js'])
    assert.equal(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), me, f + ' is a copy of public/planai.js');
});

test('Ollama on the Mac mini: the long command is cut in pieces, each answered with the same tools', async () => {
  const { planWithOllama } = await import('../src/planai-hub.js');
  const asked = [];
  const fetchImpl = async (url, o) => {
    const b = JSON.parse(o.body), last = b.messages.at(-1); asked.push(last.role === 'user' ? last.content : last.role);
    const call = (name, args) => ({ ok: true, json: async () => ({ message: { content: '', tool_calls: [{ function: { name, arguments: args } }] } }) });
    if (last.role === 'tool') return { ok: true, json: async () => ({ message: { content: 'Gata.' } }) };
    if (/6 decembrie/.test(last.content)) return call('open_service', { date: '2026-12-06' });
    if (/Întoarce-te/.test(last.content)) return call('add_songs', { titles: ['Întoarce-te'] });
    return call('assign_person', { person: 'Eddie', place: 'bas' });
  };
  const r = await planWithOllama({ text: 'deschide programul de pe 6 decembrie, apoi pune Întoarce-te. Pe Eddie la bas', service_id: '' }, doc,
    { settings: {}, songs: lib, fetchImpl, now: new Date('2026-12-01') });
  assert.equal(r.provider, 'ollama'); assert.equal(r.service.id, 'a'); assert.equal(r.model, 'gpt-oss:20b');
  assert.deepEqual(r.changes, ['➕ Întoarce-te · G', '👤 Eddie Pop → Bas']);
  assert.deepEqual(asked.filter(x => x !== 'tool'), ['deschide programul de pe 6 decembrie', 'pune Întoarce-te', 'Pe Eddie la bas']);
});

test('gpt-oss:20b is the planning model; without it, qwen3:8b', async () => {
  const { planWithOllama } = await import('../src/planai-hub.js');
  const used = [];
  const fetchImpl = async (url, o) => { const b = JSON.parse(o.body); used.push([b.model, b.think, b.keep_alive]);
    return b.model === 'gpt-oss:20b' ? { ok: false, json: async () => ({ error: 'model "gpt-oss:20b" not found, try pulling it first' }) }
      : { ok: true, json: async () => ({ message: { content: 'Gata.' } }) }; };
  const r = await planWithOllama({ text: 'ce e duminică?' }, doc, { settings: {}, songs: lib, fetchImpl, now: new Date('2026-12-01') });
  assert.equal(r.model, 'qwen3:8b');
  assert.deepEqual(used, [['gpt-oss:20b', 'low', '5m'], ['qwen3:8b', false, '15m']]);
});

test('🧩 Reverb online folosește ACELEAȘI reguli de planificare ca hub-ul (o copie veche ștergea luminile și indicațiile momentelor)', async () => {
  const me = fs.readFileSync(new URL('../src/plan.js', import.meta.url), 'utf8');
  assert.equal(fs.readFileSync(new URL('../../web/core/plan.js', import.meta.url), 'utf8'), me, 'cp apps/local-hub/src/plan.js apps/web/core/plan.js');
  const { applyPlanOp, defaultPlan } = await import('../../web/core/plan.js');
  const p = defaultPlan(); applyPlanOp(p, { op: 'addService', title: 't', date: '2027-01-03T10:00:00.000Z' });
  const it = { id: 'a1', kind: 'other', title: 'Moment', minutes: 3, light: 'r-scena', act: 'Act I', cues: [{ team: 'Copii', text: 'Urcă', before: 2 }], slideText: { 0: 'x' }, slideLights: { 1: 'r-auriu' } };
  assert.equal(applyPlanOp(p, { op: 'setItems', id: p.services[0].id, items: [it] }) || '', '');
  const out = p.services[0].items[0];
  for (const k of ['light', 'act', 'cues', 'slideText', 'slideLights']) assert.ok(out[k], 'momentul își păstrează „' + k + '” când e editat de pe telefon');
});
