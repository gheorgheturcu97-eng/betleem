// 🎙 Spoken commands, in Romanian.
// In a browser that can (Chrome, Safari, phones) it uses the browser's own speech recognition.
// In the desktop app it uses Whisper on this computer (downloaded once, ~80 MB, then it works offline).
const isElectron = /Electron/i.test(navigator.userAgent);
const Native = window.SpeechRecognition || window.webkitSpeechRecognition;

let current = null;                                  // the listening in progress: { stop() }
export const listening = () => !!current;
export function stopListening() { current?.stop(); }

/** Listen until the speaker is quiet (or stop is pressed). Resolves with the text.
 *  hold = true: „ține apăsat ca să vorbești”: it listens until stopListening() (the button is let go), not until a pause. */
export function listen({ lang = 'ro-RO', onState = () => {}, hold = false } = {}) {
  if (current) { current.stop(); return Promise.resolve(''); }
  return engine() === 'browser' ? nativeListen(lang, onState, hold) : whisperListen(onState, hold);
}
/** Which way this computer understands speech (shown in ⚙ and in the hint under the button).
 *  A microphone chosen in ⚙ → Whisper, because the browser's own recognition always hears the computer's default input. */
export const engine = () => Native && !isElectron && !aiMic() ? 'browser' : 'whisper';

// 🎙 the Assistant's own microphone (⚙ → „Microfonul pentru Asistent”), so the whole Mac keeps its own input
const MIC_KEY = 'reverb.aiMic';
export const aiMic = () => { try { return localStorage.getItem(MIC_KEY) || ''; } catch { return ''; } };
export function setAiMic(id) { try { id ? localStorage.setItem(MIC_KEY, id) : localStorage.removeItem(MIC_KEY); } catch {} }
/** The microphones of this computer: [{ id, name }]. Names show only after the page was allowed the microphone once. */
export async function microphones() {
  let list = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput');
  if (list.length && !list.some(d => d.label)) {
    try { const s = await Promise.race([navigator.mediaDevices.getUserMedia({ audio: true }), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 3000))]); s.getTracks().forEach(t => t.stop()); list = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput'); } catch {}
  }
  return list.filter(d => d.deviceId !== 'communications').map((d, i) => ({ id: d.deviceId === 'default' ? '' : d.deviceId, name: d.label || 'Microfon ' + (i + 1) }));
}

function nativeListen(lang, onState, hold = false) {
  return new Promise((ok, no) => {
    const r = new Native(); r.lang = lang; r.interimResults = true; r.maxAlternatives = 1; r.continuous = !!hold;
    let text = '';
    r.onresult = e => { text = [...e.results].map(x => x[0].transcript).join(' '); onState({ listening: true, text }); };
    r.onerror = e => { current = null; onState({ listening: false }); e.error === 'no-speech' ? ok('') : no(new Error('Microfonul nu a mers: ' + e.error)); };
    r.onend = () => { current = null; onState({ listening: false, text }); ok(text.trim()); };
    current = { stop: () => r.stop() };
    onState({ listening: true, text: '' }); r.start();
  });
}

// ---- Whisper on this computer (transformers.js): a small model that understands Romanian
// It runs in a Worker (whisper.worker.js), so the page does not freeze while it listens; where a Worker can't load it,
// on the page's thread as before.
let asr = null, asrP = null;
/** Whisper is downloaded once (~80 MB, kept in the browser cache). Progress is for all files together, and a
 *  download that stops for 60 s ends with a clear message (instead of staying at 0% forever).
 *  Returns model(pcm, opts) → { text, chunks }. */
