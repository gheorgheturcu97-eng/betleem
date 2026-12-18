// 💠 Chromatic Liquid Glass (18 Dec 2026): the colours of a moment's edge, read from the real light scenes, and the settings
// (per computer). Used with /cue-glass.css by any page that lists moments. It only reads the scenes: the lights engine is not touched.

const KEY = 'rv.cueGlass';
const DEF = { on: false,   // off by default since 18 Dec 2026 (the owner: no glass); Setări can still turn it on
  edge: 100, inner: 100, spec: true };
const hex = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c.toLowerCase() : '');
const clamp = v => Math.max(0, Math.min(100, Math.round(Number(v)) || 0));

export function cgSettings() {
  try { const s = { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; return { on: !!s.on, spec: !!s.spec, edge: clamp(s.edge), inner: clamp(s.inner) }; }
  catch { return { ...DEF }; }
}
export function cgApply(s = cgSettings(), root = document.documentElement) {
  root.classList.toggle('cg-off', !s.on); root.classList.toggle('cg-nospec', !s.spec);
  root.style.setProperty('--cg-edge', String(s.edge / 100)); root.style.setProperty('--cg-inner', String(s.inner / 100));
}
export function cgSave(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} cgApply(s); }

/** One scene → { dark } (Blackout, everything off) or { cols: [main colour, the other colours its lights take] } */
export function scenePalette(z) {
  if (!z) return null;
  const lit = (z.items || []).filter(i => (i.intensity ?? 1) > 0.02);
  if (/^(stins|blackout|întuneric)/i.test(z.name || '') || hex(z.color) === '#000000' || ((z.items || []).length && !lit.length)) return { dark: true };
  const cols = [...new Set([hex(z.color), ...lit.map(i => hex(i.color))].filter(c => c && c !== '#000000'))];
  return cols.length ? { cols } : null;
}
/** The moment's scenes, the one that starts it first → { cls, style } for its element ('' when the glass is off) */
export function cgAttrs(palettes, s = cgSettings()) {
  if (!s.on) return { cls: '', style: '' };
  const P = palettes.filter(Boolean);
  if (!P.length) return { cls: 'cue-glass cg-plain', style: '' };
  if (P[0].dark) return { cls: 'cue-glass cg-dark', style: '' };
  const cols = [...new Set(P.flatMap(p => p.cols || []))], a = cols[0], b = cols[1] || a;
  return { cls: 'cue-glass', style: `--light-primary:${a};--light-secondary:${b}` };
}
