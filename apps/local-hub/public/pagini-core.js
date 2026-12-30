// 📄 Paginile de lucru ale liderilor: the pure part (no page, no network), tested in test/pagini.test.js.
// A page is a document of rows. A text row (notiță, subtitlu, idee, feedback) lives in the page. A row „sarcină / obiectiv /
// eveniment” only points to the church's own task, goal or leaders' meeting (plan.tasks / plan.goals / plan.meetings), so what is
// written here is the same thing „Planificare” shows: one task system, not two.

export const TYPES = { note: 'Notiță', head: 'Subtitlu', task: 'Sarcină', event: 'Eveniment', goal: 'Obiectiv', idea: 'Idee', feedback: 'Feedback' };
export const VIEWS = { all: 'Privire de ansamblu', event: 'Calendar', task: 'Sarcini', goal: 'Obiective', idea: 'Idei', feedback: 'Feedback', analysis: 'Analiză SWOT și SMART' };
export const REF = { task: 'tasks', goal: 'goals', event: 'meetings' };
export const TEMPLATES = {
  Retreat: ['Ce a mers bine?', 'Ce schimbăm?', 'Încotro mergem?', 'Ce decidem astăzi?', 'Evaluarea la 90 de zile'],
  'Ședință': ['Ordinea de zi', 'Decizii', 'Cine face și până când?'],
  Viziune: ['Unde suntem?', 'Unde vrem să ajungem?', 'Cum măsurăm progresul?'],
  'Program de duminică': ['Deschidere', 'Închinare', 'Mesaj', 'Anunțuri'],
};

const pad = n => String(n).padStart(2, '0');
export const isoDay = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const clock = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** the church's task / goal / meeting, as a row of a page. In the plan a task's person and a goal's owner are kept by id (as
 *  Planificare does); a row shows the name. `nm` turns the id into the name. */
const same = w => w;
export const taskRow = (t, nm = same) => ({ id: t.id, type: 'task', text: t.text || '', who: nm(t.who || ''), due: t.due || '', done: !!t.done, goal: t.goal || '', notes: t.notes || '', dept: t.dept || '' });
export const goalRow = (g, nm = same) => ({ id: g.id, type: 'goal', text: g.text || '', who: nm(g.owner || ''), due: g.due || '', value: Number(g.done) || 0, target: Number(g.target) || 0, unit: g.unit || '', notes: g.indicator || '', stages: Array.isArray(g.stages) ? [...g.stages] : [], dept: g.dept || '', ...(g.swot ? { swot: structuredClone(g.swot) } : {}) });
export const eventRow = m => { const d = new Date(m.date); return { id: m.id, type: 'event', text: m.title || '', who: m.who || '', due: isoDay(d), time: clock(d), place: m.place || '', notes: m.notes || '' }; };
const ROW = { task: taskRow, goal: goalRow, event: eventRow };

/** What the leaders see: the pages with their rows filled in, the tasks / goals / meetings no page holds („loose”), and what else
 *  is in the church's calendar (programs and work sessions), read only. */
export function modelOf(plan = {}) {
  const held = new Set(), names = new Map((plan.volunteers || []).map(v => [v.id, v.name])), nm = w => names.get(w) || w;
  const pages = (plan.pages || []).map(p => ({ id: p.id, title: p.title, tag: p.tag || '', items: (p.items || []).map(r => {
    if (!REF[r.type]) return { ...r, page: p.id };
    const x = (plan[REF[r.type]] || []).find(y => y.id === r.id); if (!x || held.has(r.id)) return null;
    held.add(r.id); return { ...ROW[r.type](x, nm), page: p.id, ...(r.source ? { source: r.source } : {}) };
  }).filter(Boolean) }));
  const loose = Object.keys(REF).flatMap(k => (plan[REF[k]] || []).filter(x => !held.has(x.id)).map(x => ({ ...ROW[k](x, nm), page: '' })));
  const extra = [
    ...(plan.services || []).filter(s => !s.archived && s.date).map(s => { const d = new Date(s.date); return { id: 'svc:' + s.id, type: 'service', text: s.title || 'Program', due: isoDay(d), time: clock(d), fixed: true }; }),
    ...(plan.sessions || []).filter(z => z.date).map(z => ({ id: 'ses:' + z.id, type: 'session', text: z.title || 'Sesiune de lucru', due: isoDay(new Date(z.date)), time: '', fixed: true })),
  ];
  return { pages, loose, extra };
}

