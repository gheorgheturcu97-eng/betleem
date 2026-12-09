// ⏱ Click + Guide automat A4 (public/downbeat.js: bar 1, odd bars) and the rest of 6.7 (public/cue-rules.js planSections:
// R2, R3, R9, R10, the pre-roll), on songs made here. The 7 real songs stay local (8.2): with the pack's click grid the
// rules find 65 of the professional's 84 cues (the Ableton tools: 64), from the music alone 59 (docs/CLICK-GUIDE-AUTO.md 8.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGrid } from '../public/click-guide.js';
import { spectra, findBarOne, irregularMeter, shiftBarOne, beatGrid } from '../public/downbeat.js';
import { planSections, finishPlan, kindOf, chunkWords, sungLines } from '../public/cue-rules.js';

const R = 22050;
/** a band: a kick on every beat (louder on the music's 1), a triad changing on the music's 1 (bar 1 at beat `ph`) */
function band(bpm, beats, bars, ph) {
  const beat = 60 / bpm, n = Math.round((bars * beats + ph + 2) * beat * R), x = new Float32Array(n);
  const chords = [[0, 4, 7], [5, 9, 0], [7, 11, 2], [9, 0, 4]];
  for (let k = 0; k < bars * beats + ph; k++) {
    const s = Math.round(k * beat * R), one = (k - ph) % beats === 0 && k >= ph, g = one ? 0.9 : 0.35;
    for (let i = 0; i < R * 0.15 && s + i < n; i++) x[s + i] += g * Math.exp(-i / R / 0.04) * Math.sin(2 * Math.PI * (50 + 50 * Math.exp(-i / R / 0.01)) * i / R);
    const bar = Math.floor((k - ph) / beats), ch = chords[((bar % 4) + 4) % 4];
    for (let i = 0; i < beat * R && s + i < n; i++) for (const pc of ch) x[s + i] += 0.05 * Math.sin(2 * Math.PI * 261.63 * 2 ** (pc / 12) * i / R + pc);
  }
  return x;
}

test('⏱ A4 bar 1: the low hit and the chord change put bar 1 on the music\'s 1 (one beat after the map\'s)', () => {
  const x = band(120, 4, 24, 1), S = spectra(x, R), map = { tempo: [{ beat: 0, bpm: 120 }], meter: [{ bar: 1, beats: 4, unit: 4 }], offset: 0 };
  const r = findBarOne(map, { low: S, harm: S, dur: x.length / R });
  assert.equal(r.phase, 1); assert.ok(Math.abs(r.map.offset - 0.5) < 0.002, 'offset ' + r.map.offset); assert.ok(r.margin > 0.5);
  const kept = findBarOne(map, { low: S, harm: S, dur: x.length / R, fixed: true }); assert.equal(kept.map.offset, 0, 'a click with an accent keeps its bar 1');
});

test('⏱ A4 the map moved by beats keeps its tempo points; odd bars go into the meter (2/4, and 7/8 for one eighth in 6/8)', () => {
  const m = shiftBarOne({ tempo: [{ beat: 0, bpm: 90 }, { beat: 64, bpm: 120 }], meter: [{ bar: 1, beats: 4, unit: 4 }], offset: 0.2 }, 2);
  assert.deepEqual(m.tempo, [{ beat: 0, bpm: 90 }, { beat: 62, bpm: 120 }]); assert.ok(Math.abs(m.offset - (0.2 + 4 / 3)) < 0.001);
  const back = shiftBarOne({ tempo: [{ beat: 0, bpm: 120 }], meter: [{ bar: 1, beats: 4, unit: 4 }], offset: 0.2 }, -1);
  assert.ok(Math.abs(back.offset - 1.7) < 0.001, 'one beat earlier than 0.2 s is before 0:00: bar 1 is the next one, at 1.7 s');
  const two = irregularMeter(4, [{ beat: 66, d: 2 }]);
  assert.deepEqual(two.meter, [{ bar: 1, beats: 4, unit: 4 }, { bar: 17, beats: 2, unit: 4 }, { bar: 18, beats: 4, unit: 4 }]);
  assert.equal(two.barOf(66), 18); assert.equal(two.barOf(98), 26); assert.equal(makeGrid({ tempo: [{ beat: 0, bpm: 120 }], meter: two.meter, offset: 0 }).barAt(66).pos, 0);
  const seven = irregularMeter(6, [{ beat: 73, d: 1 }], 8); assert.deepEqual(seven.meter.slice(1), [{ bar: 12, beats: 7, unit: 8 }, { bar: 13, beats: 6, unit: 8 }]);
});

