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
  assert.equal(songGrid({ trackBpm: 90, trackBeats: 3 }).beats, 3, 'a 3/4 song counts its own bars');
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

test('timeline settings: only known fields, in range; zeros and defaults left out', async () => {
  const { cleanTl, patchTl } = await import('../public/program-timeline.js');
  assert.equal(cleanTl(null), undefined); assert.equal(cleanTl({}), undefined); assert.equal(cleanTl({ gap: 0, fill: 'liniste' }), undefined);
  assert.deepEqual(cleanTl({ gap: 8.004, trimA: -3, trimB: 1e9, fadeIn: 'x', fadeOut: 99, fill: 'pad', padKey: 'F#m', after: 'continua', evil: '<b>' }),
    { gap: 8, trimB: 3600, fadeOut: 60, fill: 'pad', padKey: 'F#m', after: 'continua' });
  assert.deepEqual(cleanTl({ gap: -500, padKey: 'H', fill: 'boom', after: 'x' }), { gap: -30 }, 'a crossfade is at most 30 s');
  assert.deepEqual(patchTl({ gap: 8, fill: 'pad' }, { fill: 'liniste' }), { gap: 8 });
  assert.equal(patchTl({ trimA: 4 }, { trimA: 0 }), undefined, 'clearing the last setting: no tl at all');
});

test('crossfades only between two songs with tracks; fades fit inside the block; the gap says what fills it', async () => {
  const { gapText } = await import('../public/program-timeline.js');
  const A = { kind: 'song', title: 'A', trackSecs: 200 }, B = { kind: 'song', title: 'B', trackSecs: 100, key: 'D' };
  let b = layout([A, { ...B, tl: { gap: -8 } }]);
  assert.deepEqual([b[1].start, b[1].xfade, b[1].end], [192, 8, 292]);
  assert.equal(gapText(b[1]), 'crossfade 8 s');
  b = layout([A, { kind: 'song', title: 'Fără', minutes: 4, tl: { gap: -8 } }]);
  assert.deepEqual([b[1].gap, b[1].start], [0, 200], 'no tracks on one side: no overlap');
  b = layout([{ kind: 'prayer', minutes: 1 }, { ...B, tl: { gap: -8 } }]);
  assert.equal(b[1].gap, 0);
  b = layout([{ ...A, trackSecs: 5 }, { ...B, tl: { gap: -30 } }]);
  assert.equal(b[1].xfade, 5, 'never longer than the shorter song');
  b = layout([{ ...A, tl: { fadeIn: 150, fadeOut: 150 } }]);
  assert.deepEqual([b[0].fadeIn, b[0].fadeOut], [150, 50]);
  b = layout([A, { ...B, tl: { gap: 8, fill: 'pad' } }, { ...B, key: '', tl: { gap: 75, fill: 'pad', padKey: 'Eb' } }, { ...B, tl: { gap: 3, fill: 'nimic' } }]);
  assert.deepEqual(b.map(x => gapText(x)), ['', '8 s · pad D', '1:15 · pad Eb', '3 s · nimic']);
});

test('dragging: gaps to the second, trims to the beat, fades to the beat, minutes to the minute; Alt is free', async () => {
  const { dragGap, dragTrim, dragFade, dragMinutes } = await import('../public/program-timeline.js');
  assert.equal(dragGap(8, 2.4), 10); assert.equal(dragGap(8, 2.46, { alt: true }), 10.5);
  assert.equal(dragGap(3, -10), 0, 'no overlap when it is not allowed');
  assert.equal(dragGap(3, -10, { maxOverlap: 4 }), -4);
  const [s] = layout([{ kind: 'song', trackSecs: 240, trackBpm: 120, beatOffset: 0.2 }]);   // a beat = 0.5 s
  assert.equal(dragTrim(s, 'A', 3.1), 3.2, 'onto the beat (0.2 + 6 × 0.5)');
  assert.equal(dragTrim(s, 'A', 3.13, { alt: true }), 3.13);
  assert.equal(dragTrim(s, 'A', -9), 0);
  assert.equal(dragTrim(s, 'B', -10.1), 10.3, 'the end onto a beat: 229.9 → 229.7 (0.2 + 459 × 0.5)');
  assert.equal(dragTrim(s, 'A', 999), 239.5, 'at least one beat stays');
  assert.equal(dragFade(s, 'in', 1.3), 1.5); assert.equal(dragFade(s, 'out', 1.33, { alt: true }), 1.3);
  assert.equal(dragFade(s, 'in', -5), 0);
  assert.equal(dragMinutes(3, 50), 4); assert.equal(dragMinutes(3, 20, { alt: true }), 3.25); assert.equal(dragMinutes(1, -500), 0.25);
});