/** The person typed in „Responsabil”, as the plan keeps him: the id of the one with that name ('' for nobody, null when the
 *  name is not in the church's list). Capitals and diacritics do not matter. */
export function whoId(plan, name) {
  const f = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(), n = f(name);
  if (!n) return '';
  const v = (plan?.volunteers || []).find(x => f(x.name) === n) || (plan?.volunteers || []).find(x => x.id === name);
  return v ? v.id : null;
}

/** every row of the model, pages first */
export const rowsOf = m => [...m.pages.flatMap(p => p.items), ...m.loose];

/** a page's rows, as the op „pageItems” wants them */
export const itemsFor = rows => rows.map(r => REF[r.type] ? { id: r.id, type: r.type, ...(r.source ? { source: r.source } : {}) }
  : { id: r.id, type: r.type, text: r.text || '', ...(r.bold ? { bold: true } : {}), ...(r.italic ? { italic: true } : {}), ...(r.under ? { under: true } : {}), ...(r.font ? { font: r.font } : {}), ...(r.size ? { size: r.size } : {}), ...(r.color ? { color: r.color } : {}), ...(r.who ? { who: r.who } : {}), ...(r.notes ? { notes: r.notes } : {}), ...(r.source ? { source: r.source } : {}) });

/** The op that saves a row's task / goal / meeting. `old` is the church's own record (or null for a new one): everything the page
 *  does not show (files, comments, code, period, department…) goes back exactly as it was. */
export function saveOp(type, old, row) {
  const has = k => row[k] !== undefined;
  if (type === 'task') return { op: 'saveTask', task: { ...(old || {}), id: row.id, ...(has('text') ? { text: row.text } : {}), ...(has('who') ? { who: row.who } : {}), ...(has('due') ? { due: row.due } : {}),
    ...(has('done') ? { done: !!row.done } : {}), ...(has('goal') ? { goal: row.goal } : {}), ...(has('notes') ? { notes: row.notes } : {}), ...(has('dept') ? { dept: row.dept } : {}) } };
  if (type === 'goal') return { op: 'saveGoal', goal: { ...(old || {}), id: row.id, ...(has('text') ? { text: row.text } : {}), ...(has('who') ? { owner: row.who } : {}), ...(has('due') ? { due: row.due } : {}),
    ...(has('value') ? { done: Number(row.value) || 0 } : {}), ...(has('target') ? { target: Number(row.target) || null } : {}), ...(has('unit') ? { unit: row.unit } : {}), ...(has('notes') ? { indicator: row.notes } : {}), ...(has('stages') ? { stages: row.stages } : {}), ...(has('dept') ? { dept: row.dept } : {}), ...(has('swot') ? { swot: row.swot } : {}) } };
  const was = old ? eventRow(old) : {}, due = row.due || was.due, time = row.time || was.time || '10:00';
  return { op: 'saveMeeting', meeting: { ...(old || {}), id: row.id, ...(has('text') ? { title: row.text } : {}), date: new Date(`${due}T${time}:00`).toISOString(),
    ...(has('who') ? { who: row.who } : {}), ...(has('place') ? { place: row.place } : {}), ...(has('notes') ? { notes: row.notes } : {}) } };
}
/** a task / goal / meeting written back exactly as it was (the way back after a delete or a change) */
export const rawOp = (type, record) => ({ op: { task: 'saveTask', goal: 'saveGoal', event: 'saveMeeting' }[type], [{ task: 'task', goal: 'goal', event: 'meeting' }[type]]: record });
export const deleteOp = (type, id) => ({ op: { task: 'deleteTask', goal: 'deleteGoal', event: 'deleteMeeting' }[type], id });

