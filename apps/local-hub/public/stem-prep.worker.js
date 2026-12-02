// ⚙ MD&TRACK etapa 5 (2026-12-02): the heavy loops of the multitrack, off the page's thread, so the buttons and the
// lyrics stay smooth while a song loads or is analysed. Module Worker; messages { id, op, … } → { id, data }.
//   op 'stem': { chans: [Float32Array…], rate } → stemData (16-bit channels, one when L = R, waveform peaks)
//   op 'file': { url, rate } → the same, reading a WAV here (error when it is not a WAV or not at `rate`)
//   op 'beat': { pcm: Float32Array, rate, beats } → detectBeat (exact tempo and bar 1 from a click / drums track)
import { stemData, parseWav } from './stem-data.js';
import { detectBeat } from './music.js';

self.onmessage = ({ data: m }) => {
  try {
    if (m.op === 'stem') {
      const d = stemData(m.chans, m.rate);
      self.postMessage({ id: m.id, data: d }, [...d.chans.map(c => c.buffer), d.peaks.buffer]);
    } else if (m.op === 'file') {                 // a WAV read here, without decodeAudioData (only at the engine's rate)
      fetch(m.url).then(r => r.ok ? r.arrayBuffer() : null).then(b => {
        const w = b && parseWav(b);
        if (!w || w.rate !== m.rate) return self.postMessage({ id: m.id, error: true, why: w ? 'rate' : 'format' });
        const d = stemData(w.chans, w.rate);
        self.postMessage({ id: m.id, data: d }, [...d.chans.map(c => c.buffer), d.peaks.buffer]);
      }).catch(() => self.postMessage({ id: m.id, error: true }));
      return;
    } else if (m.op === 'beat') self.postMessage({ id: m.id, data: detectBeat(m.pcm, m.rate, m.beats) });
    else self.postMessage({ id: m.id, error: true });
  } catch { self.postMessage({ id: m.id, error: true }); }
};
