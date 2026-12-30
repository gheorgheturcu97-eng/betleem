// 🔗 M2d (29 Dec 2026): a Reverb link tapped on the phone opens the app. Invented values only: no real link, token, team or key.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appLink, appleFile, androidFile, PATHS } from '../../web/core/applink.js';
import { makeLinks } from '../../mobile/scripts/make-links.mjs';
import { SKIP } from '../../mobile/scripts/prepare-www.mjs';

const ROOT = path.join(import.meta.dirname, '..', '..'), read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const TOKEN = 'proba_PROBA-proba_PROBA-1234', CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ', PRINT = Array.from({ length: 32 }, (_, i) => (i + 16).toString(16).toUpperCase()).join(':');

test('which links the app takes, and what it reads from them', () => {
  assert.deepEqual(appLink('https://app.reverbw.com/#t=' + TOKEN), { t: TOKEN });
  assert.deepEqual(appLink('https://app.reverbw.com/index.html#t=' + TOKEN), { t: TOKEN });
  assert.deepEqual(appLink('https://app.reverbw.com/#leaga=' + CODE.toLowerCase()), { leaga: CODE }, 'the code of a computer, as the page itself reads it');
  assert.deepEqual(appLink('https://app.reverbw.com/'), {}, 'ours, nothing to do: the app just opens');
  assert.deepEqual(appLink('https://app.reverbw.com/#t=scurt'), {}, 'not a link of ours: nothing is tried with it');
  for (const bad of ['http://app.reverbw.com/#t=' + TOKEN, 'https://app.reverbw.com.exemplu.ro/#t=' + TOKEN, 'https://exemplu.ro/#t=' + TOKEN, 'reverb://app.reverbw.com/#t=' + TOKEN,
    'https://app.reverbw.com/telecomanda/#t=' + TOKEN, 'https://app.reverbw.com/feedback/?r=x#t=' + TOKEN, 'javascript:alert(1)', '', null, undefined, 'nu e o adresă'])
    assert.equal(appLink(bad), null, String(bad));
});

test('the two files for the site: made only from good values, with exactly the pages the app takes', () => {
  const a = appleFile('ABCDE12345');
  assert.deepEqual(a.applinks.details[0].appIDs, ['ABCDE12345.com.reverbw.app']);
  assert.deepEqual(a.applinks.details[0].components.map(c => c['/']), PATHS);
  for (const bad of ['', 'abcde12345', 'ABCDE1234', 'ABCDE12345X', undefined]) assert.throws(() => appleFile(bad), /10 caractere/);
  const g = androidFile([PRINT.toLowerCase()]);
  assert.equal(g[0].target.package_name, 'com.reverbw.app'); assert.deepEqual(g[0].target.sha256_cert_fingerprints, [PRINT]);
  for (const bad of [[], ['AB:CD'], [PRINT.replaceAll(':', '')]]) assert.throws(() => androidFile(bad), /32 de perechi/);

  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-links-'));
  try {
    assert.deepEqual(makeLinks({ apple: 'ABCDE12345' }, out), ['apple-app-site-association']);
    assert.deepEqual(makeLinks({ apple: 'ABCDE12345', android: [PRINT] }, out), ['apple-app-site-association', 'assetlinks.json']);
    assert.equal(JSON.parse(fs.readFileSync(path.join(out, 'assetlinks.json'), 'utf8'))[0].relation[0], 'delegate_permission/common.handle_all_urls');
    assert.throws(() => makeLinks({ apple: 'greșit' }, out), /10 caractere/);
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
});

test('the page: only in the app, and it does with the link what the browser does', () => {
  const html = read('web', 'index.html');
  // 30 Dec 2026: a tapped link and a scanned code go the same way in (openLink)
  assert.match(html, /const openLink = l => \{ if \(l\.t\) \{ location\.hash = 't=' \+ l\.t; location\.reload\(\); \} else if \(l\.leaga\) location\.hash = 'leaga=' \+ l\.leaga; \};/);
  assert.match(html, /if \(NATIVE\) import\('\.\/core\/applink\.js'\)\.then\(m => \{ LINKS = m; window\.Capacitor\.addListener\?\.\('App', 'appUrlOpen', e => \{ const l = m\.appLink\(e\?\.url\); if \(l\) openLink\(l\); \}\); \}\)/);
  assert.equal((html.match(/applink\.js/g) || []).length, 1); assert.doesNotMatch(read('web', 'sw.js'), /applink\.js/);
});

test('the phones are told about app.reverbw.com; the files for the site never go inside the app', () => {
  const ent = read('mobile', 'ios', 'App', 'App', 'App.entitlements');
  assert.match(ent, /<key>com\.apple\.developer\.associated-domains<\/key>\s*<array>\s*<string>applinks:app\.reverbw\.com<\/string>\s*<\/array>/);
  // Only the build for the store (Release) asks for it: a free Apple account cannot sign it, and the trial build on the
  // owner's own phone (Debug) must install with any account. The link works only from the store build anyway.
  const proj = read('mobile', 'ios', 'App', 'App.xcodeproj', 'project.pbxproj'), at = proj.indexOf('CODE_SIGN_ENTITLEMENTS = App/App.entitlements;');
  assert.equal((proj.match(/CODE_SIGN_ENTITLEMENTS = App\/App\.entitlements;/g) || []).length, 1);
  assert.match(proj.slice(at, proj.indexOf('name = ', at) + 20), /name = Release;/);
  const man = read('mobile', 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
  const f = man.match(/<intent-filter android:autoVerify="true">[\s\S]*?<\/intent-filter>/)?.[0] || '';
  for (const need of ['android.intent.action.VIEW', 'android.intent.category.BROWSABLE', 'android:scheme="https"', 'android:host="app.reverbw.com"', 'android:path="/"', 'android:path="/index.html"']) assert.ok(f.includes(need), need);
  assert.doesNotMatch(man + read('mobile', 'ios', 'App', 'App', 'Info.plist'), /CFBundleURLSchemes|android:scheme="(?!https")/, 'no private address scheme: another app could claim it and take the link');
  assert.ok(SKIP.includes('.well-known'));
  assert.ok(Object.keys(JSON.parse(read('mobile', 'package.json')).dependencies).includes('@capacitor/app'));
});
