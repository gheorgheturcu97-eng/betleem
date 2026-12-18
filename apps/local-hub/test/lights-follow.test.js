import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { followCue, sectionScene } from '../src/lights/follow.js';
import { createLights } from '../src/lights/index.js';

function fakeTime() {
  let t = 1000; const q = [];
  return { now: () => t, timers: { setTimeout: (fn, ms) => { const h = { fn, at: t + ms }; q.push(h); return h; }, clearTimeout: h => { const i = q.indexOf(h); if (i >= 0) q.splice(i, 1); } },
    go(ms) { const end = t + ms; for (;;) { q.sort((a, b) => a.at - b.at); const h = q[0]; if (!h || h.at > end) break; q.shift(); t = h.at; h.fn(); } t = end; } };
}
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-follow-'));

test('🤖 sections: exact label, then the same name without its number (repeated sections reuse the scene)', () => {
  const map = { 'Verse 1': 'v', Chorus: 'c', Bridge: '' };
  assert.equal(sectionScene(map, 'Chorus'), 'c');
  assert.equal(sectionScene(map, 'Chorus 2'), 'c');
  assert.equal(sectionScene(map, 'Verse 3'), 'v');
  assert.equal(sectionScene(map, 'Bridge'), '');
  assert.equal(sectionScene(map, 'Outro'), '');
  assert.equal(sectionScene(null, 'Chorus'), '');
});

test('🤖 the cue: a moment\'s scene when it starts, a section\'s scene when it comes, nothing twice', () => {
  const mem = { key: '', item: '' };
  const song = { id: 's1', light: 'intro', lights: { Chorus: 'ch', 'Verse 1': 've' } };
  assert.equal(followCue(mem, { ...song, slide: 0, label: '' }), 'intro', 'the moment starts');
  assert.equal(followCue(mem, { ...song, slide: 0, label: '' }), '', 'same place: nothing');
  assert.equal(followCue(mem, { ...song, slide: 1, label: 'Verse 1' }), 've');
  assert.equal(followCue(mem, { ...song, slide: 2, label: 'Verse 1' }), '', 'next slide of the same verse: nothing');
  assert.equal(followCue(mem, { ...song, slide: 3, label: 'Chorus' }), 'ch');
  assert.equal(followCue(mem, { ...song, slide: 4, label: 'Verse 2' }), 've', 'Verse 2 reuses Verse 1');
  assert.equal(followCue(mem, { ...song, slide: 5, label: 'Chorus' }), 'ch', 'the chorus again');
  assert.equal(followCue(mem, { ...song, slide: 6, label: 'Tag' }), '', 'a section with no link keeps the look');
  assert.equal(followCue(mem, { id: 'p', light: 'pred', lights: null, slide: 3, label: '' }), 'pred', 'another moment, even mid-way');
  assert.equal(followCue(mem, { id: '', slide: 0, label: '' }), '', 'nothing on screen');
});

test('🤖 hub: the program leads the lights; a hand scene lets go at the next cue; „Automat oprit” holds; restart keeps it', () => {
  const dir = tmp(), ft = fakeTime();
  let L = createLights({ dataDir: dir, timers: ft.timers, now: ft.now });
  L.handle({ type: 'dmxFixture', fixture: { id: 'a', name: 'A', profile: 'generic-dimmer', universe: 1, address: 1 } }, 'leader');
  L.handle({ type: 'dmxScene', scene: { id: 'cald', name: 'Cald', fadeIn: 2, fadeOut: 2, items: [{ fixture: 'a', intensity: 0.4 }] } }, 'operator');
  L.handle({ type: 'dmxScene', scene: { id: 'plin', name: 'Plin', fadeIn: 0, fadeOut: 0, items: [{ fixture: 'a', intensity: 1 }] } }, 'operator');
  L.handle({ type: 'dmxScene', scene: { id: 'mana', name: 'De mână', fadeIn: 0, fadeOut: 0, items: [{ fixture: 'a', intensity: 0.1 }] } }, 'operator');
  const song = { id: 'm1', light: 'cald', lights: { Chorus: 'plin' } };
  assert.equal(L.follow({ id: '', slide: 0, label: '' }), false, 'the first look after a start only remembers');
  assert.equal(L.follow({ ...song, slide: 0, label: 'Verse 1' }), true);
  ft.go(1000); assert.equal(L.engine.frame().get(1)[0], 51, 'fades in with the scene\'s own time');
  ft.go(1000); assert.equal(L.engine.frame().get(1)[0], 102);
  assert.equal(L.snapshot().autoScene, 'cald');
  L.handle({ type: 'dmxGo', id: 'mana' }, 'operator'); assert.equal(L.engine.frame().get(1)[0], 26, 'pressed by hand: over the automatic one');
  assert.equal(L.follow({ ...song, slide: 1, label: 'Verse 1' }), false, 'same section: the hand scene stays');
  assert.equal(L.follow({ ...song, slide: 2, label: 'Chorus' }), true);
  assert.equal(L.engine.frame().get(1)[0], 255, 'the chorus takes over and the hand scene lets go');
  assert.equal(L.snapshot().active, '');
  assert.equal(L.follow({ id: 'x', light: 'midi-scene-id', slide: 0, label: '' }), false, 'a MIDI scene link is not ours');
  L.handle({ type: 'dmxAuto', on: false }, 'operator');
  assert.equal(L.follow({ ...song, id: 'm2', slide: 0, label: '' }), false, 'automat oprit: nothing changes by itself');
  assert.equal(L.engine.frame().get(1)[0], 255);
  ft.go(500); L.close();
  L = createLights({ dataDir: dir, timers: ft.timers, now: ft.now });
  L.handle({ type: 'dmxAuto', on: true }, 'operator');
  assert.equal(L.follow({ ...song, id: 'm2', slide: 0, label: '' }), false, 'after a restart the first look does not move the lights');
  L.handle({ type: 'dmxAuto', on: false }, 'operator');
  assert.deepEqual([L.snapshot().autoOn, L.snapshot().autoScene], [false, 'plin']);
  assert.equal(L.engine.frame().get(1)[0], 255, 'after a restart the lights come back where they were');
  L.handle({ type: 'dmxSceneDelete', id: 'plin' }, 'operator'); assert.equal(L.snapshot().autoScene, '');
  L.close();
});

