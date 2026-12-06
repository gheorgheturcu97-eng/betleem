// 🎬 Text animat (2026-12-05, etapa K1: modulul; încă nelegat de ecranul din sală). How the words of a slide come in and
// go out. One visual language for a whole program: every preset has the same curve, the same direction (the words settle
// down, as light does) and the same family of moves; presets differ in how much and in what they stress, never in style.
// Plain module, no dependencies. plan() is pure (test/kinetic.test.js); enter() / leave() use the Web Animations API on
// opacity, transform and filter (cheap on three screens); letters are split only where a preset asks for them.

export const EASE = 'cubic-bezier(.2,.7,.2,1)';
/** how much of every move: the same preset, quieter or wider (a local choice that cannot leave the program's look) */
export const LEVELS = { discret: 0.6, normal: 1, amplu: 1.4, video: 2.6 };   // video: the hall, seen from the back row (6 Dec 2026: „nu se vede”)
/** unit: what comes in one after another · fx: the moves · dur: one unit (ms) · gap: between units · rise: how far it
 *  settles (em) · blur (em) · scale: where it starts · out: how the old words leave */
export const PRESETS = {
  CINEMATIC_MINIMAL:  { label: 'Cinematic minimal',        unit: 'line',   fx: ['fade'],                    dur: 950,  gap: 240, rise: 0.14 },
  TYPEWRITER_ELEGANT: { label: 'Literă cu literă',         unit: 'letter', fx: ['fade'],                    dur: 340,  gap: 36,  rise: 0.05 },
  HEAVENLY_REVEAL:    { label: 'Descoperire',              unit: 'word',   fx: ['focus', 'glow'],           dur: 1050, gap: 130, rise: 0.08, blur: 0.42 },
  GOLDEN_LIGHT:       { label: 'Lumină aurie',             unit: 'word',   fx: ['fade', 'sweep'],           dur: 800,  gap: 100, rise: 0.10 },
  WORD_EMPHASIS:      { label: 'Cuvinte-cheie',            unit: 'word',   fx: ['fade', 'weight'],          dur: 620,  gap: 130, rise: 0.10 },
  BREATHING_PULSE:    { label: 'Respirație',               unit: 'line',   fx: ['fade', 'pulse'],           dur: 950,  gap: 240, rise: 0.08 },
  EPIC_CHORUS:        { label: 'Refren amplu',             unit: 'word',   fx: ['scale', 'glow', 'weight'], dur: 720,  gap: 85,  rise: 0, scale: 1.12 },
  DRAMATIC_BRIDGE:    { label: 'Bridge',                   unit: 'line',   fx: ['focus', 'mask'],           dur: 1500, gap: 430, rise: 0, blur: 0.8 },
};
/** which preset a kind of section gets when the program's theme does not say otherwise */
export const BY_SECTION = { verse: 'CINEMATIC_MINIMAL', prechorus: 'HEAVENLY_REVEAL', chorus: 'GOLDEN_LIGHT', bridge: 'DRAMATIC_BRIDGE', outro: 'BREATHING_PULSE', tag: 'WORD_EMPHASIS', intro: '', '': 'CINEMATIC_MINIMAL' };

const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[şș]/gi, 's').replace(/[ţț]/gi, 't').toLowerCase().replace(/[^a-z0-9]/g, '');
const graphemes = s => (typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter('ro', { granularity: 'grapheme' }).segment(s)].map(x => x.segment) : Array.from(s));

/**
 * The timing of one slide. lines: the words as the hall sees them. → { preset, unit, dur, gap, span, units: [{ line, word,
 * char, text, delay }], keys: [{ line, word, text, at }] } (keys = the words the program stresses everywhere, ex. „Lumina”:
 * whatever the preset, they warm to gold once they have arrived, so the whole concert stresses the same words the same way).
 *  level: LEVELS · beat (ms): tempo known → lines land on bars' halves, words on half beats (never invented finer than that)
 *  total (ms): how long the slide stays (from the sections on the track) → the words use at most 60 % of it
 *  max (ms): without any timing, the whole slide is readable within this (legibility first)
 */
