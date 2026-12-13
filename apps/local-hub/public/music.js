// Ambient pad (drone) and metronome, made in the browser with Web Audio — no sound files needed.
// The pad plays the root and the fifth of the key (no third), so it fits both major and minor songs.

import { clickSamples, clickSoundName } from './click-sounds.js';
import { envAt } from './program-timeline.js';     // 〰 a track's volume line (the same maths as the program's)
import { routeOf, cleanPreset, fromLegacy, folded } from './audio-routes.js';

const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
export function keyRoot(key) {
  const m = String(key || '').match(/^([A-G][b#]?)/);
  return m && m[1] in NOTE ? NOTE[m[1]] : null;
}
const freq = (semi, octave) => 440 * Math.pow(2, (semi - 9) / 12 + (octave - 4));

/** Pick the speaker: Chrome/Electron can send each sound to a different output (e.g. pad to the mixer, click to in-ears). */
async function setOutput(ctx, deviceId) {
  if (ctx.setSinkId) { try { await ctx.setSinkId(deviceId || ''); return true; } catch { return false; } }
  return false;
}
export async function outputs() {
  try { return (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput'); } catch { return []; }
}

function reverb(ctx, seconds = 4) {
  const len = ctx.sampleRate * seconds, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
  }
  const conv = ctx.createConvolver(); conv.buffer = buf; return conv;
}

export const PAD_SOUNDS = {
  cald: { name: 'Cald', wave: 'sawtooth', cutoff: 750, shimmer: 0 },
  luminos: { name: 'Luminos', wave: 'sawtooth', cutoff: 2200, shimmer: 0.35 },
  moale: { name: 'Moale', wave: 'triangle', cutoff: 1400, shimmer: 0.15 },
};

/** a track that must never be transposed: the click (metronome) and the spoken guide / cues */
export const noPitch = t => /(^|[^a-z])(click|clic|klick|metronom\w*|guide|ghid\w*|cues?|count ?in)([^a-z]|$)/i.test(String(t?.name || t?.file || '')) && !/instrumental|full|mix|band|trup/i.test(String(t?.name || t?.file || ''));   // (a whole mix that also holds the guide IS transposed: it has the instruments)
export class Pad {
  constructor() { this.ctx = null; this.voice = null; this.key = ''; this.sound = 'cald'; this.vol = 0.6; this.playing = false; }
  init() {
    if (this.ctx) return;
    const g = typeof this.graph === 'function' ? this.graph() : this.graph;     // inside the tracks' sound (routable) or on its own
    const ctx = this.ctx = g?.ctx || new AudioContext();
    this.master = ctx.createGain(); this.master.gain.value = 0;
    const dry = ctx.createGain(), wet = ctx.createGain(), rv = reverb(ctx);
    dry.gain.value = 0.55; wet.gain.value = 0.75;
    this.bus = ctx.createGain();
    this.bus.connect(dry); this.bus.connect(rv); rv.connect(wet);
    dry.connect(this.master); wet.connect(this.master); this.master.connect(g?.out || ctx.destination);
  }
  /** 🎹 the church's own pads (Documents/Betleem/pad: one file per key, e.g. "C.wav", "F# Pad.mp3"), looped. */
  async loadFiles() {
    this.files = {}; this.buffers ||= {};
    try { for (const f of await fetch('/api/pads').then(r => r.ok ? r.json() : [])) { const k = keyRoot(String(f).replace(/\.[a-z0-9]+$/i, '').match(/\b([A-G](?:#|b|♯|♭)?)(?![a-z])/i)?.[1]?.replace('♯', '#').replace('♭', 'b') || ''); if (k !== null && !(k in this.files)) this.files[k] = '/pads/' + encodeURIComponent(f); } } catch {}
    return Object.keys(this.files).length;
  }
  async fileBuffer(root) {
    if (!this.files?.[root]) return null; this.init();
    this.buffers[root] ||= fetch(this.files[root]).then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).catch(() => null);
    return this.buffers[root];
  }
  /** One sounding key: low root, root, fifth, octave (+ a soft high shimmer). With "Fișierele voastre": the recorded pad. */
  makeVoice(key) {
    const ctx = this.ctx, root = keyRoot(key); if (root === null) return null;
    if (this.sound === 'fisiere' && this.files?.[root]) {
      const out = ctx.createGain(); out.gain.value = 0; out.connect(this.master);     // recorded pads already have their own space: no extra reverb
      const v = { out, oscs: [], key };
      this.fileBuffer(root).then(buf => { if (!buf || this.voice !== v) return; const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(out); src.start(); v.oscs.push(src); });
      return v;
    }
    const s = PAD_SOUNDS[this.sound] || PAD_SOUNDS.cald;
    const out = ctx.createGain(); out.gain.value = 0; out.connect(this.bus);
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = s.cutoff; filter.Q.value = 0.6; filter.connect(out);
    const lfo = ctx.createOscillator(), lfoGain = ctx.createGain();      // slow movement so it breathes
    lfo.frequency.value = 0.07; lfoGain.gain.value = s.cutoff * 0.35; lfo.connect(lfoGain); lfoGain.connect(filter.frequency);
    const oscs = [lfo];
    const oct = root >= 5 ? 2 : 3;                                        // keep the root low but not muddy
    const notes = [[root, oct, 0.5], [root, oct + 1, 0.42], [root + 7, oct + 1, 0.32], [root, oct + 2, 0.18]];
    for (const [semi, o, g] of notes) {
      for (const det of [-8, 0, 7]) {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = s.wave; osc.frequency.value = freq(semi, o); osc.detune.value = det;
        gain.gain.value = g / 3 * 0.22; osc.connect(gain); gain.connect(filter); oscs.push(osc);
      }
    }
    if (s.shimmer) {
      for (const [semi, o] of [[root, oct + 3], [root + 7, oct + 3]]) {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = freq(semi, o); gain.gain.value = s.shimmer * 0.05;
        osc.connect(gain); gain.connect(out); oscs.push(osc);
      }
    }
    oscs.forEach(o => o.start());
    return { out, oscs, key };
  }
  setKey(key, fade = 3) {
    if (!key || key === this.key && this.voice) return;
    this.key = key;
    if (!this.ctx || !this.playing) return;
    const t = this.ctx.currentTime, old = this.voice;
    this.voice = this.makeVoice(key);
    if (this.voice) { this.voice.out.gain.setValueAtTime(0, t); this.voice.out.gain.linearRampToValueAtTime(1, t + fade); }
    if (old) { old.out.gain.cancelScheduledValues(t); old.out.gain.setValueAtTime(old.out.gain.value, t); old.out.gain.linearRampToValueAtTime(0, t + fade);
      setTimeout(() => old.oscs.forEach(o => { try { o.stop(); } catch {} }), (fade + 0.5) * 1000); }
  }
  setSound(name) { this.sound = name; if (this.playing) { const k = this.key; this.key = ''; this.setKey(k, 2); } }
  setVolume(v) { this.vol = v; if (this.ctx && this.playing) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.2); }
  async play(key) {
    this.init(); await this.ctx.resume();
    this.playing = true;
    if (key) { this.key = ''; this.setKey(key, 2); }
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t); this.master.gain.setValueAtTime(this.master.gain.value, t); this.master.gain.linearRampToValueAtTime(this.vol, t + 2.5);
  }
  pause() {
    if (!this.ctx || !this.playing) return;
    this.playing = false;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t); this.master.gain.setValueAtTime(this.master.gain.value, t); this.master.gain.linearRampToValueAtTime(0, t + 2.5);
    const v = this.voice; this.voice = null;
    setTimeout(() => { if (!this.playing) { v?.oscs.forEach(o => { try { o.stop(); } catch {} }); } }, 3000);
  }
  async output(deviceId) { this.init(); return setOutput(this.ctx, deviceId); }
}

/**
 * 🎯 The exact tempo and where bar 1 falls, from a click (or drums) track: find the hits, fit a straight line through them
 * (time = start + beat × period), so even 0.1 BPM is right over a 7-minute song. The loudest beat of the bar
 * (the click's accent) is bar 1. Returns { bpm, offset, beats, confidence } or null.
 */
export function detectBeat(pcm, rate, beatsPerBar = 4) {
  const hop = Math.max(64, Math.round(rate * 0.005)), n = Math.floor(pcm.length / hop);   // 5 ms frames
  if (n < 400) return null;
  const env = new Float32Array(n);
  for (let i = 0; i < n; i++) { let m = 0; for (let j = i * hop, e = j + hop; j < e; j++) { const v = Math.abs(pcm[j]); if (v > m) m = v; } env[i] = m; }
  const on = new Float32Array(n);                     // how much louder than just before: a hit
  for (let i = 3; i < n; i++) { const prev = Math.max(env[i - 1], env[i - 2], env[i - 3]); on[i] = Math.max(0, env[i] - prev); }
  let mx = 0; for (const v of on) if (v > mx) mx = v; if (!mx) return null;
  const hits = [];                                    // [time, strength], at least 120 ms apart
  for (let i = 1; i < n - 1; i++) {
    if (on[i] < mx * 0.18 || on[i] < on[i - 1] || on[i] < on[i + 1]) continue;
    const t = i * hop / rate; if (hits.length && t - hits.at(-1)[0] < 0.12) { if (on[i] > hits.at(-1)[1]) hits[hits.length - 1] = [t, on[i]]; continue; }
    hits.push([t, on[i]]);
  }
  if (hits.length < 16) return null;
  // rough period: the most common gap between hits (between 60 and 200 BPM)
  const votes = new Map();
  for (let i = 1; i < hits.length; i++) for (let k = 1; k <= 3 && i - k >= 0; k++) {
    const g = (hits[i][0] - hits[i - k][0]) / k; if (g < 0.3 || g > 1) continue;
    const key = Math.round(g * 200); votes.set(key, (votes.get(key) || 0) + (k === 1 ? 2 : 1));
  }
  let best = 0, period = 0; for (const [k, v] of votes) if (v > best) { best = v; period = k / 200; }
  if (!period) return null;
  // exact: least squares of hit time against beat number, three passes, keeping hits that sit on the grid
  let t0 = hits[0][0], used = [];
  // the rough period is only good to 5 ms, so over minutes a hit would land on the wrong beat number: the fit starts on
  // the first 20 s and widens (60 s, then everything) once the period is exact enough
  for (let pass = 0; pass < 5; pass++) {
    const span = [20, 60, 180, Infinity, Infinity][pass];
    used = hits.filter(([t]) => t - hits[0][0] <= span).map(([t, w]) => { const k = Math.round((t - t0) / period); return { k, t, w, r: t - (t0 + k * period) }; }).filter(h => Math.abs(h.r) < period * (pass ? 0.12 : 0.25));
    if (used.length < 8) return null;
    let sk = 0, st = 0, skk = 0, skt = 0; for (const h of used) { sk += h.k; st += h.t; skk += h.k * h.k; skt += h.k * h.t; }
    const m = used.length, den = m * skk - sk * sk; if (!den) return null;
    period = (m * skt - sk * st) / den; t0 = (st - period * sk) / m;
  }
  // bar 1: the beat of the bar with the strongest hits (the accent). beatsPerBar 0 = find the meter too: a click with an
  // accent on 1 has one loud beat in every bar, so the meter is the bar length (2, 3 or 4) where one beat stands out most
  const kMin = Math.min(...used.map(h => h.k));
  const barOf = n => {
    const acc = new Array(n).fill(0), cnt = new Array(n).fill(0);
    for (const h of used) { const b = ((h.k - kMin) % n + n) % n; acc[b] += h.w; cnt[b]++; }
    const avg = acc.map((a, i) => cnt[i] ? a / cnt[i] : 0), sorted = avg.slice().sort((a, b) => b - a);
    return { n, avg, down: avg.indexOf(sorted[0]), accent: sorted[1] ? sorted[0] / sorted[1] : 1 };
  };
  let m = barOf(beatsPerBar || 4), meter = false;
  if (!beatsPerBar) {
    const best = [2, 3, 4].map(barOf).sort((a, b) => b.accent - a.accent)[0];
    if (best.accent >= 1.15) { m = best; meter = true; }   // no clear accent (drums, a flat click): keep 4
  }
  const nb = m.n;
  let first = t0 + (kMin + m.down) * period; while (first - period * nb >= -0.02) first -= period * nb;
  return { bpm: Math.round(6000 / period) / 100, offset: Math.round(Math.max(0, first) * 1000) / 1000, beats: nb, meter,
    confidence: Math.round(used.length / hits.length * 100) / 100, accent: Math.round(m.accent * 100) / 100 };
}

export class Metronome {
  constructor() { this.ctx = null; this.bpm = 120; this.beats = 4; this._vol = 0.7; this.playing = false; this.onBeat = () => {}; this.sound = 'clasic';
    this.sub = 1; this.accent = true; this.until = -1; this.countBars = 0; }
  /** ⏱ etapa 3: sub = ticks per beat (1 pătrimi, 2 optimi, 3 triolete, 4 șaisprezecimi), accent on 1, until = bars of click
   *  with the tracks (-1 always, 0 only the count-in, 4 / 8 the intro), countBars = count-in bars before the tracks */
  setOpts(o = {}) {
    if (o.sub != null) this.sub = Math.max(1, Math.min(4, Math.round(+o.sub) || 1));
    if (o.accent != null) this.accent = !!o.accent;
    if (o.until != null) this.until = Number.isFinite(+o.until) ? +o.until : -1;
    if (o.countBars != null) this.countBars = Math.max(0, Math.min(2, Math.round(+o.countBars) || 0));
    this.engine?.clickCfg?.(this.opts());
  }
  opts() { return { sub: this.sub, accent: this.accent, until: this.until }; }
  /** the plan of ticks for the timer-made click (free click and the old engine): [{ f: fraction of the beat, accent, sub }] */
  ticksOf(beatInBar) {
    const r = []; for (let f = 0; f < this.sub; f++) r.push({ f: f / this.sub, sub: f > 0, accent: !f && beatInBar === 0 && this.accent && this.beats > 1 });
    return r;
  }
  get vol() { return this._vol; }
  set vol(v) { this._vol = v; this.engine?.clickVol(v); }
  /** the chosen sound's samples at this context's rate (click-sounds.js), made once per sound */
  samples() {
    this.init(); const key = clickSoundName(this.sound) + '@' + this.ctx.sampleRate;
    if (this._smpKey !== key) {
      const { a, b } = clickSamples(this.sound, this.ctx.sampleRate), buf = x => { const d = this.ctx.createBuffer(1, x.length, this.ctx.sampleRate); d.copyToChannel(x, 0); return d; };
      this._smp = { a, b, A: buf(a), B: buf(b) }; this._smpKey = key;
    }
    return this._smp;
  }
  /** ⏱ the click's sound (Clasic, Metronom, Lemn, Shaker, Clopoței…); a running click changes on the next beat */
  setSound(id) {
    this.sound = clickSoundName(id);
    if (this.engine && this.ctx) { const { a, b } = this.samples(); this.engine.clickSound?.(a, b); }
  }
  /** hear the sound once: one bar (1 accented), now, even when the click is off */
  async preview(bars = 1) {
    this.init(); await this.ctx.resume();
    const t0 = this.ctx.currentTime + 0.05, spb = Math.min(0.6, 60 / (this.bpm || 120));
    for (let k = 0; k < this.beats * bars; k++) this.click(t0 + k * spb, k % this.beats === 0 && this.beats > 1);
  }
  init() {
    if (this.ctx) return;
    const g = typeof this.graph === 'function' ? this.graph() : this.graph;
    this.ctx = g?.ctx || new AudioContext(); this.out = this.ctx.createGain(); this.out.connect(g?.out || this.ctx.destination);
  }
  // one hit, started at `time` on the audio clock (scheduled ahead, so the UI thread's timing does not matter)
  click(time, accent, sub = false) {
    const ctx = this.ctx, smp = this.samples(), src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = accent ? smp.A : smp.B; g.gain.value = this.vol * (sub ? 0.45 : 1);
    src.connect(g); g.connect(this.out); src.start(Math.max(time, ctx.currentTime));
    src.onended = () => { try { g.disconnect(); } catch {} };
  }
  async play() {
    this.init(); await this.ctx.resume();
    if (this.playing && !this.synced) return;
    if (this.synced) { clearInterval(this.timer); this.synced = false; this.playing = false; }
    this.playing = true; this.beat = 0; this.next = this.ctx.currentTime + 0.08;
    this.timer = setInterval(() => {                 // schedule a little ahead so the click is steady
      while (this.next < this.ctx.currentTime + 0.12) {
        const b = this.beat, at = this.next, spb = 60 / this.bpm;
        for (const tk of this.ticksOf(b)) this.click(at + tk.f * spb, tk.accent, tk.sub);
        setTimeout(() => this.playing && this.onBeat(b), Math.max(0, (at - this.ctx.currentTime) * 1000));
        this.next += spb; this.beat = (this.beat + 1) % this.beats;
      }
    }, 25);
  }
  /** Click locked to the tracks: beats fall on the song's grid (first beat at `offset` s), following tempo changes. */
  // `trackBpm`: the tempo the tracks were recorded at (the beats are in the tracks' own time). The tracks' clock is read
  // through a smoothed line, so the small jumps of the audio elements' time do not shake the click.
  async playWith(track, offset = 0, trackBpm = 0, grid = null) {
    this.init(); await this.ctx.resume();
    this.pause(); this.playing = true; this.synced = true;
    if (track.clickOn) {                             // Motor nou: the click is made by the engine itself, on the stems' clock
      this.engine = track;
      const { a, b } = this.samples();
      track.clickOn({ offset, bpm: trackBpm || this.bpm / (track.rate || 1), beats: this.beats, ...(grid ? { grid } : {}), out: this.out, vol: this.vol, a, b, ...this.opts(), onBeat: b => this.playing && this.onBeat(b) });
      return;
    }
    let lastBeat = null, anchor = null;
    this.timer = setInterval(() => {
      const rate = track.rate || 1, now = this.ctx.currentTime, spb = 60 / (trackBpm || this.bpm / rate);   // seconds per beat, in the tracks' time
      if (!track.playing) { anchor = null; return; }
      const raw = track.time, guess = anchor ? anchor.tt + (now - anchor.ct) * rate : raw;
      if (!anchor || Math.abs(guess - raw) > 0.03) anchor = { ct: now, tt: raw };     // a seek or real drift: take the tracks' time again
      const tt = anchor.tt + (now - anchor.ct) * rate;
      let n = Math.ceil((tt - offset) / spb - 1e-6);
      for (;; n++) {
        const tb = offset + n * spb, at = now + (tb - tt) / rate;
        if (at > now + 0.12) break;
        if (at < now - 0.005 || n === lastBeat || tb < 0) continue;
        lastBeat = n;
        const b = ((n % this.beats) + this.beats) % this.beats;
        if (this.until >= 0 && n >= this.until * this.beats) continue;      // ⏱ only the intro (or only the count-in)
        for (const tk of this.ticksOf(b)) this.click(at + tk.f * spb / rate, tk.accent, tk.sub);
        setTimeout(() => this.playing && this.onBeat(b), Math.max(0, (at - now) * 1000));
      }
    }, 20);
  }
  pause() { this.playing = false; this.synced = false; clearInterval(this.timer); if (this.engine) { this.engine.clickOff(); this.engine = null; } this.onBeat(-1); }
  setBpm(b) { this.bpm = Math.min(300, Math.max(30, Math.round((+b || 120) * 100) / 100)); }   // decimals kept: 74.98 stays 74.98
  async output(deviceId) { this.init(); return setOutput(this.ctx, deviceId); }
}

/** Tap tempo: average of the last taps. */
export function tapper() {
  let taps = [];
  return () => {
    const now = performance.now();
    taps = taps.filter(t => now - t < 3000); taps.push(now);
    if (taps.length < 2) return 0;
    const gaps = taps.slice(1).map((t, i) => t - taps[i]);
    return Math.round(60000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length));
  };
}

/**
 * Multitrack player: every stem is its own <audio>, all routed through Web Audio (volume, pan, mute, solo, meter).
 * They start together (all seeked and ready first) and are kept in step with the first stem by nudging their speed.
 */
export class Multitrack {
  constructor() { this.ctx = null; this.ch = []; this.playing = false; this.onTime = () => {}; this.onEnd = () => {}; this.vol = 1; }
  init() {
    if (this.ctx) return;
    this.ctx = new AudioContext({ latencyHint: 'interactive' });
    this.master = this.ctx.createGain(); this.master.gain.value = this.vol;
    this.masterMeter = this.ctx.createAnalyser(); this.masterMeter.fftSize = 512;
    this.master.connect(this.masterMeter);
    this.preset = cleanPreset(this.preset || fromLegacy(this.routes || {}, this.masterOut || 'main'));
    this.inearBus = this.ctx.createGain(); this.inearBus.gain.value = this.preset.inearVol ?? 1;   // 🎧 E12: the band's in-ear mix
    this.inearMeter = this.ctx.createAnalyser(); this.inearMeter.fftSize = 512;
    this.rate = this.rate || 1; this.semis = this.semis || 0;
    this.pitchReady = this.ctx.audioWorklet ? this.ctx.audioWorklet.addModule('/pitch-worklet.js').then(() => true, () => false) : Promise.resolve(false);
    this.wire();
  }
  /** tempo: every track faster or slower, without changing the key (rate 1 = original) */
  setRate(r) { this.rate = Math.min(2, Math.max(0.5, r || 1)); for (const c of this.ch) { c.el.preservesPitch = true; c.el.playbackRate = this.rate; } }
  /** key: every track up or down in semitones, without changing the tempo */
  setPitch(semis) { this.semis = Math.max(-12, Math.min(12, Math.round(semis) || 0)); for (const c of this.ch) { c.shift?.parameters.get('semitones').setValueAtTime(this.semis, this.ctx.currentTime); c.ss?.schedule({ active: true, semitones: this.semis }); this.pitchRoute(c); } if (this.semis) this.cleanShift(); }
  /** 🎼 the clean shifter for every transposed track of the song now loaded (made once per song, all switched together) */
  async cleanShift() {
    const ch = this.ch, todo = ch.filter(c => !c.ss && !noPitch(c)); if (!todo.length || ch._ssBusy) return;
    ch._ssBusy = true;
    try {
      this.ssMod ||= import('/signalsmith-stretch.mjs').then(m => m.default);
      const Stretch = await this.ssMod;
      const nodes = await Promise.all(todo.map(() => Stretch(this.ctx, { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] })));
      const lat = Number(await nodes[0].latency()) || 0.12;
      if (this.ch !== ch) { nodes.forEach(n => { try { n.disconnect(); } catch {} }); return; }   // another song was loaded meanwhile
      todo.forEach((c, i) => { c.ss = nodes[i]; c.ss.connect(c.gain); c.ss.schedule({ active: true, semitones: this.semis }); });
      this.ssLat = Math.min(0.45, lat); this.ssOn = true;
      for (const c of ch) this.pitchRoute(c);
    } catch (e) { this.ssOn = false; console.warn('shifter curat:', e?.message || e); }
    finally { ch._ssBusy = false; }
  }
  /**
   * ⚙ etapa 13: in the original key the pitch shifter of a track is left out of the path (before: 16 stems = 16 more
   * audio processors running only to copy the sound). c.from = [node, output]: where the track's sound comes from.
   */
  pitchRoute(c) {
    // 13 Dec 2026 (cerut de Ghiță): the CLICK and the GUIDE are never transposed. A click has no key, and a spoken guide
    // („Verse", „Chorus", count-ins) only sounds artificial when shifted. They always play as recorded, whatever the key.
    // While the others are shifted (their shifter delays the sound by about 50 ms, half of its 100 ms window), the click and
    // the guide pass through a plain 50 ms delay, so they stay in time with the band.
    // 🎼 13 Dec 2026: the transposed tracks pass through Signalsmith Stretch (the clean shifter the online player already
    // uses) when it is ready for all of them; until then, or if it cannot start, the simple one. One shifter per track, made
    // only when a key change is asked, so in the original key nothing more runs.
    const ss = this.ssOn && c.ss;
    let want = c.gain;
    if (this.semis && noPitch(c)) { if (!c.dly) { c.dly = this.ctx.createDelay(0.5); c.dly.connect(c.gain); } c.dly.delayTime.value = this.ssOn ? this.ssLat : 0.05; want = c.dly; }
    else if (this.semis && ss) want = c.ss;
    else if (c.shift && this.semis) want = c.shift;
    if (c.via === want) return;
    const [src, o = 0] = c.from;
    if (c.via) try { src.disconnect(c.via, o, 0); } catch {}
    src.connect(want, o, 0); c.via = want;
  }
  // ---- routing to the outputs of an audio interface: every track to the main mix (1-2), one output, or a pair
  /** how many outputs the chosen device has (2 for normal speakers) */
  get outCount() { return this.ctx ? Math.max(2, this.ctx.destination.maxChannelCount || 2) : 2; }
  wire() {
    const ctx = this.ctx, n = this.outCount, d = ctx.destination, p = this.preset;
    try { d.channelCount = n; d.channelCountMode = 'explicit'; d.channelInterpretation = 'discrete'; } catch {}
    try { this.merger?.disconnect(); } catch {}
    this.merger = ctx.createChannelMerger(n); this.merger.connect(d);
    try { this.master.disconnect(); } catch {} this.master.connect(this.masterMeter);
    this.link(this.master, p.sala);                                     // 🔊 Sală = the Master fader
    try { this.inearBus.disconnect(); } catch {} this.inearBus.connect(this.inearMeter);
    if (!folded(p)) this.link(this.inearBus, p.inear);                  // 🎧 In-ear (folded: nothing reaches it)
    for (const c of this.ch) this.routeTrack(c);
    for (const name of Object.keys(this.buses || {})) this.routeBus(name);
    if (this.mic) this.link(this.mic.gain, this.mic.out);
  }
  /** a routable input for the click, the pad and the spoken guide (they play inside this sound, on any output) */
  bus(name) {
    this.init(); this.buses ||= {};
    if (!this.buses[name]) { this.buses[name] = this.ctx.createGain(); this.routeBus(name); }
    return this.buses[name];
  }
  routeBus(name) { const g = this.buses[name]; try { g.disconnect(); } catch {} this.send(g, routeOf(this.preset, '__' + name)); }
  /** a source to where its route says: an output alone, or the hall and / or the in-ears */
  send(node, r) {
    if (r.direct) return this.link(node, r.direct);
    if (r.sala) node.connect(this.master);
    if (r.inear) node.connect(this.inearBus);
  }
  /** connect a stereo node to an output: 'main' = 1-2, 'm5' = output 5 alone (mono), 's3' = outputs 3-4 */
  link(node, out) {
    const n = this.outCount, sp = this.ctx.createChannelSplitter(2);
    const m = /^m(\d+)$/.exec(out || ''), st = /^s(\d+)$/.exec(out || '');
    if (m && +m[1] <= n) { const mono = this.ctx.createGain(); mono.channelCount = 1; mono.channelCountMode = 'explicit'; mono.channelInterpretation = 'speakers'; node.connect(mono); mono.connect(this.merger, 0, +m[1] - 1); return; }
    const a = st && +st[1] < n ? +st[1] - 1 : 0;
    node.connect(sp); sp.connect(this.merger, 0, a); sp.connect(this.merger, 1, a + 1);
  }
  routeTrack(c) {
    try { c.pan.disconnect(); } catch {}
    c.pan.connect(c.meter);
    c.route = routeOf(this.preset, String(c.name || c.file).toLowerCase());
    c.out = c.route.direct || 'bus';
    this.send(c.pan, c.route);
  }
  /** 🎛 E12: the routing of this interface (audio-routes.js preset) */
  setPreset(p) { this.preset = cleanPreset(p, this.outCount); if (this.ctx) { this.inearBus.gain.setTargetAtTime(this.preset.inearVol, this.ctx.currentTime, 0.02); this.wire(); } }
  setInearVol(v) { this.preset.inearVol = Math.max(0, Math.min(1.5, v)); if (this.ctx) this.inearBus.gain.setTargetAtTime(this.preset.inearVol, this.ctx.currentTime, 0.02); }
  /** before E12: one output per source; kept for old callers (sounds the same) */
  setRoutes(routes, masterOut) { this.setPreset(fromLegacy(routes, masterOut)); }
  // ---- an input of the interface (the music director's mic): heard on an output (talkback in the in-ears)
  async micOn({ deviceId, channel = 1, out = 'm3', vol = 1 } = {}) {
    this.init(); await this.ctx.resume(); this.micOff();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: deviceId ? { exact: deviceId } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 32 } } });
    const src = this.ctx.createMediaStreamSource(stream), n = Math.max(1, src.channelCount || 2), sp = this.ctx.createChannelSplitter(n), gain = this.ctx.createGain(), meter = this.ctx.createAnalyser();
    meter.fftSize = 512; gain.gain.value = vol; src.connect(sp);
    const k = Math.min(Math.max(1, channel), n) - 1;
    const mono = this.ctx.createGain(); sp.connect(mono, k); mono.connect(gain); gain.connect(meter);
    this.mic = { stream, src, sp, gain, meter, out, channels: n, channel: k + 1 };
    this.link(gain, out);
    return n;
  }
  micOff() { if (!this.mic) return; try { this.mic.gain.disconnect(); this.mic.src.disconnect(); } catch {} this.mic.stream.getTracks().forEach(t => t.stop()); this.mic = null; }
  async load(stems) {
    this.init(); this.stop(true); this.loop = null;
    for (const c of this.ch) { try { c.el.pause(); c.src.disconnect(); } catch {} }
    const pitch = await this.pitchReady;
    this.ch = stems.map(s => {
      const el = new Audio(); el.preload = 'auto'; el.src = '/media/' + encodeURIComponent(s.file); el.crossOrigin = 'anonymous';
      el.preservesPitch = true; el.playbackRate = this.rate;
      const src = this.ctx.createMediaElementSource(el), gain = this.ctx.createGain(), pan = this.ctx.createStereoPanner(), meter = this.ctx.createAnalyser();
      let shift = null;
      if (pitch) { shift = new AudioWorkletNode(this.ctx, 'pitch-shift', { outputChannelCount: [2] }); shift.parameters.get('semitones').value = this.semis; shift.connect(gain); }
      meter.fftSize = 512; gain.connect(pan);
      const c = { ...s, panValue: Number(s.pan) || 0, el, src, gain, pan, meter, shift, solo: false, from: [src, 0] };
      this.pitchRoute(c); this.routeTrack(c); return c;
    });
    this.apply();
    await Promise.all(this.ch.map(c => new Promise(ok => { if (c.el.readyState >= 1) ok(); else { c.el.onloadedmetadata = ok; c.el.onerror = ok; } })));
    if (this.ch[0]) this.ch[0].el.onended = () => { this.playing = false; this.onEnd(); };
    return this.duration;
  }
  get duration() { return Math.max(0, ...this.ch.map(c => c.el.duration || 0)); }
  get time() { return this.ch[0]?.el.currentTime || 0; }
  apply() {
    const anySolo = this.ch.some(c => c.solo);
    for (const c of this.ch) {
      const on = !c.muted && (!anySolo || c.solo);
      c.gain.gain.setTargetAtTime(on ? c.vol * (this.fadeLevel ?? 1) * (this.envLevel ?? 1) * (c.envNow ?? 1) : 0, this.ctx.currentTime, 0.02);
      c.pan.pan.value = c.panValue || 0;
    }
    this.master.gain.setTargetAtTime(this.vol, this.ctx.currentTime, 0.02);
  }
  /** 🧭 a fade of the tracks only (the click, the pad and the guide keep sounding): to level 0..1 in `secs` (0 = now) */
  fadeTracks(level, secs = 0) {
    this.fadeLevel = Math.max(0, Math.min(1, level));
    if (!this.ctx) return;
    const t = this.ctx.currentTime, anySolo = this.ch.some(c => c.solo);
    this.fadeUntil = secs > 0.02 ? t + secs : 0; this.envDue = false;
    for (const c of this.ch) {
      const g = c.gain.gain, to = !c.muted && (!anySolo || c.solo) ? c.vol * this.fadeLevel * (this.envLevel ?? 1) * (c.envNow ?? 1) : 0;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
      if (secs > 0.02) g.linearRampToValueAtTime(to, t + secs); else g.setTargetAtTime(to, t, 0.01);
    }
  }
  /** 〰 the program's volume line (only with the timeline on): one more level on the tracks, next to the fade's. During a
   * fade's ramp it waits (the ramp would be cut) and is put on at the next call after the ramp. null / 1 = as without it. */
  setEnv(level) {
    const lv = level == null ? 1 : Math.max(0, Math.min(1, level));
    if (Math.abs((this.envLevel ?? 1) - lv) < 0.004 && !this.envDue) return;
    this.envLevel = lv;
    if (!this.ctx) return;
    const t = this.ctx.currentTime; if (t < (this.fadeUntil || 0)) { this.envDue = true; return; }
    this.envDue = false;
    const anySolo = this.ch.some(c => c.solo);
    for (const c of this.ch) c.gain.gain.setTargetAtTime(!c.muted && (!anySolo || c.solo) ? c.vol * (this.fadeLevel ?? 1) * lv * (c.envNow ?? 1) : 0, t, 0.03);
  }
  /** 〰 each track's own volume line (its stem's `env`, track seconds; part of the song, so it plays with or without the
   * timeline): the level at track time t. Tracks without a line are not touched; a tiny change sends nothing. */
  stemEnvAt(t) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime, ramp = now < (this.fadeUntil || 0), anySolo = this.ch.some(c => c.solo);
    for (const c of this.ch) {
      const lv = c.env?.length ? envAt(c.env, t) : 1;
      if (Math.abs((c.envNow ?? 1) - lv) < 0.004) continue;
      if (ramp) continue;                              // a fade is ramping: the next frame after it puts the line on
      c.envNow = lv;
      c.gain.gain.setTargetAtTime(!c.muted && (!anySolo || c.solo) ? c.vol * (this.fadeLevel ?? 1) * (this.envLevel ?? 1) * lv : 0, now, 0.03);
    }
  }
  async play() {
    if (!this.ch.length) return;
    this.init(); await this.ctx.resume();
    await this.alignAt(this.time);                   // every stem at the same moment and ready, then all start together
    await Promise.all(this.ch.map(c => c.el.play().catch(() => {})));
    this.playing = true; this.stats = { seeks: 0, worst: 0 };
    clearInterval(this.sync);
    this.sync = setInterval(() => this.keepInStep(), 100);
    const tick = () => {
      if (!this.playing) return;
      const L = this.loop, t = this.time;
      if (L && !this._looping && t >= L.b - 0.03 && t < L.b + 1) { this._looping = true; this.seekSmooth(L.a).then(() => { this._looping = false; this.onLoop?.(L.a); }); }   // 🔁 (timer: approximate)
      this.onTime(t); this.raf = requestAnimationFrame(tick);
    };
    tick();
  }
  /** Put every stem at `t` and wait until each one has found it (or 1.5 s), so they start on the same sample window. */
  async alignAt(t) {
    await Promise.all(this.ch.map(c => new Promise(ok => {
      const el = c.el; el.playbackRate = this.rate;
      if (Math.abs(el.currentTime - t) < 0.001 && el.readyState >= 3) return ok();
      const done = () => { clearTimeout(to); el.removeEventListener('seeked', done); ok(); }, to = setTimeout(done, 1500);
      el.addEventListener('seeked', done); try { el.currentTime = t; } catch { done(); }
    })));
  }
  /**
   * Keep every stem with the first one (2026-11-26). Before: a hard jump whenever a stem was > 40 ms off, checked every
   * 0.5 s: a stem could sit up to 40 ms late (a flam you hear) and each jump was a small click; with the tempo changed the
   * stems' own time-stretchers drift apart, so it jumped about once a second. Now: every 0.1 s each stem's speed is
   * nudged (at most ±2 %, the pitch stays) so it glides back within a few ms; only a stem more than 150 ms away jumps.
   */
  keepInStep() {
    const ref = this.ch[0]?.el; if (!ref || ref.paused) return;
    const rt = ref.currentTime;
    for (const c of this.ch.slice(1)) {
      const el = c.el; if (el.paused || el.ended) continue;
      const err = el.currentTime - rt;                // > 0: this stem is ahead
      if (this.stats && Math.abs(err) > this.stats.worst) this.stats.worst = Math.abs(err);
      if (Math.abs(err) > 0.15) { el.playbackRate = this.rate; try { el.currentTime = rt; } catch {} if (this.stats) this.stats.seeks++; continue; }
      const nudge = Math.abs(err) < 0.003 ? 0 : Math.max(-0.02, Math.min(0.02, -err * 0.6));
      const want = this.rate * (1 + nudge);
      if (Math.abs(el.playbackRate - want) > 1e-5) el.playbackRate = want;
    }
  }
  /** 🔁 etapa 4: play a part (a section) over and over; null = off */
  setLoop(a, b) { this.loop = a != null && b > a + 0.2 ? { a, b } : null; }
  pause() { this.playing = false; clearInterval(this.sync); cancelAnimationFrame(this.raf); this.ch.forEach(c => { c.el.pause(); c.el.playbackRate = this.rate; }); this.onTime(this.time); }
  stop(quiet) { this.pause(); this.seek(0, quiet); }
  seek(t, quiet) { t = Math.max(0, Math.min(t, this.duration || 0)); this.ch.forEach(c => { try { c.el.currentTime = t; } catch {} }); if (!quiet) this.onTime(t); }
  /** Jump without a click in the sound: a very short fade out, the jump, a short fade in. */
  async seekSmooth(t) {
    if (!this.ctx || !this.playing) return this.seek(t);
    const g = this.master.gain, now = this.ctx.currentTime, v = this.vol;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0.0001, now + 0.04);
    await new Promise(r => setTimeout(r, 45));
    this.seek(t);
    const n2 = this.ctx.currentTime; g.cancelScheduledValues(n2); g.setValueAtTime(0.0001, n2); g.linearRampToValueAtTime(v, n2 + 0.09);
  }
  level(c) {                                        // 0..1 for the meters
    const a = c === 'inear' ? this.inearMeter : c ? c.meter : this.masterMeter; if (!a) return 0;
    const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d);
    let p = 0; for (const v of d) p = Math.max(p, Math.abs(v)); return Math.min(1, p);
  }
  async output(deviceId) { this.init(); const ok = await setOutput(this.ctx, deviceId); this.wire(); return ok; }
}
/**
 * 🎚 Motor nou (probă): the same mixer, routing and pitch as Multitrack, but every stem is decoded once and read by a
 * single AudioWorklet (stem-worklet.js) on the audio clock: the stems cannot drift apart, the tempo is one shared
 * stretch (key kept), and jumps can be planned on the clock (exactly on the next bar). The time the page reads is the
 * worklet's position on the audio clock, not an <audio> element's. Memory: the decoded song (~115 MB per stereo stem
 * of 5 minutes at 48 kHz); the previous song is released when the next one loads.
 */
