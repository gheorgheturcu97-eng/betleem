// 🎚 Atmosferă (28 Dec 2026): the background and the starting light of ONE moment of the program are saved together,
// or not at all. These are only the rules: the hub gives what it has now and nothing is changed here.
//
// The command a control page sends:
//   { type: 'itemAtmosphere', id, church, program, expect: { background, light }, set: { background?, light? }, req }
// id      = the moment's own id (never its place in the list: another operator may have moved it)
// church  = the church the page had open; program = the plan service the list belonged to ('' = none)
// expect  = what the page saw on the moment when its window opened (someone else's change in between = refused)
// set     = what to put: one of them or both; '' takes it off
//
// Refused, with nothing changed: the moment is on the screens (LIVE), it is gone, it changed in between, the church or
// the program is another one, the background is not in the library, the light scene does not exist.

const no = (code, error) => ({ ok: false, code, error });
const str = v => typeof v === 'string';

export function atmosphereCheck(m, { setlist = [], liveItem = -1, church = '', program = '', mediaOk = () => false, sceneOk = () => false } = {}) {
  const id = str(m?.id) ? m.id : '';
  const set = m?.set && typeof m.set === 'object' && !Array.isArray(m.set) ? m.set : null;
  const exp = m?.expect && typeof m.expect === 'object' ? m.expect : null;
  const keys = set ? Object.keys(set) : [];
  if (!id || !keys.length || keys.some(k => (k !== 'background' && k !== 'light') || !str(set[k]))) return no('bad', 'Nu am ce salva pe acest moment.');
  if (!exp || !str(exp.background) || !str(exp.light)) return no('bad', 'Nu știu de la ce reglaje ai pornit. Redeschide momentul.');
  if (String(m.church ?? '') !== String(church ?? '')) return no('church', 'Biserica deschisă s-a schimbat. Redeschide momentul.');
  if (String(m.program ?? '') !== String(program ?? '')) return no('program', 'Programul deschis s-a schimbat. Redeschide momentul.');
  const found = setlist.map((it, i) => (it && it.id === id ? i : -1)).filter(i => i >= 0);
  if (found.length !== 1) return no('gone', 'Momentul nu mai e în program. Redeschide fereastra.');
  const index = found[0], it = setlist[index];
  if (index === liveItem) return no('live', 'Momentul e LIVE. Alege alt moment sau așteaptă să treacă.');
  if ((it.background || '') !== exp.background || (it.light || '') !== exp.light) return no('changed', 'Reglajele momentului s-au schimbat între timp. Redeschide momentul.');
  const patch = {};
  if ('background' in set) { const v = set.background; if (v.length > 200 || (v && !mediaOk(v))) return no('media', 'Fundalul ales nu mai e în bibliotecă.'); patch.background = v; }
  if ('light' in set) { const v = set.light; if (v.length > 60 || (v && !sceneOk(v))) return no('scene', 'Scena de lumini aleasă nu mai există.'); patch.light = v; }
  if ((!('background' in patch) || patch.background === (it.background || '')) && (!('light' in patch) || patch.light === (it.light || ''))) return no('same', 'Momentul are deja aceste reglaje.');
  return { ok: true, index, patch };
}

/** Both at once, on the item itself (as `itemBackground` and `linkLight` keep them). */
export function atmosphereApply(it, patch) {
  if ('background' in patch) it.background = patch.background;
  if ('light' in patch) { if (patch.light) it.light = patch.light; else delete it.light; }
  return it;
}
