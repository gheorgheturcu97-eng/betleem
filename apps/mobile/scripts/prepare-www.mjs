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
export const SKIP = ['CNAME', '.nojekyll', '.DS_Store', 'descarca.html', 'proba-feedback'];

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
  return n;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(`www: ${prepare()} fișiere din apps/web`);
