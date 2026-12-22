import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quickRoute, toolsFor, isYes, isNo, isComplex, spokenRef } from '../src/quick.js';
import { runTool, runAssistant } from '../src/ai.js';

const tool = (t, ctx) => { const r = quickRoute(t, ctx); return r ? [r.calls[0].tool, r.calls[0].args] : null; };

test('⚡ short phrases become tools without any AI', () => {
  assert.deepEqual(tool('Negru'), ['screen', { mode: 'black' }]);
  assert.deepEqual(tool('pune ecranul negru'), ['screen', { mode: 'black' }]);
  assert.deepEqual(tool('scoate negrul'), ['screen', { mode: 'normal' }]);
  assert.deepEqual(tool('logo'), ['screen', { mode: 'logo' }]);
  assert.deepEqual(tool('fără text'), ['screen', { mode: 'text_off' }]);
  assert.deepEqual(tool('Următorul slide.'), ['navigate', { to: 'next_slide' }]);
  assert.deepEqual(tool('înapoi'), ['navigate', { to: 'prev_slide' }]);
  assert.deepEqual(tool('următoarea cântare'), ['navigate', { to: 'next_song' }]);
  assert.deepEqual(tool('refrenul'), ['navigate', { section: 'Refren' }]);
  assert.deepEqual(tool('strofa a doua'), ['navigate', { section: 'Strofa 2' }]);
  assert.deepEqual(tool('pune cântarea 3'), ['show_slide', { position: 3 }]);
  assert.deepEqual(tool('stinge muzica'), ['play_media', { what: 'music', cmd: 'fade' }]);
  assert.deepEqual(tool('pornește muzica'), ['play_media', { what: 'music', cmd: 'play' }]);
  assert.deepEqual(tool('muzica mai încet'), ['play_media', { what: 'music', cmd: 'quieter' }]);
  assert.deepEqual(tool('numărătoare 5 minute'), ['countdown', { minutes: 5 }]);
  assert.deepEqual(tool('numărătoare până la 10:30'), ['countdown', { until: '10:30' }]);
  assert.deepEqual(tool('mesaj: Părinții lui Andrei, la copii'), ['show_message', { text: 'Părinții lui Andrei, la copii' }]);
  assert.deepEqual(tool('scoate mesajul'), ['show_message', { text: '' }]);
  assert.deepEqual(tool('golește programul'), ['clear_program', {}]);
  assert.deepEqual(tool('scoate cântarea 2'), ['remove_from_program', { position: 2 }]);
});

test('📖 Bible passages, also as spoken', () => {
  assert.deepEqual(tool('pune Ioan 3:16'), ['show_bible', { ref: 'Ioan 3:16' }]);
  assert.deepEqual(tool('Ioan capitolul 3 versetul 16 până la 18'), ['show_bible', { ref: 'Ioan 3:16-18' }]);
  assert.deepEqual(tool('întâi Corinteni 13'), ['show_bible', { ref: '1 Corinteni 13' }]);
  assert.deepEqual(tool('Psalmul 23'), ['show_bible', { ref: 'Psalmii 23' }]);
  assert.deepEqual(tool('adaugă în program Romani 8:28'), ['show_bible', { ref: 'Romani 8:28', add: true }]);
  assert.equal(spokenRef('Ioan capitolul trei versetul șaisprezece'), 'ioan 3:16');
  assert.equal(spokenRef('Fapte capitolul douăzeci și trei versetul unu'), 'fapte 23:1');
  assert.equal(tool('cântarea 3')[0], 'show_slide', '„Cântarea” is not the Song of Songs');
});