export function plan(lines, name, { level = 1, beat = 0, total = 0, max = 2600, keywords = [] } = {}) {
  const p = PRESETS[name] || PRESETS.CINEMATIC_MINIMAL, keys = new Set(keywords.map(fold).filter(Boolean));
  let unit = p.unit; const list = [], stressed = [];
  const letters = lines.join('').replace(/\s/g, '').length;
  if (unit === 'letter' && letters > 110) unit = 'word';                       // a long slide letter by letter would never end
  lines.forEach((l, li) => {
    const words = String(l).split(/\s+/).filter(Boolean);
    words.forEach((w, wi) => { if (keys.has(fold(w))) stressed.push({ line: li, word: wi, text: w }); });
    if (unit === 'line') { if (words.length) list.push({ line: li, text: words.join(' ') }); return; }
    words.forEach((w, wi) => {
      if (unit === 'word') list.push({ line: li, word: wi, text: w });
      else graphemes(w).forEach((c, ci) => list.push({ line: li, word: wi, char: ci, text: c }));
    });
  });
  let dur = p.dur, gap = p.gap;
  if (beat > 0) { gap = unit === 'line' ? beat * 2 : unit === 'word' ? beat / 2 : beat / 8; dur = Math.min(dur, Math.max(320, beat * 1.5)); }
  const limit = total > 0 ? Math.max(600, total * 0.6) : beat > 0 ? Math.max(max, beat * 8) : max, n = list.length;
  if (n > 1 && gap * (n - 1) + dur > limit) gap = Math.max(0, (limit - dur) / (n - 1));
  list.forEach((u, i) => { u.delay = Math.round(i * gap); });
  for (const k of stressed) { const u = list.findLast(x => x.line === k.line && (unit === 'line' || x.word === k.word)); k.at = Math.round((u?.delay || 0) + dur * (unit === 'line' ? 0.7 : 1)); }
  return { preset: PRESETS[name] ? name : 'CINEMATIC_MINIMAL', unit, dur: Math.round(dur), gap: Math.round(gap * 10) / 10, span: Math.round(n ? gap * (n - 1) + dur : 0), level, units: list, keys: stressed };
}

/** our own lines > words > letters, undone: the element is again plain text with <br> between the lines */
export function unwrap(el) {
  const kls = [...el.children]; if (!kls.length || !kls.every(c => c.classList.contains('kl'))) return;
  const doc = el.ownerDocument, out = [];
  kls.forEach((kl, i) => { kl.querySelectorAll('.kw').forEach(w => w.replaceWith(doc.createTextNode(w.textContent))); kl.normalize(); out.push(...kl.childNodes); if (i < kls.length - 1) out.push(doc.createElement('br')); });
  el.replaceChildren(...out);
}
/** the lines of an element, as they are on screen (text nodes and <br>; blocks like a second language stay whole) */
function linesOf(el) {
  unwrap(el);
  const out = [[]];
  for (const n of [...el.childNodes]) { if (n.nodeType === 1 && n.tagName === 'BR') out.push([]); else out.at(-1).push(n); }
  return out.filter(l => l.some(n => n.nodeType === 1 || n.textContent.trim()));
}
/** the words of every line, as the hall reads them (what plan() gets) */
export const textLines = el => linesOf(el).map(l => l.filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim());
/** Rebuilds the text of `el` as lines > words (> letters): .kl (a line, block) · .kw (a word) · .kc (a letter). */
export function wrap(el, unit = 'word') {
  const doc = el.ownerDocument, lines = linesOf(el), mk = (cls, text) => { const s = doc.createElement('span'); s.className = cls; if (text != null) s.textContent = text; return s; };
  const made = lines.map(nodes => {
    const kl = mk('kl'); kl.style.display = 'block';
    for (const n of nodes) {
      if (n.nodeType !== 3) { kl.append(n); continue; }                       // an element (ex. a second language): moved as it is
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return; if (/^\s+$/.test(part)) { kl.append(doc.createTextNode(' ')); return; }
        const kw = mk('kw'); kw.style.display = 'inline-block';
        if (unit === 'letter') graphemes(part).forEach(c => { const kc = mk('kc', c); kc.style.display = 'inline-block'; kw.append(kc); }); else kw.textContent = part;
        kl.append(kw);
      });
    }
    return kl;
  });
  el.replaceChildren(...made);
  return made;
}

const GOLD = '255, 214, 150';
/**
 * Brings the words of `el` in. opts: { level, beat, total, keywords, gold: "r, g, b" } → { plan, cancel(), finished }.
 * The element keeps its own look (font, size, colour): the animation only adds to it and leaves nothing behind.
 */
