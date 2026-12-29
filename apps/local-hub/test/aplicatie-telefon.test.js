// 📱 M1 (29 Dec 2026): the phone app (apps/mobile) is only a Capacitor shell around Reverb online (apps/web). One code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { prepare, SKIP } from '../../mobile/scripts/prepare-www.mjs';

const ROOT = path.join(import.meta.dirname, '..', '..'), MOB = path.join(ROOT, 'mobile'), WEB = path.join(ROOT, 'web');
const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');

test('the shell: id, name and colours as agreed, the same on iPhone and Android', () => {
  const cfg = JSON.parse(read(MOB, 'capacitor.config.json')), man = JSON.parse(read(WEB, 'manifest.webmanifest'));
  assert.equal(cfg.appId, 'com.reverbw.app'); assert.equal(cfg.appName, 'Reverb'); assert.equal(cfg.webDir, 'www');
  assert.equal(cfg.backgroundColor, man.background_color, 'the colour of the start screen is the one in the manifest');
  assert.equal(cfg.server, undefined, 'the app opens its own copy of the page, not an address');
  assert.match(read(MOB, 'ios', 'App', 'App.xcodeproj', 'project.pbxproj'), /PRODUCT_BUNDLE_IDENTIFIER = com\.reverbw\.app;/);
  assert.match(read(MOB, 'ios', 'App', 'App', 'Info.plist'), /<key>CFBundleDisplayName<\/key>\s*<string>Reverb<\/string>/);
  assert.match(read(MOB, 'android', 'app', 'build.gradle'), /applicationId "com\.reverbw\.app"/);
  assert.match(read(MOB, 'android', 'app', 'src', 'main', 'res', 'values', 'strings.xml'), /<string name="app_name">Reverb<\/string>/);
  assert.match(read(MOB, 'android', 'app', 'src', 'main', 'res', 'values', 'ic_launcher_background.xml'), /#12110F/);
  for (const f of ['ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', 'ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png',
    'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', 'android/app/src/main/res/drawable-port-xxhdpi/splash.png']) assert.ok(fs.statSync(path.join(MOB, f)).size > 1000, f);
});

test('one code: www is a copy of apps/web made at build time, never written by hand and never in git', () => {
  const to = fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-www-'));
  try {
    const n = prepare(WEB, to);
    assert.ok(n > 20);
    for (const f of ['index.html', 'reverb-config.js', 'core/song.js', 'icons.css', 'manifest.webmanifest']) assert.ok(fs.existsSync(path.join(to, f)), f);
    assert.equal(read(to, 'core', 'song.js'), read(WEB, 'core', 'song.js'), 'the files are taken as they are (index.html: only two addresses, see telefon-fara-internet.test.js)');
    for (const s of SKIP) assert.ok(!fs.existsSync(path.join(to, s)), s + ' belongs to the site only');
  } finally { fs.rmSync(to, { recursive: true, force: true }); }
  const ig = read(MOB, '.gitignore').split('\n'); assert.ok(ig.includes('www/') && ig.includes('node_modules/'));
  assert.ok(!fs.existsSync(path.join(ROOT, 'ios')), 'the old iPhone app (a door to m.html) is replaced, not kept beside this one');
  const pkg = JSON.parse(read(MOB, 'package.json'));
  assert.deepEqual(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter(d => !d.startsWith('@capacitor/')), ['@supabase/supabase-js'], 'Capacitor, and the library the page already uses (put inside the app)');
  assert.doesNotMatch(read(WEB, 'index.html'), /from ['"]@capacitor|capacitor\.js/, 'no new framework in apps/web');
});

test('no signing keys in the project', () => {
  const bad = []; const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === 'www') continue; const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else if (/\.(jks|keystore|p12|p8|mobileprovision|cer)$/i.test(e.name) || e.name === 'google-services.json' || e.name === 'GoogleService-Info.plist') bad.push(p); } };
  walk(MOB); assert.deepEqual(bad, []);
  assert.doesNotMatch(read(MOB, 'android', 'app', 'build.gradle'), /storePassword|keyPassword/);
});

test('in the app, the links people send are the public ones; in a browser nothing changes', () => {
  const html = read(WEB, 'index.html');
  assert.match(html, /const NATIVE = !!window\.Capacitor\?\.isNativePlatform\?\.\(\);/);
  assert.match(html, /const HOME = NATIVE \? 'https:\/\/app\.reverbw\.com\/' : location\.origin \+ location\.pathname;/);
  assert.match(html, /const myLink = token => HOME \+ '#t=' \+ token;/);
});
