// 🎚 Motor nou (probă) for MD & TRACK: every stem of a song is read by ONE processor on the audio clock, so the stems
// can never drift apart (they are the same sample index by construction). Tempo without changing the key is one
// shared WSOLA time-stretch: the grain positions are chosen once, on a mix of all stems, and applied to every stem
// alike, so a faster or slower song stays locked too. At the original tempo the stretch is an exact copy (Hann
// windows at 50 % overlap add up to 1 and the search is skipped). Jumps happen on the audio clock (e.g. exactly on the
// next bar) with a 5 ms crossfade, so there is no click.
// The core is a plain class (StemCore) so it is tested in Node (test/stem-engine.test.js).

const WIN = 1536, HS = WIN / 2, TOL = 384, DEC = 4, XF = 256, CAP = 8192;

export class StemCore {
  constructor(sr = 48000) {
    this.sr = sr; this.stems = []; this.len = 0; this.pos = 0; this.playing = false; this.speed = 1;
    this.w = new Float32Array(WIN); for (let k = 0; k < WIN; k++) this.w[k] = 0.5 - 0.5 * Math.cos(2 * Math.PI * k / WIN);   // periodic Hann
    this.jumps = []; this.events = []; this.xf = 0; this.xfFrom = 0;
    this.click = { on: false }; this.voices = [];
    // ⚙ etapa 13: the buffers of the tempo search made once (before: two new arrays every hop at another tempo → GC pauses)
    this.ref = new Float32Array(HS / DEC); this.cand = new Float32Array((2 * TOL + HS) / DEC);
  }
  // ---- ⏱ the click, made here on the same clock as the stems (E3). Beat k is at off + k·spf (song frames), or at
  // grid[k] when the song has a tempo map (Ableton ramps). Beat 0 = bar 1. It sounds in output time, so a faster
  // tempo gives faster clicks with the same short tone.
  // Etapa 3 (2026-12-02): `sub` ticks per beat (2 = optimi, 3 = triolete, 4 = șaisprezecimi; softer), `accent` on 1
  // (on/off), `until` = the click stops after that many bars (0 = only the count-in), and the count-in: `play` with
  // `pre` output frames before the song; during them the stems are silent and the click counts on the song's own grid,
  // so the last count-in beat leads exactly into the music.
  setClick(c) {
    // c.a / c.b: the samples of the chosen sound (click-sounds.js) for the accent and the other beats; none = the square beep
    // c.pos (with a grid): each beat's place in its bar, so a 2/4 or 7/8 bar in the song gets its accent on its own 1 (⏱ A2)
    this.click = c ? { on: !!c.on, off: c.off || 0, spf: c.spf || this.sr / 2, beats: c.beats || 4, grid: c.grid || null, pos: c.grid && c.pos ? c.pos : null, k: 0,
      a: c.a || null, b: c.b || null, sub: Math.max(1, Math.min(4, Math.round(c.sub || 1))), accent: c.accent !== false,
      until: c.until == null || c.until < 0 ? Infinity : c.until } : { on: false };
    this.voices = []; this.clickSync();
  }
  beatAt(k, c = this.click) {
    if (!c.grid) return c.off + k * c.spf;
    const g = c.grid, n = g.length;
    if (k < 0) return n > 1 ? g[0] + k * (g[1] - g[0]) : g[0] + k * c.spf;     // before bar 1 (count-in): the first beat's spacing
    return k < n ? g[k] : Infinity;
  }
  tickAt(j, c = this.click) {
    const b = Math.floor(j / c.sub), f = j - b * c.sub, t0 = this.beatAt(b, c); if (!f) return t0;
    let t1 = this.beatAt(b + 1, c); if (!isFinite(t1)) t1 = t0 + (t0 - this.beatAt(b - 1, c));
    return t0 + (t1 - t0) * f / c.sub;
  }
  clickSync(p = this.pos) {
    const c = this.click; if (!c.spf) return;
    let b;
    if (c.grid) { b = -1; while (b + 1 < c.grid.length && c.grid[b + 1] < p - 1e-6) b++; if (p < (c.grid[0] ?? 0)) b = Math.floor((p - c.grid[0]) / ((c.grid[1] - c.grid[0]) || c.spf)) - 1; }
    else b = Math.floor((p - c.off) / c.spf) - 1;
    let j = b * c.sub; while (this.tickAt(j) < p - 1e-6) j++;
    c.k = j;
  }
  // count = true: the count-in (ticks from `from` on, also before bar 1, whatever `on` / `until` say)
  renderClick(o, n, count = false, from = -Infinity) {
    const c = this.click, sr = this.sr, att = Math.round(sr * 0.002), life = Math.round(sr * 0.06), tau = sr * 0.05 / 9.2;
    const limit = c.until === Infinity ? Infinity : c.until * c.beats * c.sub;
    for (let i = 0; i < n; i++) {
      const p = this.pos + i * this.speed;
      for (let t; (t = this.tickAt(c.k)) <= p;) {
        const j = c.k++, b = Math.floor(j / c.sub), f = j - b * c.sub, bar = c.pos && b >= 0 && b < c.pos.length ? c.pos[b] : ((b % c.beats) + c.beats) % c.beats;
        const audible = count ? t >= from - 1e-6 : c.on && j >= 0 && j < limit;
        if (!audible) continue;
        const accent = !f && bar === 0 && c.accent && c.beats > 1, smp = accent ? c.a : c.b;
        this.voices.push(smp ? { t: 0, s: smp, g: f ? 0.45 : 1 } : { t: 0, f: accent ? 1760 : 1180, amp: (accent ? 0.5 : 0.32) * (f ? 0.45 : 1) });
        if (!f) this.events.push({ t: 'beat', b: bar });
      }
      let v = 0;
      for (const vo of this.voices) {
        if (vo.s) { if (vo.t < vo.s.length) v += vo.s[vo.t] * vo.g; vo.t++; continue; }
        const env = vo.t < att ? vo.t / att : Math.exp(-(vo.t - att) / tau);
        v += vo.amp * env * (Math.sin(2 * Math.PI * vo.f * vo.t / sr) >= 0 ? 1 : -1); vo.t++;
      }
      if (this.voices.length && this.voices[0].t > (this.voices[0].s ? this.voices[0].s.length : life)) this.voices = this.voices.filter(x => x.t <= (x.s ? x.s.length : life));
      if (o[0]) o[0][i] = v; if (o[1]) o[1][i] = v;
    }
  }
  /** start with a count-in of `bars` bars (output frames rounded up to whole blocks; the ticks stay on the song grid) */
  countIn(bars, block = 128) {
    const c = this.click; this.pre = 0;
    if (!bars || !c.spf) return;
    const L = bars * c.beats * (c.grid ? Math.abs(this.beatAt(1) - this.beatAt(0)) || c.spf : c.spf);   // song frames
    this.pre = Math.ceil(L / this.speed / block) * block; this.preFrom = this.pos - L;
    // ⏱ 5.5 pre-roll: the cue of the first section (made for these bars) ends exactly where the song starts
    this.preTot = this.pre; this.pvAt = this.preVoice ? this.pre - this.preVoice.length : 0;
  }
  /** stems: [[L, (R)], …] at this sample rate; Float32Array, or Int16Array (half the memory, etapa 2: 2026-12-02) */
  load(stems) {
    this.stems = stems.map(chs => (chs && chs.length ? chs : [new Float32Array(0)]));
    this.sc = this.stems.map(chs => (chs[0] instanceof Int16Array ? 1 / 32768 : 1));
    this.len = Math.max(0, ...this.stems.map(c => c[0].length));
    this.q = this.stems.map(() => [new Float32Array(CAP), new Float32Array(CAP)]);
    this.tail = this.stems.map(() => [new Float32Array(HS), new Float32Array(HS)]);
    this.jumps = []; this.xf = 0; this.at(0);
  }
  x(s, c, i) { const ch = this.stems[s][Math.min(c, this.stems[s].length - 1)]; return i >= 0 && i < ch.length ? ch[i] * this.sc[s] : 0; }
  /** start reading at frame p; the previous (virtual) grain ends exactly there, so the sound continues without a dip */
  at(p) {
    this.pos = p; const a = Math.round(p) - HS; this.a = a; this.anom = a; this.qr = 0; this.qn = 0; this.clickSync?.();
    for (let s = 0; s < this.stems.length; s++) for (let c = 0; c < 2; c++) {
      const t = this.tail[s][c]; for (let k = 0; k < HS; k++) t[k] = this.x(s, c, a + HS + k) * this.w[HS + k];
    }
  }
  mix(i) { let v = 0; for (let s = 0; s < this.stems.length; s++) v += this.x(s, 0, i); return v; }
  /** one synthesis hop: HS more samples of every stem into the queue */
  hop() {
    const nominal = this.anom + HS * this.speed, natural = this.a + HS;
    let g = Math.round(nominal);
    if (g !== natural) {                             // the grain that sounds most like the natural continuation (on the mix)
      const L = HS / DEC, ref = this.ref;
      for (let k = 0; k < L; k++) ref[k] = this.mix(natural + k * DEC);
      const lo = g - TOL, n = (2 * TOL + HS) / DEC, cand = this.cand;
      for (let k = 0; k < n; k++) cand[k] = this.mix(lo + k * DEC);
      let best = -Infinity, bestD = 0;
      for (let d = 0; d + L <= n; d++) {
        let dot = 0, en = 1e-9; for (let k = 0; k < L; k++) { const v = cand[d + k]; dot += v * ref[k]; en += v * v; }
        const score = dot / Math.sqrt(en); if (score > best) { best = score; bestD = d; }
      }
      g = lo + bestD * DEC;
    }
    this.a = g; this.anom = nominal;
    const start = (this.qr + this.qn) % CAP;
    for (let s = 0; s < this.stems.length; s++) for (let c = 0; c < 2; c++) {
      const q = this.q[s][c], t = this.tail[s][c], w = this.w, chs = this.stems[s], ch = chs[Math.min(c, chs.length - 1)], sc = this.sc[s], len = ch.length;
      if (g >= 0 && g + 2 * HS <= len) {             // ⚙ etapa 13: the usual case read straight (no per-sample bounds and lookups)
        for (let k = 0; k < HS; k++) { q[(start + k) % CAP] = t[k] + ch[g + k] * sc * w[k]; t[k] = ch[g + HS + k] * sc * w[HS + k]; }
      } else for (let k = 0; k < HS; k++) {
        q[(start + k) % CAP] = t[k] + this.x(s, c, g + k) * w[k];
        t[k] = this.x(s, c, g + HS + k) * w[HS + k];
      }
    }
    this.qn += HS;
  }
  /** fill outs[s] = [L, R] with n frames */
  render(outs, n) {
    for (let s = 0; s < outs.length; s++) { const o = outs[s]; for (let c = 0; c < o.length; c++) o[c].fill(0); }
    if (!this.playing || !this.stems.length) return;
    if (this.pre > 0) {                              // ⏱ count-in: silence on the stems, the click counts into the song
      const co = outs[this.stems.length], P = this.pos, m = Math.min(n, this.pre);
      this.pos = P - this.pre * this.speed; this.clickSync();
      if (co) this.renderClick(co, m, true, this.preFrom);
      const pv = this.preVoice;
      if (co && pv) for (let f = 0; f < m; f++) { const i = this.preTot - this.pre + f - this.pvAt; if (i >= 0 && i < pv.length) for (let c = 0; c < co.length; c++) co[c][f] += pv[i]; }
      this.pos = P; this.pre -= m; this.clickSync();
      if (this.pre > 0 || m === n) return;
    }
    // 🔁 etapa 4: a loop on a section (rehearsal): at its end the song goes back to its start, on the audio clock, crossfaded
    const L = this.loop;
    if (L && this.pos <= L.b && this.pos + n * this.speed > L.b) { this.seek(L.a, true); this.events.push({ t: 'looped', to: L.a / this.sr }); }
    // a jump planned on the audio clock: it happens in the block that reaches it (at most one block early, ~3 ms)
    let j = null; for (const x of this.jumps) if (this.pos + n * this.speed > x.at) { j = x; break; }
    if (j) { this.jumps = this.jumps.filter(x => x !== j); this.seek(j.to, true); this.events.push({ t: 'jumped', id: j.id, to: j.to / this.sr }); }
    while (this.qn < n) this.hop();
    for (let s = 0; s < outs.length && s < this.stems.length; s++) for (let c = 0; c < 2; c++) {
      const q = this.q[s][c], o = outs[s][c]; if (!o) continue;
      for (let i = 0; i < n; i++) o[i] = q[(this.qr + i) % CAP];
    }
    this.qr = (this.qr + n) % CAP; this.qn -= n;
    if (this.xf > 0) {                              // crossfade from where we were (read directly, 5 ms)
      for (let i = 0; i < n && this.xf > 0; i++, this.xf--) {
        const k = XF - this.xf, fin = k / XF, fout = 1 - fin, src = Math.round(this.xfFrom + k * this.speed);
        for (let s = 0; s < outs.length && s < this.stems.length; s++) for (let c = 0; c < 2; c++) {
          const o = outs[s][c]; if (o) o[i] = o[i] * fin + this.x(s, c, src) * fout;
        }
      }
    }
    const co = outs[this.stems.length]; if (this.click.on && co) this.renderClick(co, n);
    this.pos += n * this.speed;
    if (this.pos >= this.len) { this.playing = false; this.pos = this.len; this.events.push({ t: 'ended' }); }
  }
  seek(frame, fade) {
    frame = Math.max(0, Math.min(this.len, frame));
    if (fade && this.playing) { this.xf = XF; this.xfFrom = this.pos; }
    this.at(frame);
  }
}

