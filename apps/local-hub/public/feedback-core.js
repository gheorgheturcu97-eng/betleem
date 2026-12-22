// 💬 Feedback după program (22 dec. 2026): the pure part (no page, no network), tested in test/feedback.test.js.
// A leader opens a round for a service that has passed; people of the team answer without a name (a note 1–5 and one free line per
// theme, then three open questions); the leaders see the result only from MIN answers on, so nobody can be guessed.
// The answers never sit in the church's plan (everybody reads the plan): the church computer keeps them in their own file.

export const MIN = 3;                                            // the result shows from this many answers on
export const THEMES = [
  ['pregatire', 'Pregătire', 'Am avut destul timp și am știut ce am de făcut?'],
  ['comunicare', 'Comunicare', 'Am aflat la timp ce se schimbă?'],
  ['structura', 'Structură și desfășurare', 'Au curs bine ordinea, durata și trecerile?'],
  ['tehnic', 'Tehnic', 'Sunetul, proiecția și luminile au ajutat sau au încurcat?'],
  ['ospitalitate', 'Ospitalitate', 'Oamenii au fost primiți bine?'],
  ['atmosfera', 'Atmosferă', 'Cum s-a simțit în sală?'],
  ['evanghelie', 'Evanghelie', 'A fost mesajul limpede pentru un om nou?'],
  ['oameni', 'Oamenii', 'A fost prea mult pentru mine sau pentru cineva din echipă?'],
];
export const LEADER_THEMES = [
  ['buget', 'Buget', 'Am știut din timp cât costă și ne-am încadrat?'],
  ['decizii', 'Decizii', 'Deciziile importante au fost luate la timp?'],
];
export const OPEN = [['keep', 'Ce păstrăm?'], ['change', 'Ce schimbăm?'], ['stop', 'Ce nu mai facem?']];
export const SCALE = ['', 'Slab', 'Sub așteptări', 'În regulă', 'Bine', 'Foarte bine'];

const ALL = [...THEMES, ...LEADER_THEMES], str = (v, n) => String(v ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, n);
const day = iso => String(iso || '').slice(0, 10);

/** is the round still taking answers? */
export const isOpen = (r, now = new Date()) => !!r && !r.closed && new Date(now).toISOString() <= r.until;

/** A new round for a service. `list` = the rounds so far. Returns the round, or a sentence saying why not. */
export function openRound(list, service, { days = 7, id = '', key = '' } = {}, now = new Date()) {
  if (!service?.id) return 'Alege programul';
  if (list.some(r => r.service === service.id && isOpen(r, now))) return 'Feedbackul pentru acest program e deja deschis.';
  if (list.length >= 300) return 'Prea multe runde de feedback: șterge din cele vechi.';
  if (!/^[\w-]{8,64}$/.test(id) || !/^[\w-]{16,64}$/.test(key)) return 'Rundă fără cheie';
  const d = Math.max(1, Math.min(30, Math.round(Number(days)) || 7)), t = new Date(now), until = new Date(t.getTime() + d * 86400000);
  return { id, key, service: service.id, title: str(service.title, 120) || 'Program', date: day(service.date), opened: t.toISOString(), until: until.toISOString(), answers: [] };
}

/** One answer, cleaned: notes 1–5 on the themes it may answer, a free line per theme, the three open questions. No name, ever. */
export function cleanAnswer(a = {}) {
  const leader = a.role === 'lider', themes = leader ? ALL : THEMES, notes = {}, why = {};
  for (const [id] of themes) {
    const n = Math.round(Number(a.notes?.[id])); if (n >= 1 && n <= 5) notes[id] = n;
    const w = str(a.why?.[id], 600); if (w) why[id] = w;
  }
  const c = { role: leader ? 'lider' : 'echipa', notes, why };
  for (const [k] of OPEN) { const t = str(a[k], 1500); if (t) c[k] = t; }
  if (!Object.keys(notes).length && !Object.keys(why).length && !OPEN.some(([k]) => c[k])) return 'Răspunsul e gol: dă măcar o notă sau scrie un rând.';
  return c;
}