test('names that exist: a moment of the program, a command, a light scene', () => {
  const ctx = { program: [{ position: 1, title: 'Maranata', kind: 'song' }, { position: 2, title: 'Predica', kind: 'sermon' }],
    names: { macros: [{ id: 'm1', name: 'Început serviciu' }], scenes: [{ id: 'l1', name: 'Albastru cald' }], props: [{ id: 'p1', name: 'Banner' }], looks: [{ id: 'k1', name: 'Predică' }] } };
  assert.deepEqual(tool('pune Maranata', ctx), ['show_slide', { position: 1 }]);
  assert.deepEqual(tool('rulează Început serviciu', ctx), ['run_command', { name: 'Început serviciu' }]);
  assert.deepEqual(tool('luminile Albastru cald', ctx), ['run_command', { name: 'Albastru cald', kind: 'light' }]);
  assert.deepEqual(tool('arată banner', ctx), ['toggle_prop', { name: 'banner', on: true }]);
  assert.deepEqual(tool('look predică', ctx), ['apply_look', { look: 'predică' }]);
});

test('what is not a short command goes to the AI', () => {
  for (const t of ['pune 3 cântări de laudă', 'fă textul de pe proiector mai mare și jos', 'pune Maranata în program', 'ce am de făcut săptămâna asta?', 'x'.repeat(100)])
    assert.equal(quickRoute(t, { program: [{ position: 1, title: 'Maranata' }] }), null, t);
});

test('yes / no, complex requests, fewer tools for the local model', () => {
  assert.ok(isYes('Da') && isYes('da, fă-o') && isYes('sigur') && !isYes('da-mi lista'));
  assert.ok(isNo('nu') && isNo('lasă'));
  assert.ok(isComplex('fă programul pentru duminică, apoi pune tonurile, apoi programează echipa și după aceea trimite'));
  assert.ok(!isComplex('negru'));
  const t = toolsFor('fă textul mai mare pe proiector');
  assert.ok(t.includes('set_display') && !t.includes('fill_team') && t.length < 25);
  assert.ok(toolsFor('pune-l pe Andrei la sunet duminică').includes('schedule_person'));
});

function liveHub() {
  const log = [], flags = { item: 0, slide: 0, blank: false, logo: true, noText: false, audioVol: 0.5 };
  const prog = [{ kind: 'song', title: 'Maranata' }, { kind: 'sermon', title: 'Predica' }, { kind: 'song', title: 'Biruitor' }];
  return { log, flags,
    state: () => ({ program: prog.map((x, i) => ({ position: i + 1, ...x })) }),
    run: m => { log.push(m); if (m.type === 'removeItem') prog.splice(m.item, 1); return null; },
    live: () => flags, liveProgram: () => prog,
    liveSlides: () => [{ label: 'Strofa 1' }, { label: 'Refren' }, { label: 'Strofa 2' }, { label: 'Refren' }],
    catalog: () => ({ macros: [{ id: 'm1', name: 'Început' }], scenes: [{ id: 'l1', name: 'Cald' }], timers: [{ id: 't1', name: 'Predică' }], props: [], messages: [{ id: 'x1', name: 'Parcare' }] }),
    bibleVersions: () => ['vdc'], media: () => ['01 Noapte violet.jpg'] };
}

test('the new live tools send the same commands as the buttons', () => {
  const h = liveHub();
  assert.ok(runTool(h, 'screen', { mode: 'black' }).ok);
  assert.deepEqual(h.log.splice(0), [{ type: 'blank' }, { type: 'logo' }], 'black = blank on, logo off');
  runTool(h, 'navigate', { section: 'Strofa 2' });
  runTool(h, 'navigate', { to: 'next_song' });
  runTool(h, 'show_bible', { ref: 'Ioan 3:16-18' });
  runTool(h, 'countdown', { until: '9.45' });
  runTool(h, 'play_media', { what: 'music', cmd: 'louder' });
  runTool(h, 'run_command', { name: 'cald', kind: 'light' });
  runTool(h, 'run_command', { name: 'inceput' });
  runTool(h, 'timer', { name: 'predica', cmd: 'start' });
  runTool(h, 'show_message', { saved: 'parcare' });
  runTool(h, 'set_background', { name: 'noapte violet' });
  assert.deepEqual(h.log, [
    { type: 'go', item: 0, slide: 2 }, { type: 'go', item: 2, slide: 0 },
    { type: 'bible', ref: { book: 42, chapter: 3, from: 16, to: 18 }, versions: ['vdc'], slide: 0 },
    { type: 'countdown', at: '09:45' }, { type: 'audio', cmd: 'vol', vol: 0.65 },
    { type: 'lightScene', id: 'l1' }, { type: 'runMacro', id: 'm1' }, { type: 'timer', id: 't1', cmd: 'start' },
    { type: 'showMessage', id: 'x1', values: {} }, { type: 'background', value: '01 Noapte violet.jpg' }]);
  assert.match(runTool(h, 'navigate', { section: 'Bridge' }).error, /Strofa 1, Refren, Strofa 2/);
  assert.match(runTool(h, 'run_command', { name: 'nimic așa' }).error, /Început/);
});

