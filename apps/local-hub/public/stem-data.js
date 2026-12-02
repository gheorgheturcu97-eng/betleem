// Etapa 2/5 (2026-12-02): a decoded stem made ready for the engine. Plain module (no browser API): used by the
// stem-prep Worker, by music.js as a fallback, and by the tests.
/**
 * A decoded stem made ready for the engine (etapa 2): 16-bit samples (half the memory of Float32; -96 dB noise floor,
 * like a CD), one channel when left and right are the same (click, guide and bass are often mono in a stereo file), and
 * the waveform peaks (one point every 20 ms, max 40 000), so the lanes do not decode the file a second time.
 */
export function stemData(channels, rate) {
  const src = channels.slice(0, 2);
  if (src.length === 2) { const [l, r] = src; let same = l.length === r.length; for (let i = 0; same && i < l.length; i++) if (l[i] !== r[i]) same = false; if (same) src.pop(); }
  const chans = src.map(f => { const q = new Int16Array(f.length); for (let i = 0; i < f.length; i++) { const v = f[i]; q[i] = v >= 1 ? 32767 : v <= -1 ? -32768 : Math.round(v * 32767); } return q; });
  const ch = src[0] || new Float32Array(0), dur = ch.length / rate, n = Math.min(40000, Math.max(900, Math.ceil(dur * 50))), step = Math.max(1, Math.floor(ch.length / n)), peaks = new Float32Array(n);
  for (let i = 0; i < n; i++) { let m = 0; for (let j = i * step, e = Math.min(ch.length, j + step); j < e; j += 4) m = Math.max(m, Math.abs(ch[j])); peaks[i] = m; }
  return { chans, dur, peaks };
}


/**
 * ⚙ etapa 5: read a WAV file (PCM 16 / 24 / 32-bit or 32-bit float, also WAVE_FORMAT_EXTENSIBLE) without
 * decodeAudioData, which blocks the page's thread ~160 ms per 5-minute stem. Returns { rate, chans: [Float32Array L, R?] }
 * or null (not a WAV we can read: the page decodes it the usual way).
 */
export function parseWav(buf) {
  const v = new DataView(buf instanceof ArrayBuffer ? buf : buf.buffer, buf.byteOffset || 0, buf.byteLength);
  const tag = o => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
  if (v.byteLength < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return null;
  let fmt = null, data = null;
  for (let o = 12; o + 8 <= v.byteLength;) {
    const id = tag(o), size = v.getUint32(o + 4, true), body = o + 8;
    if (id === 'fmt ') {
      let format = v.getUint16(body, true);
      const ch = v.getUint16(body + 2, true), rate = v.getUint32(body + 4, true), bits = v.getUint16(body + 14, true);
      if (format === 0xfffe && size >= 40) format = v.getUint16(body + 24, true);   // the sub-format of WAVE_FORMAT_EXTENSIBLE
      fmt = { format, ch, rate, bits };
    } else if (id === 'data') { data = { o: body, n: Math.min(size, v.byteLength - body) }; break; }
    o = body + size + (size & 1);
  }
  if (!fmt || !data || !fmt.ch || !fmt.rate) return null;
  const { format, ch, bits } = fmt, bps = bits / 8, frame = bps * ch, frames = Math.floor(data.n / frame), keep = Math.min(2, ch);
  if (!((format === 1 && (bits === 16 || bits === 24 || bits === 32)) || (format === 3 && bits === 32))) return null;
  const chans = Array.from({ length: keep }, () => new Float32Array(frames));
  for (let c = 0; c < keep; c++) {
    const out = chans[c];
    for (let i = 0, o = data.o + c * bps; i < frames; i++, o += frame) {
      out[i] = format === 3 ? v.getFloat32(o, true)
        : bits === 16 ? v.getInt16(o, true) / 32768
        : bits === 24 ? ((v.getUint8(o) | (v.getUint8(o + 1) << 8) | (v.getInt8(o + 2) << 16)) / 8388608)
        : v.getInt32(o, true) / 2147483648;
    }
  }
  return { rate: fmt.rate, chans };
}