async function whisper(onState) {
  if (asr) return asr;
  if (asrP) return asrP;
  asrP = (async () => {
    onState({ loading: true, note: 'Pregătesc recunoașterea vocii (prima dată se descarcă ~80 MB)…' });
    try { return asr = await whisperWorker(onState); }
    catch (e) { if (/internet|descărcarea/i.test(e.message)) throw e; return asr = await whisperHere(onState); }
  })();
  try { return await asrP; } catch (e) { asrP = null; onState({ loading: false, error: e.message }); throw e; }
}
const progressNote = (got, tot) => `Descarc vocea: ${Math.round(got / tot * 100)}% (${(got / 1e6).toFixed(0)} din ${(tot / 1e6).toFixed(0)} MB)`;
function stallGuard() {
  let last = Date.now(), timer;
  const watch = new Promise((_, bad) => { timer = setInterval(() => { if (Date.now() - last > 60_000) bad(new Error('Descărcarea vocii s-a oprit (internet slab?). Încearcă din nou; continuă de unde a rămas.')); }, 5000); });
  return { watch, tick: () => { last = Date.now(); }, done: () => clearInterval(timer) };
}
async function whisperWorker(onState) {
  const w = new Worker(new URL('/whisper.worker.js', location.href), { type: 'module' });
  const wait = new Map(); let seq = 0, g = null;
  w.onmessage = ({ data: m }) => {
    const p = wait.get(m.id); if (!p) return;
    if (m.progress) { g?.tick(); if (m.progress.tot) onState({ loading: true, note: progressNote(m.progress.got, m.progress.tot) }); return; }
    wait.delete(m.id); m.error ? p.no(new Error(m.error)) : p.ok(m.data);
  };
  const dead = new Promise((_, no) => { w.onerror = e => { e.preventDefault?.(); no(new Error('worker: ' + (e.message || 'nu pornește'))); }; });
  const call = (op, pcm, opts) => Promise.race([dead, new Promise((ok, no) => { const id = ++seq; wait.set(id, { ok, no }); w.postMessage({ id, op, pcm, opts }); })]);
  g = stallGuard();
  try { await Promise.race([g.watch, call('load')]); } catch (e) { w.terminate(); throw e; } finally { g.done(); g = null; }
  return (pcm, opts) => call('run', pcm.slice(), opts);        // a copy: the caller keeps its audio
}
async function whisperHere(onState) {
  let lib;
  try { lib = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2'); }
  catch { throw new Error('Nu pot descărca recunoașterea vocii. Ai internet? (prima dată e nevoie, apoi merge și fără)'); }
  const { pipeline, env } = lib;
  env.allowLocalModels = false;
  const files = {}, g = stallGuard();
  try {
    return await Promise.race([g.watch, pipeline('automatic-speech-recognition', 'onnx-community/whisper-base', {
      dtype: 'q8', progress_callback: p => {
        g.tick();
        if (p.file && p.total) files[p.file] = [p.loaded || 0, p.total];
        const all = Object.values(files), got = all.reduce((x, f) => x + f[0], 0), tot = all.reduce((x, f) => x + f[1], 0);
        if (tot) onState({ loading: true, note: progressNote(got, tot) });
      } })]);
  } finally { g.done(); }
}

/** Without any AI: where someone speaks in a guide track. The guide is quiet except the spoken cues (and maybe a
 *  count-in), so loud stretches of 0.25–4 s separated by silence are the announcements. Returns start times (s). */
export async function speechBursts(url) {
  const buf = await fetch(url).then(r => r.arrayBuffer());
  const audio = await new OfflineAudioContext(1, 1, 8000).decodeAudioData(buf);
  return burstsOf(audio.getChannelData(0), audio.sampleRate);
}
/** the loudness of a track every 50 ms (where a voice really starts: lyric-align.js snapOnset) */
export async function envelopeOf(url) {
  const a = await new OfflineAudioContext(1, 1, 8000).decodeAudioData(await fetch(url).then(r => r.arrayBuffer()));
  const d = a.getChannelData(0), win = Math.round(a.sampleRate * 0.05), rms = [];
  for (let i = 0; i + win <= d.length; i += win) { let e = 0; for (let j = i; j < i + win; j++) e += d[j] * d[j]; rms.push(Math.sqrt(e / win)); }
  return rms;
}
/** the same on samples (tested in Node): times = phrase starts, spans = [{ a, b }] each phrase, active = how much is loud */
export function burstsOf(d, sr) {
  const win = Math.round(sr * 0.05), rms = [];
  for (let i = 0; i + win <= d.length; i += win) { let e = 0; for (let j = i; j < i + win; j++) e += d[j] * d[j]; rms.push(Math.sqrt(e / win)); }
  const sorted = [...rms].sort((a, b) => a - b), floor = sorted[Math.floor(sorted.length * 0.5)] || 0, peak = sorted[Math.floor(sorted.length * 0.995)] || 0;
  const th = Math.max(floor * 4, peak * 0.12, 0.004);
  const out = [], spans = []; let start = -1, quiet = 0;
  for (let k = 0; k <= rms.length; k++) {
    if (k < rms.length && rms[k] > th) { if (start < 0) start = k; quiet = 0; }
    else if (start >= 0 && (++quiet > 30 || k === rms.length)) {   // 1.5 s of silence ends a phrase (a count-in "1 2 3 4" stays one phrase)
      const end = k - quiet + 1, len = (end - start) * 0.05;
      if (len >= 0.25 && len <= 6) out.push(start * 0.05);
      if (len >= 0.25 && len <= 12) spans.push({ a: start * 0.05, b: end * 0.05 });   // what Whisper listens to, piece by piece
      start = -1; quiet = 0;
    }
  }
  const active = rms.filter(x => x > th).length / Math.max(1, rms.length);
  return { times: out.filter((t, i) => !i || t - out[i - 1] > 4), spans, active };
}

async function whisperListen(onState, hold = false) {
  let stream;
  const mic = aiMic(), want = { echoCancellation: true, noiseSuppression: true };
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: mic ? { ...want, deviceId: { exact: mic } } : want }); }
  catch (e) {
    // the chosen microphone is unplugged: listen on the computer's default one instead (and say so)
    if (mic && /Overconstrained|NotFound/.test(e?.name || '')) { try { stream = await navigator.mediaDevices.getUserMedia({ audio: want }); onState({ note: 'Microfonul ales nu e conectat: ascult pe cel obișnuit.' }); } catch {} }
    if (!stream) throw new Error('Nu am acces la microfon. Permite microfonul pentru Reverb.');
  }
  const model = whisper(onState);                     // loads while you speak
  const ctx = new AudioContext(), src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser(); an.fftSize = 1024; src.connect(an);
  const rec = new MediaRecorder(stream), parts = [];
  rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const stopped = new Promise(r => { rec.onstop = r; });
  let spoke = false, quietSince = 0;
  const buf = new Float32Array(an.fftSize), started = Date.now();
  // stop by itself after ~2 s of quiet, or after 45 s. A whole Sunday said out loud („rugăciune, … apoi predica…”) takes
  // longer than the 12 s of before, with short pauses to think: it was cut in the middle (2026-12-03).
  const timer = setInterval(() => {
    an.getFloatTimeDomainData(buf); let e = 0; for (const v of buf) e += v * v; const loud = Math.sqrt(e / buf.length) > 0.02;
    if (loud) { spoke = true; quietSince = 0; } else if (spoke && !quietSince) quietSince = Date.now();
    if (hold) { if (Date.now() - started > 90000) end(); return; }          // held: only letting go (or 90 s) stops it
    if ((spoke && quietSince && Date.now() - quietSince > 2000) || Date.now() - started > 45000 || (!spoke && Date.now() - started > 6000)) end();
  }, 100);
  const end = () => { if (rec.state !== 'inactive') rec.stop(); };
  current = { stop: end };
  onState({ listening: true, text: '' }); rec.start();
  await stopped;
  clearInterval(timer); current = null; stream.getTracks().forEach(t => t.stop());
  onState({ listening: false, working: true, note: 'Înțeleg…' });
  try {
    if (!spoke) return '';
    const audio = await new Blob(parts).arrayBuffer();
    const pcm = (await new OfflineAudioContext(1, 1, 16000).decodeAudioData(audio)).getChannelData(0);
    const out = await (await model)(pcm, { language: 'romanian', task: 'transcribe', chunk_length_s: 30, stride_length_s: 5 });
    return String(out?.text || '').trim();
  } finally { ctx.close(); onState({ working: false }); }
}