if (typeof AudioWorkletProcessor !== 'undefined') {
  class StemProcessor extends AudioWorkletProcessor {
    constructor() {
      super(); this.core = new StemCore(sampleRate); this.tick = 0;
      this.port.onmessage = ({ data: m }) => {
        const k = this.core;
        if (m.t === 'load') { k.load(m.stems); k.playing = false; }
        else if (m.t === 'play') { k.playing = k.len > 0 && k.pos < k.len; if (k.playing) { k.at(k.pos); k.countIn(m.count || 0); } }
        else if (m.t === 'pause') { k.playing = false; k.pre = 0; }
        else if (m.t === 'seek') { k.seek(m.to * sampleRate, m.fade); if (k.pre > 0) k.countIn(0); }
        else if (m.t === 'speed') k.speed = Math.min(2, Math.max(0.5, m.v || 1));
        else if (m.t === 'jump') k.jumps.push({ at: m.at * sampleRate, to: m.to * sampleRate, id: m.id });
        else if (m.t === 'click') k.setClick(m.spb ? { on: m.on, off: m.off * sampleRate, spf: m.spb * sampleRate, beats: m.beats, grid: m.grid ? m.grid.map(x => x * sampleRate) : null, pos: m.pos || null, a: m.a, b: m.b, sub: m.sub, accent: m.accent, until: m.until } : null);
        else if (m.t === 'preVoice') k.preVoice = m.s instanceof Float32Array && m.s.length ? m.s : null;
        else if (m.t === 'loop') k.loop = m.a != null && m.b > m.a ? { a: m.a * sampleRate, b: m.b * sampleRate } : null;
        else if (m.t === 'cancel') k.jumps = m.id == null ? [] : k.jumps.filter(x => x.id !== m.id);
        this.say();
      };
    }
    say(p = this.core.pos) { this.port.postMessage({ t: 'pos', pos: p / sampleRate, ct: currentTime, playing: this.core.playing }); }
    process(inputs, outputs) {
      const n = outputs[0]?.[0]?.length || 128, p0 = this.core.pos;
      this.core.render(outputs, n);
      const ev = this.core.events.splice(0);
      for (const e of ev) this.port.postMessage(e);
      // ~ every 20 ms: where the song is at `currentTime` (the start of this block), on the audio clock
      if (++this.tick % 8 === 0 && !ev.length) this.say(p0);
      return true;
    }
  }
  registerProcessor('stems', StemProcessor);
}
