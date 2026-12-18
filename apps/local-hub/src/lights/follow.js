// 🤖 Lights that follow the program by themselves: a scene for a moment of the program (it.light) and a scene for a
// section of a song (song.lights[„Chorus”]). The same links the MIDI scenes use; a link holds a scene id, and only the
// engine that has that scene (DMX here, MIDI on the computer with the cable) answers it.
// A repeated section uses the same scene: „Chorus” every time; „Verse 2” without a link of its own takes the one of
// „Verse 1” (same name without the number).

const base = l => String(l || '').trim().toLowerCase().replace(/\s*\d+$/, '');

/** The scene linked to a section label: the exact label first, then any label with the same name (without its number). */
export function sectionScene(map, label) {
  if (!map || !label) return '';
  if (map[label]) return map[label];
  const b = base(label);
  for (const [k, v] of Object.entries(map)) if (v && base(k) === b) return v;
  return '';
}

/** What changes now. `mem` remembers where we were ({ key, item, skey }); `cue` is
 *  { id (moment id), slide, label (section on screen), light (moment's scene), lights (song's section map),
 *    slideLight (the scene put on this very slide) }. A scene on a slide comes first, when that slide comes.
 *  Returns the scene id to go to, or '' when nothing changes. */
export function followCue(mem, cue) {
  const key = cue.id + ':' + (cue.label || '');
  const skey = cue.slideLight ? cue.id + ':s' + cue.slide : '';
  if (skey && skey !== mem.skey) { mem.skey = skey; mem.key = key; mem.item = cue.id; return cue.slideLight; }
  const had = mem.skey; mem.skey = skey;
  // 18 Dec 2026 (the owner): a slide's own light is for that slide only — the next slide of the same section goes back to the section's
  if (had && !skey && cue.id === mem.item) { mem.key = key; const sec = sectionScene(cue.lights, cue.label); if (sec) return sec; }
  if (key === mem.key) return '';
  const newItem = cue.id !== mem.item;
  mem.key = key; mem.item = cue.id;
  if (!cue.id) return '';
  return sectionScene(cue.lights, cue.label) || (cue.slide === 0 || newItem ? cue.light || '' : '');
}
