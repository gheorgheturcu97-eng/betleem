// 🎧 Repetițiile mele, pachetul 2: several WAV tracks summed into one (the "Trupa" fader on the phone, and the full mix
// that plays with the screen locked). Plain Node, no ffmpeg: the WAV headers are read here, the samples are summed in
// slices (the hub keeps answering meanwhile), the result is a 32-bit float stereo WAV that afconvert turns into AAC.
// Two passes: the first finds the loudest point of the sum, the second writes it a little under full scale, so a mix of
// eight loud tracks never clips and a mix of two quiet ones is not made louder than the tracks were (gain ≤ 1).
// Plain module, tested in Node (test/wavmix.test.js).

/** The format of a WAV file: { rate, channels, bits, float, dataOffset, frames } (null when it is not a WAV we read). */
export function wavInfo(fs, file) {
  let fd; try {
    fd = fs.openSync(file, 'r'); const h = Buffer.alloc(65536); const n = fs.readSync(fd, h, 0, h.length, 0);
    if (n < 44 || h.toString('ascii', 0, 4) !== 'RIFF' || h.toString('ascii', 8, 12) !== 'WAVE') return null;
    let o = 12, fmt = null;
    while (o + 8 <= n) {
      const id = h.toString('ascii', o, o + 4), size = h.readUInt32LE(o + 4);
      if (id === 'fmt ') {
        let tag = h.readUInt16LE(o + 8); const channels = h.readUInt16LE(o + 10), rate = h.readUInt32LE(o + 12), bits = h.readUInt16LE(o + 22);
        if (tag === 0xfffe && size >= 40) tag = h.readUInt16LE(o + 32);            // WAVE_FORMAT_EXTENSIBLE: the real format in the GUID
        fmt = { rate, channels, bits, float: tag === 3 };
        if (!(tag === 1 || tag === 3) || !channels || !rate || ![16, 24, 32].includes(bits) || (tag === 3 && bits !== 32)) return null;
      }
      if (id === 'data') {
        if (!fmt) return null;
        const total = fs.fstatSync(fd).size - (o + 8), bytes = Math.min(size || total, total), frame = fmt.channels * fmt.bits / 8;
        return { ...fmt, dataOffset: o + 8, frames: Math.floor(bytes / frame) };
      }
      o += 8 + size + (size & 1);
    }
    return null;
  } catch { return null; } finally { if (fd !== undefined) try { fs.closeSync(fd); } catch {} }
}

const SLICE = 65536;                                   // frames per slice
const sampleAt = (buf, i, bits, float) => float ? buf.readFloatLE(i * 4)
  : bits === 16 ? buf.readInt16LE(i * 2) / 32768 : bits === 24 ? buf.readIntLE(i * 3, 3) / 8388608 : buf.readInt32LE(i * 4) / 2147483648;

/** One slice of every input, summed into stereo (mono goes to both sides; more than 2 channels: the first two). */
function mixSlice(fs, ins, from, count) {
  const L = new Float32Array(count), R = new Float32Array(count);
  for (const x of ins) {
    const n = Math.min(count, x.info.frames - from); if (n <= 0) continue;
    const ch = x.info.channels, bps = x.info.bits / 8, buf = Buffer.alloc(n * ch * bps);
    fs.readSync(x.fd, buf, 0, buf.length, x.info.dataOffset + from * ch * bps);
    for (let f = 0; f < n; f++) {
      const l = sampleAt(buf, f * ch, x.info.bits, x.info.float), r = ch > 1 ? sampleAt(buf, f * ch + 1, x.info.bits, x.info.float) : l;
      L[f] += l * x.gl; R[f] += r * x.gr;
    }
  }
  return [L, R];
}

/**
 * Sum the tracks into out (a 32-bit float stereo WAV). inputs: [{ file, vol = 1, pan = 0 }] (vol and pan as in MD&TRACK).
 * Returns { seconds, gain, peak }. Throws (in Romanian) when a file is not a WAV or the sample rates differ.
 */
export async function mixWavs(fs, inputs, out, { yieldEvery = 4 } = {}) {
  if (!inputs.length) throw new Error('Nu e niciun track de amestecat.');
  const ins = [];
  try {
    for (const x of inputs) {
      const info = wavInfo(fs, x.file);
      if (!info) throw new Error(`${String(x.file).split('/').pop()}: nu e un WAV pe care îl pot amesteca (doar PCM 16/24/32 sau float 32).`);
      const vol = Math.max(0, Math.min(1.5, Number(x.vol ?? 1))), pan = Math.max(-1, Math.min(1, Number(x.pan) || 0));
      ins.push({ info, fd: fs.openSync(x.file, 'r'), gl: vol * Math.min(1, 1 - pan), gr: vol * Math.min(1, 1 + pan) });
    }
    const rate = ins[0].info.rate;
    if (ins.some(x => x.info.rate !== rate)) throw new Error('Track-urile au frecvențe diferite (de exemplu 44,1 și 48 kHz); exportă-le la fel din Ableton.');
    const frames = Math.max(...ins.map(x => x.info.frames)), pause = () => new Promise(r => setImmediate(r));
    let peak = 0, k = 0;
    for (let f = 0; f < frames; f += SLICE) {                       // pass 1: the loudest point of the sum
      const [L, R] = mixSlice(fs, ins, f, Math.min(SLICE, frames - f));
      for (let i = 0; i < L.length; i++) { const a = Math.abs(L[i]), b = Math.abs(R[i]); if (a > peak) peak = a; if (b > peak) peak = b; }
      if (++k % yieldEvery === 0) await pause();
    }
    const gain = peak > 0.98 ? 0.98 / peak : 1;
    const fd = fs.openSync(out, 'w');
    try {
      const h = Buffer.alloc(44), bytes = frames * 8;
      h.write('RIFF', 0, 'ascii'); h.writeUInt32LE(36 + bytes, 4); h.write('WAVE', 8, 'ascii');
      h.write('fmt ', 12, 'ascii'); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22);
      h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34);
      h.write('data', 36, 'ascii'); h.writeUInt32LE(bytes, 40);
      fs.writeSync(fd, h);
      for (let f = 0; f < frames; f += SLICE) {                     // pass 2: written with the gain
        const [L, R] = mixSlice(fs, ins, f, Math.min(SLICE, frames - f)), b = Buffer.alloc(L.length * 8);
        for (let i = 0; i < L.length; i++) { b.writeFloatLE(L[i] * gain, i * 8); b.writeFloatLE(R[i] * gain, i * 8 + 4); }
        fs.writeSync(fd, b);
        if (++k % yieldEvery === 0) await pause();
      }
    } finally { fs.closeSync(fd); }
    return { seconds: Math.round(frames / rate * 10) / 10, gain: Math.round(gain * 1000) / 1000, peak: Math.round(peak * 1000) / 1000 };
  } finally { for (const x of ins) try { fs.closeSync(x.fd); } catch {} }
}