test('🗑 big changes ask first; the yes runs them', () => {
  const h = liveHub();
  assert.match(runTool(h, 'clear_program', {}).needs_confirm, /Sigur golesc tot programul \(3 momente\)/);
  assert.match(runTool(h, 'remove_from_program', { position: 2 }).needs_confirm, /Predica/);
  assert.equal(h.log.length, 0, 'nothing changed before the yes');
  assert.ok(runTool(h, 'clear_program', {}, { confirmed: true }).ok);
  assert.equal(h.state().program.length, 0);
});

test('Ollama gets only the tools for the request; a big change from the AI stops for a yes', async () => {
  const h = liveHub(); let sent;
  const r = await runAssistant({ provider: 'ollama' }, [{ role: 'user', content: 'golește programul de cântări' }], h, { fetchImpl: async (u, o) => { sent = JSON.parse(o.body);
    return { ok: true, json: async () => ({ message: { role: 'assistant', content: '', tool_calls: [{ function: { name: 'clear_program', arguments: {} } }] } }) }; } });
  assert.ok(sent.tools.length < 25 && sent.tools.some(t => t.function.name === 'clear_program'));
  assert.match(r.reply, /Sigur golesc.*\(da \/ nu\)/);
  assert.deepEqual(r.confirm, { tool: 'clear_program', args: {} });
  assert.equal(h.state().program.length, 3);
});

test('📝 a whole Sunday said in one breath becomes the program, without AI; „structura duminicii” is not a song\'s structure', () => {
  const r = quickRoute('Fă structura unei duminici: întâi rugăciune, apoi trei cântări de laudă, anunțuri, predica și o cântare la final', {});
  assert.equal(r.calls[0].tool, 'set_outline');
  assert.deepEqual(r.calls[0].args.items.map(x => x.title), ['Rugăciune', 'Cântare de laudă', 'Cântare de laudă', 'Cântare de laudă', 'Anunțuri', 'Predica', 'Cântare de încheiere']);
  assert.deepEqual(r.calls[0].args.items.map(x => x.kind), ['prayer', 'song', 'song', 'song', 'announcement', 'sermon', 'song']);
  assert.equal(quickRoute('Structura duminicii: rugăciune, două cântări, predica de 40 de minute').calls[0].args.items.at(-1).minutes, 40);
  assert.equal(quickRoute('fă-mi structura pentru duminică', {}), null, 'no moments said: the AI asks');
  assert.equal(quickRoute('fă structura cântării 3', {}), null);
  for (const t of ['fă-mi structura pentru duminică', 'fă structura duminicii viitoare']) {
    const tools = toolsFor(t);
    assert.ok(tools.indexOf('set_outline') > 0 && tools.indexOf('set_outline') < 4, t);
    assert.ok(!tools.includes('set_arrangement') && !tools.includes('auto_sections'), 'not the song\'s structure: ' + t);
  }
  assert.ok(toolsFor('schimbă structura cântării 2: strofa, refren').includes('set_arrangement'));
});

