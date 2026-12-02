import test from 'node:test';
import assert from 'node:assert/strict';
import { CLICK_SOUNDS, clickSample, clickSamples, clickSoundName } from '../public/click-sounds.js';
import { StemCore } from '../public/stem-worklet.js';

const SR = 48000;
const peak = x => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

test('every click sound is generated: finite, short, accent louder than the other beats, no step at the end', () => {
  assert.ok(Object.keys(CLICK_SOUNDS).length >= 6);
  for (const id of Object.keys(CLICK_SOUNDS)) {
    const { a, b } = clickSamples(id, SR);
    for (const x of [a, b]) {
      assert.ok(x.length > SR * 0.03 && x.length <= SR * 0.8, id + ' length ' + x.length);
      assert.ok(x.every(Number.isFinite), id + ' finite');
      assert.ok(Math.abs(x.at(-1)) < 1e-3, id + ' fades to zero');
    }
    assert.ok(Math.abs(peak(a) - 0.5) < 1e-6 && Math.abs(peak(b) - 0.32) < 1e-6, id + ' levels 0.5 / 0.32');
    assert.ok(a.slice(0, Math.round(SR * 0.003)).some(v => Math.abs(v) > 0.05), id + ' starts on the beat (audible in the first 3 ms)');
  }
});

test('the sounds are the same every time (seeded noise), unknown names fall back to Clasic', () => {
  assert.deepEqual(clickSample('shaker', true, SR), clickSample('shaker', true, SR));
  assert.equal(clickSoundName('nu-exista'), 'clasic');
  assert.deepEqual(clickSample('nu-exista', true, SR), clickSample('clasic', true, SR));
  assert.notDeepEqual(clickSample('clopotei', true, SR), clickSample('clopotei', false, SR), 'the 1 sounds different');
});

test('the engine plays the chosen sound on the beat frame, accent on 1', () => {
  const { a, b } = clickSamples('lemn', SR);
  const k = new StemCore(SR); k.load([[new Float32Array(SR * 10)]]); k.playing = true;
  k.setClick({ on: true, off: SR * 0.5, spf: SR * 0.5, beats: 4, a, b });
  const out = [], n = 128, total = SR * 2.2;
  const o = new Float32Array(total);
  for (let i = 0; i < total; i += n) { const outs = [[new Float32Array(n), new Float32Array(n)], [new Float32Array(n), new Float32Array(n)]]; k.render(outs, n); o.set(outs[1][0].subarray(0, Math.min(n, total - i)), i); }
  out.push(o);
  for (let i = 0; i < 200; i++) assert.equal(o[SR * 0.5 + i], a[i], 'accent sample ' + i + ' at bar 1');
  for (let i = 0; i < 200; i++) assert.equal(o[SR * 1 + i], b[i], 'beat 2 sample ' + i);
  assert.ok(o.slice(0, SR * 0.5).every(v => v === 0), 'silent before bar 1');
});
