// 📷🔔 Reverb pe telefon, M2b și M2c (30 dec. 2026): codul QR citit cu camera și notificările din aplicația de iPhone.
// Totul cu date inventate: niciun cod adevărat, niciun telefon adevărat, nicio cheie Apple adevărată (cheia de aici e făcută pe loc).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanLink, scanFail } from '../../web/core/applink.js';
import { apnsEndpoint, apnsRow, pushUrl, TOPIC } from '../../web/core/nativepush.js';
import { isApns, apnsConfig, apnsJwt, apnsPayload, apnsSend, APNS, APNS_SANDBOX } from '../../../supabase/functions/_shared/apns.js';

const HERE = path.dirname(fileURLToPath(import.meta.url)), rd = p => fs.readFileSync(path.join(HERE, p), 'utf8');
const CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ', TOKEN = 'ab12'.repeat(16);

test('📷 camera ia doar un cod Reverb care face ceva; orice altceva e refuzat', () => {
  assert.deepEqual(scanLink('  https://app.reverbw.com/#leaga=' + CODE + '\n'), { leaga: CODE });
  assert.deepEqual(scanLink('https://app.reverbw.com/index.html#t=' + 'k'.repeat(24)), { t: 'k'.repeat(24) });
  for (const bad of ['', null, 'text oarecare', 'https://app.reverbw.com/', 'https://alt-site.example/#leaga=' + CODE, 'http://app.reverbw.com/#leaga=' + CODE,
    'https://app.reverbw.com/feedback/#leaga=' + CODE, 'https://app.reverbw.com/#leaga=scurt', 'javascript:alert(1)']) assert.equal(scanLink(bad), null, String(bad));
  assert.equal(scanFail({ code: 'OS-PLUG-BARC-0006' }), '', 'omul a închis camera: nu spunem nimic');
  assert.equal(scanFail({ code: 'OS-PLUG-BARC-0007' }), 'camera');
  assert.equal(scanFail({ code: 'OS-PLUG-BARC-0004' }), 'error'); assert.equal(scanFail(undefined), 'error');
});

test('🔔 semnul telefonului devine un rând doar dacă e chiar un semn; apăsarea pe o notificare duce doar în aplicație', () => {
  assert.equal(apnsEndpoint(TOKEN.toUpperCase()), 'https://api.push.apple.com/3/device/' + TOKEN);
  for (const bad of ['', null, 'abc', TOKEN + '/../x', 'zz'.repeat(32), 'https://alt.example']) assert.equal(apnsEndpoint(bad), '');
  assert.deepEqual(apnsRow(TOKEN, 'u1'), { endpoint: 'https://api.push.apple.com/3/device/' + TOKEN, user_id: 'u1', keys: { apns: TOPIC } });
  assert.equal(apnsRow(TOKEN, ''), null); assert.equal(apnsRow('x', 'u1'), null);
  assert.ok(isApns(apnsRow(TOKEN, 'u1')), 'serverul recunoaște rândul scris de aplicație');
  assert.ok(!isApns({ endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'x', auth: 'y' } }), 'un browser rămâne browser');
  assert.ok(!isApns({ endpoint: 'https://api.push.apple.com/3/device/' + TOKEN, keys: { p256dh: 'x' } }));
  assert.ok(apnsRow(TOKEN, 'u1').endpoint.startsWith('https://') && apnsRow(TOKEN, 'u1').endpoint.length < 1000, 'încape în regula tabelului push_subs');
  for (const ok of ['./?tab=vProg', './?go=planning/calendar', './?puls=serviciu-1']) assert.equal(pushUrl({ url: ok }), ok);
  for (const bad of [undefined, {}, { url: 'https://alt.example/' }, { url: './?tab=vProg&x=<script>' }, { url: '//alt.example' }, { url: 'javascript:1' }]) assert.equal(pushUrl(bad), './');
});

test('🔔 serverul: fără cele trei secrete nu se trimite nimic; permisul pentru Apple e semnat cu cheia și se poate verifica', async () => {
  assert.equal(apnsConfig({}), null); assert.equal(apnsConfig({ key: 'ceva', keyId: 'ABCDE12345', teamId: 'ABCDE12345' }), null);
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pem = '-----BEGIN PRIVATE KEY-----\n' + Buffer.from(await crypto.subtle.exportKey('pkcs8', pair.privateKey)).toString('base64').match(/.{1,64}/g).join('\n') + '\n-----END PRIVATE KEY-----';
  assert.equal(apnsConfig({ key: pem, keyId: 'scurt', teamId: 'ABCDE12345' }), null);
  const cfg = apnsConfig({ key: pem.replace(/\n/g, '\\n'), keyId: 'KEY1234567', teamId: 'TEAM123456' }); assert.ok(cfg, 'merge și cu rândurile scrise ca \\n');
  const jwt = await apnsJwt(cfg, Date.parse('2026-12-30T10:00:00Z')), [h, b, s] = jwt.split('.');
  const dec = x => JSON.parse(Buffer.from(x, 'base64url').toString());
  assert.deepEqual(dec(h), { alg: 'ES256', kid: 'KEY1234567' }); assert.deepEqual(dec(b), { iss: 'TEAM123456', iat: 1798624800 });
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, Buffer.from(s, 'base64url'), new TextEncoder().encode(h + '.' + b)), 'semnătura e bună');
  assert.ok(!jwt.includes('PRIVATE'), 'cheia nu pleacă nicăieri');
});

