// 🔗 M2d: writes the two small files app.reverbw.com must hold, so a Reverb link tapped on the phone opens the app.
//   node scripts/make-links.mjs --apple <numărul echipei Apple, 10 caractere> [--android <amprenta SHA-256>] [--android <a doua>]
// Neither value is a secret (both end up public on the site), but they are yours: this script only writes files in
// apps/web/.well-known; it sends nothing anywhere. The files reach the site only when the phone page is published.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { appleFile, androidFile } from '../../web/core/applink.js';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'web', '.well-known');
export function makeLinks({ apple, android = [] }, out = OUT) {
  const made = [];
  fs.mkdirSync(out, { recursive: true });
  if (apple) { fs.writeFileSync(path.join(out, 'apple-app-site-association'), JSON.stringify(appleFile(apple), null, 2) + '\n'); made.push('apple-app-site-association'); }
  if (android.length) { fs.writeFileSync(path.join(out, 'assetlinks.json'), JSON.stringify(androidFile(android), null, 2) + '\n'); made.push('assetlinks.json'); }
  return made;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), take = flag => a.flatMap((x, i) => x === flag && a[i + 1] ? [a[i + 1]] : []);
  const apple = take('--apple')[0], android = take('--android');
  if (!apple && !android.length) { console.error('Folosire: node scripts/make-links.mjs --apple <numărul echipei Apple> [--android <amprenta SHA-256>]'); process.exit(1); }
  try { console.log('Scris în apps/web/.well-known: ' + makeLinks({ apple, android }).join(', ')); } catch (e) { console.error(e.message); process.exit(1); }
}