export { stemData } from './stem-data.js';
/** ⚙ etapa 13: bytes of a decoded stem ({ chans }) */
export const bytesOf = d => (d?.chans || []).reduce((b, c) => b + (c?.byteLength || 0), 0);
/** the decoded audio kept at most: a fifth of the RAM (Chrome tells at most 8 GB), never more than 1.5 GB; 8 GB when unknown */
export const memBudget = gb => Math.min(1.5e9, (gb > 0 ? gb : 8) * 1e9 * 0.2);
/** whether the next song can be kept decoded while this one plays */
export const fitsAhead = (now, ahead, budget) => now + ahead <= budget;
/** 🩺 etapa 13: the engine benchmark in the Worker (this computer's CPU, nothing played) */
export const benchOff = async opts => { const r = await prep('bench', { opts }); if (r.error) throw new Error('Worker-ul nu merge'); return r.data; };
import { stemData } from './stem-data.js';
/** ⚙ etapa 5: one Worker does the heavy loops (16-bit conversion + peaks, BPM detection) off the page's thread */
let prepW = null, prepId = 0; const prepWait = new Map();
function prep(op, msg, transfer = []) {
  if (prepW === null) { try { prepW = new Worker(new URL('./stem-prep.worker.js', import.meta.url), { type: 'module' }); prepW.onmessage = ({ data: d }) => { const f = prepWait.get(d.id); prepWait.delete(d.id); f?.(d); }; prepW.onerror = () => { prepW = false; for (const f of prepWait.values()) f({ error: true }); prepWait.clear(); }; } catch { prepW = false; } }
  if (!prepW) return Promise.resolve({ error: true });
  return new Promise(ok => { const id = ++prepId; prepWait.set(id, ok); prepW.postMessage({ id, op, ...msg }, transfer); });
}
/** stemData in the Worker (the channels are copied once, then moved there); on the page if there is no Worker */
export async function stemDataOff(channels, rate) {
  const copies = channels.slice(0, 2).map(c => c.slice());
  const r = await prep('stem', { chans: copies, rate }, copies.map(c => c.buffer));
  return r.error ? stemData(channels, rate) : r.data;
}
/** ✦ etapa 7: the song's parts from the music itself, in the Worker (the samples are moved there); null if it failed */
export async function structureOff(pcm, rate, grid) {
  const own = pcm.slice(), r = await prep('structure', { pcm: own, rate, grid }, [own.buffer]);
  if (!r.error) return r.data;
  const S = await import('./structure.js'); return S.structure(S.barFeatures(pcm, rate, grid));
}
/** detectBeat in the Worker (the samples are moved there) */
export async function detectBeatOff(pcm, rate, beatsPerBar = 4) {
  const own = pcm.slice(), r = await prep('beat', { pcm: own, rate, beats: beatsPerBar }, [own.buffer]);
  return r.error ? detectBeat(pcm, rate, beatsPerBar) : r.data;
}

