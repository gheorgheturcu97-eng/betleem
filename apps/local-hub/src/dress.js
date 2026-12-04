// 🎨 „Îmbracă programul”: a background for every song of the program and another one, from the same set, on its
// choruses and bridges, so the picture lifts when the song lifts. Pure: it only says what to put where; the hub applies
// it. Nothing already chosen by hand is changed unless `overwrite`.
const VIDEO = /\.(mp4|webm|mov|m4v)$/i, PICTURE = /\.(jpe?g|png|webp)$/i;
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/** "Cathedral_03_4K.mp4" → "cathedral"; "miscare-apus.mp4" → "miscare"; "01 Noapte violet.jpg" → "poze" */
export function family(name) {
  const m = String(name).replace(/\.[^.]+$/, '').match(/^[^\d_\- ]{3,}/);
  return m ? m[0].toLowerCase() : 'poze';
}

/** The sets to choose from: motions first (only pictures when there are fewer than 4 motions); sets of 2+ files first. */
export function bgSets(media) {
  const ok = (media || []).filter(n => n && !/^\._|^trk-|^logo\./i.test(n));
  const vids = ok.filter(n => VIDEO.test(n)), use = vids.length >= 4 ? vids : [...vids, ...ok.filter(n => PICTURE.test(n))];
  const sets = new Map(); for (const n of use.sort()) { const f = family(n); sets.set(f, [...(sets.get(f) || []), n]); }
  const all = [...sets.values()], many = all.filter(s => s.length >= 2);
  return many.length >= 2 ? many : all;
}

/** 🎄 themes: which sets fit (by the name of the files). No set fits → all the sets, as without a theme. */
export const THEMES = { craciun: /snow|frozen|cathedral|radiant|arch|craciun|crăciun|christ|xmas|winter|iarn|zapad|stea|star|noel|advent/i };

const LIFT = /^(chorus|refren|cor\b|pre-?chorus)/i, BRIDGE = /^(bridge|punte|tag|ending|final)/i;

/**
 * items: [{ kind, title, labels: ['Verse 1', 'Chorus', …], background, slideBgs }]  →  [{ i, background?, slideBgs? }]
 * A song keeps one set (one look); the next song takes another set. The same title always gets the same pictures.
 */
export function dressProgram(items, media, { overwrite = false, theme = '' } = {}) {
  let sets = bgSets(media); const out = []; if (!sets.length) return out;
  if (THEMES[theme]) { const fit = sets.filter(x => THEMES[theme].test(x[0])); if (fit.length) sets = fit; }
  let last = -1;
  (items || []).forEach((it, i) => {
    if (it?.kind !== 'song') return;
    const h = hash(it.title || i); let k = h % sets.length; if (k === last && sets.length > 1) k = (k + 1) % sets.length; last = k;
    const set = sets[k], at = n => set[(h + n) % set.length], ch = {};
    if (overwrite || !it.background) ch.background = at(0);
    const base = ch.background || it.background, sb = { ...(overwrite ? {} : it.slideBgs || {}) }; let touched = false;
    for (const l of [...new Set(it.labels || [])]) {
      const key = 'l:' + l, want = LIFT.test(l) ? at(1) : BRIDGE.test(l) ? at(set.length >= 3 ? 2 : 1) : '';
      if (!want || want === base || (sb[key] && !overwrite)) continue;
      sb[key] = want; touched = true;
    }
    if (touched || (overwrite && it.slideBgs && Object.keys(it.slideBgs).length)) ch.slideBgs = sb;
    if (Object.keys(ch).length) out.push({ i, ...ch });
  });
  return out;
}
