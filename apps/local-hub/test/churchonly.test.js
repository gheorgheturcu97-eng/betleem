import { test } from 'node:test';
import assert from 'node:assert/strict';
import { churchOnly } from '../src/zones.js';

test('💡 etapa 11: luminile și MD se comandă doar din rețeaua bisericii', () => {
  for (const t of ['lightScene', 'md', 'dmxGo', 'dmxBlackout', 'dmxMaster']) {
    assert.equal(churchOnly(t, { viaDoor: false, lan: true }), '', t + ' din Wi-Fi-ul bisericii');
    assert.match(churchOnly(t, { viaDoor: true, lan: true }), /doar din rețeaua bisericii/, t + ' prin ușa de internet');
    assert.match(churchOnly(t, { viaDoor: false, lan: false }), /doar din rețeaua bisericii/, t + ' din altă rețea');
  }
  assert.equal(churchOnly('dmxScene', { viaDoor: true, lan: false }), '', 'scenele se pot edita și de acasă');
  assert.equal(churchOnly('go', { viaDoor: true, lan: false }), '', 'slide-urile nu sunt atinse aici');
  assert.equal(churchOnly('lightScene', undefined), '', 'macro-urile și asistentul de pe calculator');
});
