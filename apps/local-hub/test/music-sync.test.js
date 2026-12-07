import test from 'node:test';
import assert from 'node:assert/strict';
import { Multitrack } from '../public/music.js';

// fake stems: only what keepInStep reads and writes
const stem = (t, rate = 1) => ({ el: { currentTime: t, playbackRate: rate, paused: false, ended: false } });

test('a stem a little late glides back by speeding up (no jump); a stem far away jumps', () => {
  const mt = new Multitrack(); mt.rate = 1.15; mt.stats = { seeks: 0, worst: 0 };
  mt.ch = [stem(10), stem(9.98), stem(10.02), stem(10.001), stem(9.7)];
  mt.keepInStep();
  const [, late, early, near, far] = mt.ch.map(c => c.el);
  assert.ok(late.playbackRate > 1.15 && late.playbackRate <= 1.15 * 1.02 + 1e-9, 'late: a bit faster, at most 2 %');
  assert.ok(early.playbackRate < 1.15 && early.playbackRate >= 1.15 * 0.98 - 1e-9, 'early: a bit slower');
  assert.equal(near.playbackRate, 1.15, 'within 3 ms: left alone');
  assert.equal(far.currentTime, 10, 'more than 150 ms: put back on the first stem');
  assert.equal(far.playbackRate, 1.15);
  assert.equal(mt.stats.seeks, 1);
});

test('back in step: the speed returns to the tempo', () => {
  const mt = new Multitrack(); mt.rate = 1;
  mt.ch = [stem(5), stem(5.0005, 1.012)];
  mt.keepInStep();
  assert.equal(mt.ch[1].el.playbackRate, 1);
});

// 〰 the program's volume line on the tracks (point 9, step 1): one more level next to the fade's
function gainStub() {
  const g = { value: 1, calls: [] };
  g.setTargetAtTime = (v, t) => { g.calls.push(['target', +v.toFixed(3), t]); g.value = v; };
  g.cancelScheduledValues = () => g.calls.push(['cancel']);
  g.setValueAtTime = v => { g.value = v; };
  g.linearRampToValueAtTime = (v, t) => { g.calls.push(['ramp', +v.toFixed(3), t]); g.value = v; };
  return g;
}
test('〰 the volume line: tracks × the line × the fade; it waits while a fade ramps; off = as before', () => {
  const mt = new Multitrack(); const ctx = { currentTime: 10 }; mt.ctx = ctx;
  mt.ch = [{ vol: 0.8, gain: { gain: gainStub() } }, { vol: 0.5, muted: true, gain: { gain: gainStub() } }];
  const g0 = mt.ch[0].gain.gain, g1 = mt.ch[1].gain.gain;
  mt.setEnv(null); assert.equal(g0.calls.length, 0, 'without a line nothing is touched (Sunday as before)');
  mt.setEnv(0.5); assert.deepEqual(g0.calls.at(-1).slice(0, 2), ['target', 0.4], '0.8 × 50 %');
  assert.deepEqual(g1.calls.at(-1).slice(0, 2), ['target', 0], 'a muted track stays silent');
  const n = g0.calls.length; mt.setEnv(0.501); assert.equal(g0.calls.length, n, 'a tiny change: nothing sent (no work every frame)');
  mt.fadeTracks(0, 2); assert.deepEqual(g0.calls.at(-1).slice(0, 2), ['ramp', 0], 'the fade-out ramps to 0');
  ctx.currentTime = 11; mt.setEnv(0.2); assert.equal(g0.calls.at(-1)[0], 'ramp', 'during the ramp the line waits (the ramp is not cut)');
  ctx.currentTime = 12.5; mt.setEnv(0.2); assert.deepEqual(g0.calls.at(-1).slice(0, 2), ['target', 0], 'after the ramp: put on (still faded out: 0)');
  mt.fadeTracks(1, 0); assert.deepEqual(g0.calls.at(-1).slice(0, 2), ['target', 0.16], 'back up: 0.8 × 20 %');
  mt.setEnv(null); assert.deepEqual(g0.calls.at(-1).slice(0, 2), ['target', 0.8], 'the line off: the mixer level again');
});

test('〰 each track has its own line (part of the song): only tracks with a line change; it waits for a fade ramp', () => {
  const mt = new Multitrack(); const ctx = { currentTime: 5 }; mt.ctx = ctx;
  mt.ch = [{ vol: 1, env: [[0, 1], [10, 0.2]], gain: { gain: gainStub() } }, { vol: 0.6, gain: { gain: gainStub() } }];
  const [g0, g1] = mt.ch.map(c => c.gain.gain);
  mt.stemEnvAt(5); assert.deepEqual(g0.calls.at(-1).slice(0, 2), ['target', 0.6], 'halfway down: 60 %');
  assert.equal(g1.calls.length, 0, 'a track without a line is not touched');
  const n = g0.calls.length; mt.stemEnvAt(5.001); assert.equal(g0.calls.length, n, 'nothing new: nothing sent');
  mt.setEnv(0.5); assert.deepEqual(g0.calls.at(-1).slice(0, 2), ['target', 0.3], 'the program line multiplies it');
  mt.fadeTracks(0, 2); ctx.currentTime = 6; mt.stemEnvAt(10); assert.equal(g0.calls.at(-1)[0], 'ramp', 'during the fade it waits');
  ctx.currentTime = 7.5; mt.stemEnvAt(10); assert.deepEqual(g0.calls.at(-1).slice(0, 2), ['target', 0], 'after: on (still faded out)');
  mt.ch[0].env = null; mt.fadeTracks(1); mt.stemEnvAt(10); assert.deepEqual(g0.calls.at(-1).slice(0, 2), ['target', 0.5], 'the line taken away: only the program line is left');
});
