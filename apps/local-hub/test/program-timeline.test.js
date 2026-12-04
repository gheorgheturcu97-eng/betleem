// 🧭 the program's timeline: the time maths (public/program-timeline.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { fmtDur, fmtGap, songGrid, itemLength, layout, locate, barAt, barToSec, cursorText, totals, selectionText, timeStep, barStep, toTrack, fromTrack } from '../public/program-timeline.js';

const PROGRAM = [
  { kind: 'song', title: 'Lumina lumii', trackSecs: 240, trackBpm: 120, beatOffset: 2 },   // 4:00 of tracks, bar 1 at 2 s
  { kind: 'prayer', title: 'Rugăciune', minutes: 3 },
  { kind: 'song', title: 'Fără track-uri', minutes: 5, bpm: 70 },
  { kind: 'sermon', title: 'Predica', minutes: 35 },
  { kind: 'song', title: 'Final', trackSecs: 200, trackBpm: 100, bpm: 100 },
];

test('durations are written 0:45, 1:30, 12:05, 1:02:30; gaps under a minute in seconds', () => {
  assert.deepEqual([45, 60, 90, 725, 3750, 0, -3, 59.6].map(fmtDur), ['0:45', '1:00', '1:30', '12:05', '1:02:30', '0:00', '0:00', '1:00']);
  assert.deepEqual([8, 59.4, 75].map(fmtGap), ['8 s', '59 s', '1:15']);
});

test('a song lasts as long as its tracks; a moment without tracks as long as its planned minutes', () => {
  assert.deepEqual(itemLength(PROGRAM[0]), { len: 240, secs: 240, planned: false, trimA: 0, trimB: 0, rate: 1 });
  assert.equal(itemLength(PROGRAM[2]).len, 300); assert.ok(itemLength(PROGRAM[2]).planned);
  assert.equal(itemLength({ kind: 'other' }).len, 0, 'no minutes: zero, not NaN');
  // the program plays the tracks faster: 120 BPM tracks at 132 → 240 s become 218.18 s
  assert.ok(Math.abs(itemLength({ kind: 'song', trackSecs: 240, trackBpm: 120, bpm: 132 }).len - 240 / 1.1) < 1e-9);
  // trims cut the start and the end without touching the file
  assert.equal(itemLength({ kind: 'song', trackSecs: 240, tl: { trimA: 4, trimB: 6 } }).len, 230);
  assert.equal(itemLength({ kind: 'song', trackSecs: 10, tl: { trimA: 8, trimB: 9 } }).len, 0, 'trims never make it negative');
});

test('the program on one axis: starts, gaps, total; the first moment has no gap before it', () => {
  const items = PROGRAM.map((x, i) => i === 1 ? { ...x, tl: { gap: 8 } } : i === 0 ? { ...x, tl: { gap: 30 } } : x);
  const b = layout(items);
  assert.deepEqual(b.map(x => [x.start, x.end, x.gap]), [[0, 240, 0], [248, 428, 8], [428, 728, 0], [728, 2828, 0], [2828, 3028, 0]]);
  assert.equal(b[0].grid.bar, 2); assert.equal(b[3].grid, null, 'no bars on a sermon');
  const t = totals(b);
  assert.deepEqual([t.total, t.music, t.elapsed, t.remaining], [3028, 740, 0, 3028]);
  assert.equal(fmtDur(t.total), '50:28');
});

test('elapsed and remaining follow the moment on the screens (its tracks when they play)', () => {
  const b = layout(PROGRAM);
  const t = totals(b, { item: 1, since: 1000, now: 61000 });      // the prayer, one minute in
  assert.deepEqual([t.elapsed, t.remaining], [300, b[4].end - 300]);
  assert.equal(totals(b, { item: 0, since: 0, now: 0, trackTime: 30 }).elapsed, 30);
  assert.equal(totals(b, { item: 1, since: 1, now: 1e9 }).elapsed, 420, 'past its plan: stays at its end');
});