test('set_outline replaces the program, after a yes when it is not empty', () => {
  const h = liveHub(); h.run = m => { h.log.push(m); return null; };
  const items = [{ kind: 'prayer', title: 'Rugăciune', minutes: 3 }, { kind: 'song', title: 'Cântare de laudă', minutes: 5 }];
  assert.match(runTool(h, 'set_outline', { items }).needs_confirm, /are deja 3 momente/);
  assert.equal(h.log.length, 0);
  assert.ok(runTool(h, 'set_outline', { items }, { confirmed: true }).ok);
  assert.deepEqual(h.log, [{ type: 'removeItem', item: 2 }, { type: 'removeItem', item: 1 }, { type: 'removeItem', item: 0 },
    { type: 'addItem', kind: 'prayer', title: 'Rugăciune', minutes: 3 }, { type: 'addItem', kind: 'song', title: 'Cântare de laudă', minutes: 5 }]);
});

test('📝 the phone writes no commas: „rugăciune trei cântări de laudă anunțuri predica” is still 6 moments (Reverb online too)', async () => {
  const { spokenOutline } = await import('../public/outline.js');
  assert.deepEqual(spokenOutline('fă structura unei duminici rugăciune trei cântări de laudă anunțuri predica și o cântare la final').map(x => x.title),
    ['Rugăciune', 'Cântare de laudă', 'Cântare de laudă', 'Cântare de laudă', 'Anunțuri', 'Predica', 'Cântare de încheiere']);
  const fs = await import('node:fs');
  assert.equal(fs.readFileSync(new URL('../../web/core/outline.js', import.meta.url), 'utf8'), fs.readFileSync(new URL('../public/outline.js', import.meta.url), 'utf8'),
    'Reverb online has the same copy (cp apps/local-hub/public/outline.js apps/web/core/outline.js)');
});

test('🔤 the hall text by voice: size (points or %), bigger/smaller, font, colour, alignment, background', () => {
  const c = s => quickRoute(s)?.calls[0];
  assert.deepEqual(c('mărimea 110'), { tool: 'set_display', args: { screen: 'main', size: 110 } });
  assert.deepEqual(c('textul mai mare'), { tool: 'set_display', args: { screen: 'main', grow: 0.6 } });
  assert.deepEqual(c('textul mai mic pe scenă'), { tool: 'set_display', args: { screen: 'stage', grow: -0.6 } });
  assert.deepEqual(c('fontul montserrat'), { tool: 'set_display', args: { screen: 'main', font: 'Montserrat' } });
  assert.deepEqual(c('culoarea textului roșie'), { tool: 'set_display', args: { screen: 'main', color: '#ff453a' } });
  assert.deepEqual(c('aliniază la stânga'), { tool: 'set_display', args: { screen: 'main', align: 'left' } });
  assert.deepEqual(c('textul jos'), { tool: 'set_display', args: { screen: 'main', valign: 'bottom' } });
  assert.deepEqual(c('schimbă piesa'), { tool: 'navigate', args: { to: 'next_song' } });
  assert.deepEqual(c('alt fundal'), { tool: 'set_background', args: { step: 1 } });
  assert.equal(quickRoute('stânga'), null, 'one word alone is not a command');
  // the tool: points → % of the height, bigger from what is now, the next background in the list
  const log = [], hub = { state: () => ({ display: { main: { size: 6.2, dim: 35 } }, live: { background: 'a.jpg' } }), run: m => { log.push(m); return null; }, media: () => ['a.jpg', 'b.mp4', 'cantec.mp3'] };
  runTool(hub, 'set_display', { screen: 'main', size: 120 });
  runTool(hub, 'set_display', { screen: 'main', grow: 0.6 });
  runTool(hub, 'set_display', { screen: 'main', dim_step: 10 });
  runTool(hub, 'set_background', { step: 1 });
  runTool(hub, 'set_background', { step: 1 });
  assert.deepEqual(log.map(m => m.patch || m.value), [{ size: 11.1 }, { size: 6.8 }, { dim: 45 }, 'b.mp4', 'b.mp4']);
});

