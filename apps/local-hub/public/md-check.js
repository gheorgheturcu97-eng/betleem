// 🩺 MD&TRACK etapa 13 (2026-12-02): the check of the computer and the sound card, made by the app itself, so the
// hardware validation (Mac mini + the church's interface, 16 stems, 2 hours) is one button and ends in a report.
//   • benchEngine: the stem engine (StemCore) run as fast as it goes on synthetic stems: how much of the real time it
//     needs and its slowest block, against the 2.67 ms one block of 128 frames lasts at 48 kHz;
//   • glitchTracker: while the tracks play, the audio clock against the wall clock every ~250 ms: a sudden step back
//     means the sound card got its audio late (a drop / a crackle you hear); the slow difference of two clocks is not one;
//   • verdict: the report in plain words (✔ / ⚠ / ✖).
// Plain module, tested in Node (test/md-check.test.js); benchEngine runs in the stem-prep Worker.

/** stems: how many; secs: of audio; speed: the tempo (another tempo = the time stretch works too) */
export function benchEngine(StemCore, { stems = 16, rate = 48000, secs = 20, speed = 1.1, now = () => performance.now() } = {}) {
  const len = Math.ceil(rate * (secs + 2) * speed), N = 128, ch = new Int16Array(len);
  for (let i = 0; i < len; i++) ch[i] = Math.round(9000 * Math.sin(i * 0.013) * Math.sin(i * 0.00031));
  const data = Array.from({ length: stems }, () => [ch, ch]);
  const core = new StemCore(rate); core.load(data); core.speed = speed; core.playing = true; core.setClick({ on: true, spf: rate / 2 });
  const outs = Array.from({ length: stems + 1 }, () => [new Float32Array(N), new Float32Array(N)]);
  const blocks = Math.floor(rate * secs / N), warm = Math.min(800, blocks >> 2);
  let total = 0, worst = 0, slow = 0;
  for (let b = 0; b < blocks; b++) {
    const a = now(); core.render(outs, N); const d = now() - a; core.events.length = 0;
    if (b < warm) continue;                      // the first blocks compile the code: once per page, not every block
    total += d; if (d > worst) worst = d; if (d > 1) slow++;
  }
  const budget = N / rate * 1000, measured = blocks - warm;
  return { stems, speed, budgetMs: +budget.toFixed(2), pct: +(total / (measured * budget) * 100).toFixed(1), avgUs: Math.round(total / measured * 1000), worstMs: +worst.toFixed(2), slow, blocks: measured };
}

/** samples of (audio clock, wall clock) → glitches: the audio clock falling behind by more than `step` seconds at once */
export function glitchTracker({ step = 0.025 } = {}) {
  let last = null; const st = { samples: 0, glitches: 0, lostMs: 0, worstMs: 0, at: [], drift: 0, first: null };
  return {
    sample(audio, wall, running = true) {
      if (!running) { last = null; return null; }   // paused / suspended: start again from the next sample
      st.samples++;
      if (!st.first) st.first = { audio, wall };
      st.drift = (audio - st.first.audio) - (wall - st.first.wall);
      let g = null;
      if (last) {
        const lag = (wall - last.wall) - (audio - last.audio);     // the wall moved on more than the audio did
        if (lag > step && wall - last.wall < 5) {               // (a timer 5 s late is a sleeping page, not a glitch)
          st.glitches++; st.lostMs += lag * 1000; st.worstMs = Math.max(st.worstMs, lag * 1000); g = { wall, ms: Math.round(lag * 1000) };
          if (st.at.length < 50) st.at.push(g);
        }
      }
      last = { audio, wall };
      return g;
    },
    get stats() { return { ...st, lostMs: Math.round(st.lostMs), worstMs: Math.round(st.worstMs), driftMs: Math.round(st.drift * 1000) }; },
  };
}

const GB = 1e9, mb = b => Math.round(b / 1e6) + ' MB';
/**
 * The report → lines { ok: 'ok' | 'warn' | 'bad', text }.
 * r: { bench, minutes, glitch (stats), stems, heapBytes, heapStart, audioBytes, budget, outputs, device, latencyMs, playout }
 */
export function verdict(r) {
  const out = [], say = (ok, text) => out.push({ ok, text });
  if (r.bench) {
    const b = r.bench;
    say(b.pct < 25 && b.worstMs < 1.5 ? 'ok' : b.pct < 50 && b.worstMs < 2.5 ? 'warn' : 'bad',
      `Motorul cu ${b.stems} stem-uri (tempo ${b.speed}): ${b.pct}% din timp, cel mai lung bloc ${b.worstMs} ms din ${b.budgetMs} ms` + (b.slow ? `, ${b.slow} blocuri peste 1 ms` : ''));
  }
  if (r.minutes != null) {
    const g = r.glitch || {}, per = r.minutes ? g.glitches / r.minutes * 60 : 0;
    say(!g.glitches ? 'ok' : per < 1 && g.worstMs < 60 ? 'warn' : 'bad',
      `${Math.round(r.minutes)} min de redare` + (r.stems ? ` cu ${r.stems} track-uri` : '') + `: ${g.glitches ? g.glitches + ' sacadări (cea mai mare ' + g.worstMs + ' ms)' : 'nicio sacadare'}`);
    if (r.minutes < 110) say('warn', 'Pentru validare: lasă testul să meargă 2 ore, cu programul întreg.');
  }
  if (r.heapBytes && r.heapStart) {
    const grew = r.heapBytes - r.heapStart, perH = r.minutes ? grew / (r.minutes / 60) : 0;
    say(perH < 150e6 ? 'ok' : 'warn', `Memoria paginii: ${mb(r.heapStart)} → ${mb(r.heapBytes)}` + (perH >= 150e6 ? ' (crește: spune-ne)' : ''));
  }
  if (r.audioBytes != null) say(r.audioBytes <= (r.budget || 1.5 * GB) ? 'ok' : 'warn', `Audio decodat în memorie: ${mb(r.audioBytes)} din ${mb(r.budget || 1.5 * GB)} permiși` + (r.aheadSkipped ? '; cântarea următoare nu încape, se încarcă la alegere' : ''));
  if (r.outputs != null) say(r.outputs >= 4 ? 'ok' : 'warn', `Placa „${r.device || 'implicită'}”: ${r.outputs} ieșiri` + (r.outputs < 4 ? ' (fără ieșire separată pentru in-ear)' : ''));
  if (r.latencyMs != null) say(r.latencyMs <= 40 ? 'ok' : 'warn', `Întârzierea ieșirii: ${r.latencyMs} ms` + (r.latencyMs > 40 ? ' (mare: verifică buffer-ul plăcii în Audio MIDI Setup)' : ''));
  return out;
}
