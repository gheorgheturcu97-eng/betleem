// 📱 Reverb pe telefon: copiază Reverb online (apps/web) în apps/mobile/www, de unde îl ia Capacitor.
// Un singur cod: aici nu se scrie nicio pagină. Rulează: `npm run www` (sau `npm run sync`, care face și `cap sync`).
// Nu intră în aplicație: fișierele care țin doar de site (adresa lui, pagina de descărcare a programului de calculator,
// formularele de probă).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const WEB = path.join(HERE, '..', '..', 'web');
export const WWW = path.join(HERE, '..', 'www');
export const SKIP = ['CNAME', '.nojekyll', '.DS_Store', 'descarca.html', 'proba-feedback', '.well-known'];

export function prepare(from = WEB, to = WWW) {
  fs.rmSync(to, { recursive: true, force: true });
  let n = 0;
  const copy = (a, b) => {
    for (const e of fs.readdirSync(a, { withFileTypes: true })) {
      if (SKIP.includes(e.name)) continue;
      const x = path.join(a, e.name), y = path.join(b, e.name);
      if (e.isDirectory()) { fs.mkdirSync(y, { recursive: true }); copy(x, y); }
      else if (e.isFile()) { fs.mkdirSync(b, { recursive: true }); fs.copyFileSync(x, y); n++; }
    }
  };
  copy(from, to);
  inApp(to);
  return n;
}

// 📴 M2a: what the page takes from the internet at start is put inside the app, so it opens with no signal.
// Only the COPY in www is touched (two addresses in index.html); apps/web stays as it is for the browser.
export function inApp(to, mods = path.join(HERE, '..', 'node_modules')) {
  const file = path.join(to, 'index.html'); let html = fs.readFileSync(file, 'utf8');
  const cdn = html.match(/from 'https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@([\d.]+)\/\+esm'/);
  if (!cdn) throw new Error('prepare-www: nu găsesc biblioteca Supabase în apps/web/index.html');
  const lib = path.join(mods, '@supabase', 'supabase-js'), have = JSON.parse(fs.readFileSync(path.join(lib, 'package.json'), 'utf8')).version;
  if (have !== cdn[1]) throw new Error(`prepare-www: pagina cere supabase-js ${cdn[1]}, în apps/mobile e ${have}. Pune aceeași versiune în package.json și rulează npm install.`);
  const v = path.join(to, 'vendor'); fs.mkdirSync(v, { recursive: true });
  for (const f of fs.readdirSync(path.join(lib, 'dist', 'umd'))) if (f.endsWith('.js')) fs.copyFileSync(path.join(lib, 'dist', 'umd', f), path.join(v, f));
  // The library file is loaded as a plain script, before the page's own code: loaded from inside a module it cannot find
  // its own address in the app (capacitor://…) and stops the whole page on „Se încarcă…”.
  fs.writeFileSync(path.join(v, 'supabase.mjs'), "export const createClient = globalThis.supabase.createClient;\n");
  html = html.replace(cdn[0], "from './vendor/supabase.mjs'");
  if (!html.includes('<script type="module">')) throw new Error('prepare-www: nu găsesc codul paginii în index.html');
  html = html.replace('<script type="module">', '<script src="vendor/supabase.js"></script>\n<script type="module">');
  // the fonts from Google never hold the page: they come when there is internet, the phone's own font shows until then
  html = html.replace(/<link href="(https:\/\/fonts\.googleapis\.com\/[^"]+)" rel="stylesheet">/, '<link href="$1" rel="stylesheet" media="print" onload="this.media=\'all\'">');
  // 📱 The app copy is marked (class="native") and gets the file that says how an app behaves (core/native.css): no
  // stretching past the ends, no word selection on a long press, no zoom. In the app a pinch must not zoom the page.
  const swap = (from, to, what) => { if (!html.includes(from)) throw new Error('prepare-www: nu găsesc ' + what + ' în index.html'); html = html.replace(from, to); };
  swap('<html lang="ro">', '<html lang="ro" class="native">', 'eticheta <html>');
  swap('content="width=device-width,initial-scale=1,viewport-fit=cover"', 'content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"', 'meta viewport');
  swap('</head>', '<link rel="stylesheet" href="core/native.css">\n</head>', '</head>');
  fs.writeFileSync(file, html);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(`www: ${prepare()} fișiere din apps/web`);
