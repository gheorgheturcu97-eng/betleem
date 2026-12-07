// 🎙 Point 9, step 3 (2026-12-07): the guide track on the timeline, added or recorded as a row under the song.
// Recording: the music director speaks the cues („Verse”, „Chorus”, „1 2 3 4”…) into the MD mic while the song plays;
// the take is placed on the song's own time by the audio clock (not by when the page got it), so it lines up with the
// tracks like a stem. A take over an existing recorded guide is a punch-in: only the part sung over is replaced
// (short crossfades at its edges), the rest stays. The result is one more WAV stem, „Guide (voce)”: nothing in the
// engine changes, and it routes to the in-ear like every guide (audio-routes.js: guide → cue).
// The automatic Click + Guide (docs/CLICK-GUIDE-AUTO.md) stays its own engine (guide.js, buildAroundRecording); this only
// records a human voice and offers the paths that exist.

/** a stem that is a guide / cue track (the same words as audio-routes.js and rehearsal.js; a click is not) */
export const isGuideStem = s => { const n = String(s?.name || s?.file || '').toLowerCase(); return /guide|ghid|\bcues?\b|count ?in|numărătoare|numaratoare/.test(n) && !/click|metronom/.test(n); };
/** a guide recorded here (its file name says so): a new take over it is a punch-in */
export const isVoiceGuide = s => /-ghid-voce/i.test(String(s?.file || ''));
export const VOICE_NAME = 'Guide (voce)';

/** the offset between the audio clock and the song while it plays: song second = clock second + offset. From pairs
 *  sampled together, the middle one (a slow frame does not move it). null without pairs. */
export function clockOffset(pairs) {
  const d = pairs.map(([clock, song]) => song - clock).filter(Number.isFinite).sort((a, b) => a - b);
  return d.length ? d[d.length >> 1] : null;
}

/**
 * The take on the song's time.
 *  chunks: [{ frame, data }] from rec-worklet.js (frame = audio clock frame of data[0])
 *  sr: the clock's sample rate · offset: clockOffset() · inLat: the input's latency (s) · len: the song's length (s)
 *  base: the guide recorded before (Float32Array at sr) or null; a take over it replaces only [a, b)
 * Returns { data, a, b, peak } (a, b in song seconds; peak of the take alone), or null when nothing landed in the song.
 */
export function placeTake({ chunks, sr, offset, inLat = 0, len, base = null }) {
  const n = Math.max(1, Math.round(Math.max(len || 0, base ? base.length / sr : 0) * sr));
  const take = new Float32Array(n), has = new Uint8Array(n);
  let a = Infinity, b = -Infinity, peak = 0;
  for (const c of chunks || []) {
    const s0 = Math.round((c.frame / sr - inLat + offset) * sr);
    for (let k = 0; k < c.data.length; k++) {
      const s = s0 + k; if (s < 0 || s >= n) continue;
      const v = c.data[k]; take[s] = v; has[s] = 1; if (s < a) a = s; if (s > b) b = s;
      const m = v < 0 ? -v : v; if (m > peak) peak = m;
    }
  }
  if (!(b >= a)) return null;
  b += 1;
  const out = new Float32Array(n);
  if (base) out.set(base.subarray(0, n));
  const xf = Math.min(Math.round(sr * 0.01), Math.floor((b - a) / 2));   // 10 ms in and out of the take over the old one
  for (let s = a; s < b; s++) {
    if (!has[s]) continue;                            // a hole in the input: the old guide (or silence) stays there
    const w = !base ? 1 : Math.min(1, (s - a + 1) / Math.max(1, xf), (b - s) / Math.max(1, xf));
    out[s] = take[s] * w + out[s] * (1 - w);
  }
  return { data: out, a: a / sr, b: b / sr, peak };
}

/** 16-bit mono WAV bytes */
export function wavBytes(d, sr) {
  const n = d.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, d[i])) * 32767), true);
  return new Uint8Array(buf);
}

/** what goes to the hub: the song's stems with the take put in (a punch-in keeps its row; a new guide mutes the others) */
export function stemsWithTake(stems, file, { punch = -1 } = {}) {
  const base = stems.map(x => ({ file: x.file, name: x.name, vol: x.vol ?? 1, muted: !!x.muted, pan: x.pan || 0, ...(x.env ? { env: x.env } : {}), ...(x.src ? { src: x.src, clips: x.clips } : {}) }));
  if (punch >= 0 && base[punch]) { base[punch] = { ...base[punch], file }; return { stems: base, muted: [] }; }
  const muted = [];
  for (const x of base) if (isGuideStem(x) && !x.muted) { x.muted = true; muted.push(x.name || x.file); }
  return { stems: [...base, { file, name: VOICE_NAME, vol: 1 }], muted };
}

/**
 * Starts listening on a mic in the engine's own audio context (same clock as the tracks).
 * Returns { stop(): Promise<chunks>, cancel(), level(), inLat, channels }.
 */
export async function startTake(ctx, { deviceId = '', channel = 1 } = {}) {
  await ctx.audioWorklet.addModule('/rec-worklet.js');
  const want = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 32 } };
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: deviceId ? { ...want, deviceId: { exact: deviceId } } : want }); }
  catch (e) { if (!deviceId) throw e; stream = await navigator.mediaDevices.getUserMedia({ audio: want }); }   // the MD mic is not plugged in: the usual one
  const src = ctx.createMediaStreamSource(stream), n = Math.max(1, src.channelCount || 1), sp = ctx.createChannelSplitter(n);
  const one = ctx.createGain(), tap = new AudioWorkletNode(ctx, 'rec-tap', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' });
  const sink = ctx.createGain(); sink.gain.value = 0;   // keeps the tap running; nothing is heard
  src.connect(sp); sp.connect(one, Math.min(Math.max(1, channel), n) - 1); one.connect(tap); tap.connect(sink); sink.connect(ctx.destination);
  const chunks = []; let last = 0, done = null;
  tap.port.onmessage = e => {
    if (e.data?.done) return done?.();
    chunks.push(e.data); let p = 0; for (const v of e.data.data) { const m = v < 0 ? -v : v; if (m > p) p = m; } last = Math.max(p, last * 0.6);   // about the last second, not only the last ¼ s
  };
  const set = stream.getAudioTracks()[0]?.getSettings?.() || {};
  const inLat = Math.min(0.2, Math.max(0, Number(set.latency) || 0.01));
  const close = () => { try { src.disconnect(); one.disconnect(); tap.disconnect(); sink.disconnect(); } catch {} stream.getTracks().forEach(t => t.stop()); };
  return {
    inLat, channels: n, level: () => last,
    stop: () => new Promise(ok => { done = () => { close(); ok(chunks); }; tap.port.postMessage('stop'); setTimeout(() => done?.(), 600); }),
    cancel: () => { tap.port.postMessage('stop'); close(); },
  };
}
