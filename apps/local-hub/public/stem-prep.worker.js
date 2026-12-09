// ⚙ MD&TRACK etapa 5 (2026-12-02): the heavy loops of the multitrack, off the page's thread, so the buttons and the
// lyrics stay smooth while a song loads or is analysed. Module Worker; messages { id, op, … } → { id, data }.
//   op 'stem': { chans: [Float32Array…], rate } → stemData (16-bit channels, one when L = R, waveform peaks)
//   op 'file': { url, rate } → the same, reading a WAV here (error when it is not a WAV or not at `rate`)
//   op 'structure': { pcm, rate, grid } → structure.js: the song's parts from the music (no guide)
//   op 'bench': { opts } → md-check.js benchEngine: how much of the real time the engine needs on this computer
//   op 'beat': { pcm: Float32Array, rate, beats } → detectBeat (exact tempo and bar 1 from a click / drums track)
//   op 'clickmap' / 'mixmap': { pcm, rate, hint } → beat-map.js clickMap / analyzeMix (⏱ A3: the song map, tempo changes too)
//   op 'cueplan': { map, pcm: { mix, low?, harm?, voc?, band? }, rate, marks, words, beats } → cue-rules.js planSong (⏱ A4 + 6.7)
import { stemData, parseWav } from './stem-data.js';
import { detectBeat } from './music.js';
import { barFeatures, structure } from './structure.js';
import { StemCore } from './stem-worklet.js';
import { benchEngine } from './md-check.js';
import { clickMap, analyzeMix } from './beat-map.js';
import { planSong } from './cue-rules.js';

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
    } else if (m.op === 'structure') self.postMessage({ id: m.id, data: structure(barFeatures(m.pcm, m.rate, m.grid)) });   // ✦ etapa 7
    else if (m.op === 'bench') self.postMessage({ id: m.id, data: benchEngine(StemCore, m.opts || {}) });   // 🩺 etapa 13
    else if (m.op === 'beat') self.postMessage({ id: m.id, data: detectBeat(m.pcm, m.rate, m.beats) });
    else if (m.op === 'clickmap') self.postMessage({ id: m.id, data: clickMap(m.pcm, m.rate, m.hint || {}) });
    else if (m.op === 'mixmap') self.postMessage({ id: m.id, data: analyzeMix(m.pcm, m.rate, m.hint || {}) });
    else if (m.op === 'cueplan') self.postMessage({ id: m.id, data: planSong(m) });
    else self.postMessage({ id: m.id, error: true });
  } catch { self.postMessage({ id: m.id, error: true }); }
};
