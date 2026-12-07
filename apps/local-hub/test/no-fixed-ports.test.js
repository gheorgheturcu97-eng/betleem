// A test hub on a fixed port collides with another test run happening at the same time (several sessions test and
// publish on this Mac): the second hub cannot start and the test talks to the other run's hub. Use freePort().
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('🔌 no test starts a hub on a fixed port (use freePort() from free-port.js)', () => {
  const bad = [];
  for (const f of fs.readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.js'))) {
    fs.readFileSync(new URL(f, import.meta.url), 'utf8').split('\n').forEach((l, i) => {
      if (/localhost:\d{4,5}|127\.0\.0\.1:\d{4,5}|PORT\s*[:=]\s*['"]?\d{4,5}|\.listen\(\s*[1-9]\d{3,4}/.test(l) && !/45454|4545\b|lanOrigin|origin/i.test(l)) bad.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(bad, []);
});