/**
 * ⏱ A3: the song map from audio, in the Worker (beat-map.js). kind 'click' = the pack's Click track, 'mix' = a recording or
 * the music. Kept in this computer's memory by `key` (file name + length): the same file is not listened to twice.
 */
export async function beatMapOff(kind, pcm, rate, hint = {}, key = '') {
  const ck = key && 'bm2:' + kind + ':' + key + ':' + (hint.bpm || '') + ':' + (hint.beats || '');   // bm2 (10 Dec 2026): the click no longer halves to 41.5 on a wrong library BPM
  if (ck) { try { const c = JSON.parse(localStorage.getItem(ck) || 'null'); if (c) return c; } catch {} }
  const own = pcm.slice(), r = await prep(kind === 'click' ? 'clickmap' : 'mixmap', { pcm: own, rate, hint }, [own.buffer]);
  let data = r.error ? null : r.data;
  if (r.error) { const B = await import('./beat-map.js'); data = kind === 'click' ? B.clickMap(pcm, rate, hint) : B.analyzeMix(pcm, rate, hint); }
  if (data) data = { map: data.map, conf: data.conf, why: data.why, downConf: data.downConf, ...(data.accent ? { accent: true } : {}) };   // the beat list stays out of the cache
  if (ck && data) { try { localStorage.setItem(ck, JSON.stringify(data)); } catch {} }
  return data;
}

