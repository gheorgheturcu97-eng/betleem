// 🧹 Old safety copies of the library (7 Dec 2026): every „apply to the whole library” leaves a library.backup-….json
// (1–3 MB each) in Documents/Betleem, and they were never cleaned (37 copies, 57 MB on one MacBook after 3 weeks).
// Nothing is deleted: the 10 newest stay as they are, the older ones are packed (.json.gz, about a tenth of the size)
// and can still be opened (double-click on a Mac unpacks them). The daily copies in backup/ keep their own 30 days.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const COPY = /^(library\.backup-.+|inainte-de-.+|library-\d+)\.json$/;

export function tidyCopies(dataDir, { keep = 10 } = {}) {
  const out = { packed: 0, freed: 0, errors: 0 };
  let files;
  try { files = fs.readdirSync(dataDir).filter(f => COPY.test(f)); } catch { return out; }
  const withTime = files.map(f => { try { return { f, t: fs.statSync(path.join(dataDir, f)).mtimeMs }; } catch { return null; } }).filter(Boolean)
    .sort((a, b) => b.t - a.t);
  for (const { f, t } of withTime.slice(keep)) {
    const src = path.join(dataDir, f), dst = src + '.gz';
    try {
      const buf = fs.readFileSync(src), gz = zlib.gzipSync(buf, { level: 9 });
      if (zlib.gunzipSync(gz).compare(buf) !== 0) throw new Error('copia împachetată nu e identică');   // check before removing the original
      fs.writeFileSync(dst, gz); fs.utimesSync(dst, new Date(t), new Date(t));
      fs.rmSync(src); out.packed++; out.freed += buf.length - gz.length;
    } catch { out.errors++; try { if (fs.existsSync(src)) fs.rmSync(dst, { force: true }); } catch {} }
  }
  return out;
}