test('💡 a scene on a slide: it comes when that slide comes, before the section and the moment; back on that slide again', () => {
  const mem = { key: '', item: '' };
  const it = { id: 'm', light: 'mom', lights: { Chorus: 'ch' }, slideLights: { 3: 'sl3' } };
  const cue = (slide, label) => ({ id: it.id, slide, label, light: it.light, lights: it.lights, slideLight: it.slideLights[slide] || '' });
  assert.equal(followCue(mem, cue(0, 'Verse 1')), 'mom');
  assert.equal(followCue(mem, cue(2, 'Chorus')), 'ch');
  assert.equal(followCue(mem, cue(3, 'Chorus')), 'sl3', 'the slide wins inside the chorus');
  assert.equal(followCue(mem, cue(3, 'Chorus')), '', 'same slide again: nothing');
  assert.equal(followCue(mem, cue(4, 'Chorus')), 'ch', 'next slide of the same chorus: back to the chorus light (18 Dec 2026, the owner)');
  assert.equal(followCue(mem, cue(3, 'Chorus')), 'sl3', 'back on the slide: its scene again');
});

test('💡 Planificare keeps the light of a moment and of its slides (editing the program does not lose them)', async () => {
  const { cleanItems } = await import('../src/plan.js');
  const [a] = cleanItems([{ id: 'x', kind: 'other', title: 'Monolog', light: 'sc-E', slideLights: { 0: 'sc-E', 4: 'sc-H', bad: 'z', 5: '' } }]);
  assert.equal(a.light, 'sc-E');
  assert.deepEqual(a.slideLights, { 0: 'sc-E', 4: 'sc-H' });
  assert.equal(cleanItems([{ kind: 'other', title: 'x' }])[0].slideLights, undefined);
});

test('💡 the scene of the last slide (lightOut) is kept by Planificare and fires on the last slide only', async () => {
  const { cleanItems } = await import('../src/plan.js');
  assert.equal(cleanItems([{ id: 'y', kind: 'other', title: 'Poezie', lightOut: 'op192-15' }])[0].lightOut, 'op192-15');
  const fs = await import('node:fs'), src = fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8'), ctl = fs.readFileSync(new URL('../public/control.html', import.meta.url), 'utf8');
  assert.match(src, /live\.slide === slidesFor\(live\.item\)\.length - 1 \? it\.lightOut/);
  assert.match(ctl, /L\.slide === L\.slides\.length - 1/); assert.match(ctl, /function lightOutAsk/);
});

test('🎨 the background colour never overrides a moment that has its own lights (10 Dec 2026)', async () => {
  const fs = await import('node:fs'), ctl = fs.readFileSync(new URL('../public/control.html', import.meta.url), 'utf8');
  assert.match(ctl, /const own = !!\(it && \(it\.light \|\| it\.lightOut/); assert.match(ctl, /if \(!own\) ltFromBg\(LT\.lastBg\)/);
});

test('💡 the program lights: all · only the colours (rehearsal) · off; the quick buttons in the top bar (10 Dec 2026)', async () => {
  const fs = await import('node:fs'), ctl = fs.readFileSync(new URL('../public/control.html', import.meta.url), 'utf8'), src = fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8');
  assert.match(src, /case 'lightsAuto':/); assert.match(src, /auto: true \}; broadcast\(\);/);
  assert.match(ctl, /const lxAllowed = z =>/); assert.match(ctl, /!lxAllowed\(z0\)\) return;/); assert.match(ctl, /id="lxStage"/); assert.match(ctl, /if \(!enter && id === LT\.want\) return;/); assert.match(ctl, /\+k <= L\.slide && \+k > b/);   // every slide of a song carries its light (11 Dec 2026) assert.match(ctl, /id="lxHall"/); assert.match(ctl, /id="lxProg"/);   // 11 Dec 2026: three switches
});

test('💡 the moment\'s scene goes when you enter the moment on any slide, not only on slide 1 (11 Dec 2026)', async () => {
  const fs = await import('node:fs'), ctl = fs.readFileSync(new URL('../public/control.html', import.meta.url), 'utf8');
  assert.match(ctl, /const enter = L\.item !== LT\.itemSeen; LT\.itemSeen = L\.item;/); assert.match(ctl, /want \|\|= it\.light \|\| '';/);   // 11 Dec 2026: the scene the slide wants (any slide), sent on entering
});
