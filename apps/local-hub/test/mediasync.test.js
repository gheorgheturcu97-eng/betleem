import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { syncMedia } from '../src/mediasync.js';

// a fake Reverb online: one bucket, rows by name, signed links that are just keys
function fakeOnline() {
  const rows = new Map(), blobs = new Map();
  const call = async (action, x = {}) => {
    if (action === 'mediaList') return { files: [...rows.values()].map(({ name, sha256, bytes }) => ({ name, sha256, bytes })) };
    if (action === 'mediaPut') { if ([...rows.values()].some(r => r.sha256 === x.sha256)) { rows.set(x.name, { ...x }); return { exists: true }; } return { url: 'put:' + x.sha256 }; }
    if (action === 'mediaDone') { if (!blobs.has(x.sha256)) throw new Error('no blob'); rows.set(x.name, { ...x }); return { ok: true }; }
    if (action === 'mediaGet') return { links: x.names.filter(n => rows.has(n)).map(n => ({ name: n, sha256: rows.get(n).sha256, url: 'get:' + rows.get(n).sha256 })) };
  };
  const fetchImpl = async (url, o = {}) => {
    if (url.startsWith('put:')) { blobs.set(url.slice(4), Buffer.from(o.body)); return { ok: true }; }
    const b = blobs.get(url.slice(4)); return { ok: !!b, status: b ? 200 : 404, arrayBuffer: async () => b };
  };
  return { call, fetchImpl, rows };
}

test('🖼 R3: the pictures of one computer reach the other through Reverb online; nothing overwritten, nothing deleted', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'msync-')), A = path.join(tmp, 'a'), B = path.join(tmp, 'b');
  fs.mkdirSync(A); fs.mkdirSync(B);
  const pic = s => crypto.createHash('sha256').update(s).digest();
  fs.writeFileSync(path.join(A, 'Anunt tabara.jpg'), pic('tabara'));
  fs.writeFileSync(path.join(A, 'fundal-apus-cald.jpg'), pic('bundled'));          // comes with the app: skipped
  fs.writeFileSync(path.join(A, 'track.wav'), pic('audio'));                       // not a picture: stays home
  fs.writeFileSync(path.join(B, 'Predica 1.png'), pic('predica'));
  fs.writeFileSync(path.join(B, 'Anunt tabara.jpg.part'), 'x');
  const on = fakeOnline(), skip = new Set(['fundal-apus-cald.jpg']);
  const ra = await syncMedia({ mediaDir: A, cacheFile: path.join(tmp, 'ca.json'), call: on.call, fetchImpl: on.fetchImpl, skip });
  assert.equal(ra.up, 1);
  const rb = await syncMedia({ mediaDir: B, cacheFile: path.join(tmp, 'cb.json'), call: on.call, fetchImpl: on.fetchImpl, skip });
  assert.equal(rb.up, 1); assert.equal(rb.down, 1);
  assert.deepEqual(fs.readFileSync(path.join(B, 'Anunt tabara.jpg')), pic('tabara'), 'arrived whole');
  const ra2 = await syncMedia({ mediaDir: A, cacheFile: path.join(tmp, 'ca.json'), call: on.call, fetchImpl: on.fetchImpl, skip });
  assert.equal(ra2.down, 1); assert.ok(fs.existsSync(path.join(A, 'Predica 1.png')));
  assert.ok(!fs.existsSync(path.join(B, 'track.wav')) && !fs.existsSync(path.join(B, 'fundal-apus-cald.jpg')));
  // the same name with another picture on B: never overwritten, reported
  fs.writeFileSync(path.join(B, 'Anunt tabara.jpg'), pic('alta'));
  const rb2 = await syncMedia({ mediaDir: B, cacheFile: path.join(tmp, 'cb.json'), call: on.call, fetchImpl: on.fetchImpl, skip });
  assert.deepEqual(rb2.conflicts, ['Anunt tabara.jpg']);
  const ra3 = await syncMedia({ mediaDir: A, cacheFile: path.join(tmp, 'ca.json'), call: on.call, fetchImpl: on.fetchImpl, skip });
  assert.deepEqual(fs.readFileSync(path.join(A, 'Anunt tabara.jpg')), pic('tabara'), 'A keeps its own');
  // a picture deleted on A is not deleted on B
  fs.rmSync(path.join(A, 'Predica 1.png'));
  await syncMedia({ mediaDir: A, cacheFile: path.join(tmp, 'ca.json'), call: on.call, fetchImpl: on.fetchImpl, skip });
  assert.ok(fs.existsSync(path.join(B, 'Predica 1.png')), 'still on B');
  assert.ok(!fs.existsSync(path.join(A, 'Predica 1.png')), 'and does not come back on A');
});