// ---- 🎙 one button for the assistant: a click listens until you are quiet; held down, it listens until you let go
/** btn: the 🎙 button. onText(text) gets what was said. onState as in listen(). onPress() runs first (e.g. open the panel). */
export function holdToTalk(btn, { onText, onState = () => {}, onPress = () => {}, onClick = null, holdMs = 280 } = {}) {
  let timer = null, held = false, down = false;
  const start = hold => listen({ hold, onState }).then(t => { if (t) onText(t); }).catch(e => onState({ listening: false, error: e.message }));
  btn.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    if (current) { down = false; stopListening(); return; }          // listening already: a press stops it
    down = true; held = false;
    timer = setTimeout(() => { held = true; onPress(); btn.classList.add('held'); start(true); }, holdMs);
  });
  const up = () => {
    if (!down) return; down = false; clearTimeout(timer); btn.classList.remove('held');
    if (held) stopListening(); else if (onClick) onClick(); else { onPress(); start(false); }   // a short click: listens until a pause, as before
  };
  btn.addEventListener('pointerup', up); btn.addEventListener('pointerleave', () => { if (held) up(); }); btn.addEventListener('pointercancel', up);
  btn.addEventListener('contextmenu', e => e.preventDefault());       // a long touch on a phone must not open a menu
  btn.onclick = e => e.preventDefault();
}

