import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLights } from '../src/lights/index.js';
import { runTool, TOOLS } from '../src/ai.js';
import { toolsFor } from '../src/quick.js';

/** a hub like the assistant's: the lights plus a tiny program (linkLight only records) */
function setup() {
  const lights = createLights({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-ai-')) });
  const leader = m => lights.handle(m, 'leader');
  leader({ type: 'dmxFixture', fixture: { id: 'p1', name: 'PAR stânga', profile: 'generic-drgbw', universe: 1, address: 1 } });
  leader({ type: 'dmxFixture', fixture: { id: 'p2', name: 'PAR dreapta', profile: 'generic-drgbw', universe: 1, address: 6 } });
  leader({ type: 'dmxFixture', fixture: { id: 'mh', name: 'Moving', profile: 'generic-moving', universe: 1, address: 11 } });
  leader({ type: 'dmxGroup', group: { id: 'fata', name: 'Față', fixtures: ['p1', 'p2'] } });
  leader({ type: 'dmxPosition', position: { name: 'Pupitru', pan: 0.3, tilt: 0.6 } });
  const links = [], program = [{ position: 1, title: 'Lumina lumii', kind: 'song' }, { position: 2, title: 'Predică', kind: 'sermon' }];
  const hub = { lights, state: () => ({ program }), run: m => { if (m.type === 'linkLight') links.push(m); return ''; },
    catalog: () => ({ macros: [], scenes: lights.snapshot().scenes.map(x => ({ id: x.id, name: x.name })) }) };
  return { lights, hub, links };
}

test('🤖 the assistant gets the lights tools (and Ollama gets them when the request is about lights)', () => {
  assert.ok(TOOLS.some(t => t.name === 'lights_save_scene'));
  const t = toolsFor('fă o scenă de lumini albastră pe față');
  assert.ok(t.includes('lights_list') && t.includes('lights_save_scene'));
  assert.ok(!toolsFor('fă textul mai mare pe proiector').includes('lights_save_scene'), 'not for the look of the text');
});

test('🤖 lights_list shows only what exists; a scene is made from names, not started; unknown names are refused with the list', () => {
  const { lights, hub } = setup();
  const l = runTool(hub, 'lights_list');
  assert.deepEqual(l.groups, [{ name: 'Față', fixtures: ['PAR stânga', 'PAR dreapta'] }]);
  assert.ok(l.fixtures.find(f => f.name === 'Moving').can.includes('pan'));
  assert.ok(l.colors.includes('Alb cald'));
  const bad = runTool(hub, 'lights_save_scene', { name: 'Laser', rows: [{ target: 'Laserul din tavan', intensity: 100 }] });
  assert.match(bad.error, /nu există grupul sau aparatul „Laserul din tavan”.*Grupuri: Față/);
  assert.match(runTool(hub, 'lights_save_scene', { name: 'X', rows: [{ target: 'Față', color: 'turcoaz sclipitor' }] }).error, /nu știu culoarea/);
  assert.match(runTool(hub, 'lights_save_scene', { name: 'X', rows: [{ target: 'Față', position: 'Pupitru' }] }).error, /nu are pan\/tilt/);
  assert.match(runTool(hub, 'lights_save_scene', { name: 'X', rows: [{ target: 'Față', effect: 'fum' }] }).error, /efectul/);
  assert.equal(lights.snapshot().scenes.length, 0, 'nothing saved after errors');
  const ok = runTool(hub, 'lights_save_scene', { name: 'Colind', fade_in: 3, rows: [
    { target: 'fata', intensity: 80, color: 'albastru', effect: 'chase', effect_seconds: 4, direction: 'invers' }, { target: 'moving', color: '#ff0000', position: 'pupitru' }] });
  assert.match(ok.ok, /Am făcut scena „Colind”/);
  const sc = lights.snapshot().scenes[0];
  assert.deepEqual([sc.fadeIn, sc.items[0].intensity, sc.items[0].color, sc.items[0].fx.dir, sc.items[1].pos.pan], [3, 0.8, '#0040ff', -1, 0.3]);
  assert.equal(lights.snapshot().active, '', 'made, not started');
  assert.ok(ok.preview.some(p => p.startsWith('PAR stânga: 80%, Albastru, efect chase 4 s')));
  runTool(hub, 'lights_save_scene', { name: 'colind', rows: [{ target: 'Față', intensity: 50 }] });
  assert.equal(lights.snapshot().scenes.length, 1, 'same name: the scene is changed, not doubled');
  lights.close();
});

test('🤖 link to the program and to song sections, preview, duplicate, delete with confirmation, validate', () => {
  const { lights, hub, links } = setup();
  runTool(hub, 'lights_save_scene', { name: 'Cald', rows: [{ target: 'Față', color: 'Alb cald' }] });
  runTool(hub, 'lights_save_scene', { name: 'Plin', rows: [{ target: 'Față', intensity: 100, color: 'Alb' }] });
  const r = runTool(hub, 'lights_link', { position: 1, scene: 'Cald', sections: { Chorus: 'Plin', Bridge: 'Nu exista' } });
  assert.match(r.ok, /Lumina lumii/); assert.equal(r.problems.length, 1);
  const ids = Object.fromEntries(lights.snapshot().scenes.map(s => [s.name, s.id]));
  assert.deepEqual(links, [{ type: 'linkLight', item: 0, id: ids.Cald }, { type: 'linkLight', item: 0, section: 'Chorus', id: ids.Plin }]);
  assert.match(runTool(hub, 'lights_link', { position: 2, sections: { Chorus: 'Plin' } }).error, /doar la cântări/);
  assert.match(runTool(hub, 'lights_link', { position: 9, scene: 'Cald' }).error, /poziția 9/);
  assert.equal(runTool(hub, 'lights_preview', { scene: 'plin' }).note, 'Nimic nu a plecat spre lumini.');
  runTool(hub, 'lights_duplicate_scene', { scene: 'Plin', new_name: 'Plin 2' });
  assert.equal(lights.snapshot().scenes.length, 3);
  assert.match(runTool(hub, 'lights_delete_scene', { scene: 'Plin 2' }).needs_confirm, /Sigur șterg scena de lumini „Plin 2”/);
  assert.equal(lights.snapshot().scenes.length, 3, 'not before the person confirms');
  runTool(hub, 'lights_delete_scene', { scene: 'Plin 2' }, { confirmed: true }); assert.equal(lights.snapshot().scenes.length, 2);
  const v = runTool(hub, 'lights_validate');
  assert.equal(v.ok, false); assert.ok(v.problems.some(p => p.includes('oprite')));
  lights.handle({ type: 'dmxFixtureDelete', id: 'p1' }, 'leader'); lights.handle({ type: 'dmxFixtureDelete', id: 'p2' }, 'leader');
  assert.ok(runTool(hub, 'lights_validate').problems.some(p => p.includes('„Față” nu are aparate')));
  assert.match(runTool(hub, 'lights_save_position', { name: 'Cor', pan: 70, tilt: 40 }).ok, /Cor/);
  assert.equal(runTool({ state: () => ({}) }, 'lights_list').error, 'Luminile DMX nu sunt pe acest calculator');
  lights.close();
});

test('💡 short commands without AI: blackout, back, stop effects, level, softer / louder; „luminile X” still starts a scene', async () => {
  const { quickRoute, isComplex } = await import('../src/quick.js');
  const q = (s, names = {}) => quickRoute(s, { names })?.calls[0];
  assert.deepEqual(q('blackout'), { tool: 'lights_control', args: { action: 'blackout' } });
  assert.deepEqual(q('Stinge luminile'), { tool: 'lights_control', args: { action: 'blackout' } });
  assert.deepEqual(q('scoate blackout-ul'), { tool: 'lights_control', args: { action: 'blackout_off' } });
  assert.deepEqual(q('stop efecte'), { tool: 'lights_control', args: { action: 'stop_effects' } });
  assert.deepEqual(q('luminile la 50%'), { tool: 'lights_control', args: { action: 'level', level: 50 } });
  assert.deepEqual(q('luminile la 30 la sută'), { tool: 'lights_control', args: { action: 'level', level: 30 } });
  assert.deepEqual(q('luminile mai încet'), { tool: 'lights_control', args: { action: 'dimmer_down' } });
  assert.deepEqual(q('luminile mai tare'), { tool: 'lights_control', args: { action: 'dimmer_up' } });
  assert.equal(quickRoute('blackout').say, 'Luminile sunt stinse.');
  assert.deepEqual(q('luminile Închinare', { scenes: [{ id: 'x', name: 'Închinare' }] }), { tool: 'run_command', args: { name: 'Închinare', kind: 'light' } });
  assert.equal(isComplex('fă o scenă de lumini albastră pe față'), true, 'a scene goes to Claude on „auto”');
  assert.equal(isComplex('blackout'), false);
});

test('💡 the tools Ollama gets: lights first for lights, the screen still there, the team wins for „la lumini”', async () => {
  const { toolsFor } = await import('../src/quick.js');
  const a = toolsFor('fă o scenă de lumini albastră pe față');
  assert.ok(['lights_list', 'lights_save_scene', 'lights_control', 'run_command'].every(n => a.includes(n)));
  const b = toolsFor('pune negru pe ecran și stinge luminile');
  assert.ok(b.includes('screen') && b.includes('lights_control'));
  const c = toolsFor('programează-l pe Andrei la lumini duminică');
  assert.ok(c.includes('schedule_person') && !c.includes('lights_save_scene'));
});

test('💡 lights_control: Blackout, effects, level, softer / louder, automat; the simple scene form; strobe asks first', () => {
  const { lights, hub } = setup();
  lights.handle({ type: 'dmxEnable', on: true }, 'leader');
  assert.match(runTool(hub, 'lights_control', { action: 'blackout' }).ok, /stinse/); assert.equal(lights.snapshot().blackout, true);
  assert.match(runTool(hub, 'lights_control', { action: 'level', level: 40 }).ok, /Blackout e pornit/);
  runTool(hub, 'lights_control', { action: 'blackout_off' }); assert.equal(lights.snapshot().blackout, false);
  runTool(hub, 'lights_control', { action: 'dimmer_up' }); assert.equal(lights.snapshot().master, 0.6);
  runTool(hub, 'lights_control', { action: 'dimmer_down' }); runTool(hub, 'lights_control', { action: 'dimmer_down' }); assert.equal(lights.snapshot().master, 0.2);
  runTool(hub, 'lights_control', { action: 'stop_effects' }); assert.equal(lights.snapshot().fxStop, true);
  runTool(hub, 'lights_control', { action: 'automat_off' }); assert.equal(lights.snapshot().autoOn, false);
  assert.ok(runTool(hub, 'lights_control', { action: 'disco' }).error);
  // simple form: one colour and one brightness, on all lights or on a group
  assert.ok(runTool(hub, 'lights_save_scene', { name: 'Albastru tot', color: 'Albastru', intensity: 60 }).ok);
  assert.equal(lights.snapshot().scenes.at(-1).items.length, 3, 'one row per light');
  assert.ok(runTool(hub, 'lights_save_scene', { name: 'Față cald', target: 'Față', color: 'Alb cald' }).ok);
  assert.deepEqual(lights.snapshot().scenes.at(-1).items.map(i => i.group), ['fata']);
  // ⚡ a fast effect or strobe: asked first, also through run_command (a spoken command may be heard wrong)
  runTool(hub, 'lights_save_scene', { name: 'Strobe', rows: [{ target: 'Față', effect: 'puls', effect_seconds: 0.3 }] });
  assert.match(runTool(hub, 'run_command', { name: 'Strobe', kind: 'light' }).needs_confirm, /efect rapid/);
  assert.equal(runTool(hub, 'run_command', { name: 'Față cald', kind: 'light' }).needs_confirm, undefined, 'a calm scene starts at once');
  lights.close();
});

test('🎹 the MIDI desk by name: „aprinde galben”, „aprinde sala”, „pune albastru”, „stinge luminile” → its buttons', async () => {
  const { quickRoute } = await import('../src/quick.js');
  const scenes = ['Scenă (proiectoare)', 'Sala', 'Roșu', 'Galben', 'Albastru deschis', 'Albastru', 'Alb cald', 'Alb', 'Stins'].map((name, i) => ({ id: 'op192-' + i, name }));
  const q = s => quickRoute(s, { names: { scenes } })?.calls[0];
  assert.deepEqual(q('aprinde galben'), { tool: 'run_command', args: { name: 'Galben', kind: 'light' } });
  assert.deepEqual(q('Aprindem roșu'), { tool: 'run_command', args: { name: 'Roșu', kind: 'light' } });
  assert.deepEqual(q('pune albastru'), { tool: 'run_command', args: { name: 'Albastru', kind: 'light' } }, 'exact name before „Albastru deschis”');
  assert.deepEqual(q('aprinde alb'), { tool: 'run_command', args: { name: 'Alb', kind: 'light' } });
  assert.deepEqual(q('aprinde sala'), { tool: 'lights_control', args: { action: 'zone', zone: 'sala', on: true } }, '22 Dec: a zone (the desk: the hall opens and its scene starts)');
  assert.deepEqual(q('aprinde scena'), { tool: 'lights_control', args: { action: 'zone', zone: 'scena', on: true } }, '22 Dec: a zone (the desk: the stage opens and its scene starts)');
  assert.deepEqual(q('culoarea alb cald'), { tool: 'run_command', args: { name: 'Alb cald', kind: 'light' } });
  assert.equal(q('aprinde mov'), undefined, 'no scene with that name: not a light command');
  // 🗣 „ambianța …” in any form of the colour word
  assert.deepEqual(q('Ambianța roșie'), { tool: 'run_command', args: { name: 'Roșu', kind: 'light' } });
  assert.deepEqual(q('vreau ambianța să meargă albastră'), { tool: 'run_command', args: { name: 'Albastru', kind: 'light' } });
  assert.deepEqual(q('ledurile pe galben'), { tool: 'run_command', args: { name: 'Galben', kind: 'light' } });
  assert.deepEqual(q('ambianta sa fie albastru deschis'), { tool: 'run_command', args: { name: 'Albastru deschis', kind: 'light' } });
  assert.deepEqual(q('aprinde roșie'), { tool: 'run_command', args: { name: 'Roșu', kind: 'light' } });
  assert.equal(q('ambianța mov'), undefined, 'no violet scene here: goes on to the AI');
  // „stinge luminile” with no DMX lights: the desk's „Stins” button
  const { createLights } = await import('../src/lights/index.js');
  const lights = createLights({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-midi-')) });
  const ran = [];
  const hub = { lights, state: () => ({ program: [] }), run: m => { ran.push(m); return ''; }, catalog: () => ({ macros: [], scenes }) };
  assert.match(runTool(hub, 'lights_control', { action: 'blackout' }).ok, /Stins/);
  assert.match(runTool(hub, 'lights_control', { action: 'blackout_off' }).ok, /Scenă/);
  assert.deepEqual(ran, [{ type: 'lightScene', id: 'op192-8' }, { type: 'lightScene', id: 'op192-0' }]);
  lights.close();
});

// 🗣 22 Dec 2026: the zones by voice, with the church's DMX setup (public/lights-presets.js betleemDmx) and with the desk
test('🗣 zones by voice: „fundalul la 40”, „barele mai încet” from the scene, „aprinde toate luminile”, „luminile după program”', async () => {
  const { quickRoute } = await import('../src/quick.js');
  const { betleemDmx } = await import('../public/lights-presets.js');
  const q = s => quickRoute(s, { names: {} })?.calls[0];
  assert.deepEqual(q('lumina din fundal la 40%'), { tool: 'lights_control', args: { action: 'zone', zone: 'fundal', level: 40 } });
  assert.deepEqual(q('barele mai încet'), { tool: 'lights_control', args: { action: 'zone', zone: 'bare', step: -1 } });
  assert.deepEqual(q('aprinde proiectoarele'), { tool: 'lights_control', args: { action: 'zone', zone: 'scena', on: true } });
  assert.deepEqual(q('aprinde toate luminile'), { tool: 'lights_control', args: { action: 'zone', zone: 'toate', on: true } });
  assert.deepEqual(q('stinge toate luminile'), { tool: 'lights_control', args: { action: 'blackout' } }, '„stinge toate” stays the Blackout');
  assert.deepEqual(q('luminile după program'), { tool: 'lights_control', args: { action: 'release' } });
  assert.deepEqual(q('stinge scena'), { tool: 'lights_control', args: { action: 'zone', zone: 'scena', on: false } }, '22 Dec: the stage lights (the owner)');
  assert.deepEqual(q('aprinde scena'), { tool: 'lights_control', args: { action: 'zone', zone: 'scena', on: true } });
  assert.deepEqual(q('lumina pe scenă'), { tool: 'lights_control', args: { action: 'zone', zone: 'scena', on: true } }, 'a zone without a verb = light it');
  assert.deepEqual(q('luminile din sală'), { tool: 'lights_control', args: { action: 'zone', zone: 'sala', on: true } });
  assert.deepEqual(q('oprește scena'), { tool: 'screens', args: { action: 'stage_off' } }, 'the stage screen: „oprește / închide scena”, backstage');
  assert.equal(q('fundalul mai luminos').tool, 'set_display', 'the background picture, not the lights');
  // the church's lights: 8 lights, 6 groups, the 33 desk scenes with their notes
  const B = betleemDmx();
  assert.deepEqual([B.fixtures.length, B.groups.length, B.scenes.length], [8, 6, 33]);
  assert.deepEqual(B.scenes.map(x => x.midi.n), Array.from({ length: 33 }, (_, i) => i), 'note n = the desk scene n');
  const lights = createLights({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-zone-')) });
  B.fixtures.forEach(f => assert.ok(lights.handle({ type: 'dmxFixture', fixture: f }, 'leader')?.ok !== false));
  B.groups.forEach(g => lights.handle({ type: 'dmxGroup', group: g }, 'leader')); B.scenes.forEach(sc => lights.handle({ type: 'dmxScene', scene: sc }, 'leader'));
  assert.deepEqual(lights.snapshot().errors, [], 'no address taken twice');
  const hub = { lights, state: () => ({ program: [] }), run: () => '', catalog: () => ({ macros: [], scenes: lights.snapshot().scenes.map(x => ({ id: x.id, name: x.name })) }) };
  lights.handle({ type: 'dmxGo', id: 'dmx-r-pornire' }, 'operator');
  assert.match(runTool(hub, 'lights_control', { action: 'zone', zone: 'fundal', level: 40 }).ok, /Fundalul la 40%/);
  runTool(hub, 'lights_control', { action: 'zone', zone: 'bare', step: -1 });
  assert.deepEqual(lights.snapshot().manual, { 'btg-fundal': 0.4, 'btg-bare': 0.1 }, 'the bars were at 30 % in „Pornire”: one step down = 10 %');
  assert.match(runTool(hub, 'lights_control', { action: 'zone', zone: 'toate', on: true }).ok, /Scenă \+ Sală/);
  assert.deepEqual([lights.snapshot().manual, lights.snapshot().active], [{}, 'dmx-r-ambele'], 'all on = the hand-set zones let go, „Scenă + Sală”');
  runTool(hub, 'lights_control', { action: 'zone', zone: 'sala', on: false });
  assert.match(runTool(hub, 'lights_control', { action: 'release' }).ok, /programul/); assert.deepEqual(lights.snapshot().manual, {});
  lights.close();
  // the desk (no DMX lights): the hall / the stage close and open; % needs the node
  const L2 = createLights({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-zone2-')) }), sent = [];
  const desk = { lights: L2, state: () => ({ program: [] }), run: m => { sent.push(m); return ''; }, catalog: () => ({ macros: [], scenes: [{ id: 'r-sala', name: 'Sală' }, { id: 'r-ambele', name: 'Scenă + Sală' }, { id: 'r-stins', name: 'Stins' }] }) };
  runTool(desk, 'lights_control', { action: 'zone', zone: 'sala', on: false });
  runTool(desk, 'lights_control', { action: 'zone', zone: 'toate', on: true });
  assert.deepEqual(sent, [{ type: 'lightsLock', hall: true }, { type: 'lightsLock', stage: false, hall: false }, { type: 'lightScene', id: 'r-ambele' }]);
  assert.match(runTool(desk, 'lights_control', { action: 'zone', zone: 'fundal', level: 40 }).error, /nodul DMX/);
  L2.close();
});

test('💡 lights_link on ONE slide: by number (1 = the first) or by its words; "" takes it off; a slide that does not exist is refused', () => {
  const { lights } = setup(), sent = [];
  const program = [{ position: 1, title: 'Lumina lumii', kind: 'song' }];
  const hub = { lights, state: () => ({ program }), run: m => { sent.push(m); return ''; }, slidesOf: () => ['Verse 1 Ai venit în lume', 'Chorus Tu ești lumina lumii', 'Bridge Strălucește'],
    catalog: () => ({ macros: [], scenes: [{ id: 'r-turcoaz-scena', name: 'Turcoaz + scenă' }, { id: 'r-auriu', name: 'Auriu (doar culoare)' }] }) };
  assert.match(runTool(hub, 'lights_link', { position: 1, slides: { 3: 'Turcoaz' } }).ok, /slide-ul 3 → Turcoaz \+ scenă/);
  runTool(hub, 'lights_link', { position: 1, slides: { 'tu esti lumina': 'auriu' } });
  runTool(hub, 'lights_link', { position: 1, slides: { 3: '' } });
  assert.deepEqual(sent, [{ type: 'linkLight', item: 0, slide: 2, id: 'r-turcoaz-scena' }, { type: 'linkLight', item: 0, slide: 1, id: 'r-auriu' }, { type: 'linkLight', item: 0, slide: 2, id: '' }]);
  assert.match(runTool(hub, 'lights_link', { position: 1, slides: { 9: 'Turcoaz' } }).error, /are 3 slide-uri; nu există slide-ul 9/);
  assert.match(runTool(hub, 'lights_link', { position: 1, slides: { 'nu e cantat': 'Turcoaz' } }).error, /Nu găsesc „nu e cantat”/);
  lights.close();
});
