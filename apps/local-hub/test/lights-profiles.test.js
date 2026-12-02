import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseQxf, parseOfl, importProfile } from '../src/lights/import.js';
import { validateProfile, cleanProfile } from '../src/lights/fixtures.js';
import { cleanScene, sceneValues } from '../src/lights/scenes.js';
import { createLights } from '../src/lights/index.js';

// a small QLC+ profile in the old form (<Group> + <Colour>) and the new one (Preset="…"), like the files QLC+ writes
const QXF = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE FixtureDefinition>
<FixtureDefinition xmlns="http://www.qlcplus.org/FixtureDefinition">
 <Creator><Name>Q Light Controller Plus</Name></Creator>
 <Manufacturer>Eurolite</Manufacturer>
 <Model>LED PAR-56 RGBW &amp; Strobe</Model>
 <Type>Color Changer</Type>
 <Channel Name="Dimmer" Preset="IntensityMasterDimmer"/>
 <Channel Name="Red"><Group Byte="0">Intensity</Group><Colour>Red</Colour><Capability Min="0" Max="255">Red</Capability></Channel>
 <Channel Name="Green" Preset="IntensityGreen"/>
 <Channel Name="Blue" Preset="IntensityBlue"/>
 <Channel Name="White" Preset="IntensityWhite"/>
 <Channel Name="Strobe"><Group Byte="0">Shutter</Group>
  <Capability Min="0" Max="9">Deschis</Capability><Capability Min="10" Max="255">Strobe lent → rapid</Capability></Channel>
 <Channel Name="Pan"><Group Byte="0">Pan</Group></Channel>
 <Channel Name="Pan fine"><Group Byte="1">Pan</Group></Channel>
 <Channel Name="Mistery"><Group Byte="0">Nothing</Group></Channel>
 <Mode Name="4 Channel"><Channel Number="1">Green</Channel><Channel Number="0">Red</Channel><Channel Number="2">Blue</Channel><Channel Number="3">White</Channel></Mode>
 <Mode Name="9 Channel"><Channel Number="0">Dimmer</Channel><Channel Number="1">Red</Channel><Channel Number="2">Green</Channel><Channel Number="3">Blue</Channel>
  <Channel Number="4">White</Channel><Channel Number="5">Strobe</Channel><Channel Number="6">Pan</Channel><Channel Number="7">Pan fine</Channel><Channel Number="8">Mistery</Channel></Mode>