/** two models, compared by what they say (an empty field and a missing one are the same thing) */
export const canon = m => JSON.stringify(m, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, y]) => y !== '' && y !== false && y !== undefined && y !== null && y !== 0).sort(([a], [b]) => a < b ? -1 : 1)) : v);

/** tasks done out of all, and how many are late */
export function statsOf(rows, today) {
  const tasks = rows.filter(x => x.type === 'task'), done = tasks.filter(x => x.done).length;
  return { tasks: tasks.length, done, pct: tasks.length ? Math.round(done * 100 / tasks.length) : 0, late: tasks.filter(x => !x.done && x.due && x.due < today).length };
}

/** what has a day and is not done yet, the earliest first (rows of pages, loose rows, programs, work sessions) */
export const datedOf = m => [...rowsOf(m), ...m.extra].filter(x => x.due && !x.done).sort((a, b) => (a.due + (a.time || '')).localeCompare(b.due + (b.time || '')));

/** „Urmează în biserică”: the next gatherings (leaders' meetings, programs, work sessions) */
export const upcomingOf = (m, today, n = 4) => datedOf(m).filter(x => x.due >= today && ['event', 'service', 'session'].includes(x.type)).slice(0, n);

/** a list of a board, filtered: who, which page ('' = all, '-' = in no page), and for tasks: open / late / done */
export function boardOf(m, view, { who = '', page = '', status = '', today = '' } = {}) {
  return rowsOf(m).filter(x => view === 'all' ? x.type === 'task' && !x.done : x.type === view)
    .filter(x => !who || x.who === who).filter(x => !page || (page === '-' ? !x.page : x.page === page))
    .filter(x => !status || (status === 'done' ? x.done : status === 'late' ? x.due && x.due < today && !x.done : !x.done))
    .sort((a, b) => (a.due || 'z').localeCompare(b.due || 'z'));
}

// ---- 🛤 idee → obiectiv → viziune: where a row came from, what grew out of it, and which step of the church's road a goal serves ----
/** what grew out of a row: the rows that name it as their source, and (for a goal) the tasks under it */
export const bornOf = (m, id) => rowsOf(m).filter(r => r.id !== id && (r.source === id || (r.type === 'task' && r.goal === id)));
/** the way back from a row to where it started (a task → its goal → the idea the goal came from), the nearest first */
export function originOf(m, id) {
  const all = rowsOf(m), seen = new Set([id]), out = []; let r = all.find(x => x.id === id);
  while (r) { const up = all.find(x => x.id === (r.source || (r.type === 'task' ? r.goal : '')));
    if (!up || seen.has(up.id)) break; seen.add(up.id); out.push(up); r = up; }
  return out;
}
/** The road of the vision, as the pages see it: each stage of discipleship with the goals that serve it (a goal may serve
 *  several), then the goals that serve none, and the ideas nothing has grown from yet. `stages` = [{ id, name }]. */
export function roadOf(m, stages = []) {
  const all = rowsOf(m), goals = all.filter(r => r.type === 'goal'), ids = new Set(stages.map(s => s.id)), open = g => all.filter(t => t.type === 'task' && t.goal === g.id && !t.done).length;
  const card = g => ({ id: g.id, text: g.text, value: g.value, target: g.target, unit: g.unit, tasks: open(g) });
  return { stages: stages.map(s => ({ id: s.id, name: s.name, color: s.color || '', goals: goals.filter(g => (g.stages || []).includes(s.id)).map(card) })),
    none: goals.filter(g => !(g.stages || []).some(x => ids.has(x))).map(card),
    ideas: all.filter(r => r.type === 'idea' && !all.some(x => x.source === r.id)).map(r => ({ id: r.id, text: r.text })) };
}
