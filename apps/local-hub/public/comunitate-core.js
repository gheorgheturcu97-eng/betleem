// 🧑‍🤝‍🧑 Comunitate (23 Dec 2026): what a card of a department, of a path of discipleship and of a group shows. Pure: it only
// reads the plan (the same records as everywhere: tasks, meetings, paths, groups), counts and puts ids next to names taken
// from the plan itself. Nothing is saved here and no name lives in this file. Shared by the page and by the tests.

const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const DAYS = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'];
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;

/** The tasks of one department as the card and its page count them: the open ones (late first, then by date) and the ones
 *  done in the last 30 days. Older done tasks stay in the list of tasks, but no longer weigh in „2 din 4”. */
export function deptTasks(plan = {}, deptId, now = new Date()) {
  const today = iso(now), since = new Date(now.getTime() - 30 * 864e5).toISOString();
  const T = (plan.tasks || []).filter(t => t.dept === deptId);
  const open = T.filter(t => !t.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || (a.at || '').localeCompare(b.at || ''));
  const done = T.filter(t => t.done && (!t.doneAt || t.doneAt >= since)).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || ''));
  return { open, done, late: open.filter(t => t.due && t.due < today), total: open.length + done.length, pct: pct(done.length, open.length + done.length) };
}

/** One card for each department. `page(id)` is deptPage of plan.js (the next programs with empty places); without it the card
 *  only knows the meetings. */
export function deptCards(plan = {}, now = new Date(), page = () => null) {
  const vols = plan.volunteers || [], name = id => vols.find(v => v.id === id)?.name || '', start = new Date(now); start.setHours(0, 0, 0, 0);
  return (plan.departments || []).map(d => {
    const pids = new Set((d.positions || []).map(p => p.id)), members = vols.filter(v => (v.positions || []).some(x => pids.has(x)));
    const T = deptTasks(plan, d.id, now), x = page(d.id);
    const meet = (plan.meetings || []).filter(m => m.dept === d.id && Date.parse(m.date) >= start.getTime()).sort((a, b) => a.date.localeCompare(b.date))[0] || null;
    const svc = x?.services?.[0] || null;
    // the leader: the person who carries the first role of the leading team, else the name written by hand
    const lead = name((d.team || []).find(r => r.who)?.who) || d.lead || '';
    return { id: d.id, name: d.name, color: d.color, lead, purpose: d.purpose || '', members: members.length,
      done: T.done.length, total: T.total, late: T.late.length, pct: T.pct, next: T.open[0]?.text || '',
      meet: meet ? { id: meet.id, title: meet.title, date: meet.date, place: meet.place || '' } : null,
      service: svc ? { id: svc.id, title: svc.title, date: svc.date, empty: svc.empty.length, wait: svc.wait } : null };
  });
}

/** One card for each path of discipleship (a new person's way into a team, with a mentor): the active ones first, the ones
 *  that stood still the longest on top. The leader's note is NOT in the card: it shows only on the path's own page. */
export function pathCards(plan = {}, now = Date.now()) {
  const vols = plan.volunteers || [], name = id => vols.find(v => v.id === id)?.name || '';
  return (plan.paths || []).map(q => {
    const steps = q.steps || [], done = steps.filter(s => s.done).length;
    const last = Math.max(Date.parse(q.start + 'T12:00:00') || 0, ...steps.filter(s => s.at).map(s => Date.parse(s.at) || 0));
    const given = (plan.resources || []).filter(r => r.dept === q.dept).flatMap(r => (r.given || []).filter(g => g.person === q.person));
    return { id: q.id, state: q.state, person: q.person, personName: name(q.person), mentor: q.mentor || '', mentorName: name(q.mentor), dept: q.dept,
      deptName: (plan.departments || []).find(d => d.id === q.dept)?.name || '', name: q.name || '', done, total: steps.length, pct: pct(done, steps.length),
      next: steps.find(s => !s.done)?.t || '', idle: Math.max(0, Math.floor((now - last) / 864e5)), start: q.start || '', end: q.end || '',
      resGiven: given.length, resDone: given.filter(g => g.done).length };
  }).sort((a, b) => (a.state === 'activ' ? 0 : 1) - (b.state === 'activ' ? 0 : 1) || (a.state === 'activ' ? b.idle - a.idle : (b.end || '').localeCompare(a.end || '')));
}

/** One card for each group. A group whose presence was never written has `last: null` („încă nenotată”), which is not the
 *  same as a meeting where nobody came (`last.present === 0`). `next` is the next day it meets, counted from its weekday. */
export function groupCards(plan = {}, now = new Date()) {
  const vols = plan.volunteers || [], name = id => vols.find(v => v.id === id)?.name || '';
  return (plan.groups || []).map(g => {
    const size = (g.members || []).length + (g.leader ? 1 : 0) + (g.helper && g.helper !== g.leader ? 1 : 0), meets = g.meets || [], m = meets.at(-1), four = meets.slice(-4);
    let next = '';
    if (g.day !== '' && g.day != null) { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + ((Number(g.day) - d.getDay() + 7) % 7)); next = iso(d); }
    return { id: g.id, name: g.name, leader: g.leader || '', leaderName: name(g.leader), helperName: name(g.helper), overName: name(g.over), size,
      free: g.seats ? Math.max(0, g.seats - size) : null, seats: g.seats || 0, day: g.day === '' || g.day == null ? '' : DAYS[g.day], time: g.time || '', place: g.place || '', next,
      last: m ? { date: m.date, present: m.present.length, guests: m.guests || 0, note: m.note || '' } : null, meets: meets.length,
      avg: four.length ? Math.round(four.reduce((a, x) => a + x.present.length + (x.guests || 0), 0) / four.length * 10) / 10 : null };
  });
}
