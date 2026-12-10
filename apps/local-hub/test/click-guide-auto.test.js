// ⏱ Click + Guide automat, A3 (public/beat-map.js): the song map from the audio, on songs made here (docs/CLICK-GUIDE-AUTO.md
// 8.1): a click track (the pack's own, 5.2) and drums (the music, 6.1–6.4). The real songs of 8.2 are checked by hand,
// locally (they never go in the repo): all 7 give the click's tempo, and the beats from the music sit within 14 ms of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGrid } from '../public/click-guide.js';
import { clickMap, analyzeMix, tempoSegments, segmentsToMap, numberBeats, roundBpm, accentOf, robustLine } from '../public/beat-map.js';

const R = 22050;
const near = (a, b, e, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} ≠ ${b} (±${e})`);
/** the beat times of a map up to `dur` */
const beatsOf = (map, dur) => { const g = makeGrid(map), out = []; for (let k = 0; g.time(k) < dur; k++) out.push(g.time(k)); return { g, out }; };
/** a click track: a 12 ms sine tick on each beat, an octave higher on each bar's 1 */
function clickTrack(map, dur, { accent = true } = {}) {
  const x = new Float32Array(Math.round(dur * R)), { g, out } = beatsOf(map, dur);
  out.forEach((t, k) => { const up = accent && g.barAt(k).pos === 0, f = up ? 1760 : 880, s = Math.round(t * R);
    for (let i = 0; i < R * 0.012 && s + i < x.length; i++) x[s + i] = 0.6 * Math.exp(-i / R / 0.004) * Math.sin(2 * Math.PI * f * i / R); });
  return x;
}
/** drums: a kick on every beat (louder on 1), a hat on the half beats, a little noise floor */
function drums(map, dur) {
  const x = new Float32Array(Math.round(dur * R)), { g, out } = beatsOf(map, dur); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
  out.forEach((t, k) => {
    const s = Math.round(t * R), gain = g.barAt(k).pos === 0 ? 0.8 : 0.55;
    for (let i = 0; i < R * 0.18 && s + i < x.length; i++) x[s + i] += gain * Math.exp(-i / R / 0.05) * Math.sin(2 * Math.PI * (55 + 60 * Math.exp(-i / R / 0.01)) * i / R) + (i < R * 0.006 ? 0.3 * rnd() : 0);
    const h = Math.round((t + (makeGrid(map).time(k + 1) - t) / 2) * R);
    for (let i = 0; i < R * 0.03 && h + i < x.length; i++) x[h + i] += 0.15 * Math.exp(-i / R / 0.008) * rnd();
  });
  for (let i = 0; i < x.length; i++) x[i] += 0.003 * rnd();
  return x;
}
const sameTempo = (got, want, e = 0.15) => {
  const pts = got.tempo.filter((p, i) => !i || p.ramp || Math.abs(p.bpm - got.tempo[i - 1].bpm) > 0.3);
  assert.equal(pts.length, want.length, 'tempo points: ' + JSON.stringify(got.tempo));
  want.forEach((w, i) => { near(pts[i].bpm, w.bpm, e, 'bpm'); if (w.beat != null) near(pts[i].beat, w.beat, 1.5, 'where'); assert.equal(!!pts[i].ramp, !!w.ramp, 'ramp ' + JSON.stringify(got.tempo)); });
};
/** the share of the true beats (after `from` s) that the found map puts within e seconds */
const onGrid = (got, truth, dur, from = 0, e = 0.01) => { const gg = makeGrid(got); const t = beatsOf(truth, dur).out.filter(x => x > from && x < dur - 0.5); return t.filter(x => Math.abs(gg.time(Math.round(gg.beatAt(x))) - x) <= e).length / t.length; };

const A = { tempo: [{ beat: 0, bpm: 127 }], meter: [{ bar: 1, beats: 4 }], offset: 0 };
const B = { tempo: [{ beat: 0, bpm: 90 }, { beat: 64, bpm: 120 }], meter: [{ bar: 1, beats: 4 }], offset: 0 };
const C = { tempo: [{ beat: 0, bpm: 100 }, { beat: 64, bpm: 100 }, { beat: 80, bpm: 80, ramp: true }], meter: [{ bar: 1, beats: 4 }], offset: 0 };

test('⏱ A3 the click (a): constant 127, every beat on its sample, bar 1 on the high tick', () => {
  const r = clickMap(clickTrack(A, 40), R, {});
  sameTempo(r.map, [{ bpm: 127 }], 0.01); assert.equal(r.map.src, 'click'); near(r.map.offset, 0, 0.001); assert.equal(r.accent.n, 4);
  assert.equal(onGrid(r.map, A, 40, 0, 0.001), 1);
});

test('⏱ A3 the click (b): a jump 90 → 120 at bar 17 is one jump, not a ramp', () => {
  const r = clickMap(clickTrack(B, 75), R, {});
  sameTempo(r.map, [{ bpm: 90 }, { bpm: 120, beat: 64 }], 0.05); assert.equal(onGrid(r.map, B, 75, 0, 0.003), 1);
});

test('⏱ A3 the click (c): a ramp 100 → 80 over the last 4 bars is a ramp', () => {
  const dur = makeGrid(C).time(80) + 0.4, r = clickMap(clickTrack(C, dur), R, {});
  sameTempo(r.map, [{ bpm: 100 }, { bpm: 100, beat: 64 }, { bpm: 80, ramp: true, beat: 79 }].filter((_, i) => i !== 1), 1.5);
  assert.ok(onGrid(r.map, C, dur, 0, 0.01) > 0.95, 'beats on the ramp within 10 ms');
});

test('⏱ A3 the click: eighths with UP on the quarters are a slow song (the beat = the UP ticks); no accent stays as it is', () => {
  const eighths = { tempo: [{ beat: 0, bpm: 180 }], meter: [{ bar: 1, beats: 2 }], offset: 0 };   // UP every 2 ticks
  const r = clickMap(clickTrack(eighths, 30), R, {}); assert.equal(r.step, 2); sameTempo(r.map, [{ bpm: 90 }], 0.01);
  const flat = clickMap(clickTrack({ ...A, tempo: [{ beat: 0, bpm: 160 }] }, 30, { accent: false }), R, { bpm: 160, beats: 6 });
  assert.equal(flat.accent, null); sameTempo(flat.map, [{ bpm: 160 }], 0.01); assert.deepEqual(flat.map.meter[0], { bar: 1, beats: 6, unit: 8 });
  const half = clickMap(clickTrack(eighths, 30), R, { bpm: 180 }); assert.equal(half.step, 1, 'the library says 180: every tick is a beat');
  const wrong = clickMap(clickTrack({ ...A, tempo: [{ beat: 0, bpm: 83 }] }, 30), R, { bpm: 58 });   // „Acum e timpul”: 58 in the library, 83 on the click
  assert.equal(wrong.step, 1, 'a wrong library BPM about as far from 83 as from 41.5 does not halve the click'); sameTempo(wrong.map, [{ bpm: 83 }], 0.01);
  const twos = { tempo: [{ beat: 0, bpm: 83 }], meter: [{ bar: 1, beats: 2 }], offset: 0 };   // UP every second tick at 83
  assert.equal(clickMap(clickTrack(twos, 30), R, { bpm: 58 }).step, 1, 'never under 50 BPM unless the library says so');
  const slow = clickMap(clickTrack({ ...A, tempo: [{ beat: 0, bpm: 140 }] }, 30, { accent: false }), R, { bpm: 70 });
  assert.equal(slow.step, 2, 'the library clearly says half (eighths without an accent)');
});

test('⏱ A3 the music (a): drums at 127 → 127, the grid within 10 ms of the true beats', () => {
  const r = analyzeMix(drums(A, 45), R, {});
  sameTempo(r.map, [{ bpm: 127 }], 0.05); assert.equal(r.map.src, 'analiza');
  assert.ok(onGrid(r.map, A, 45, 2) > 0.95, 'on the grid: ' + onGrid(r.map, A, 45, 2));
});

test('⏱ A3 the music (b): drums with a jump 90 → 120 at bar 17 → the jump, near bar 17', () => {
  const r = analyzeMix(drums(B, 75), R, {});
  sameTempo(r.map, [{ bpm: 90 }, { bpm: 120 }], 0.3);
  const at = makeGrid(r.map).time(r.map.tempo.find(p => Math.abs(p.bpm - 120) < 1).beat), want = makeGrid(B).time(64);
  near(at, want, 1.2, 'the jump within a couple of beats');
});

test('⏱ A3 the map helpers: beat numbers over a missing beat, one tempo under 0.3 BPM, BPM rounding, segments → map', () => {
  assert.deepEqual(numberBeats([0, 0.5, 1, 2, 2.5]), [0, 1, 2, 4, 5]);
  assert.equal(roundBpm(126.97), 127); assert.equal(roundBpm(127.123), 127.12);
  const ts = Array.from({ length: 64 }, (_, k) => 0.3 + k * 60 / 120.1 + (k % 3 ? 0.004 : -0.004));
  const segs = tempoSegments(ts); assert.equal(segs.length, 1);
  const m = segmentsToMap(segs, numberBeats(ts), { down: 2, beats: 4 });
  near(m.tempo[0].bpm, 120.1, 0.02); near(m.offset, 0.3 + 2 * 60 / 120.1, 0.01, 'bar 1 = the first bar at or after 0:00');
  const L = robustLine([0, 0.5, 0.71, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5], 0.49); assert.equal(L.inl.filter(Boolean).length, 11); near(L.p, 0.5, 0.001);
  assert.equal(accentOf(Array.from({ length: 24 }, (_, i) => ({ amp: 0.6, zc: i % 4 ? 10 : 20 }))).n, 4);
  assert.equal(accentOf(Array.from({ length: 24 }, () => ({ amp: 0.6, zc: 10 }))), null);
});

test('⏱ A3 the music (c): drums slowing 100 → 80 over the last 4 bars → a ramp, the beats on it within 15 ms', () => {
  const dur = makeGrid(C).time(80) + 1, r = analyzeMix(drums(C, dur), R, {});
  const last = r.map.tempo.at(-1); assert.ok(last.ramp, JSON.stringify(r.map.tempo)); near(last.bpm, 80, 1.5, 'the last tempo');
  assert.ok(onGrid(r.map, C, dur, 2, 0.015) > 0.9, 'on the grid: ' + onGrid(r.map, C, dur, 2, 0.015));
});
