// 📄 30 Dec 2026: the leaders' pages, the stage cards and „Anul pe o pagină” travel between the church's computers
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createReverbSync, mergeDoc } from '../src/reverb-sync.js';

const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const KEEP = ['groups', 'pages', 'stageCards', 'yearGrid', 'yearRows'], ALL = ['vision', 'contacts', 'goals', 'tasks', ...KEEP];
const row = (id, text) => ({ id, type: 'note', text }), page = (id, title, ...items) => ({ id, title, tag: '', items, at: 'x' });
function world() {
  const cloud = { doc: null, version: 0, pulls: 0 };
  const pc = (plan, knows = ALL, keys = { all: ALL, keep: KEEP, travel: KEEP.slice(1) }) => {
    const files = {}, fetchImpl = async (u, o) => { const m = JSON.parse(o.body), ok = b => ({ ok: true, status: 200, json: async () => structuredClone(b) });
      if (m.action === 'pull') return ok({ church: { id: 'c', name: 'B' }, doc: { services: [], departments: [], volunteers: [] }, version: 1, people: [] });
      if (m.action === 'leadPull') { cloud.pulls++; return ok({ doc: cloud.doc, version: cloud.version }); }
      if (m.action === 'leadPush') { if (m.version !== cloud.version) return { ok: false, status: 409, json: async () => ({}) }; cloud.doc = m.doc; return ok({ version: ++cloud.version }); }
      return ok({ version: 1 }); };
    const c = { plan: { services: [], departments: [], volunteers: [], ...plan }, knows, keys, applied: 0 };
    const lead = { get keys() { return c.keys; }, get: () => structuredClone(Object.fromEntries(c.knows.filter(k => c.plan[k] != null).map(k => [k, c.plan[k]]))),
      apply: (_, d) => { c.applied++; for (const k of c.knows) if (d[k] != null) c.plan[k] = structuredClone(d[k]); else if (!KEEP.includes(k)) delete c.plan[k]; } };
    c.sync = createReverbSync({ file: '/z', fs: { readFileSync: f => { if (!files[f]) throw new Error('x'); return files[f]; }, writeFileSync: (f, d) => { files[f] = d; } }, getPlan: () => c.plan, liveId: () => null, applied: () => {}, newToken: () => 't', hubUrl: () => '', fetchImpl, every: 1e9, lead });
    c.link = () => c.sync.link('k'.repeat(32), 'loc'); c.go = () => c.sync.syncNow(true); return c; };
  return { cloud, pc };
}

test('📄 paginile și tabelul anului ajung pe alt calculator și schimbările se întorc', async () => {
  const w = world(), a = w.pc({ pages: [page('p1', 'Viziune', row('r1', 'unu'), row('r2', 'doi'))], yearGrid: { '2027-01-03': { seria: 'Drum' } }, stageCards: { s1: { who: 'toți' } }, yearRows: [{ id: 'seria', name: 'Seria', kind: 'text' }] }), b = w.pc({});
  await a.link(); await b.link(); for (const k of ['pages', 'yearGrid', 'stageCards', 'yearRows']) assert.deepEqual(b.plan[k], a.plan[k], k);
  b.plan.pages[0].items.splice(1, 0, row('r9', 'la mijloc')); b.plan.yearGrid['2027-01-10'] = { seria: 'Apa' }; a.plan.pages[0].items[1].text = 'doi, schimbat'; a.plan.yearGrid['2027-01-03'].seria = 'Drum nou';
  await b.go(); await a.go(); await b.go();
  assert.deepEqual(a.plan.pages[0].items.map(r => r.text), ['unu', 'la mijloc', 'doi, schimbat'], 'rândul nou rămâne la mijloc'); assert.deepEqual(b.plan.pages, a.plan.pages); assert.deepEqual(b.plan.yearGrid, { '2027-01-03': { seria: 'Drum nou' }, '2027-01-10': { seria: 'Apa' } });
  a.plan.pages = []; await a.go(); await b.go(); assert.deepEqual(b.plan.pages, [], 'o ștergere adevărată ajunge peste tot');
});

test('📄 un calculator cu versiunea veche nu șterge paginile, iar după actualizare le primește', async () => {
  const w = world(), a = w.pc({ goals: [], pages: [page('p1', 'Viziune', row('r1', 'unu'))], yearGrid: { '2027-01-03': { seria: 'Drum' } } }), old = w.pc({ goals: [] }, ['vision', 'contacts', 'goals', 'tasks', 'groups'], undefined); old.keys = undefined;
  await a.link(); await old.link();
  for (let i = 0; i < 4; i++) { old.plan.goals.push({ id: 'g' + i, text: 'o' + i }); await old.go(); await old.go(); await a.go(); assert.equal(a.plan.pages[0].items[0].text, 'unu', 'runda ' + i); assert.ok(a.plan.yearGrid['2027-01-03']); assert.equal(a.plan.goals.length, i + 1); }
  assert.ok(w.cloud.doc.pages, 'puse la loc online');
  await old.go(); await a.go(); old.knows = ALL; old.keys = { all: ALL, keep: KEEP, travel: KEEP.slice(1) }; await old.go();   // it updates itself: its last agreed copy names the pages, it has none
  await a.go(); await old.go(); assert.deepEqual(old.plan.pages, a.plan.pages); assert.equal(a.plan.pages.length, 1);
});

