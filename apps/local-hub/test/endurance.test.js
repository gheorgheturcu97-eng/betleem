// ⚙ MD&TRACK etapa 13 (2026-12-02): a 2-hour service played through the engine (StemCore) in one go: songs one after the
// other, tempo changed, loops on sections, jumps to sections, click on. Nothing may drift, grow or go wrong after hours.
// At 8 kHz so the test takes seconds (the engine works in frames: the same code paths as at 48 kHz).
// Also: the pitch shifter is left out of the path in the original key, and the memory guard of the song decoded ahead.
import test from 'node:test';
import assert from 'node:assert/strict';
import { StemCore } from '../public/stem-worklet.js';
import { memBudget, fitsAhead, bytesOf } from '../public/music.js';

const SR = 8000, N = 128;
const song = (secs, k) => {                           // k stems (one shared buffer: the engine only reads it)
  const ch = new Int16Array(SR * secs); for (let i = 0; i < ch.length; i++) ch[i] = Math.round(12000 * Math.sin(i * 0.031) * Math.sin(i * 0.0007));
  return Array.from({ length: k }, () => [ch]);
};

test('⚙ 2 ore de slujbă prin motor: fără derivă, fără memorie care crește, click-ul pe grilă, buclele și salturile exacte', () => {
  const stems = song(6 * 60, 4), outs = Array.from({ length: 5 }, () => [new Float32Array(N), new Float32Array(N)]);
  const core = new StemCore(SR); const spf = SR * 60 / 72;               // 72 BPM
  let blocks = 0, songs = 0, loops = 0, jumps = 0, maxAbs = 0, maxVoices = 0, maxJumps = 0, bad = 0;
  const TOTAL = 2 * 3600 * SR / N;
  while (blocks < TOTAL) {
    // a new song: load, tempo, click on its grid, play from the start
    const speed = [1, 1.07, 0.95, 1.15, 0.9][songs % 5], plain = songs % 5 === 0;
    core.load(stems); core.speed = speed; core.setClick({ on: true, off: 0, spf, beats: 4 }); core.playing = true; core.loop = null;
    if (!plain && songs % 3 === 1) core.loop = { a: 60 * SR, b: 90 * SR };       // 🔁 a rehearsal loop for a while
    let beats = 0, b0 = blocks, loopsHere = 0;
    while (core.playing && blocks < TOTAL) {
      const k = blocks - b0;
      if (!plain && k > 0 && k % Math.round(70 * SR / N) === 0) core.jumps.push({ at: core.pos + 1000, to: core.pos + SR * 5, id: k });   // ⏭ a section further
      if (core.loop && loopsHere >= 3) core.loop = null;                  // three times round, then on
      core.render(outs, N);
      for (const e of core.events.splice(0)) { if (e.t === 'beat') beats++; if (e.t === 'looped') { loops++; loopsHere++; } if (e.t === 'jumped') jumps++; }
      for (const o of outs) for (const c of o) for (let i = 0; i < N; i++) { const v = c[i]; if (!Number.isFinite(v)) bad++; else if (Math.abs(v) > maxAbs) maxAbs = Math.abs(v); }
      maxVoices = Math.max(maxVoices, core.voices.length); maxJumps = Math.max(maxJumps, core.jumps.length);
      blocks++;
    }
    if (plain && !core.playing) {
      // the click on the grid for the whole song: one beat event per beat, none lost or doubled
      assert.equal(beats, Math.floor((core.len - 1) / spf) + 1, 'bătăile cântării ' + songs);
      // no drift: blocks × 128 × speed = the song's length, to the frame
      assert.ok(Math.abs((blocks - b0) * N * speed - core.len) <= N * speed, 'poziția după ' + (blocks - b0) + ' blocuri');
    }
    songs++;
  }
  assert.equal(bad, 0, 'niciun eșantion NaN / infinit');
  assert.ok(maxAbs <= 4.6, 'nivelul rămâne în limite (4 stem-uri + click): ' + maxAbs);
  assert.ok(maxVoices <= 4, 'sunetele click-ului nu se adună: ' + maxVoices);
  assert.ok(maxJumps <= 1, 'salturile nu se adună');
  assert.ok(songs >= 20, 'cântări: ' + songs);
  assert.ok(loops >= 3 * 6, 'buclele s-au făcut: ' + loops);
  assert.ok(jumps >= 30, 'salturile s-au făcut: ' + jumps);
});

test('⚙ click-ul după o oră de salturi și tempo schimbat cade tot pe cadrul grilei', () => {
  const core = new StemCore(SR); core.load(song(70 * 60, 1)); const spf = SR * 0.5;
  core.setClick({ on: true, off: 123, spf, beats: 4 }); core.playing = true; core.speed = 1.13;
  const outs = [[new Float32Array(N), new Float32Array(N)], [new Float32Array(N), new Float32Array(N)]];
  for (let b = 0; b < 3600 * SR / N; b++) { if (b % 4000 === 0) core.seek(core.pos + 777, true); core.render(outs, N); core.events.length = 0; }
  // the next beat the click will play is exactly on the grid (off + k · spf), not shifted by an hour of accumulation
  const k = core.click.k, t = core.tickAt(k);
  assert.equal(t, 123 + k * spf); assert.ok(t > core.pos && t - core.pos <= spf + N * 1.13);
});

test('⚙ pitch-ul ocolit în tonul original, pus în cale doar când schimbi tonul', async () => {
  class Nd { constructor() { this.to = new Set(); this.parameters = { get: () => ({ setValueAtTime() {} }) }; } connect(n) { this.to.add(n); } disconnect(n) { this.to.delete(n); } }
  const { Multitrack } = await import('../public/music.js');
  const mt = new Multitrack(); mt.ctx = { currentTime: 0 }; mt.semis = 0;
  const src = new Nd(), shift = new Nd(), gain = new Nd(), c = { from: [src, 0], shift, gain };
  mt.ch = [c]; mt.pitchRoute(c);
  assert.deepEqual([...src.to], [gain], 'tonul original: direct la volum');
  mt.setPitch(2); assert.deepEqual([...src.to], [shift], '+2: prin pitch');
  mt.setPitch(0); assert.deepEqual([...src.to], [gain], 'înapoi: direct');
  const noPitch = { from: [new Nd(), 0], shift: null, gain: new Nd() }; mt.ch = [noPitch]; mt.setPitch(3);
  assert.deepEqual([...noPitch.from[0].to], [noPitch.gain], 'fără pitch-worklet: tot direct');
});

test('⚙ memoria: cântarea următoare se ține pregătită doar dacă încape lângă cea de acum', () => {
  assert.equal(memBudget(8), 1.5e9); assert.equal(memBudget(4), 0.8e9); assert.equal(memBudget(undefined), 1.5e9);
  assert.equal(bytesOf({ chans: [new Int16Array(10), new Int16Array(10)] }), 40);
  const stem5min = 5 * 60 * 48000 * 2 * 2;                     // stereo, 16 bits
  assert.ok(fitsAhead(8 * stem5min, 8 * stem5min, memBudget(8)), '8 + 8 stem-uri de 5 min încap în 1,5 GB');
  assert.ok(!fitsAhead(16 * stem5min, 16 * stem5min, memBudget(8)), '16 + 16 nu: următoarea se încarcă la alegere');
});