// ---- 🔊 the short spoken answer („Negru.”, „Ioan 3:16.”, „Sigur golesc programul?”)
let roVoice;
const pickVoice = () => roVoice ||= speechSynthesis.getVoices().find(v => /^ro(-|_|$)/i.test(v.lang)) || null;
/** Says a short text out loud in Romanian (Mac: Ioana). Without a Romanian voice it stays silent rather than read Romanian in English. */
export function say(text) {
  if (!('speechSynthesis' in window) || !text) return false;
  const v = pickVoice(); if (!v) { speechSynthesis.getVoices(); return false; }
  const t = String(text).replace(/[✓✦⚡🎵📖💡⏱🏷🗑]/gu, '').split(/(?<=[.!?])\s/)[0].slice(0, 140);
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = 1.08; speechSynthesis.speak(u);
  return true;
}
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => { roVoice = null; pickVoice(); };

// ---- spoken commands for the music view: “refrenul”, “strofa doi”, “următoarea”, “tempo 72”, “tobele mai încet”…
const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[.,!?]/g, ' ').replace(/\s+/g, ' ').trim();
const NUM = { unu: 1, una: 1, intai: 1, prima: 1, primul: 1, doi: 2, doua: 2, al_doilea: 2, trei: 3, treia: 3, patru: 4, patra: 4, cinci: 5, sase: 6, sapte: 7, opt: 8, noua: 9, zece: 10 };
const num = w => Number.isFinite(+w) ? +w : NUM[w] ?? NUM[w?.replace(/^a(l)?_?/, '')] ?? null;
// pre-refren first: „Pre-Chorus” is not a chorus (it was read as one, so a „Chorus” cue landed on the Pre-Chorus)
const SECTION = [[/pre ?refren|pre ?chorus/, 'pre'], [/refren|chorus/, 'refren'], [/strof|vers(?!uri)|verse/, 'strofa'], [/bridge|punte|pod/, 'bridge'],
  [/intro/, 'intro'], [/outro|final|sfarsit|incheiere/, 'final'], [/tag/, 'tag'], [/instrumental|solo instr/, 'instrumental']];