</FixtureDefinition>`;

const OFL = {
  $schema: 'https://raw.githubusercontent.com/OpenLightingProject/open-fixture-library/master/schemas/fixture.json',
  name: 'Spot 60', categories: ['Moving Head'],
  wheels: { 'Gobo Wheel': { slots: [{ type: 'Open' }, { type: 'Gobo' }] } },
  availableChannels: {
    Pan: { fineChannelAliases: ['Pan fine'], capability: { type: 'Pan', angleStart: '0deg', angleEnd: '540deg' } },
    Tilt: { fineChannelAliases: ['Tilt fine'], capability: { type: 'Tilt', angleStart: '0deg', angleEnd: '270deg' } },
    Dimmer: { capability: { type: 'Intensity' } },
    Shutter: { defaultValue: 255, capabilities: [
      { dmxRange: [0, 7], type: 'ShutterStrobe', shutterEffect: 'Closed' }, { dmxRange: [8, 249], type: 'ShutterStrobe', shutterEffect: 'Strobe' },
      { dmxRange: [250, 255], type: 'ShutterStrobe', shutterEffect: 'Open' }] },
    'Gobo Wheel': { capabilities: [{ dmxRange: [0, 9], type: 'WheelSlot', slotNumber: 1 }, { dmxRange: [10, 19], type: 'WheelSlot', slotNumber: 2, comment: 'Stea' }] },
    'Laser Show': { capability: { type: 'SomethingNew' } },
  },
  modes: [{ name: '10-channel', channels: ['Pan', 'Pan fine', 'Tilt', 'Tilt fine', 'Dimmer', 'Shutter', 'Gobo Wheel', null, 'Laser Show', 'Pan'] }],
};

test('📥 QLC+ .qxf: modes in channel order, presets and old groups, fine bytes, named ranges, unknown → „altceva”', () => {
  const { profile: p, warnings } = parseQxf(QXF);
  assert.equal(p.manufacturer, 'Eurolite'); assert.equal(p.model, 'LED PAR-56 RGBW & Strobe');
  assert.equal(p.id, 'qxf-eurolite-led-par-56-rgbw-strobe');
  assert.deepEqual(p.modes[0].channels.map(c => c.attr), ['red', 'green', 'blue', 'white'], 'sorted by Number');
  const m9 = p.modes[1].channels;
  assert.deepEqual(m9.map(c => c.attr + (c.fine ? '+' : '')), ['intensity', 'red', 'green', 'blue', 'white', 'shutter', 'pan', 'pan+', 'generic']);
  assert.deepEqual(m9[5].ranges, [{ from: 0, to: 9, label: 'Deschis' }, { from: 10, to: 255, label: 'Strobe lent → rapid' }]);
  assert.ok(warnings.some(w => w.includes('Mistery')));
  assert.deepEqual(validateProfile(cleanProfile(p)), [], 'the result passes the same check as any profile');
  assert.throws(() => parseQxf('<html></html>'), /QLC\+/);
});

test('📥 Open Fixture Library .json: fine aliases, shutter / gobo ranges, default value, empty and unknown channels, repeats', () => {
  const { profile: p, warnings } = parseOfl(JSON.stringify(OFL), 'Generic');
  const ch = p.modes[0].channels;
  assert.deepEqual(ch.map(c => c.attr + (c.fine ? '+' : '')), ['pan', 'pan+', 'tilt', 'tilt+', 'intensity', 'shutter', 'gobo', 'generic', 'generic', 'generic']);
  assert.equal(ch[5].default, 255);
  assert.deepEqual(ch[5].ranges.map(r => r.label), ['Closed', 'Strobe', 'Open']);
  assert.equal(ch[6].ranges[1].label, 'Stea');
  assert.ok(warnings.some(w => w.includes('(gol)')), 'an empty slot (null) is said');
  assert.ok(warnings.some(w => w.includes('Laser Show')), 'an unknown capability is said');
  assert.ok(warnings.some(w => w.includes('repetă')), 'Pan twice: the second becomes generic');
  assert.deepEqual(validateProfile(cleanProfile(p)), []);
  assert.equal(importProfile('spot.json', JSON.stringify(OFL)).profile.model, 'Spot 60');
  assert.equal(importProfile('par.qxf', QXF).profile.manufacturer, 'Eurolite');
  assert.throws(() => parseOfl('{"name":"x"}'), /Open Fixture Library/);
});

test('🎯 scenes: a position for moving heads and named DMX values (gobo, shutter) reach only lights that have them', () => {
  const sc = cleanScene({ items: [{ group: 'g', intensity: 1, pos: { pan: 2, tilt: 0.25 }, set: { gobo: 300, shutter: 8, laser: 5, pan: 3 } }] });
  assert.deepEqual(sc.items[0].pos, { pan: 1, tilt: 0.25 });
  assert.deepEqual(sc.items[0].set, { gobo: 255, shutter: 8 }, 'unknown and pan/tilt keys are dropped');
  const v = sceneValues(sc, [{ id: 'g', fixtures: ['mh', 'par'] }], id => id === 'mh' ? new Set(['intensity', 'pan', 'tilt', 'gobo', 'shutter']) : new Set(['intensity', 'red']));
  assert.deepEqual(v.mh, { intensity: 1, pan: 1, tilt: 0.25, gobo: 1, shutter: 8 / 255 });
  assert.deepEqual(v.par, { intensity: 1 });
});

test('📥 hub: import shows before saving; profiles are checked; generic ones are copied, not changed; a used one is not deleted', () => {
  const L = createLights({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-prof-')) });
  assert.equal(L.handle({ type: 'dmxImport', name: 'a.qxf', text: QXF }, 'operator').ok, false, 'leaders only');
  const imp = L.handle({ type: 'dmxImport', name: 'a.qxf', text: QXF }, 'leader');
  assert.equal(imp.type, 'dmxImported'); assert.deepEqual(imp.errors, []); assert.equal(L.snapshot().custom.length, 0, 'not saved yet');
  assert.equal(L.handle({ type: 'dmxImport', name: 'x.json', text: 'nu e json' }, 'leader').ok, false);
  const bad = L.handle({ type: 'dmxProfile', profile: { id: 'x', model: 'X', modes: [{ name: 'm', channels: [{ attr: 'laser' }] }] } }, 'leader');
  assert.equal(bad.ok, false); assert.ok(bad.errors.length);
  assert.equal(L.handle({ type: 'dmxProfile', profile: { id: 'generic-rgb', model: 'X', modes: [{ name: 'm', channels: [{ attr: 'red' }] }] } }, 'leader').ok, false);
  const r = L.handle({ type: 'dmxProfile', profile: imp.profile }, 'leader'); assert.equal(r.ok, true);
  assert.equal(L.snapshot().profiles.find(p => p.id === r.id).custom, true);
  L.handle({ type: 'dmxFixture', fixture: { id: 'p1', name: 'PAR', profile: r.id, mode: '9 Channel', universe: 1, address: 1 } }, 'leader');
  assert.equal(L.snapshot().fixtures[0].channels, 9);
  assert.equal(L.handle({ type: 'dmxProfileDelete', id: r.id }, 'leader').ok, false, 'used by a light');
  const c = L.handle({ type: 'dmxProfileCopy', id: 'generic-moving' }, 'leader');
  assert.match(L.snapshot().custom.find(p => p.id === c.id).model, /\(copie\)/);
  L.handle({ type: 'dmxProfileDelete', id: c.id }, 'leader'); assert.equal(L.snapshot().custom.length, 1);
  L.handle({ type: 'dmxPosition', position: { name: 'Pupitru', pan: 0.3, tilt: 0.6 } }, 'operator');
  assert.deepEqual(L.snapshot().positions.map(p => [p.name, p.pan, p.tilt]), [['Pupitru', 0.3, 0.6]]);
  L.close();
});
