// 🩺 MD&TRACK etapa 13: the in-app check (engine benchmark, glitches from the clocks, the report in words)
import test from 'node:test';
import assert from 'node:assert/strict';
import { benchEngine, glitchTracker, verdict } from '../public/md-check.js';
import { StemCore } from '../public/stem-worklet.js';

test('🩺 benchEngine: măsoară motorul real pe stem-uri sintetice', () => {
  const b = benchEngine(StemCore, { stems: 4, secs: 3, speed: 1.1 });
  assert.equal(b.stems, 4); assert.equal(b.budgetMs, 2.67);
  assert.ok(b.pct > 0 && b.pct < 100, 'procent: ' + b.pct); assert.ok(b.worstMs >= 0); assert.ok(b.blocks > 500);
  // with a fake clock: every block "takes" 1.5 ms → 56 %, slow blocks counted
  let t = 0; const f = benchEngine(StemCore, { stems: 1, secs: 1, now: () => (t += 1.5) });
  assert.equal(f.worstMs, 1.5); assert.ok(Math.abs(f.pct - 56.25) < 0.1, f.pct); assert.equal(f.slow, f.blocks);
});

test('🩺 sacadări: un pas înapoi al ceasului audio, nu diferența lentă a două ceasuri', () => {
  const g = glitchTracker();
  let a = 0, w = 0;
  for (let k = 0; k < 400; k++) { a += 0.25 * (1 + 2e-5); w += 0.25; g.sample(a, w); }   // two clocks, 20 ppm apart: no glitch
  assert.equal(g.stats.glitches, 0); assert.ok(Math.abs(g.stats.driftMs - 2) <= 1);
  w += 0.25; a += 0.25 - 0.04; g.sample(a, w);                                            // 40 ms of audio lost
  assert.equal(g.stats.glitches, 1); assert.equal(g.stats.worstMs, 40);
  w += 0.25; a += 0.25 - 0.01; g.sample(a, w);                                            // 10 ms: callback jitter, not counted
  assert.equal(g.stats.glitches, 1);
  w += 30; a += 0.25; g.sample(a, w);                                                       // the page slept 30 s: not a glitch
  g.sample(0, 0, false); w += 0.25; a += 0.2; g.sample(a, w);                               // paused, then started again
  assert.equal(g.stats.glitches, 1);
});

test('🩺 raportul în cuvinte', () => {
  const ok = verdict({ bench: { stems: 16, speed: 1.1, pct: 4.2, worstMs: 0.4, budgetMs: 2.67, slow: 0 }, minutes: 121, stems: 16, glitch: { glitches: 0, worstMs: 0 },
    heapStart: 80e6, heapBytes: 95e6, audioBytes: 900e6, budget: 1.5e9, outputs: 18, device: 'Scarlett 18i20', latencyMs: 12 });
  assert.ok(ok.every(l => l.ok === 'ok'), JSON.stringify(ok));
  assert.match(ok[1].text, /121 min de redare cu 16 track-uri: nicio sacadare/);
  const bad = verdict({ bench: { stems: 16, speed: 1.1, pct: 70, worstMs: 3.1, budgetMs: 2.67, slow: 40 }, minutes: 30, glitch: { glitches: 9, worstMs: 120 }, outputs: 2, latencyMs: 80 });
  assert.deepEqual(bad.map(l => l.ok), ['bad', 'bad', 'warn', 'warn', 'warn']);
  assert.match(bad[2].text, /2 ore/);
});
