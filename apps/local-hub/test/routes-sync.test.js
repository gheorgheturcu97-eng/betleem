// 🎛 R4b: the routing per sound card as a church document (src/routesync.js), synced with the look (R2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanRoutes, putRoute, shareable } from '../src/routesync.js';
import { mergeDoc } from '../src/reverb-sync.js';
import { defaultPreset } from '../public/audio-routes.js';

const scarlett = () => ({ ...defaultPreset(18), tracks: { click: 'inear' } });

test('the default output never goes to the church; a named card does', () => {
  const r = {};
  assert.equal(shareable('implicit'), false);
  assert.equal(putRoute(r, 'implicit', defaultPreset(2)), false);
  assert.equal(putRoute(r, 'scarlett 18i20', scarlett()), true);
  assert.deepEqual(Object.keys(r), ['scarlett 18i20']);
  assert.equal(putRoute(r, 'scarlett 18i20', scarlett()), false, 'the same preset again = nothing to save');
});

test('bad data is cleaned, never breaks the sound', () => {
  const r = cleanRoutes({ implicit: {}, 'scarlett 18i20': { sala: 'rm -rf', inear: 's3', inearVol: 9, groups: { cue: 'nope', voci: 'sala' }, tracks: { Click: 'inear', Bas: 'x' } }, x: null });
  assert.deepEqual(Object.keys(r), ['scarlett 18i20', 'x']);
  assert.deepEqual(r['scarlett 18i20'], { sala: 'main', inear: 's3', inearVol: 1.5, groups: { voci: 'sala' }, tracks: { click: 'inear' } });
  assert.deepEqual(cleanRoutes([1, 2]), {});
  const many = {}; for (let i = 0; i < 40; i++) many['placa ' + i] = defaultPreset(2);
  assert.equal(Object.keys(cleanRoutes(many)).length, 30);
});

test('two computers change the routing: each card and each track keeps its own change', () => {
  const base = { audioRoutes: { 'scarlett 18i20': scarlett() } };
  const laptop = structuredClone(base); laptop.audioRoutes['scarlett 18i20'].tracks.bas = 'sala';            // at home: Bas only in the hall
  laptop.audioRoutes['macbook pro speakers'] = defaultPreset(2);                                              // and the laptop's own card
  const macmini = structuredClone(base); macmini.audioRoutes['scarlett 18i20'].inearVol = 0.8;                // at church: in-ear quieter
  const agreed = mergeDoc(laptop, base, macmini);
  assert.deepEqual(agreed.audioRoutes['scarlett 18i20'], { ...scarlett(), inearVol: 0.8, tracks: { click: 'inear', bas: 'sala' } });
  assert.ok(agreed.audioRoutes['macbook pro speakers'], 'the other card is kept as the church\'s, applied only where it is');
});

test('a track set back to its group (deleted here) stays deleted after the merge', () => {
  const base = { audioRoutes: { 'scarlett 18i20': { ...scarlett(), tracks: { click: 'inear', bas: 'sala' } } } };
  const here = structuredClone(base); delete here.audioRoutes['scarlett 18i20'].tracks.bas;
  assert.deepEqual(mergeDoc(here, base, base).audioRoutes['scarlett 18i20'].tracks, { click: 'inear' });
});