test('🎤 a spoken piece that is a moment, not a song: „predica”, „îndemn Ghiță” (the phone\'s „Cântări în program” adds them too)', async () => {
  const { spokenMoment } = await import('../public/outline.js');
  assert.deepEqual(spokenMoment('predica'), { kind: 'sermon', title: 'Predica', minutes: 30 });
  assert.deepEqual(spokenMoment('îndemn Ghiță'), { kind: 'other', title: 'Îndemn Ghiță', minutes: 5 });
  assert.deepEqual(spokenMoment('și o rugăciune'), { kind: 'prayer', title: 'Rugăciune', minutes: 3 });
  assert.deepEqual(spokenMoment('anunțuri 10 minute'), { kind: 'announcement', title: 'Anunțuri', minutes: 10 });
  assert.deepEqual(spokenMoment('Indemn fratele Ion.'), { kind: 'other', title: 'Indemn fratele Ion', minutes: 5 }, 'no diacritics, a full stop from the dictation');
  for (const t of ['Mii de laude', 'Cuvântul Tău', 'Isus, răsplata mea', '']) assert.equal(spokenMoment(t), null, t + ': may be a song, never made a moment by guess');
});

test('9 Dec 2026: the background look, the transition and „unde e…”, without AI', async () => {
  const { quickRoute } = await import('../src/quick.js');
  const c = (s, ctx) => quickRoute(s, ctx)?.calls?.[0];
  assert.deepEqual(c('fundalul mai contrastat'), { tool: 'set_display', args: { screen: 'main', bg_contrast_step: 20 } });
  assert.deepEqual(c('culori mai vii').args.bg_saturation_step, 25);
  assert.deepEqual(c('fundal alb-negru').args.bg_saturation, 0);
  assert.deepEqual(c('fundalul ca la început').args.bg_reset, true);
  assert.deepEqual(c('fundalurile să treacă lin').args.bg_fade, 1);
  assert.deepEqual(c('fără tranziție').args.transition, 'cut');
  assert.deepEqual(c('tranziția de 1,5 secunde').args.transition_seconds, 1.5);
  assert.deepEqual(c('tranziția mai lentă').args.transition_step, 0.25);
  assert.deepEqual(c('text animat colaj').args.transition, 'kin:colaj');
  assert.deepEqual(c('unde schimb tranziția'), { tool: 'open_place', args: { place: 'tranzitie' } });
  assert.deepEqual(c('deschide setările').args.place, 'setari');
  // 🗣 22 Dec 2026: the hall is a zone (with the desk: the hall closes / opens; with the DMX node: its group in %)
  assert.deepEqual(c('stinge lumina în sală'), { tool: 'lights_control', args: { action: 'zone', zone: 'sala', on: false } });
  assert.deepEqual(c('aprinde lumina pe sală', { names: { scenes: [{ name: 'Sală' }] } }), { tool: 'lights_control', args: { action: 'zone', zone: 'sala', on: true } });
});

test('9 Dec 2026: the monitors and the backgrounds by word, without AI (and „aprinde sala” stays the light scene)', async () => {
  const { quickRoute } = await import('../src/quick.js');
  const ctx = { names: { scenes: [{ name: 'Sala' }], backgrounds: ['fundal-premium-craciun-stele.jpg', 'Cathedral_02_4K.mp4', 'FrozenHeights_03_HD.mp4'] } };
  const c = s => quickRoute(s, ctx)?.calls?.[0];
  assert.deepEqual(c('deschide proiectorul'), { tool: 'screens', args: { action: 'open_main' } });
  assert.deepEqual(c('prinde proiectorul din sală').args.action, 'open_main');
  assert.deepEqual(c('schimbă imaginea de pe proiectorul sală pe backstage').args.action, 'swap');
  assert.deepEqual(c('pune backstage-ul pe proiector').args.action, 'swap');
  assert.deepEqual(c('oprește backstage-ul').args.action, 'stage_off');
  assert.deepEqual(c('aprinde sala'), { tool: 'lights_control', args: { action: 'zone', zone: 'sala', on: true } }, 'still the lights, not the projector');
  assert.deepEqual(c('schimbă fundalul în stele').args.name, 'fundal-premium-craciun-stele.jpg');
  assert.deepEqual(c('schimbă fundalul în catedrală').args.name, 'Cathedral_02_4K.mp4');
  assert.deepEqual(c('pune un fundal cu munți').args.name, 'FrozenHeights_03_HD.mp4');
});
