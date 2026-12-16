// 🎚 A pack can hold both a whole mix („Instrumental + Guide + Click”) and the same song in separate stems. The mix has
// the instruments, so a key change transposes it, and the guide and click inside it get transposed too: the guide
// drifts and sounds metallic (16 Dec 2026, „O, cine este-acest Copil”). With separate stems the instruments are
// transposed and the guide and click stay clean, so the separate stems win and the mix stays muted.
// Shared by the hub (linking a tracks folder) and the control page (adding tracks, changing the key).
// the shown name is cut at 30 letters („04 O cine este - Instrumental ”), so the file counts too, without its trk-<song>-
// start (a title like „Trupul…” or „Ghidul…” must not decide)
const N = t => String(t?.name || '') + ' ' + String(t?.file || '').replace(/^(trk|stem)-.*?-(?=\d{1,2}[ _.-])/i, '');
const CUE = /(^|[^a-z])(guide|ghid\w*|cues?|click|clic|klick|metronom\w*|count ?in)([^a-z]|$)/i;
const WHOLE = /instrumental|full|mix|band|trup|original|master/i;
/** a mix that has the guide or the click in it besides the instruments */
export const guideMix = t => CUE.test(N(t)) && WHOLE.test(N(t));
/** a separate instrument stem: not the click, guide, a voice or a whole mix */
export const instrStem = t => !CUE.test(N(t)) && !WHOLE.test(N(t)) && !/vocal|voce|voice|bgv|lead|choir|cor([^a-z]|$)/i.test(N(t));
/** what comes in muted when the separate stems are put: a voice or the whole song („03 Original”), not to double it */
export const extraStem = t => !CUE.test(N(t)) && !instrStem(t);
/** the stems with every guide mix muted, when the same list also has separate instrument stems */
export function preferStems(stems) {
  const list = stems || [];
  if (!list.some(s => guideMix(s) && !s.muted) || !list.some(instrStem)) return { stems: list, muted: 0 };
  let muted = 0;
  const out = list.map(s => { if (guideMix(s) && !s.muted) { muted++; return { ...s, muted: true }; } return s; });
  return { stems: out, muted };
}
/** what a key change does to the guide: 'ok' (it stays clean), 'swap' (separate stems exist: offer them) or 'warn' */
export function pitchRisk(audible, alt = []) {
  if (!audible.some(guideMix) || audible.some(instrStem)) return 'ok';
  return alt.some(instrStem) ? 'swap' : 'warn';
}
