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
  const hub = { lights, state: () => ({ program }), run: m => { if (m.type === 'linkLight') links.push(m); return ''; } };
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
