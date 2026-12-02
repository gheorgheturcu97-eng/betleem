// MD&TRACK etapa 5 (2026-12-02): WAV files read without decodeAudioData (in the Worker), exactly like the browser would.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseWav, stemData } from '../public/stem-data.js';

function wav({ ch = 2, rate = 48000, bits = 16, float = false, ext = false, frames = 100, extra = false }, f) {
  const bps = bits / 8, data = frames * ch * bps, fmtSize = ext ? 40 : 16, junk = extra ? 8 + 3 + 1 : 0;
  const b = Buffer.alloc(12 + 8 + fmtSize + junk + 8 + data);
  let o = 0; const w = s => { b.write(s, o); o += 4; };
  w('RIFF'); b.writeUInt32LE(b.length - 8, o); o += 4; w('WAVE');
  if (extra) { w('LIST'); b.writeUInt32LE(3, o); o += 4; o += 4; }                 // an odd-sized chunk before fmt (padded)
  w('fmt '); b.writeUInt32LE(fmtSize, o); o += 4;
  b.writeUInt16LE(ext ? 0xfffe : float ? 3 : 1, o); b.writeUInt16LE(ch, o + 2); b.writeUInt32LE(rate, o + 4);
  b.writeUInt32LE(rate * ch * bps, o + 8); b.writeUInt16LE(ch * bps, o + 12); b.writeUInt16LE(bits, o + 14);
  if (ext) { b.writeUInt16LE(22, o + 16); b.writeUInt16LE(bits, o + 18); b.writeUInt16LE(float ? 3 : 1, o + 24); }
  o += fmtSize; w('data'); b.writeUInt32LE(data, o); o += 4;
  for (let i = 0; i < frames; i++) for (let c = 0; c < ch; c++) {
    const x = f(i, c);
    if (float) b.writeFloatLE(x, o); else if (bits === 16) b.writeInt16LE(Math.round(x * 32767), o);
    else if (bits === 8) b.writeUInt8(128, o); else if (bits === 24) b.writeIntLE(Math.round(x * 8388607), o, 3); else b.writeInt32LE(Math.round(x * 2147483647), o);
    o += bps;
  }
  return b;
}
const sig = (i, c) => 0.5 * Math.sin(i / 7 + c);

test('WAV 16 / 24 / 32-bit and float, extensible, odd chunks: the same samples the browser would give', () => {
  for (const opt of [{ bits: 16 }, { bits: 24 }, { bits: 32 }, { bits: 32, float: true }, { bits: 24, ext: true }, { bits: 32, float: true, ext: true }, { bits: 16, extra: true }]) {
    const r = parseWav(wav(opt, sig));
    assert.ok(r, JSON.stringify(opt)); assert.equal(r.rate, 48000); assert.equal(r.chans.length, 2); assert.equal(r.chans[0].length, 100);
    const tol = opt.bits === 16 ? 1e-4 : 1e-6;
    for (let i = 0; i < 100; i++) for (const c of [0, 1]) assert.ok(Math.abs(r.chans[c][i] - sig(i, c)) < tol, `${JSON.stringify(opt)} ${i}/${c}`);
  }
});

test('mono stays one channel, 6 channels keep the first two, other formats are left to the browser', () => {
  assert.equal(parseWav(wav({ ch: 1 }, sig)).chans.length, 1);
  assert.equal(parseWav(wav({ ch: 6 }, sig)).chans.length, 2);
  assert.equal(parseWav(wav({ bits: 8 }, () => 0)), null, '8-bit');
  assert.equal(parseWav(Buffer.from('ID3 not a wav at all, an mp3 maybe..........................')), null);
  const r = parseWav(wav({ rate: 44100, frames: 44100 }, (i, c) => 0.25 * Math.sin(i / 3)));
  const d = stemData(r.chans, r.rate);
  assert.equal(d.chans.length, 1, 'equal sides → stored once'); assert.equal(d.dur, 1);
});
