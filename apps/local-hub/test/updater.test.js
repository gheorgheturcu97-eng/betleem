import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { createUpdater, newer, pack, verify } from '../src/updater.js';

test('versions compare as numbers', () => {
  assert.ok(newer('2026.11.20.2', '2026.11.20.1'));
  assert.ok(newer('2026.12.1.1', '2026.11.30.9'));
  assert.ok(!newer('2026.11.20.1', '2026.11.20.1'));
  assert.ok(!newer('', '2026.1.1'));
});

test('a signed package installs next to the running one; a changed or unsigned one never does', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'betleem-upd-'));
  const hub = path.join(tmp, 'hub'); fs.mkdirSync(path.join(hub, 'src'), { recursive: true });
  fs.writeFileSync(path.join(hub, 'src', 'server.js'), '// v2');
  fs.writeFileSync(path.join(hub, 'package.json'), JSON.stringify({ version: '2026.12.1.1' }));
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const manifest = await pack(hub, path.join(tmp, 'out'), privateKey.export({ type: 'pkcs8', format: 'pem' }));
  const buf = fs.readFileSync(path.join(tmp, 'out', 'betleem-hub.tgz'));
  const pub = publicKey.export({ type: 'spki', format: 'pem' });
  assert.ok(verify(manifest, buf, pub));
  const bad = Buffer.concat([buf, Buffer.from('x')]);
  assert.ok(!verify(manifest, bad, pub), 'changed bytes');
  assert.ok(!verify({ ...manifest, version: '2099.1.1.1' }, buf, pub), 'changed version');
  const states = [];
  const data = path.join(tmp, 'data');
  const u = createUpdater({ root: hub, dataDir: data, version: '2026.11.20.1', publicKey: pub, onState: s => states.push(s) });
  assert.equal(await u.install(manifest, bad, 'test'), false);
  assert.equal(await u.install(manifest, buf, 'test'), true);
  assert.equal(fs.readFileSync(path.join(data, 'update', 'hub', 'src', 'server.js'), 'utf8'), '// v2');
  assert.equal(states.at(-1).ready, '2026.12.1.1');
  assert.equal(u.packageForPeers().manifest.version, '2026.12.1.1', 'can pass it on to the next computer');
  assert.equal(await u.install(manifest, buf, 'test'), false, 'not twice');
});

test('on Windows the running folder cannot be renamed: the new files are copied over it', async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'betleem-upd-win-'));
  const hub = path.join(tmp, 'hub'); fs.mkdirSync(path.join(hub, 'src'), { recursive: true });
  fs.writeFileSync(path.join(hub, 'src', 'server.js'), '// v3');
  fs.writeFileSync(path.join(hub, 'package.json'), JSON.stringify({ version: '2026.12.2.1' }));
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const manifest = await pack(hub, path.join(tmp, 'out'), privateKey.export({ type: 'pkcs8', format: 'pem' }));
  const buf = fs.readFileSync(path.join(tmp, 'out', 'betleem-hub.tgz'));
  const data = path.join(tmp, 'data'), cur = path.join(data, 'update', 'hub');
  fs.mkdirSync(path.join(cur, 'src'), { recursive: true });
  fs.writeFileSync(path.join(cur, 'src', 'server.js'), '// v1 running');
  const real = fs.renameSync;
  t.mock.method(fs, 'renameSync', (a, b) => { if (path.resolve(a) === path.resolve(cur)) throw Object.assign(new Error('EPERM'), { code: 'EPERM' }); return real(a, b); });
  const u = createUpdater({ root: hub, dataDir: data, version: '2026.11.20.1', publicKey: publicKey.export({ type: 'spki', format: 'pem' }) });
  assert.equal(await u.install(manifest, buf, 'test'), true);
  assert.equal(fs.readFileSync(path.join(cur, 'src', 'server.js'), 'utf8'), '// v3');
  assert.equal(JSON.parse(fs.readFileSync(path.join(cur, 'package.json'), 'utf8')).version, '2026.12.2.1');
  assert.ok(!fs.existsSync(path.join(data, 'update', 'hub-next')));
});

test('🔑 the reserve key: a package signed with either of our keys installs, one signed by a stranger never does', () => {
  const k = () => crypto.generateKeyPairSync('ed25519'), main = k(), reserve = k(), stranger = k();
  const pub = x => x.publicKey.export({ type: 'spki', format: 'pem' });
  const buf = Buffer.from('pachet'), sha = crypto.createHash('sha256').update(buf).digest('hex'), version = '2026.12.1.1';
  const signed = x => ({ version, sha256: sha, sig: crypto.sign(null, Buffer.from(`${version}\n${sha}`), x.privateKey).toString('base64') });
  const ours = [pub(main), pub(reserve)];
  assert.ok(verify(signed(main), buf, ours));
  assert.ok(verify(signed(reserve), buf, ours));
  assert.ok(!verify(signed(stranger), buf, ours));
  assert.ok(!verify(signed(reserve), buf, [pub(main)]), 'before the reserve key is added, it is refused');
});

test('↩ a new version on trial: good once the control page starts; broken → the version before comes back, never again', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'betleem-trial-'));
  const data = path.join(tmp, 'data'), upd = path.join(data, 'update');
  const mk = (dir, v) => { fs.mkdirSync(path.join(dir, 'src'), { recursive: true }); fs.writeFileSync(path.join(dir, 'src', 'server.js'), '// ' + v); fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ version: v })); };
  mk(path.join(upd, 'hub'), '2026.12.8.2'); mk(path.join(upd, 'hub-vechi'), '2026.12.8.1');
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519'), pub = publicKey.export({ type: 'spki', format: 'pem' });
  const u = createUpdater({ root: path.join(upd, 'hub'), dataDir: data, version: '2026.12.8.2', publicKey: pub });
  assert.equal(u.onTrial(), true, 'a new version starts on trial');
  // broken: the one before comes back into update/hub
  assert.equal(u.rollback('test'), true);
  assert.equal(fs.readFileSync(path.join(upd, 'hub', 'src', 'server.js'), 'utf8'), '// 2026.12.8.1');
  assert.ok(fs.existsSync(path.join(upd, 'hub-stricat', 'src', 'server.js')), 'the broken one is kept aside');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(upd, 'rau.json'), 'utf8')).versions, ['2026.12.8.2']);
  // the old version, running again, does not take the broken one back
  const src = path.join(tmp, 'pk'); mk(src, '2026.12.8.2');
  const manifest = await pack(src, path.join(tmp, 'out'), privateKey.export({ type: 'pkcs8', format: 'pem' }));
  const old = createUpdater({ root: path.join(upd, 'hub'), dataDir: data, version: '2026.12.8.1', publicKey: pub });
  assert.equal(await old.install(manifest, fs.readFileSync(path.join(tmp, 'out', 'betleem-hub.tgz')), 'test'), false);
  // a good start ends the trial
  old.markGood(); assert.equal(old.onTrial(), false);
  // the version inside the app (not update/hub) is never on trial and never rolled back
  const builtin = createUpdater({ root: path.join(tmp, 'app-hub'), dataDir: data, version: '2026.12.9.1', publicKey: pub });
  assert.equal(builtin.onTrial(), false); assert.equal(builtin.rollback('x'), false);
});
