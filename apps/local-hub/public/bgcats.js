// 🗂 The categories of the backgrounds (18 Dec 2026, the owner: „așează-le ca lumea pe categorii … sunt prea multe subtitluri”).
// One row of categories, found from the file names (the same on every computer), and under a category that has them, its
// groups (one concert song, one presentation). A folder the operator made by hand stays a category of its own; the folders
// Reverb made by itself earlier (Crăciun, Premium, Motion, …) no longer decide: the name does.

const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const AUTO_FOLDERS = ['Crăciun', 'Premium', 'Motion', 'Diana – Să fie lumină', 'Lumina a coborât în lume'];
const SPECIAL = ['Anunțuri', 'Predici'];

/** The categories, in the order they show. `all: false` = not among „Toate” (pages of a presentation are not backgrounds). */
export const CATS = [
  { id: 'concert', name: 'Să fie lumină' },
  { id: 'lumina', name: 'Lumina a coborât în lume' },
  { id: 'viu', name: 'Fundaluri vii' },
  { id: 'video', name: 'Video' },
  { id: 'poze', name: 'Poze' },
  { id: 'anunturi', name: 'Anunțuri', all: false },
  { id: 'predici', name: 'Prezentări și predici', all: false },
];

/** Not a background at all: sound, a multitrack stem, a logo, a preset file. */
export function hiddenMedia(name) {
  return name === 'logo.png' || /^logo-/i.test(name) || /^trk-/i.test(name) || /\.(mp3|wav|m4a|ogg|aac|flac|aif|aiff|json|new)$/i.test(name);
}

const SONG_FIX = { 'venitsi sa ne-nchinam lui': 'Veniți să ne-nchinăm Lui', 'venitsi (varianta)': 'Veniți să ne-nchinăm Lui', 'veniti sa ne-nchinam lui': 'Veniți să ne-nchinăm Lui',
  'tu-mi esti lumina': 'Tu-mi ești Lumina', 'o cine este acest copil': 'O, cine este acest copil', 'peste pamant': 'Peste pământ', 'piesa in premiera': 'Piesa în premieră',
  's-a nascut mesia imparat': 'S-a născut Mesia Împărat', 'printul pacii': 'Prințul Păcii', 'slava pentru imparat': 'Slavă pentru Împărat' };
const nice = s => { s = String(s).trim().replace(/\s+4K$/i, '').replace(/\s+/g, ' '); s = SONG_FIX[fold(s)] || s; return s.charAt(0).toUpperCase() + s.slice(1); };
/** „pres-puterea-de-a-alege-diferit-mx0k133p-004.jpg” → „Puterea de a alege diferit” */
export function presentationOf(name) {
  let s = String(name).replace(/\.[^.]+$/, '').replace(/^pres-/i, '').replace(/-\d{3}$/, '').replace(/-m[a-z0-9]{6,8}$/i, '').replace(/-\d+$/, '');
  s = s.replace(/_-_/g, ' – ').replace(/_n\b/g, 'n').replace(/i_n\b/g, 'în').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s || /^(\d+|presentation|img \d+)$/i.test(s)) return 'Alte pagini';
  return nice(s);
}

/** { cat, sub } of one background: cat = a CATS id, or 'f:<folder>' for a folder made by hand. sub = its group ('' = none). */
export function bgCategory(name, folder = '') {
  const n = String(name), base = n.replace(/\.[^.]+$/, ''), f = String(folder || ''), root = f.split('/')[0];
  if (f === 'Predici') return { cat: 'predici', sub: 'Predici' };
  if (f === 'Anunțuri') return { cat: 'anunturi', sub: '' };
  if (f && !AUTO_FOLDERS.includes(root) && !SPECIAL.includes(root)) return { cat: 'f:' + f, sub: '' };
  let m;
  if ((m = /^SFL2? (\d+) \w+ - (.+)$/i.exec(base))) return { cat: 'concert', sub: nice(m[2]), ord: +m[1] };      // ord: the song's place in the concert
  if ((m = /^D\d+ .+? - (.+)$/i.exec(base)) || (m = /^Diana \d+ (.+?) - /i.exec(base))) return { cat: 'concert', sub: nice(m[1]) };
  if (/^sa fie lumina\b/i.test(fold(base)) || /^Concert-\d+-(?!invitatie)/i.test(base)) return { cat: 'concert', sub: 'Afiș și titlu', ord: 0 };
  if (/^Lumina \d+ /i.test(base)) return { cat: 'lumina', sub: '' };
  if (/^pres-/i.test(n)) return { cat: 'predici', sub: presentationOf(n) };
  if (/\.viu$/i.test(n)) return { cat: 'viu', sub: '' };
  if (/\.(mp4|webm|mov|m4v)$/i.test(n)) return { cat: 'video', sub: '' };
  if (/^(\d{1,2} [A-ZĂÂÎȘȚa-z]|fundal-)/.test(n)) return { cat: 'poze', sub: '' };
  if (/qr|invitati|afis|anunt|facebook|post|instagram|program/i.test(fold(base))) return { cat: 'anunturi', sub: '' };
  return { cat: 'poze', sub: '' };
}
