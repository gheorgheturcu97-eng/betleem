// Every inline <script> of the pages must at least parse: a misplaced line once shipped `await` inside a plain
// function in control.html and the whole Live / MD&TRACK page stopped working (2026.12.2.11). `node --check` per block.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const PUB = path.join(import.meta.dirname, '../public');
test('the inline scripts of every page parse', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-'));
  for (const f of fs.readdirSync(PUB).filter(f => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(PUB, f), 'utf8');
    let k = 0;
    for (const m of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
      const attrs = m[1] || '', code = m[2];
      if (/\ssrc=/.test(attrs) || !code.trim() || /type="(application\/json|text\/template)"/.test(attrs)) continue;
      const file = path.join(dir, `${f}.${k++}.${/type="module"/.test(attrs) ? 'mjs' : 'cjs'}`);
      fs.writeFileSync(file, code);
      const r = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
      assert.equal(r.status, 0, `${f} script ${k}: ${r.stderr.split('\n').slice(0, 6).join('\n')}`);
    }
  }
  fs.rmSync(dir, { recursive: true, force: true });
});