/** Puts an answer in the round. `d` = the mark of the device it came from (already hashed by the server): the same device writes
 *  over its own answer, so one person has one answer and may change it until the round closes. */
export function putAnswer(round, d, a, now = new Date()) {
  if (!round) return 'Runda nu există';
  if (!isOpen(round, now)) return 'Feedbackul pentru acest program s-a închis.';
  if (!/^[\w-]{16,64}$/.test(d || '')) return 'Răspuns fără semn';
  const c = cleanAnswer(a); if (typeof c === 'string') return c;
  const i = round.answers.findIndex(x => x.d === d);
  if (i < 0 && round.answers.length >= 500) return 'Prea multe răspunsuri';
  const rec = { d, ...c }; if (i >= 0) round.answers[i] = rec; else round.answers.push(rec);
  return null;
}
/** the answer a device gave before (so it can be changed), without its mark */
export const mineOf = (round, d) => { const a = round?.answers.find(x => x.d === d); if (!a) return null; const { d: _, ...rest } = a; return rest; };

/** What the one who answers needs: the questions, never the answers. */
export function formOf(round, now = new Date()) {
  return { id: round.id, title: round.title, date: round.date, until: round.until, open: isOpen(round, now), min: MIN, themes: THEMES, leaderThemes: LEADER_THEMES, questions: OPEN, scale: SCALE };
}

/** What the leaders see. Under MIN answers: only how many answered. From MIN on: the average per theme (a theme with fewer than
 *  MIN notes shows none), the two weakest themes, and the free lines, sorted by text so their order says nothing about who wrote. */
export function summaryOf(round, now = new Date()) {
  const A = round.answers || [], enough = A.length >= MIN, sort = l => [...new Map(l.map(t => [t.toLowerCase(), t])).values()].sort((x, y) => x.localeCompare(y, 'ro'));   // the same line written twice shows once
  const base = { id: round.id, service: round.service, title: round.title, date: round.date, opened: round.opened, until: round.until, closed: round.closed || '', open: isOpen(round, now), count: A.length, enough, min: MIN, tasks: [...(round.tasks || [])] };   // tasks = the „ce schimbăm” lines already made tasks
  if (!enough) return { ...base, themes: [], lowest: [], keep: [], change: [], stop: [] };
  const themes = ALL.map(([id, name, q]) => { const N = A.map(a => a.notes?.[id]).filter(Boolean), ok = N.length >= MIN;
    return { id, name, q, n: N.length, avg: ok ? Math.round(N.reduce((s, x) => s + x, 0) / N.length * 10) / 10 : null, spread: ok ? [1, 2, 3, 4, 5].map(v => N.filter(x => x === v).length) : [],
      why: sort(A.map(a => a.why?.[id]).filter(Boolean)), leader: LEADER_THEMES.some(t => t[0] === id) }; }).filter(t => !t.leader || t.n || t.why.length);
  const lowest = themes.filter(t => t.avg != null).sort((a, b) => a.avg - b.avg).slice(0, 2).filter(t => t.avg < 4).map(t => t.id);
  return { ...base, themes, lowest, ...Object.fromEntries(OPEN.map(([k]) => [k, sort(A.map(a => a[k]).filter(Boolean))])) };
}

/** The numbers Reverb already has about a service, so nobody types them: the program as planned and the team. */
export function numbersOf(service) {
  if (!service) return null;
  const items = service.items || [], asg = Object.values(service.assignments || {}).filter(a => a?.volunteer);
  return { moments: items.length, songs: items.filter(i => i.kind === 'song').length, minutes: items.reduce((t, i) => t + (Number(i.minutes) || 0), 0),
    team: new Set(asg.map(a => a.volunteer)).size, confirmed: new Set(asg.filter(a => a.status === 'confirmed').map(a => a.volunteer)).size };
}

/** The services a leader may ask feedback for: the ones that have started, the newest first (not the ones still to come). */
export const pastOf = (services = [], now = new Date(), n = 12) => services.filter(s => s.date && !s.archived && new Date(s.date) <= new Date(now))
  .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, n).map(s => ({ id: s.id, title: s.title || 'Program', date: day(s.date) }));
