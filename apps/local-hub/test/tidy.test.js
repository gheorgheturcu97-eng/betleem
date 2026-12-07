import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import zlib from 'node:zlib';
import { tidyCopies } from '../src/tidy.js';

test('🧹 old library copies: the 10 newest stay, the older ones are packed (never deleted), the library itself is never touched', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'tidy-'));
  const body = JSON.stringify({ songs: Array.from({ length: 200 }, (_, i) => ({ id: i, title: 'Cântare ' + i, body: 'text '.repeat(50) })) });
  for (let i = 0; i < 14; i++) { const f = path.join(d, `library.backup-${1000 + i}.json`); fs.writeFileSync(f, body); fs.utimesSync(f, new Date(2026, 10, i + 1), new Date(2026, 10, i + 1)); }
  fs.writeFileSync(path.join(d, 'library.json'), body); fs.writeFileSync(path.join(d, 'settings.json'), '{}');
  const r = tidyCopies(d);
  assert.equal(r.packed, 4); assert.equal(r.errors, 0); assert.ok(r.freed > 0);
  const left = fs.readdirSync(d);
  assert.equal(left.filter(f => f.endsWith('.json.gz')).length, 4);
  assert.ok(left.includes('library.backup-1013.json'), 'the newest stays as it was');
  assert.ok(!left.includes('library.backup-1000.json'), 'the oldest is packed');
  assert.equal(zlib.gunzipSync(fs.readFileSync(path.join(d, 'library.backup-1000.json.gz'))).toString(), body, 'and opens back identical');
  assert.ok(left.includes('library.json') && left.includes('settings.json'), 'the library and the settings are never touched');
  assert.equal(tidyCopies(d).packed, 0, 'twice changes nothing');
});
