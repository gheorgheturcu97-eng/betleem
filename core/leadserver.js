// 🌉 Puntea telefon ↔ calculator pentru partea liderilor (29 dec. 2026, cerută de proprietar: „toate zonele trebuie să
// răspundă una cu alta”). Viziunea, obiectivele, sarcinile, întâlnirile și grupurile stau online într-un loc pe care
// niciun om nu-l poate citi direct (church_lead); până acum mergeau doar între calculatoare. Aici sunt regulile după care
// SERVERUL dă fiecărui om partea lui și primește schimbările de pe telefon:
//   • viziunea ajunge la toți; obiectivele doar la coordonatori și lideri (hotărârea lui, cu vorbele lui);
//   • un voluntar își vede doar sarcinile lui și grupurile în care e; lista oamenilor (contacts) nu pleacă niciodată;
//   • o schimbare e verificată cu aceleași reguli ca pe calculator (mayDo) și salvată doar dacă nimeni n-a salvat între timp.
// Curat (fără bază de date): baza e dată ca funcții, deci se testează fără ea. Același fișier rulează în funcția Supabase
// (functions/_shared) și e citit de pagina de telefon (apps/web/core); un test verifică că cele două copii sunt la fel.
import { applyPlanOp, mayDo } from './plan.js';

/** the operations a phone may send through this door (each changes only the leaders' part) */
export const LEAD_OPS = ['saveTask', 'deleteTask', 'saveGoal', 'deleteGoal', 'saveMeeting', 'deleteMeeting', 'agendaItem', 'decision', 'closeDecision', 'saveGroup', 'deleteGroup', 'restoreGroup', 'groupMeet'];
/** what a phone receives at most, and what it may change */
export const LEAD_SEEN = ['vision', 'year', 'profile', 'goals', 'tasks', 'meetings', 'groups'];
const WRITTEN = ['goals', 'tasks', 'meetings', 'groups'], PROGRAM = ['services', 'departments', 'volunteers'];
const FOR_ALL = { year: ['year', 'theme', 'vision', 'mission', 'values'], profile: ['vision', 'mission', 'values', 'style', 'roles', 'stages', 'modules', 'on', 'tools', 'groupWord'] };
const leads = a => !!a && (a.admin || a.role === 'coordinator' || a.role === 'leader');
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);

/** The leaders' document → what THIS person may see. Pure. actor = { role, leads, admin, person }. */
export function leadView(lead, actor) {
  const d = obj(lead) ? lead : {}, out = {}, boss = leads(actor), me = actor?.person || '';
  if (typeof d.vision === 'string' && d.vision) out.vision = d.vision;
  if (obj(d.year)) out.year = boss ? d.year : pick(d.year, FOR_ALL.year);
  if (obj(d.profile)) out.profile = boss ? d.profile : pick(d.profile, FOR_ALL.profile);
  const list = k => (Array.isArray(d[k]) ? d[k] : []);
  if (boss) { out.goals = list('goals'); out.tasks = list('tasks'); out.meetings = list('meetings'); out.groups = list('groups'); }
  else {
    out.tasks = me ? list('tasks').filter(t => t?.who === me) : [];
    out.groups = me ? list('groups').filter(g => g && [g.leader, g.helper, g.over, ...(Array.isArray(g.members) ? g.members : [])].includes(me)) : [];
  }
  return structuredClone(out);
}

/** A phone's operations on the leaders' part, checked and saved.
 *  loadPlan() → { doc } | null (the program: who the people and the departments are; never written here)
 *  loadLead() → { doc, version } | null          storeLead(doc, version) → the new version, or 0 if someone saved meanwhile
 *  Returns { lead (this person's view), version, done } or { error, status, op }. */
export async function saveLeadOps({ actor, ops, loadPlan, loadLead, storeLead, tries = 3 }) {
  const list = Array.isArray(ops) ? ops : [ops];
  if (!list.length || list.length > 50 || list.some(o => !o || typeof o.op !== 'string')) return { error: 'Operații greșite', status: 400 };
  const stray = list.find(o => !LEAD_OPS.includes(o.op));
  if (stray) return { error: 'Această schimbare nu ține de obiective, sarcini, întâlniri sau grupuri.', status: 400, op: stray.op };
  for (let t = 0; t < tries; t++) {
    const [p, row] = await Promise.all([loadPlan(), loadLead()]);
    const lead = obj(row?.doc) ? row.doc : {}, v = row?.version || 0;
    // the working copy: the program as it is now (to know the people and the departments) with the leaders' part over it
    const work = { services: [], departments: [], volunteers: [], ...pick(obj(p?.doc) ? structuredClone(p.doc) : {}, PROGRAM), ...structuredClone(pick(lead, LEAD_SEEN)) };
    const before = JSON.stringify(pick(work, PROGRAM)), done = [];
    for (const o of list) {
      const why = mayDo(actor, o, work); if (why) return { error: why, status: 403, op: o.op };
      const x = structuredClone(o);
      if (x.op === 'agendaItem') {                           // 📋 who wrote a line, and who says „și eu”, is the person signed in: never what the phone sends
        x.item = { ...(obj(x.item) ? x.item : {}), by: actor?.person || '' };
        if (x.plus !== undefined && x.plus !== '') { if (!actor?.person) return { error: 'Ca să spui „și eu”, contul tău trebuie legat de numele tău din echipă (îl leagă coordonatorul).', status: 400, op: o.op }; x.plus = actor.person; }
      }
      const err = applyPlanOp(work, x); if (err) return { error: err, status: 400, op: o.op };
      done.push(x);
    }
    if (JSON.stringify(pick(work, PROGRAM)) !== before) return { error: 'Schimbarea atinge și programul: fă-o din Planificare.', status: 400 };
    // only the four lists come back; everything else in the document (the people list, sealed or not, the year…) stays as it was
    const next = { ...lead }; for (const k of WRITTEN) if (Array.isArray(work[k])) next[k] = work[k];
    const saved = await storeLead(next, v);
    if (saved) return { lead: leadView(next, actor), version: saved, done };
  }
  return { error: 'Altcineva a salvat în același timp. Mai încearcă o dată.', status: 409 };
}