/** Understand a spoken music command. Returns { do, ... } or null (then it goes to the assistant). */
export function parseMusicCommand(text) {
  const t = fold(text); if (!t) return null;
  const words = t.split(' ');
  if (/^(play|porneste|start|canta|da drumul|merge)/.test(t)) return { do: 'play' };
  if (/^(pauza|stop|opreste tot|opreste|gata)$/.test(t)) return { do: 'pause' };
  if (/de la (inceput|capat)/.test(t)) return { do: 'start' };
  if (/(urmatoare|inainte|next|mai departe)/.test(t) && !/tempo|bpm/.test(t)) return { do: 'next' };
  if (/(anterioar|inapoi|previous|precedent)/.test(t)) return { do: 'prev' };
  const tempo = t.match(/(tempo|bpm)\s*(la\s*)?(\d{2,3})/); if (tempo) return { do: 'bpm', value: +tempo[3] };
  const SOL = { do: 'C', re: 'D', mi: 'E', fa: 'F', sol: 'G', la: 'A', si: 'B' };   // Romanian note names too
  const key = t.match(/\bton(ul|alitatea)?\s*(in\s*)?(do|re|mi|fa|sol|la|si|[a-h])\s*(diez|#|bemol|b)?\s*(minor|m)?\b/);
  if (key) { const n = (SOL[key[3]] || key[3].toUpperCase()).replace('H', 'B'); return { do: 'key', value: n + (key[4] ? (/diez|#/.test(key[4]) ? '#' : 'b') : '') + (key[5] ? 'm' : '') }; }
  if (/metronom/.test(t)) return { do: 'metronome', on: !/opreste|stop|fara/.test(t) };
  if (/(asculta|invata|pune|gaseste).*(ghid|guide|cue)|sectiuni(le)? automat/.test(t)) return { do: 'aiCues' };   // „ascultă ghidul”
  // a track: “tobele mai încet”, “mut la bas”, “solo click”, “pornește guide”
  const track = t.match(/\b(click|guide|ghid|tobe(le)?|drums|bas(ul)?|bass|clape(le)?|keys|pian(ul)?|chitar(a|e)|guitar|voci(le)?|vocal|pad|cor(ul)?|synth)\b/);
  if (track) {
    const name = track[1].replace(/(le|ul|a)$/, '').replace('ghid', 'guide');
    if (/solo/.test(t)) return { do: 'track', name, solo: true };
    if (/\bmut|opreste|fara|scoate/.test(t)) return { do: 'track', name, muted: true };
    if (/mai tare|mai sus|creste/.test(t)) return { do: 'track', name, gain: 3 };
    if (/mai incet|mai jos|scade/.test(t)) return { do: 'track', name, gain: -3 };
    if (/porneste|pune|activ|da drumul|on/.test(t)) return { do: 'track', name, muted: false };
  }
  // a section: “refrenul”, “strofa doi”, “la bridge”, “repetă refrenul”
  for (const [re, kind] of SECTION) if (re.test(t)) {
    const n = words.map(w => num(w)).find(x => x) || null;
    if (/repeta|inca o data|mai pune|adauga/.test(t)) return { do: 'repeat', kind, n };
    if (/scoate|sari peste|fara/.test(t)) return { do: 'drop', kind, n };
    return { do: 'section', kind, n };
  }
  return null;
}
/** Does a section label (Strofa 2, Refren, Bridge…) match what was said? */
export function sectionMatches(label, kind, n) {
  const l = fold(label).replace(/-/g, ' ');
  const k = SECTION.find(([re]) => re.test(l))?.[1];
  if (k !== kind) return false;
  if (!n) return true;
  const m = l.match(/(\d+)/); return m ? +m[1] === n : n === 1;
}

/**
 * Always listening on one input of the audio interface (e.g. the music director's mic with a proximity gate):
 * every time someone speaks into it, the phrase is turned into text and given to onText.
 * Returns stop().
 */
export async function listenOn({ deviceId, channel = 1, onText, onState = () => {}, threshold = 0.03 }) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: deviceId ? { exact: deviceId } : undefined, echoCancellation: false, noiseSuppression: true, autoGainControl: false, channelCount: { ideal: 32 } } });
  const ctx = new AudioContext(), src = ctx.createMediaStreamSource(stream), n = Math.max(1, src.channelCount || 1);
  const sp = ctx.createChannelSplitter(n), one = ctx.createGain(), an = ctx.createAnalyser(), dest = ctx.createMediaStreamDestination();
  an.fftSize = 1024; src.connect(sp); sp.connect(one, Math.min(Math.max(1, channel), n) - 1); one.connect(an); one.connect(dest);
  const model = whisper(onState);
  let rec = null, parts = [], quietSince = 0, startedAt = 0, alive = true;
  const buf = new Float32Array(an.fftSize);
  const begin = () => { parts = []; rec = new MediaRecorder(dest.stream); rec.ondataavailable = e => e.data.size && parts.push(e.data); rec.start(); startedAt = Date.now(); onState({ listening: true, text: '' }); };
  const finish = () => {
    const r = rec; rec = null; if (!r) return;
    r.onstop = async () => {
      onState({ listening: false, working: true, note: 'Înțeleg…' });
      try {
        const pcm = (await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await new Blob(parts).arrayBuffer())).getChannelData(0);
        const out = await (await model)(pcm, { language: 'romanian', task: 'transcribe' });
        const text = String(out?.text || '').trim(); if (text) onText(text);
      } catch (e) { onState({ error: e.message }); }
      finally { onState({ working: false }); }
    };
    r.stop();
  };
  const timer = setInterval(() => {
    if (!alive) return;
    an.getFloatTimeDomainData(buf); let e = 0; for (const v of buf) e += v * v; const loud = Math.sqrt(e / buf.length) > threshold;
    if (loud) { quietSince = 0; if (!rec) begin(); }
    else if (rec) { if (!quietSince) quietSince = Date.now(); if (Date.now() - quietSince > 900) finish(); }
    if (rec && Date.now() - startedAt > 10000) finish();
    onState({ level: Math.sqrt(e / buf.length) });
  }, 80);
  return { channels: n, stop() { alive = false; clearInterval(timer); if (rec) try { rec.stop(); } catch {} stream.getTracks().forEach(t => t.stop()); ctx.close(); } };
}

/** Whisper on a whole audio file (a cue / guide track): the words with their times. */
/** spans: [{ a, b }] the phrases of a quiet guide (speechBursts) or of a vocal track: only those are listened to, one by one. */
export async function transcribeTimed(url, onState = () => {}, { language = '', spans = null } = {}) {
  const model = await whisper(onState);
  onState({ working: true, note: 'Ascult track-ul…' });
  const buf = await fetch(url).then(r => r.arrayBuffer());
  const pcm = (await new OfflineAudioContext(1, 1, 16000).decodeAudioData(buf)).getChannelData(0);
  // guide tracks speak English ("Verse two", "Chorus"); left to guess, the model sometimes writes "chess" for "chorus".
  // English first; when that finds almost nothing, once more in Romanian ("Strofa doi", "Refren").
  const map = ch => ch.map(c => ({ text: String(c.text || '').trim(), start: c.timestamp?.[0] ?? 0, end: c.timestamp?.[1] ?? null }));
  let run = async language => map((await model(pcm, { return_timestamps: true, chunk_length_s: 30, stride_length_s: 5, language, task: 'transcribe' }))?.chunks || []);
  if (spans?.length >= 2) {
    // a guide is quiet but for its announcements: only those few seconds are listened to, one at a time, so each piece
    // is one announcement with its own exact time (and 12 pieces of 2 s are much faster than 4 minutes of track)
    const sr = 16000, pieces = spans.filter(x => x.b > x.a).slice(0, 80);
    run = async language => {
      const out = [];
      for (let k = 0; k < pieces.length; k++) {
        const { a, b } = pieces[k], part = pcm.subarray(Math.max(0, Math.floor((a - 0.2) * sr)), Math.min(pcm.length, Math.ceil((b + 0.3) * sr)));
        onState({ working: true, note: `Ascult anunțul ${k + 1} din ${pieces.length}…` });
        const text = String((await model(part, { language, task: 'transcribe' }))?.text || '').trim();
        if (text) out.push({ text, start: a, end: b, piece: true });
      }
      return out;
    };
  }
  if (language) { const ch = await run(language); onState({ working: false }); return ch; }   // a sung recording: its own language
  let chunks = await run('english');
  if (cuesFromWords(chunks).length < 2) { onState({ working: true, note: 'Ascult încă o dată, în română…' }); const ro = await run('romanian'); if (cuesFromWords(ro).length > cuesFromWords(chunks).length) chunks = ro; }
  onState({ working: false });
  return chunks;
}
// with the words a speech model often writes instead ("chess", "course" for chorus; "worse" for verse; "breach" for bridge)
const CUE_WORDS = [[/\b(pre ?chorus|pre ?refren|pre ?course|pre ?chess|pre ?corus|pre ?coruse|pre ?korus|precor\w*|prechor\w*|pre)\b/, 'pre'],
  [/\b(chorus|choruses|chorous|chores|course|coruse|chess|cores|corus|corrus|korus|refren|refrenul|cor)\b/, 'refren'],
  [/\b(verse|verses|vers\w*|worse|birds|strofa|strofă|strofa\w*)\b/, 'strofa'], [/\b(bridge|bridges|breach|brig|bri\w{0,2}ge|brij|punte|puntea|pod)\b/, 'bridge'],
  [/\b(intro)\b/, 'intro'], [/\b(outro|ending|end|final)\b/, 'final'], [/\b(tag)\b/, 'tag'], [/\b(instrumental|interlude|turnaround|solo)\b/, 'instrumental']];
const EN_NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, first: 1, second: 2, third: 3 };
/** "Verse two", "Chorus", "Bridge"… heard in the cue track → [{ t, kind, n }].
 *  Every cue in a piece of text counts ("Verse one … Chorus" written by the model as one segment = two cues): the later
 *  ones get a time inside the segment, by where their word sits in the text. */
