// 🐧 Reverb pentru Linux (PC obișnuit, x64): un pachet de dat unei biserici noi, cu tot cu biblioteca de cântări și
// fundalurile unei biserici-mamă. Ca pachetul de Mac (buildPackage în server.js), dar făcut de aici.
//
//   node scripts/linux-package.mjs --electron electron-v38.8.6-linux-x64.zip [--data ~/Documents/Betleem] [--church "Tortomanu"] [--out build/linux]
//
// --electron: arhiva oficială Electron pentru Linux x64 (github.com/electron/electron/releases; verifică SHA256SUMS).
// --data:     folderul Betleem al bisericii-mamă: din el se iau DOAR cântările (library.json → hub/starter/library.json,
//             fără track-uri și id-uri Planning Center) și fundalurile (media/, fără prezentări, logo, QR de colectă).
// Pachetul NU intră niciodată în GitHub sau în actualizări (versurile au drepturi de autor): se dă direct bisericii.
import fs from 'node:fs';
import path from 'node:path';
import nodeModule from 'node:module';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : ''; };
const ELECTRON = arg('electron'), DATA = arg('data'), CHURCH = arg('church') || 'biserica nouă', OUT = path.resolve(arg('out') || path.join(ROOT, 'build/linux'));
if (!ELECTRON || !fs.existsSync(ELECTRON)) { console.error('Lipsește --electron <arhiva Electron linux-x64.zip>'); process.exit(1); }

const HUB = path.join(ROOT, 'apps/local-hub'), DESK = path.join(ROOT, 'apps/desktop');
const version = JSON.parse(fs.readFileSync(path.join(HUB, 'package.json'), 'utf8')).version;
const name = 'Reverb-Linux-x64', stage = path.join(OUT, name), app = path.join(stage, 'resources/app');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(stage, { recursive: true });

// 1. Electron (the browser engine and Node that run Reverb), renamed to „reverb”
execFileSync('unzip', ['-q', ELECTRON, '-d', stage]);
fs.renameSync(path.join(stage, 'electron'), path.join(stage, 'reverb'));
fs.rmSync(path.join(stage, 'resources/default_app.asar'), { force: true });

// 2. The desktop shell (the same as on Mac and Windows) and the hub, as an update would bring it
fs.mkdirSync(app, { recursive: true });
for (const f of ['main.cjs', 'preload-control.cjs', 'preload-web.cjs', 'icon.png', 'backgrounds']) {
  const s = path.join(DESK, f); if (fs.existsSync(s)) fs.cpSync(s, path.join(app, f), { recursive: true });
}
fs.writeFileSync(path.join(app, 'package.json'), JSON.stringify({ name: 'reverb', productName: 'Reverb', version, main: 'main.cjs', desktopName: 'reverb.desktop' }, null, 2));
const hub = path.join(app, 'hub');
for (const p of ['src', 'public', 'bibles', 'backgrounds', 'package.json']) if (fs.existsSync(path.join(HUB, p))) fs.cpSync(path.join(HUB, p), path.join(hub, p), { recursive: true });
fs.cpSync(path.join(HUB, 'node_modules/ws'), path.join(hub, 'node_modules/ws'), { recursive: true });
fs.mkdirSync(path.join(hub, 'core-dist'));
fs.writeFileSync(path.join(hub, 'core-dist/song.js'), nodeModule.stripTypeScriptTypes(fs.readFileSync(path.join(ROOT, 'packages/core/src/song.ts'), 'utf8')));

