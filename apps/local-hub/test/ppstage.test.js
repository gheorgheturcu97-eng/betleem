import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readStageLayouts } from '../src/ppconfig.js';

// a tiny StageLayoutDocument written by hand (protobuf): one layout "Trupa" with the current slide text and a clock
const vint = n => { const o = []; while (n > 127) { o.push((n & 127) | 128); n >>>= 7; } o.push(n); return Buffer.from(o); };
const key = (n, wt) => vint(n * 8 + wt);
const msg = (n, ...parts) => { const b = Buffer.concat(parts); return Buffer.concat([key(n, 2), vint(b.length), b]); };
const s = (n, t) => msg(n, Buffer.from(t));
const d = (n, v) => { const b = Buffer.alloc(8); b.writeDoubleLE(v); return Buffer.concat([key(n, 1), b]); };
const f = (n, v) => { const b = Buffer.alloc(4); b.writeFloatLE(v); return Buffer.concat([key(n, 5), b]); };
const i = (n, v) => Buffer.concat([key(n, 0), vint(v)]);
const color = (n, r, g, b) => msg(n, f(1, r), f(2, g), f(3, b), f(4, 1));
const el = (x, y, w, h, link, extra = Buffer.alloc(0)) => msg(1, msg(1, s(2, 'el'), msg(3, msg(1, d(1, x), d(2, y)), msg(2, d(1, w), d(2, h))),
  msg(13, msg(3, msg(1, s(1, 'Arial-BoldMT'), d(2, 108)), color(3, 1, 1, 1), msg(6, i(1, 2))), i(6, 1), i(7, 3)), extra), link);
const doc = msg(2, s(2, 'Trupa'), msg(3, el(0, 0, 1920, 540, msg(6, msg(10))), el(1440, 960, 480, 120, msg(6, msg(4, s(1, '${clock}')))), color(5, 0, 0, 0), msg(6, d(1, 1920), d(2, 1080))));

test('readStageLayouts: a ProPresenter stage layout → a Reverb arrangement', () => {
  const [l] = readStageLayouts(doc);
  assert.equal(l.name, 'Trupa'); assert.equal(l.bg, '#000000');
  const [clock, now] = l.els;                                     // ProPresenter draws the first on top: reversed here
  assert.equal(now.type, 'now'); assert.deepEqual([now.x, now.y, now.w, now.h], [0, 0, 100, 50]);
  assert.equal(now.size, 10); assert.equal(now.align, 'center'); assert.equal(now.fit, 'fill'); assert.equal(now.font, 'Arial'); assert.equal(now.bold, true);
  assert.equal(clock.type, 'clock'); assert.deepEqual([clock.x, clock.y, clock.w, clock.h], [75, 88.9, 25, 11.1]);
});