test('bars: each song starts at bar 1 on its own grid; the cursor says bar, song time and program time', () => {
  const g = songGrid(PROGRAM[0]);
  assert.deepEqual(barAt(2, g), { bar: 1, beat: 1 });
  assert.deepEqual(barAt(2 + 16 * 2 + 1.0, g), { bar: 17, beat: 3 });
  assert.deepEqual(barAt(0.6, g), { bar: 0, beat: 2 }, 'before bar 1: a count-in');
  assert.equal(barToSec(17, 3, g), 35);
  const b = layout(PROGRAM);
  assert.equal(cursorText(35, b), 'măsura 17.3 · 0:35 în cântare · 0:35 în program');
  assert.equal(cursorText(b[4].start + 42, b), `măsura ${barAt(42, b[4].grid).bar}.${barAt(42, b[4].grid).beat} · 0:42 în cântare · ${fmtDur(b[4].start + 42)} în program`);
  assert.equal(cursorText(300, b), '1:00 în moment · 5:00 în program', 'a prayer has no bars');
  const gap = layout([PROGRAM[0], { ...PROGRAM[1], tl: { gap: 10 } }]);
  assert.equal(cursorText(245, gap), 'pauză după „Lumina lumii” · 4:05 în program');
});

test('trims and tempo: program time inside a block ↔ time on its tracks', () => {
  const [b] = layout([{ kind: 'song', trackSecs: 240, trackBpm: 120, bpm: 132, tl: { trimA: 4 } }]);
  assert.ok(Math.abs(toTrack(10, b) - 15) < 1e-9);
  assert.ok(Math.abs(fromTrack(toTrack(10, b), b) - 10) < 1e-9);
  assert.equal(locate(-1, [b]).k, -1);
});

test('a selection shows its total: next to each other with the gaps, apart only their lengths', () => {
  const b = layout(PROGRAM.map((x, i) => i === 2 ? { ...x, tl: { gap: 5 } } : x));
  assert.equal(selectionText(b, [0, 2, 4]), '3 cântări · ' + fmtDur(240 + 300 + 200));
  assert.equal(selectionText(b, [1, 2]), '1 cântare, 1 moment · ' + fmtDur(180 + 5 + 300));
  assert.equal(selectionText(b, []), '');
});

test('the rulers\' steps grow as you zoom out, so the labels never touch', () => {
  assert.equal(timeStep(0.5), 300);      // a 50 min program in 1500 px: a label every 5 min (150 px)
  assert.equal(timeStep(20), 5);
  assert.equal(timeStep(0.001), 3600);
  assert.equal(barStep(40), 1); assert.equal(barStep(5), 8); assert.equal(barStep(0.2), 0, 'too small: no bar numbers');
});

test('zoom and scroll: around the mouse, never past the program, down to a few beats, back to the whole program', async () => {
  const { clampView, zoomAround, panBy, fitTo, reveal, MIN_VIEW } = await import('../public/program-timeline.js');
  const T = 3000;
  const v = zoomAround(null, T, 0.5, 0.25);                       // closer, the mouse at a quarter of the width
  assert.deepEqual(v, { a: 375, b: 1875 }, 'the time under the mouse (750 s) stays under it');
  assert.equal(zoomAround(v, T, 4, 0.5), null, 'zoomed out past the whole program: the whole program');
  assert.equal(zoomAround({ a: 100, b: 102 }, T, 0.01, 0.5).b - zoomAround({ a: 100, b: 102 }, T, 0.01, 0.5).a, MIN_VIEW);
  assert.deepEqual(panBy({ a: 100, b: 200 }, T, 50), { a: 150, b: 250 });
  assert.deepEqual(panBy({ a: 2900, b: 2990 }, T, 500), { a: 2910, b: 3000 }, 'stops at the end');
  assert.deepEqual(panBy({ a: 10, b: 110 }, T, -500), { a: 0, b: 100 }, 'stops at the start');
  assert.equal(panBy(null, T, 50), null);
  assert.deepEqual(fitTo(1000, 1200, T), { a: 992, b: 1208 }, 'double-click on a block: it fills the width');
  assert.equal(fitTo(0, T, T), null);
  assert.equal(clampView(5, 4, 0), null);
  // a song chosen in the list: brought into view, the zoom kept
  assert.deepEqual(reveal({ a: 0, b: 600 }, 100, 300, T), { a: 0, b: 600 }, 'already in view: nothing moves');
  assert.deepEqual(reveal({ a: 0, b: 600 }, 1000, 1200, T), { a: 636, b: 1236 });
  assert.deepEqual(reveal({ a: 0, b: 600 }, 1000, 1900, T), fitTo(1000, 1900, T), 'longer than the view: zoom out to it');
});
