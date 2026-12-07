// Publish a Betleem update in one command (used by Claude Code or by hand).
//   node scripts/publish-update.mjs <cheie-privata.pem>            → new version, signed, pushed to the "actualizari" branch
//   node scripts/publish-update.mjs <cheie-privata.pem> --local    → only builds build/out (nothing is published)
// The key never goes into the repository. On the leader's Mac it is in Documents/Betleem/cheie-actualizari/.
// Every Betleem checks the branch every 30 minutes, verifies the signature and updates at the next start.
import fs from 'node:fs';
import path from 'node:path';
import nodeModule from 'node:module';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HUB = path.join(ROOT, 'apps/local-hub');
const [keyPath, ...flags] = process.argv.slice(2);
const local = flags.includes('--local');
if (!keyPath || !fs.existsSync(keyPath)) { console.error('folosire: node scripts/publish-update.mjs <cheie-privata.pem> [--local]'); process.exit(1); }

// 0. never publish from an old copy: on 2 Dec 2026 a stale checkout re-published „2026.12.2.12” over 2026.12.2.15 and the
//    churches that installed it lost Live (a syntax error fixed hours before). The code must contain everything on GitHub,
//    and the new version must be newer than the one the churches already have.
if (!local) {
  execFileSync('git', ['fetch', '-q', 'origin', 'master', 'actualizari'], { cwd: ROOT });
  try { execFileSync('git', ['merge-base', '--is-ancestor', 'origin/master', 'HEAD'], { cwd: ROOT }); }
  catch { console.error('OPRIT: pe GitHub e cod mai nou decât aici. Întâi: git pull --rebase'); process.exit(1); }
  var published = '';
  try { published = JSON.parse(execFileSync('git', ['show', 'origin/actualizari:betleem-hub.json'], { cwd: ROOT, encoding: 'utf8' })).version; } catch {}
}
const newerV = (a, b) => { const x = String(a).split('.').map(Number), y = String(b || '0').split('.').map(Number);
  for (let i = 0; i < 4; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };

// 1. tests first: a broken update must never reach a church on Sunday
execFileSync('npm', ['test'], { cwd: HUB, stdio: 'inherit' });
// 🚦 then every page opened in a browser with no screen: a page that throws never gets signed (7 Dec 2026)
{
  const r = spawnSync(process.execPath, [path.join(ROOT, 'tools/smoke/pages.mjs')], { stdio: 'inherit' });
  if (r.status === 1) { console.error('\n✗ O pagină are erori: nu public. Repară, apoi rulează din nou.'); process.exit(1); }
  if (r.status === 2) console.warn('⚠ Paginile nu au fost pornite (lipsește Playwright). Instalează-l o dată: npx playwright install chromium');
}

// 2. next version: YYYY.MM.DD.N (N grows during the same day)
const pkgFile = path.join(HUB, 'package.json'), pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
const d = new Date(), today = `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
const [y, m, dd, n] = String(pkg.version).split('.');
pkg.version = `${y}.${m}.${dd}` === today ? `${today}.${Number(n || 0) + 1}` : `${today}.1`;
if (!local && published && !newerV(pkg.version, published)) {
  const [py, pm, pd, pn] = published.split('.');
  pkg.version = `${py}.${pm}.${pd}` === today ? `${today}.${Number(pn) + 1}` : newerV(today + '.1', published) ? `${today}.1` : `${py}.${pm}.${pd}.${Number(pn) + 1}`;
}
fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + '\n');
console.log('versiunea', pkg.version, published ? `(publicată acum: ${published})` : '');

// 3. the package folder: exactly what an installed Betleem runs (never starter/: the song lyrics stay out of public updates)
const stage = path.join(ROOT, 'build/hub');
fs.rmSync(path.join(ROOT, 'build'), { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
for (const p of ['src', 'public', 'bibles', 'backgrounds', 'package.json'])
  if (fs.existsSync(path.join(HUB, p))) fs.cpSync(path.join(HUB, p), path.join(stage, p), { recursive: true });
fs.cpSync(path.join(HUB, 'node_modules/ws'), path.join(stage, 'node_modules/ws'), { recursive: true });
fs.mkdirSync(path.join(stage, 'core-dist'));
fs.writeFileSync(path.join(stage, 'core-dist/song.js'),
  nodeModule.stripTypeScriptTypes(fs.readFileSync(path.join(ROOT, 'packages/core/src/song.ts'), 'utf8')));

// 4. sign and (unless --local) publish
execFileSync('node', [path.join(ROOT, 'scripts/release-hub.mjs'), stage, path.join(ROOT, 'build/out'), keyPath,
  ...(local ? [] : ['gheorgheturcu97-eng/betleem'])], { stdio: 'inherit' });
console.log(local ? 'gata local: build/out (nepublicat)' : `publicat ${pkg.version}. Commit + push pentru cod: git add -A && git commit && git push`);
