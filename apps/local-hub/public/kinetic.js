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

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// ✨ Stiluri de concert (K2b, 2026-12-06): a whole look, not only a move — font, emphasis and motion together, for the
// concert „Să fie lumină”. Chosen per song (or per slide) at Tranziție → „✨ Clasic … ✨ Crep” ('kin:clasic' … 'kin:crep').
// They draw in their own layer (#kin in main.html) from the slide's lines as the hall sees them, in the song's tempo:
// the old slide leaves fast, the new words come in on the beat (no karaoke: nothing is shown before it arrives).
// Stressed words: "*cuvânt*" in the song (hallLine(l, true) keeps the marks); without marks, one key word per slide.
//   const k = styled(el); k.show(lines, { style: 'clasic', bpm: 100 });
export const STYLES = {
  clasic: 'Clasic – elegant, cuvânt cu cuvânt din lumină',
  puls: 'Puls – modern, rapid, rândurile sar din mască',
  cinema: 'Cinema – mare, literă cu literă, apropiere lentă',
  ecou: 'Ecou – cuvântul cheie uriaș, în contur, în spate',
  lumina: 'Lumină – o linie de lumină se deschide în rând',
  crep: 'Crep – afiș: litere înalte și înguste, fiecare rând cât tot ecranul, tipar granulat, se ștampilează pe bătaie',
  hartie: 'Hârtie – litere groase din hârtie mototolită (creponată), pe fundalul piesei',
  editorial: 'Editorial – serif elegant, crem și auriu, aerisit, între două linii fine',
  colaj: 'Colaj – fâșie de hârtie ruptă, litere tipărite, cuvântul uriaș în spate',
  catedrala: 'Catedrală – majuscule romane (Cinzel), rărite, aurii, urcă încet din lumină',
  gratie: 'Grație – serif fin de carte (Cormorant), cuvintele cheie înclinate, aurii',
  revista: 'Revistă – contrast mare (Bodoni), cuvântul cheie mare și înclinat, cuvintele mici mărunte',
  caligrafie: 'Caligrafie – text subțire rărit (Tenor Sans), cuvântul cheie scris de mână (Allura)',
  neon: 'Neon – litere subțiri care se aprind ca un tub de neon, cuvântul cheie auriu',
  marker: 'Marker – litere groase, cuvântul cheie subliniat de mână, cu o tușă aurie',
  vitraliu: 'Vitraliu – majuscule romane albe, luminoase (Cinzel); rândul al doilea scris de mână (Great Vibes), peste ele',
};
// the values of „Tranziția → Felul”: 'kin:clasic' … 'kin:crep'
// ✨ how the words of a concert style come in, chosen by the operator (the style keeps its letters, colours and decor)
export const ENTRY = { '': 'Ca stilul (cuvânt cu cuvânt)', tot: 'Tot odată (fade)', centru: 'Din mijloc (rând cu rând, se deschide)', margini: 'Rând cu rând, lin', rand: 'Rând cu rând',
  // 🎬 11 Dec 2026: the moves in fashion in Premiere Pro / After Effects title packs, the ones that suit a church
  masca: 'Din mască (cuvintele urcă din linia lor)', intindere: 'Întindere (rândul se strânge la loc)', elastic: 'Elastic (cuvintele sar ușor)', cascada: 'Cascadă (cuvintele cad la locul lor)', fum: 'Din fum (se adună din ceață)' };
/** 🎨 11 Dec 2026: what each style really writes with (the slide editor shows it, and everything here can be changed
 *  from the editor: o.look). font = the text; em = the stressed words; sm = the small words (de, cu, în…); big = the big
 *  word behind (Ecou, Colaj); extra = what else the style draws. Fonts ship with Reverb (fonts/display), no internet. */
