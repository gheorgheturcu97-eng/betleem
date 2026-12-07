// 👥 Planning Center → Reverb: who serves where (8 Dec 2026, „programarea o fac în Planning Center și să apară în
// Reverb”). Planning Center stays the master for the plans that come from it:
//  · its teams become departments here (found by name, made if missing), its positions become places;
//  · its people become volunteers here (found by their Planning Center id, then by name; made if missing,
//    with no phone: phones stay in Planning Center);
//  · the assignments of a Planning Center plan are replaced by the ones there, with the answer (confirmed /
//    not yet / declined). Plans made in Reverb are never touched.
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const COLORS = ['#f5b301', '#3fa7ff', '#ff5aa5', '#c58cff', '#2ecc71', '#ff7a59', '#8a8f98'];

export function mergeTeams(plan, list, { id = () => globalThis.crypto.randomUUID(), newToken = () => id().replace(/-/g, '') } = {}) {
  const out = { people: 0, places: 0, departments: 0 };
  plan.departments ||= []; plan.volunteers ||= [];
  const dept = name => {
    let d = plan.departments.find(x => norm(x.name) === norm(name));
    if (!d) { d = { id: id(), name: String(name).slice(0, 40), color: COLORS[plan.departments.length % COLORS.length], positions: [] }; plan.departments.push(d); out.departments++; }
    return d;
  };
  const place = (d, name) => {
    const n = name || d.name;
    let p = d.positions.find(x => norm(x.name) === norm(n));
    if (!p) { p = { id: id(), name: String(n).slice(0, 40), needed: 1, optional: true }; d.positions.push(p); }
    return p;
  };
  const person = (m, posId) => {
    let v = (m.personId && plan.volunteers.find(x => x.pcoPersonId === m.personId)) || plan.volunteers.find(x => norm(x.name) === norm(m.name));
    if (!v) { v = { id: id(), name: m.name.slice(0, 80), phone: '', email: '', positions: [], away: [], maxPerMonth: 0, leader: false, photographer: false, token: newToken() }; plan.volunteers.push(v); out.people++; }
    if (m.personId) v.pcoPersonId = m.personId;
    if (!v.positions.includes(posId)) v.positions.push(posId);
    return v;
  };
  for (const { svc, team } of list) {
    if (!svc || !Array.isArray(team)) continue;                 // could not read the team: the assignments stay
    const next = {}, count = {};
    for (const m of team) {
      const d = dept(m.team), p = place(d, m.position), v = person(m, p.id);
      const slot = count[p.id] = (count[p.id] || 0) + 1;
      if (Object.values(next).some(a => a.volunteer === v.id && a.pos === p.id)) continue;   // the same person twice on one place
      next[`${p.id}#${slot - 1}`] = { volunteer: v.id, status: m.status, pos: p.id };
    }
    svc.need ||= {};
    for (const [pid, n] of Object.entries(count)) { const p = plan.departments.flatMap(d => d.positions).find(x => x.id === pid); const def = p?.optional ? 0 : p?.needed ?? 1; if (n !== def) svc.need[pid] = n; else delete svc.need[pid]; }
    if (!Object.keys(svc.need).length) delete svc.need;
    svc.assignments = Object.fromEntries(Object.entries(next).map(([k, { volunteer, status }]) => [k, { volunteer, status }]));
    svc.pcoTeam = true; out.places += Object.keys(next).length;
  }
  return out;
}
