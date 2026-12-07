// ✂ Point 9, step 4 (2026-12-07, approved by the owner): audio clips on a song's tracks — cut, moved, trimmed, removed,
// duplicated — like the arrangement of a DAW, without touching the original files.
//
// How it is kept (on the song, per stem):
//   stem.file  = what plays (a WAV made here from the clips: the engine stays exactly as it was)
//   stem.src   = the original file, never changed
//   stem.clips = [{ at, a, b }]: the part a..b of src (file seconds) sounds from `at` (song seconds); none overlap
// A stem without src is the whole file from 0, as before (Sunday: nothing changes for a track nobody cut).
// „Readu track-ul întreg” = file back to src, src and clips gone. Every made WAV stays in media (undo goes back to it).
// The ideas only (a block's edges apart from the part of the file it plays; cut = two clips) as in Live; nothing copied.

export const MAX_CLIPS = 64, MIN_CLIP = 0.05, LIMIT = 7200;
const r3 = x => Math.round(x * 1000) / 1000;

/** clips checked: numbers in range, sorted, no overlap (a little touching is fine), at most MAX_CLIPS; null when not usable */
export function cleanClips(c) {
  if (!Array.isArray(c) || !c.length || c.length > MAX_CLIPS) return null;
  const out = [];
  for (const x of c) {
    const at = Number(x?.at), a = Number(x?.a), b = Number(x?.b);
    if (![at, a, b].every(Number.isFinite) || at < 0 || a < 0 || b > LIMIT || at > LIMIT || b - a < MIN_CLIP - 1e-9) return null;
    out.push({ at: r3(at), a: r3(a), b: r3(b) });
  }
  out.sort((p, q) => p.at - q.at);
  for (let k = 1; k < out.length; k++) if (out[k].at < clipEnd(out[k - 1]) - 0.002) return null;
  return out;
}
export const clipEnd = c => c.at + (c.b - c.a);
export const clipsEnd = cl => cl.reduce((m, c) => Math.max(m, clipEnd(c)), 0);
export const wholeClip = len => [{ at: 0, a: 0, b: r3(len) }];
/** the stem's clips (a stem never cut = the whole file, `len` long) */
export const clipsOf = (stem, len) => (stem?.src && cleanClips(stem.clips)) || wholeClip(len);
/** the clips say „the whole file from 0” (then the stem goes back to its original) */
export const isWhole = (cl, len) => cl.length === 1 && Math.abs(cl[0].at) < 0.002 && Math.abs(cl[0].a) < 0.002 && cl[0].b >= len - 0.01;
/** the clip under song second t (−1 = none) */
export const clipAt = (cl, t) => cl.findIndex(c => t >= c.at && t < clipEnd(c));

/** cut the clip under t in two (nothing when too near an edge) */
export function splitAt(cl, t) {
  const k = clipAt(cl, t); if (k < 0) return null;
  const c = cl[k], f = c.a + (t - c.at);
  if (t - c.at < MIN_CLIP || clipEnd(c) - t < MIN_CLIP) return null;
  return [...cl.slice(0, k), { at: c.at, a: c.a, b: r3(f) }, { at: r3(t), a: r3(f), b: c.b }, ...cl.slice(k + 1)];
}
/** clip k moved to start at `at`, kept between its neighbours (it never covers another) */
export function moveClip(cl, k, at) {
  const c = cl[k]; if (!c) return cl;
  const len = c.b - c.a, lo = k ? clipEnd(cl[k - 1]) : 0, hi = cl[k + 1] ? cl[k + 1].at - len : LIMIT - len;
  const t = Math.max(lo, Math.min(hi, at));
  return cl.map((x, j) => j === k ? { ...x, at: r3(t) } : x);
}
/** an edge of clip k to song second t: 'a' = its start (the file's part moves with it), 'b' = its end. srcLen = the file's length */
export function trimClip(cl, k, side, t, srcLen = LIMIT) {
  const c = cl[k]; if (!c) return cl;
  let n;
  if (side === 'a') {
    const lo = Math.max(k ? clipEnd(cl[k - 1]) : 0, c.at - c.a), hi = clipEnd(c) - MIN_CLIP, at = Math.max(lo, Math.min(hi, t));
    n = { at: r3(at), a: r3(c.a + (at - c.at)), b: c.b };
  } else {
    const lo = c.at + MIN_CLIP, hi = Math.min(cl[k + 1] ? cl[k + 1].at : LIMIT, c.at + (srcLen - c.a)), e = Math.max(lo, Math.min(hi, t));
    n = { ...c, b: r3(c.a + (e - c.at)) };
  }
  return cl.map((x, j) => j === k ? n : x);
}
export const removeClip = (cl, k) => cl.filter((_, j) => j !== k);
/** a copy of clip k right after it (a chorus once more); null when the next clip leaves no room */
export function duplicateClip(cl, k) {
  const c = cl[k]; if (!c) return null;
  const at = clipEnd(c), len = c.b - c.a;
  if (cl[k + 1] && cl[k + 1].at < at + len - 0.002) return null;
  if (cl.length >= MAX_CLIPS) return null;
  return [...cl.slice(0, k + 1), { at: r3(at), a: c.a, b: c.b }, ...cl.slice(k + 1)];
}

/** the audio of the clips: channels (Float32Array[] of the source at sr) → new channels, silence between clips,
 *  5 ms in and out of every clip so a cut never clicks */
export function renderClips(chs, sr, cl) {
  const n = Math.max(1, Math.round(clipsEnd(cl) * sr)), fade = Math.round(sr * 0.005);
  const out = chs.map(() => new Float32Array(n));
  for (const c of cl) {
    const s0 = Math.round(c.at * sr), f0 = Math.round(c.a * sr), len = Math.round((c.b - c.a) * sr);
    for (let ch = 0; ch < chs.length; ch++) {
      const src = chs[ch], dst = out[ch];
      for (let k = 0; k < len; k++) {
        const s = s0 + k, f = f0 + k; if (s >= n || f >= src.length) break;
        const w = Math.min(1, (k + 1) / fade, (len - k) / fade);
        dst[s] += src[f] * w;
      }
    }
  }
  return out;
}
/** 16-bit PCM WAV of any number of channels */
export function wavOf(chs, sr) {
  const nc = chs.length, n = chs[0]?.length || 0, buf = new ArrayBuffer(44 + n * nc * 2), v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * nc * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nc, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * nc * 2, true); v.setUint16(32, nc * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * nc * 2, true);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) { v.setInt16(o, Math.round(Math.max(-1, Math.min(1, chs[c][i])) * 32767), true); o += 2; }
  return new Uint8Array(buf);
}
/** a short name for the made file, the same for the same clips (undo / redo reuse it) */
export function clipsName(src, cl) {
  let h = 2166136261; const s = src + JSON.stringify(cl);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return String(src).replace(/\.[^.]+$/, '').slice(0, 60) + '-bucati-' + (h >>> 0).toString(36) + '.wav';
}
/** what a stem keeps of its clips when the page sends the stems again (mixer, lines, guide…) */
export const keepClips = x => x?.src && cleanClips(x.clips) ? { src: x.src, clips: cleanClips(x.clips) } : {};
/** for the screen: „3 bucăți · 2:14” */
export const clipsText = cl => `${cl.length} ${cl.length === 1 ? 'bucată' : 'bucăți'}`;
