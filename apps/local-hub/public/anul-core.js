// 📅 „Anul pe o pagină” (23 Dec 2026): which days get a column and what each cell shows. Pure: it only reads the plan (the
// programs, the people's blocked days, what was written in `plan.yearGrid`) and puts ids next to names taken from the plan
// itself. Nothing is saved here and no name lives in this file. Shared by the page (anul.js) and by the tests.

const pad = n => String(n).padStart(2, '0');
/** The day of a moment as the church computer's calendar shows it (YYYY-MM-DD). */
export const dayOf = d => { d = new Date(d); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const noon = day => new Date(day + 'T12:00:00');

/** Every Sunday of a year. */
export function sundaysOf(year) {
  const out = [], d = new Date(year, 0, 1, 12); d.setDate(d.getDate() + (7 - d.getDay()) % 7);
  for (; d.getFullYear() === year; d.setDate(d.getDate() + 7)) out.push(dayOf(d));
  return out;
}

/** The hour a Sunday program made from this page starts at: the one of the year plan, else the one most Sunday programs
 *  already have, else 10:00. */
export function sundayTime(plan = {}) {
  const t = plan.year?.service?.time; if (/^\d{1,2}:\d{2}$/.test(t || '')) return t;
  const n = new Map();
  for (const s of plan.services || []) { const d = new Date(s.date); if (d.getDay() === 0 && !s.archived) { const k = pad(d.getHours()) + ':' + pad(d.getMinutes()); n.set(k, (n.get(k) || 0) + 1); } }
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] || '10:00';
}

/** The columns of a year, in order: every Sunday, every other day that has its column (written in, or added by hand) and,
 *  with `all`, every day with a program. A day with two programs is ONE column (the first program is the one opened). */
export function yearColumns(plan = {}, year, { all = false, today = new Date() } = {}) {
  const y = year + '-', G = plan.yearGrid || {}, by = new Map();
  for (const s of plan.services || []) { if (s.archived) continue; const d = dayOf(s.date); if (d.startsWith(y)) (by.get(d) || by.set(d, []).get(d)).push(s); }
  const days = new Set(sundaysOf(year));
  for (const d of Object.keys(G)) if (d.startsWith(y)) days.add(d);
  if (all) for (const d of by.keys()) days.add(d);
  const t = dayOf(today), list = [...days].sort(), next = list.find(d => d >= t) || '';
  return list.map(d => { const dt = noon(d), S = (by.get(d) || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    return { day: d, month: dt.getMonth(), date: dt.getDate(), weekday: dt.getDay(), sunday: dt.getDay() === 0, past: d < t, next: d === next,
      services: S.map(s => ({ id: s.id, title: s.title, date: s.date })), kept: Object.hasOwn(G, d), written: Object.keys(G[d] || {}).length };
  });
}

/** The people who can stand on a post, by name (two with the same name stay two: each has his id). */
export const postPeople = (plan = {}, pos) => (plan.volunteers || []).filter(v => (v.positions || []).includes(pos)).map(v => ({ id: v.id, name: v.name })).sort((a, b) => a.name.localeCompare(b.name, 'ro'));

/** What one cell shows. `text` is what was written by hand; a „post” row adds who is on the post in the day's first program
 *  (`first` = the first place, the one the page changes; `more` = the other places); „away” adds the people who blocked the
 *  day; „sermon” adds, as a hint, the title the day's program already has. */
export function yearCell(plan = {}, row, col) {
  const text = plan.yearGrid?.[col.day]?.[row.id] || '', name = id => (plan.volunteers || []).find(v => v.id === id)?.name || '';
  const out = { text };
  if (row.kind === 'post') {
    const s = (plan.services || []).find(x => x.id === col.services[0]?.id);
    const A = s ? Object.entries(s.assignments || {}).filter(([k, a]) => k.split('#')[0] === row.pos && a?.volunteer).map(([k, a]) => ({ slot: +k.split('#')[1] || 0, id: a.volunteer, name: name(a.volunteer), status: a.status || 'pending' })).sort((a, b) => a.slot - b.slot) : [];
    out.service = s?.id || ''; out.first = A.find(a => a.slot === 0) || null; out.more = A.filter(a => a.slot !== 0);
  }
  if (row.kind === 'away') out.away = (plan.volunteers || []).filter(v => (v.away || []).includes(col.day)).map(v => v.name).sort((a, b) => a.localeCompare(b, 'ro'));
  if (row.kind === 'sermon') {
    const s = (plan.services || []).find(x => x.id === col.services[0]?.id), it = (s?.items || []).filter(x => x.kind === 'sermon' && x.title && !/^predic/i.test(x.title));
    out.service = s?.id || ''; out.hint = !text && it.length === 1 ? it[0].title : '';
  }
  return out;
}

/** The year cut for paper: one sheet for each quarter that has columns. */
export const quarters = cols => [0, 1, 2, 3].map(q => cols.filter(c => Math.floor(c.month / 3) === q)).filter(q => q.length);

/** What was planned for one day, for the program's page: the rows written by hand, in the church's order. */
export const dayLines = (plan = {}, rows, day) => rows.map(r => ({ name: r.name, text: plan.yearGrid?.[day]?.[r.id] || '' })).filter(x => x.text);
