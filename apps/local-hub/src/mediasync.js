// 🖼 R3 (8 Dec 2026): the background pictures, the same on every computer of the church, through Reverb online
// (no Tailscale, no network setup). Every 15 minutes, and soon after the computer is linked:
//  · a picture here that is not online (or changed here) goes up; a picture online that is not here comes down;
//  · a name that exists on both with different pictures is never overwritten (the one here stays, it is reported);
//  · nothing is ever deleted on another computer (a deleted picture just stops going up, and does not come back here);
//  · only pictures and live backgrounds (.jpg .png .webp .gif .viu), at most 6 MB each; films and tracks travel on the
//    church Wi-Fi (they are too big for the online space);
//  · the backgrounds that come with the app are skipped (every computer has them already).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const MEDIA_EXT = /\.(jpe?g|png|webp|gif|viu)$/i;
const MAX = 6 * 1024 * 1024;
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.viu': 'application/octet-stream' };

/** One round. call(action, extra) → reverb-hub; returns { up, down, same, conflicts, error } */
export async function syncMedia({ mediaDir, cacheFile, call, skip = new Set(), fetchImpl = fetch, maxUp = 40, maxDown = 40, log = () => {} }) {
  const out = { up: 0, down: 0, same: 0, conflicts: [], error: '' };
  let cache = {}; try { cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch {}
  const shaOf = (f, st) => {                                    // hashed once per file version (size + time)
    const k = `${st.size}:${Math.round(st.mtimeMs)}`;
    if (cache[f]?.k === k) return cache[f].sha;
    const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(mediaDir, f))).digest('hex');
    cache[f] = { k, sha }; return sha;
  };
  const local = new Map();
  for (const f of fs.readdirSync(mediaDir)) {
    if (!MEDIA_EXT.test(f) || f.startsWith('.') || skip.has(f)) continue;
    let st; try { st = fs.statSync(path.join(mediaDir, f)); } catch { continue; }
    if (!st.isFile() || st.size <= 0 || st.size > MAX) continue;
    try { local.set(f, { sha: shaOf(f, st), bytes: st.size }); } catch {}
  }
  const remote = new Map((await call('mediaList')).files.map(x => [x.name, x]));
  // up
  for (const [name, l] of local) {
    const r = remote.get(name);
    if (r?.sha256 === l.sha) { out.same++; continue; }
    if (r && r.sha256 !== l.sha) { out.conflicts.push(name); continue; }     // another picture with this name online: leave both
    if (out.up >= maxUp) continue;
    try {
      const put = await call('mediaPut', { name, sha256: l.sha, bytes: l.bytes });
      if (!put.exists) {
        const buf = fs.readFileSync(path.join(mediaDir, name));
        const res = await fetchImpl(put.url, { method: 'PUT', body: buf, headers: { 'content-type': MIME[path.extname(name).toLowerCase()] || 'application/octet-stream', 'x-upsert': 'true' }, signal: AbortSignal.timeout(120000) });
        if (!res.ok) throw new Error('încărcarea a răspuns ' + res.status);
        await call('mediaDone', { name, sha256: l.sha, bytes: l.bytes });
      }
      out.up++;
    } catch (e) { if (e.status === 413) { out.error = e.message; break; } log('poza ' + name + ': ' + e.message); }
  }
  // down
  // a picture this computer had and someone deleted here (it is in the cache but not on disk) does not come back
  const want = [...remote.values()].filter(r => !local.has(r.name) && !cache[r.name] && !skip.has(r.name) && MEDIA_EXT.test(r.name) && !/[\\/]/.test(r.name) && !fs.existsSync(path.join(mediaDir, r.name))).slice(0, maxDown);
  for (let i = 0; i < want.length; i += 20) {
    const { links } = await call('mediaGet', { names: want.slice(i, i + 20).map(r => r.name) });
    for (const l of links || []) {
      try {
        const res = await fetchImpl(l.url, { signal: AbortSignal.timeout(120000) });
        if (!res.ok) throw new Error('descărcarea a răspuns ' + res.status);
        const buf = Buffer.from(await res.arrayBuffer());
        if (crypto.createHash('sha256').update(buf).digest('hex') !== l.sha256) throw new Error('poza a ajuns stricată');
        const dst = path.join(mediaDir, path.basename(l.name)), tmp = dst + '.part';
        if (fs.existsSync(dst)) continue;                         // appeared meanwhile: never overwritten
        fs.writeFileSync(tmp, buf); fs.renameSync(tmp, dst); out.down++;
        const st = fs.statSync(dst); cache[l.name] = { k: `${st.size}:${Math.round(st.mtimeMs)}`, sha: l.sha256 };
      } catch (e) { log('poza ' + l.name + ': ' + e.message); }
    }
  }
  try { fs.writeFileSync(cacheFile, JSON.stringify(cache)); } catch {}
  return out;
}