test('🔔 serverul: același mesaj ca la browser; telefonul de probă e găsit în lumea de probă a Apple; aplicația ștearsă e uitată', async () => {
  const sub = { endpoint: 'https://api.push.apple.com/3/device/' + TOKEN, keys: { apns: 'com.reverbw.app' } }, msg = { title: 'Ai fost programat', body: 'Text de probă', url: './?tab=vProg', tag: 'serviciu1loc1' };
  assert.deepEqual(apnsPayload(msg), { aps: { alert: { title: 'Ai fost programat', body: 'Text de probă' }, sound: 'default', 'thread-id': 'serviciu1loc1' }, url: './?tab=vProg' });
  const run = async answers => { const calls = []; const fetch = async (url, o) => { calls.push({ url, o }); const a = answers[calls.length - 1]; if (a === 'net') throw new Error('x'); return { status: a[0], json: async () => ({ reason: a[1] }) }; };
    return { r: await apnsSend({ fetch, jwt: 'permis', sub, msg, ttl: 3600, now: 1798624800000 }), calls }; };
  let x = await run([[200]]);
  assert.equal(x.r, 'sent'); assert.equal(x.calls.length, 1); assert.equal(x.calls[0].url, APNS + '/3/device/' + TOKEN);
  const H = x.calls[0].o.headers; assert.equal(H.authorization, 'bearer permis'); assert.equal(H['apns-topic'], 'com.reverbw.app'); assert.equal(H['apns-push-type'], 'alert');
  assert.equal(H['apns-expiration'], String(1798624800 + 3600)); assert.equal(H['apns-collapse-id'], 'serviciu1loc1'); assert.deepEqual(JSON.parse(x.calls[0].o.body), apnsPayload(msg));
  x = await run([[400, 'BadDeviceToken'], [200]]); assert.equal(x.r, 'sent'); assert.equal(x.calls[1].url, APNS_SANDBOX + '/3/device/' + TOKEN);
  x = await run([[400, 'BadDeviceToken'], [400, 'BadDeviceToken']]); assert.equal(x.r, 'gone');
  x = await run([[410, 'Unregistered']]); assert.equal(x.r, 'gone'); assert.equal(x.calls.length, 1);
  x = await run([[403, 'InvalidProviderToken']]); assert.equal(x.r, 'error:InvalidProviderToken'); assert.ok(!x.r.includes(TOKEN));
  x = await run(['net']); assert.equal(x.r, 'error:network');
  assert.equal(await apnsSend({ fetch: async () => { throw new Error('nu trebuia chemat'); }, jwt: 'p', sub: { endpoint: 'https://alt.example/x', keys: { apns: 'a.b' } }, msg }), 'error:row');
});

test('📱 în pagină totul e doar pentru aplicație; proiectul de iPhone are explicația camerei și legătura pentru notificări', () => {
  const page = rd('../../web/index.html'), fn = rd('../../../supabase/functions/reverb-notify/index.ts');
  assert.match(page, /async function rvScan\(\) \{\s*if \(!NATIVE \|\| !LINKS\) return;/);
  assert.match(page, /async function bell\(\) \{\s*if \(NATIVE\) return nativeBell\(\);/);
  assert.match(page, /\$\('bellOn'\)\.onclick = async \(\) => \{\s*if \(NATIVE\) return nativeBellOn\(\);/);
  assert.equal((page.match(/data-rvscan hidden/g) || []).length, 4, 'butoanele de scanare pornesc ascunse (în browser nu apar)');
  assert.ok(!/requestPermissions/.test(page.split('async function nativeBellOn')[0].split('async function nativeBell()')[1]), 'telefonul e întrebat doar după „Pornește”');
  assert.ok(!/from ['"]\.\/core\/nativepush\.js/.test(page), 'browserul nu încarcă fișierul aplicației');
  const plist = rd('../../mobile/ios/App/App/Info.plist'), del = rd('../../mobile/ios/App/App/AppDelegate.swift'), ent = rd('../../mobile/ios/App/App/App.entitlements');
  assert.match(plist, /<key>NSCameraUsageDescription<\/key>\s*<string>[^<]{30,}<\/string>/);
  assert.match(del, /capacitorDidRegisterForRemoteNotifications/); assert.match(del, /capacitorDidFailToRegisterForRemoteNotifications/);
  assert.match(ent, /<key>aps-environment<\/key>/);
  const pkg = JSON.parse(rd('../../mobile/package.json')).dependencies;
  assert.equal(pkg['@capacitor/push-notifications'], '9.0.3'); assert.equal(pkg['@capacitor/barcode-scanner'], '4.1.0');
  assert.match(fn, /\(ap \|\| !isApns\(s\)\)/, 'fără cheia Apple, telefoanele cu aplicația sunt sărite, nu bifate ca anunțate');
  assert.ok(!/APNS_KEY\s*=|BEGIN PRIVATE KEY/.test(fn + rd('../../../supabase/functions/_shared/apns.js').replace(/\/-----BEGIN[^\n]*/g, '')), 'nicio cheie în cod');
});