export const STYLE_INFO = {
  clasic: { font: 'Raleway', weight: 700, upper: false, spacing: .01, color: '#ffffff', shadow: 'moale',
    em: 'Raleway 900, 114 %, alb', sm: 'Playfair Display înclinat, crem (#ffe7c2)', extra: 'cuvânt cu cuvânt, din lumină' },
  puls: { font: 'Montserrat', weight: 800, upper: true, spacing: -.01, color: '#ffffff', shadow: 'fără',
    em: 'text închis pe o bandă aurie care se umple', sm: 'ca textul', extra: 'rândurile sar din mască pe bătaie' },
  cinema: { font: 'Inter', weight: 600, upper: false, spacing: -.025, color: '#ffffff', shadow: 'moale',
    em: 'auriu pal (#ffe3ad)', sm: 'ca textul', extra: 'literă cu literă, apropiere lentă' },
  ecou: { font: 'Montserrat', weight: 800, upper: false, spacing: .01, color: '#ffffff', shadow: 'moale',
    em: 'auriu (#ffd896)', sm: 'ca textul', big: 'Montserrat 900, majuscule, în contur, în spate', extra: '' },
  lumina: { font: 'Montserrat', weight: 800, upper: true, spacing: .16, color: '#ffffff', shadow: 'strălucire caldă',
    em: 'Montserrat 900, auriu pal (#ffe5b0)', sm: 'ca textul', extra: 'o linie de lumină deschide fiecare rând' },
  crep: { font: 'Bebas Neue', weight: 400, upper: true, spacing: .01, color: '#f4efe6', shadow: 'umbră aurie tipărită',
    em: 'alb, umbră crem', sm: 'ca textul', extra: 'tipar granulat, fiecare rând cât ecranul' },
  hartie: { font: 'Montserrat', weight: 900, upper: true, spacing: -.015, color: '#fff3e0', shadow: 'hârtie mototolită',
    em: 'alb pe hârtie aurie', sm: 'ca textul', extra: 'textură de hârtie creponată' },
  editorial: { font: 'Playfair Display', weight: 700, upper: false, spacing: .005, color: '#fff1da', shadow: 'moale',
    em: 'Playfair Display 800, auriu (#e5c88f)', sm: 'ca textul', extra: 'două linii fine aurii, sus și jos' },
  catedrala: { font: 'Cinzel', weight: 600, upper: true, spacing: .12, color: '#f3e6c8', shadow: 'strălucire caldă, slabă',
    em: 'Cinzel 800, auriu (#e2bd6e)', sm: 'ca textul', extra: 'o linie aurie fină dedesubt; rândurile urcă încet din ceață' },
  gratie: { font: 'Cormorant Garamond', weight: 500, upper: false, spacing: .01, color: '#fbf3e4', shadow: 'moale',
    em: 'Cormorant Garamond înclinat 600, auriu (#e9c98a), cu 12 % mai mari', sm: 'Cormorant Garamond înclinat', extra: 'cuvânt cu cuvânt, foarte lin' },
  revista: { font: 'Bodoni Moda', weight: 500, upper: false, spacing: -.01, color: '#ffffff', shadow: 'moale',
    em: 'Bodoni Moda înclinat 700, auriu (#e7c27d), cu 35 % mai mari', sm: 'Tenor Sans, MAJUSCULE mărunte, rărite', extra: 'rândurile ies dintr-o mască, unul după altul' },
  caligrafie: { font: 'Tenor Sans', weight: 400, upper: true, spacing: .22, color: '#f6efe3', shadow: 'moale',
    em: 'Allura (scris de mână), auriu (#ecc98a), de 2 ori mai mari', sm: 'ca textul', extra: 'textul apare încet, cuvântul cheie se „scrie” de la stânga' },
  neon: { font: 'Josefin Sans', weight: 400, upper: true, spacing: .14, color: '#f4fbff', shadow: 'strălucire de neon albastru-rece',
    em: 'Josefin Sans 600, neon auriu (#ffd48a)', sm: 'ca textul', extra: 'fiecare rând pâlpâie scurt și se aprinde' },
  vitraliu: { font: 'Cinzel', weight: 600, upper: true, spacing: .06, color: '#ffffff', shadow: 'strălucire albă, caldă',
    em: 'ca textul', sm: 'ca textul', extra: 'rândul 2 (și 4) scris de mână (Great Vibes), mai mare, urcă peste rândul de sus; rândurile se aprind din ceață' },
  marker: { font: 'Montserrat', weight: 800, upper: false, spacing: -.01, color: '#ffffff', shadow: 'moale',
    em: 'Montserrat 900, subliniat de mână cu o tușă aurie (#f0b84a) care se desenează', sm: 'ca textul', extra: 'cuvintele urcă; tușa se trage sub cuvântul cheie' },
  colaj: { font: 'Bebas Neue', weight: 400, upper: true, spacing: .01, color: '#121110', shadow: 'fără',
    em: 'roșu închis (#8a1d14)', sm: 'ca textul', big: 'Bebas Neue, în contur, în spate', extra: 'fâșie de hârtie ruptă' },
};
export const LOOK_KEYS = ['kFont', 'kWeight', 'kItalic', 'kCase', 'kSpacing', 'kColor', 'kShadow', 'emWeight', 'emItalic', 'smFont', 'smColor', 'smItalic', 'bigOff', 'bigFont', 'rulesOff'];
export const lookOf = d => Object.fromEntries(LOOK_KEYS.filter(k => d?.[k] !== undefined && d[k] !== null && d[k] !== '').map(k => [k, d[k]]));
export const SHADOWS = { none: 'none', soft: '0 .05em .4em rgba(0,0,0,.55)', strong: '0 .04em .1em rgba(0,0,0,.9),0 0 .55em rgba(0,0,0,.7)', glow: '0 0 .35em rgba(255,214,140,.7),0 0 .9em rgba(255,200,120,.35)' };
const fam = f => f === 'text' ? 'inherit' : `"${f}", Inter, sans-serif`;
/** the operator's own look over the style (o.look): the text, the small words, the big word, the fine rules */
function lookText(el, L = {}) {
  if (L.kFont) el.style.fontFamily = fam(L.kFont); if (L.kWeight) el.style.fontWeight = L.kWeight;
  if (L.kItalic) el.style.fontStyle = 'italic'; if (L.kCase) el.style.textTransform = L.kCase === 'upper' ? 'uppercase' : 'none';
  if (Number.isFinite(L.kSpacing)) el.style.letterSpacing = L.kSpacing + 'em'; if (L.kColor) el.style.color = L.kColor;
  if (L.kShadow && SHADOWS[L.kShadow]) el.style.textShadow = SHADOWS[L.kShadow];
}
export const KIN = Object.keys(STYLES).map(k => ['kin:' + k, '✨ ' + STYLES[k].split(' – ')[0]]);
const KEY = /^(lumin|domn|doamn|isus|hristos|împăr|mesia|slav|glori|noel|pace|păci|dumnezeu|copil|rege|stea|cer|iubir|mântui|osana|aleluia|fiu|sfânt|har|viaț|bucuri|născut|nascut|închin|izbăvit|atotputernic|trăi)/i;
const SMALL = /^(și|in|în|pe|de|la|a|o|un|cu|ne|te|îl|el|e|ce|din|să|că|ca|nu|al|ai|mi|ți|l|s|n|eu|tu)$/i;
export const isKey = w => KEY.test(w);   // the hall page uses it for the key word on the velvet (main.html velvetLines)
const css = `
.kin{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.kin .ks{z-index:1}
/* ⬆⬇ 13 Dec 2026: Sus / Jos for the moving words too. The translate property undoes the centring (-50%) that the styles and their
   animations keep in transform, so every style lands at the top / bottom of its area (the whole screen or the editor's box) */
.vtop .kin .ks{top:4%;translate:0 50%} .vbot .kin .ks{top:auto;bottom:4%;translate:0 50%}
.kin .kmeasure,.kin .kmeasure *{transform:none!important;filter:none!important;clip-path:none!important}
.kin .ks{position:absolute;left:5%;right:5%;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;text-align:center;color:#fff}
.kin .kl{display:block;max-width:100%;text-wrap:balance;word-spacing:.05em}   /* balance: no word left alone on a line */
.kin .ks.one .kl{white-space:nowrap;text-wrap:nowrap;max-width:none}   /* ↔ „1 rând”: a line of the song stays one line (smaller letters) */
.kin .kw{display:inline-block;white-space:nowrap;will-change:transform,opacity,filter}
.kin .kc{display:inline-block;white-space:pre}
/* clasic */
.kin.clasic .ks{gap:.12em;font-family:Raleway,Inter,sans-serif;font-weight:300;letter-spacing:.02em;text-shadow:0 .05em .4em rgba(0,0,0,.5)}
.kin.clasic .kw.sm{font-family:'Playfair Display',serif;font-style:italic;font-weight:400;color:#efdcb8;letter-spacing:0}
.kin.clasic .kw.em{font-family:'Playfair Display',serif;font-style:italic;font-weight:500;font-size:1.28em;letter-spacing:0;color:#ffe6b5;
  text-shadow:0 0 .45em rgba(255,196,110,.55),0 0 1.3em rgba(255,170,80,.3)}
/* puls */
.kin.puls .ks{gap:.04em;font-family:Montserrat,Inter,sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:-.01em;line-height:1}
.kin.puls .kl{overflow:hidden;padding:.12em .1em .06em}   /* room above for Î Â, below for Ș Ț */
.kin.puls .kw{position:relative;z-index:0}
.kin.puls .kw.em{color:#120d06;padding:0 .12em}
.kin.puls .kw.em::before{content:'';position:absolute;inset:.04em 0 .02em;background:linear-gradient(90deg,#ffcf7a,#ffe9b8);z-index:-1;transform:scaleX(var(--hl,0));transform-origin:left;transition:transform .45s cubic-bezier(.2,.8,.2,1)}
/* cinema */
.kin.cinema .ks{gap:.02em;font-family:Inter,sans-serif;font-weight:600;letter-spacing:-.025em;line-height:1.08;text-shadow:0 .04em .5em rgba(0,0,0,.45)}
.kin.cinema .kw.em{color:#ffe3ad}
/* ecou */
.kin.ecou .ks{gap:.1em;font-family:Montserrat,Inter,sans-serif;font-weight:600;letter-spacing:.01em;line-height:1.12;text-shadow:0 .05em .5em rgba(0,0,0,.6)}
.kin.ecou .kw.em{color:#ffd896}
.kin .kbig{position:absolute;left:50%;top:50%;white-space:nowrap;font-family:Montserrat,Inter,sans-serif;font-weight:900;text-transform:uppercase;
  font-size:4.2em;letter-spacing:.02em;color:transparent;-webkit-text-stroke:.018em rgba(255,214,150,.55);opacity:0}
/* lumina */
.kin.lumina .ks{gap:.26em;font-family:Montserrat,Inter,sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.24em;line-height:1.1;text-shadow:0 0 .6em rgba(255,210,150,.3)}
.kin.lumina .kl{position:relative;white-space:nowrap;text-wrap:nowrap}   /* one song line = one line on screen (smaller letters, never broken) */
.kin.lumina .kw.em{font-weight:800;color:#ffe5b0}
.kin .kray{position:absolute;left:-6%;right:-6%;top:50%;height:.05em;margin-top:-.025em;background:linear-gradient(90deg,transparent,#ffd99a 30%,#fff 50%,#ffd99a 70%,transparent);
  box-shadow:0 0 .4em #ffcf80;transform:scaleX(0);opacity:0}
/* crep: a poster — tall narrow letters, every line as wide as the screen, grainy print, a second colour slightly off register */
.kin.crep .ks{gap:0;font-family:'Bebas Neue',Oswald,Montserrat,sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:.01em;line-height:.9;color:#f4efe6;
  filter:url(#kin-rough) drop-shadow(0 .03em .2em rgba(0,0,0,.6))}
.kin.crep .kw{text-shadow:.045em .035em 0 rgba(232,176,92,.8);padding:.22em .02em .14em;margin:-.22em -.02em -.14em}   /* the grain mask covers Î Â above and Ș Ț below */
.kin.crep .kw{-webkit-mask-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='f'><feTurbulence type='fractalNoise' baseFrequency='.6' numOctaves='3' seed='7'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 -1.5 0 0 0 1.62'/></filter><rect width='100%' height='100%' filter='url(%23f)'/></svg>");mask-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='f'><feTurbulence type='fractalNoise' baseFrequency='.6' numOctaves='3' seed='7'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 -1.5 0 0 0 1.62'/></filter><rect width='100%' height='100%' filter='url(%23f)'/></svg>");-webkit-mask-size:5em;mask-size:5em}   /* fine print grain */
.kin.crep .kw.em{color:#f1c777;text-shadow:.045em .035em 0 rgba(255,244,225,.5)}
/* hartie: the letters themselves are crumpled paper (creponat), over the song's own background; no white sheet */
.kin .kpaper{position:absolute;inset:0;background:#e9e4da url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='1920' height='1080'><filter id='p' x='0' y='0' width='100%' height='100%'><feTurbulence type='turbulence' baseFrequency='.0022 .0034' numOctaves='6' seed='11'/><feDiffuseLighting lighting-color='%23f4efe6' surfaceScale='11'><feDistantLight azimuth='225' elevation='34'/></feDiffuseLighting></filter><rect width='100%' height='100%' filter='url(%23p)'/></svg>") center/cover no-repeat;opacity:0}
.kin.hartie .ks{gap:0;font-family:Montserrat,Inter,sans-serif;font-weight:900;text-transform:uppercase;letter-spacing:-.015em;line-height:1;color:#f3eee4;filter:url(#kin-rough) drop-shadow(0 .035em .05em rgba(0,0,0,.55)) drop-shadow(0 .06em .35em rgba(0,0,0,.45))}
.kin.hartie .kw{background:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='520' height='520'><filter id='p' x='0' y='0' width='100%' height='100%'><feTurbulence type='turbulence' baseFrequency='.009 .013' numOctaves='5' seed='11' stitchTiles='stitch'/><feDiffuseLighting lighting-color='%23ffffff' surfaceScale='7'><feDistantLight azimuth='235' elevation='38'/></feDiffuseLighting></filter><rect width='100%' height='100%' filter='url(%23p)'/></svg>") 0 0/9em auto;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}
.kin.hartie .kw{-webkit-mask-image:none;mask-image:none}
.kin.hartie .kw.em{background-color:#d6a23e;background-blend-mode:multiply}   /* 10 Dec 2026: gold paper (was brick red): the words of the pain stand out warm */
/* editorial: a quiet page — serif, cream and gold, air around it */
.kin.editorial .ks{gap:.16em;font-family:'Playfair Display',Lora,serif;font-weight:400;letter-spacing:.005em;line-height:1.18;color:#f2e9d8;text-shadow:0 .04em .5em rgba(0,0,0,.55)}
.kin.editorial .kw.em{font-style:italic}
.kin.editorial .kw.em{color:#e5c88f}
.kin .krule{display:block;width:2.6em;height:max(1px,.025em);background:#d8bc84;margin:.3em auto;transform:scaleX(0)}
/* 11 Dec 2026, concert styles with the elegant fonts (fonts/display): */
/* catedrala: Roman capitals, spaced, cream and gold, a fine rule under them */
.kin.catedrala .ks{gap:.22em;font-family:Cinzel,'Playfair Display',serif;font-weight:600;text-transform:uppercase;letter-spacing:.12em;line-height:1.12;color:#f3e6c8;text-shadow:0 0 .6em rgba(255,214,150,.22),0 .04em .4em rgba(0,0,0,.6)}
.kin.catedrala .kw.em{font-weight:800;color:#e2bd6e}
/* gratie: a fine book serif, the key words italic and gold */
.kin.gratie .ks{gap:.08em;font-family:'Cormorant Garamond','EB Garamond',serif;font-weight:500;letter-spacing:.01em;line-height:1.08;font-size:1.14em;color:#fbf3e4;text-shadow:0 .04em .45em rgba(0,0,0,.6)}
.kin.gratie .kw.em{font-style:italic;font-weight:600;color:#e9c98a;font-size:1.12em}
.kin.gratie .kw.sm{font-style:italic}
/* revista: high contrast serif, a big italic key word, tiny spaced capitals for the small words */
.kin.revista .ks{gap:.04em;font-family:'Bodoni Moda','Playfair Display',serif;font-weight:500;letter-spacing:-.01em;line-height:1.05;color:#fff;text-shadow:0 .04em .45em rgba(0,0,0,.55)}
.kin.revista .kl{overflow:hidden;padding:.06em .1em .14em}
.kin.revista .kw.em{font-style:italic;font-weight:700;color:#e7c27d;font-size:1.35em}
.kin.revista .kw.sm{font-family:'Tenor Sans',Montserrat,sans-serif;font-weight:400;text-transform:uppercase;font-size:.5em;letter-spacing:.26em;vertical-align:.45em;opacity:.9}
/* caligrafie: thin spaced capitals, the key word written by hand in gold */
.kin.caligrafie .ks{gap:.18em;font-family:'Tenor Sans',Montserrat,sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:.22em;line-height:1.25;font-size:.82em;color:#f6efe3;text-shadow:0 .04em .45em rgba(0,0,0,.6)}
.kin.caligrafie .kw.em{font-family:Allura,'Great Vibes',cursive;text-transform:none;letter-spacing:0;font-size:2.05em;line-height:.6;color:#ecc98a;padding:0 .08em;vertical-align:-.12em}
/* vitraliu (17 Dec 2026, „îmi place stilul scrisului”): white glowing Roman capitals; every second line written by hand, bigger, over the line above */
.kin.vitraliu .ks{gap:0;font-family:Cinzel,'Playfair Display',serif;font-weight:600;text-transform:uppercase;letter-spacing:.06em;line-height:1.05;color:#fff;text-shadow:0 0 .06em rgba(255,255,255,.9),0 0 .35em rgba(255,244,224,.55),0 0 1em rgba(255,226,180,.32),0 .04em .3em rgba(0,0,0,.55)}
.kin.vitraliu .kl:nth-of-type(even){font-family:'Great Vibes',Allura,cursive;text-transform:none;letter-spacing:0;font-weight:400;font-size:1.18em;line-height:.95;margin-top:-.1em;position:relative}
/* neon: thin tube letters that light up */
.kin.neon .ks{gap:.2em;font-family:'Josefin Sans',Montserrat,sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:.14em;line-height:1.15;color:#f4fbff;text-shadow:0 0 .06em #fff,0 0 .25em rgba(120,200,255,.9),0 0 .7em rgba(80,160,255,.55),0 0 1.4em rgba(80,140,255,.3)}
.kin.neon .kw.em{font-weight:600;color:#fff6e3;text-shadow:0 0 .06em #fff,0 0 .25em rgba(255,200,110,.95),0 0 .7em rgba(255,170,60,.6),0 0 1.4em rgba(255,150,40,.32)}
/* marker: heavy letters, the key word underlined by hand */
.kin.marker .ks{gap:.1em;font-family:Montserrat,Inter,sans-serif;font-weight:800;letter-spacing:-.01em;line-height:1.12;color:#fff;text-shadow:0 .04em .4em rgba(0,0,0,.55)}
.kin.marker .kw.em{font-weight:900;position:relative}
.kin .kscr{position:absolute;left:-6%;width:112%;bottom:-.2em;height:.36em;overflow:visible;pointer-events:none}
.kin .kscr path{fill:none;stroke:#f0b84a;stroke-width:.11em;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
/* colaj: a strip of torn paper, printed letters on it, the big word behind */
.kin.colaj .ks{gap:0;font-family:'Bebas Neue',Oswald,sans-serif;text-transform:uppercase;letter-spacing:.01em;line-height:.92;color:#121110;transform:translateY(-50%) rotate(-1.6deg)}
.kin .kstrip{position:absolute;left:-9%;right:-9%;top:-.2em;bottom:-.3em;z-index:-1;background:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' seed='4'/><feColorMatrix values='0 0 0 0 .55 0 0 0 0 .5 0 0 0 0 .44 0 0 0 .22 0'/></filter><rect width='100%' height='100%' fill='%23ebe5da'/><rect width='100%' height='100%' filter='url(%23g)'/></svg>");box-shadow:0 .1em .4em rgba(0,0,0,.5);transform-origin:left center}
.kin.colaj .kw.em{color:#8a1d14}
/* 🎄 colaj in the Christmas season (1 Dec – 7 Jan, 8 Dec 2026): the white strip becomes Christmas paper: warm cream
   with faint snowflakes, a thin red-and-gold ribbon along both torn edges and a sprig of holly on the left */
.kin.colaj.xmas .kstrip{background:
  linear-gradient(#a3171c,#a3171c) 0 .14em/100% .07em no-repeat,
  linear-gradient(#d4a64a,#d4a64a) 0 .24em/100% .03em no-repeat,
  linear-gradient(#a3171c,#a3171c) 0 calc(100% - .16em)/100% .07em no-repeat,
  linear-gradient(#d4a64a,#d4a64a) 0 calc(100% - .26em)/100% .03em no-repeat,
  url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><g fill='none' stroke='%23b9c3cc' stroke-width='1.4' stroke-linecap='round' opacity='.55'><g transform='translate(40 46)'><path d='M0-11V11M-9.5-5.5 9.5 5.5M-9.5 5.5 9.5-5.5M-3-8 0-5 3-8M-3 8 0 5 3 8'/></g><g transform='translate(128 120) scale(.7)'><path d='M0-11V11M-9.5-5.5 9.5 5.5M-9.5 5.5 9.5-5.5M-3-8 0-5 3-8M-3 8 0 5 3 8'/></g><g transform='translate(140 30) scale(.5)'><path d='M0-11V11M-9.5-5.5 9.5 5.5M-9.5 5.5 9.5-5.5'/></g><g transform='translate(60 150) scale(.55)'><path d='M0-11V11M-9.5-5.5 9.5 5.5M-9.5 5.5 9.5-5.5'/></g></g></svg>") 0 0/3.2em auto,
  url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' seed='4'/><feColorMatrix values='0 0 0 0 .55 0 0 0 0 .48 0 0 0 0 .4 0 0 0 .18 0'/></filter><rect width='100%' height='100%' fill='%23f4ecdd'/><rect width='100%' height='100%' filter='url(%23g)'/></svg>")}
.kin.colaj.xmas .kstrip::before{content:'';position:absolute;left:8%;top:-.6em;width:2.2em;height:1.6em;transform:rotate(-14deg);background:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 44'><path d='M30 26C22 14 10 12 2 16c6 2 7 7 4 10 6-1 9 3 9 8 5-5 11-6 15-8z' fill='%231f5a32'/><path d='M30 26c8-12 20-14 28-10-6 2-7 7-4 10-6-1-9 3-9 8-5-5-11-6-15-8z' fill='%23276b3c'/><path d='M30 26C22 14 10 12 2 16M30 26c8-12 20-14 28-10' stroke='%23153d22' stroke-width='1' fill='none'/><circle cx='26' cy='28' r='4.6' fill='%23c4161c'/><circle cx='34' cy='29' r='4.6' fill='%23d81f26'/><circle cx='30' cy='22' r='4.6' fill='%23b0141a'/><circle cx='28.5' cy='20.5' r='1.3' fill='%23ffb3b3' opacity='.8'/><circle cx='32.5' cy='27.5' r='1.3' fill='%23ffb3b3' opacity='.8'/></svg>") center/contain no-repeat;filter:drop-shadow(0 .03em .05em rgba(0,0,0,.4))}
.kin.colaj .kbig{top:38%;font-family:'Bebas Neue',Oswald,sans-serif;font-weight:400;font-size:5.4em;letter-spacing:.01em;-webkit-text-stroke:.012em rgba(255,255,255,.42)}
/* poster styles: every line as wide as the text area (short lines get bigger) */
.kin.crep .kl,.kin.hartie .kl,.kin.colaj .kl{white-space:nowrap;text-wrap:nowrap;width:max-content;max-width:none;margin:0 auto;padding-top:.06em}
/* 🟥 Pe catifea (9 Dec 2026): projected straight on the burgundy velvet. The pile swallows thin strokes, and the red cloth
   eats green and blue, so gold looks the same as white there: thick warm-white letters, the key word pure white, bigger
   and heavier (brightness, not colour), no shadows, grain, outlines or thin lines, and nothing light behind the words
   (the paper sheet, the giant outlined word). Colaj keeps its paper strip. */
.catifea .kin .ks{color:#fff3e0;text-shadow:none;filter:none}
.catifea .kin .kw{text-shadow:none;-webkit-mask-image:none;mask-image:none}
.catifea .kin .kw.em{color:#fff;font-weight:900;font-size:1.14em}
.catifea .kin.clasic .ks{font-weight:700;letter-spacing:.01em}
.catifea .kin.clasic .kw.sm,.catifea .kin.clasic .kw.em{font-family:inherit;font-style:normal;font-weight:800;text-shadow:none}
.catifea .kin.clasic .kw.sm{font-size:1em}
.catifea .kin.clasic .kw.em{font-weight:900;font-size:1.14em}
.catifea .kin.clasic .kw.sm{color:#ffe7c2}
.catifea .kin.cinema .ks,.catifea .kin.ecou .ks{font-weight:800}
.catifea .kin.lumina .ks{font-weight:800;letter-spacing:.16em}
.catifea .kin.lumina .kw.em{font-weight:900}
.catifea .kin .kray{height:.09em;margin-top:-.045em;box-shadow:none}
.catifea .kin.crep .kw.em{color:#fff}
.catifea .kin.hartie .ks{color:#fff3e0}
.catifea .kin.hartie .kw{background:none;color:#fff3e0;-webkit-text-fill-color:currentColor}
.catifea .kin.hartie .kw.em{color:#fff}
.catifea .kin.editorial .ks{font-weight:700;color:#fff1da}
.catifea .kin.editorial .kw.em{font-style:normal;font-weight:800}
.catifea .kin .krule{height:.07em}
.catifea .kin .kbig,.catifea .kin .kpaper{display:none}
.catifea .kin.colaj .ks{color:#121110}
.catifea .kin.colaj .kw.em{color:#8a1d14}
.catifea .kin.catedrala .ks,.catifea .kin.gratie .ks,.catifea .kin.revista .ks,.catifea .kin.caligrafie .ks{font-weight:700}
.catifea .kin.catedrala .kw.em,.catifea .kin.revista .kw.em{font-weight:800;font-size:1.14em}
.catifea .kin.gratie .kw.em{font-weight:700;font-style:italic;font-size:1.12em}
.catifea .kin.caligrafie .kw.em{font-weight:400;font-size:2em}
.catifea .kin.revista .kw.sm{font-weight:400;font-size:.5em}
.catifea .kin.neon .ks{font-weight:600;text-shadow:none} .catifea .kin.neon .kw.em{color:#ffd48a;text-shadow:none}
.catifea .kin .kscr path{stroke-width:.16em}
.catifea .kin.puls .kw.em{color:#120d06;font-size:1em}   /* dark letters cut out of the light bar: the velvet shows through */
`;
// Romanian: ş ţ written with a cedilla (old keyboards) become ș ț with a comma, the correct letters, which every font here has
// 🎄 1 December – 7 January: the Christmas look of the styles that have one (colaj)
export const xmasSeason = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 7);
export const ro = s => String(s).replace(/ş/g, 'ș').replace(/Ş/g, 'Ș').replace(/ţ/g, 'ț').replace(/Ţ/g, 'Ț');
export function styled(root) {
  if (!document.getElementById('kin-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'kin-css', textContent: css }));
  if (!document.getElementById('kin-svg')) document.body.insertAdjacentHTML('beforeend', '<svg id="kin-svg" width="0" height="0" style="position:absolute"><filter id="kin-rough"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.5"/></filter></svg>');
  const box = Object.assign(document.createElement('div'), { className: 'kin', lang: 'ro' }); root.append(box);   // lang=ro: correct capitals (î → Î)
  let cur = null, curStyle = '', curEntry = '', anims = [];
  const A = (el, kf, o) => { const a = el.animate(kf, { fill: 'both', ...o }); anims.push(a); return a; };
  function words(lines) {
    // *marked* words; without marks, one key word per slide (the first that matches), or none
    const marked = lines.some(l => /\*[^*]+\*/.test(l));
    let auto = !marked;
    return lines.map(l => {
      const out = []; let em = false;
      for (const raw of l.split(/\s+/).filter(Boolean)) {
        let w = raw, e = em;
        if (/^[„"“(]*\*/.test(w)) { e = true; em = true; w = w.replace('*', ''); }
        if (/\*[.,!?;:…"”)]*$/.test(w)) { em = false; w = w.replace(/\*([.,!?;:…"”)]*)$/, '$1'); }   // "*De ce*," closes too
        if (!w) continue;
        const bare = w.replace(/[^\p{L}-]/gu, '');
        if (auto && KEY.test(bare)) { e = true; auto = false; }
        out.push({ w, em: e, sm: !e && SMALL.test(bare) });
      }
      return out;
    });
  }
  function leave(el, style, entry) {
    if (!el) return;
    if (entry) { el.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(.08em)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => el.remove(), 320); return; }   // a chosen entry leaves whole
    const ws = [...el.querySelectorAll('.kw')], big = el.querySelector('.kbig');
    const done = () => el.remove();
    if (style === 'puls') ws.forEach((w, i) => w.animate([{ transform: 'none' }, { transform: 'translateY(-115%)' }], { duration: 220, delay: Math.min(i * 10, 60), easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' }));
    else if (style === 'cinema') el.animate([{ opacity: 1, filter: 'blur(0)', transform: 'translateY(-50%) scale(1.05)' }, { opacity: 0, filter: 'blur(.25em)', transform: 'translateY(-50%) scale(1.12)' }], { duration: 420, easing: 'ease-in', fill: 'forwards' });
    else if (style === 'lumina') el.querySelectorAll('.kl').forEach(l => l.animate([{ clipPath: 'inset(0 0 0 0)', opacity: 1 }, { clipPath: 'inset(50% 0 50% 0)', opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }));
    else ws.forEach((w, i) => w.animate([{ opacity: 1, filter: 'blur(0)', transform: 'none' }, { opacity: 0, filter: 'blur(.2em)', transform: 'translateY(-.3em)' }], { duration: 300, delay: Math.min(i * 8, 60), easing: 'ease-in', fill: 'forwards' }));
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, delay: 200, fill: 'forwards' });   // never two slides on top of each other
    setTimeout(done, 520);
  }
  function show(lines, o = {}) {
    const style = STYLES[o.style] ? o.style : 'clasic', beat = 60 / (o.bpm || 100) * 1000, entry = ENTRY[o.entry] && o.entry ? o.entry : '';
    anims = [];
    leave(cur, curStyle, curEntry); curEntry = entry;
    box.querySelectorAll('.kbig').forEach(b => { b.getAnimations().forEach(a => a.cancel()); b.animate([{ opacity: .9, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.25)' }], { duration: 500, fill: 'forwards' }); setTimeout(() => b.remove(), 520); });
    lines = (lines || []).map(l => ro(l).trim()).filter(Boolean);
    box.className = 'kin ' + style + (style === 'colaj' && xmasSeason() ? ' xmas' : ''); curStyle = style;
    // 📄 the crumpled cloth stays while the song stays in „Hârtie”; it goes when the style changes or the words go
    const paper = box.querySelector('.kpaper');
    // (2026-12-07: no white sheet any more — the owner wanted only the letters creponate, over the song's background)
    if (paper) { paper.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }); setTimeout(() => paper.remove(), 520); }
    if (!lines.length) { cur = null; return; }
    const el = Object.assign(document.createElement('div'), { className: o.one ? 'ks one' : 'ks' }); cur = el;   // ↔ o.one: „1 rând” (the operator's switch)
    lookText(el, o.look);                            // 🎨 the operator's font, weight, case, spacing, colour, shadow
    const W = words(lines); let n = 0; const all = [];
    for (const line of W) {
      const ln = Object.assign(document.createElement('div'), { className: 'kl' });
      for (const t of line) {
        const s = Object.assign(document.createElement('span'), { className: 'kw' + (t.em ? ' em' : '') + (t.sm ? ' sm' : '') });
        if (style === 'cinema') for (const ch of t.w) s.append(Object.assign(document.createElement('span'), { className: 'kc', textContent: ch }));
        else s.textContent = t.w;
        if (ln.childNodes.length) ln.append(' ');
        dress(s, n, style, o); ln.append(s); all.push({ s, t, i: n++ });
      }
      if (style === 'lumina') ln.append(Object.assign(document.createElement('i'), { className: 'kray' }));
      el.append(ln);
    }
    const emw = W.flat().filter(t => t.em).map(t => t.w.replace(/[.,!?;:]+$/, '')).join(' ');
    if ((style === 'ecou' || style === 'colaj') && emw && !o.look?.bigOff) box.append(Object.assign(document.createElement('div'), { className: 'kbig', textContent: emw }));
    const big = box.lastElementChild?.classList.contains('kbig') ? box.lastElementChild : null;
    if (big && o.look?.bigFont) big.style.fontFamily = fam(o.look.bigFont);
    if (style === 'marker') all.forEach(({ s, t }) => { if (!t.em) return;   // a hand-drawn stroke under the key word, a little different each word
      const k = s.textContent.length % 3, d = ['M2 7 C 22 3, 48 10, 70 6 S 96 4, 98 7', 'M2 6 C 30 9, 55 2, 98 6', 'M3 8 C 25 4, 60 9, 97 4'][k];
      s.insertAdjacentHTML('beforeend', `<svg class="kscr" viewBox="0 0 100 12" preserveAspectRatio="none"><path d="${d}"/></svg>`); });
    if (style === 'catedrala' && !o.look?.rulesOff) el.append(Object.assign(document.createElement('i'), { className: 'krule' }));
    if (style === 'editorial' && !o.look?.rulesOff) { el.prepend(Object.assign(document.createElement('i'), { className: 'krule' })); el.append(Object.assign(document.createElement('i'), { className: 'krule' })); }
    if (style === 'colaj') {                         // a torn edge: the same text tears the same way every time
      let h = 0; for (const c of lines.join('')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      const r = () => (h = (h * 1103515245 + 12345) >>> 0) / 4294967296, top = [], bot = [];
      for (let x = 0; x <= 100; x += 2.5) { top.push(`${x}% ${(r() * 7).toFixed(1)}%`); bot.unshift(`${x}% ${(93 + r() * 7).toFixed(1)}%`); }
      el.prepend(Object.assign(document.createElement('i'), { className: 'kstrip' })); el.firstElementChild.style.clipPath = `polygon(${top.concat(bot).join(',')})`;
    }
    box.append(el);
    if (big) el.before(big);
    // width without the moves (a line that lands from 130 % must not shrink the slide): crep lines by their own width
    const POSTER = style === 'crep' || style === 'hartie' || style === 'colaj', KL = () => [...el.querySelectorAll(':scope > .kl')];
    // (9 Dec 2026: el.scrollWidth is always the whole 90 % band, rounded up, so it always looked too wide and every
    //  non-poster style shrank to the 0.36 floor: the hall showed a third of the size chosen. Only a real overflow counts.)
    const wide = () => POSTER ? Math.max(...KL().map(c => c.offsetWidth)) : el.scrollWidth > el.clientWidth + 1 ? box.clientWidth : 0;
    const fitAll = () => { el.classList.add('kmeasure'); try { fitNow(); } finally { el.classList.remove('kmeasure'); } };
    // 11 Dec 2026: measured as the words stand at the end (.kmeasure stops every move for the measure): a line stretched or a
    // word zoomed in the middle of its entry is not counted, and a line too long still gets smaller letters
    const fitNow = () => {
      // 🪧 crep: every line as wide as the screen (short lines get bigger), like a poster
      if (POSTER) KL().forEach(ln => { ln.style.fontSize = '1em'; const w = ln.offsetWidth || 1;
        ln.style.fontSize = Math.min(4, Math.max(.8, el.clientWidth * .92 / w)).toFixed(3) + 'em'; });
      // too many words: smaller letters until it fits (88% of the height, 90% of the width)
      for (let f = 1; f > .12 && (el.scrollHeight > box.clientHeight * .88 || wide() > box.clientWidth * .9); f *= .95) el.style.fontSize = f.toFixed(3) + 'em';   // 13 Dec 2026: down to 12 % (was 35 %: a very long line, big letters or a small box were cut at the edges)
      if (big) { big.style.fontSize = ''; const out = () => big.scrollWidth > box.clientWidth * .94 || big.getBoundingClientRect().top < box.getBoundingClientRect().top - 2;
        for (let f = 4.2; f > 1.5 && out(); f -= .2) big.style.fontSize = f.toFixed(1) + 'em'; }   // and not above the screen (10 Dec 2026: Colaj cut its big word at the top)   // (10 Dec 2026: was 1.1 × the width: the big word ran off the edges)
    };
    fitAll();
    const cs = getComputedStyle(el), want = `${cs.fontStyle} ${cs.fontWeight} 1em ${cs.fontFamily}`;   // measured again once this style's font is in
    if (document.fonts && !document.fonts.check(want, lines.join(' '))) Promise.all([document.fonts.load(want, lines.join(' ')), document.fonts.ready]).then(() => { if (cur === el) { el.style.fontSize = ''; fitAll(); } }, () => {});
    const gap = style === 'lumina' ? 360 : 260;     // the old one leaves first, the new one starts right after: no waiting
    if (entry) return enterAs(entry, el, all, KL(), big, style, gap, beat);
    const step = { hartie: beat / 2, editorial: beat / 2.5, colaj: beat / 2, crep: beat / 2, clasic: beat / 3, catedrala: beat * .75, neon: beat, marker: beat / 3, gratie: beat / 2.5, revista: beat * .6, caligrafie: beat / 3, vitraliu: beat * .8, puls: beat / 6, cinema: beat / 4, ecou: beat / 4, lumina: beat / 3 }[style];
    if (style === 'clasic') all.forEach(({ s, i }) => A(s, [{ opacity: 0, filter: 'blur(.25em)', transform: 'translateY(.3em)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { duration: 700, delay: gap + i * step, easing: 'cubic-bezier(.2,.7,.2,1)' }));
    if (style === 'puls') all.forEach(({ s, t, i }) => { A(s, [{ transform: 'translateY(115%) rotate(4deg)' }, { transform: 'none' }], { duration: 520, delay: gap + i * step, easing: 'cubic-bezier(.16,1,.3,1)' });
      if (t.em) setTimeout(() => s.style.setProperty('--hl', 1), gap + i * step + 280); });
    // no pulse on every beat after the words are in: it tires the eyes (owner, 2026-12-07)
    if (style === 'cinema') { let c = 0; all.forEach(({ s, i }) => [...s.children].forEach(ch => A(ch, [{ opacity: 0, transform: 'translateY(.25em)', filter: 'blur(.12em)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 520, delay: gap + i * step * .55 + (c++) * 14, easing: 'cubic-bezier(.2,.7,.2,1)' })));
      A(el, [{ transform: 'translateY(-50%) scale(1)' }, { transform: 'translateY(-50%) scale(1.05)' }], { duration: 12000, delay: gap, easing: 'linear' }); }
    if (style === 'ecou') { all.forEach(({ s, i }) => A(s, [{ opacity: 0, transform: 'translateY(.5em)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: gap + i * step, easing: 'cubic-bezier(.2,.8,.2,1)' }));
      if (big) { A(big, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.92)' }, { opacity: .9, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 1400, delay: gap, easing: 'cubic-bezier(.2,.7,.2,1)' });
        A(big, [{ marginLeft: '-.4em' }, { marginLeft: '.4em' }], { duration: 14000, delay: gap, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }); } }
    if (style === 'crep') KL().forEach((ln, k) => A(ln, [{ opacity: 0, transform: 'scale(1.3) rotate(-1.5deg)', filter: 'blur(.06em)' }, { opacity: 1, transform: 'scale(.97)', filter: 'blur(0)', offset: .55 }, { opacity: 1, transform: 'none' }],
      { duration: 360, delay: gap + k * beat, easing: 'cubic-bezier(.3,0,.2,1)' }));   // each line lands like a stamp, one per beat
    if (style === 'hartie') KL().forEach((ln, k) => { const rot = k % 2 ? .5 : -.6;   // pressed onto the cloth, a little crooked
      A(ln, [{ opacity: 0, transform: `scale(1.12) rotate(${rot}deg)`, filter: 'blur(.05em)' }, { opacity: 1, transform: `scale(.985) rotate(${rot}deg)`, filter: 'blur(0)', offset: .6 }, { opacity: 1, transform: `rotate(${rot}deg)` }],
        { duration: 340, delay: gap + 200 + k * beat, easing: 'cubic-bezier(.3,0,.2,1)' }); });
    if (style === 'editorial') { el.querySelectorAll('.krule').forEach(r => A(r, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 900, delay: gap, easing: 'cubic-bezier(.2,.7,.2,1)' }));
      all.forEach(({ s, i }) => A(s, [{ opacity: 0, transform: 'translateY(.18em)', letterSpacing: '.06em' }, { opacity: 1, transform: 'none', letterSpacing: '.005em' }], { duration: 1000, delay: gap + 200 + i * step, easing: 'cubic-bezier(.2,.7,.2,1)' })); }
    if (style === 'colaj') { A(el.querySelector('.kstrip'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 420, delay: gap, easing: 'cubic-bezier(.7,0,.2,1)' });
      KL().forEach((ln, k) => A(ln, [{ opacity: 0, transform: 'translateX(-.4em)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: gap + 260 + k * step, easing: 'cubic-bezier(.2,.8,.2,1)' }));
      if (big) { A(big, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.1)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 900, delay: gap, easing: 'cubic-bezier(.2,.7,.2,1)' });
        A(big, [{ marginLeft: '-.3em' }, { marginLeft: '.3em' }], { duration: 16000, delay: gap, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }); } }
    const E = 'cubic-bezier(.2,.7,.2,1)';
    if (style === 'catedrala') { el.querySelectorAll('.krule').forEach(r => A(r, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 1200, delay: gap + 300, easing: E }));
      KL().forEach((ln, k) => A(ln, [{ opacity: 0, transform: 'translateY(.35em) scaleX(1.12)', filter: 'blur(.14em)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 1400, delay: gap + k * step, easing: E })); }
    if (style === 'vitraliu') KL().forEach((ln, k) => A(ln, [{ opacity: 0, filter: 'blur(.14em)', transform: 'scale(1.035)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { duration: 1250, delay: gap + k * step, easing: E }));   // each line lights up out of the haze
    if (style === 'gratie') all.forEach(({ s, i }) => A(s, [{ opacity: 0, transform: 'translateY(.22em)', filter: 'blur(.18em)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 1100, delay: gap + i * step, easing: E }));
    if (style === 'revista') KL().forEach((ln, k) => [...ln.querySelectorAll('.kw')].forEach(s => A(s, [{ transform: 'translateY(110%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 760, delay: gap + k * step, easing: 'cubic-bezier(.16,1,.3,1)' })));
    if (style === 'caligrafie') all.forEach(({ s, t, i }) => t.em
      ? A(s, [{ clipPath: 'inset(-40% 100% -40% 0)', opacity: 1 }, { clipPath: 'inset(-40% -10% -40% 0)', opacity: 1 }], { duration: 1300, delay: gap + 450 + i * step, easing: 'cubic-bezier(.45,.05,.3,1)' })
      : A(s, [{ opacity: 0, filter: 'blur(.1em)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 900, delay: gap + i * step, easing: E }));
    if (style === 'neon') KL().forEach((ln, k) => A(ln, [{ opacity: 0 }, { opacity: .85, offset: .1 }, { opacity: .1, offset: .18 }, { opacity: 1, offset: .3 }, { opacity: .35, offset: .38 }, { opacity: 1, offset: .5 }, { opacity: 1 }], { duration: 900, delay: gap + k * step, easing: 'steps(1,end)' }));
    if (style === 'marker') el.querySelectorAll('.kscr').forEach((p, j) => A(p, [{ clipPath: 'inset(-50% 100% -50% 0)' }, { clipPath: 'inset(-50% -2% -50% 0)' }], { duration: 650, delay: gap + (all.length * step) * .7 + j * 200, easing: 'cubic-bezier(.6,0,.2,1)' }));
    if (style === 'marker') all.forEach(({ s, i }) => A(s, [{ opacity: 0, transform: 'translateY(.35em)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: gap + i * step, easing: 'cubic-bezier(.16,1,.3,1)' }));
    if (style === 'lumina') [...el.children].forEach((ln, k) => { const d = gap + k * beat * .75, ray = ln.querySelector('.kray');
      A(ray, [{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 1, offset: .45 }, { transform: 'scaleX(1.05)', opacity: 0 }], { duration: 900, delay: d, easing: 'cubic-bezier(.2,.7,.2,1)' });
      A(ln, [{ clipPath: 'inset(50% 0 50% 0)', filter: 'brightness(2.2)' }, { clipPath: 'inset(0 0 0 0)', filter: 'brightness(1)' }], { duration: 700, delay: d + 250, easing: 'cubic-bezier(.2,.7,.2,1)' }); });
  }
  // ✨ the operator's entry: all the lines are on the screen together (no line is built word by word from the left);
  // they appear by fading, all at once, from the middle out, from the edges in, or one whole line after the other.
  // The decor of the style (the rules, the paper strip, the big word, the slow zoom) comes with them, softly.
  function enterAs(entry, el, all, lines, big, style, gap, beat) {
    const dur = Math.min(1600, Math.max(380, beat * 1.15)), spread = Math.min(1800, Math.max(300, beat * 1.3)), ease = 'cubic-bezier(.2,.7,.2,1)';
    const fade = (x, delay, d = dur) => A(x, [{ opacity: 0, filter: 'blur(.12em)' }, { opacity: 1, filter: 'blur(0)' }], { duration: d, delay, easing: ease });
    if (entry === 'tot') fade(el, gap);
    else if (entry === 'rand') lines.forEach((ln, k) => fade(ln, gap + k * beat * .75));
    else if (entry === 'centru' || entry === 'margini') {
      // 📖 10 Dec 2026 („primul cuvânt să apară primul”): the light opens each whole line from its middle (or closes in from
      // its edges), line after line, quickly: every word of a line is there together, so it reads from its first word
      const d = Math.min(700, Math.max(320, beat * .6));
      lines.forEach((ln, k) => A(ln, entry === 'centru' ? [{ clipPath: 'inset(-60% 50% -60% 50%)', opacity: .2 }, { clipPath: 'inset(-60% -8% -60% -8%)', opacity: 1 }]   // negative: Î above, Ș below and the halo stay whole
        : [{ opacity: 0, filter: 'blur(.15em)' }, { opacity: 1, filter: 'blur(0)' }], { duration: d, delay: gap + k * d * .55, easing: ease }));
    }
    else if (entry === 'masca') lines.forEach((ln, k) => { Object.assign(ln.style, { overflow: 'hidden', paddingBlock: '.16em', marginBlock: '-.16em' });   // room for Î above and Ș below
      [...ln.querySelectorAll('.kw')].forEach((s, j) => A(s, [{ transform: 'translateY(120%)' }, { transform: 'none' }], { duration: Math.min(900, dur), delay: gap + k * beat * .5 + j * 45, easing: 'cubic-bezier(.16,1,.3,1)' })); })
    else if (entry === 'intindere') lines.forEach((ln, k) => A(ln, [{ opacity: 0, transform: 'scaleX(2.2) scaleY(.35)', filter: 'blur(.08em)' }, { opacity: 1, transform: 'scaleX(.96) scaleY(1.05)', filter: 'blur(0)', offset: .7 }, { opacity: 1, transform: 'none' }],
      { duration: Math.min(1000, dur), delay: gap + k * beat * .6, easing: 'cubic-bezier(.2,.8,.2,1)' }))
    else if (entry === 'elastic') all.forEach(({ s }, k) => A(s, [{ opacity: 0, transform: 'translateY(.5em) scale(.6)' }, { opacity: 1, transform: 'translateY(-.08em) scale(1.08)', offset: .55 }, { transform: 'translateY(.02em) scale(.98)', offset: .8 }, { opacity: 1, transform: 'none' }],
      { duration: 700, delay: gap + k * Math.min(110, beat / 4), easing: 'ease-out' }))
    else if (entry === 'cascada') all.forEach(({ s }, k) => A(s, [{ opacity: 0, transform: 'translateY(-.9em) rotate(-4deg)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: gap + k * Math.min(90, beat / 5), easing: 'cubic-bezier(.2,.9,.25,1.15)' }))
    else if (entry === 'fum') all.forEach(({ s }, k) => { const r = ((k * 7919) % 97) / 97;   // each word gathers out of the haze, in a scattered order
      A(s, [{ opacity: 0, filter: 'blur(.45em)', transform: 'scale(1.25)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { duration: Math.max(900, dur), delay: gap + r * spread * .8, easing: ease }); })
    else {                                           // by the distance of each word from the middle of the words
      const rs = all.map(({ s }) => s.getBoundingClientRect());   // the middle of the words themselves, mostly across (the lines are short in height)
      const L = Math.min(...rs.map(b => b.left)), R = Math.max(...rs.map(b => b.right)), T = Math.min(...rs.map(b => b.top)), B = Math.max(...rs.map(b => b.bottom));
      const cx = (L + R) / 2, cy = (T + B) / 2, hw = (R - L) / 2 || 1;
      const dist = rs.map(b => Math.hypot(b.left + b.width / 2 - cx, (b.top + b.height / 2 - cy) * .35) / hw);
      const lo = Math.min(...dist), span = Math.max(.001, Math.max(...dist) - lo);
      all.forEach(({ s }, k) => { const t = (dist[k] - lo) / span; fade(s, gap + (entry === 'centru' ? t : 1 - t) * spread); });
    }
    if (style === 'puls') setTimeout(() => all.forEach(({ s, t }) => t.em && s.style.setProperty('--hl', 1)), gap + dur);
    if (style === 'marker') el.querySelectorAll('.kscr').forEach(p => A(p, [{ clipPath: 'inset(-50% 100% -50% 0)' }, { clipPath: 'inset(-50% -2% -50% 0)' }], { duration: 650, delay: gap + dur * .8, easing: 'cubic-bezier(.6,0,.2,1)' }));
    if (style === 'editorial' || style === 'catedrala') el.querySelectorAll('.krule').forEach(x => A(x, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 900, delay: gap, easing: ease }));
    if (style === 'colaj') A(el.querySelector('.kstrip'), [{ opacity: 0 }, { opacity: 1 }], { duration: dur, delay: gap, easing: ease });
    if (style === 'lumina') el.querySelectorAll('.kray').forEach(x => x.style.display = 'none');
    if (style === 'cinema') A(el, [{ transform: 'translateY(-50%) scale(1)' }, { transform: 'translateY(-50%) scale(1.05)' }], { duration: 12000, delay: gap, easing: 'linear', composite: 'replace' });
    if (big) A(big, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.96)' }, { opacity: style === 'ecou' ? .9 : 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 1400, delay: gap, easing: ease });
  }
  // 🖼 the last frame at once (the slide thumbnails): every move jumps to its end; endless drifts stay where they start
  const finish = () => anims.forEach(a => { try { if (a.effect?.getTiming().iterations !== Infinity) a.finish(); } catch {} });
  return { show, finish, clear: () => show([]) };
}
/** 🖼 A still of a concert style, as the hall shows it when the words are in (for the slide thumbnails). */
/** ✏️ 10 Dec 2026, the words as the operator chose them (slide editor → Cuvinte): o.words[i] = { em: 1 | 0, c: '#hex', s: size,
 *  fx: 'glow' | 'line' | 'stroke' } for the i-th word of the slide; o.emColor / o.emSize for every stressed word. */
export function dress(s, i, style, o = {}) {
  const w = o.words?.[i] || o.words?.[String(i)];
  if (w?.em === 1) s.classList.add('em'); else if (w?.em === 0) s.classList.remove('em', 'sm');
  if (o.smPlain) s.classList.remove('sm');          // the small words (de, cu, în…) in the font of the text, not the accent one
  const L = o.look || {};
  if (s.classList.contains('sm')) {                 // 🎨 the small words, as the operator wants them
    if (L.smFont) s.style.fontFamily = fam(L.smFont); if (L.smColor) { s.style.color = L.smColor; s.style.webkitTextFillColor = L.smColor; }
    if (L.smItalic === false || L.smFont === 'text') s.style.fontStyle = 'normal'; else if (L.smItalic) s.style.fontStyle = 'italic';
  }
  if (L.kFont && !s.classList.contains('sm') && !s.classList.contains('em')) s.style.fontFamily = fam(L.kFont);   // a style that puts its font on the words, not on the text
  const em = s.classList.contains('em'), col = w?.c || (em ? o.emColor : ''), size = +(w?.s || (em ? o.emSize : 0)), font = w?.f || (em ? o.emFont : '');
  if (font === 'text') Object.assign(s.style, { fontFamily: 'inherit', fontStyle: 'normal' });   // „ca restul textului”: no other font for this word
  else if (font) s.style.fontFamily = `"${font}", sans-serif`;
  if (em && o.look?.emWeight) s.style.fontWeight = o.look.emWeight; if (em && o.look?.emItalic !== undefined) s.style.fontStyle = o.look.emItalic ? 'italic' : 'normal';
  if (w?.b === 1) s.style.fontWeight = '800'; if (w?.i === 1) s.style.fontStyle = 'italic';
  if (col) { if (style === 'hartie') s.style.backgroundColor = col; else { s.style.color = col; s.style.webkitTextFillColor = col; } }
  if (size > 0) s.style.fontSize = Math.min(2.5, Math.max(.4, size)) + 'em';
  const glow = col || '#ffd56b';
  if (w?.fx === 'glow') s.style.setProperty('text-shadow', `0 0 .22em ${glow}, 0 0 .6em ${glow}, 0 .04em .1em rgba(0,0,0,.8)`, 'important');
  if (w?.fx === 'line') Object.assign(s.style, { textDecorationLine: 'underline', textDecorationThickness: '.08em', textUnderlineOffset: '.14em', textDecorationColor: glow });
  if (w?.fx === 'stroke') s.style.webkitTextStroke = '.035em ' + glow;
}
export function still(root, lines, o = {}) { const k = styled(root); k.show(lines, o); k.finish(); return k; }
