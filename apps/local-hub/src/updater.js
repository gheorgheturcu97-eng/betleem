// Updates that install themselves.
// 1. From the internet: the newest version on GitHub, branch "actualizari" (betleem-hub.tgz + betleem-hub.json).
// 2. In the church network: a Betleem that already has a newer version gives it to the others, no internet needed.
// Every package is signed; a package without a valid signature is never installed, wherever it came from.
// A new version is unpacked next to the running one and used from the next start; if it does not start,
// the desktop app falls back to the version inside the app.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';

const PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAFc9Dhzjmu1rhomiT3Z/s8HOM3dPl+GNA8h9IYHbUz8Y=
-----END PUBLIC KEY-----`;
// 🔑 The reserve key: if the main key (on the MacBook) is ever lost, updates signed with this one are installed too,
// so no church has to reinstall. Its private half is kept apart (Mac mini at church / a locked USB stick), never here.
const RESERVE_KEYS = [`-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAXmRlfKNyZg9C9Tb+bPv5M0ESYwk/smule65wXAZZMwk=
-----END PUBLIC KEY-----`, `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAc+foSqQUtWmE1UAk0voiwlrcW4jkI6U3qKJfYOnwRN0=
-----END PUBLIC KEY-----`];   // 2026-12-03: the Mac mini at church (Documents/Betleem/cheie-actualizari/cheie-mac-mini.pem)
export const PUBLIC_KEYS = [PUBLIC_KEY, ...RESERVE_KEYS];
const PARTS = ['src', 'public', 'bibles', 'backgrounds', 'core-dist', 'package.json', 'node_modules'];   // never starter/: the songs stay in the installer

/** "2026.11.20.2" > "2026.11.20.1" */
export function newer(a, b) {
  const x = String(a || '0').split('.').map(Number), y = String(b || '0').split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

/** The manifest says which version and which bytes; the signature proves it was made by us. */
export function verify(manifest, buf, key = PUBLIC_KEYS) {
  if (!manifest?.version || !manifest.sha256 || !manifest.sig) return false;
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  if (sha !== manifest.sha256) return false;
  const msg = Buffer.from(`${manifest.version}\n${manifest.sha256}`), sig = Buffer.from(manifest.sig, 'base64');
  return [key].flat().some(k => { try { return crypto.verify(null, msg, k, sig); } catch { return false; } });   // any of our keys
}

const run = (cmd, args, opts = {}) => new Promise((ok, no) => execFile(cmd, args, { timeout: 120000, ...opts }, (e, out) => e ? no(e) : ok(out)));

export function createUpdater({ root, dataDir, version, repo, publicKey = PUBLIC_KEYS, onState = () => {}, log = () => {} }) {
  const UPDATE_DIR = path.join(dataDir, 'update');
  const state = { version, available: '', ready: '', checking: false, error: '', from: '' };
  let installing = false;
  const set = patch => { Object.assign(state, patch); onState({ ...state }); };

  // ↩ the trial of a new version (7 Dec 2026): a version is „good” once the control page started on it; a version
  // that broke the control page is put back to the one before (update/hub-vechi) and never installed again.
  const GOOD = path.join(UPDATE_DIR, 'bun.json'), BAD = path.join(UPDATE_DIR, 'rau.json');
  const readJ = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
  const badVersions = () => readJ(BAD)?.versions || [];
  function onTrial() { return path.resolve(root) === path.resolve(UPDATE_DIR, 'hub') && readJ(GOOD)?.version !== version; }
  function markGood() { try { if (readJ(GOOD)?.version !== version) { fs.mkdirSync(UPDATE_DIR, { recursive: true }); fs.writeFileSync(GOOD, JSON.stringify({ version, at: new Date().toISOString() })); } } catch (e) { log('update: bun.json', e); } }
  /** Put the version before back in update/hub. True = done, restart the app to use it. */
  function rollback(reason) {
    const cur = path.join(UPDATE_DIR, 'hub'), old = path.join(UPDATE_DIR, 'hub-vechi'), bad = path.join(UPDATE_DIR, 'hub-stricat');
    if (path.resolve(root) !== path.resolve(cur) || !fs.existsSync(path.join(old, 'src', 'server.js'))) return false;
    try {
      const prev = readJ(BAD) || { versions: [] };
      fs.writeFileSync(BAD, JSON.stringify({ versions: [...new Set([...prev.versions, version])].slice(-20), last: { version, reason: String(reason || '').slice(0, 300), at: new Date().toISOString() } }));
      fs.rmSync(bad, { recursive: true, force: true });
      fs.renameSync(cur, bad); fs.renameSync(old, cur);
      log('update', new Error(`versiunea ${version} nu a pornit bine (${reason}); am pus înapoi versiunea de dinainte`));
      return true;
    } catch (e) { log('update: întoarcerea la versiunea veche', e); return false; }
  }

  async function install(manifest, buf, from) {
    if (installing || !newer(manifest.version, state.ready || version)) return false;
    if (badVersions().includes(manifest.version)) return false;      // it broke here once: wait for the next one
    if (!verify(manifest, buf, publicKey)) { log('update', new Error('pachet fără semnătură validă de la ' + from)); return false; }
    installing = true;
    try {
      fs.mkdirSync(UPDATE_DIR, { recursive: true });
      const tgz = path.join(UPDATE_DIR, 'hub-next.tgz'), next = path.join(UPDATE_DIR, 'hub-next');
      fs.rmSync(next, { recursive: true, force: true }); fs.mkdirSync(next);
      fs.writeFileSync(tgz, buf);
      await run('tar', ['-xzf', tgz, '-C', next]);
      const pkg = JSON.parse(fs.readFileSync(path.join(next, 'package.json'), 'utf8'));
      if (pkg.version !== manifest.version || !fs.existsSync(path.join(next, 'src', 'server.js'))) throw new Error('pachetul nu e complet');
      fs.writeFileSync(path.join(next, 'update.json'), JSON.stringify(manifest));      // so this computer can pass it on
      fs.copyFileSync(tgz, path.join(next, 'update.tgz'));
      fs.rmSync(tgz, { force: true });
      // swap: the running files are already in memory; the new ones are used from the next start
      const cur = path.join(UPDATE_DIR, 'hub'), old = path.join(UPDATE_DIR, 'hub-vechi');
      fs.rmSync(old, { recursive: true, force: true });
      try {
        if (fs.existsSync(cur)) fs.renameSync(cur, old);
        fs.renameSync(next, cur);
      } catch (e) {
        // Windows will not rename the folder the running version was loaded from (EPERM / EBUSY). Its files are already
        // in memory, so the new files are copied over it instead; package.json last, so a copy cut halfway still
        // starts (or the desktop app falls back to its own version).
        if (!['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e;
        if (!fs.existsSync(cur) && fs.existsSync(old)) fs.renameSync(old, cur);
        const files = fs.readdirSync(next).filter(f => f !== 'package.json');
        for (const f of files) fs.cpSync(path.join(next, f), path.join(cur, f), { recursive: true, force: true });
        fs.copyFileSync(path.join(next, 'package.json'), path.join(cur, 'package.json'));
        fs.rmSync(next, { recursive: true, force: true });
      }
      set({ ready: manifest.version, available: manifest.version, from, error: '' });
      return true;
    } catch (e) { log('update', e); set({ error: 'Actualizarea nu s-a putut instala: ' + e.message }); return false; }
    finally { installing = false; }
  }

  async function fromGithub() {
    if (!repo) return;
    set({ checking: true });
    try {
      // the newest version sits on the "actualizari" branch of the repository (plain files, no account needed)
      const base = `https://raw.githubusercontent.com/${repo}/actualizari/`;
      const r = await fetch(base + 'betleem-hub.json?t=' + Date.now(), { headers: { 'user-agent': 'Betleem', 'cache-control': 'no-cache' } });
      if (!r.ok) return;
      const manifest = await r.json(), tUrl = base + 'betleem-hub.tgz?v=' + encodeURIComponent(manifest.version);
      if (!newer(manifest.version, state.ready || version)) return;
      set({ available: manifest.version });
      const buf = Buffer.from(await fetch(tUrl).then(x => x.arrayBuffer()));
      await install(manifest, buf, 'internet');
    } catch (e) { /* offline: try again later */ }
    finally { set({ checking: false }); }
  }

  /** Another Betleem in the network says it has `peerVersion`: take it from there. */
  async function fromPeer(url, peerVersion) {
    if (!newer(peerVersion, state.ready || version) || installing) return;
    try {
      const manifest = await fetch(url + '/api/update/manifest').then(r => r.ok ? r.json() : null);
      if (!manifest || !newer(manifest.version, state.ready || version)) return;
      const buf = Buffer.from(await fetch(url + '/api/update/package').then(r => r.arrayBuffer()));
      await install(manifest, buf, url.replace('http://', ''));
    } catch {}
  }

  /** What this computer can give to the others: the signed package it was installed from. */
  function packageForPeers() {
    const dir = root;
    const m = path.join(dir, 'update.json'), t = path.join(dir, 'update.tgz');
    if (fs.existsSync(m) && fs.existsSync(t)) return { manifest: JSON.parse(fs.readFileSync(m, 'utf8')), file: t };
    const n = path.join(UPDATE_DIR, 'hub');                                         // installed but not restarted yet
    if (fs.existsSync(path.join(n, 'update.json'))) return { manifest: JSON.parse(fs.readFileSync(path.join(n, 'update.json'), 'utf8')), file: path.join(n, 'update.tgz') };
    return null;
  }

  return { state, fromGithub, fromPeer, packageForPeers, install, onTrial, markGood, rollback };
}

/** For whoever publishes: pack a hub folder and sign it with the private key. */
export async function pack(hubDir, outDir, privateKeyPem) {
  const version = JSON.parse(fs.readFileSync(path.join(hubDir, 'package.json'), 'utf8')).version;
  fs.mkdirSync(outDir, { recursive: true });
  const tgz = path.join(outDir, 'betleem-hub.tgz');
  await run('tar', ['-czf', tgz, '-C', hubDir, ...PARTS.filter(p => fs.existsSync(path.join(hubDir, p)))]);
  const buf = fs.readFileSync(tgz), sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  const sig = crypto.sign(null, Buffer.from(`${version}\n${sha256}`), privateKeyPem).toString('base64');
  const manifest = { version, sha256, sig, date: new Date().toISOString() };
  fs.writeFileSync(path.join(outDir, 'betleem-hub.json'), JSON.stringify(manifest, null, 2));
  return manifest;
}
