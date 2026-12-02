// Etapa 2 (2026-12-02): stems kept as 16-bit in the engine, mono files stored once, waveform peaks from the same decode.
import test from 'node:test';
import assert from 'node:assert/strict';
import { StemCore } from '../public/stem-worklet.js';
import { stemData } from '../public/music.js';

const SR = 48000;
const sine = (n, f, a = 0.5) => Float32Array.from({ length: n }, (_, i) => a * Math.sin(2 * Math.PI * f * i / SR));
function play(core, frames) {
  const out = new Float32Array(frames), n = 128;
  for (let i = 0; i < frames; i += n) { const o = [[new Float32Array(n), new Float32Array(n)]]; core.render(o, n); out.set(o[0][0].subarray(0, Math.min(n, frames - i)), i); }
  return out;
}

test('stemData: 16-bit, half the memory, a stereo file with equal sides is stored once, peaks every 20 ms', () => {
  const l = sine(SR * 2, 440), r = sine(SR * 2, 660);
  const st = stemData([l, r], SR);
  assert.equal(st.chans.length, 2); assert.ok(st.chans[0] instanceof Int16Array);
  assert.equal(st.chans[0].byteLength * 2, l.byteLength, 'half the bytes');
  assert.equal(stemData([l, l.slice()], SR).chans.length, 1, 'same left and right → one channel');
  assert.equal(st.peaks.length, 900); assert.ok(Math.abs(Math.max(...st.peaks) - 0.5) < 0.01);
  assert.equal(st.dur, 2);
  const clip = stemData([Float32Array.from([2, -2, 0.5])], SR).chans[0];
  assert.deepEqual([...clip], [32767, -32768, 16384], 'clipped, not wrapped');
});

test('the engine plays 16-bit stems like the float ones (within 16-bit rounding), also at another tempo', () => {
  for (const speed of [1, 1.15]) {
    const f = sine(SR * 3, 220), q = stemData([f], SR).chans;
    const a = new StemCore(SR); a.load([[f]]); a.speed = speed; a.playing = true;
    const b = new StemCore(SR); b.load([q]); b.speed = speed; b.playing = true;
    const x = play(a, SR), y = play(b, SR);
    let worst = 0; for (let i = 0; i < x.length; i++) worst = Math.max(worst, Math.abs(x[i] - y[i]));
    assert.ok(worst < 1e-3, `speed ${speed}: biggest difference ${worst}`);
    assert.ok(Math.max(...y.map(Math.abs)) > 0.4, 'sound comes out');
  }
});