export function enter(el, name, opts = {}) {
  const p = PRESETS[name] || PRESETS.CINEMATIC_MINIMAL, k = opts.level || 1, gold = opts.gold || GOLD, anims = [], extra = [];
  const pl = plan(textLines(el), name, opts), kls = wrap(el, pl.unit === 'letter' ? 'letter' : 'word');
  const kws = kls.map(l => [...l.querySelectorAll('.kw')]);
  const target = u => pl.unit === 'line' ? kls[u.line] : pl.unit === 'word' ? kws[u.line][u.word] : kws[u.line][u.word].children[u.char];
  const has = f => p.fx.includes(f), rise = (p.rise || 0) * k, blur = (p.blur || 0) * k, sc = p.scale ? 1 + (p.scale - 1) * k : 1;
  const weight = parseInt(getComputedStyle(el).fontWeight, 10) || 700;
  for (const u of pl.units) {
    const t = target(u); if (!t) continue;
    const from = { opacity: 0 }, to = { opacity: 1 }, tf = [];
    if (rise) tf.push(`translateY(${(-rise).toFixed(3)}em)`);
    if (has('scale')) tf.push(`scale(${sc.toFixed(3)})`);
    if (tf.length) { from.transform = tf.join(' '); to.transform = 'none'; }
    if (has('focus')) { from.filter = `blur(${blur.toFixed(2)}em)`; to.filter = 'blur(0)'; }
    if (has('mask')) { from.clipPath = 'inset(0 100% 0 0)'; to.clipPath = 'inset(0 -5% 0 -5%)'; }
    anims.push(t.animate([from, to], { duration: pl.dur, delay: u.delay, easing: EASE, fill: 'backwards' }));
    // 🖋 the weight grows while the word arrives (variable fonts move smoothly; the others step once)
    if (has('weight') && pl.unit !== 'letter') anims.push(t.animate([{ fontWeight: Math.max(100, weight - Math.round(250 * k)) }, { fontWeight: weight }], { duration: pl.dur * 1.4, delay: u.delay, easing: EASE, fill: 'backwards' }));
  }
  // ✨ the words the whole program stresses (ex. „Lumina”): once arrived, they warm to gold and settle a little larger, and stay so
  for (const kx of pl.keys) { const t = kws[kx.line]?.[kx.word]; if (!t) continue; t.classList.add('kkey');
    anims.push(t.animate([{ color: 'inherit', transform: 'scale(1)' }, { color: `rgb(${gold})`, transform: `scale(${(1 + 0.04 * k).toFixed(3)})` }], { duration: 800, delay: kx.at, easing: EASE, fill: 'forwards' })); }
  const frame = kls[0]?.parentElement || el;
  if (has('glow')) anims.push(frame.animate([{ filter: `drop-shadow(0 0 0 rgba(${gold}, 0))` }, { filter: `drop-shadow(0 0 ${(0.34 * k).toFixed(2)}em rgba(${gold}, .55))`, offset: 0.55 }, { filter: `drop-shadow(0 0 ${(0.12 * k).toFixed(2)}em rgba(${gold}, .22))` }], { duration: pl.span + 900, easing: 'ease-out', fill: 'forwards' }));
  if (has('sweep')) {                                                          // 💫 a band of light passes once over the words (a copy of them, masked)
    const hi = el.cloneNode(true); hi.removeAttribute('id'); hi.classList.add('ksweep'); hi.getAnimations({ subtree: true }).forEach(a => a.cancel());
    const m = 'linear-gradient(100deg, transparent 38%, #000 50%, transparent 62%)';
    Object.assign(hi.style, { color: `rgb(${gold})`, textShadow: 'none', pointerEvents: 'none', transition: 'none', maskImage: m, webkitMaskImage: m, maskSize: '260% 100%', webkitMaskSize: '260% 100%', maskRepeat: 'no-repeat', webkitMaskRepeat: 'no-repeat' });
    hi.querySelectorAll('.kkey').forEach(x => x.classList.remove('kkey'));
    el.after(hi); extra.push(hi);
    const a = hi.animate([{ maskPosition: '100% 0', webkitMaskPosition: '100% 0' }, { maskPosition: '0% 0', webkitMaskPosition: '0% 0' }], { duration: 1700, delay: pl.span, easing: 'ease-in-out', fill: 'both' });   // after the last word arrived, from left to right
    a.finished.then(() => hi.remove(), () => hi.remove()); anims.push(a);
  }
  if (has('pulse')) { const bar = opts.beat ? opts.beat * 4 : 4200;            // 🫁 a slow breath: once a bar with a tempo, else every ~4 s
    anims.push(frame.animate([{ transform: 'scale(1)' }, { transform: `scale(${(1 + 0.014 * k).toFixed(4)})` }, { transform: 'scale(1)' }], { duration: bar, delay: pl.span, iterations: Infinity, easing: 'ease-in-out' })); }
  return { plan: pl, cancel: () => { anims.forEach(a => a.cancel()); extra.forEach(x => x.remove()); }, finished: Promise.allSettled(anims.filter(a => a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished)) };
}
/** The old words go: always the same way (a short fade, a breath of blur), whatever preset brought them. */
export function leave(el, { dur = 480 } = {}) {
  return el.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(.18em)' }], { duration: dur, easing: 'ease-in', fill: 'forwards' });
}