/**
 * ⏱ A4 + 6.7: bar 1, the irregular bars and where the cues go, in the Worker (cue-rules.js planSong). pcm: { mix, low?,
 * harm?, voc?, band? } (copies are moved there). → { map, sections, preroll, phase, margin, why, moves, first }
 */
export async function cuePlanOff({ map, pcm, rate, marks = [], words = [], beats, opts = {} }) {
  const own = {}, moved = [], seen = new Map();          // one copy per array (the mix can also be the low part, …)
  for (const [k, v] of Object.entries(pcm)) if (v) { if (!seen.has(v)) { const c = v.slice(); seen.set(v, c); moved.push(c.buffer); } own[k] = seen.get(v); }
  const r = await prep('cueplan', { map, pcm: own, rate, marks, words, beats, opts }, moved);
  if (!r.error) return r.data;
  return (await import('./cue-rules.js')).planSong({ map, pcm, rate, marks, words, beats, opts });
}

export class StemEngine extends Multitrack {
  init() {
    if (this.ctx) return; super.init();
    this.stemReady = this.ctx.audioWorklet ? this.ctx.audioWorklet.addModule('/stem-worklet.js').then(() => true, () => false) : Promise.resolve(false);
    this._pos = 0; this._ct = 0; this._dur = 0; this._jid = 0; this._jumps = new Map();
    this.decoded = new Map(); this.peaks = new Map();   // file → Promise<stemData> (this song and the next one) · file → waveform peaks
  }
  /** decode one file once; the result waits here until a load() takes it */
  decodeFile(file) {
    if (!this.decoded.has(file)) this.decoded.set(file, (async () => {
      try {
        const url = '/media/' + encodeURIComponent(file);
        if (/\.wav$/i.test(file)) {                  // ⚙ etapa 5: a WAV at the engine's rate is read in the Worker, the page never waits
          const r = await prep('file', { url: new URL(url, location.href).href, rate: this.ctx.sampleRate });
          if (!r.error) { this.peaks.set(file, r.data.peaks); return r.data; }
        }
        const ab = await this.ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
        const chs = []; for (let k = 0; k < Math.min(2, ab.numberOfChannels); k++) chs.push(ab.getChannelData(k));
        const d = await stemDataOff(chs, ab.sampleRate); this.peaks.set(file, d.peaks); return d;   // ⚙ etapa 5: in the Worker
      } catch { return { chans: [new Float32Array(0)], dur: 0, peaks: null }; }
    })());
    return this.decoded.get(file);
  }
  /** ⏭ the next song of the program decoded ahead, so switching to it is instant (only one song is kept ahead) */
  preload(stems) {
    this.init(); const want = new Set((stems || []).map(s => s.file));
    for (const f of [...this.decoded.keys()]) if (!want.has(f) && !this._loading?.has(f)) this.decoded.delete(f);
    let next = 0; const list = [...want]; this.preloadSkipped = false;
    return Promise.all([0, 1].map(async () => {
      while (next < list.length && !this.preloadSkipped) {
        await this.decodeFile(list[next++]);
        // ⚙ etapa 13: the song playing + the next one must fit; if not, the next one is not kept ahead (it loads when chosen)
        if (!this._loading && !fitsAhead(this._bytes || 0, await this.aheadBytes(), this.memBudget)) {
          this.preloadSkipped = true; for (const f of list) this.decoded.delete(f);
        }
      }
    }));
  }
  /** bytes of the songs decoded ahead (not yet in the engine) */
  async aheadBytes() { let b = 0; for (const p of this.decoded.values()) b += bytesOf(await p); return b; }
  /** how much decoded audio this computer keeps at most (the song playing + the next one) */
  get memBudget() { return memBudget(globalThis.navigator?.deviceMemory); }
  /** the waveform of a file, from the engine's own decode (null = not decoded here: the page decodes it itself) */
  async peaksOf(file) { if (this.peaks.has(file)) return this.peaks.get(file); const d = this.decoded.get(file); return d ? (await d).peaks : null; }
  async load(stems) {
    this.init(); this.stop(true);
    for (const c of this.ch) { try { c.gain.disconnect(); c.shift?.disconnect(); } catch {} }
    try { this.node?.disconnect(); this.node?.port.close(); } catch {}
    this.node = null; this.ch = []; this._dur = 0; this._pos = 0;
    if (!stems.length) return 0;
    if (!(await this.stemReady)) throw new Error('Motorul nou nu merge pe acest calculator (fără AudioWorklet).');
    const pitch = await this.pitchReady, data = new Array(stems.length);
    this._loading = new Set(stems.map(s => s.file));
    const one = async i => {                         // three at a time (or already decoded ahead by preload)
      const s = stems[i], d = await this.decodeFile(s.file);
      this.decoded.delete(s.file);                   // its samples move into the worklet (transferred, not copied)
      data[i] = d.chans; s._dur = d.dur;
    };
    let next = 0; await Promise.all([0, 1, 2].map(async () => { while (next < stems.length) await one(next++); }));
    this._loading = null;
    for (const [i, chans] of data.entries()) if (data.findIndex(x => x === chans) !== i) data[i] = chans.map(c => c.slice());   // the same file twice
    const n = stems.length;
    const node = new AudioWorkletNode(this.ctx, 'stems', { numberOfInputs: 0, numberOfOutputs: n + 1, outputChannelCount: Array(n + 1).fill(2) });
    this.node = node;                                // outputs 0..n-1: the stems; output n: the click (E3)
    this.ch = stems.map((s, i) => {
      const gain = this.ctx.createGain(), pan = this.ctx.createStereoPanner(), meter = this.ctx.createAnalyser();
      let shift = null;
      if (pitch) { shift = new AudioWorkletNode(this.ctx, 'pitch-shift', { outputChannelCount: [2] }); shift.parameters.get('semitones').value = this.semis; shift.connect(gain); }
      meter.fftSize = 512; gain.connect(pan);
      const { _dur, ...rest } = s;
      const c = { ...rest, panValue: Number(s.pan) || 0, el: { duration: _dur }, gain, pan, meter, shift, solo: false, from: [node, i] };
      this.pitchRoute(c); this.routeTrack(c); return c;
    });
    this._dur = Math.max(0, ...stems.map(s => s._dur || 0));
    node.port.onmessage = ({ data: m }) => {
      if (m.t === 'pos') { if (this.playing && m.playing) { this._pos = m.pos; this._ct = m.ct; } }   // paused: the page's own position stands
      else if (m.t === 'jumped') { this._pos = m.to; this._ct = this.ctx.currentTime; const f = this._jumps.get(m.id); this._jumps.delete(m.id); f?.(m.to); }
      else if (m.t === 'beat') { const f = this._click?.onBeat; if (f) setTimeout(() => f(m.b), Math.max(0, this.latency * 1000)); }
      else if (m.t === 'looped') { this._pos = m.to; this._ct = this.ctx.currentTime; this.onLoop?.(m.to); }
      else if (m.t === 'ended') { this.playing = false; cancelAnimationFrame(this.raf); this.onTime(this.time); this.onEnd(); }
    };
    this._bytes = data.reduce((b, chans) => b + bytesOf({ chans }), 0);   // ⚙ etapa 13: the RAM this song takes in the engine
    node.port.postMessage({ t: 'load', stems: data }, data.flat().map(a => a.buffer));
    node.port.postMessage({ t: 'speed', v: this.rate });
    this.loop = null;                                 // 🔁 a new song starts without a loop
    if (this._click) this.clickOn(this._click);      // a running click goes on with the new song
    this.apply();
    return this._dur;
  }
  get duration() { return this._dur || 0; }
  /** seconds between the worklet making a sample and the speakers playing it (the cursor and the beats show what you hear) */
  get latency() { const c = this.ctx; return c ? Math.min(0.5, Math.max(0, c.outputLatency || c.baseLatency || 0)) : 0; }
  get time() {
    if (!this.ctx) return 0;
    const t = this.playing ? this._pos + Math.max(0, this.ctx.currentTime - this._ct - this.latency) * this.rate : this._pos;
    return Math.max(0, Math.min(t, this._dur || 0));
  }
  setRate(r) { this.rate = Math.min(2, Math.max(0.5, r || 1)); this._pos = this.time; this._ct = (this.ctx?.currentTime || 0) - (this.playing ? this.latency : 0); this.node?.port.postMessage({ t: 'speed', v: this.rate }); }
  /** ⏱ 5.5 the cue spoken over the count-in (Float32Array at the engine's rate, as long as the count-in), or null */
  preVoice(s) { this.init(); this.node?.port.postMessage({ t: 'preVoice', s: s || null }); }
  /** ▶ with an optional count-in (bars, on the click's grid: give it with clickCfg first) */
  async play(count = 0) {
    if (!this.ch.length || !this.node) return;
    this.init(); await this.ctx.resume();
    this._ct = this.ctx.currentTime; this.node.port.postMessage({ t: 'play', count: this._cfg?.bpm ? count : 0 }); this.playing = true;
    const tick = () => { if (!this.playing) return; this.onTime(this.time); this.raf = requestAnimationFrame(tick); };
    tick();
  }
  pause() {
    const t = this.time; this.playing = false; cancelAnimationFrame(this.raf); this._pos = t;
    this.node?.port.postMessage({ t: 'pause' }); this.node?.port.postMessage({ t: 'seek', to: t }); this.onTime(t);
  }
  seek(t, quiet, fade = false) {
    t = Math.max(0, Math.min(t, this.duration || 0)); this._pos = t; this._ct = this.ctx?.currentTime || 0;
    this.node?.port.postMessage({ t: 'seek', to: t, fade }); if (!quiet) this.onTime(t);
  }
  async seekSmooth(t) { this.seek(t, false, true); }
  /** ⏱ the click from the engine: beats from `offset` at `bpm` (the tracks' own tempo), or a beat grid (tempo map) */
  clickOn(c) {
    // ⏱ A2: a song map given with clickCfg (grid + pos) stays when the click is turned on without one
    if (!('grid' in c) && this._cfg?.grid) c = { ...c, grid: this._cfg.grid, pos: this._cfg.pos };
    this._click = c; this._cfg = c; if (!this.node) return;
    if (!this.clickGain) this.clickGain = this.ctx.createGain();
    this.clickGain.gain.value = c.vol ?? 0.7;
    try { this.clickGain.disconnect(); } catch {} this.clickGain.connect(c.out || this.bus('click'));
    try { this.node.connect(this.clickGain, this.ch.length, 0); } catch {}
    this.postClick(true);
  }
  postClick(on) {
    const c = this._cfg; if (!this.node) return;
    if (!c?.bpm) return this.node.port.postMessage({ t: 'click', on: false });
    this.node.port.postMessage({ t: 'click', on, off: c.offset || 0, spb: 60 / c.bpm, beats: c.beats || 4, grid: c.grid || null, pos: c.grid ? c.pos || null : null, a: c.a || null, b: c.b || null,
      sub: c.sub || 1, accent: c.accent !== false, until: c.until ?? -1 });
  }
  /** the click's grid and options without turning it on (the count-in needs them even when the click is off) */
  clickCfg(c) {
    this._cfg = { ...(this._cfg || {}), ...c }; if (this._click) Object.assign(this._click, c);
    if (!this.clickGain && this.ctx) this.clickGain = this.ctx.createGain();
    if (this.node && this.clickGain && !this._click) {        // the count-in sounds on the click's output even when the click is off
      try { this.clickGain.disconnect(); } catch {} this.clickGain.connect(c.out || this._cfg.out || this.bus('click'));
      if (c.vol != null) this.clickGain.gain.value = c.vol;
      try { this.node.connect(this.clickGain, this.ch.length, 0); } catch {}
    }
    this.postClick(!!this._click);
  }
  setLoop(a, b) { super.setLoop(a, b); this.node?.port.postMessage({ t: 'loop', a: this.loop?.a ?? null, b: this.loop?.b ?? null }); }
  /** a new sound for the running click (same beats, from the next one) */
  clickSound(a, b) { if (this._cfg) { this._cfg.a = a; this._cfg.b = b; } if (this._click) this.clickOn(this._click); else this.postClick(false); }
  clickOff() { this._click = null; this.postClick(false); }
  clickVol(v) { if (this.clickGain) this.clickGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02); if (this._click) this._click.vol = v; }
  /** Jump to `to` exactly when the song reaches `at` (seconds, song time), with a short crossfade. Returns a cancel. */
  jumpAt(at, to, done) {
    const id = ++this._jid; this._jumps.set(id, done);
    this.node?.port.postMessage({ t: 'jump', at, to, id });
    return () => { this._jumps.delete(id); this.node?.port.postMessage({ t: 'cancel', id }); };
  }
}
/** every microphone / interface input */
export async function inputs() {
  try { return (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput'); } catch { return []; }
}
