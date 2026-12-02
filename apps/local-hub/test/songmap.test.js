// MD&TRACK etapa 8 (2026-12-02): the Song Map: sections on bars, slides on bar lines, source / confidence / lock kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import { barBeat, slideStarts, buildCues, songMap, unsure } from '../public/songmap.js';

const G = { bar: 2, beats: 4, off: 1 };                // 120 BPM, bar 1 at 1 s
test('bar.beat on the grid', () => {
  assert.deepEqual(barBeat(1, G), { bar: 1, beat: 1 }); assert.deepEqual(barBeat(17.5, G), { bar: 9, beat: 2 });
  assert.equal(barBeat(3, null), null);
});

test('the slides of a section start on bar lines (8 bars, 3 slides → bars 0, 3, 5); without a grid, evenly in seconds', () => {
  assert.deepEqual(slideStarts(3, 19, 3, G), [3, 9, 13]);
  assert.deepEqual(slideStarts(3, 19, 4, null), [3, 7, 11, 15]);
  assert.deepEqual(slideStarts(3, 5, 3, G), [3, 3 + 2 / 3, 3 + 4 / 3], 'shorter than a bar per slide: seconds');
});

test('marks → cues → map: the same sections back, with bars, source, confidence and lock; hand-moved slides stay', () => {
  const starts = [0, 2, 5], total = 7, names = [{ p: 0, label: 'Strofa 1' }, { p: 1, label: 'Refren' }, { p: 2, label: 'Strofa 2' }];
  const marks = [{ t: 3, p: 0, conf: 0.9, src: 'ghid' }, { t: 19, p: 1, conf: 0.4, src: 'muzica' }, { t: 35, p: 2, lock: true, src: 'mana' }];
  const other = [{ t: 60, slide: 0, song: 'x', label: 'Alt cântec' }];
  let cues = buildCues(marks, { starts, total, duration: 70, grid: G, other });
  assert.deepEqual(cues.filter(c => !c.song).map(c => [c.t, c.slide]), [[3, 0], [11, 1], [19, 2], [25, 3], [29, 4], [35, 5], [47.5, 6]], 'the last section ends at the other song (60 s): 12.5 bars, so seconds');
  assert.ok(cues.some(c => c.song), 'a part of another song stays');
  cues = buildCues(marks, { starts, total, duration: 70, grid: G, other, fixed: [{ slide: 3, t: 23, fix: true }, { slide: 1, t: 30, fix: true }] });
  assert.equal(cues.find(c => c.slide === 3).t, 23, 'moved by hand: kept'); assert.equal(cues.find(c => c.slide === 1).t, 11, 'outside its section: ignored');
  const map = songMap(cues, { names, starts, duration: 70, grid: G });
  assert.deepEqual(map.map(s => [s.label, s.bar, s.beat, s.bars, s.src, s.conf, s.lock]),
    [['Strofa 1', 2, 1, 8, 'ghid', 0.9, false], ['Refren', 10, 1, 8, 'muzica', 0.4, false], ['Strofa 2', 18, 1, 18, 'mana', null, true]]);
  assert.deepEqual(map[1].slides.map(x => [x.slide, x.t, x.fix]), [[2, 19, false], [3, 23, true], [4, 29, false]]);
  assert.deepEqual(map.map(unsure), [false, true, false], 'under 50 % and not locked: to check');
});

test('old cues (before the map: no mark, no meta) still make a map', () => {
  const map = songMap([{ t: 2, slide: 0 }, { t: 6, slide: 1 }, { t: 10, slide: 2 }], { names: [{ p: 0, label: 'A' }, { p: 1, label: 'B' }], starts: [0, 2], duration: 20, grid: null });
  assert.deepEqual(map.map(s => [s.label, s.t, s.bar, s.slides.length]), [['A', 2, null, 2], ['B', 10, null, 1]]);
});
