import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runAssistant, runTool } from '../src/ai.js';

function fakeHub() {
  const log = [];
  return {
    log,
    state: () => ({ program: [{ position: 1, kind: 'song', title: 'Maranata' }], display: {} }),
    run: m => { log.push(m); return null; },
    searchSongs: q => [{ id: 's1', title: 'Biruitor', tags: ['Laudă'] }].filter(s => !q || s.title.toLowerCase().includes(q.toLowerCase())),
    media: () => ['01 Noapte violet.jpg'],
    song: id => id === 's1' ? { id: 's1', title: 'Biruitor', key: 'C', body: 'x' } : null,
  };
}

test('tools map to the same commands the operator uses', () => {
  const hub = fakeHub();
  runTool(hub, 'set_display', { screen: 'stage', align: 'center', size: 6 });
  runTool(hub, 'add_song_to_program', { song_id: 's1' });
  runTool(hub, 'show_slide', { position: 1, slide: 2 });
  assert.deepEqual(hub.log, [
    { type: 'display', screen: 'stage', patch: { align: 'center', size: 6 } },
    { type: 'addItem', kind: 'song', songId: 's1', key: 'C', minutes: 5 },
    { type: 'go', item: 0, slide: 1 },
  ]);
  assert.match(runTool(hub, 'add_song_to_program', { song_id: 'nu-exista' }).error, /search_songs/);
});

test('Claude: tool calls run, then the reply comes back', async () => {
  const hub = fakeHub();
  const turns = [
    { content: [{ type: 'tool_use', id: 't1', name: 'search_songs', input: { query: 'biruitor' } }] },
    { content: [{ type: 'tool_use', id: 't2', name: 'add_song_to_program', input: { song_id: 's1' } },
                { type: 'tool_use', id: 't3', name: 'set_display', input: { screen: 'stage', align: 'center' } }] },
    { content: [{ type: 'text', text: 'Am adăugat Biruitor și am pus Scena pe mijloc.' }] },
  ];
  const sent = [];
  const fetchImpl = async (url, opt) => { sent.push(JSON.parse(opt.body)); assert.equal(opt.headers['x-api-key'], 'k'); return { ok: true, status: 200, json: async () => turns.shift() }; };
  const r = await runAssistant({ provider: 'claude', claudeKey: 'k' }, [{ role: 'user', content: 'adaugă Biruitor și scena pe mijloc' }], hub, { fetchImpl });
  assert.equal(r.reply, 'Am adăugat Biruitor și am pus Scena pe mijloc.');
  assert.deepEqual(r.actions, ['add_song_to_program', 'set_display']);
  assert.equal(hub.log.length, 2);
  assert.equal(sent[1].messages.at(-1).content[0].type, 'tool_result');
  assert.ok(sent[0].tools.some(t => t.name === 'set_display' && t.input_schema.type === 'object'));
});

test('Ollama: same tools through the local model', async () => {
  const hub = fakeHub();
  const turns = [
    { message: { role: 'assistant', content: '', tool_calls: [{ function: { name: 'set_display', arguments: { screen: 'main', size: 9 } } }] } },
    { message: { role: 'assistant', content: 'Gata, textul e mai mare.' } },
  ];
  const r = await runAssistant({ provider: 'ollama' }, [{ role: 'user', content: 'mai mare' }], hub,
    { fetchImpl: async () => ({ ok: true, json: async () => turns.shift() }) });
  assert.equal(r.reply, 'Gata, textul e mai mare.');
  assert.deepEqual(hub.log, [{ type: 'display', screen: 'main', patch: { size: 9 } }]);
});

test('auto: no key -> local model; missing key with claude gives a clear message', async () => {
  const hub = fakeHub();
  let called = '';
  const r = await runAssistant({ provider: 'auto' }, [{ role: 'user', content: 'salut' }], hub,
    { fetchImpl: async url => { called = url; return { ok: true, json: async () => ({ message: { role: 'assistant', content: 'Salut!' } }) }; } });
  assert.match(called, /11434/); assert.equal(r.reply, 'Salut!');
  await assert.rejects(runAssistant({ provider: 'claude' }, [{ role: 'user', content: 'x' }], hub), /cheia Claude/);
});

