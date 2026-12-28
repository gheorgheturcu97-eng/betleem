// ⏯ the clock of the film on the screens (public/film.js): what every button does, and what the screen with the sound may change
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isFilm, filmOf, filmKey, filmPos, filmStart, filmNone, filmCmd, filmHold, filmReport } from '../public/film.js';

const T0 = 1_000_000, K = 'a|0|/media/film.mp4';

test('which slide is a film, and when it is another showing', () => {
  assert.ok(isFilm('/media/Film.MP4') && isFilm('x.mov') && isFilm('x.m4v') && isFilm('x.webm'));
  assert.ok(!isFilm('/media/poza.jpg') && !isFilm('') && !isFilm(null));
  assert.equal(filmOf({ image: '/media/f.mp4' }), '/media/f.mp4');
  assert.equal(filmOf({ image: '/api/yt/thumb/abc', yt: 'abc' }), 'yt:abc');
  assert.equal(filmOf({ image: '/media/p.png' }), ''); assert.equal(filmOf(null), '');
  assert.equal(filmKey('a', 0, ''), '', 'no film: no key');
  assert.notEqual(filmKey('a', 0, 'f.mp4'), filmKey('a', 1, 'f.mp4'), 'the same film on the next slide starts again');
  assert.notEqual(filmKey('a', 0, 'f.mp4'), filmKey('b', 0, 'f.mp4'), 'the same film in another moment starts again');
});

test('a new film starts from 0 and plays; the place moves with time and stops at the end', () => {
  const v = filmStart(K, false, T0);
  assert.deepEqual([v.base, v.paused, v.ended, v.cmd], [0, false, false, 'start']);
  assert.equal(filmPos(v, T0 + 2500), 2.5);
  assert.equal(filmPos({ ...v, dur: 8 }, T0 + 60_000), 8, 'never past the end');
  assert.equal(filmPos(filmNone(false), T0), 0);
});

test('pause keeps the place, play goes on from there, ±10 s and the bar move it', () => {
  let v = filmStart(K, false, T0);
  v = filmCmd(v, { cmd: 'pause' }, T0 + 4000); assert.ok(v.paused); assert.equal(filmPos(v, T0 + 9000), 4, 'paused: the place stays');
  v = filmCmd(v, { cmd: 'seek', by: -10 }, T0 + 9000); assert.equal(v.base, 0); assert.ok(v.paused, 'still paused');
  v = filmCmd(v, { cmd: 'seek', t: 30 }, T0 + 9000); assert.equal(v.base, 30);
  v = filmCmd(v, { cmd: 'toggle' }, T0 + 10_000); assert.equal(v.paused, false); assert.equal(v.cmd, 'play');
  assert.equal(filmPos(v, T0 + 12_000), 32);
  v = filmCmd(v, { cmd: 'toggle' }, T0 + 12_000); assert.ok(v.paused); assert.equal(v.cmd, 'pause');
  v = filmCmd({ ...v, dur: 40 }, { cmd: 'seek', t: 999 }, T0 + 12_000); assert.ok(v.base < 40 && v.base > 39, 'the bar cannot go past the end');
  assert.equal(filmCmd(filmNone(false), { cmd: 'play' }, T0).key, '', 'no film on the screens: the buttons do nothing');
});

test('▶ on a film that ended starts it again from the beginning (27 Dec: it did nothing)', () => {
  let v = { ...filmStart(K, false, T0), dur: 8 };
  v = filmReport(v, { key: K, t: 8, dur: 8, ended: true }, T0 + 8100);
  assert.deepEqual([v.ended, v.paused, v.base], [true, true, 8]);
  const again = filmCmd(v, { cmd: 'toggle' }, T0 + 20_000);
  assert.deepEqual([again.base, again.paused, again.ended, again.cmd], [0, false, false, 'restart']);
  assert.equal(filmCmd(v, { cmd: 'play' }, T0 + 20_000).cmd, 'restart');
  const back = filmCmd(v, { cmd: 'seek', t: 3 }, T0 + 20_000); assert.equal(back.ended, false); assert.equal(back.base, 3);
  // the clock ran past the end and no screen said so (a hall in a plain browser): ▶ still starts it again
  const silent = { ...filmStart(K, false, T0), dur: 8 };
  assert.equal(filmCmd(silent, { cmd: 'play' }, T0 + 60_000).cmd, 'restart');
});

test('the screen with the sound leads: the clock waits for a film that loaded late, another film is not heard', () => {
  const v = filmStart(K, false, T0);
  const late = filmReport(v, { key: K, t: 0.02, dur: 20 }, T0 + 1500);          // the film needed 1,5 s to load
  assert.equal(late.dur, 20); assert.ok(Math.abs(filmPos(late, T0 + 1500) - 0.02) < .001, 'the clock goes back to the film, the beginning is not skipped');
  assert.equal(late.cmd, 'start'); assert.equal(late.at, v.at, 'not an order: the screens do not jump again');
  const same = filmReport(late, { key: K, t: 1.1, dur: 20 }, T0 + 2600);
  assert.equal(same, late, 'in step (under 0,25 s): nothing changes, nothing is sent');
  assert.equal(filmReport(late, { key: 'x|0|alt.mp4', t: 9, dur: 5, ended: true }, T0 + 2000), late, 'a report about another film is ignored');
  const paused = filmCmd(late, { cmd: 'pause' }, T0 + 3000);
  assert.equal(filmReport(paused, { key: K, t: 9, dur: 20 }, T0 + 4000), paused, 'paused: the buttons decide, not the screen');
});

test('black screens: the film waits where it was', () => {
  const v = filmStart(K, false, T0), h = filmHold(v, T0 + 5000);
  assert.ok(h.paused); assert.equal(h.base, 5);
  assert.equal(filmHold(h, T0 + 9000), h, 'already waiting');
  assert.equal(filmCmd(h, { cmd: 'play' }, T0 + 9000).base, 5, '▶ goes on from there');
});