test('the timeline settings survive the program being edited in Planificare (only numbers and known words)', async () => {
  const { cleanItems } = await import('../src/plan.js');
  const [a, b] = cleanItems([{ kind: 'song', songId: 'x', tl: { gap: -4, trimA: 2.5, fill: 'pad', padKey: 'F#m', evil: { x: 1 }, after: '<script>', vamp: { a: 10, b: 20, x: 'no' } } }, { kind: 'prayer', tl: {} }]);
  assert.deepEqual(a.tl, { gap: -4, trimA: 2.5, fill: 'pad', padKey: 'F#m', vamp: { a: 10, b: 20 } });
  assert.equal(b.tl, undefined);
  const [c, d] = cleanItems([{ kind: 'song', tl: { vol: [[0, 1], [12.5, 0.4]] } }, { kind: 'song', tl: { vol: [[0, 2]], trimA: 1 } }]);
  assert.deepEqual(c.tl, { vol: [[0, 1], [12.5, 0.4]] }, 'the volume line goes with the program');
  assert.deepEqual(d.tl, { trimA: 1 }, 'a broken line is dropped, the rest stays');
});

test('playing through the program: where a song starts and stops, when it fades, what comes after it', async () => {
  const { playWindow, afterEnd, cursorToSong, vampOf, cleanTl } = await import('../public/program-timeline.js');
  const A = { kind: 'song', title: 'A', trackSecs: 200, trackBpm: 120, tl: { trimA: 4, trimB: 10, fadeOut: 3, after: 'continua' } };
  const B = { kind: 'song', title: 'B', trackSecs: 100, key: 'D', tl: { gap: 8, fill: 'pad', fadeIn: 2 } };
  const b = layout([A, B, { kind: 'prayer', minutes: 2 }, { kind: 'song', trackSecs: 50 }]);
  assert.deepEqual(playWindow(b[0], b[1]), { start: 4, end: 190, fadeIn: 0, fadeOut: 3, fadeOutAt: 187 });
  assert.deepEqual(afterEnd(b, 0), { mode: 'continua', next: 1, wait: 8, fill: 'pad', padKey: 'D', xfade: 0 });
  assert.equal(afterEnd(b, 1).mode, 'asteapta', 'waits by default');
  const c = layout([{ ...A }, { ...B, tl: { after: 'continua' } }, { kind: 'prayer', minutes: 2 }]);
  assert.deepEqual([afterEnd(c, 1).mode, afterEnd(c, 1).why], ['asteapta', 'moment'], 'never runs on into a moment without tracks');
  assert.equal(afterEnd(c, 2).mode, 'final');
  const x = layout([A, { ...B, tl: { gap: -6 } }]);
  assert.equal(playWindow(x[0], x[1]).fadeOut, 6, 'a crossfade fades the first one out at least that long');
  // the cursor: inside a song → there on its tracks; in a gap or a moment → the next song from its start
  assert.deepEqual(cursorToSong(10, b), { i: 0, trackT: 14 });
  assert.deepEqual(cursorToSong(b[1].start - 3, b), { i: 1, trackT: 0 });
  assert.deepEqual(cursorToSong(b[2].start + 5, b), { i: 3, trackT: 0 });
  assert.equal(cursorToSong(1e6, b), null);
  // the end loop: set by hand, else the last section, else the last 4 bars, else the last 8 s
  assert.deepEqual(cleanTl({ vamp: { a: 150, b: 166 } }), { vamp: { a: 150, b: 166 } });
  assert.equal(cleanTl({ vamp: { a: 5, b: 5.1 } }), undefined);
  const v = layout([{ ...A, tl: { ...A.tl, vamp: { a: 150, b: 166 } } }])[0];
  assert.deepEqual(vampOf(v), { a: 150, b: 166, how: 'pusă' });
  assert.deepEqual(vampOf(b[0], [{ start: 30, end: 60, label: 'V' }, { start: 170, end: 200, label: 'Outro' }]), { a: 170, b: 190, how: 'secțiunea', label: 'Outro' });
  assert.deepEqual(vampOf(b[0]), { a: 182, b: 190, how: '4 măsuri' }, 'bar lines every 2 s: the end (190) is one');
  assert.deepEqual(vampOf(layout([{ ...A, tl: { trimB: 11 } }])[0]), { a: 180, b: 188, how: '4 măsuri' }, 'end at 189: the bar line before it (188)');
  assert.deepEqual(vampOf(layout([{ kind: 'song', trackSecs: 30 }])[0]), { a: 22, b: 30, how: '8 s' });
});

