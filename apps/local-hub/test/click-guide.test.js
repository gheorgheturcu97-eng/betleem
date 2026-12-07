// ⏱ Click + Guide automat, A1–A2 (public/click-guide.js): the cases of docs/CLICK-GUIDE-AUTO.md 8.1 that need no audio analysis
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanMap, makeGrid, clickPlan, guidePlan, voiceName, voiceFileKey, voiceKeyOf, prepVoice, renderTracks, mapBadge, mapFromAls, CLICK_PEAK, VOICE_PEAK } from '../public/click-guide.js';
import { clickSample } from '../public/click-sounds.js';

const near = (a, b, e = 1e-6, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} ≠ ${b}`);

test('⏱ the map is cleaned: ranges, order, a first point at beat 0, meter from bar 1', () => {
  assert.equal(cleanMap(null), null); assert.equal(cleanMap({ tempo: [] }), null);
  const m = cleanMap({ tempo: [{ beat: 64, bpm: 120, ramp: true }, { beat: 0, bpm: 90, ramp: true }, { beat: 10, bpm: 999 }], meter: [{ bar: 13, beats: 7, unit: 8 }, { bar: 1, beats: 4 }, { bar: 5, beats: 40 }], offset: 2.5, src: 'click', conf: 0.934, preroll: 2, x: 1 });
  assert.deepEqual(m.tempo, [{ beat: 0, bpm: 90 }, { beat: 64, bpm: 120, ramp: true }]);
  assert.deepEqual(m.meter, [{ bar: 1, beats: 4, unit: 4 }, { bar: 13, beats: 7, unit: 8 }]);
  assert.equal(m.offset, 2.5); assert.equal(m.src, 'click'); assert.equal(m.conf, 0.93); assert.equal(m.preroll, 2); assert.equal(m.x, undefined);
});

test('⏱ (a) constant 127: beats, bars and the way back', () => {
  const g = makeGrid({ bpm: 127, beats: 4, offset: 1 });
  near(g.time(0), 1); near(g.time(4), 1 + 4 * 60 / 127); near(g.beatAt(g.time(13.5)), 13.5);
  assert.equal(g.barStart(1), 0); assert.equal(g.barStart(3), 8); assert.equal(g.barStart(0), -4);
  assert.deepEqual(g.barAt(9), { bar: 3, pos: 1, beats: 4, unit: 4 }); assert.equal(g.barAt(-1).bar, 0);
});

test('⏱ (b) a jump 90 → 120 at bar 17 and (c) a ramp 100 → 80 over the last 4 bars', () => {
  const g = makeGrid({ tempo: [{ beat: 0, bpm: 90 }, { beat: 64, bpm: 120 }], meter: [{ bar: 1, beats: 4 }] });
  near(g.time(64), 64 * 60 / 90); near(g.time(68), 64 * 60 / 90 + 2); near(g.beatAt(g.time(70)), 70);
  const r = makeGrid({ tempo: [{ beat: 0, bpm: 100 }, { beat: 32, bpm: 100 }, { beat: 48, bpm: 80, ramp: true }] });
  const d = r.time(48) - r.time(32);
  near(d, 60 / -1.25 * Math.log(80 / 100), 1e-9, 'the ramp, integrated');          // slope −1.25 bpm a beat
  assert.ok(d > 16 * 60 / 100 && d < 16 * 60 / 80);
  near(r.bpmAt(40), 90); near(r.beatAt(r.time(41.3)), 41.3, 1e-9);
});

test('⏱ (d) 4/4 with one bar of 2/4: the bars after it move by two beats; the click accents its 1', () => {
  const g = makeGrid({ tempo: [{ beat: 0, bpm: 130 }], meter: [{ bar: 1, beats: 4 }, { bar: 9, beats: 2 }, { bar: 10, beats: 4 }] });
  assert.equal(g.barStart(9), 32); assert.equal(g.barStart(10), 34); assert.equal(g.barStart(11), 38);
  const ticks = clickPlan(g, { from: g.time(30), to: g.time(39) - 0.01 }).map(x => x.up ? 'U' : 'd').join('');
  assert.equal(ticks, 'dd' + 'Ud' + 'Uddd' + 'U');                  // fast: quarters, UP on each bar's 1
});

test('⏱ the click: slow /4 in eighths UP on the quarters, fast /4 in quarters UP on 1, 6/8 UP on 1 and 4, without accent all alike', () => {
  const slow = clickPlan(makeGrid({ bpm: 90, beats: 4 }), { from: 0, to: 60 / 90 * 4 - 0.01 });
  assert.equal(slow.length, 8); assert.equal(slow.map(x => x.up ? 'U' : 'd').join(''), 'UdUdUdUd'); near(slow[1].t, 30 / 90);
  assert.equal(clickPlan(makeGrid({ bpm: 104, beats: 4 }), { to: 2.2 }).length, 8, '104 is still slow (Prințul păcii)');
  assert.equal(clickPlan(makeGrid({ bpm: 125, beats: 4 }), { to: 60 / 125 * 8 - 0.01 }).map(x => x.up ? 'U' : 'd').join(''), 'UdddUddd');
  assert.equal(clickPlan(makeGrid({ bpm: 156, beats: 6 }), { to: 60 / 156 * 6 - 0.01 }).map(x => x.up ? 'U' : 'd').join(''), 'UddUdd');
  assert.equal(clickPlan(makeGrid({ bpm: 160, beats: 6 }), { to: 60 / 160 * 6 - 0.01, accent: false }).map(x => x.up ? 'U' : 'd').join(''), 'UUUUUU');
});

test('⏱ the sound „Profesional”: ~12 ms, peak −5 dBFS, UP an octave above DOWN', () => {
  const sr = 48000, a = clickSample('profesional', true, sr), b = clickSample('profesional', false, sr);
  assert.equal(a.length, Math.round(0.012 * sr));
  near(Math.max(...a.map(Math.abs)), CLICK_PEAK, 0.003); near(Math.max(...b.map(Math.abs)), CLICK_PEAK, 0.003);
  const zc = x => { let n = 0; for (let i = 1; i < x.length; i++) if ((x[i - 1] < 0) !== (x[i] < 0)) n++; return n; };
  assert.ok(zc(a) > zc(b) * 1.6, 'higher on UP');
});

test('⏱ the names the guide says', () => {
  assert.equal(voiceName('Strofa 2'), 'Verse'); assert.equal(voiceName('Refren'), 'Chorus'); assert.equal(voiceName('Pre-refren'), 'Pre-Chorus');
  assert.equal(voiceName('Pre-Chorus'), 'Pre-Chorus'); assert.equal(voiceName('Final'), 'Ending'); assert.equal(voiceName('Modulație'), 'Key Change Up');
  assert.equal(voiceName('Interludiu'), 'Interlude'); assert.equal(voiceName('Bridge'), 'Bridge'); assert.equal(voiceName('Slide 4'), '');
  assert.equal(voiceFileKey('3.wav'), 'n3'); assert.equal(voiceFileKey('12.wav'), 'n12'); assert.equal(voiceFileKey('Pre-Chorus.wav'), voiceKeyOf('Pre-Chorus'));
  assert.equal(voiceFileKey('Key Change Up.wav'), voiceKeyOf(voiceName('modulatie')));
});

test('⏱ the guide: the name on 1 of the bar before, then 2 3 4; no room at the very start = no cue', () => {
  const g = makeGrid({ bpm: 90, beats: 4, offset: 60 / 90 * 8 }), bar = 60 / 90 * 4;   // two bars before the music
  const w = guidePlan(g, [{ bar: 1, name: 'Intro' }, { bar: 5, name: 'Strofa 1' }], { dur: () => 0.3 });
  assert.deepEqual(w.map(x => x.key), ['intro', 'n2', 'n3', 'n4', 'verse', 'n2', 'n3', 'n4']);
  near(w[0].t, bar); near(w[4].t, g.time(16 - 4)); near(w[1].t, bar + 60 / 90);
  near(w[1].until, w[2].t); near(w[3].until, w[4].t, 1e-9, 'a word stops where the next one starts');
  const none = guidePlan(makeGrid({ bpm: 90, beats: 4 }), [{ bar: 1, name: 'Intro' }, { bar: 3, name: 'Refren' }]);
  assert.equal(none[0].key, 'chorus', 'the first section with no room has no cue');
});

test('⏱ a long name swallows the numbers it covers (50 ms grace); a phrase is cut where the next one starts', () => {
  const g = makeGrid({ bpm: 120, beats: 4, offset: 4 });                // a beat = 0.5 s
  const w = guidePlan(g, [{ bar: 3, name: 'Instrumental' }], { dur: k => k === 'instrumental' ? 0.97 : 0.2 });
  assert.deepEqual(w.map(x => x.key), ['instrumental', 'n3', 'n4'], '„Instrumental … 3, 4”');
  const cut = guidePlan(g, [{ bar: 3, name: 'Verse' }, { bar: 4, name: 'Chorus' }], { dur: () => 0.2 });
  assert.deepEqual(cut.map(x => x.key), ['verse', 'n2', 'n3', 'n4', 'chorus', 'n2', 'n3', 'n4']);
  const two = guidePlan(g, [{ bar: 3, name: 'Verse' }, { bar: 3.5, name: 'Chorus' }].map(x => ({ ...x, bar: Math.floor(x.bar) })), { dur: () => 0.2 });
  assert.equal(two.length, 4);
});

test('⏱ (f) a fast 3/4 (bar under 1.4 s): a phrase of two bars, „2 … 6”; (e) 6/8 counts the eighths, a 7/8 bar its own', () => {
  const g = makeGrid({ bpm: 150, beats: 3, offset: 4 });               // a bar = 1.2 s
  const w = guidePlan(g, [{ bar: 5, name: 'Chorus' }], { dur: () => 0.2 });
  assert.deepEqual(w.map(x => x.key), ['chorus', 'n2', 'n3', 'n4', 'n5', 'n6']); near(w[0].t, g.time(g.barStart(5) - 6));
  const e = makeGrid({ tempo: [{ beat: 0, bpm: 156 }], meter: [{ bar: 1, beats: 6, unit: 8 }, { bar: 13, beats: 7, unit: 8 }, { bar: 14, beats: 6, unit: 8 }], offset: 6 });
  assert.equal(e.barStart(14), 12 * 6 + 7);
  const v = guidePlan(e, [{ bar: 14, name: 'Refren' }, { bar: 5, name: 'Strofa' }], { dur: () => 0.1 });
  assert.deepEqual(v.map(x => x.key), ['verse', 'n2', 'n3', 'n4', 'n5', 'n6', 'chorus', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7'], 'the 7/8 bar before the chorus counts to 7');
  assert.deepEqual(clickPlan(e, { from: e.time(72), to: e.time(79) - 0.01 }).map(x => x.up ? 'U' : 'd').join(''), 'Udddddd', 'the odd bar: UP only on its 1');
});

test('⏱ the tracks: click at −5 dBFS from 0:00, voices cut to their sound at −14 dBFS, each word where it belongs', () => {
  const rate = 8000, g = makeGrid({ bpm: 120, beats: 4, offset: 2 });
  const raw = new Float32Array(800); for (let i = 200; i < 800; i++) raw[i] = 0.5 * Math.sin(i / 3);
  const v = prepVoice(raw);
  assert.ok(v.length <= 601 && v.length >= 598, 'cut to where it starts'); near(Math.max(...v.map(Math.abs)), VOICE_PEAK, 1e-6);
  const voices = { chorus: v, n2: v, n3: v, n4: v };
  const r = renderTracks({ grid: g, sections: [{ bar: 2, name: 'Refren' }], voices, duration: 6, rate });
  assert.equal(r.click.length, 6 * rate);
  near(Math.max(...r.click.map(Math.abs)), CLICK_PEAK, 0.01); assert.ok(Math.max(...r.guide.map(Math.abs)) <= VOICE_PEAK + 1e-6);
  assert.equal(r.ticks[0].t, 0, 'the click from 0:00 (the grid reaches back before bar 1)');
  const at = Math.round(r.words[0].t * rate); assert.equal(r.words[0].t, 2); assert.ok(Math.abs(r.guide[at + 1]) > 0 && r.guide[at - 5] === 0);
});

test('⏱ the setlist row (5.6): „⚠ 127 (era 128)”, the meter if not 4/4, ↝ and ⌇ with where', () => {
  assert.deepEqual(mapBadge(null, 128), { text: '', tip: '' });
  assert.equal(mapBadge({ tempo: [{ beat: 0, bpm: 128 }] }, 128).text, '128 BPM');
  assert.equal(mapBadge({ tempo: [{ beat: 0, bpm: 127 }], was: 128 }, 127).text, '⚠ 127 (era 128)', 'the library tempo kept on the map');
  const w = mapBadge({ tempo: [{ beat: 0, bpm: 127 }] }, 128); assert.equal(w.text, '⚠ 127 (era 128)'); assert.match(w.tip, /128/);
  const x = mapBadge({ tempo: [{ beat: 0, bpm: 90 }, { beat: 64, bpm: 120 }], meter: [{ bar: 1, beats: 6, unit: 8 }, { bar: 9, beats: 7, unit: 8 }] }, 90);
  assert.equal(x.text, '90 BPM 6/8 ↝ ⌇'); assert.match(x.tip, /120 la măsura 11/); assert.match(x.tip, /7\/8 la măsura 9/);
});

test('⏱ an Ableton tempo becomes a map: a hold, a ramp, a jump; one tempo = no map; 6/8 counts eighths', () => {
  assert.equal(mapFromAls({ tempo: [{ beat: 0, bpm: 120 }], beats: 4 }), null);
  assert.equal(mapFromAls({ tempo: [{ beat: 0, bpm: 120 }, { beat: 64, bpm: 120 }], beats: 4 }), null);
  const m = mapFromAls({ tempo: [{ beat: 0, bpm: 100 }, { beat: 32, bpm: 100 }, { beat: 48, bpm: 80 }, { beat: 64, bpm: 80 }, { beat: 64, bpm: 120 }], beats: 4, unit: 4 });
  assert.deepEqual(m.tempo, [{ beat: 0, bpm: 100 }, { beat: 32, bpm: 100 }, { beat: 48, bpm: 80, ramp: true }, { beat: 64, bpm: 120 }]);
  assert.equal(m.src, 'ableton'); near(makeGrid(m).bpmAt(40), 90);
  const e = mapFromAls({ tempo: [{ beat: 0, bpm: 60 }, { beat: 24, bpm: 66 }], beats: 6, unit: 8 });
  assert.deepEqual(e.tempo, [{ beat: 0, bpm: 120 }, { beat: 48, bpm: 132, ramp: true }]); assert.deepEqual(e.meter[0], { bar: 1, beats: 6, unit: 8 });
});