export function cuesFromWords(chunks) {
  const out = [];
  for (const c of chunks) {
    const t = fold(c.text).replace(/-/g, ' '), hits = [];   // „Pre-chorus” is one cue, not „pre” and a chorus
    for (const [re, kind] of CUE_WORDS) {
      for (const m of t.matchAll(new RegExp(re.source, 'g'))) {
        const a = m.index, b = a + m[0].length;
        if (hits.some(h => a < h.b && b > h.a)) continue;          // "pre chorus" is one cue, not also a chorus
        hits.push({ a, b, kind, word: m[0] });
      }
    }
    hits.sort((x, y) => x.a - y.a);
    // a piece of the guide is one announcement: when its words are not a section name, it is still shown (unticked)
    if (!hits.length && c.piece && t && !/^(\W|one|two|three|four|unu|doi|trei|patru|\d|\s)*$/.test(t)) { out.push({ t: Math.max(0, c.start), end: c.end ?? null, kind: '?', n: null, word: String(c.text).trim().slice(0, 40) }); continue; }
    hits.forEach((h, k) => {
      const after = t.slice(h.b).trim().split(' ')[0];
      const n = Number.isFinite(+after) && +after ? +after : EN_NUM[after] ?? num(after);
      const span = c.end != null && c.end > c.start ? c.end - c.start : 0;
      const at = Math.max(0, k && span ? c.start + span * h.a / Math.max(1, t.length) : c.start);
      if (out.length && out.at(-1).kind === h.kind && out.at(-1).n === (n || null) && at - out.at(-1).t < 4) return;   // the same cue said twice
      out.push({ t: Math.round(at * 1000) / 1000, end: c.end ?? null, kind: h.kind, n: n || null, word: h.word });   // word: what was heard (etapa 6: confidence)
    });
  }
  return out;
}