// ---- point 9, step 1: the program's volume line under a song
import { cleanTl as cleanTl9, cleanVol, envAt, addVolPoint, moveVolPoint, removeVolPoint, snapVolTime, volText, MAX_VOL_POINTS, layout as layout9 } from '../public/program-timeline.js';

test('〰 the volume line: cleaned (sorted, 0..1, at most 32 points); 100 % everywhere = no line', () => {
  assert.deepEqual(cleanVol([[10, 0.5], [2, 1.7], ['x', 1], [5, -1], null]), [[2, 1], [5, 0], [10, 0.5]]);
  assert.equal(cleanVol([[1, 1], [9, 1]]), undefined, 'a line that changes nothing is not kept');
  assert.equal(cleanVol('rău'), undefined);
  assert.equal(cleanVol(Array.from({ length: 50 }, (_, k) => [k, 0.5])).length, MAX_VOL_POINTS);
  assert.deepEqual(cleanTl9({ fadeIn: 2, vol: [[4, 0.3]] }), { fadeIn: 2, vol: [[4, 0.3]] });
  assert.deepEqual(cleanVol([[3, 1], [3, 0.2]]), [[3, 1], [3, 0.2]], 'two points at the same time keep their order (a jump)');
  const b = layout9([{ kind: 'song', trackSecs: 60, tl: { vol: [[0, 1], [10, 0.5]] } }])[0];
  assert.deepEqual(b.vol, [[0, 1], [10, 0.5]], 'the block carries its line');
});

test('〰 the level at a time: straight lines between points, flat at the ends, a jump at a double point', () => {
  const v = [[10, 1], [20, 0.5], [30, 0.5], [30, 0.1]];
  assert.equal(envAt(null, 5), 1, 'no line = 100 %');
  assert.equal(envAt(v, 0), 1, 'before the first point: its level');
  assert.equal(envAt(v, 15), 0.75);
  assert.equal(envAt(v, 25), 0.5);
  assert.equal(envAt(v, 30), 0.1, 'at the jump: the new level');
  assert.equal(envAt(v, 99), 0.1, 'after the last point: its level');
});

test('〰 points: added on the line, moved between neighbours and inside the song, taken away', () => {
  let { vol, k } = addVolPoint([[0, 1], [20, 0.5]], 10);
  assert.deepEqual(vol, [[0, 1], [10, 0.75], [20, 0.5]]); assert.equal(k, 1, 'a click on the line: a point where the line already is');
  ({ vol, k } = addVolPoint(vol, 30, 0.2)); assert.equal(k, 3); assert.deepEqual(vol.at(-1), [30, 0.2]);
  assert.deepEqual(moveVolPoint(vol, 1, 50, 2), [[0, 1], [20, 1], [20, 0.5], [30, 0.2]], 'not past the next point, not above 100 %');
  assert.deepEqual(moveVolPoint(vol, 3, 99, -1, 40)[3], [40, 0], 'not past the end of the song, not below 0');
  assert.deepEqual(removeVolPoint(vol, 1), [[0, 1], [20, 0.5], [30, 0.2]]);
  assert.equal(addVolPoint(Array.from({ length: 32 }, (_, j) => [j, 0.5]), 40).k, -1, 'at most 32 points');
});

test('〰 a point lands on the beat of the song (Alt = free); the level in words', () => {
  const b = layout9([{ kind: 'song', trackSecs: 120, trackBpm: 120, beatOffset: 1, tl: { trimA: 0.3 } }])[0];  // beats every 0.5 s from 1 s
  assert.equal(snapVolTime(2.08, b), 2.2, '2.38 s on the tracks → the beat at 2.5 s = 2.2 s in the block (it starts 0.3 s in)');
  assert.equal(snapVolTime(2.08, b, { alt: true }), 2.08);
  assert.equal(snapVolTime(500, b), b.len, 'never past the end');
  assert.equal(volText(1), '100 % · 0 dB'); assert.equal(volText(0.5), '50 % · −6,0 dB'); assert.equal(volText(0), '0 % · liniște');
});
