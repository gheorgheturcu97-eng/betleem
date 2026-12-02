// MD&TRACK etapa 10 (2026-12-02): voice commands from a fixed list, with the church's own words; no AI decides.
import test from 'node:test';
import assert from 'node:assert/strict';
import { voiceCommand, parseAliases } from '../public/voice-cmds.js';

const cmd = (t, o) => voiceCommand(t, o).cmd;
test('the usual commands, in Romanian and English', () => {
  assert.deepEqual(cmd('Refrenul'), { do: 'section', kind: 'refren', n: null });
  assert.deepEqual(cmd('Chorus'), { do: 'section', kind: 'refren', n: null });
  assert.deepEqual(cmd('strofa doi'), { do: 'section', kind: 'strofa', n: 2 });
  assert.deepEqual(cmd('verse 3'), { do: 'section', kind: 'strofa', n: 3 });
  assert.deepEqual(cmd('puntea'), { do: 'section', kind: 'bridge', n: null });
  assert.deepEqual(cmd('buclă pe refren'), { do: 'loop', kind: 'refren', n: null });
  assert.deepEqual(cmd('oprește bucla'), { do: 'loopOff' });
  assert.deepEqual(cmd('pornește'), { do: 'play' }); assert.deepEqual(cmd('stop'), { do: 'pause' });
  assert.deepEqual(cmd('tobele mai încet'), { do: 'track', name: 'tob', gain: -3 });
  assert.deepEqual(cmd('mut la bas'), { do: 'track', name: 'bas', muted: true });
  assert.deepEqual(cmd('tempo 72'), { do: 'bpm', value: 72 });
  assert.deepEqual(cmd('tonul în sol'), { do: 'key', value: 'G' });
  assert.deepEqual(cmd('oprește metronomul'), { do: 'metronome', on: false });
});

test('the church\'s own words: aliases and section names of their own', () => {
  const aliases = parseAliases('Refren = Cor, Cântarea mare; Final = Coda; Gloria = Aleluia');
  assert.deepEqual(cmd('corul', { aliases }), undefined, 'a whole-word alias: „cor”, not „corul”');
  assert.deepEqual(cmd('cor', { aliases }), { do: 'section', kind: 'refren', n: null });
  assert.deepEqual(cmd('cântarea mare', { aliases }), { do: 'section', kind: 'refren', n: null });
  assert.deepEqual(cmd('coda', { aliases }), { do: 'section', kind: 'final', n: null });
  assert.deepEqual(cmd('aleluia', { aliases }), { do: 'section', label: 'Gloria' });
  assert.deepEqual(cmd('la Gloria', { labels: ['Strofa 1', 'Gloria', 'Refren'] }), { do: 'section', label: 'Gloria' }, 'a label of the song, as written');
});

test('the always-on mic: wake word, short phrases, only safe commands; nothing else runs', () => {
  const md = { needWake: true, allowAll: false, wake: 'Reverb' };
  assert.deepEqual(cmd('Reverb, refrenul', md), { do: 'section', kind: 'refren', n: null });
  assert.deepEqual(cmd('hei reverb stop', md), { do: 'pause' });
  assert.match(voiceCommand('refrenul', md).ignored, /fără cuvântul/);
  assert.match(voiceCommand('Reverb vreau să cântăm refrenul de două ori după strofa a doua', md).ignored, /frază lungă/);
  assert.match(voiceCommand('Reverb tempo 80', md).ignored, /apasă 🎙/, 'changing the song needs the button');
  assert.match(voiceCommand('Reverb ce frumos e afară', md).ignored, /nu e o comandă/);
  assert.equal(voiceCommand('Reverb', md).ignored, 'doar cuvântul de pornire');
});

test('what the screen says it understood', () => {
  assert.equal(voiceCommand('strofa doi').say, '→ Strofa 2 (la măsura următoare)');
  assert.equal(voiceCommand('buclă').say, '🔁 buclă');
});
