// 📁 Media folders: names with one level of subfolders ("Motion/Cathedral"), and sorting motion backgrounds into
// categories by the pack they come from ("Cathedral_03_4K.mp4" → "Motion/Cathedral"). Only files with no folder move:
// what a church already arranged stays where it is.

export const SPECIAL = ['Anunțuri', 'Predici'];          // always offered: pictures that are not backgrounds, only for a slide
const VIDEO = /\.(mp4|webm|mov|m4v)$/i;

// "  Motion /  Cathedral " → "Motion/Cathedral"; at most two levels, 40 letters each
export function cleanFolder(n) {
  return String(n || '').split('/').map(s => s.replace(/\s+/g, ' ').trim().slice(0, 40)).filter(Boolean).slice(0, 2).join('/');
}

// the pack a film comes from: its name without the number, the size and the copy marks
export function motionPack(file) {
  let s = String(file).replace(/\.[^.]+$/, '');
  s = s.replace(/[\s_-]*\(\d+\)$/, '');                                        // "design (3)"
  s = s.replace(/[\s_-]*(4k|uhd|hd|fhd|sd|1080p?|720p?|2160p?)\b.*$/i, '');     // "_4K", " - HD 1080…"
  s = s.replace(/[\s_-]*(medium|large|small)$/i, '');
  s = s.replace(/[\s_-]+\d+([\s_-].*)?$/, '');                                 // "_01", "-01-prolog-intuneric", " 2"
  s = s.replace(/[\s_-]+$/, '');
  s = s.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();   // "RiverInWinter" → "River In Winter"
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

// films with no folder → "Motion/<pack>"; a pack with only one film goes to "Motion/Altele"
export function sortMotion(files, folders = {}) {
  const loose = files.filter(f => VIDEO.test(f) && !folders[f] && !/^(\.|pres-|miscare-)/.test(f));
  const packs = {};
  for (const f of loose) (packs[motionPack(f) || 'Altele'] ||= []).push(f);
  const out = {};
  for (const [p, list] of Object.entries(packs)) for (const f of list) out[f] = cleanFolder('Motion/' + (list.length > 1 ? p : 'Altele'));
  return out;                                                                   // file → new folder (only the ones that move)
}

// rename a folder; its subfolders follow ("Motion" → "Filme" makes "Motion/Cathedral" → "Filme/Cathedral")
export function renameFolder(folders, from, to) {
  from = cleanFolder(from); to = cleanFolder(to);
  for (const [k, v] of Object.entries(folders)) {
    if (v === from) { if (to) folders[k] = to; else delete folders[k]; }
    else if (from && v.startsWith(from + '/')) { if (to) folders[k] = cleanFolder(to + v.slice(from.length)); else delete folders[k]; }
  }
  return folders;
}