test('assistant arranges a song by section names and changes a track', async () => {
  const { runTool } = await import('../src/ai.js');
  const sent = [];
  const hub = {
    state: () => ({ program: [{ position: 1, kind: 'song', title: 'Mare e Domnul' }] }),
    run: m => { sent.push(m); return null; },
    structure: () => ({ title: 'Mare e Domnul', sections: [{ label: 'Strofa 1' }, { label: 'Refren' }, { label: 'Bridge' }], order: [], stems: [{ file: 'a.mp3', name: 'Tobe', vol: 1, muted: false, pan: 0 }] }),
  };
  assert.ok(runTool(hub, 'set_arrangement', { position: 1, sections: ['strofa 1', 'Refren', 'Bridge', 'Refren', 'Refren'] }).ok);
  assert.deepEqual(sent.at(-1), { type: 'arrangement', item: 0, value: ['Strofa 1', 'Refren', 'Bridge', 'Refren', 'Refren'] });
  assert.match(runTool(hub, 'set_arrangement', { position: 1, sections: ['Coda'] }).error, /necunoscute/);
  assert.ok(runTool(hub, 'set_track', { position: 1, track: 'tobe', volume: 50 }).ok);
  assert.equal(sent.at(-1).stems[0].vol, 0.5);
});

test('9 Dec 2026: the assistant sets the background look and the transition, opens places, sends what is missing', () => {
  const h = fakeHub(), opened = [], asked = [];
  h.uiOpen = p => { opened.push(p); return { ok: 'am deschis' }; };
  h.request = (w, where, k) => { asked.push([w, where, k]); return { ok: 'trimis' }; };
  runTool(h, 'set_display', { screen: 'main', bg_brightness: 70, bg_contrast: 130, bg_hue: -20, bg_fade: 1.5, transition: 'cut', transition_seconds: 0 });
  assert.deepEqual(h.log.at(-1), { type: 'display', screen: 'main', patch: { bgBr: 70, bgCon: 130, bgHue: -20, bgFade: 1500, tr: 'cut', trDur: 0 } });
  assert.deepEqual(runTool(h, 'open_place', { place: 'fundal' }), { ok: 'am deschis' }); assert.deepEqual(opened, ['fundal']);
  runTool(h, 'report_missing', { what: 'Vreau să schimb fontul doar pe un rând', where: 'editorul de slide' });
  assert.deepEqual(asked, [['Vreau să schimb fontul doar pe un rând', 'editorul de slide', undefined]]);
  assert.match(runTool(fakeHub(), 'generate_background', { description: 'stele' }).error, /Nu e disponibil/);
});

test('9 Dec 2026: relative steps for the background and the transition', () => {
  const h = fakeHub(); h.state = () => ({ program: [], display: { main: { bgCon: 120, trDur: 500 } } });
  runTool(h, 'set_display', { screen: 'main', bg_contrast_step: 20, transition_step: 0.25 });
  assert.deepEqual(h.log.at(-1).patch, { bgCon: 140, trDur: 750 });
  runTool(h, 'set_display', { screen: 'main', bg_reset: true });
  assert.deepEqual(h.log.at(-1).patch, { bgBr: 100, bgCon: 100, bgHue: 0, bgSat: 100, bgBlur: 0 });
});

test('📇 new people from a card or from voice: shown first, saved only for a leader and only after „da”', async () => {
  const { runTool } = await import('../src/ai.js'); const got = [];
  const leader = { addGuests: (L, source, consent) => { got.push({ L, source, consent }); return { ok: true, added: L.length }; } };
  const people = [{ name: 'Om Unu', phone: '0700 000 301', note: 'vine cu soția' }, { name: 'Om (Doi)\nX', phone: 'abc' }, { name: '' }];
  const ask = runTool(leader, 'add_guests', { people, source: 'Cartonașe' });
  assert.match(ask.needs_confirm, /Trec 2 oameni/); assert.match(ask.needs_confirm, /Om Unu \(0700 000 301\)/); assert.match(ask.needs_confirm, /fără telefon/); assert.equal(got.length, 0);
  const done = runTool(leader, 'add_guests', { people, source: 'Cartonașe' }, { confirmed: true });
  assert.equal(done.added, 2); assert.equal(got[0].consent, false, 'consent only when the leader said so'); assert.equal(got[0].L[1].name, 'Om  Doi  X');
  assert.match(runTool({}, 'add_guests', { people }).error, /doar liderul/);
  assert.match(runTool(leader, 'add_guests', { people: [] }, { confirmed: true }).error, /niciun nume/);
});