// 3. The mother church's songs and backgrounds (only if --data is given)
let songs = 0, bgs = 0;
if (DATA) {
  const KEYS = ['id', 'title', 'author', 'key', 'body', 'source', 'createdAt', 'updatedAt', 'ccli', 'chordsSource', 'arrangement', 'bpm', 'tags'];
  const lib = JSON.parse(fs.readFileSync(path.join(DATA, 'library.json'), 'utf8'));
  const list = (lib.songs || []).filter(s => s?.id && s.title && typeof s.body === 'string').map(s => Object.fromEntries(KEYS.filter(k => k in s).map(k => [k, s[k]])));
  fs.mkdirSync(path.join(hub, 'starter'), { recursive: true });
  fs.writeFileSync(path.join(hub, 'starter/library.json'), JSON.stringify({ songs: list }));
  songs = list.length;
  const media = path.join(DATA, 'media'), bgDir = path.join(app, 'backgrounds');
  fs.mkdirSync(bgDir, { recursive: true });
  for (const f of fs.existsSync(media) ? fs.readdirSync(media) : []) {
    if (f.startsWith('.') || /^(pres-|logo-echipa-|colecta-qr)/.test(f) || !/\.(jpe?g|png|webp|gif|mp4|webm|mov|m4v)$/i.test(f)) continue;
    const st = fs.statSync(path.join(media, f)); if (!st.isFile() || st.size > 400e6) continue;
    fs.copyFileSync(path.join(media, f), path.join(bgDir, f)); bgs++;
  }
}

// 4. Start and install scripts, in Romanian
const sh = (f, body) => { fs.writeFileSync(path.join(stage, f), body); fs.chmodSync(path.join(stage, f), 0o755); };
sh('porneste-reverb.sh', `#!/bin/sh
# Pornește Reverb. (Dublu-clic → „Rulează”, sau din meniul de aplicații după ./instaleaza.sh)
cd "$(dirname "$(readlink -f "$0")")"
if [ "$(stat -c %U:%a chrome-sandbox 2>/dev/null)" = "root:4755" ]; then exec ./reverb "$@"; fi
exec ./reverb --no-sandbox "$@"
`);
sh('instaleaza.sh', `#!/bin/sh
# Pune Reverb în meniul de aplicații (și, dacă vrei, să pornească singur la deschiderea calculatorului). Fără parolă de administrator.
DIR="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$HOME/.local/share/applications"
cat > "$HOME/.local/share/applications/reverb.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Reverb
Comment=Proiecție, planificare și track-uri pentru biserică
Exec="$DIR/porneste-reverb.sh"
Icon=$DIR/resources/app/icon.png
Terminal=false
Categories=AudioVideo;Presentation;
EOF
chmod +x "$HOME/.local/share/applications/reverb.desktop"
if [ "$1" = "--la-pornire" ]; then mkdir -p "$HOME/.config/autostart"; cp "$HOME/.local/share/applications/reverb.desktop" "$HOME/.config/autostart/"; fi
echo "Gata: Reverb e în meniul de aplicații."
`);
fs.writeFileSync(path.join(stage, 'CITESTE.txt'), `Reverb ${version} pentru Linux (PC x64) · pregătit pentru ${CHURCH}
${songs ? `Vine cu ${songs} cântări și ${bgs} fundaluri; intră singure în bibliotecă la prima pornire.\n` : ''}
1. Dezarhivează folderul unde vrei (de exemplu în Acasă).
2. În folder: clic dreapta pe „instaleaza.sh” → Rulează ca program (sau în Terminal: ./instaleaza.sh).
   Cu ./instaleaza.sh --la-pornire, Reverb pornește singur când se deschide calculatorul.
3. Deschide Reverb din meniul de aplicații. Datele bisericii stau în Documente/Betleem (ca pe Mac).
4. PIN-urile (operator și lider) apar în aplicație, în meniul Reverb → PIN-uri. Telefoanele intră pe adresa arătată acolo.
5. Actualizările vin singure, ca pe Mac (Reverb → Caută actualizări).

Dacă nu pornește, deschide un Terminal în folder și scrie: ./porneste-reverb.sh — și trimite-ne ce scrie.
Pe unele Linux-uri trebuie biblioteci de sistem (o singură dată):
  Ubuntu / Mint / Debian:  sudo apt install libnss3 libgbm1 libasound2t64   (pe versiuni mai vechi: libasound2)
Versurile cântărilor au drepturi de autor: pachetul e doar pentru biserica voastră, nu-l publicați.
`);

// 5. One archive
const tgz = path.join(OUT, `${name}-${version}.tar.gz`);
execFileSync('tar', ['-czf', tgz, '-C', OUT, name]);
console.log(JSON.stringify({ file: tgz, size: fs.statSync(tgz).size, version, songs, backgrounds: bgs }));
