// Etapa 3 (2026-12-02): subdivisions, accent on/off, click only for the intro, count-in on the song's grid.
import test from 'node:test';
import assert from 'node:assert/strict';
import { StemCore } from '../public/stem-worklet.js';

const SR = 48000, N = 128;
const A = Float32Array.from({ length: 400 }, (_, i) => (i < 200 ? 0.5 : 0)), B = Float32Array.from({ length: 400 }, (_, i) => (i < 200 ? 0.32 : 0));
function run(k, frames) {
  const stem = new Float32Array(frames), click = new Float32Array(frames);
  for (let i = 0; i < frames; i += N) {
    const o = [[new Float32Array(N), new Float32Array(N)], [new Float32Array(N), new Float32Array(N)]]; k.render(o, N);
    stem.set(o[0][0].subarray(0, Math.min(N, frames - i)), i); click.set(o[1][0].subarray(0, Math.min(N, frames - i)), i);
  }
  return { stem, click };
}
const hits = x => { const r = []; for (let i = 0; i < x.length; i++) if (x[i] !== 0 && (i === 0 || x[i - 1] === 0)) r.push([i, Math.round(x[i] * 1000) / 1000]); return r; };
const core = (o = {}, stem = new Float32Array(SR * 20).fill(0.1)) => { const k = new StemCore(SR); k.load([[stem]]); k.setClick({ on: true, off: 0, spf: SR / 2, beats: 4, a: A, b: B, ...o }); return k; };

test('optimi: a softer tick between the beats, on the exact frame', () => {
  const k = core({ sub: 2 }); k.playing = true;
  const h = hits(run(k, SR * 1.1).click);
  assert.deepEqual(h.map(x => x[0]), [0, SR / 4, SR / 2, SR * 3 / 4, SR]);
  assert.deepEqual(h.map(x => x[1]), [0.5, 0.144, 0.32, 0.144, 0.32], 'accent, soft, beat, soft, beat');
});

test('accent off: every beat the same; click only for the intro stops after those bars', () => {
  const k = core({ accent: false }); k.playing = true;
  assert.equal(hits(run(k, SR).click)[0][1], 0.32);
  const i = core({ until: 1 }); i.playing = true;
  const h = hits(run(i, SR * 4).click).map(x => x[0]);
  assert.deepEqual(h, [0, SR / 2, SR, SR * 1.5], 'one bar of 4 beats, then silence');
  const z = core({ until: 0 }); z.playing = true;
  assert.equal(hits(run(z, SR * 2).click).length, 0, 'only the count-in: no click with the song');
});

test('count-in: the stems wait, the click counts one bar on the song grid, the music comes in on the beat', () => {
  const k = core({ on: false }); k.seek(SR * 2); k.playing = true; k.countIn(1);
  assert.equal(k.pre, SR * 2, 'one bar at 120 BPM = 2 s (a whole number of blocks)');
  const { stem, click } = run(k, SR * 3);
  const h = hits(click);
  assert.deepEqual(h.map(x => x[0]), [0, SR / 2, SR, SR * 1.5], 'four count-in beats');
  assert.equal(h[0][1], 0.5, 'the count-in starts on 1');
  assert.ok(stem.slice(0, SR * 2).every(v => v === 0), 'stems silent during the count-in');
  assert.ok(Math.abs(stem[SR * 2 + 10] - 0.1) < 1e-6, 'stems start right after');
  assert.ok(Math.abs(k.pos - SR * 3) < 1, 'the song went on from 2 s');
});

test('count-in at a faster tempo and from mid-bar keeps the song grid', () => {
  const k = core({ on: true }); k.speed = 1.25; k.seek(SR * 2.25); k.playing = true; k.countIn(1);
  const h = hits(run(k, SR * 3).click).map(x => x[0]);
  assert.ok(h.length >= 6, 'count-in ticks + song ticks: ' + h);
  const gaps = h.slice(1).map((x, i) => x - h[i]);
  for (const g of gaps) assert.ok(Math.abs(g - SR * 0.4) <= 1, 'every beat 0.4 s of output apart: ' + gaps);
});

test('⏱ A2: with a song map (grid + pos) a 2/4 bar gets its accent on its own 1', () => {
  const grid = Array.from({ length: 12 }, (_, k) => k * SR / 2), pos = [0, 1, 2, 3, 0, 1, 0, 1, 2, 3, 0, 1];   // 4/4, 2/4, 4/4
  const k = core({ grid, pos }); k.playing = true;
  const h = hits(run(k, SR * 5.6).click).map(x => x[1] === 0.5 ? 'U' : 'd').join('');
  assert.equal(h.slice(0, 12), 'UdddUdUdddUd');
});

test('⏱ 5.5 pre-roll: the first cue spoken over the count-in ends exactly where the song starts', () => {
  const k = core({ on: false }), voice = new Float32Array(SR * 2).fill(0); voice[SR * 2 - 1] = 0.7; voice[SR] = 0.3;   // as long as the count-in
  k.preVoice = voice; k.playing = true; k.countIn(1);
  const { stem, click } = run(k, SR * 3);
  assert.ok(Math.abs(click[SR * 2 - 1] - 0.7) < 1e-6, 'its last sample just before the music');
  assert.ok(click[SR] >= 0.3 - 1e-6, 'the middle of the cue on the 3rd beat, over the tick');
  assert.ok(stem.slice(0, SR * 2).every(v => v === 0) && Math.abs(stem[SR * 2 + 10] - 0.1) < 1e-6, 'the stems still wait, then start');
  const q = core({ on: false }); q.playing = true; q.countIn(1); assert.equal(hits(run(q, SR * 2).click).length, 4, 'no voice set: only the four ticks');
});
