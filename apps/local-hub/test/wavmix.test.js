// 🎧 Repetițiile mele, pachetul 2: WAV tracks summed into one (Trupa / Mix): formats read, levels and pan, no clipping,
// a quiet mix not made louder, different lengths, different sample rates refused.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { wavInfo, mixWavs } from '../src/wavmix.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wavmix-'));
/** a WAV with the given samples (-1..1), interleaved; bits 16 / 24 / 32 (int) or 'float' */
function wav(name, samples, { channels = 1, rate = 44100, bits = 16 } = {}) {
  const float = bits === 'float', b = float ? 32 : bits, bps = b / 8, data = Buffer.alloc(samples.length * bps);
  samples.forEach((v, i) => {
    if (float) data.writeFloatLE(v, i * 4);
    else if (b === 16) data.writeInt16LE(Math.round(v * 32767), i * 2);
    else if (b === 24) data.writeIntLE(Math.round(v * 8388607), i * 3, 3);
    else data.writeInt32LE(Math.round(v * 2147483647), i * 4);
  });
  const h = Buffer.alloc(44);
  h.write('RIFF', 0, 'ascii'); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8, 'ascii');
  h.write('fmt ', 12, 'ascii'); h.writeUInt32LE(16, 16); h.writeUInt16LE(float ? 3 : 1, 20); h.writeUInt16LE(channels, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * channels * bps, 28); h.writeUInt16LE(channels * bps, 32); h.writeUInt16LE(b, 34);
  h.write('data', 36, 'ascii'); h.writeUInt32LE(data.length, 40);
  const f = path.join(dir, name); fs.writeFileSync(f, Buffer.concat([h, data])); return f;
}
const read = f => { const b = fs.readFileSync(f), out = []; for (let i = 44; i < b.length; i += 4) out.push(b.readFloatLE(i)); return out; };
const near = (a, b, e = 0.001) => Math.abs(a - b) < e;

test('wavInfo: 16, 24, 32-bit and float, mono and stereo; not a WAV → null', () => {
  assert.deepEqual(wavInfo(fs, wav('a16.wav', [0, 0.5])), { rate: 44100, channels: 1, bits: 16, float: false, dataOffset: 44, frames: 2 });
  assert.equal(wavInfo(fs, wav('a24.wav', [0, 0.5, 0.1, 0.2], { channels: 2, bits: 24 })).frames, 2);
  assert.equal(wavInfo(fs, wav('af.wav', [0.1], { bits: 'float' })).float, true);
  const bad = path.join(dir, 'x.wav'); fs.writeFileSync(bad, 'not a wav at all, just text that is long enough to read');
  assert.equal(wavInfo(fs, bad), null);
});

test('mixWavs: two quiet tracks summed as they are (gain 1), mono to both sides, the shorter one ends in silence', async () => {
  const a = wav('q1.wav', [0.1, 0.2, 0.3]), b = wav('q2.wav', [0.1, 0.1, 0.1, 0.1, 0.1], { bits: 24 });
  const out = path.join(dir, 'q.wav'), r = await mixWavs(fs, [{ file: a }, { file: b }], out);
  assert.equal(r.gain, 1);
  const s = read(out);                       // stereo float: L R L R …
  assert.equal(s.length, 10);
  assert.ok(near(s[0], 0.2) && near(s[1], 0.2) && near(s[4], 0.4) && near(s[8], 0.1) && near(s[9], 0.1));
});

test('mixWavs: loud tracks are brought under full scale (no clipping); vol and pan from MD&TRACK are kept', async () => {
  const a = wav('l1.wav', [0.9, -0.9], { bits: 'float' }), b = wav('l2.wav', [0.9, -0.9], { bits: 32 });
  const out = path.join(dir, 'l.wav'), r = await mixWavs(fs, [{ file: a }, { file: b }], out);
  assert.ok(r.gain < 0.6 && near(r.peak, 1.8, 0.01));
  assert.ok(Math.max(...read(out).map(Math.abs)) <= 0.98 + 1e-6);
  const p = path.join(dir, 'p.wav'); await mixWavs(fs, [{ file: wav('pp.wav', [0.5]), vol: 0.5, pan: -1 }], p);
  const s = read(p); assert.ok(near(s[0], 0.25) && near(s[1], 0));
});

test('mixWavs: different sample rates or a file that is not a WAV → a clear refusal', async () => {
  const a = wav('r1.wav', [0.1]), b = wav('r2.wav', [0.1], { rate: 48000 });
  await assert.rejects(mixWavs(fs, [{ file: a }, { file: b }], path.join(dir, 'r.wav')), /frecvențe diferite/);
  const bad = path.join(dir, 'y.wav'); fs.writeFileSync(bad, 'x'.repeat(100));
  await assert.rejects(mixWavs(fs, [{ file: bad }], path.join(dir, 'y2.wav')), /nu e un WAV/);
});
