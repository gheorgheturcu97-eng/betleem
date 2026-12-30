// 🗄 „Retrospectiva anilor” (30 Dec 2026): the years that passed, as they were written. Pure and read-only: it puts next to each
// other what the plan already holds (the theme of each year, the documents about it, the days of „Anul pe o pagină”, the
// leaders' meetings, the programs kept in Reverb). It makes no program and copies nothing, so nothing of it reaches a phone.
import { dayOf } from './anul-core.js';

const text = v => String(v ?? '').trim(), fold = t => text(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** The years a document speaks about, from its title: „Planul de predicare 2024–2025” is about both. */
export const yearsIn = title => [...new Set((String(title || '').match(/(?<!\d)20\d\d(?!\d)/g) || []).map(Number))];

/** Every year up to the present one that has something written, the newest first. */
export function retroYears(plan = {}, today = dayOf(new Date())) {
  const now = +today.slice(0, 4), S = new Set(), add = y => { if (y >= 2000 && y <= now) S.add(y); };
  for (const p of plan.pages || []) yearsIn(p.title).forEach(add);
  for (const [d, c] of Object.entries(plan.yearGrid || {})) if (d <= today && Object.values(c || {}).some(text)) add(+d.slice(0, 4));
  for (const y of plan.year?.years || []) if (y.theme && y.end) add(+y.end.slice(0, 4));
  for (const m of plan.meetings || []) if (dayOf(m.date) <= today) add(+dayOf(m.date).slice(0, 4));
  for (const s of plan.services || []) if (!s.archived && dayOf(s.date) < today) add(+dayOf(s.date).slice(0, 4));
  return [...S].sort((a, b) => b - a);
}

/** How many times each value was written in a row („predicator”, „seria”), the most first; the same words with another case are one. */
function tally(days, row) {
  const by = new Map();
  for (const d of days) { const t = d.cells.find(c => c.id === row)?.text.replace(/\s+/g, ' '); if (!t) continue; const k = fold(t), o = by.get(k) || by.set(k, { name: t, n: 0 }).get(k); o.n++; }
  return [...by.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'ro'));
}

/** One year, whole: its theme, its documents, its days with everything written on them, its meetings with what was decided.
 *  `rows` = the church's rows of „Anul pe o pagină”, in order. Only what already happened (up to today). */
export function retroYear(plan = {}, rows = [], year, today = dayOf(new Date())) {
  const y = String(year), G = plan.yearGrid || {}, svc = new Map();
  for (const s of plan.services || []) { const d = dayOf(s.date); if (!s.archived && d.startsWith(y) && d <= today) (svc.get(d) || svc.set(d, []).get(d)).push({ id: s.id, title: s.title || 'Program' }); }
  const days = [...new Set([...Object.keys(G).filter(d => d.startsWith(y) && d <= today), ...svc.keys()])].sort().map(day => ({ day, services: svc.get(day) || [],
    cells: rows.map(r => ({ id: r.id, name: r.name, kind: r.kind, text: text(G[day]?.[r.id]) })).filter(c => c.text) })).filter(d => d.cells.length || d.services.length);
  return { year: +year, theme: (plan.year?.years || []).find(x => x.end?.startsWith(y))?.theme || '',
    docs: (plan.pages || []).filter(p => yearsIn(p.title).includes(+year)).map(p => ({ id: p.id, title: p.title, rows: p.items.filter(i => text(i.text)).length })),
    days, series: tally(days, 'seria'), preachers: tally(days, 'predicator'),
    meetings: (plan.meetings || []).filter(m => { const d = dayOf(m.date); return d.startsWith(y) && d <= today; }).sort((a, b) => a.date.localeCompare(b.date))
      .map(m => ({ id: m.id, day: dayOf(m.date), title: m.title || 'Întâlnire', notes: text(m.notes), agenda: (m.agenda || []).map(a => text(a.text)).filter(Boolean), decisions: (m.decisions || []).map(d => text(d.text)).filter(Boolean) })) };
}

/** The days of a year in which a word was written, wherever it stands. */
export const retroFind = (days, q) => { q = fold(q); return q ? days.filter(d => d.cells.some(c => fold(c.text).includes(q)) || d.services.some(s => fold(s.title).includes(q))) : days; };
