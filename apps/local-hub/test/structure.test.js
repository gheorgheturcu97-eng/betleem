// MD&TRACK etapa 7 (2026-12-02): the structure of a song without a guide, from the music (chroma + self-similarity).
import test from 'node:test';
import assert from 'node:assert/strict';
import { barFeatures, structure, proposalsFromStructure } from '../public/structure.js';

const SR = 11025, BAR = 2, G = { bar: BAR, off: 0 };       // 120 BPM, 4/4
const hz = m => 440 * 2 ** ((m - 69) / 12);
// a little song: chords as sine notes; the chorus louder; a bit of noise so nothing is perfectly equal
function song(parts) {
  const total = parts.reduce((a, p) => a + p.bars, 0), pcm = new Float32Array(total * BAR * SR); let b0 = 0, seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  for (const p of parts) {
    for (let i = Math.round(b0 * BAR * SR), e = Math.round((b0 + p.bars) * BAR * SR); i < e; i++) {
      let v = 0; for (const m of p.notes) v += Math.sin(2 * Math.PI * hz(m) * i / SR);
      pcm[i] = p.amp * v / p.notes.length + 0.01 * rnd();
    }
    b0 += p.bars;
  }
  return pcm;
}
const Am = [57, 60, 64], F = [53, 57, 60, 65], Dm = [50, 53, 57, 62], A = [45];
const PARTS = [{ bars: 4, notes: A, amp: 0.1 }, { bars: 8, notes: Am, amp: 0.2 }, { bars: 8, notes: F, amp: 0.5 }, { bars: 8, notes: Am, amp: 0.2 },
  { bars: 8, notes: F, amp: 0.5 }, { bars: 8, notes: Dm, amp: 0.35 }, { bars: 8, notes: F, amp: 0.5 }, { bars: 4, notes: A, amp: 0.08 }];

test('intro, verse, chorus, verse, chorus, bridge, chorus, final: found on the right bars, with the right names', () => {
  const segs = structure(barFeatures(song(PARTS), SR, G));
  assert.deepEqual(segs.map(s => s.startBar), [0, 4, 12, 20, 28, 36, 44, 52], 'boundaries');
  assert.deepEqual(segs.map(s => s.kind), ['intro', 'strofa', 'refren', 'strofa', 'refren', 'bridge', 'refren', 'final']);
  assert.equal(segs.map(s => s.letter).join(''), 'ABCBCDCA', 'repeated parts share a letter (intro and ending sound alike here)');
  assert.deepEqual(segs.filter(s => s.kind === 'strofa').map(s => s.n), [1, 2]);
  const ch = segs.filter(s => s.kind === 'refren');
  assert.ok(ch.every(s => s.conf >= 0.6), 'the chorus is sure: ' + ch.map(s => s.conf));
  assert.ok(segs.find(s => s.kind === 'bridge').conf < ch[0].conf, 'a part heard once is less sure');
});

test('proposals: on the grid, labels from the lyrics, intro / final without lyrics offered unticked', () => {
  const segs = structure(barFeatures(song(PARTS), SR, G));
  const LAB = { strofa: n => 'Strofa ' + n, refren: () => 'Refren', bridge: () => 'Bridge' };
  const p = proposalsFromStructure(segs, G, s => LAB[s.kind]?.(s.n) || '');
  assert.deepEqual(p.map(x => [x.t, x.bar, x.label]).slice(0, 3), [[0, 1, ''], [8, 5, 'Strofa 1'], [24, 13, 'Refren']]);
  assert.equal(p[0].use, false); assert.ok(p[2].use);
});

test('too short or silent: nothing is made up', () => {
  assert.deepEqual(structure(barFeatures(new Float32Array(SR * 10), SR, G)), []);
});
