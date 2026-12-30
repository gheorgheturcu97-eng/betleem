// 🪟 Reverb pentru Windows (x64): Reverb-Windows.zip, FĂRĂ cântări și fără nimic al unei biserici, de pus lângă Reverb.dmg.
//   node scripts/windows-package.mjs --electron electron-vXX-win32-x64.zip [--out build/windows]
// --electron: arhiva oficială Electron pentru Windows (github.com/electron/electron/releases; verifică întâi SHASUMS256.txt).
import fs from 'node:fs';
import path from 'node:path';
import nodeModule from 'node:module';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : ''; };
const ELECTRON = arg('electron'), OUT = path.resolve(arg('out') || path.join(ROOT, 'build/windows'));
if (!ELECTRON || !fs.existsSync(ELECTRON)) { console.error('Lipsește --electron <arhiva Electron win32-x64.zip>'); process.exit(1); }
if (fs.existsSync(OUT) && fs.readdirSync(OUT).length) { console.error('Dosarul de ieșire nu e gol: ' + OUT); process.exit(1); }
const HUB = path.join(ROOT, 'apps/local-hub'), DESK = path.join(ROOT, 'apps/desktop'), stage = path.join(OUT, 'Reverb'), app = path.join(stage, 'resources/app'), hub = path.join(app, 'hub');
const version = JSON.parse(fs.readFileSync(path.join(HUB, 'package.json'), 'utf8')).version;
fs.mkdirSync(stage, { recursive: true });
execFileSync('unzip', ['-q', ELECTRON, '-d', stage]);
fs.renameSync(path.join(stage, 'electron.exe'), path.join(stage, 'Reverb.exe'));
fs.rmSync(path.join(stage, 'resources/default_app.asar'), { force: true });
fs.mkdirSync(app, { recursive: true });
for (const f of ['main.cjs', 'preload-control.cjs', 'preload-web.cjs', 'icon.png', 'icon.ico', 'backgrounds']) if (fs.existsSync(path.join(DESK, f))) fs.cpSync(path.join(DESK, f), path.join(app, f), { recursive: true });
fs.writeFileSync(path.join(app, 'package.json'), JSON.stringify({ name: 'reverb', productName: 'Reverb', version, main: 'main.cjs' }, null, 2));
for (const p of ['src', 'public', 'bibles', 'backgrounds', 'package.json']) if (fs.existsSync(path.join(HUB, p))) fs.cpSync(path.join(HUB, p), path.join(hub, p), { recursive: true });
fs.cpSync(path.join(HUB, 'node_modules/ws'), path.join(hub, 'node_modules/ws'), { recursive: true });
fs.mkdirSync(path.join(hub, 'core-dist'));
fs.writeFileSync(path.join(hub, 'core-dist/song.js'), nodeModule.stripTypeScriptTypes(fs.readFileSync(path.join(ROOT, 'packages/core/src/song.ts'), 'utf8')));
// nothing with lyrics or of a church may be in a public package
const bad = []; const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (e.name === 'starter') bad.push(e.name); walk(path.join(d, e.name)); } else if (/^library.*\.json$|\.pem$/i.test(e.name)) bad.push(e.name); } };
walk(app); if (bad.length) { console.error('Oprit: pachetul public ar conține ' + bad.join(', ')); process.exit(1); }
execFileSync('zip', ['-q', '-r', '-9', path.join(OUT, 'Reverb-Windows.zip'), 'Reverb'], { cwd: OUT });
console.log(`Reverb-Windows.zip · ${version} · ${(fs.statSync(path.join(OUT, 'Reverb-Windows.zip')).size / 1e6).toFixed(0)} MB`);