test('📄 „Acasă” goală a unui calculator nou nu se amestecă; ce a scris omul rămâne; părți necunoscute trec neatinse', async () => {
  const w = world(), a = w.pc({ pages: [page('acasa-document', 'Acasă', row('h1', 'De rezolvat săptămâna asta'), row('n1', 'Sun la firmă'))] }), b = w.pc({ pages: [page('acasa-document', 'Acasă', row('h2', 'De rezolvat săptămâna asta'), row('n2', '')), page('p7', 'Ideile mele', row('i1', 'ceva'))] });
  await a.link(); w.cloud.doc.viitor = { x: 1 }; await b.link(); await a.go();
  assert.deepEqual(a.plan.pages.find(p => p.id === 'acasa-document').items.map(r => r.id), ['h1', 'n1']); assert.ok(a.plan.pages.some(p => p.id === 'p7')); assert.deepEqual(b.plan.pages.map(p => p.id).sort(), a.plan.pages.map(p => p.id).sort());
  b.plan.pages[0].title = 'x'; await b.go(); assert.deepEqual(w.cloud.doc.viitor, { x: 1 }); assert.equal(b.plan.viitor, undefined);
  const n = b.applied; await b.go(); await b.go(); assert.equal(b.applied, n, 'în liniște nu se rescrie nimic');
});

test('📄 ordinea: cine mută hotărăște; paginile nu ajung pe telefon', async () => {
  const L = (...x) => x.map(id => ({ id }));
  assert.deepEqual(mergeDoc(L('c', 'a', 'b'), L('a', 'b', 'c'), [{ id: 'a', t: 1 }, { id: 'b' }, { id: 'c' }]).map(x => x.id), ['c', 'a', 'b']);
  assert.deepEqual(mergeDoc([{ id: 'a', t: 1 }, { id: 'b' }], L('a', 'b'), L('b', 'a', 'n')).map(x => x.id), ['b', 'a', 'n']);
  const { leadView } = await import('../../../supabase/functions/_shared/leadserver.js');
  const v = leadView({ pages: [1], yearGrid: { a: 1 }, stageCards: {}, goals: [] }, { role: 'coordinator', admin: true }); for (const k of ['pages', 'yearGrid', 'stageCards']) assert.equal(v[k], undefined);
  const s = rd('../src/server.js'); for (const l of ['LEAD_KEYS', 'LEAD_KEEP']) assert.match(s, new RegExp(`const ${l} = \\[[^\\]]*'pages', 'stageCards', 'yearGrid', 'yearRows'\\]`));
});

test('📄 trei calculatoare, unul vechi: niciun rând nou nu se pierde, oricare ar fi ordinea', async () => {
  let seed = 7; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  for (let game = 0; game < 40; game++) {
    const w = world(), a = w.pc({ pages: [page('p1', 'P', row('r1', 'unu'))], yearGrid: {} }), b = w.pc({}), old = w.pc({ goals: [] }, ['vision', 'contacts', 'goals', 'tasks', 'groups'], undefined); old.keys = undefined;
    await a.link(); await b.link(); await old.link(); const said = [], days = []; let n = 0;
    for (let i = 0; i < 25; i++) { const x = [a, b][rnd(2)], k = rnd(4), id = 'n' + game + '-' + i;
      if (k === 0 && x.plan.pages?.[0]) { const its = x.plan.pages[0].items; its.splice(rnd(its.length + 1), 0, row(id, id)); said.push(id); }
      if (k === 1) { (x.plan.yearGrid ||= {})[id] = { seria: id }; days.push(id); }
      if (k === 2) old.plan.goals = [...(old.plan.goals || []), { id: 'g' + n++, text: 'x' }];
      await [a, b, old][rnd(3)].go(); }
    for (let i = 0; i < 3; i++) { await a.go(); await b.go(); }
    for (const c of [a, b]) { const t = c.plan.pages[0].items.map(r => r.text); for (const s of said) assert.ok(t.includes(s), `jocul ${game}: lipsește ${s}`); assert.equal(new Set(t).size, t.length); for (const d of days) assert.ok(c.plan.yearGrid[d], `jocul ${game}: lipsește ziua ${d}`); }
    assert.deepEqual(a.plan.pages, b.plan.pages, 'jocul ' + game);
  }
});

test('📄 calculatorul actualizat care avea deja pagini scrise la el le păstrează și nu le șterge pe ale bisericii', async () => {
  const w = world(), a = w.pc({ pages: [page('p1', 'Viziune', row('r1', 'unu'))] }), old = w.pc({ goals: [{ id: 'g', text: 'x' }], pages: [page('p2', 'De pe Mac mini', row('m1', 'aici'))] }, ['vision', 'contacts', 'goals', 'tasks', 'groups'], undefined); old.keys = undefined;
  await a.link(); await old.link(); await a.go(); await old.go();
  await a.go(); old.knows = ALL; old.keys = { all: ALL, keep: KEEP, travel: KEEP.slice(1) }; await old.go(); await a.go(); await old.go();
  for (const c of [a, old]) assert.deepEqual(c.plan.pages.map(p => p.id).sort(), ['p1', 'p2']);
});
