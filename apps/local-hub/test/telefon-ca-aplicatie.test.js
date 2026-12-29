// 📱 29 Dec 2026: in the phone app Reverb behaves like an app (no stretching past the ends, no word selection on a long
// press, no zoom, the start sign instead of „Se încarcă…”). Only in the copy that goes inside the app; the look is untouched.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { prepare } from '../../mobile/scripts/prepare-www.mjs';

const ROOT = path.join(import.meta.dirname, '..', '..'), read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const have = fs.existsSync(path.join(ROOT, 'mobile', 'node_modules', '@supabase', 'supabase-js'));

test('the app copy is marked and gets the behaviour file; the browser page gets neither', { skip: !have && 'apps/mobile: npm install not run' }, () => {
  const to = fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-www-'));
  try {
    prepare(path.join(ROOT, 'web'), to);
    const html = fs.readFileSync(path.join(to, 'index.html'), 'utf8');
    assert.match(html, /<html lang="ro" class="native">/);
    assert.match(html, /<link rel="stylesheet" href="core\/native\.css">\s*<\/head>/, 'last in the head: after the page’s own styles');
    assert.match(html, /name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"/);
    assert.ok(fs.existsSync(path.join(to, 'core', 'native.css')));
  } finally { fs.rmSync(to, { recursive: true, force: true }); }
  const web = read('web', 'index.html');
  assert.doesNotMatch(web, /class="native"|native\.css|user-scalable/);
  assert.doesNotMatch(read('web', 'sw.js'), /native\.css/);
});

test('the behaviour file: every rule only under html.native, and it changes how things behave, not how they look', () => {
  const css = read('web', 'core', 'native.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim(), body: m[2] }));
  assert.ok(rules.length >= 6);
  for (const r of rules) for (const s of r.sel.split(',')) assert.match(s.trim(), /^html\.native\b/, s);
  assert.match(css, /html\.native, html\.native body \{ overscroll-behavior: none; \}/);
  assert.match(css, /html\.native body \{[^}]*user-select: none;[^}]*-webkit-touch-callout: none;[^}]*touch-action: manipulation;/);
  assert.match(css, /html\.native input, html\.native textarea,[^{]*\{[^}]*user-select: text;/, 'where you write, the text can still be selected');
  assert.match(css, /html\.native #vWait:not\(\[hidden\]\) \{[^}]*position: fixed;[^}]*background: #0b0b0c url\(/, 'the start: the same sign and colour as the phone’s start screen');
  // nothing that would be a redesign: no fonts, no sizes of text (but the hidden words of the start), no borders, radii or shadows
  for (const r of rules.filter(r => !r.sel.includes('#vWait'))) assert.doesNotMatch(r.body, /(^|[;\s])(font|color|background|border|border-radius|box-shadow|padding|margin|width|height)\s*:/, r.sel);
});

test('the small tap in the hand when the zone changes: only in the app, and it can never stop the tap', () => {
  const html = read('web', 'index.html');
  assert.match(html, /const tick = \(\) => \{ try \{ if \(NATIVE\) window\.Capacitor\.nativePromise\?\.\('Haptics', 'impact', \{ style: 'LIGHT' \}\)\?\.catch\?\.\(\(\) => \{\}\); \} catch \{\} \};/);
  assert.match(html, /const same = b\.classList\.contains\('on'\); if \(!same\) tick\(\);\s+rvGo\(b\.dataset\.tab, same \? 'home' : RV\.page\[b\.dataset\.tab\] \|\| 'home'\);/, 'the tap comes before the menu changes (29 dec. 2026: the five menus)');
  assert.ok(Object.keys(JSON.parse(read('mobile', 'package.json')).dependencies).includes('@capacitor/haptics'));
});