/** a melody over 4-bar phrases: the same 4 notes in every bar (so a bar's chroma stays), in another order each bar */
const PERM = [[0, 1, 2, 3], [2, 0, 3, 1], [3, 2, 1, 0], [1, 3, 0, 2]];
const tune = set => b => set[PERM[Math.floor(b / 4) % 4][b % 4]];
/** spectra made by hand: one pitch class per beat (a melody), 10 frames per beat of 0.5 s */
function song(patternOf, K) {
  const fps = 20, n = K * 10, chroma = new Float32Array(n * 12);
  for (let i = 0; i < n; i++) chroma[i * 12 + patternOf(Math.floor(i / 10))] = 1;
  return { fps, n, chroma, low: new Float32Array(n), t0: 0 };
}

test('⏱ 6.7 R9: a chorus after a 2/4 bar starts where it lines up with the first one (half a bar off the grid) → a 2/4 bar in the map', () => {
  // verse (beats 0–31), chorus (32–63), a 2/4 bar (64–65), verse 2 (66–97), chorus 2 (98–129), 2 bars of ending
  const V = tune([0, 4, 7, 11]), C = tune([2, 5, 9, 1]), K = 140;
  const at = b => b < 32 ? V(b) : b < 64 ? C(b - 32) : b < 66 ? 11 : b < 98 ? V(b - 66) : b < 130 ? C(b - 98) : 3;
  const S = song(at, K), bt = Array.from({ length: K }, (_, k) => k * 0.5), frames = new Float32Array(K * 10).fill(-10);
  const marks = [{ t: 0, name: 'Verse 1', p: 0 }, { t: 16, name: 'Chorus', p: 1 }, { t: 33, name: 'Verse 2', p: 2 }, { t: 49, name: 'Chorus', p: 3 }];
  const plan = planSections({ marks, bt, k0: 0, B: 4, frames, harm: S, voc: S }), by = n => plan.sections.filter(s => s.name === n);
  assert.equal(by('Verse 2')[0].beat, 66, JSON.stringify(plan.sections)); assert.equal(by('Chorus')[1].beat, 98);
  assert.deepEqual(plan.moves, [{ beat: 66, d: 2 }, { beat: 132, d: -2 }], 'the Ending sits on the main grid (measured in 8.2), so the grid goes back there');
  const fin = finishPlan({ tempo: [{ beat: 0, bpm: 120 }], meter: [{ bar: 1, beats: 4, unit: 4 }], offset: 0 }, plan);
  assert.deepEqual(fin.map.meter[1], { bar: 17, beats: 2, unit: 4 }); assert.equal(fin.sections.find(s => s.name === 'Verse 2').bar, 18);
  assert.equal(fin.preroll, 2, 'the music starts at once: 2 bars of pre-roll'); assert.equal(fin.map.preroll, 2);
});

test('⏱ 6.7 R2 + R10 + R8: the instrumental on the 8-bar line, an outro after the last chorus ran as long as the first, the ending before the drop', () => {
  const K = 4 * 60, bt = Array.from({ length: K }, (_, k) => k * 0.5), A = tune([0, 4, 7, 11]), Bt = tune([2, 5, 9, 1]), S = song(b => b < 44 * 4 ? A(b) : Bt(b), K);
  const frames = new Float32Array(K * 10).map((_, i) => i < 56 * 4 * 10 ? -10 : -40);   // the band stops after bar 56
  const marks = [{ t: 8, name: 'Verse', p: 0 }, { t: 24, name: 'Chorus', p: 1 }, { t: 40, name: 'Verse 2', p: 2 }, { t: 54, name: 'Instrumental', p: 3 }, { t: 72, name: 'Chorus', p: 4 }];
  const plan = planSections({ marks, bt, k0: 0, B: 4, frames, harm: S, voc: S }, { r9: false }), k = n => plan.sections.filter(s => s.kind === n).map(s => s.bar);
  assert.deepEqual(k('Instrumental'), [28], 'the 8-bar line from Verse 2 (bar 20): 28, not where it was marked (27)');
  assert.deepEqual(k('Outro'), [44], 'the first chorus ran 8 bars (12 → 20): the last one (36) ends at 44');
  assert.deepEqual(k('Ending'), [55]);
});

test('⏱ 6.7 helpers: section kinds in English and Romanian, Whisper chunks → words → sung lines', () => {
  assert.equal(kindOf('Strofa 2'), 'Verse'); assert.equal(kindOf('Refren'), 'Chorus'); assert.equal(kindOf('Pre-Chorus'), 'Pre-Chorus'); assert.equal(kindOf('Punte'), 'Bridge'); assert.equal(kindOf('Slide 3'), null);
  const w = chunkWords([{ start: 1, end: 3, text: 'Lumina să o urmezi' }, { start: 5, text: 'noi cântăm' }]);
  assert.equal(w.length, 6); assert.equal(w[0].s, 1); assert.equal(w[3].e, 3);
  const L = sungLines(w, 1.2); assert.equal(L.length, 2); assert.deepEqual(L[0].w, ['lumina', 'sa', 'urmezi']);
});
