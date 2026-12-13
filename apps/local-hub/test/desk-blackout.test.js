import test from 'node:test';
import assert from 'node:assert/strict';
import { deskSafe, isDeskBlackout, DESK_BLACKOUT_NOTE } from '../public/lights.js';

test('pupitrul de lumini: Reverb nu trimite niciodată nota de BLACKOUT (126)', () => {
  assert.equal(DESK_BLACKOUT_NOTE, 126);
  const msgs = [{ type: 'note', ch: 1, n: 0, v: 127 }, { type: 'note', ch: 1, n: 126, v: 127 }, { type: 'note', ch: 5, n: '126', v: 0 },
    { type: 'cc', ch: 1, n: 126, v: 127 }, { type: 'note', ch: 1, n: 120, v: 127 }];
  const ok = deskSafe(msgs);
  assert.equal(ok.length, 3);
  assert.ok(!ok.some(isDeskBlackout));
  assert.ok(ok.some(m => m.type === 'cc' && m.n === 126), 'un CC 126 nu e blackout, rămâne');
  assert.deepEqual(deskSafe(), []);
});
