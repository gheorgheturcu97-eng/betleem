// Planning: upcoming services (each with its own program), departments with positions,
// volunteers, and who serves where. One plan per church. Personal data (phones) is only
// served over HTTP to leaders, never broadcast to the screens or phones.

// No Node-only imports: the same file runs in the browser too (Reverb online copies it to apps/web/core/plan.js).
const id = () => globalThis.crypto.randomUUID();
const KINDS = ['song', 'sermon', 'prayer', 'announcement', 'reading', 'other', 'media', 'bible'];
const STATUS = ['pending', 'confirmed', 'declined', 'leave'];   // leave = confirmed, asked to be taken off (the leader decides)
const YSTATUS = ['realizat', 'in_curs', 'planificat', 'propunere', 'de_confirmat'];
/** A personal link for each volunteer (no password): long, random, can be replaced to cancel the old one. */
export const newToken = () => btoa(String.fromCharCode(...globalThis.crypto.getRandomValues(new Uint8Array(18))))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ym = iso => String(iso).slice(0, 7);
/** Why this person cannot serve in this service (blocked day, monthly limit), or '' if they can. */
/** 🧩 The places of a department, by the teams inside it: [{ sub, positions }], in the order of the department's „Subechipe”, then the
 *  teams met on the places, then the places with no team (sub ''). A department with no teams gives one group. */
export function bySub(d) {
  const fold = x => String(x || '').trim().toLowerCase(), order = [...(d.subteams || []), ...(d.positions || []).map(p => p.sub || '')].filter((x, i, all) => fold(x) && all.findIndex(y => fold(y) === fold(x)) === i);
  const groups = order.map(sub => ({ sub, positions: (d.positions || []).filter(p => fold(p.sub) === fold(sub)) })).filter(g => g.positions.length);
  const rest = (d.positions || []).filter(p => !groups.some(g => g.positions.includes(p)));
  return rest.length ? [...groups, { sub: '', positions: rest }] : groups;
}
export function cannotServe(plan, s, volunteerId, exceptKey) {
  const v = plan.volunteers.find(x => x.id === volunteerId); if (!v) return '';
  if ((v.away || []).includes(s.date.slice(0, 10))) return `${v.name} a blocat ziua asta`;
  if (v.maxPerMonth > 0) {
    const days = new Set();
    for (const x of plan.services) if (ym(x.date) === ym(s.date) && x.id !== s.id && Object.values(x.assignments).some(a => a.volunteer === v.id && a.status !== 'declined')) days.add(x.id);
    if (Object.entries(s.assignments).some(([k, a]) => k !== exceptKey && a.volunteer === v.id)) return '';   // already serves in this service: same day
    if (days.size >= v.maxPerMonth) return `${v.name} slujește maxim ${v.maxPerMonth} ${v.maxPerMonth === 1 ? 'dată' : 'ori'} pe lună (limita lui)`;
  }
  return '';
}

/** How many people this position needs in this service: the service's own choice (✕ = 0, + = more),
 *  else the department's standard (an optional position, e.g. „Chitară 2”, is 0 until it is added). */
export const needFor = (s, p) => s?.need && s.need[p.id] !== undefined ? s.need[p.id] : (p.optional ? 0 : p.needed);
/** Every place of a service: [{ d, p, k: 'positionId#slot' }] */
// 🏛 Etapa 3b: how THIS church works (nothing in the code may assume a structure: the next stages read it from here)
export const TKINDS = { plan: 'Plan de lucrare', agenda: 'Agendă de întâlnire', evaluare: 'Fișă de evaluare', integrare: 'Parcurs de integrare' };
export const STYLES = { pastor: 'Pastor cu comitet: pastorul și comitetul aprobă', echipa: 'Echipă de lideri: liderii hotărăsc împreună', autonome: 'Departamente autonome: fiecare lider hotărăște în departamentul lui' };
export const MODULES = { intalniri: 'Întâlniri și decizii', sarcini: 'Sarcini', obiective: 'Obiective', materiale: 'Materialele departamentelor', integrare: 'Integrarea oamenilor noi', statistici: 'Statistici' };
/** 🧭 new features the church switches ON („Cum lucrăm noi”), off until then; read on the computer and in Reverb online */
export const FEATURES = { meniu: 'Meniul nou, pe domenii (Azi · Închinare · Oameni · Evenimente · Plan)', grupuri: 'Grupurile (de casă, de ucenicie): lider, zi și loc, locuri libere, prezența', oameni: 'Toți oamenii bisericii (și cei care nu slujesc): doar pe acest calculator, doar pentru coordonatori', pagini: 'Paginile de lucru ale liderilor: scrii ca într-un document și pui în text sarcini, întâlniri, obiective, idei și feedback',
  feedback: 'Feedback după program: echipa răspunde fără nume, pe șase perspective, liderii văd rezultatul adunat (doar pe acest calculator)',
  ordinea: 'Ordinea de zi: Planificarea începe cu ce are echipa de discutat la întâlnirea săptămânii; liderii adaugă de pe telefon sau calculator',
  puls: 'Feedback scurt după program: fiecare om din echipă primește pe telefon câteva întrebări (un minut, se poate sări); liderii văd răspunsurile adunate, fără nume, în Ordinea de zi' };
const onList = v => (Array.isArray(v) ? v : []).filter(k => Object.hasOwn(FEATURES, k));
/** 🧰 B4: the analysis tools, as templates: the church switches each on or off and rewrites its parts („Cum lucrăm noi”).
 *  B5 adds „Sănătatea bisericii”. A row of a tool can become a goal, which remembers where it came from (goal.from). */
// 🩺 B5 „Sănătatea bisericii”: free = the church writes its own criteria (none to start with: the owner gives them); off until switched on
export const TOOLS = { swot: { name: 'SWOT', parts: [['s', 'Puncte tari', 'Ce merge bine, din interior'], ['w', 'Puncte slabe', 'Ce ne ține în loc, din interior'], ['o', 'Oportunități', 'Ce putem folosi, din afară'], ['t', 'Amenințări', 'Ce ne poate încurca, din afară']] },
  sanatate: { name: 'Sănătatea bisericii', free: true, off: true, max: 12, parts: [] } };
export const toolsOf = v => Object.fromEntries(Object.entries(TOOLS).map(([k, T]) => { const x = v && typeof v === 'object' && v[k] || {};
  if (T.free) return [k, { on: typeof x.on === 'boolean' ? x.on : !T.off, parts: (Array.isArray(x.parts) ? x.parts : []).map((y, i) => [str(y?.id, 12) || 'c' + i, str(y?.name, 60), str(y?.sub, 160)]).filter(q => q[1]).slice(0, T.max) }];
  return [k, { on: x.on !== false, parts: T.parts.map(([pk, name, sub], i) => { const y = Array.isArray(x.parts) ? x.parts[i] || {} : {}; return [pk, str(y.name, 40) || name, str(y.sub, 120) || sub]; }) }]; }));
// 🩺 the health of the church in one round: the average of the leaders' anonymous notes (1–5) per criterion; the weakest first
/** 🏘 B6: the groups as the page shows them: people in it, free places, how many came lately (the last 4 sheets), the last day */
/** 🔑 B7 (18 Dec 2026): what a coordinator or a department's leader may open to one person. Kept on the person (v.access), so it
 *  travels with the team to Reverb online, where the server checks it (mayDo). dept '' = the whole church. „oameni” only a coordinator gives. */
export const ACCESS = { program: 'Cântările și programul', echipa: 'Cine slujește (echipa)', acorduri: 'Corectează acordurile', oameni: 'Lista oamenilor bisericii' };
const PROGRAM_EDIT = ['updateService', 'setItems', 'copyItems', 'teamSong', 'setLyricsPin'];
/** 📅 „Anul pe o pagină” (23 Dec 2026): the year as the church kept it in a spreadsheet: a column for every Sunday (and the days
 *  added by hand), a row for each thing decided ahead. The rows are the church's own (`plan.yearRows`; until it changes them,
 *  the starting ones below). What is written lives in `plan.yearGrid[day][rowId]`, by the local day (YYYY-MM-DD): not on the
 *  service, so it stays on the church computer (reverb-sync's `shared` sends only services, departments and volunteers) and a
 *  day needs no program to be planned. A „post” row shows who is on that post in the day's program (the usual `assign`); what
 *  is written by hand in it (a guest) is kept here like any text. */
export const YEAR_KINDS = { text: 'Text scris de mână', sermon: 'Titlul predicii (ajunge și în program)', post: 'Un post din echipă (omul pus apare și în program)', away: 'Cine lipsește (din zilele blocate, plus ce scrii)' };
const YEAR_START = [['seria', 'Seria', 'text'], ['predica', 'Titlul predicii', 'sermon'], ['program', 'Conducător program', 'text'], ['inchinare', 'Conduce închinarea', 'text'], ['predicator', 'Predicator', 'text'],
  ['rugaciune', 'Rugăciune națiuni / Colectă', 'text'], ['familie', 'Familie la rugăciune', 'text'], ['special', 'Special', 'text'], ['lipsa', 'Lipsă', 'away'], ['anunturi', 'Anunțuri', 'text']];
export const yearRowsOf = plan => Array.isArray(plan?.yearRows) && plan.yearRows.length ? plan.yearRows : YEAR_START.map(([id, name, kind]) => ({ id, name, kind }));
/** 📋 „Ordinea de zi” (29 Dec 2026, asked by the owner): what the team talks about at its weekly meeting. Every leader adds a
 *  line from the phone or the computer during the week; at the meeting the lines stand in the order of their importance.
 *  The lines are the agenda of that day's team meeting (`meeting.agenda` of a meeting without a department), so they travel
 *  wherever the meetings do. A line: { id, text, note, weight 2|3 (1 is not stored), by, at, done, plus[], from, task, goal }.
 *  `from` says where a line came from (ex. the short feedback of a program); `task` / `goal` what it became. */
export const AGENDA_WEIGHTS = { 3: 'Urgent', 2: 'Important', 1: 'De discutat' };
export const MEET_DAYS = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'];
export const meetDayOf = plan => { const d = plan?.profile?.meetDay; return Number.isInteger(d) && d >= 0 && d <= 6 ? d : 2; };   // Tuesday until the church says otherwise
const dayOk = v => { if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return false; const t = Date.parse(v + 'T12:00:00Z'); return !isNaN(t) && new Date(t).toISOString().slice(0, 10) === v; };   // 30 februarie nu e o zi
/** the day (YYYY-MM-DD) of the next team meeting, today included; `today` is the local day of the one who asks */
export function nextMeetDay(plan, today) {
  const d = String(today || '').slice(0, 10); if (!dayOk(d)) return '';
  const t = Date.parse(d + 'T12:00:00Z');
  return new Date(t + ((meetDayOf(plan) - new Date(t).getUTCDay() + 7) % 7) * 864e5).toISOString().slice(0, 10);
}
// A day normally has one team meeting. It may have two for a while (one made by hand, or one made on a phone and one on the
// computer before they met): their lines are read together, and a line is changed in the meeting that holds it.
const teamMeetingsOn = (plan, day) => (plan?.meetings || []).filter(m => !m.dept && String(m.date || '').slice(0, 10) === day);
export const teamMeetingOn = (plan, day) => teamMeetingsOn(plan, day)[0] || null;
export const teamLinesOn = (plan, day) => teamMeetingsOn(plan, day).flatMap(m => m.agenda || []);
/** the meeting an agenda line makes for its day: the same id wherever it is made, so a phone and the computer making it at once make ONE */
/** 🗳 One decision of a meeting, cleaned: what was decided, who answers for it, until when (`due`), the task made from it, the
 *  agenda line it was taken on, the day it was closed. A page that knows only text / who / closed saves the meeting without the
 *  rest: what it does not send stays as it was (`was`). Sending '' empties a field. */
function decisionOf(x, was = {}) {
  const d = { id: x.id ? str(x.id, 40) : id(), text: str(x.text, 400) }, ref = v => /^[\w-]{4,40}$/.test(v || '');
  if (x.closed) d.closed = true;
  const who = str(x.who ?? was.who, 60); if (who) d.who = who;
  const due = str(x.due ?? was.due, 10); if (dayOk(due)) d.due = due;
  for (const k of ['task', 'line']) { const v = x[k] ?? was[k]; if (ref(v)) d[k] = v; }
  const at = str(x.closedAt ?? was.closedAt, 10); if (d.closed && dayOk(at)) d.closedAt = at;
  return d;
}
/** 🗳 „Deciziile care nu se pierd”: every decision still open, from any meeting up to `today`, for the agenda: the late ones
 *  first, then those with a deadline (the nearest first), then the oldest. With the state of the task made from it.
 *  `closed` = how many were closed in the 35 days before (so the team sees what became of what it decided). */
export function decisionsView(plan, today) {
  const tasks = new Map((plan?.tasks || []).map(t => [t.id, t])), since = new Date(Date.parse(today + 'T12:00:00Z') - 35 * 864e5).toISOString().slice(0, 10);
  const all = (plan?.meetings || []).filter(m => String(m.date || '').slice(0, 10) <= today).flatMap(m => (m.decisions || []).map(d => ({ m, d })));
  const open = all.filter(x => !x.d.closed).map(({ m, d }) => { const k = d.task && tasks.get(d.task);
    return { meeting: m.id, title: m.title, date: m.date, id: d.id, text: d.text, who: d.who || '', due: d.due || '', late: !!d.due && d.due < today, ...(d.line ? { line: d.line } : {}), ...(k ? { task: k.id, taskDone: !!k.done } : {}) }; })
    .sort((a, b) => (b.late - a.late) || (!a.due - !b.due) || a.due.localeCompare(b.due) || String(a.date).localeCompare(String(b.date)));
  return { open, late: open.filter(x => x.late).length, closed: all.filter(x => x.d.closed && x.d.closedAt && x.d.closedAt >= since && x.d.closedAt <= today).length };
}
const weeklyMeeting = (plan, day) => ({ id: (plan.meetings || []).some(m => m.id === 'echipa-' + day) ? id() : 'echipa-' + day, title: 'Întâlnirea de echipă', date: day + 'T12:00:00.000Z', notes: '', agenda: [], weekly: true });
/** the lines as the meeting takes them: what is still to talk about first; then by importance, by how many leaders asked for it, the oldest first */
export const agendaOrder = list => [...(Array.isArray(list) ? list : [])].sort((a, b) => (!!a.done - !!b.done) || ((b.weight || 1) - (a.weight || 1))
  || ((b.plus?.length || 0) - (a.plus?.length || 0)) || String(a.at || '').localeCompare(String(b.at || '')));
/** what the page of a meeting day shows: its lines in order, and the lines left untalked from the team meetings of the 5 weeks before */
export function agendaView(plan, day) {
  const m = teamMeetingOn(plan, day), from = dayOk(day) ? new Date(Date.parse(day + 'T12:00:00Z') - 35 * 864e5).toISOString().slice(0, 10) : '';
  const left = (plan?.meetings || []).filter(x => !x.dept && String(x.date || '').slice(0, 10) < day && String(x.date || '').slice(0, 10) >= from)
    .flatMap(x => (x.agenda || []).filter(a => !a.done).map(a => ({ ...a, day: String(x.date).slice(0, 10) })));
  return { day, meeting: m ? m.id : '', lines: agendaOrder(teamLinesOn(plan, day)), left: agendaOrder(left) };
}
/** one line, cleaned. What the sender does not say stays as it was (an older page knows only the text and the tick). */
function agendaLine(a, was = {}) {
  const x = { id: str(a.id || was.id, 40) || id(), text: str(a.text ?? was.text, 300), done: !!(a.done ?? was.done) };
  const note = str(a.note ?? was.note, 1000); if (note) x.note = note;
  const w = Number(a.weight ?? was.weight); if (w === 2 || w === 3) x.weight = w;
  const by = str(was.by || a.by, 60); if (by) x.by = by;                    // who wrote it first: never rewritten
  const at = str(was.at || a.at, 30); if (at) x.at = at;
  const plus = [...new Set((Array.isArray(a.plus) ? a.plus : was.plus || []).map(v => str(v, 60)).filter(Boolean))].slice(0, 40); if (plus.length) x.plus = plus;
  for (const k of ['task', 'goal']) { const v = str(a[k] ?? was[k], 40); if (v) x[k] = v; }
  const f = a.from ?? was.from;
  if (f && typeof f === 'object' && str(f.kind, 12)) x.from = { kind: str(f.kind, 12), ...(str(f.service, 40) ? { service: str(f.service, 40) } : {}), ...(str(f.q, 12) ? { q: str(f.q, 12) } : {}) };
  return x;
}
export const accessOf = (plan, person) => ((plan?.volunteers || []).find(v => v.id === person)?.access || []);
/** 🪜 B7: the step of a person of the team: „lider” (leads a department or a group, or helps lead one), „voluntar” (serves), '' (neither) */
export function stepOf(plan, v) {
  if (!v) return '';
  if (v.leader || (plan?.groups || []).some(g => g.leader === v.id || g.helper === v.id || g.over === v.id)) return 'lider';
  return (v.positions || []).length ? 'voluntar' : '';
}
/** 👥 B7: in a group can be also people of the church list who do not serve: „c:<id>” (the name stays in the list on the church computer, never in the plan) */
export const OUT_ID = /^c:[\w-]{1,64}$/;
export function groupsOf(plan) {
  const DAYS = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'], name = v => (plan.volunteers || []).find(x => x.id === v)?.name || '';
  return (plan.groups || []).map(g => { const size = g.members.length + (g.leader ? 1 : 0) + (g.helper && g.helper !== g.leader ? 1 : 0), last = (g.meets || []).slice(-4);
    return { ...g, leaderName: name(g.leader), helperName: name(g.helper), overName: name(g.over), size, free: g.seats ? Math.max(0, g.seats - size) : null,
      when: [g.day === '' || g.day == null ? '' : DAYS[g.day], g.time].filter(Boolean).join(', '), lastDate: last.at(-1)?.date || '',
      avg: last.length ? Math.round(last.reduce((a, m) => a + m.present.length + (m.guests || 0), 0) / last.length * 10) / 10 : null }; });
}
export function healthOf(round, crit) {
  const rows = (crit || []).map(([cid, name]) => { const V = round?.votes?.[cid] || []; return { id: cid, name, n: V.length, avg: V.length ? Math.round(V.reduce((a, b) => a + b, 0) / V.length * 10) / 10 : null }; });
  const scored = rows.filter(r => r.n), weakest = scored.length ? scored.reduce((a, b) => (b.avg < a.avg ? b : a)) : null;
  return { rows, weakest, votes: Math.max(0, ...rows.map(r => r.n)) };
}
// the starting templates, after the church's own ProLider notes and „Formarea echipei de închinare” (the rubrics only; the
// documents stay with the church). The church copies and changes them in „Cum lucrăm noi”.
export const STARTER_TEMPLATES = [
  { id: 'start-plan', kind: 'plan', name: 'Plan de lucrare al departamentului', fields: ['Valorile și practicile bisericii', 'Scopul', 'Viziunea: unde mergem', 'Strategia', 'Metodele', 'Activitățile (cine, când)', 'Evaluarea'] },
  { id: 'start-agenda', kind: 'agenda', name: 'Întâlnirea liderilor', fields: ['Rugăciune la început', 'Ce am hotărât data trecută', 'Pe scurt, din fiecare departament', 'Planuri pe următoarele 2 luni', 'Decizii și sarcini', 'Rugăciune la final'] },
  { id: 'start-grupa', kind: 'agenda', name: 'Întâlnirea grupei de creștere', fields: ['Părtășie', 'Sfințire (dare de socoteală)', 'Studiu biblic', 'Rugăciune', 'Închinare', 'Slujire', 'Evanghelizare', 'Vizitatori și nevoi de rugăciune'] },
  { id: 'start-evaluare', kind: 'evaluare', name: 'Fișa lunară a departamentului', fields: ['Ce a mers bine', 'Ce n-a mers', 'Oameni noi și oameni în formare', 'Cum stă echipa (relații, păstorire)', 'De ce avem nevoie', 'Pașii pentru luna următoare'] },
  { id: 'start-integrare', kind: 'integrare', name: 'Formarea unui om în echipă', fields: ['Ales cu rugăciune: aproape de Dumnezeu, disponibil, serios', 'Testat separat (voce / instrument / tehnic)', 'Întâlnire cu liderul, și în afara slujirii', 'Repetiții regulate, cel puțin o dată pe săptămână', 'Slujește alături de un mentor', 'Echipat: material, conferință sau școală', 'Liderul confirmă că e integrat'] },
];
// the stages of discipleship when the church has not written its own (ProLider: evanghelizare → catehizare → consolidare → echipare)
export const STARTER_STAGES = ['Convertit', 'Integrat', 'Stabilizat', 'Specializat'];
/** The church's profile, with what is not written yet taken from the year plan (vision, mission, values, stages) */
export function churchProfile(plan) {
  const p = plan.profile || {}, y = plan.year || {};
  return { vision: p.vision ?? y.vision ?? '', mission: p.mission ?? y.mission ?? '', values: p.values ?? y.values ?? [],
    style: STYLES[p.style] ? p.style : 'echipa', roles: { coordinator: 'Coordonator', leader: 'Lider', member: 'Voluntar', ...(p.roles || {}) },
    stages: p.stages ?? ((y.stages || []).map(x => x.name).filter(Boolean).length ? y.stages.map(x => x.name).filter(Boolean) : [...STARTER_STAGES]), modules: Object.fromEntries(Object.keys(MODULES).map(k => [k, p.modules?.[k] !== false])), on: onList(p.on), tools: toolsOf(p.tools), groupWord: p.groupWord || 'Grup de casă', meetDay: meetDayOf(plan) };
}
/** 🎯 the rubrics a goal's work plan answers: the church's first „plan” template, without what the year plan already says
 *  (vision, mission, values come from „Cum lucrăm noi”) */
export function workRubrics(plan) {
  const t = templatesOf(plan).find(x => x.kind === 'plan');
  return (t?.fields || []).filter(f => !/viziun|misiun|valori/i.test(f));
}
export const templatesOf = plan => plan.templates || STARTER_TEMPLATES.map(t => ({ ...t, fields: [...t.fields] }));
/** 📤 the templates as a file another church can import (no people, no names: only the rubrics) */
export const exportTemplates = plan => JSON.stringify({ reverbTemplates: 1, templates: templatesOf(plan).map(({ kind, name, fields }) => ({ kind, name, fields })) }, null, 2);
const cleanTemplate = t => ({ id: str(t.id, 40) || id(), kind: TKINDS[t.kind] ? t.kind : 'plan', name: str(t.name, 120) || TKINDS[t.kind] || 'Șablon',
  fields: (Array.isArray(t.fields) ? t.fields : String(t.fields || '').split('\n')).map(f => str(f, 200)).filter(Boolean).slice(0, 40) });
/** 📅 one person's calendar (.ics): the services he serves in (not the ones he declined), the leaders' meetings and work sessions when he is a
 *  leader, his open tasks with a date (all-day). Titles say what and where, never other people's names. */
export function calendarFeed(plan, personId, { now = new Date(), church = 'Reverb' } = {}) {
  const v = (plan.volunteers || []).find(x => x.id === personId); if (!v) return '';
  const from = new Date(now.getTime() - 30 * 864e5).toISOString(), to = new Date(now.getTime() + 400 * 864e5).toISOString();
  const T = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z'), D = d => d.replace(/-/g, '');
  const esc = t => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const pos = pid => { for (const d of plan.departments || []) { const p = d.positions.find(x => x.id === pid); if (p) return p.name; } return ''; };
  const ev = [], stamp = T(now);
  for (const sv of plan.services || []) {
    if (sv.archived || sv.date < from || sv.date > to) continue;
    const mine = Object.entries(sv.assignments || {}).filter(([, a]) => a?.volunteer === v.id && a.status !== 'declined').map(([k]) => pos(k.split('#')[0])).filter(Boolean);
    if (mine.length) ev.push(['svc-' + sv.id, `DTSTART:${T(sv.date)}`, `DTEND:${T(new Date(sv.date).getTime() + 2 * 3600e3)}`, `${sv.title} · ${[...new Set(mine)].join(', ')}`]);
  }
  if (v.leader) for (const m of plan.meetings || []) if (m.date >= from && m.date <= to) ev.push(['meet-' + m.id, `DTSTART:${T(m.date)}`, `DTEND:${T(new Date(m.date).getTime() + 90 * 60e3)}`, m.title]);
  if (v.leader) for (const z of plan.sessions || []) if (z.date >= from && z.date <= to) {   // 📒 the work sessions (the 90-day review included), all-day
    const a = z.date.slice(0, 10), b = new Date(Date.parse(a) + 864e5).toISOString().slice(0, 10);
    ev.push(['ses-' + z.id, `DTSTART;VALUE=DATE:${D(a)}`, `DTEND;VALUE=DATE:${D(b)}`, '📒 ' + z.title]);
  }
  for (const k of plan.tasks || []) if (k.who === v.id && !k.done && /^\d{4}-\d{2}-\d{2}$/.test(k.due || '') && k.due >= from.slice(0, 10)) {
    const next = new Date(Date.parse(k.due) + 864e5).toISOString().slice(0, 10);
    ev.push(['task-' + k.id, `DTSTART;VALUE=DATE:${D(k.due)}`, `DTEND;VALUE=DATE:${D(next)}`, '✓ ' + k.text]);
  }
  const fold = line => { const out = []; let cur = '', n = 0; for (const ch of line) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; } out.push(cur); return out.join('\r\n'); };
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Reverb//Planificare//RO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${esc(church)}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H',
    ...ev.flatMap(([uid, a, b, sum]) => ['BEGIN:VEVENT', `UID:${uid}@reverb`, `DTSTAMP:${stamp}`, a, b, `SUMMARY:${esc(sum)}`, 'END:VEVENT']), 'END:VCALENDAR'];
  return L.map(fold).join('\r\n') + '\r\n';
}
// 📒 Sesiunea de lucru (retreat, evaluare de departament, revedere la 90 de zile, bilanț după eveniment): docs/CERCETARE-PLANIFICARE.md
export const SKINDS = { retreat: 'Retreat', evaluare: 'Evaluare de departament', revedere: 'Revedere la 90 de zile', bilant: 'Bilanț după eveniment' };
export const SQUESTIONS = { merge: 'Ce merge', nu: 'Ce nu merge', lipseste: 'Ce lipsește', confuz: 'Ce e confuz' };
// the thermometer (after Natural Church Development's eight qualities; a church can rename them): votes 1–5, no names
export const SQUALITIES = ['Conducere care împuternicește', 'Slujire după daruri', 'Spiritualitate pasionată', 'Structuri care funcționează', 'Închinare care inspiră', 'Grupe mici', 'Evanghelizare după nevoi', 'Relații pline de dragoste'];
/** Notes as safe HTML: only headings, paragraphs, lists, bold / italic / underline, quotes and http(s) links survive. */
export function cleanHtml(h, max = 40000) {
  const OK = new Set(['p', 'br', 'b', 'strong', 'i', 'em', 'u', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote', 'div', 'a']);
  const src = String(h || '').slice(0, max * 2).replace(/<(script|style|iframe|object|svg|math)\b[\s\S]*?<\/\1\s*>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  const txt = t => t.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let out = '', at = 0; const re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^<>]*)>/g; let m;
  while ((m = re.exec(src))) {
    out += txt(src.slice(at, m.index)); at = re.lastIndex;
    const [, close, tag0, attrs] = m, tag = tag0.toLowerCase(); if (!OK.has(tag)) continue;
    if (tag === 'a' && !close) { const href = (attrs.match(/href\s*=\s*"([^"]*)"/i) || attrs.match(/href\s*=\s*'([^']*)'/i) || [])[1] || '';
      out += /^https?:\/\/[^\s"'<>]+$/i.test(href) ? `<a href="${href.replace(/&(?!amp;)/g, '&amp;')}" target="_blank" rel="noopener">` : '<a>'; }
    else out += tag === 'br' ? (close ? '' : '<br>') : `<${close}${tag}>`;
  }
  return (out + txt(src.slice(at))).slice(0, max);
}
export const RKINDS = ['doc', 'procedura', 'tutorial', 'video', 'lista'];
export const placesOf = (plan, s) => plan.departments.flatMap(d => d.positions.flatMap(p => Array.from({ length: needFor(s, p) }, (_, i) => ({ d, p, k: `${p.id}#${i}` }))));
/** 🔔 how urgent an unanswered place is: 0 calm · 1 yellow (3 days before) · 2 orange (2 days) · 3 red (the day before / the day) */
export function urgency(serviceDate, now = new Date()) {
  const a = new Date(serviceDate), b = new Date(now); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0);
  const days = Math.round((a - b) / 864e5);
  return days < 0 ? 0 : days <= 1 ? 3 : days === 2 ? 2 : days === 3 ? 1 : 0;
}
/** ⏱ the same colours for time everywhere: 0 fine · 1 yellow (75 % used) · 2 orange (90 %) · 3 red (over) */
export const timeLevel = (usedSec, plannedSec) => !plannedSec ? 0 : usedSec > plannedSec ? 3 : usedSec >= plannedSec * 0.9 ? 2 : usedSec >= plannedSec * 0.75 ? 1 : 0;

export function defaultPlan() {
  const dept = (name, color, positions) => ({ id: id(), name, color, positions: positions.map(([n, needed = 1, optional]) => ({ id: id(), name: n, needed, ...(optional ? { optional: true } : {}) })) });
  return {
    services: [],
    departments: [
      dept('Închinare', '#f5b301', [['Lider închinare'], ['Vocal', 2], ['Chitară acustică'], ['Chitară electrică'], ['Pian / clape'], ['Bas'], ['Tobe'],
        ['Chitară 2', 1, true], ['Vocal 3', 1, true], ['Vioară', 1, true], ['Pad / synth', 1, true]]),
      dept('Media', '#3fa7ff', [['Sunet'], ['Live stream'], ['Versuri (proiecție)'], ['Camera 1'], ['Camera 2', 1, true]]),
      dept('Social media', '#ff5aa5', [['Foto'], ['Reels / video', 1, true], ['Postări', 1, true]]),
      dept('Program', '#c58cff', [['Moderator'], ['Predicator']]),
      dept('Ospitalitate', '#2ecc71', [['Primire la ușă', 2], ['Cafea']]),
      dept('Copii', '#ff7a59', [['Învățător școala duminicală']]),
      dept('Follow-up', '#ff5aa5', [['Contactare oaspeți noi']]),
    ],
    volunteers: [],
  };
}

/** Next `n` Sundays at `time` starting from `from` (local time). */
export function nextSundays(from = new Date(), n = 8, time = '10:00') {
  const [h, m] = time.split(':').map(Number);
  const d = new Date(from); d.setHours(h, m, 0, 0);
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  if (d < from) d.setDate(d.getDate() + 7);
  const out = [];
  for (let i = 0; i < n; i++) { out.push(new Date(d)); d.setDate(d.getDate() + 7); }
  return out;
}

const str = (v, max = 120) => String(v ?? '').trim().slice(0, max);
/** 🪜 what the card of a stage of discipleship holds: [key, label, hint] */
export const STAGE_CARD = [['group', 'Grup țintă', 'Pentru cine e acest pas'], ['setting', 'Mediul', 'Unde și cum se face: de la om la om, grupe, cursuri, evenimente'], ['materials', 'Materiale', 'Cursuri, manuale, filme'],
  ['length', 'Durata', 'Cât ține de obicei'], ['lead', 'Cine coordonează', 'Cine vede tot pasul: cine e în el și cine așteaptă']];

// 📄 the rows of a leaders' page, cleaned. A row that points to a task, goal or meeting stays only while that one exists and no
// other page holds it; a text row keeps its text (line breaks too), who said it and its notes.
// ✍️ 30 Dec 2026 (asked by the owner: „ca în Word”): how a text row is written. Fixed lists, so a page looks the same on every screen and prints the same.
export const PAGE_FONTS = ['serif', 'georgia', 'mono'], PAGE_SIZES = [12, 14, 16, 18, 22, 28, 36];
export const PAGE_TEXT = ['note', 'head', 'idea', 'feedback'], PAGE_REF = { task: 'tasks', goal: 'goals', event: 'meetings' };
function cleanRows(plan, items, pageId, others = true) {
  const seen = new Set(), taken = new Set(others ? (plan.pages || []).filter(p => p.id !== pageId).flatMap(p => p.items).filter(r => PAGE_REF[r.type]).map(r => r.id) : []);
  const txt = (v, n) => String(v ?? '').replace(/\r/g, '').slice(0, n);
  return (Array.isArray(items) ? items : []).slice(0, 400).map(r => {
    if (!r || typeof r !== 'object') return null;
    const rid = /^[\w-]{4,40}$/.test(r.id || '') ? r.id : id(); if (seen.has(rid)) return null; seen.add(rid);
    // 🛤 a task or goal born from an idea, a feedback or a goal remembers the row it came from (idee → obiectiv → sarcină)
    if (PAGE_REF[r.type]) return (plan[PAGE_REF[r.type]] || []).some(x => x.id === rid) && !taken.has(rid) ? { id: rid, type: r.type, ...(/^[\w-]{4,40}$/.test(r.source || '') && r.source !== rid ? { source: r.source } : {}) } : null;
    if (!PAGE_TEXT.includes(r.type)) return null;
    const c = { id: rid, type: r.type, text: txt(r.text, 4000) };
    if (r.bold) c.bold = true; if (r.italic) c.italic = true; if (r.under) c.under = true;
    if (PAGE_FONTS.includes(r.font)) c.font = r.font; if (PAGE_SIZES.includes(Number(r.size))) c.size = Number(r.size); if (/^#[0-9a-f]{6}$/i.test(r.color || '')) c.color = r.color.toLowerCase();
    if (r.type === 'idea' || r.type === 'feedback') { if (str(r.who, 60)) c.who = str(r.who, 60); if (txt(r.notes, 2000).trim()) c.notes = txt(r.notes, 2000); if (/^[\w-]{4,40}$/.test(r.source || '')) c.source = r.source; }
    return c;
  }).filter(Boolean);
}

const SHOWS = it => it.kind !== 'song' && it.kind !== 'bible';
/** ✍️ Three-way merge of a program's moments: `now` = what is saved today, `base` = what the phone saw, `mine` = what it wants.
 *  Only the phone's own changes are applied: fields it changed, moments it added, removed or moved. A moment someone else added
 *  meanwhile stays (after the moment it followed); one someone else removed stays removed unless the phone changed it; fields the
 *  phone did not touch keep today's value (a light set on the Mac in the meantime is not wiped). */
export function rebaseItems(now = [], base = [], mine = []) {
  const N = new Map(now.filter(x => x?.id).map(x => [x.id, x])), B = new Map(base.filter(x => x?.id).map(x => [x.id, x])), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const out = [];
  for (const m of mine) {
    if (!m?.id || !B.has(m.id)) { if (!m?.id || !N.has(m.id)) out.push(m); else out.push(N.get(m.id)); continue; }   // new on the phone (or already saved)
    const b = B.get(m.id), n = N.get(m.id);
    if (!n) { if (!same(m, b)) out.push(m); continue; }                    // removed elsewhere: gone, unless the phone changed it
    const x = { ...n };
    for (const k of new Set([...Object.keys(m), ...Object.keys(b)])) if (!same(m[k], b[k])) { if (m[k] === undefined) delete x[k]; else x[k] = m[k]; }
    out.push(x);
  }
  const inOut = new Set(out.map(x => x.id));
  now.forEach((n, i) => {                                                  // added elsewhere since the phone looked: kept, in its place
    if (!n?.id || inOut.has(n.id) || B.has(n.id)) return;
    let at = out.length; for (let j = i - 1; j >= 0; j--) { const k = out.findIndex(x => x.id === now[j]?.id); if (k >= 0) { at = k + 1; break; } if (j === 0) at = 0; }
    if (i === 0) at = 0; out.splice(at, 0, n); inOut.add(n.id);
  });
  return out;
}
// 🎨 What Proiectez puts on a moment (the style of the text, the backgrounds of its sections, layers, the notes of a slide…) is not
// edited in Planificare, and cleanItems below does not know it. A change made in Planificare (a moment moved, removed, renamed) must
// not wipe it from the whole program: every moment that stays takes these fields from the moment with the same id as it was HERE
// (never from what the page sent). ITEM_KEYS = the fields cleanItems itself decides; a test keeps the list complete.
export const ITEM_KEYS = new Set(['id', 'kind', 'songId', 'title', 'key', 'leader', 'notes', 'news', 'minutes', 'act', 'tl', 'light', 'lightOut', 'slideWords', 'slideText',
  'countdown', 'slideLights', 'cues', 'arrangement', 'stages', 'maxLines', 'background', 'ref', 'versions', 'autoAdvance', 'loop', 'slides', 'transitions', 'advance', 'incoming', 'voices']);
/** 🎤 The voices of ONE song (2 Jan 2027): who sings what in this song. Names as written on the program, a few per part. */
export const VOICE_PARTS = [['solist', 'Solist'], ['alto', 'Alto'], ['tenor', 'Tenor'], ['sustinere', 'Susținere']];
export function keepLook(clean, ...lists) {
  const was = new Map(); for (const list of lists) for (const it of Array.isArray(list) ? list : []) if (it?.id && !was.has(it.id)) was.set(it.id, it);
  for (const row of clean) {
    const p = was.get(row.id); if (!p) continue;
    // another song, or other slides, in the same row: what was set slide by slide no longer fits
    const other = (p.songId || '') !== (row.songId || '') || JSON.stringify(p.slides || null) !== JSON.stringify(row.slides || null);
    for (const k of Object.keys(p)) if (!ITEM_KEYS.has(k) && !(k in row) && !(other && /^(slide|texts$)/.test(k))) row[k] = structuredClone(p[k]);
  }
  return clean;
}
export function cleanItems(items) {
  return (Array.isArray(items) ? items : []).slice(0, 80).map(it => ({
    id: it.id || id(),
    kind: KINDS.includes(it.kind) ? it.kind : 'other',
    songId: it.kind === 'song' ? str(it.songId, 40) : undefined,
    title: str(it.title), key: str(it.key, 8), leader: str(it.leader, 60), notes: str(it.notes, 300),
    ...(it.kind === 'announcement' && it.news ? { news: str(it.news, 4000) } : {}),
    minutes: Math.min(240, Math.max(0, Number(it.minutes) || 0)),
    ...(it.act ? { act: str(it.act, 60) } : {}),
    ...(it.kind === 'song' && it.voices && typeof it.voices === 'object' ? (o => Object.keys(o).length ? { voices: o } : {})(Object.fromEntries(VOICE_PARTS.map(([k]) =>
      [k, [...new Set((Array.isArray(it.voices[k]) ? it.voices[k] : []).map(x => str(x, 40)).filter(Boolean))].slice(0, 8)]).filter(([, v]) => v.length))) : {}),
    // 🧭 the timeline settings (program-timeline.js cleanTl checks them where they are set; here only numbers and known words pass)
    ...(it.tl && typeof it.tl === 'object' ? (o => Object.keys(o).length ? { tl: o } : {})(Object.fromEntries(Object.entries(it.tl)
      .filter(([k, v]) => ['gap', 'trimA', 'trimB', 'fadeIn', 'fadeOut'].includes(k) ? Number.isFinite(v) && Math.abs(v) <= 3600 : k === 'vamp' ? Number.isFinite(v?.a) && Number.isFinite(v?.b) && v.b > v.a && v.b <= 3600
        : k === 'vol' ? Array.isArray(v) && v.length <= 32 && v.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && p[0] >= 0 && p[0] <= 3600 && p[1] >= 0 && p[1] <= 1)
        : ['fill', 'padKey', 'after'].includes(k) && typeof v === 'string' && /^[A-Za-z#]{1,9}$/.test(v)).map(([k, v]) => k === 'vamp' ? [k, { a: v.a, b: v.b }] : k === 'vol' ? [k, v.map(p => [p[0], p[1]])] : [k, v]))) : {}),
    // 💡 the light scene of the moment and of single slides (set in Proiectez): kept when the program is edited here
    ...(it.light ? { light: str(it.light, 60) } : {}),
    ...(it.lightOut ? { lightOut: str(it.lightOut, 60) } : {}),
    ...(it.slideWords && typeof it.slideWords === 'object' ? { slideWords: Object.fromEntries(Object.entries(it.slideWords).filter(([k, v]) => /^\d{1,3}$/.test(k) && v && typeof v === 'object').slice(0, 300)) } : {}),   // ✏️ the words of each slide
    ...(it.slideText && typeof it.slideText === 'object' ? { slideText: Object.fromEntries(Object.entries(it.slideText).filter(([k, v]) => /^\d{1,3}$/.test(k) && typeof v === 'string').slice(0, 300).map(([k, v]) => [k, v.slice(0, 2000)])) } : {}),   // ✏️ a slide edited on its own
    ...(it.countdown && typeof it.countdown === 'object' ? { countdown: (c => ({ ...(c.at && /^\d{1,2}:\d{2}$/.test(c.at) ? { at: c.at } : { minutes: Math.min(600, Math.max(0.1, +c.minutes || 5)) }),
      label: str(c.label ?? 'Începem în', 60), ...(c.title ? { title: str(c.title, 80) } : {}), ...(c.bg ? { bg: str(c.bg, 200) } : {}),
      ...(Array.isArray(c.lights) ? { lights: c.lights.slice(0, 4).filter(x => x?.id).map(x => ({ at: Math.round(+x.at) || 10, id: str(x.id, 60) })) } : {}) }))(it.countdown) } : {}),   // ⏱ the moment starts a countdown            // 💡 the scene at the last slide of the moment (10 Dec 2026)
    ...(it.slideLights && typeof it.slideLights === 'object' ? (o => Object.keys(o).length ? { slideLights: o } : {})(Object.fromEntries(Object.entries(it.slideLights)
      .filter(([k, v]) => /^\d{1,3}$/.test(k) && v).slice(0, 200).map(([k, v]) => [k, str(v, 60)]))) : {}),                       // 🎬 a new act starts here (Act I, Act II…)
    ...(Array.isArray(it.cues) && it.cues.length ? { cues: it.cues.slice(0, 12).map(c => ({ team: str(c?.team, 20) || 'Toți', text: str(c?.text, 200),
      before: Math.min(30, Math.max(0, Math.round(Number(c?.before) || 0))) })).filter(c => c.text) } : {}),   // 🎬 what each team does, and how early it is told
    ...(Array.isArray(it.arrangement) ? { arrangement: it.arrangement.map(x => str(x, 40)) } : {}),
    ...(Array.isArray(it.stages) ? { stages: it.stages.map(x => str(x, 4)).slice(0, 4) } : {}),
    ...(it.maxLines ? { maxLines: it.maxLines } : {}), ...(it.background ? { background: str(it.background, 200) } : {}),
    ...(it.kind === 'bible' && it.ref ? { ref: { book: +it.ref.book || 0, chapter: +it.ref.chapter || 1, from: +it.ref.from || 0, to: +it.ref.to || 0, ...(+it.ref.toChapter > +it.ref.chapter ? { toChapter: Math.min(150, +it.ref.toChapter) } : {}) }, versions: (it.versions || []).slice(0, 2).map(x => str(x, 12)) } : {}),
    ...(it.autoAdvance ? { autoAdvance: Math.min(600, Math.max(2, +it.autoAdvance || 0)), loop: !!it.loop } : {}),
    // slides: a presentation, or one attached to a sermon / announcements / other moment
    ...(SHOWS(it) && Array.isArray(it.slides) ? { slides: it.slides.slice(0, 400).map(x => str(x, 200)).filter(x => x.startsWith('/media/') || /^(yt:[A-Za-z0-9_-]{11}|win:(window|screen):[\d:]{1,40}\|[^|<>]{0,120})$/.test(x)) } : {}),   // ▶🪟 YouTube / a window
    ...(SHOWS(it) && Array.isArray(it.transitions) && it.transitions.length === it.slides?.length ? { transitions: it.transitions } : {}),
    ...(SHOWS(it) && Array.isArray(it.advance) && it.advance.length === it.slides?.length ? { advance: it.advance } : {}),
  }));
}

/**
 * Apply one planning change. Returns an error message or null.
 * plan is mutated in place.
 */
export function applyPlanOp(plan, op, kept) {   // kept: moments from the log (↩ undo), trusted like the ones already in the plan
  const svc = () => plan.services.find(s => s.id === op.id);
  plan.meetings ||= []; plan.tasks ||= [];
  switch (op.op) {
    case 'addSundays': {
      const have = new Set(plan.services.map(s => s.date.slice(0, 10)));
      for (const d of nextSundays(new Date(), Math.min(26, Number(op.count) || 8), op.time || '10:00')) {
        const iso = d.toISOString();
        if (!have.has(iso.slice(0, 10))) plan.services.push({ id: id(), date: iso, title: 'Serviciu duminică', status: 'draft', items: [], assignments: {} });
      }
      break;
    }
    case 'addService': {
      const date = new Date(op.date); if (isNaN(date)) return 'Dată invalidă';
      plan.services.push({ id: id(), date: date.toISOString(), title: str(op.title) || 'Serviciu', status: 'draft', items: [], assignments: {} });
      break;
    }
    case 'updateService': {
      const s = svc(); if (!s) return 'Serviciul nu există';
      if (op.title !== undefined) s.title = str(op.title) || s.title;
      if (op.date !== undefined) { const d = new Date(op.date); if (!isNaN(d)) s.date = d.toISOString(); }
      if (STATUS.concat(['draft', 'published']).includes(op.status)) s.status = op.status;
      if (op.notes !== undefined) s.notes = str(op.notes, 1000);
      if (op.end !== undefined) { if (/^\d{1,2}:\d{2}$/.test(op.end)) s.end = op.end; else delete s.end; }   // ⏱ the hour the program should end (etapa 8b)
      break;
    }
    case 'deleteService': plan.services = plan.services.filter(s => s.id !== op.id); break;
    case 'yearRows': {                                   // 📅 the rows of „Anul pe o pagină”, in the church's order. A row taken out keeps what was written in it (put back with the same id, it shows again)
      const seen = new Set(), posts = new Set((plan.departments || []).flatMap(d => d.positions.map(p => p.id)));
      const rows = (Array.isArray(op.rows) ? op.rows : []).slice(0, 16).map(r => {
        const rid = /^[a-z0-9]{1,12}$/.test(r?.id || '') && !seen.has(r.id) ? r.id : id().replace(/-/g, '').slice(0, 8); seen.add(rid);
        const kind = r?.kind === 'post' ? (posts.has(r.pos) ? 'post' : 'text') : Object.hasOwn(YEAR_KINDS, r?.kind) ? r.kind : 'text';
        return { id: rid, name: str(r?.name, 40), kind, ...(kind === 'post' ? { pos: r.pos } : {}) };
      }).filter(r => r.name);
      if (!rows.length) return 'Lasă măcar un rând';
      plan.yearRows = rows; break;
    }
    case 'yearCell': {                                   // 📅 one cell of „Anul pe o pagină” (a row, on one day), written on its own: two leaders in two cells do not undo each other
      const day = str(op.day, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || isNaN(Date.parse(day + 'T12:00:00Z'))) return 'Zi invalidă';
      const G = plan.yearGrid ||= {};
      if (op.pin === true) { G[day] ||= {}; break; }     // a day that is not a Sunday (a feast, an evening): it gets its column
      if (op.pin === false) { if (Object.keys(G[day] || {}).length) return 'Șterge întâi ce e scris în ziua asta.'; delete G[day]; break; }
      const row = yearRowsOf(plan).find(r => r.id === op.row); if (!row) return 'Rândul nu există';
      const text = String(op.text ?? '').replace(/\r/g, '').trim().slice(0, 2000), was = G[day]?.[row.id] || '';
      if (typeof op.was === 'string' && was !== op.was && was !== text) return 'Căsuța a fost schimbată între timp de altcineva. Uită-te din nou.';
      if (text) (G[day] ||= {})[row.id] = text; else if (G[day]) delete G[day][row.id];
      // the sermon's title reaches the day's program too, where the program has ONE sermon still without a title of its own (never over one written there)
      if (row.kind === 'sermon' && text && op.id) { const s = svc(), it = (s?.items || []).filter(x => x.kind === 'sermon');
        if (s && Math.abs(Date.parse(s.date) - Date.parse(day + 'T12:00:00Z')) < 36 * 3600e3 && it.length === 1 && (!it[0].title || /^predic/i.test(it[0].title) || (was && it[0].title === str(was)))) it[0].title = str(text); }
      break;
    }
    case 'archiveService': { const s = svc(); if (!s) return 'Serviciul nu există'; if (op.on) s.archived = true; else delete s.archived; break; }   // 🗄 out of the list, kept
    case 'restoreService': {                             // ↩ „Anulează” after a delete: the same program comes back as it was
      const x = op.service; if (!x?.id || plan.services.some(s => s.id === x.id)) return 'Programul există deja';
      const d = new Date(x.date); if (isNaN(d)) return 'Dată invalidă';
      plan.services.push({ ...x, date: d.toISOString(), title: str(x.title) || 'Serviciu', items: cleanItems(x.items || []), assignments: x.assignments && typeof x.assignments === 'object' ? x.assignments : {} });
      plan.services.sort((a, b) => a.date.localeCompare(b.date));
      break;
    }
    case 'copyItems': {                                  // copy the program from another service
      const s = svc(), from = plan.services.find(x => x.id === op.from); if (!s || !from) return 'Serviciul nu există';
      s.items = cleanItems(from.items.map(i => ({ ...i, id: undefined })));
      if (from.need) s.need = { ...from.need }; else delete s.need;          // the same posts as there (✕ / + per service)
      break;
    }
    case 'setItems': { const s = svc(); if (!s) return 'Serviciul nu există';
      // ✍️ etapa 7: a phone sends the list it saw (base) with the one it wants: only ITS changes go on today's list, so what another
      // computer added meanwhile (a light, a slide text, a new moment) stays. Without base: the list as sent (the hub, older pages).
      // Preserve server-owned local metadata by stable ID, never by position.
      const next = Array.isArray(op.base) ? rebaseItems(s.items, op.base, op.items) : op.items;
      const clean = keepLook(cleanItems(next), s.items, kept), existing = new Map((s.items||[]).map(row=>[row.id,row.incoming]));
      for(const [i,row] of clean.entries()){
        const previous=existing.get(row.id), inc=next[i]?.incoming;
        if(previous)row.incoming=previous;
        if(!inc?.url || inc.url===previous?.url) continue;
        if(!/^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/prezentari\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+[a-zA-Z0-9_.-]*$/.test(inc.url) ||
           !/\.(png|jpe?g|webp|heic|mp4|mov|m4v|webm|mp3|wav|m4a|aac|pdf|pptx?|key|odp|ppsx?)$/i.test(inc.name||''))return 'Fișier neacceptat.';
        row.incoming={name:str(inc.name,160),url:inc.url,...(previous?.canva?{canva:previous.canva}:{})};
      }
      s.items=clean;break; }
    case 'assign': {
      const s = svc(); if (!s) return 'Serviciul nu există';
      const key = `${str(op.position, 40)}#${Number(op.slot) || 0}`;
      // ✍️ etapa 7: a phone says who it saw on the place (was); if someone else changed it meanwhile, nothing is overwritten
      if (typeof op.was === 'string' && (s.assignments[key]?.volunteer || '') !== op.was && (s.assignments[key]?.volunteer || '') !== (op.volunteer || '')) return 'Locul a fost schimbat între timp de altcineva. Uită-te din nou și alege.';
      if (op.volunteer && s.assignments[key]?.volunteer !== op.volunteer) { const why = cannotServe(plan, s, op.volunteer, key); if (why) return why; }
      // ✕ kept: someone who said no (or asked to be taken off) and whose place went to another stays written on the service
      // (s.no), so the people × days grid still shows who could not come that day. Put back in this service → forgotten.
      const was = s.assignments[key];
      if (was?.volunteer && was.volunteer !== op.volunteer && ['declined', 'leave'].includes(was.status)) s.no = [...new Set([...(s.no || []), was.volunteer])].slice(-60);
      if (!op.volunteer) delete s.assignments[key];
      else s.assignments[key] = { volunteer: str(op.volunteer, 40), status: STATUS.includes(op.status) ? op.status : 'pending' };
      if (op.volunteer && s.no?.includes(op.volunteer) && op.status !== 'declined') { s.no = s.no.filter(x => x !== op.volunteer); if (!s.no.length) delete s.no; }
      break;
    }
    case 'saveDepartment': {
      const d = op.department || {};
      const clean = { id: d.id || id(), name: str(d.name) || 'Departament', color: /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '#8c929a',
        positions: (d.positions || []).slice(0, 30).map(p => ({ id: p.id || id(), name: str(p.name) || 'Poziție', needed: Math.min(10, Math.max(1, Number(p.needed) || 1)), ...(p.optional ? { optional: true } : {}),
          ...(str(p.sub, 40) ? { sub: str(p.sub, 40) } : {}) })) };   // 🧩 2 Jan 2027: the team inside the department this place belongs to (Band, Voci, Media in Închinare)
      // 🏠 etapa 4: the department's own space (purpose, leader, helpers, sub-teams, written roles, procedures). A page that
      // does not know these fields (an older phone) sends the department without them: the old values are kept.
      const was = plan.departments.find(x => x.id === clean.id) || {};
      const names = v => (Array.isArray(v) ? v : String(v || '').split(',')).map(x => str(x, 60)).filter(Boolean).slice(0, 20);
      for (const [k, fix] of [['purpose', v => str(v, 400)], ['lead', v => str(v, 60)], ['helpers', names], ['subteams', names], ['roles', v => str(v, 2000)], ['procedures', v => str(v, 4000)],
        // 👥 etapa 6: the leading team: who carries each role, who could take it over, whom he is training (people's ids)
        ['team', v => (Array.isArray(v) ? v : []).map(r => ({ role: str(r?.role, 60), ...Object.fromEntries(['who', 'backup', 'trains'].map(k => [k, str(r?.[k], 40)]).filter(([, x]) => x)) })).filter(r => r.role).slice(0, 12)]]) {
        const v = d[k] !== undefined ? fix(d[k]) : was[k];
        if (v && (!Array.isArray(v) || v.length)) clean[k] = v;
      }
      const i = plan.departments.findIndex(x => x.id === clean.id);
      if (i >= 0) plan.departments[i] = clean; else plan.departments.push(clean);
      break;
    }
    // ✕ / + a position in ONE service (the church's standard stays): „only acoustic and piano tonight”, „Camera 2 this time”.
    // A new name („Chitară 2”) becomes an optional position of the department, ready for other services too.
    case 'setNeed': {
      const s = svc(); if (!s) return 'Serviciul nu există';
      let p = plan.departments.flatMap(d => d.positions).find(x => x.id === op.position);
      if (!p && op.name) {
        const d = plan.departments.find(x => x.id === op.department); if (!d) return 'Departamentul nu există';
        p = d.positions.find(x => str(x.name).toLowerCase() === str(op.name).toLowerCase());
        if (!p) { if (d.positions.length >= 30) return 'Prea multe posturi'; p = { id: id(), name: str(op.name, 40), needed: 1, optional: true }; d.positions.push(p); }
      }
      if (!p) return 'Postul nu există';
      const n = Math.min(10, Math.max(0, Math.round(Number(op.needed) || 0)));
      s.need ||= {};
      if (n === (p.optional ? 0 : p.needed)) delete s.need[p.id]; else s.need[p.id] = n;
      if (!Object.keys(s.need).length) delete s.need;
      for (const k of Object.keys(s.assignments)) { const [pid, slot] = k.split('#'); if (pid === p.id && +slot >= n) delete s.assignments[k]; }   // the people of a removed place are freed
      op.position = p.id;
      break;
    }
    // 🔒 the lyrics code (Reverb online): only its fingerprint is kept; musicians type it before changing words / slides
    case 'setLyricsPin': {
      const k = op.pin;
      if (k && /^[0-9a-f-]{36}$/.test(k.salt) && /^[0-9a-f]{64}$/.test(k.hash)) plan.lyricsPin = { salt: k.salt, hash: k.hash }; else delete plan.lyricsPin;
      break;
    }
    // 👁 someone who only looks (Reverb online): sees the program, answers his own place; no Proiectez / MD & Track, no editing
    case 'teamSong': {                       // 🎸 „open this song with chords”: everyone sees it in MD & Track (the newest one only)
      const s = plan.services.find(x => x.id === op.id), it = s?.items?.find(x => x.id === op.item);
      if (!it || it.kind !== 'song') return 'Nu găsesc cântarea în program';
      plan.shout = { svc: s.id, item: it.id, songId: str(it.songId, 40), title: str(it.title), key: str(it.key, 8), by: str(op.by, 60), at: str(op.at, 30) || new Date().toISOString() };
      break;
    }
    case 'setViewOnly': {
      const u = str(op.user, 40); if (!u) return 'Lipsește omul';
      const set = new Set(plan.viewOnly || []); op.on ? set.add(u) : set.delete(u);
      if (set.size) plan.viewOnly = [...set]; else delete plan.viewOnly;
      break;
    }
    case 'deleteDepartment': plan.departments = plan.departments.filter(d => d.id !== op.id); break;
    case 'saveVolunteer': {
      const v = op.volunteer || {};
      if (!str(v.name)) return 'Scrie numele';
      const old = plan.volunteers.find(x => x.id === v.id);
      const clean = { id: v.id || id(), name: str(v.name, 80), phone: str(v.phone, 30), email: str(v.email, 120),
        positions: (v.positions || []).map(p => str(p, 40)).slice(0, 40),
        away: [...new Set((v.away || []).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)))].sort().slice(0, 120),
        maxPerMonth: Math.min(8, Math.max(0, Math.round(Number(v.maxPerMonth) || 0))),     // 0 = no limit
        ...(old?.offer ? { offer: old.offer, offerFrom: old.offerFrom, offerTo: old.offerTo } : {}),
        ...(old?.access?.length ? { access: old.access } : {}),                           // 🔑 given only by grantAccess (never through the person's card)   // 🗓 what he said he can do (Reverb online)
        // 🔗 2 Jan 2027: what the person's card never sends stays: the calendar link and the Planning Center person. Before, saving
        // a person (a new role, a phone number) silently cut the calendar the phone was subscribed to.
        ...Object.fromEntries(['calKey', 'calHash', 'pcoPersonId'].filter(k => old?.[k]).map(k => [k, old[k]])),
        leader: !!v.leader,                                                                   // sees the leaders' meetings and tasks on his page
        photographer: !!v.photographer,                                                       // 📷 may upload event photos from his page
        token: old?.token || newToken() };
      const i = plan.volunteers.findIndex(x => x.id === clean.id);
      if (i >= 0) plan.volunteers[i] = clean; else plan.volunteers.push(clean);
      break;
    }
    // 📅 N6b: a person's calendar link (Apple / Google subscribe once, it keeps itself up to date). A key of its own, not the
    // personal link: dropping it stops the calendar and nothing else. Never printed, never logged.
    case 'newCalKey': { const v = plan.volunteers.find(x => x.id === op.volunteer); if (!v) return 'Voluntarul nu există'; v.calKey = newToken(); break; }
    case 'dropCalKey': { const v = plan.volunteers.find(x => x.id === op.volunteer); if (!v) return 'Voluntarul nu există'; delete v.calKey; delete v.calHash; break; }
    // 📅 29 dec. 2026: the link made on a phone. The key is made and kept on that phone; here comes only its SHA-256, the
    // same fingerprint reverb-cal checks. So the link works at once (no church computer has to pick it up first) and the
    // key itself is never in the plan, where every member of the church could read it.
    case 'setCalHash': { const v = plan.volunteers.find(x => x.id === op.volunteer); if (!v) return 'Voluntarul nu există';
      if (!/^[0-9a-f]{64}$/.test(String(op.hash || ''))) return 'Linkul de calendar nu s-a putut face.'; delete v.calKey; v.calHash = op.hash; break; }
    case 'newLink': { const v = plan.volunteers.find(x => x.id === op.volunteer); if (!v) return 'Voluntarul nu există'; v.token = newToken(); break; }
    // 🗓 the leaders' meeting (e.g. Tuesday): an agenda everyone sees before, notes, and tasks with who / until when
    case 'saveMeeting': {
      const m = op.meeting || {}, d = new Date(m.date); if (isNaN(d)) return 'Dată invalidă';
      const clean = { id: m.id || id(), title: str(m.title) || 'Întâlnirea liderilor', date: d.toISOString(), notes: str(m.notes, 5000),
        agenda: [] };
      // 🗳 etapa 5: the department, who was there, the decisions (open until closed). Kept when an older page saves the meeting.
      const was = plan.meetings.find(x => x.id === clean.id) || {};
      // 📋 a line keeps its importance, its author and where it came from when a page that knows only text and tick saves the meeting
      clean.agenda = (m.agenda || []).slice(0, 60).map(a => agendaLine(a || {}, (was.agenda || []).find(o => o.id === a?.id))).filter(a => a.text);
      if (was.weekly) clean.weekly = true;
      const keep = (k, fix) => { const v = m[k] !== undefined ? fix(m[k]) : was[k]; if (v && (!Array.isArray(v) || v.length)) clean[k] = v; };
      keep('dept', v => str(v, 40));
      keep('place', v => str(v, 80)); keep('who', v => str(v, 60));   // 📄 pagini: where it is held and who answers for it
      keep('people', v => (Array.isArray(v) ? v : String(v || '').split(',')).map(x => str(x, 60)).filter(Boolean).slice(0, 40));
      keep('decisions', v => (Array.isArray(v) ? v : []).slice(0, 60).map(x => decisionOf(x || {}, (was.decisions || []).find(o => o.id === x?.id))).filter(x => x.text));
      const i = plan.meetings.findIndex(x => x.id === clean.id);
      if (i >= 0) plan.meetings[i] = clean; else plan.meetings.push(clean);
      plan.meetings.sort((a, b) => a.date.localeCompare(b.date));
      break;
    }
    case 'agendaItem': {                                   // 📋 one line of the team meeting's agenda, written on its own: two leaders adding at once do not undo each other
      const day = str(op.day, 10); if (!dayOk(day)) return 'Zi invalidă';
      plan.meetings ||= []; const it = op.item && typeof op.item === 'object' ? op.item : {};
      let m = teamMeetingsOn(plan, day).find(x => (x.agenda || []).some(a => a.id === it.id)) || teamMeetingOn(plan, day); const old = m && (m.agenda || []).find(a => a.id === it.id);
      if (op.drop) { if (!old) return 'Rândul nu mai există'; m.agenda = m.agenda.filter(a => a !== old); break; }
      if (op.to !== undefined) {                              // moved to another meeting day (left untalked: „adu-l la întâlnirea asta”)
        const to = str(op.to, 10); if (!dayOk(to)) return 'Zi invalidă'; if (!old) return 'Rândul nu mai există'; if (to === day) break;
        let t = teamMeetingOn(plan, to);
        if (!t) { t = weeklyMeeting(plan, to); plan.meetings.push(t); }
        if ((t.agenda ||= []).length >= 60) return 'Ordinea de zi e plină (60 de rânduri).';
        m.agenda = m.agenda.filter(a => a !== old); t.agenda.push(old); plan.meetings.sort((a, b) => a.date.localeCompare(b.date)); break;
      }
      if (!old) {
        if (!str(it.text, 300)) return 'Scrie despre ce e vorba';
        if (!m) { m = weeklyMeeting(plan, day); plan.meetings.push(m); plan.meetings.sort((a, b) => a.date.localeCompare(b.date)); }
        if ((m.agenda ||= []).length >= 60) return 'Ordinea de zi e plină (60 de rânduri).';
        m.agenda.push(agendaLine({ ...it, plus: [], at: new Date().toISOString() })); break;
      }
      if (it.text !== undefined && !str(it.text, 300)) return 'Scrie despre ce e vorba';
      const next = agendaLine({ ...it, plus: undefined }, old);
      if (it.weight !== undefined && ![2, 3].includes(Number(it.weight))) delete next.weight;     // back to „De discutat”
      if (it.note !== undefined && !str(it.note, 1000)) delete next.note;
      for (const k of ['task', 'goal']) if (it[k] === '') delete next[k];
      const who = str(op.plus, 60);                             // „și eu vreau să vorbim despre asta”: said once by each leader, taken back the same way
      if (who) { const set = new Set(old.plus || []); if (set.has(who)) set.delete(who); else set.add(who); if (set.size) next.plus = [...set].slice(0, 40); else delete next.plus; }
      m.agenda[m.agenda.indexOf(old)] = next; break;
    }
    case 'saveSession': {                                  // 📒 the session's frame: what, when, whose (the church or one department), which period it looks back on
      plan.sessions ||= []; const x = op.session || {}, was = plan.sessions.find(z => z.id === x.id), d = new Date(x.date || was?.date || Date.now()); if (isNaN(d)) return 'Dată invalidă';
      const day = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '';
      const c = { ...(was || { id: id(), lines: {}, votes: {}, files: [], notes: '' }), title: str(x.title ?? was?.title, 120) || 'Sesiune de lucru', date: d.toISOString(),
        kind: SKINDS[x.kind] ? x.kind : was?.kind || 'retreat', dept: x.dept !== undefined ? (plan.departments.some(z => z.id === x.dept) ? x.dept : '') : was?.dept || '',
        from: x.from !== undefined ? day(x.from) : was?.from || '', to: x.to !== undefined ? day(x.to) : was?.to || '' };
      if (was) Object.assign(was, c); else { if (plan.sessions.length >= 200) return 'Prea multe sesiuni'; plan.sessions.push(c); }
      op.session = { id: c.id }; break;
    }
    case 'sessionNotes': { const x = (plan.sessions || []).find(z => z.id === op.id); if (!x) return 'Sesiunea nu există'; x.notes = cleanHtml(op.notes); x.notesAt = new Date().toISOString(); break; }
    case 'sessionLine': {                                  // one line in „Ce merge / nu merge / lipsește / e confuz”: added or taken out, one at a time (many leaders at once)
      const x = (plan.sessions || []).find(z => z.id === op.id); if (!x) return 'Sesiunea nu există'; if (!SQUESTIONS[op.list]) return 'Listă necunoscută';
      x.lines ||= {}; const L = x.lines[op.list] ||= [];
      if (op.remove) x.lines[op.list] = L.filter(l => l.id !== op.remove);
      else { const t = str(op.text, 300); if (!t) return 'Scrie ceva'; if (L.length >= 60) return 'Lista e plină'; L.push({ id: id(), text: t }); }
      break;
    }
    case 'sessionVote': {                                  // 🌡 the thermometer: one vote 1–5 on a quality, without a name
      const x = (plan.sessions || []).find(z => z.id === op.id); if (!x) return 'Sesiunea nu există';
      const q = Number(op.quality), v = Number(op.value); if (!(q >= 0 && q < 12) || !(v >= 1 && v <= 5)) return 'Notă greșită';
      x.votes ||= {}; const V = x.votes[q] ||= []; if (V.length >= 100) return 'Prea multe note'; V.push(Math.round(v)); break;
    }
    case 'sessionFile': {                                  // 📎 a link or a file kept on the church computer (the hub saves the bytes; here only the record)
      const x = (plan.sessions || []).find(z => z.id === op.id); if (!x) return 'Sesiunea nu există'; x.files ||= [];
      if (op.remove) { x.files = x.files.filter(f => f.id !== op.remove); break; }
      const f = op.file || {}, url = str(f.url, 600), name = str(f.name, 120);
      if (url && !/^https?:\/\//i.test(url)) return 'Doar linkuri http(s)';
      if (!url && !/^[\w ăâîșțĂÂÎȘȚ().,-]+\.[a-z0-9]{1,6}$/i.test(f.stored || '')) return 'Fișier lipsă';
      if (x.files.length >= 40) return 'Prea multe atașamente';
      x.files.push({ id: id(), name: name || url || f.stored, ...(url ? { url } : { stored: str(f.stored, 140), size: Number(f.size) || 0 }), at: new Date().toISOString() }); break;
    }
    case 'sessionSwot': {                                  // 📒 pasul 2: the SWOT of this session, kept with its date (comparable with the previous one); ⭐ = candidate for a priority
      const x = (plan.sessions || []).find(z => z.id === op.id); if (!x) return 'Sesiunea nu există';
      const w = op.swot || {}, L = a => (Array.isArray(a) ? a : []).map(y => ({ id: str(y?.id, 40) || id(), text: str(y?.text, 240), src: ['date', 'ai', 'sesiune'].includes(y?.src) ? y.src : '', ...(y?.prio ? { prio: true } : {}) })).filter(y => y.text).slice(0, 20);
      x.swot = { s: L(w.s), w: L(w.w), o: L(w.o), t: L(w.t), updatedAt: new Date().toISOString() }; break;
    }
    case 'sessionDirection': {                             // 📒 pasul 3 „Încotro”: the horizons (Mancini) — the long dream, ≤ 4 accents for 3 years, ONE main goal of the year (Lencioni), ≤ 3 priorities for 90 days
      const x = (plan.sessions || []).find(z => z.id === op.id); if (!x) return 'Sesiunea nu există';
      const d = op.direction || {}, was = x.direction || {}, day = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '';
      const P = (Array.isArray(d.priorities) ? d.priorities : []).slice(0, 3).map(q => { const old = (was.priorities || []).find(o => o.id === q?.id) || {};
        return { id: str(q?.id, 40) || id(), text: str(q?.text, 200), target: q?.target === '' || q?.target == null ? null : Math.max(1, Math.min(100000, Number(q.target) || 1)), unit: str(q?.unit, 30),
          measure: str(q?.measure, 200), stage: str(q?.stage, 40), owner: str(q?.owner, 60), due: day(q?.due), from: str(q?.from, 240), ...(old.goal ? { goal: old.goal } : {}) }; }).filter(q => q.text);
      if ((d.priorities || []).length > 3) return 'Cel mult 3 priorități: dacă totul e important, nimic nu e.';
      x.direction = { dream: str(d.dream, 600), accents: (Array.isArray(d.accents) ? d.accents : []).map(a => str(a, 200)).filter(Boolean).slice(0, 4), main: str(d.main, 240), priorities: P, updatedAt: new Date().toISOString() };
      break;
    }
    case 'sessionGoal': {                                  // 📒 a priority becomes a goal of the plan (with its owner, deadline, target, weekly measure, stage), linked back to the session
      const x = (plan.sessions || []).find(z => z.id === op.id), q = x?.direction?.priorities?.find(z => z.id === op.priority); if (!q) return 'Prioritatea nu există';
      if (q.goal && (plan.goals || []).some(g => g.id === q.goal)) return 'E deja obiectiv în plan';
      const gid = id(), today = new Date().toISOString().slice(0, 10), per = (plan.year?.periods || []).find(p => p.start <= today && today <= p.end);
      const err = applyPlanOp(plan, { op: 'saveGoal', goal: { id: gid, text: q.text, target: q.target, unit: q.unit, indicator: q.measure ? 'Săptămânal: ' + q.measure : '', owner: q.owner, due: q.due,
        stages: q.stage ? [q.stage] : [], period: per?.id || '', dept: x.dept || '', status: 'planificat', year: Number((q.due || today).slice(0, 4)) } });
      if (err) return err; const g = plan.goals.find(z => z.id === gid); g.session = x.id; q.goal = gid; break;
    }
    case 'sessionIssue': {                                 // 📒 pasul 4 „Ce rezolvăm acum” (EOS: lista de probleme, IDS): the order is the importance; each closes with a decision, a task or „nu acum”
      const x = (plan.sessions || []).find(z => z.id === op.id); if (!x) return 'Sesiunea nu există'; const I = x.issues ||= [];
      if (op.remove) { x.issues = I.filter(z => z.id !== op.remove); break; }
      if (op.move) { const i = I.findIndex(z => z.id === op.move), j = i + (op.by < 0 ? -1 : 1); if (i < 0 || j < 0 || j >= I.length) break; [I[i], I[j]] = [I[j], I[i]]; break; }
      const q = op.issue || {}, was = I.find(z => z.id === q.id), state = ['deschis', 'hotarat', 'sarcina', 'nuacum'].includes(q.state) ? q.state : was?.state || 'deschis';
      const c = { id: was?.id || id(), text: str(q.text ?? was?.text, 240), urgent: q.urgent !== undefined ? !!q.urgent : !!was?.urgent, state, decision: str(q.decision ?? was?.decision, 400), src: str(q.src ?? was?.src, 20), ...(was?.task ? { task: was.task } : {}) };
      if (!c.text) return 'Scrie problema'; if (c.state === 'hotarat' && !c.decision) return 'Scrie hotărârea';
      if (was) Object.assign(was, c); else { if (I.length >= 60) return 'Lista e plină'; I.push(c); } break;
    }
    case 'issueTask': {                                    // 📒 a problem closed with a task: who and until when, in the church's task list, linked to the session
      const x = (plan.sessions || []).find(z => z.id === op.id), q = x?.issues?.find(z => z.id === op.issue); if (!q) return 'Problema nu există';
      if (!op.task?.who || !op.task?.due) return 'Alege cine și până când';
      const tid = id(), err = applyPlanOp(plan, { op: 'saveTask', task: { id: tid, text: str(op.task.text, 300) || q.text, who: op.task.who, due: op.task.due, dept: x.dept || '', session: x.id } });
      if (err) return err; plan.tasks.find(t => t.id === tid).at ||= new Date().toISOString(); q.task = tid; q.state = 'sarcina'; break;
    }
    case 'sessionFollow': {                                // 📒 pasul 5: the 90-day review, a session of its own (same scope), linked both ways; it looks back from the day of this one
      const x = (plan.sessions || []).find(z => z.id === op.id); if (!x) return 'Sesiunea nu există';
      if (x.next && plan.sessions.some(z => z.id === x.next)) return 'Revederea e deja pusă';
      if (plan.sessions.length >= 200) return 'Prea multe sesiuni';
      const d = op.date && !isNaN(new Date(op.date)) ? new Date(op.date) : new Date(Date.parse(x.date) + 90 * 864e5);
      const c = { id: id(), lines: {}, votes: {}, files: [], notes: '', title: str('Revederea: ' + x.title, 120), date: d.toISOString(), kind: 'revedere', dept: x.dept || '', from: x.date.slice(0, 10), to: '', follows: x.id };
      plan.sessions.push(c); x.next = c.id; op.session = { id: c.id }; break;
    }
    case 'saveReview': {                                   // 📝 etapa 10b: a department's monthly / quarterly sheet, on the church's „evaluare” template; the numbers are frozen when saved
      plan.reviews ||= []; const r = op.review || {}, day = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '';
      if (!(plan.departments || []).some(d => d.id === r.dept)) return 'Alege departamentul'; const from = day(r.from), to = day(r.to); if (!from || !to || from > to) return 'Perioadă greșită';
      const was = plan.reviews.find(x => x.id === r.id) || plan.reviews.find(x => x.dept === r.dept && x.from === from && x.to === to);
      const answers = Object.fromEntries(Object.entries(r.answers && typeof r.answers === 'object' ? r.answers : {}).slice(0, 40).map(([k, v]) => [str(k, 200), str(v, 3000)]).filter(([k]) => k));
      const numbers = deptStats(plan, from, to).find(x => x.id === r.dept);
      const c = { id: was?.id || id(), dept: r.dept, per: ['luna', 'trim', 'an'].includes(r.per) ? r.per : 'luna', from, to, template: str(r.template, 40), answers, numbers, by: str(r.by, 60), at: new Date().toISOString() };
      if (was) Object.assign(was, c); else { if (plan.reviews.length >= 2000) return 'Prea multe fișe'; plan.reviews.push(c); }
      op.review = { ...r, id: c.id }; break;
    }
    case 'deleteReview': plan.reviews = (plan.reviews || []).filter(x => x.id !== op.id); break;
    case 'deleteSession': { const z = (plan.sessions || []).find(y => y.id === op.id);   // the review it pointed to (or came from) forgets it
      for (const y of plan.sessions || []) { if (y.next === op.id) delete y.next; if (y.follows === op.id) delete y.follows; }
      plan.sessions = (plan.sessions || []).filter(y => y !== z); break; }
    case 'deleteMeeting': plan.meetings = plan.meetings.filter(m => m.id !== op.id); break;
    case 'decision': {                                    // 🗳 one decision, written on its own (as agendaItem): at a named meeting, or at the team meeting of a day
      plan.meetings ||= []; const it = op.item && typeof op.item === 'object' ? op.item : {};
      let m = plan.meetings.find(x => (x.decisions || []).some(d => d.id === it.id)) || (op.meeting ? plan.meetings.find(x => x.id === op.meeting) : null);
      if (!m && op.meeting) return 'Întâlnirea nu există';
      if (!m) { const day = str(op.day, 10); if (!dayOk(day)) return 'Zi invalidă'; if (op.drop) return 'Decizia nu mai există';
        m = teamMeetingOn(plan, day); if (!m) { m = weeklyMeeting(plan, day); plan.meetings.push(m); plan.meetings.sort((a, b) => a.date.localeCompare(b.date)); } }
      const old = (m.decisions || []).find(d => d.id === it.id);
      if (op.drop) { if (!old) return 'Decizia nu mai există'; m.decisions = m.decisions.filter(d => d !== old); break; }
      if (!old) {
        if (!str(it.text, 400)) return 'Scrie ce s-a hotărât'; if ((m.decisions ||= []).length >= 60) return 'Prea multe decizii la o întâlnire (60).';
        m.decisions.push(decisionOf({ ...it, closed: false })); break;
      }
      if (it.text !== undefined && !str(it.text, 400)) return 'Scrie ce s-a hotărât';
      m.decisions[m.decisions.indexOf(old)] = decisionOf({ ...old, ...Object.fromEntries(Object.entries(it).filter(([, v]) => v !== undefined)), id: old.id, closed: old.closed, closedAt: old.closedAt }, old); break;
    }
    case 'closeDecision': {                               // 🗳 a decision from an earlier meeting, done: closed where it was taken
      const m = (plan.meetings || []).find(x => x.id === op.meeting), dcs = m?.decisions?.find(x => x.id === op.decision);
      if (!dcs) return 'Nu găsesc decizia'; if (op.open) { delete dcs.closed; delete dcs.closedAt; } else { dcs.closed = true; dcs.closedAt = dayOk(op.day) ? op.day : new Date().toISOString().slice(0, 10); } break;
    }
    // 📄 Paginile de lucru ale liderilor (22 dec. 2026): a page is a document of rows. A text row (notiță, subtitlu, idee, feedback)
    // lives in the page; a row „sarcină / obiectiv / eveniment” only points (by id) to the church's own task, goal or meeting, so there
    // is one task system. A task, goal or meeting sits in one page at most. Pages travel between the church's computers (LEAD_KEYS), never to a phone.
    case 'savePage': {
      plan.pages ||= []; const p = op.page || {}, t = str(p.title, 95); if (!t) return 'Scrie titlul paginii';
      const was = plan.pages.find(x => x.id === p.id);
      if (was) { was.title = t; was.tag = str(p.tag, 60); break; }
      if (plan.pages.length >= 300) return 'Prea multe pagini';
      const page = { id: /^[\w-]{6,40}$/.test(p.id || '') ? p.id : id(), title: t, tag: str(p.tag, 60), items: [], at: new Date().toISOString() };
      page.items = cleanRows(plan, p.items, page.id); plan.pages.unshift(page); op.page = { id: page.id }; break;
    }
    case 'pageItems': {                                    // the rows of one page, in order (added, moved, taken out, changed)
      const p = (plan.pages || []).find(x => x.id === op.id); if (!p) return 'Pagina nu există';
      if (Array.isArray(op.was) && op.was.join() !== p.items.map(r => r.id).join()) return 'Pagina s-a schimbat între timp. Am încărcat-o din nou.';
      p.items = cleanRows(plan, op.items, p.id); break;
    }
    case 'pageLine': {                                     // one text row, written (so two leaders writing in two rows do not undo each other)
      const p = (plan.pages || []).find(x => x.id === op.page); if (!p) return 'Pagina nu există';
      const i = p.items.findIndex(r => r.id === op.item?.id); if (i < 0 || PAGE_REF[p.items[i].type]) return 'Rândul nu mai există';
      const c = cleanRows(plan, [{ ...p.items[i], ...op.item, id: p.items[i].id }], p.id, false)[0]; if (!c) return 'Rând neacceptat';
      p.items[i] = c; break;
    }
    case 'deletePage': plan.pages = (plan.pages || []).filter(x => x.id !== op.id); break;
    case 'restorePage': {                                  // ↩ „Anulează” after a delete: the page comes back where it was
      const p = op.page; if (!p?.id || !str(p.title, 95) || (plan.pages ||= []).some(x => x.id === p.id)) return 'Pagina nu poate fi adusă înapoi';
      const page = { id: p.id, title: str(p.title, 95), tag: str(p.tag, 60), items: [], at: str(p.at, 30) || new Date().toISOString() };
      page.items = cleanRows(plan, p.items, page.id); plan.pages.splice(Math.max(0, Math.min(plan.pages.length, Number(op.index) || 0)), 0, page); break;
    }
    case 'saveTask': {
      const t = op.task || {}; if (!str(t.text)) return 'Scrie ce e de făcut';
      const old = plan.tasks.find(x => x.id === t.id);
      const clean = { id: t.id || id(), text: str(t.text, 300), who: str(t.who, 40), due: /^\d{4}-\d{2}-\d{2}$/.test(t.due) ? t.due : '',
        done: !!t.done, meeting: str(t.meeting, 40), code: str(t.code, 20), period: str(t.period, 10), when: str(t.when, 20), status: YSTATUS.includes(t.status) ? t.status : '', focus: ['oameni', 'programe'].includes(t.focus) ? t.focus : '', goal: str(t.goal, 40), at: old?.at || new Date().toISOString(), doneAt: t.done ? old?.doneAt || new Date().toISOString() : '' };
      // 🏠 etapa 4: one task system, more complete: its department, a repeat, who took it („am preluat”), comments. Kept when
      // a page that does not know them saves the task.
      const keep = (k, fix) => { const v = t[k] !== undefined ? fix(t[k]) : old?.[k]; if (v && (!Array.isArray(v) || v.length)) clean[k] = v; };
      keep('dept', v => str(v, 40));
      keep('repeat', v => ['week', 'month'].includes(v) ? v : '');
      keep('taken', v => str(v, 60));
      keep('session', v => str(v, 40));   // 📒 born in a work session (pasul 4)
      keep('notes', v => str(v, 2000));   // 📄 B3: the row's notes (the panel on the right of „Planul”)
      { const o = t.order !== undefined ? Number(t.order) : old?.order; if (Number.isFinite(o) && o !== null && t.order !== '') clean.order = o; }   // 📄 B3: its place in the document (dragged)
      keep('comments', v => (Array.isArray(v) ? v : []).filter(c => str(c?.text, 600)).slice(-50).map(c => ({ by: str(c.by, 60), text: str(c.text, 600), at: str(c.at, 30) || new Date().toISOString() })));
      if (old?.files?.length) clean.files = old.files;   // 📎 only taskFile changes them
      const i = plan.tasks.findIndex(x => x.id === clean.id);
      if (i >= 0) plan.tasks[i] = clean; else plan.tasks.push(clean);
      // 🔁 a repeating task, done now: the next one is written with the next date (the done one stays in the list as done)
      if (clean.done && !old?.done && clean.repeat && clean.due) {
        const d2 = new Date(clean.due + 'T12:00:00'); clean.repeat === 'week' ? d2.setDate(d2.getDate() + 7) : d2.setMonth(d2.getMonth() + 1);
        const { id: _i, done: _d, doneAt: _a, comments: _c, taken: _t, files: _f, ...rest } = clean;
        plan.tasks.push({ ...rest, id: id(), done: false, doneAt: '', due: d2.toISOString().slice(0, 10), at: new Date().toISOString() });
      }
      break;
    }
    case 'deleteTask': plan.tasks = plan.tasks.filter(t => t.id !== op.id); break;
    case 'taskFile': {                                     // 📎 etapa 4: a link or a file at a task (the hub keeps the bytes in data/sarcini/<task>/; here only the record)
      const t = (plan.tasks || []).find(z => z.id === op.id); if (!t) return 'Sarcina nu există';
      if (op.remove) { t.files = (t.files || []).filter(f => f.id !== op.remove); if (!t.files.length) delete t.files; break; }
      const f = op.file || {}, url = str(f.url, 600), name = str(f.name, 120);
      if (url && !/^https?:\/\//i.test(url)) return 'Doar linkuri http(s)';
      if (!url && !/^[\w ăâîșțĂÂÎȘȚ().,-]+\.[a-z0-9]{1,6}$/i.test(f.stored || '')) return 'Fișier lipsă';
      t.files ||= []; if (t.files.length >= 20) return 'Prea multe fișiere la o sarcină';
      t.files.push({ id: id(), name: name || url || f.stored, ...(url ? { url } : { stored: str(f.stored, 140), size: Number(f.size) || 0 }), by: str(f.by, 60) || undefined, at: new Date().toISOString() });
      if (!t.files.at(-1).by) delete t.files.at(-1).by; break;
    }
    // 📚 etapa 9a: the department's resources (documents, procedures, tutorials, videos, checklists), given to people, ticked when gone through
    case 'saveResource': {
      plan.resources ||= [];
      const r = op.resource || {}; if (!str(r.title, 160)) return 'Scrie numele materialului';
      const old = plan.resources.find(x => x.id === r.id);
      const clean = { id: r.id || id(), dept: str(r.dept, 40), title: str(r.title, 160), kind: RKINDS.includes(r.kind) ? r.kind : 'doc',
        url: /^https?:\/\/\S+$/i.test(str(r.url, 500)) ? str(r.url, 500) : '', note: str(r.note, 2000), at: old?.at || new Date().toISOString(),
        given: (Array.isArray(r.given) ? r.given : old?.given || []).filter(g => str(g?.person, 40)).slice(0, 200).map(g => ({ person: str(g.person, 40), ...(g.done ? { done: true, doneAt: str(g.doneAt, 30) || new Date().toISOString() } : {}) })) };
      if (!clean.dept) delete clean.dept; if (!clean.url) delete clean.url; if (!clean.note) delete clean.note;
      const i = plan.resources.findIndex(x => x.id === clean.id); if (i >= 0) plan.resources[i] = clean; else plan.resources.push(clean);
      op.resource = clean; break;
    }
    case 'saveProfile': {                                 // 🏛 „Cum lucrăm noi” (coordinator only: mayDo's default)
      const old = plan.profile || {}, p = op.profile || {}, list = (v, n, len) => (Array.isArray(v) ? v : String(v || '').split(/\n|,/)).map(x => str(x, len)).filter(Boolean).slice(0, n);
      plan.profile = { vision: str(p.vision, 600), mission: str(p.mission, 600), values: list(p.values, 20, 60), style: STYLES[p.style] ? p.style : 'echipa',
        roles: Object.fromEntries(['coordinator', 'leader', 'member'].map(k => [k, str(p.roles?.[k], 30) || { coordinator: 'Coordonator', leader: 'Lider', member: 'Voluntar' }[k]])),
        stages: list(p.stages, 12, 40), modules: Object.fromEntries(Object.keys(MODULES).map(k => [k, p.modules?.[k] !== false])), on: onList(p.on) };
      const gw = str(p.groupWord ?? old.groupWord, 30); if (gw) plan.profile.groupWord = gw;   // 🏘 B6: what this church calls its groups
      const tl = toolsOf(p.tools ?? old.tools);             // a page that does not send the tools keeps them; only what differs from the start is stored
      for (const [k, T] of Object.entries(TOOLS)) if (T.free) {   // 🩺 a new criterion gets its own id (its notes stay with it when the list is reordered)
        const raw = Array.isArray(p.tools?.[k]?.parts) ? p.tools[k].parts : null, used = new Set();
        if (raw) tl[k].parts = raw.map(y => [str(y?.id, 12), str(y?.name, 60), str(y?.sub, 160)]).filter(q => q[1]).slice(0, T.max).map(([cid, name, sub]) => { cid = cid && !used.has(cid) ? cid : 'c' + id().slice(0, 8); used.add(cid); return [cid, name, sub]; });
      }
      const diff = Object.fromEntries(Object.entries(tl).map(([k, x]) => [k, TOOLS[k].free ? { ...(x.on !== !TOOLS[k].off ? { on: x.on } : {}), ...(x.parts.length ? { parts: x.parts.map(([cid, name, sub]) => ({ id: cid, name, sub })) } : {}) }
        : { ...(x.on ? {} : { on: false }), ...(x.parts.some((q, i) => q[1] !== TOOLS[k].parts[i][1] || q[2] !== TOOLS[k].parts[i][2]) ? { parts: x.parts.map(([, name, sub]) => ({ name, sub })) } : {}) }]).filter(([, x]) => Object.keys(x).length));
      if (Object.keys(diff).length) plan.profile.tools = diff;
      { const md = Number(p.meetDay ?? old.meetDay); if (Number.isInteger(md) && md >= 0 && md <= 6 && md !== 2) plan.profile.meetDay = md; }   // 📋 the day of the weekly team meeting (Tuesday is not stored)
      break;
    }
    case 'saveTemplate': {
      plan.templates = templatesOf(plan); const t = cleanTemplate(op.template || {});
      if (!t.fields.length) return 'Scrie cel puțin o rubrică';
      const i = plan.templates.findIndex(x => x.id === t.id); if (i >= 0) plan.templates[i] = t; else { if (plan.templates.length >= 60) return 'Prea multe șabloane'; plan.templates.push(t); }
      op.template = t; break;
    }
    case 'deleteTemplate': plan.templates = templatesOf(plan).filter(t => t.id !== op.id); break;
    case 'importTemplates': {                              // 📥 from another church: always new copies, never over ours
      const list = (op.templates || []).slice(0, 30).map(t => cleanTemplate({ ...t, id: '' })).filter(t => t.fields.length);
      if (!list.length) return 'Fișierul nu are șabloane';
      plan.templates = [...templatesOf(plan), ...list].slice(0, 60); op.added = list.length; break;
    }
    case 'deleteResource': plan.resources = (plan.resources || []).filter(r => r.id !== op.id); break;
    case 'resourceDone': {                                // ✓ „am parcurs-o”: by the person it was given to, or by the leader
      const r = (plan.resources || []).find(x => x.id === op.id), g = r?.given?.find(x => x.person === op.person);
      if (!g) return 'Materialul nu i-a fost dat acestui om';
      if (op.done === false) { delete g.done; delete g.doneAt; } else { g.done = true; g.doneAt = new Date().toISOString(); }
      break;
    }
    // 🌱 etapa 9b: a new person's path into a department, from the church's „integrare” template. The leader ticks the steps
    // and decides when the person is integrated; Reverb only keeps the record (no score, no ranking).
    case 'startPath': {
      plan.paths ||= []; const x = op.path || {};
      const v = (plan.volunteers || []).find(y => y.id === x.person); if (!v) return 'Alege omul';
      const d = (plan.departments || []).find(y => y.id === x.dept); if (!d) return 'Alege departamentul';
      if (plan.paths.some(q => q.person === v.id && q.dept === d.id && q.state === 'activ')) return 'Omul are deja un parcurs în departamentul acesta';
      const T = templatesOf(plan).filter(t => t.kind === 'integrare'), t = T.find(y => y.id === x.template) || T[0] || STARTER_TEMPLATES.find(y => y.kind === 'integrare');
      const mentor = (plan.volunteers || []).some(y => y.id === x.mentor && y.id !== v.id) ? x.mentor : '';
      const clean = { id: id(), dept: d.id, person: v.id, template: t.id, name: t.name, steps: t.fields.map(f => ({ t: f })), mentor,
        start: /^\d{4}-\d{2}-\d{2}$/.test(x.start || '') ? x.start : new Date().toISOString().slice(0, 10), state: 'activ', at: new Date().toISOString() };
      if (!mentor) delete clean.mentor;
      plan.paths.push(clean); op.path = clean;
      if (x.give) for (const r of (plan.resources || []).filter(r => r.dept === d.id)) { r.given ||= []; if (!r.given.some(g => g.person === v.id) && r.given.length < 200) r.given.push({ person: v.id }); }
      break;
    }
    case 'savePath': {                                    // the mentor and the leader's note
      const q = (plan.paths || []).find(y => y.id === op.path?.id); if (!q) return 'Parcursul nu mai există';
      const x = op.path; if ('mentor' in x) { if ((plan.volunteers || []).some(y => y.id === x.mentor && y.id !== q.person)) q.mentor = x.mentor; else delete q.mentor; }
      if ('note' in x) { const n = str(x.note, 2000); if (n) q.note = n; else delete q.note; }
      break;
    }
    case 'pathStep': {
      const q = (plan.paths || []).find(y => y.id === op.id), st = q?.steps?.[op.i]; if (!st) return 'Pasul nu există';
      if (op.done === false) { delete st.done; delete st.at; } else { st.done = true; st.at = new Date().toISOString(); }
      break;
    }
    case 'pathEnd': {                                     // ✓ the leader says „e integrat”, ⏸ stops it, or takes it up again
      const q = (plan.paths || []).find(y => y.id === op.id); if (!q) return 'Parcursul nu mai există';
      if (!['integrat', 'oprit', 'activ'].includes(op.state)) return 'Stare necunoscută';
      if (op.state === 'activ' && (plan.paths || []).some(y => y !== q && y.person === q.person && y.dept === q.dept && y.state === 'activ')) return 'Omul are deja un parcurs în departamentul acesta';
      q.state = op.state; if (op.state === 'activ') { delete q.end; delete q.by; } else { q.end = new Date().toISOString().slice(0, 10); const b = str(op.by, 80); if (b) q.by = b; else delete q.by; }
      break;
    }
    case 'deletePath': plan.paths = (plan.paths || []).filter(y => y.id !== op.id); break;
    case 'autoAssign': { const s = svc(); if (!s) return 'Serviciul nu există'; op.filled = autoAssign(plan, s, op.department || ''); break; }
    // 📣 a word from the pastor / leader to the team: everyone, the people of one service, or one department.
    // It shows on each person's own page; the WhatsApp sending stays a click of the leader (free).
    // ⚡ etapa 12: an automation switched on or off (all off from the factory) and a proposal answered (its key is kept, so
    // the same proposal never comes back and nothing is sent twice)
    case 'setAutomation': {
      if (!AUTOMATIONS.some(a => a.id === op.id)) return 'Nu știu automatizarea asta';
      plan.automations ||= {}; plan.automations[op.id] = { on: !!op.on, at: new Date().toISOString() }; break;
    }
    case 'autoDone': {
      const key = str(op.key, 120); if (!key) return 'Lipsește propunerea';
      plan.autoDone ||= []; if (plan.autoDone.some(x => x.key === key)) return 'Propunerea a fost deja hotărâtă.';
      plan.autoDone.push({ key, how: op.how === 'nu' ? 'nu' : 'aprobat', at: new Date().toISOString() }); plan.autoDone = plan.autoDone.slice(-400); break;
    }
    case 'saveMessage': {
      plan.messages ||= [];
      const m = op.message || {}; if (!str(m.text, 2000)) return 'Scrie mesajul';
      const to = ['all', 'service', 'dept'].includes(m.to) ? m.to : 'all';
      plan.messages.unshift({ id: id(), text: str(m.text, 2000), from: str(m.from, 80), to, ref: str(m.ref, 40), at: new Date().toISOString() });
      plan.messages = plan.messages.slice(0, 100);
      break;
    }
    // 🎯 the year's goals: a number to reach (e.g. 52 people told about Jesus), how far we are, and whether it is about people or programs
    case 'saveGoal': {
      plan.goals ||= []; const g = op.goal || {}; if (!str(g.text)) return 'Scrie obiectivul';
      const clean = { id: g.id || id(), text: str(g.text, 200), target: g.target === null || g.target === '' || g.target === undefined ? null : Math.max(1, Math.min(100000, Number(g.target) || 1)),
        done: Math.max(0, Math.min(100000, Number(g.done) || 0)), unit: str(g.unit, 30), focus: ['oameni', 'programe'].includes(g.focus) ? g.focus : '', year: Number(g.year) || new Date().getFullYear(),
        code: str(g.code, 20), period: str(g.period, 10), indicator: str(g.indicator, 200), status: YSTATUS.includes(g.status) ? g.status : '', stages: (g.stages || []).map(x => str(x, 4)).slice(0, 4),
        owner: str(g.owner, 60), due: /^\d{4}-\d{2}-\d{2}$/.test(g.due || '') ? g.due : '' };   // 🎯 SMART: who answers for it, and until when
      // 🏠 N6b: the department it belongs to ('' = the whole church) and its work plan, answered on the church's „plan” template
      // rubrics (a page that does not know these fields keeps the old values)
      const was = plan.goals.find(x => x.id === clean.id) || {};
      // 📈 N6b: how far the goal was on each day it changed (one point a day, the last 60), for the charts in time
      const hist = (Array.isArray(was.hist) ? was.hist : []).filter(h => /^\d{4}-\d{2}-\d{2}$/.test(h?.d)).slice(-60), today = new Date().toISOString().slice(0, 10);
      if (!was.id || was.done !== clean.done) { const i2 = hist.findIndex(h => h.d === today); if (i2 >= 0) hist[i2] = { d: today, v: clean.done }; else hist.push({ d: today, v: clean.done }); }
      if (hist.length) clean.hist = hist.slice(-60);
      const dept = g.dept !== undefined ? str(g.dept, 40) : was.dept; if (dept && plan.departments.some(d => d.id === dept)) clean.dept = dept;
      const work = g.work !== undefined ? g.work : was.work;
      if (work && typeof work === 'object') { const w = Object.fromEntries(Object.entries(work).slice(0, 20).map(([k, v]) => [str(k, 80), str(v, 1500)]).filter(([k, v]) => k && v)); if (Object.keys(w).length) clean.work = w; }
      // 🔎 23 Dec 2026: the goal's own SWOT (what helps it, what holds it back): a few short lines for each letter
      const sw = g.swot !== undefined ? g.swot : was.swot;
      if (sw && typeof sw === 'object') { const S = Object.fromEntries(['s', 'w', 'o', 't'].map(k => [k, (Array.isArray(sw[k]) ? sw[k] : []).map(x => str(x, 160)).filter(Boolean).slice(0, 6)]));
        if (Object.values(S).some(l => l.length)) clean.swot = S; }
      if (was.session) clean.session = was.session;   // 📒 born in a work session
      const from = g.from !== undefined ? g.from : was.from;   // 🧰 B4: born from a row of an analysis tool (SWOT: which list, which row)
      if (from && typeof from === 'object' && Object.hasOwn(TOOLS, from.tool) && str(from.text, 240)) clean.from = { tool: from.tool, k: str(from.k, 12), text: str(from.text, 240) };
      const i = plan.goals.findIndex(x => x.id === clean.id); if (i >= 0) plan.goals[i] = clean; else plan.goals.push(clean);
      break;
    }
    // 📅 the church's year plan (theme, periods, stages, series, goals, activities): imported from the pastor's document
    case 'importYear': {
      const d = op.data || {}; if (!d.perioade || !d.obiective) return 'Nu recunosc planul anului (lipsește partea JSON).';
      const L = (a, n = 40) => (Array.isArray(a) ? a : []).slice(0, n);
      // two shapes of the same document: the first one (one year, flat) and the 2026–2030 one (the church as an object, several years)
      const B = d.biserica && typeof d.biserica === 'object' ? d.biserica : { nume: d.biserica, viziune: d.viziune, misiune: d.misiune, valori: d.valori, serviciu: d.serviciu };
      const day = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '', today0 = new Date().toISOString().slice(0, 10);
      const years = L(d.plan_multianual?.ani, 10).map(y => ({ id: str(y.id, 6), start: day(y.start), end: day(y.sfarsit), theme: str(y.tema, 120), water: str(y.apa, 60), verse: str(y.verset, 60),
        stages: L(y.etape, 4).map(x => str(x, 4)), status: YSTATUS.includes(y.status) ? y.status : '' }));
      const nowY = years.find(y => y.start <= today0 && today0 <= y.end) || years.find(y => y.status === 'in_curs') || years[0];
      const link = [d.serie_discipline?.jurnal_online, B.jurnal_online].find(u => /^https:\/\//.test(u || '')) || '';
      plan.year = {
        church: str(B.nume, 120).replace(/\s+(din\s+)?Pe[șs]tera$/i, ''), year: nowY ? nowY.start.slice(0, 4) + '–' + nowY.end.slice(0, 4) : str(d.an, 20), theme: nowY?.theme || str(d.tema, 120), vision: str(B.viziune, 600), mission: str(B.misiune, 300),
        service: { day: str(B.serviciu?.zi, 20), time: /^\d{1,2}:\d{2}$/.test(B.serviciu?.ora) ? B.serviciu.ora : '' },
        stages: L(d.etape, 8).map(e => ({ id: str(e.id, 4), name: str(e.nume, 40), desc: str(e.descriere, 80), color: /^#[0-9a-f]{6}$/i.test(e.culoare) ? e.culoare : '#888888' })),
        values: L(B.valori, 20).map(v => str(v, 60)),
        // a period without its own stages takes the stages of its year
        periods: L(d.perioade, 30).map(p => ({ id: str(p.id, 6), name: str(p.nume, 80), start: str(p.start, 10), end: str(p.sfarsit, 10), year: str(p.an, 6), status: YSTATUS.includes(p.status) ? p.status : '',
          stages: (p.etape ? L(p.etape, 4) : years.find(y => y.id === p.an)?.stages || []).map(x => str(x, 4)) })),
        // 🌊 the plan over several years (theme, image and verse of each year), what we measure, the tools and the moments that come back every year
        long: years.length ? { name: str(d.plan_multianual.nume, 80), image: str(d.plan_multianual.imagine, 160), verse: str(d.plan_multianual.verset, 60), now: nowY.id } : null,
        years,
        indicators: L(d.indicatori, 40).map(i => ({ code: str(i.id, 20), text: str(i.titlu, 160), source: str(i.sursa, 120), year: str(i.an, 6), target: i.tinta == null ? null : Number(i.tinta) || null })),
        resources: L(d.resurse, 40).map(r => ({ code: str(r.id, 20), text: str(r.titlu, 160), where: str(r.unde, 200), status: YSTATUS.includes(r.status) ? r.status : '' })),
        moments: L(d.momente_anuale, 24).map(m => ({ month: Math.max(1, Math.min(12, Number(m.luna) || 1)), text: str(m.titlu, 160) })),
        series: d.serie_discipline ? { name: str(d.serie_discipline.nume, 80), period: str(d.serie_discipline.perioada, 6), link: str(link, 200),
          weeks: L(d.serie_discipline.saptamani, 60).map(w => ({ n: Number(w.nr) || 0, date: str(w.data, 10), discipline: str(w.disciplina, 80), title: str(w.titlu, 120), text: str(w.text, 60), verse: str(w.verset, 60),
            memory: str(w.verset_memorat, 60), motto: str(w.de_tinut_minte, 120), stages: L(w.etape, 4).map(x => str(x, 4)), status: YSTATUS.includes(w.status) ? w.status : '' })) } : null,
        rhythm: L(d.ritm_saptamanal, 12).map(r => ({ day: str(r.zi, 40), what: str(r.ce, 200) })),
        prayer: L(d.grupuri_rugaciune, 14).map(x => str(x, 60)),
        questions: L(d.intrebari_deschise || d.decizii_deschise, 30).map(x => str(x, 300)),
        decisions: !d.intrebari_deschise && !!d.decizii_deschise,
        importedAt: new Date().toISOString(),
      };
      // goals and activities keep their codes (OBJ-1.2, ACT-1.07): a second import updates them instead of doubling
      plan.goals ||= [];
      for (const o of L(d.obiective, 120)) {
        const old = plan.goals.find(g => g.code === o.id), per = plan.year.periods.find(p => p.id === o.perioada);
        applyPlanOp(plan, { op: 'saveGoal', goal: { ...(old || {}), id: old?.id, text: o.titlu, target: o.tinta ?? old?.target ?? null, done: old?.done || 0, unit: old?.unit || '',
          code: o.id, period: o.perioada, indicator: o.indicator, status: o.status, stages: per?.stages || [], focus: old?.focus || (per?.stages || []).some(x => x === 'C' || x === 'T') ? 'oameni' : old?.focus || '' } });
      }
      for (const a of L(d.activitati, 240)) {
        const old = plan.tasks.find(t => t.code === a.id), goal = plan.goals.find(g => g.code === a.obiectiv);
        applyPlanOp(plan, { op: 'saveTask', task: { ...(old || {}), id: old?.id, text: a.titlu, code: a.id, period: a.perioada, status: a.status, when: str(a.data, 20),
          due: /^\d{4}-\d{2}-\d{2}$/.test(a.data || '') ? a.data : old?.due || '', done: a.status === 'realizat' || !!old?.done, goal: goal?.id || '', focus: old?.focus || '' } });
      }
      // the coming Sundays of the series become services with the sermon ready (past ones stay history)
      const [hh, mm] = (plan.year.service.time || '10:00').split(':').map(Number), today = new Date().toISOString().slice(0, 10);
      op.created = 0;
      for (const w of plan.year.series?.weeks || []) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(w.date) || w.date < today) continue;
        const notes = [w.text && 'Text: ' + w.text, w.verse && 'Versetul: ' + w.verse, w.memory && 'De memorat: ' + w.memory, w.motto && 'De ținut minte: ' + w.motto].filter(Boolean).join('\n');
        const title = `${w.discipline}${w.title ? ': ' + w.title : ''}`;
        let sv = plan.services.find(x => x.date.slice(0, 10) === w.date);
        if (!sv) {
          const at = localTime(w.date, hh, mm, op.tz || 'Europe/Bucharest');
          sv = { id: id(), date: at.toISOString(), title: `Duminică · ${w.discipline}`, status: 'draft', items: [], assignments: {}, series: w.n };
          sv.items = [{ id: id(), kind: 'other', title: 'Închinare (cântările se aleg)', minutes: 20 }, { id: id(), kind: 'sermon', title, minutes: 35, notes, stages: w.stages },
            { id: id(), kind: 'other', title: 'Momentul „În sală”', minutes: 10 }, { id: id(), kind: 'announcement', title: 'Foaia de jurnal și provocarea săptămânii', minutes: 5 }];
          plan.services.push(sv); op.created++;
        } else {
          const it = sv.items.find(x => x.kind === 'sermon');
          if (it) { if (!it.notes) it.notes = notes; if (!it.title || /^predic/i.test(it.title)) it.title = title; it.stages = w.stages; }
        }
      }
      plan.services.sort((a, b) => a.date.localeCompare(b.date));
      break;
    }
    // 🧭 the leaders' SWOT of the plan: four short lists, written by people; „src” tells where a line came from (date = counted
    // from the plan and accepted by a leader, ai = the assistant's suggestion a leader accepted)
    case 'saveSwot': {
      const w = op.swot || {}, L = a => (Array.isArray(a) ? a : []).map(x => ({ id: str(x?.id, 40) || id(), text: str(x?.text, 240), src: ['date', 'ai'].includes(x?.src) ? x.src : '' })).filter(x => x.text).slice(0, 14);
      plan.swot = { s: L(w.s), w: L(w.w), o: L(w.o), t: L(w.t), updatedAt: new Date().toISOString() };
      break;
    }
    // 🪜 the card of a stage of discipleship (the owner's vision document, 22 Dec 2026): for whom the stage is, where it happens,
    // with what, how long it takes, who coordinates. Kept by the stage's id; an empty card is taken out. Travels between the
    // church's computers, like the work pages.
    case 'saveStageCard': {
      const sid = String(op.id ?? ''); if (!/^[\w-]{1,8}$/.test(sid)) return 'Alege pasul';
      const c = Object.fromEntries(STAGE_CARD.map(([k]) => [k, str(op.card?.[k], 400)]).filter(([, v]) => v));
      const all = { ...(plan.stageCards || {}) }; if (Object.keys(c).length) all[sid] = c; else delete all[sid];
      if (Object.keys(all).length > 12) return 'Sunt prea multe fișe: scoate una veche';
      plan.stageCards = all; break;
    }
    // 🩺 B5: a round of „Sănătatea bisericii” (e.g. „Decembrie 2026”); the leaders give each criterion a note 1–5, without a name
    case 'healthRound': {
      plan.health ||= [];
      if (op.remove) { plan.health = plan.health.filter(r => r.id !== op.remove); break; }
      const name = str(op.name, 60); if (!name) return 'Scrie numele rundei';
      if (plan.health.length >= 40) return 'Prea multe runde';
      const r = { id: id(), name, date: /^\d{4}-\d{2}-\d{2}$/.test(op.date || '') ? op.date : new Date().toISOString().slice(0, 10), votes: {} };
      plan.health.push(r); op.round = r; break;
    }
    case 'healthVote': {
      const r = (plan.health || []).find(z => z.id === op.id); if (!r) return 'Runda nu există';
      const crit = toolsOf(plan.profile?.tools).sanatate.parts, v = Number(op.value);
      if (!crit.some(([cid]) => cid === op.crit) || !(v >= 1 && v <= 5)) return 'Notă greșită';
      const V = r.votes[op.crit] ||= []; if (V.length >= 100) return 'Prea multe note'; V.push(Math.round(v)); break;
    }
    case 'saveGroup': {                                   // 🏘 B6: a group (house group, discipleship group): people from the same list as the teams
      plan.groups ||= []; const g = op.group || {}, old = plan.groups.find(x => x.id === g.id), has = v => plan.volunteers.some(x => x.id === v);
      const name = str(g.name ?? old?.name, 60); if (!name) return 'Scrie numele grupului';
      if (!old && plan.groups.length >= 200) return 'Prea multe grupuri';
      const who = k => { const v = g[k] === undefined ? old?.[k] : g[k]; return v && has(v) ? v : ''; };
      const n = { id: old?.id || id(), name, leader: who('leader'), helper: who('helper'), over: who('over'),
        day: [0, 1, 2, 3, 4, 5, 6].includes(Number((g.day ?? old?.day) === '' ? NaN : g.day ?? old?.day)) ? Number(g.day ?? old?.day) : '',
        time: /^\d{2}:\d{2}$/.test(g.time ?? old?.time ?? '') ? g.time ?? old.time : '', place: str(g.place ?? old?.place, 80),
        seats: Math.min(200, Math.max(0, Math.round(Number(g.seats ?? old?.seats) || 0))),
        members: [...new Set((Array.isArray(g.members) ? g.members : old?.members || []).filter(v => has(v) || OUT_ID.test(v)))].slice(0, 100), meets: old?.meets || [] };
      n.members = n.members.filter(v => v !== n.leader && v !== n.helper);
      if (old) Object.assign(old, n); else plan.groups.push(n); op.group = { ...g, id: n.id }; break;
    }
    case 'deleteGroup': plan.groups = (plan.groups || []).filter(g => g.id !== op.id); break;
    case 'forgetPerson': {                                // 🗑 B7: a person of the church list (not of the teams) asked to be forgotten: out of every group and sheet
      if (!OUT_ID.test(op.id || '')) return 'Om necunoscut';
      for (const g of plan.groups || []) { g.members = g.members.filter(x => x !== op.id); for (const m of g.meets || []) m.present = m.present.filter(x => x !== op.id); }
      break;
    }
    case 'restoreGroup': { const g = op.group; if (!g?.id || !g.name || (plan.groups ||= []).some(x => x.id === g.id)) return 'Grupul nu poate fi adus înapoi'; plan.groups.push(structuredClone(g)); break; }
    case 'groupMeet': {                                   // ✅ who came, ticked by the group's leader (one sheet per day)
      const g = (plan.groups || []).find(x => x.id === op.id); if (!g) return 'Grupul nu există';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(op.date || '')) return 'Dată greșită';
      g.meets = (g.meets || []).filter(m => m.date !== op.date);
      if (!op.remove) { const ok = new Set([g.leader, g.helper, ...g.members].filter(Boolean));
        g.meets.push({ date: op.date, present: [...new Set((Array.isArray(op.present) ? op.present : []).filter(v => ok.has(v)))], ...(Number(op.guests) > 0 ? { guests: Math.min(99, Math.round(Number(op.guests))) } : {}), ...(str(op.note, 200) ? { note: str(op.note, 200) } : {}) });
        g.meets.sort((a, b) => a.date < b.date ? -1 : 1); g.meets = g.meets.slice(-150); }
      break;
    }
    case 'deleteGoal': plan.goals = (plan.goals || []).filter(g => g.id !== op.id); break;
    case 'deleteMessage': plan.messages = (plan.messages || []).filter(m => m.id !== op.id); break;
    case 'grantAccess': case 'dropAccess': {              // 🔑 B7: one zone opened (or closed) to one person
      const v = plan.volunteers.find(x => x.id === op.person); if (!v) return 'Omul trebuie să fie întâi la Voluntari';
      if (!Object.hasOwn(ACCESS, op.zone)) return 'Zonă necunoscută';
      const dept = op.zone === 'oameni' ? '' : str(op.dept, 60); if (dept && !plan.departments.some(d => d.id === dept)) return 'Departamentul nu există';
      const rest = (v.access || []).filter(a => !(a.zone === op.zone && a.dept === dept));
      if (op.op === 'grantAccess') { if (rest.length >= 20) return 'Prea multe accese pentru un om'; rest.push({ zone: op.zone, dept, by: str(op.by, 60), at: new Date().toISOString().slice(0, 10) }); }
      if (rest.length) v.access = rest; else delete v.access;
      op.dept = dept; break;
    }
    case 'deleteVolunteer': {
      plan.volunteers = plan.volunteers.filter(v => v.id !== op.id);
      for (const s of plan.services) for (const k of Object.keys(s.assignments)) if (s.assignments[k].volunteer === op.id) delete s.assignments[k];
      for (const s of plan.services) if (s.no) { s.no = s.no.filter(x => x !== op.id); if (!s.no.length) delete s.no; }
      for (const g of plan.groups || []) { for (const k of ['leader', 'helper', 'over']) if (g[k] === op.id) g[k] = ''; g.members = g.members.filter(x => x !== op.id); for (const m of g.meets || []) m.present = m.present.filter(x => x !== op.id); }
      if (plan.paths) plan.paths = plan.paths.filter(q => q.person !== op.id).map(q => q.mentor === op.id ? (({ mentor, ...r }) => r)(q) : q);   // 🌱 his path goes with him
      break;
    }
    default: return 'Operație necunoscută';
  }
  plan.services.sort((a, b) => a.date.localeCompare(b.date));
  return null;
}

/** 🗓 What someone said for a day in "Când pot sluji" (he picks departments; the department's leader picks the post):
 *  'yes' (that department), 'other' (he offered another department that day), 'no' (inside the period he filled, not that day),
 *  '' (he said nothing about it). */
export function offerFor(v, day, departmentId, serviceId = '') {
  if (!v?.offerFrom || day < v.offerFrom || day > v.offerTo) return '';
  // one Sunday can hold several programs (10:00, 18:00…): his answer for that program first, else for the day
  const o = serviceId && v.offer?.['s:' + serviceId] !== undefined ? v.offer['s:' + serviceId] : v.offer?.[day];
  if (o === undefined) return '';                       // a program added after he answered: he said nothing about it
  return !o.length ? 'no' : o.includes(departmentId) ? 'yes' : 'other';
}

/** 🔋 Who serves on every Sunday of a month (no Sunday to just sit and be filled): [{ id, name, sundays }] for "YYYY-MM". */
export function noBreak(plan, ym) {
  const sundays = [...new Set(plan.services.filter(s => s.date.slice(0, 7) === ym && new Date(s.date).getDay() === 0).map(s => s.date.slice(0, 10)))];
  if (sundays.length < 3) return [];
  const on = {};
  for (const s of plan.services) {
    const d = s.date.slice(0, 10); if (!sundays.includes(d)) continue;
    for (const a of Object.values(s.assignments || {})) if (a.status !== 'declined' && a.status !== 'leave') (on[a.volunteer] ||= new Set()).add(d);
  }
  return Object.entries(on).filter(([, days]) => days.size === sundays.length)
    .map(([id]) => ({ id, name: plan.volunteers.find(v => v.id === id)?.name || '', sundays: sundays.length }));
}

/** ✦ Fill the empty places of a service fairly: people who can serve there, didn't block the day, are under their
 *  monthly limit and aren't already in this service; whoever served least in the last 8 weeks comes first.
 *  Returns the number of places filled. Nobody already placed is moved. */
export function autoAssign(plan, s, onlyDept = '') {
  const since = new Date(new Date(s.date).getTime() - 56 * 864e5).toISOString();
  const load = {};
  for (const x of plan.services) if (x.date >= since && x.date <= s.date) for (const a of Object.values(x.assignments)) load[a.volunteer] = (load[a.volunteer] || 0) + 1;
  let n = 0;
  for (const d of plan.departments) {
    if (onlyDept && d.id !== onlyDept && d.name !== onlyDept) continue;
    for (const p of d.positions) for (let slot = 0; slot < needFor(s, p); slot++) {
      const key = `${p.id}#${slot}`; if (s.assignments[key]) continue;
      const inHere = new Set(Object.values(s.assignments).map(a => a.volunteer));
      // 🗓 who offered himself for this day in this department first; who said this day is not his, never; then the one who served least
      const day = s.date.slice(0, 10), rank = v => ({ yes: 0, '': 1, other: 2 }[offerFor(v, day, d.id, s.id)]);
      const pick = plan.volunteers.filter(v => v.positions.includes(p.id) && !inHere.has(v.id) && !(s.no || []).includes(v.id) && !cannotServe(plan, s, v.id, key) && offerFor(v, day, d.id, s.id) !== 'no')
        .sort((a, b) => rank(a) - rank(b) || (load[a.id] || 0) - (load[b.id] || 0) || a.name.localeCompare(b.name, 'ro'))[0];
      if (!pick) continue;
      s.assignments[key] = { volunteer: pick.id, status: 'pending', auto: true }; load[pick.id] = (load[pick.id] || 0) + 1; n++;
    }
  }
  return n;
}

/** 📊 the last months: tasks done, split into "oameni" (people) and "programe" (programs), plus how many were left open */
export function focusByMonth(plan, months = 6) {
  const out = [], now = new Date();
  for (let k = months - 1; k >= 0; k--) {
    const d = new Date(now.getFullYear(), now.getMonth() - k, 1), ym = d.toISOString().slice(0, 7);
    const t = (plan.tasks || []).filter(x => (x.doneAt || x.due || x.at || '').slice(0, 7) === ym);
    out.push({ month: ym, oameni: t.filter(x => x.done && x.focus === 'oameni').length, programe: t.filter(x => x.done && x.focus === 'programe').length,
      altele: t.filter(x => x.done && !x.focus).length, deschise: t.filter(x => !x.done).length });
  }
  return out;
}

/** a wall-clock time in a time zone (e.g. 17:00 in Bucharest, summer or winter) as a real moment */
export function localTime(day, h, m, tz) {
  const guess = new Date(`${day}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00Z`);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(guess).map(p => [p.type, p.value]));
  const shown = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute);
  return new Date(guess.getTime() - (shown - guess.getTime()));
}

/** Warnings for a service: same person twice, people marked away, empty positions. */
// 📣 the announcements of a service, written as a plain list (pasted from WhatsApp too) and shown as tidy cards:
// „•” lines are announcements, „-” or indented lines under them are details (e.g. the events of a month).
// From each line: a title, a detail (after „:”, „ – ” or in brackets), the days / dates / hours as chips, and an icon.
const MONTHS = 'ian|feb|mar|apr|mai|iun|iul|aug|sep|oct|noi|nov|dec';
const WHEN = new RegExp([
  `\\b\\d{1,2}(?:\\s*[-–]\\s*\\d{1,2})?\\s*(?:${MONTHS})[a-zăîâșț]*\\.?`,                     // 11 dec., 24-25 decembrie
  `\\b(?:ora\\s*)?\\d{1,2}[:.]\\d{2}\\b`, `\\bora\\s*\\d{1,2}\\b`,                              // ora 18:00, 17.30, ora 10
  '\\b(?:luni|marți|marti|miercuri|joi|vineri|sâmbătă|sambata|duminică|duminica)(?:\\s*(?:,|și|si)\\s*(?:luni|marți|marti|miercuri|joi|vineri|sâmbătă|sambata|duminică|duminica))*\\b'].join('|'), 'gi');
const ICONS = [[/rug[aă]ciun|s[ăa] ne rug[aă]m|post\b/i, '🙏'], [/cr[aă]ciun|na[sș]ter/i, '🎄'], [/colind|concert|cor\b|laud[aă]/i, '🎶'], [/botez|catehez/i, '💧'],
  [/prima dat[aă]|cadou|oaspe|vizitator/i, '🎁'], [/ospitalit|voluntar|nevoie de|oportunitat/i, '🤝'], [/sate|misiun|evangheliz|tab[aă]r[aă]/i, '🚐'],
  [/tiner|copii|[șs]coal[aă] duminical/i, '🧒'], [/femei|surori/i, '🌷'], [/b[aă]rba[tț]i|fra[tț]i/i, '🧔'], [/nunt[aă]|logodn/i, '💍'], [/[iî]nmorm|deces|condolean/i, '🕊'],
  [/colect|dona[tț]|ofert[aă]/i, '💝'], [/curs|studiu|seminar|conferin/i, '📖'], [/eveniment|program|calendar|luna/i, '📅']];
export function parseNews(text) {
  const lines = String(text || '').replace(/[⁠​ ]/g, ' ').split(/\r?\n/).filter(l => l.trim());
  const bullets = lines.some(l => /^\s*[•●▪◦*]/.test(l));
  const out = [];
  for (const raw of lines) {
    const ind = raw.match(/^\s*/)[0].replace(/\t/g, '    ').length, mark = raw.trim().match(/^([•●▪◦*]|[-–—]|\d{1,2}[.)])\s*/)?.[1] || '';
    const sub = out.length && (bullets ? /^[-–—◦]$/.test(mark) || (!mark && ind >= 2) : ind >= 2);
    const one = newsLine(raw.trim().replace(/^([•●▪◦*]|[-–—]|\d{1,2}[.)])\s*/, ''));
    if (!one.title) continue;
    if (sub) out[out.length - 1].sub.push(one); else out.push({ ...one, sub: [] });
  }
  for (const n of out) if (n.sub.length && !n.icon) n.icon = '📅';
  return out;
}
function newsLine(t) {
  let slide = false;
  t = t.replace(/\(([^)]*)\)/g, (m, x) => /slide|ppt|powerpoint|pdf|prezentare/i.test(x) ? (slide = true, '') : m).trim();
  const when = []; const keep = t;
  t = t.replace(WHEN, m => { when.push(m.replace(/^ora\s*/i, '').replace(/\.$/, '').replace(/(\d)\.(\d\d)/, '$1:$2').trim()); return ' '; });
  t = t.replace(/\(\s*[,;\s]*\)/g, ' ').replace(/\s*[,;]\s*(?=[,;.]|$)/g, '').replace(/\s+([,.;:])/g, '$1').replace(/\b(?:ora|la|pe|de)\s*[,.]?\s*$/i, '').replace(/[\s,;.–-]+$/, '').replace(/\s{2,}/g, ' ').trim();
  if (t.length < 3) { t = keep; when.length = 0; }                      // only a date: keep the line as written
  let title = t, detail = '';
  const m = t.match(/^(.{3,80}?)\s*(?::|\s[–—-]\s)\s*(.+)$/) || t.match(/^(.{3,}?)\s*\(([^)]+)\)\s*$/);
  if (m) { title = m[1].trim(); detail = m[2].trim(); }
  title = title.replace(/^[\s,;.–-]+|[\s,;:–-]+$/g, '');
  if (title) title = title[0].toUpperCase() + title.slice(1);
  return { title, detail, when: [...new Set(when)], slide, icon: (ICONS.find(([re]) => re.test(keep)) || [])[1] || '' };
}

export function serviceWarnings(plan, s) {
  const out = [];
  const day = s.date.slice(0, 10);
  const seen = new Map();
  for (const [key, a] of Object.entries(s.assignments)) {
    const v = plan.volunteers.find(x => x.id === a.volunteer); if (!v) continue;
    if (seen.has(v.id)) out.push(`${v.name} e pus de două ori`);
    seen.set(v.id, key);
    if ((v.away || []).includes(day)) out.push(`${v.name} a spus că lipsește în ziua asta`);
    else { const why = cannotServe(plan, s, v.id, key); if (why) out.push(why); }
    if (a.status === 'declined') out.push(`${v.name} a spus că nu poate`);
    if (a.status === 'leave') out.push(`${v.name} cere să fie scos (aprobă sau refuză)`);
  }
  let empty = 0;
  for (const { k } of placesOf(plan, s)) if (!s.assignments[k]) empty++;
  if (empty) out.push(`${empty} poziții neocupate`);
  return out;
}

/** 🧭 Everything a leader should look at, in ONE list (Planificare Next Level, etapa 8). Pure: plan + now → findings.
 *  { level 0 info · 1 yellow · 2 orange · 3 red, kind, text, why, serviceId?, volunteerId?, key? }, the most urgent first.
 *  Programs from today to `days` ahead; the same words on the church computer and in Reverb online. */
export function findings(plan, now = new Date(), days = 14) {
  const out = [], vname = id => plan.volunteers.find(v => v.id === id)?.name || '';
  const t0 = new Date(now); t0.setHours(0, 0, 0, 0);
  const left = s => { const d = new Date(s.date); d.setHours(0, 0, 0, 0); return Math.round((d - t0) / 864e5); };
  const live = plan.services.filter(s => !s.archived).sort((a, b) => a.date.localeCompare(b.date));
  const soon = live.filter(s => { const n = left(s); return n >= 0 && n <= days; });
  const posName = pid => plan.departments.flatMap(d => d.positions).find(p => p.id === pid)?.name || 'loc';
  for (const s of soon) {
    const u = urgency(s.date, now), seen = new Set();
    for (const [k, a] of Object.entries(s.assignments || {})) {
      const v = plan.volunteers.find(x => x.id === a.volunteer); if (!v) continue;
      const base = { serviceId: s.id, volunteerId: v.id, key: k };
      if (seen.has(v.id)) out.push({ ...base, level: 2, kind: 'double', text: `${v.name} e pus de două ori`, why: 'nu poate sta pe două posturi deodată' });
      seen.add(v.id);
      if ((v.away || []).includes(s.date.slice(0, 10))) out.push({ ...base, level: 3, kind: 'away', text: `${v.name} lipsește în ziua asta`, why: 'a blocat ziua; caută pe altcineva' });
      else { const why = cannotServe(plan, s, v.id, k); if (why) out.push({ ...base, level: 2, kind: 'limit', text: why, why: 'peste ce a cerut el' }); }
      if (a.status === 'leave') out.push({ ...base, level: Math.max(2, u), kind: 'leave', text: `${v.name} cere să fie scos (${posName(k.split('#')[0])})`, why: 'aprobă sau refuză' });
      if (a.status === 'pending' && u) out.push({ ...base, level: u, kind: 'pending', text: `${v.name} n-a răspuns (${posName(k.split('#')[0])})`, why: u === 3 ? 'programul e mâine sau azi' : `mai sunt ${left(s)} zile` });
    }
    if (s.end && s.items?.length) {                     // ⏱ longer than the hour it should end (the same colours as the timer: timeLevel)
      const st = new Date(s.date), [eh, em] = s.end.split(':').map(Number), planned = ((eh * 60 + em) - (st.getHours() * 60 + st.getMinutes())) * 60;
      const used = s.items.reduce((t, x) => t + (+x.minutes || 0), 0) * 60, tl = planned > 0 ? timeLevel(used, planned) : 0;
      if (tl >= 2) out.push({ serviceId: s.id, level: tl === 3 ? 2 : 1, kind: 'long', text: tl === 3 ? `${s.title} durează ${Math.round(used / 60)} min: trece de ora ${s.end}` : `${s.title} e aproape plin (${Math.round(used / 60)} din ${Math.round(planned / 60)} min)`,
        why: tl === 3 ? `cu ${Math.round((used - planned) / 60)} min peste; scurtează un moment` : 'mai e loc de puțin' });
    }
    const free = placesOf(plan, s).filter(x => !s.assignments?.[x.k] || s.assignments[x.k].status === 'declined');
    if (free.length && left(s) <= 7) out.push({ serviceId: s.id, level: Math.max(1, u), kind: 'empty', text: `${free.length} ${free.length === 1 ? 'loc liber' : 'locuri libere'} la ${s.title}`, why: (n => n.slice(0, 3).join(', ') + (n.length > 3 ? '…' : ''))([...new Set(free.map(x => x.p.name))]) });
  }
  // 🆕 a post empty in 3 programs in a row (from last week on): it needs a person, not a reminder. Only posts the church
  //    really uses (someone was ever put there), all in ONE line, so a church that never plans „Camera 2” is not flooded.
  const used = new Set(plan.services.flatMap(s => Object.keys(s.assignments || {}).map(k => k.split('#')[0])));
  const run = live.filter(s => left(s) >= -7).slice(0, 6), gone = [];
  for (const d of plan.departments) for (const p of d.positions) {
    if (!used.has(p.id)) continue;
    let n = 0, best = 0;
    for (const s of run) { const need = needFor(s, p), have = Object.entries(s.assignments || {}).filter(([k, a]) => k.startsWith(p.id + '#') && a.status !== 'declined').length;
      n = need && have < need ? n + 1 : 0; best = Math.max(best, n); }
    if (best >= 3) gone.push(p.name);
  }
  if (gone.length) out.push({ level: 1, kind: 'emptyRun', posts: gone, text: gone.length === 1 ? `${gone[0]} e gol de 3 programe sau mai mult la rând` : `${gone.length} posturi goale de 3 programe sau mai mult la rând`,
    why: (gone.length > 1 ? gone.slice(0, 4).join(', ') + (gone.length > 4 ? '…' : '') + ': ' : '') + 'au nevoie de un om nou sau de un înlocuitor format' });
  // 🆕 who said „nu pot” 3 times or more in the last 8 weeks: a talk, never a score
  const since = new Date(t0.getTime() - 56 * 864e5).toISOString(), no = {};
  for (const s of live) if (s.date >= since) for (const a of Object.values(s.assignments || {})) if (a.status === 'declined') no[a.volunteer] = (no[a.volunteer] || 0) + 1;
  for (const [id, n] of Object.entries(no)) if (n >= 3 && vname(id)) out.push({ volunteerId: id, level: 0, kind: 'declines', text: `${vname(id)} a spus „nu pot” de ${n} ori în ultimele 8 săptămâni`, why: 'poate are nevoie de alt post sau de o pauză; întreabă-l' });
  // 🔋 no Sunday off this month or the next
  for (const k of [0, 1]) { const d = new Date(t0.getFullYear(), t0.getMonth() + k, 1), m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    for (const x of noBreak(plan, m)) out.push({ volunteerId: x.id, level: 1, kind: 'tired', text: `${x.name || vname(x.id)} slujește în toate cele ${x.sundays} duminici din ${d.toLocaleDateString('ro-RO', { month: 'long' })}`, why: 'dă-i o duminică liberă' }); }
  // 🧭 B2: each row says which domain it comes from (the map in docs/BISERICA.md): the service rows are Închinare's, the rest Oameni's
  for (const f of out) f.domain = f.serviceId ? 'Închinare' : 'Oameni';
  return out.sort((a, b) => b.level - a.level);
}

/** ☀️ B2 (docs/BISERICA.md): „Azi”, the home page of Planificare. The next service (who has not answered yet, the places still
 *  free), what is to do this week (tasks late or due in the next 7 days), the decisions still open, where we are in the plan
 *  (today's period of the year plan and its goals). „Ce cere atenție” is NOT here: it is findings(), the same rows as „Azi” on
 *  the phone (one source). Ids, counts and names of posts only; the page puts the people's names. */
export function todayOf(plan, now = new Date()) {
  const pad = x => String(x).padStart(2, '0'), isoD = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = isoD(new Date(now)), week = isoD(new Date(new Date(now).getTime() + 7 * 864e5));
  const posName = pid => (plan.departments || []).flatMap(d => d.positions).find(p => p.id === pid)?.name || 'loc';
  const s = (plan.services || []).filter(x => !x.archived && x.date.slice(0, 10) >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  let next = null;
  if (s) {
    const A = s.assignments || {}, P = placesOf(plan, s);
    next = { id: s.id, title: s.title, date: s.date, places: P.length,
      confirmed: P.filter(x => A[x.k]?.volunteer && A[x.k].status === 'confirmed').length,
      waiting: P.filter(x => A[x.k]?.volunteer && ['pending', 'leave'].includes(A[x.k].status || 'pending')).map(x => ({ key: x.k, volunteerId: A[x.k].volunteer, post: posName(x.k.split('#')[0]), leave: A[x.k].status === 'leave' })),
      free: P.filter(x => !A[x.k]?.volunteer || A[x.k].status === 'declined').map(x => x.p.name) };
  }
  const tasks = (plan.tasks || []).filter(t => !t.done && t.due && t.due <= week).sort((a, b) => a.due.localeCompare(b.due))
    .map(t => ({ id: t.id, text: t.text, who: t.who || '', due: t.due, late: t.due < today, dept: t.dept || '', goal: t.goal || '' }));
  const decisions = (plan.meetings || []).flatMap(m => (m.decisions || []).filter(x => !x.closed).map(x => ({ meeting: m.id, title: m.title, date: m.date, text: x.text })))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const per = (plan.year?.periods || []).find(p => p.start <= today && today <= p.end) || null;
  const G = (plan.goals || []).filter(g => per ? g.period === per.id : String(g.year) === today.slice(0, 4));
  const reached = g => g.status === 'realizat' || (g.target ? g.done >= g.target : false);
  const span = per ? Math.max(1, Math.round((Date.parse(per.end) - Date.parse(per.start)) / 864e5) + 1) : 0;
  return { today, next, tasks, decisions,
    plan: { period: per ? { id: per.id, name: per.name, start: per.start, end: per.end, day: Math.round((Date.parse(today) - Date.parse(per.start)) / 864e5) + 1, days: span } : null,
      theme: plan.year?.theme || '', goals: G.map(g => ({ id: g.id, text: g.text, done: g.done, target: g.target, unit: g.unit || '', reached: reached(g) })), reached: G.filter(reached).length, total: G.length } };
}

/** 📊 Etapa 10a: the numbers of each department for a period, ONLY from the data (no score per person, no ranking).
 *  from / to = 'YYYY-MM-DD' (to included). → [{ id, name, services, places, filled, confirmed, people, newPeople, noBackup[], tasksDone, tasksOpen, resGiven, resDone }] */
/** 📝 etapa 10b: the period of a sheet ('luna' | 'trim' | 'an') that holds the day `d`, and the one before it. Days as YYYY-MM-DD. */
export function reviewPeriod(per, d = new Date(), back = 0) {
  const y = d.getFullYear(), m = d.getMonth(), pad = x => String(x).padStart(2, '0'), iso = z => `${z.getFullYear()}-${pad(z.getMonth() + 1)}-${pad(z.getDate())}`;
  const [a, b] = per === 'an' ? [new Date(y - back, 0, 1), new Date(y - back, 11, 31)] : per === 'trim' ? [new Date(y, m - m % 3 - 3 * back, 1), new Date(y, m - m % 3 - 3 * back + 3, 0)] : [new Date(y, m - back, 1), new Date(y, m - back + 1, 0)];
  const label = per === 'an' ? String(a.getFullYear()) : per === 'trim' ? `trimestrul ${Math.floor(a.getMonth() / 3) + 1}, ${a.getFullYear()}` : a.toLocaleDateString('ro-RO', { month: 'long', year: 'numeric' });
  return { per, from: iso(a), to: iso(b), label };
}
/** the department's sheet for a period, and the one it wrote last before it (same kind of period): what it said then, its numbers then */
export function reviewOf(plan, dept, per, from) {
  const R = (plan.reviews || []).filter(x => x.dept === dept && x.per === per);
  return { now: R.find(x => x.from === from) || null, prev: R.filter(x => x.to < from).sort((a, b) => b.to.localeCompare(a.to))[0] || null };
}
export function deptStats(plan, from, to) {
  const inP = d => d && d.slice(0, 10) >= from && d.slice(0, 10) <= to;
  const svcs = (plan.services || []).filter(s => !s.archived), period = svcs.filter(s => inP(s.date));
  return (plan.departments || []).map(d => {
    const pids = new Set(d.positions.map(p => p.id)), mineK = k => pids.has(k.split('#')[0]);
    let places = 0, filled = 0, confirmed = 0; const people = new Set();
    for (const s of period) {
      places += placesOf(plan, s).filter(x => x.d.id === d.id).length;
      for (const [k, a] of Object.entries(s.assignments || {})) if (mineK(k) && a.volunteer && a.status !== 'declined') { filled++; if (a.status === 'confirmed') confirmed++; people.add(a.volunteer); }
    }
    const first = new Map();                               // when each person first served here (all the history)
    for (const s of [...svcs].sort((a, b) => a.date.localeCompare(b.date))) for (const [k, a] of Object.entries(s.assignments || {}))
      if (mineK(k) && a.volunteer && a.status !== 'declined' && !first.has(a.volunteer)) first.set(a.volunteer, s.date);
    const newPeople = [...first.values()].filter(inP).length;
    const noBackup = d.positions.filter(p => !p.optional && (plan.volunteers || []).filter(v => (v.positions || []).includes(p.id)).length <= 1).map(p => p.name);
    const P9 = (plan.paths || []).filter(q => q.dept === d.id && q.start <= to), training = P9.filter(q => q.state === 'activ' || (q.end && q.end > to)).length,
      integrated = P9.filter(q => q.state === 'integrat' && inP(q.end)).length;   // 🌱 people in training at the end of the period, integrated in it
    const tasks = (plan.tasks || []).filter(t => t.dept === d.id), res = (plan.resources || []).filter(r => r.dept === d.id).flatMap(r => r.given || []);
    return { id: d.id, name: d.name, services: period.length, places, filled, confirmed, people: people.size, newPeople, noBackup,
      tasksDone: tasks.filter(t => t.done && inP(t.doneAt)).length, tasksOpen: tasks.filter(t => !t.done).length,
      resGiven: res.length, resDone: res.filter(g => g.done && inP(g.doneAt)).length, training, integrated };
  });
}

/** 🏠 etapa 4: one department's page, what its leader has to do now, in order: the next services with empty or unconfirmed
 *  places, its tasks (late first), the decisions still open, its goals, the people in training, the materials, the month's sheet.
 *  Counts and ids only: the page puts the names. */
export function deptPage(plan, deptId, now = new Date()) {
  const d = (plan.departments || []).find(x => x.id === deptId); if (!d) return null;
  const today = new Date(now).toISOString().slice(0, 10), soon = new Date(now.getTime() + 21 * 864e5).toISOString();
  const pids = new Set(d.positions.map(p => p.id));
  const services = (plan.services || []).filter(s => !s.archived && s.date.slice(0, 10) >= today && s.date <= soon).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4).map(s => {
    const P = placesOf(plan, s).filter(x => x.d.id === d.id), A = s.assignments || {};
    const empty = P.filter(x => !A[x.k]?.volunteer || A[x.k].status === 'declined').map(x => x.p.name), wait = P.filter(x => A[x.k]?.volunteer && !['confirmed', 'declined'].includes(A[x.k].status)).length;
    return { id: s.id, title: s.title, date: s.date, places: P.length, empty, wait };
  }).filter(x => x.places);
  const tasks = (plan.tasks || []).filter(t => t.dept === d.id && !t.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
  const decisions = (plan.meetings || []).filter(m => m.dept === d.id).flatMap(m => (m.decisions || []).filter(x => !x.closed).map(x => ({ meeting: m.id, id: x.id, title: m.title, date: m.date, text: x.text })));
  const goals = (plan.goals || []).filter(g => g.dept === d.id && g.status !== 'realizat').map(g => ({ id: g.id, text: g.text, done: g.done, target: g.target, unit: g.unit, due: g.due }));
  const paths = (plan.paths || []).filter(q => q.dept === d.id && q.state === 'activ').map(q => ({ id: q.id, person: q.person, ...pathInfo(plan, q, now.getTime()) }));
  const res = (plan.resources || []).filter(r => r.dept === d.id), given = res.flatMap(r => r.given || []);
  const per = reviewPeriod('luna', now, 1), sheet = (plan.reviews || []).some(r => r.dept === d.id && r.from === per.from);
  const noBackup = d.positions.filter(p => !p.optional && (plan.volunteers || []).filter(v => (v.positions || []).includes(p.id)).length <= 1).map(p => p.name);
  const team = (plan.volunteers || []).filter(v => (v.positions || []).some(x => pids.has(x))).length;
  return { id: d.id, name: d.name, purpose: d.purpose || '', lead: d.lead || '', helpers: d.helpers || [], subteams: d.subteams || [], roles: d.roles || '', procedures: d.procedures || '',
    team, services, tasks: { late: tasks.filter(t => t.due && t.due < today).map(t => t.id), open: tasks.map(t => t.id) }, decisions, goals, paths,
    resources: { count: res.length, given: given.length, done: given.filter(g => g.done).length }, sheet: { per, done: sheet }, noBackup,
    leaders: (d.team || []).map(r => ({ ...r })) };
}
/** 🌱 how far one path is: steps ticked, the department's materials given to the person and gone through, and how many days
 *  since anything moved (the start or the last ticked step) */
export function pathInfo(plan, q, now = Date.now()) {
  const done = (q.steps || []).filter(x => x.done).length, total = (q.steps || []).length;
  const given = (plan.resources || []).filter(r => r.dept === q.dept).flatMap(r => (r.given || []).filter(g => g.person === q.person));
  const last = Math.max(Date.parse(q.start + 'T12:00:00') || 0, ...(q.steps || []).filter(x => x.at).map(x => Date.parse(x.at) || 0));
  return { done, total, resGiven: given.length, resDone: given.filter(g => g.done).length, idle: Math.max(0, Math.floor((now - last) / 864e5)) };
}
/** 🧭 Etapa 8c: the buttons that fix one row of „Ce cere atenție”. Each: { label, ops } (saved like any change, so it is
 *  in the history and can be undone) or { label, act: 'open' | 'remind' } (the page opens the program / the WhatsApp message).
 *  Nothing is done by itself: the leader presses. */
export function fixesFor(f) {
  if (!f?.serviceId) return [];
  const open = { label: 'Deschide', act: 'open' };
  if (!f.key) return f.kind === 'empty' ? [{ label: 'Completează', ops: [{ op: 'autoAssign', id: f.serviceId }] }, open] : [open];
  const [position, slot] = f.key.split('#'), put = (volunteer, status) => ({ op: 'assign', id: f.serviceId, position, slot: Number(slot) || 0, volunteer, ...(status ? { status } : {}) });
  if (f.kind === 'leave') return [{ label: 'Scoate-l', ops: [put('')] }, { label: 'Rămâne', ops: [put(f.volunteerId, 'confirmed')] }];
  if (f.kind === 'pending') return [{ label: 'Amintește', act: 'remind' }, open];
  if (['double', 'away', 'limit'].includes(f.kind)) return [{ label: 'Scoate-l', ops: [put('')] }, open];
  return [open];
}

// 🗳 Etapa 5: the decisions still open from the meetings before this one (the same department, or all if it has none),
// so they come back by themselves on the next agenda. [{ meeting, title, date, decision }]
export function openDecisions(plan, meeting) {
  return (plan.meetings || []).filter(m => m.id !== meeting.id && m.date < meeting.date && (!meeting.dept || !m.dept || m.dept === meeting.dept))
    .flatMap(m => (m.decisions || []).filter(d => !d.closed).map(d => ({ meeting: m.id, title: m.title, date: m.date, decision: d })));
}
/** 📝 The minutes, laid out ONLY from what the leader wrote (no invented sentence): title, date, who was there, the agenda
 *  (✓ discussed), the decisions, the tasks born in this meeting with who and until when, the notes. Plain text: WhatsApp-ready. */
export function minutesText(plan, m, tz = 'Europe/Bucharest') {
  const d = new Date(m.date), who = id => (plan.volunteers || []).find(v => v.id === id)?.name || id || '';
  const dep = (plan.departments || []).find(x => x.id === m.dept)?.name;
  const day = d.toLocaleDateString('ro-RO', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + d.toLocaleTimeString('ro-RO', { timeZone: tz, hour: '2-digit', minute: '2-digit' });
  const tasks = (plan.tasks || []).filter(t => t.meeting === m.id);
  const out = [`*Proces-verbal: ${m.title}*`, day + (dep ? ` · ${dep}` : '')];
  if (m.people?.length) out.push('', `Au participat: ${m.people.join(', ')}`);
  if (m.agenda?.length) out.push('', '*Agenda*', ...m.agenda.map((a, i) => `${a.done ? '✓' : '○'} ${i + 1}. ${a.text}`));
  if (m.decisions?.length) out.push('', '*Decizii*', ...m.decisions.map(x => `• ${x.text}${x.who ? ` (${x.who})` : ''}${x.closed ? ' ✓' : ''}`));
  if (tasks.length) out.push('', '*Sarcini*', ...tasks.map(t => `• ${t.text}${t.who ? ` · ${who(t.who)}` : ''}${t.due ? ` · până pe ${t.due.split('-').reverse().join('.')}` : ''}${t.done ? ' ✓' : ''}`));
  if (m.notes?.trim()) out.push('', '*Notițe*', m.notes.trim());
  return out.join('\n');
}

/** 🤖 etapa 5: the assistant phrases only the notes of the minutes (agenda, decisions and tasks stay as written: it cannot lose them).
 *  It reads them with the names taken out (maskNames). */
export const MINUTES_SYSTEM = 'Ești secretarul întâlnirii liderilor unei biserici. Primești notițele luate în grabă la întâlnire și le rescrii limpede, în română corectă, ca listă scurtă cu liniuțe („- ”), ca să poată fi trimise echipei. Păstrează exact faptele: nu adăuga nimic ce nu e în notițe (decizii, cifre, date, oameni) și nu lăsa nimic pe dinafară. Lasă „Persoana 1”, „Persoana 2” etc. exact așa. Scrie doar lista, fără titlu, introducere sau încheiere.';
/** the minutes split in two: what stays as written, and the notes the assistant may phrase */
export function minutesParts(text) { const t = String(text || ''), i = t.indexOf('\n*Notițe*\n'); return i < 0 ? { head: t, notes: '' } : { head: t.slice(0, i), notes: t.slice(i + 10).trim() }; }
/** 🤖 names out before a text goes to the assistant, back after: „Persoana 1”, „Persoana 2”… Full names first (the longest first), then
 *  first names alone. back() puts them back, the highest number first (so „Persoana 1” never eats „Persoana 10”). */
export function maskNames(text, names) {
  const full = (names || []).map(n => String(n || '').trim()).filter(n => n.length > 2);
  const L = [...new Set([...full, ...full.flatMap(n => n.split(/\s+/)).filter(w => w.length > 2)])].sort((a, b) => b.length - a.length), map = [];
  let t = String(text || '');
  for (const n of L) { const re = new RegExp('(?<![\\p{L}])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}])', 'giu');
    if (!re.test(t)) continue; const k = `Persoana ${map.length + 1}`; map.push([k, n]); t = t.replace(re, k); }
  return { text: t, back: s => map.slice().reverse().reduce((a, [k, n]) => a.split(k).join(n), String(s || '')) };
}

// ---------------------------------------------------------------------------------------------------------------------
// 📜 The action log (Planificare Next Level, etapa 3): every change of the plan leaves a trace: when, who (a person, the
// assistant, „Completează echipa”, an automation), what, and how to take it back where that is possible. Only names, as the
// plan already has them. It stays on the church computer (reverb-sync's `shared` never sends it), the last LOG_MAX entries.
export const LOG_MAX = 2000;
const UNDO_MAX = 50_000;                                 // a program with many slides is not kept twice: no „Anulează” for it
/** The way back for an op, read BEFORE it is applied: a list of ops, or null. */
function undoFor(plan, op) {
  const s = plan.services.find(x => x.id === op.id);
  switch (op.op) {
    case 'deletePage': { const i = (plan.pages || []).findIndex(x => x.id === op.id); return i >= 0 ? [{ op: 'restorePage', page: structuredClone(plan.pages[i]), index: i }] : null; }
    case 'pageItems': { const p = (plan.pages || []).find(x => x.id === op.id); return p ? [{ op: 'pageItems', id: p.id, items: structuredClone(p.items) }] : null; }
    case 'assign': { if (!s) return null; const pos = String(op.position || ''), slot = Number(op.slot) || 0, was = s.assignments[`${pos}#${slot}`];
      return [{ op: 'assign', id: s.id, position: pos, slot, volunteer: was?.volunteer || '', ...(was ? { status: was.status } : {}) }]; }
    case 'autoAssign': { if (!s) return null; const had = new Set(Object.keys(s.assignments));
      return { after: x => Object.keys(x.assignments).filter(k => !had.has(k)).map(k => ({ op: 'assign', id: s.id, position: k.split('#')[0], slot: +k.split('#')[1], volunteer: '' })) }; }
    case 'updateService': return s ? [{ op: 'updateService', id: s.id, title: s.title, date: s.date, status: s.status, end: s.end || '' }] : null;
    case 'yearCell': return op.row ? [{ op: 'yearCell', day: op.day, row: op.row, text: plan.yearGrid?.[op.day]?.[op.row] || '' }] : null;   // the title it gave to a sermon in the program stays
    case 'yearRows': return [{ op: 'yearRows', rows: structuredClone(yearRowsOf(plan)) }];
    case 'archiveService': return s ? [{ op: 'archiveService', id: s.id, on: !s.archived }] : null;
    case 'agendaItem': {                                   // 📋 a line taken out comes back as it was; a changed line gets its old words and importance
      const o = teamLinesOn(plan, String(op.day || '')).find(x => x.id === op.item?.id); if (!o || op.to !== undefined || op.plus) return null;
      return op.drop ? [{ op: 'agendaItem', day: op.day, item: structuredClone(o) }] : [{ op: 'agendaItem', day: op.day, item: { id: o.id, text: o.text, note: o.note || '', weight: o.weight || 1, done: !!o.done } }]; }
    case 'decision': {                                     // 🗳 a decision taken out comes back at its meeting; a changed one gets its old words, person and deadline
      const m = (plan.meetings || []).find(x => (x.decisions || []).some(d => d.id === op.item?.id)), o = m?.decisions.find(d => d.id === op.item.id); if (!o) return null;
      return op.drop ? [{ op: 'decision', meeting: m.id, item: structuredClone(o) }] : [{ op: 'decision', meeting: m.id, item: { id: o.id, text: o.text, who: o.who || '', due: o.due || '', task: o.task || '' } }]; }
    case 'closeDecision': return [{ op: 'closeDecision', meeting: op.meeting, decision: op.decision, open: !op.open }];
    case 'deleteGroup': { const g = (plan.groups || []).find(x => x.id === op.id); return g ? [{ op: 'restoreGroup', group: structuredClone(g) }] : null; }
    case 'grantAccess': case 'dropAccess': { const had = accessOf(plan, op.person).some(a => a.zone === op.zone && a.dept === (op.zone === 'oameni' ? '' : op.dept || ''));
      return had === (op.op === 'grantAccess') ? null : [{ op: op.op === 'grantAccess' ? 'dropAccess' : 'grantAccess', person: op.person, zone: op.zone, dept: op.dept || '' }]; }
    case 'deleteService': return s && JSON.stringify(s).length < UNDO_MAX ? [{ op: 'restoreService', service: structuredClone(s) }] : null;
    case 'setItems': return s && JSON.stringify(s.items).length < UNDO_MAX ? [{ op: 'setItems', id: s.id, items: structuredClone(s.items) }] : null;
    default: return null;
  }
}
const OP_WORDS = { grantAccess: 'a dat acces unui om', dropAccess: 'a luat înapoi un acces', setAutomation: 'a pornit sau a oprit o automatizare', autoDone: 'a răspuns la o propunere a unei automatizări', saveSession: 'a schimbat o sesiune de lucru', sessionNotes: 'a scris în notițele sesiunii', sessionLine: 'a scris în sesiune', sessionVote: 'a dat o notă în termometru', sessionFile: 'a atașat la sesiune', deleteSession: 'a șters o sesiune de lucru', sessionSwot: 'a scris în SWOT-ul sesiunii', sessionDirection: 'a scris direcția (Încotro)', sessionGoal: 'a făcut obiectiv dintr-o prioritate', sessionIssue: 'a scris la „Ce rezolvăm acum”', issueTask: 'a dat o sarcină dintr-o problemă', sessionFollow: 'a pus revederea la 90 de zile', saveReview: 'a completat fișa departamentului', deleteReview: 'a șters o fișă de departament', newCalKey: 'a făcut un link de calendar', dropCalKey: 'a oprit un link de calendar', saveProfile: 'a schimbat „Cum lucrăm noi”', saveTemplate: 'a schimbat un șablon', deleteTemplate: 'a șters un șablon', importTemplates: 'a adus șabloane', saveResource: 'a pus un material', deleteResource: 'a scos un material', resourceDone: 'a bifat un material parcurs', taskFile: 'a pus un fișier la o sarcină', startPath: 'a pornit un parcurs de integrare', savePath: 'a schimbat un parcurs de integrare', pathStep: 'a bifat un pas din integrare', pathEnd: 'a încheiat sau a reluat un parcurs de integrare', deletePath: 'a șters un parcurs de integrare', yearCell: 'a scris în „Anul pe o pagină”', yearRows: 'a schimbat rândurile din „Anul pe o pagină”', addService: 'a adăugat un program', addSundays: 'a adăugat duminici', updateService: 'a schimbat programul', deleteService: 'a șters un program',
  archiveService: 'a arhivat / scos din arhivă un program', restoreService: 'a adus înapoi un program', setItems: 'a schimbat momentele programului', copyItems: 'a copiat momentele',
  assign: 'a schimbat un loc din echipă', autoAssign: 'a completat echipa', saveVolunteer: 'a salvat un voluntar', deleteVolunteer: 'a scos un voluntar',
  saveDepartment: 'a salvat un departament', deleteDepartment: 'a șters un departament', saveTask: 'a salvat o sarcină', saveMeeting: 'a salvat o întâlnire', agendaItem: 'a scris în ordinea de zi', decision: 'a scris o decizie', closeDecision: 'a închis sau a redeschis o decizie', saveGoal: 'a salvat un obiectiv', saveGroup: 'a salvat un grup', deleteGroup: 'a șters un grup', groupMeet: 'a bifat prezența la un grup',
  savePage: 'a salvat o pagină de lucru', pageItems: 'a schimbat rândurile unei pagini de lucru', pageLine: 'a scris într-o pagină de lucru', deletePage: 'a șters o pagină de lucru', restorePage: 'a adus înapoi o pagină de lucru' };
/** What happened, in words, for the log (read AFTER the op, so names are known). */
function describe(plan, op, extra) {
  const s = plan.services.find(x => x.id === op.id), svcName = s ? ` · ${s.title}, ${s.date.slice(0, 10)}` : '';
  if (op.op === 'assign') {
    const p = plan.departments.flatMap(d => d.positions).find(x => x.id === op.position), v = plan.volunteers.find(x => x.id === op.volunteer);
    return (v ? `${v.name} pus pe ${p?.name || 'un loc'}` : `${p?.name || 'un loc'} golit`) + ((st => st && v ? ` (${{ pending: 'așteaptă răspuns', confirmed: 'confirmat', declined: 'nu poate', leave: 'cere să iasă' }[st] || st})` : '')(s?.assignments[`${op.position}#${Number(op.slot) || 0}`]?.status)) + svcName;
  }
  if (op.op === 'autoAssign') return `a completat echipa: ${extra || 0} ${extra === 1 ? 'loc' : 'locuri'}${svcName}`;
  if (op.op === 'updateService' && op.end !== undefined && Object.keys(op).length <= 3) return `ora de final ${op.end || 'scoasă'}${svcName}`;
  return (OP_WORDS[op.op] || op.op) + svcName;
}
/** ⚡ etapa 12: the automations a leader can switch on. Each one only makes proposals; a leader approves them one by one. */
export const AUTOMATIONS = [
  { id: 'reminder', name: 'Reminder pentru cine n-a confirmat', when: 'Cu 3 zile înainte de un program, propune un mesaj pe WhatsApp pentru oamenii care încă n-au confirmat locul.' },
  { id: 'thanks', name: 'Mulțumire după program', when: 'În cele două zile de după un program, propune un mesaj de mulțumire pentru cei care au slujit (apare pe pagina lor).' },
  { id: 'decisions', name: 'Deciziile întâlnirii devin sarcini', when: 'După o întâlnire, fiecare decizie deschisă care nu are încă o sarcină devine o propunere de sarcină.' },
  { id: 'visitor', name: 'Vizitator nou → sarcină la lideri', when: 'După un program la care au venit vizitatori noi (din Evenimente și invitați), propune o sarcină: să fie sunați în 3 zile. Fără nume în sarcină.' },
];
/** ⚡ the proposals of the automations switched on, not yet answered (plan.autoDone). Pure: the same plan and time, the same list.
 *  Each: { key (unique), auto, title, text, people?, op? (what approving does), service? }. */
export function automationProposals(plan = {}, now = Date.now(), extra = {}) {   // extra.visitors = { serviceId: n } (counted on the leaders' computer)
  const on = id => !!plan.automations?.[id]?.on, done = new Set((plan.autoDone || []).map(x => x.key)), out = [], H = 36e5;
  const svcs = plan.services || [], fmt = d => new Date(d).toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' });
  if (on('reminder')) for (const s of svcs) { const t = +new Date(s.date); if (!(t > now && t - now <= 72 * H)) continue;
    const people = [...new Set(Object.values(s.assignments || {}).filter(a => a?.volunteer && (a.status || 'pending') === 'pending').map(a => a.volunteer))];
    if (people.length) out.push({ key: 'reminder:' + s.id, auto: 'reminder', service: s.id, people, title: `${people.length} ${people.length === 1 ? 'om n-a confirmat' : 'oameni n-au confirmat'} la ${s.title}`, text: `Bună! Te rog confirmă locul tău la ${s.title}, ${fmt(s.date)}. Mulțumesc!` }); }
  if (on('thanks')) for (const s of svcs) { const t = +new Date(s.date); if (!(t < now - 3 * H && now - t <= 48 * H)) continue;
    const people = [...new Set(Object.values(s.assignments || {}).filter(a => a?.volunteer && a.status !== 'declined').map(a => a.volunteer))];
    if (people.length) out.push({ key: 'thanks:' + s.id, auto: 'thanks', service: s.id, people, title: `Mulțumire pentru cei ${people.length} care au slujit la ${s.title}`, text: `Vă mulțumim pentru slujirea de la ${s.title}! „Lucrați din toată inima, ca pentru Domnul.” Coloseni 3:23`,
      op: { op: 'saveMessage', message: { text: '', from: 'Liderii', to: 'service', ref: s.id } } }); }
  if (on('decisions')) for (const m of plan.meetings || []) for (const d of m.decisions || []) { if (d.closed || !d.text) continue;
    if ((plan.tasks || []).some(t => t.meeting === m.id && foldN(t.text) === foldN(d.text))) continue;
    out.push({ key: `decision:${m.id}:${d.id}`, auto: 'decisions', title: `Sarcină din decizia „${d.text.slice(0, 80)}”`, text: d.text,
      op: { op: 'saveTask', task: { text: d.text, meeting: m.id, dept: m.dept || '', who: d.who && (plan.volunteers || []).some(v => v.id === d.who) ? d.who : '' } } }); }
  if (on('visitor')) for (const [sid, n] of Object.entries(extra.visitors || {})) { const s = svcs.find(x => x.id === sid); if (!s || !(n > 0) || +new Date(s.date) > now || now - +new Date(s.date) > 14 * 24 * H) continue;
    const due = new Date(+new Date(s.date) + 3 * 24 * H).toISOString().slice(0, 10);
    out.push({ key: 'visitor:' + sid, auto: 'visitor', title: `${n} ${n === 1 ? 'vizitator nou' : 'vizitatori noi'} la ${s.title}`, text: `Sunați ${n === 1 ? 'vizitatorul nou' : `cei ${n} vizitatori noi`} de la ${s.title} (numele sunt în Evenimente și invitați)`,
      op: { op: 'saveTask', task: { text: `Sunați ${n === 1 ? 'vizitatorul nou' : `cei ${n} vizitatori noi`} de la ${s.title} (numele sunt în Evenimente și invitați)`, due, focus: 'oameni' } } }); }
  return out.filter(p => !done.has(p.key));
}
/** Apply an op and write it in the log. who = { kind: 'om' | 'asistent' | 'echipa' | 'auto', name }. Returns the error, or null. */
export function applyLogged(plan, op, who = { kind: 'om', name: 'Lider' }, now = new Date()) {
  const back = undoFor(plan, op);
  const err = applyPlanOp(plan, op); if (err) return err;
  const s = plan.services.find(x => x.id === op.id);
  const undo = Array.isArray(back) ? back : back?.after && s ? back.after(s) : null;
  plan.log ||= [];
  if (op.op === 'pageLine') { const last = plan.log.at(-1);   // 📄 writing in a page: one line in the history for ten minutes of typing, not one per pause
    if (last?.op === 'pageLine' && last.page === op.page && now - new Date(last.at) < 600e3) { last.at = now.toISOString(); return null; } }
  plan.log.push({ id: Math.random().toString(36).slice(2, 10), at: now.toISOString(), who: { kind: who.kind || 'om', name: String(who.name || '').slice(0, 60) },
    op: op.op, ...(op.op === 'pageLine' ? { page: String(op.page || '').slice(0, 40) } : {}), ...(op.id ? { serviceId: op.id } : {}), text: describe(plan, op, op.filled), ...(undo?.length ? { undo } : {}) });
  if (plan.log.length > LOG_MAX) plan.log.splice(0, plan.log.length - LOG_MAX);
  return null;
}
/** ↩ Take back one entry of the log (its ops, newest first); the entry is marked and the undo itself is logged. */
export function undoLogged(plan, entryId, who, now = new Date()) {
  const e = (plan.log || []).find(x => x.id === entryId);
  if (!e) return 'Nu mai găsesc pasul în istoric';
  if (!e.undo?.length) return 'Pasul acesta nu se poate anula';
  if (e.undone) return 'E deja anulat';
  for (const op of e.undo) { const err = applyPlanOp(plan, structuredClone(op), op.op === 'setItems' ? op.items : undefined); if (err) return err; }
  e.undone = now.toISOString();
  plan.log.push({ id: Math.random().toString(36).slice(2, 10), at: now.toISOString(), who: { kind: who?.kind || 'om', name: String(who?.name || '').slice(0, 60) },
    op: 'undo', ...(e.serviceId ? { serviceId: e.serviceId } : {}), text: `a anulat: ${e.text}` });
  if (plan.log.length > LOG_MAX) plan.log.splice(0, plan.log.length - LOG_MAX);
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------
// 🧩 The base of a church's plan (used by Reverb online on the phone AND by the server function that saves for it):
// the departments the coordinator made become departments of the plan (with their usual posts), and everyone with a
// link can be placed in his departments. Presets are only a starting point: a church renames and changes them freely.
export const DEPT_PRESETS = { 'Închinare': [['Lider închinare'], ['Vocal', 2], ['Chitară acustică'], ['Chitară electrică'], ['Pian / clape'], ['Bas'], ['Tobe'], ['Chitară 2', 1, true], ['Vocal 3', 1, true], ['Vioară', 1, true]],
  'Media': [['Sunet'], ['Live stream'], ['Versuri (proiecție)'], ['Camera 1'], ['Camera 2', 1, true]],
  'Social media': [['Foto'], ['Reels / video', 1, true], ['Postări', 1, true]],
  'Copii': [['Învățător', 2]], 'Asimilare și ospitalitate': [['Primire la ușă', 2], ['Cafea']], 'Tineret': [['Lider tineret']] };
export const DEPT_COLORS = ['#f5b301', '#3fa7ff', '#ff7a59', '#2ecc71', '#c58cff', '#ff5aa5'];
const foldN = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
/** deps = the church's department names; people = [{ person_id, name, departments: [names] }]. Changes `doc` and returns it. */
export function alignBase(doc, deps = [], people = []) {
  doc.services ||= []; doc.departments ||= []; doc.volunteers ||= [];
  deps.forEach((name, i) => { if (!doc.departments.some(d => d.name === name)) applyPlanOp(doc, { op: 'saveDepartment', department: { name, color: DEPT_COLORS[i % DEPT_COLORS.length],
    positions: (DEPT_PRESETS[name] || [['Slujitor']]).map(([n, needed = 1, optional]) => ({ name: n, needed, optional })) } }); });
  if ((doc.posV || 0) < 2) {                              // once: the posts asked for in November 2026 join the departments that already exist
    const more = { 'Media': [['Camera 1'], ['Camera 2', 1, true]], 'Închinare': [['Chitară 2', 1, true], ['Vocal 3', 1, true], ['Vioară', 1, true]] };
    for (const d of doc.departments) for (const [n, needed = 1, optional] of more[d.name] || [])
      if (!d.positions.some(p => foldN(p.name) === foldN(n))) d.positions.push({ id: id(), name: n, needed, ...(optional ? { optional: true } : {}) });
    doc.posV = 2;
  }
  for (const p of people) {                               // everyone with a link can be placed; can serve in his departments
    if (!p?.person_id) continue;
    const pos = doc.departments.filter(d => (p.departments || []).includes(d.name)).flatMap(d => d.positions.map(x => x.id));
    const v = doc.volunteers.find(x => x.id === p.person_id);
    if (!v) doc.volunteers.push({ id: p.person_id, name: p.name || '', positions: pos, away: [], maxPerMonth: 0 });
    else { v.name = p.name || v.name; v.positions = [...new Set([...(v.positions || []), ...pos])]; }
  }
  return doc;
}

// ---------------------------------------------------------------------------------------------------------------------
// 🔐 Who may do what (the same answer on the church computer, on the phone and on the server; never only a hidden button).
//   coordinator (pastor / administrator; the leader PIN of the church computer) : everything
//   leader                                                                     : the programs, meetings, tasks, goals;
//        the TEAM only of the departments he leads (`leads`, by name). A leader with no department named keeps the
//        whole team, exactly as before this rule (so nobody loses anything on the day it is switched on).
//   member (volunteer)                                                         : nothing here: his answers and blocked days have their own doors
// Returns '' when allowed, else the reason in Romanian.
const PROGRAM_OPS = ['addService', 'addSundays', 'updateService', 'yearCell', 'setItems', 'copyItems', 'archiveService', 'restoreService', 'teamSong', 'setLyricsPin', 'setViewOnly'];
const LEADING_OPS = ['saveStageCard', 'yearRows', 'setAutomation', 'autoDone', 'agendaItem', 'decision', 'saveMeeting', 'deleteMeeting', 'closeDecision', 'saveTask', 'deleteTask', 'taskFile', 'saveGoal', 'deleteGoal', 'saveSwot', 'healthRound', 'healthVote', 'saveSession', 'sessionNotes', 'sessionLine', 'sessionVote', 'sessionFile', 'sessionSwot', 'sessionDirection', 'sessionGoal', 'sessionIssue', 'issueTask', 'sessionFollow', 'deleteSession', 'saveReview', 'deleteReview', 'startPath', 'savePath', 'pathStep', 'pathEnd', 'deletePath', 'savePage', 'pageItems', 'pageLine', 'deletePage', 'restorePage'];
export function mayDo(actor, op, plan) {
  const role = actor?.admin ? 'coordinator' : actor?.role;
  if (role === 'coordinator') return '';
  // 📅 29 dec. 2026 (cerut de proprietar): fiecare om își face și își oprește singur linkul de calendar. Doar pe al lui.
  if ((op?.op === 'newCalKey' || op?.op === 'dropCalKey' || op?.op === 'setCalHash') && actor?.person && op.volunteer === actor.person) return '';
  if (op?.op === 'groupMeet') {                             // 🏘 the sheet of a group: its leader, his helper, the one over the group (even if only a volunteer)
    const g = (plan?.groups || []).find(x => x.id === op.id), me = actor?.person;
    if (g && me && [g.leader, g.helper, g.over].includes(me)) return '';
    return role === 'leader' && !(actor.leads || []).filter(Boolean).length ? '' : 'Prezența o bifează liderul grupului.';
  }
  if (['saveGroup', 'deleteGroup', 'restoreGroup'].includes(op?.op)) {  // a group is made and changed by a leader of the whole church, or changed by the one over it
    if (role === 'leader' && !(actor.leads || []).filter(Boolean).length) return '';
    const g = (plan?.groups || []).find(x => x.id === (op.group?.id || op.id));
    if (op.op === 'saveGroup' && g?.over && actor?.person === g.over && (op.group.over === undefined || op.group.over === g.over)) return '';
    return 'Grupurile le schimbă un lider al întregii biserici sau cel care le supraveghează.';
  }
  if (op?.op === 'grantAccess' || op?.op === 'dropAccess') {   // 🔑 the coordinators give anything; a leader only in his departments, never the people list
    if (role !== 'leader') return 'Accesul îl dau coordonatorii și liderii de departamente.';
    if (op.zone === 'oameni') return 'Lista oamenilor o dă doar un coordonator.';
    const L = (actor.leads || []).map(foldN).filter(Boolean); if (!L.length) return '';
    const d = (plan?.departments || []).find(x => x.id === op.dept);
    return d && L.includes(foldN(d.name)) ? '' : 'Poți da acces doar în departamentul tău.';
  }
  if (actor?.person) {                                      // 🔑 what a person was given (by a coordinator or his leader) he may do, whatever his role
    const acc = accessOf(plan, actor.person), k0 = op?.op;
    if (PROGRAM_EDIT.includes(k0) && acc.some(a => a.zone === 'program')) return '';
    if (['assign', 'setNeed', 'autoAssign'].includes(k0)) {
      const ds = plan?.departments || [], d = k0 === 'autoAssign' ? ds.find(x => x.id === op.department || x.name === op.department) : ds.find(x => x.positions.some(p => p.id === op.position)) || ds.find(x => x.id === op.department);
      if (d && acc.some(a => a.zone === 'echipa' && (!a.dept || a.dept === d.id))) return '';
    }
  }
  if (role !== 'leader') {                                  // 🏠 etapa 4: a volunteer may tick his own task, take it, comment on it
    const t = op?.op === 'saveTask' && (plan?.tasks || []).find(x => x.id === op.task?.id);
    if (t && actor?.person && t.who === actor.person) {
      const free = new Set(['done', 'taken', 'comments', 'status']);
      if (Object.keys(op.task).every(k => free.has(k) || k === 'id' || JSON.stringify(op.task[k]) === JSON.stringify(t[k]))) return '';
    }
    if (op?.op === 'resourceDone' && actor?.person && op.person === actor.person) return '';   // 📚 his own material, ticked
    return 'Doar liderii pot schimba programul și echipa.';
  }
  const leads = (actor.leads || []).map(foldN).filter(Boolean), all = !leads.length;
  const mine = d => all || (!!d && leads.includes(foldN(d.name)));
  const deps = plan?.departments || [], depOfPos = pid => deps.find(d => d.positions.some(p => p.id === pid));
  const notMine = d => `Poți schimba doar echipa departamentului tău${d?.name ? ` („${d.name}” are alt lider)` : ''}.`;
  const k = op?.op;
  if (k === 'healthRound' && !all) return 'Rundele „Sănătatea bisericii” le pornește un lider al întregii biserici.';
  if (k === 'saveStageCard' && !all) return 'Fișele pașilor le scrie un lider al întregii biserici.';
  if (k === 'yearRows' && !all) return 'Rândurile din „Anul pe o pagină” le schimbă un lider al întregii biserici.';
  if (k === 'setAutomation' && !all) return 'Automatizările le pornește un lider al întregii biserici.';
  if (k === 'taskFile' && !all) {   // 📎 a file at a department's task: its leader
    const d = deps.find(x => x.id === (plan?.tasks || []).find(t => t.id === op.id)?.dept); if (d && !mine(d)) return `Sarcinile departamentului „${d.name}” le schimbă liderul lui.`;
  }
  if ((k === 'saveTask' || k === 'deleteTask') && !all) {   // 🏠 a department's task: only its leader (a task with no department stays everyone's)
    const t = k === 'saveTask' ? op.task || {} : {}, old = (plan?.tasks || []).find(x => x.id === (k === 'saveTask' ? t.id : op.id));
    for (const dn of [t.dept, old?.dept]) { if (!dn) continue; const d = deps.find(x => x.id === dn); if (d && !mine(d)) return `Sarcinile departamentului „${d.name}” le schimbă liderul lui.`; }
  }
  if ((k === 'saveGoal' || k === 'deleteGoal') && !all) {   // 🎯 a department's goal: only its leader (a goal of the whole church stays every leader's)
    const old = (plan?.goals || []).find(x => x.id === (k === 'saveGoal' ? op.goal?.id : op.id));
    for (const dn of [k === 'saveGoal' ? op.goal?.dept : '', old?.dept]) { if (!dn) continue; const d = deps.find(x => x.id === dn); if (d && !mine(d)) return `Obiectivele departamentului „${d.name}” le schimbă liderul lui.`; }
  }
  if (/^(session[A-Z]|saveSession$|deleteSession$|issueTask$)/.test(k || '')) {   // 📒 a department's session: its leader; the church's: every leader
    if (all) return '';
    const sid = k === 'saveSession' ? op.session?.id : op.id, old = (plan?.sessions || []).find(x => x.id === sid);
    for (const dn of [k === 'saveSession' ? op.session?.dept : '', old?.dept]) { if (!dn) continue; const d = deps.find(x => x.id === dn); if (d && !mine(d)) return `Sesiunile departamentului „${d.name}” le ține liderul lui.`; }
    return '';
  }
  if (k === 'saveReview' || k === 'deleteReview') {   // 📝 a department's sheet: its leader
    if (all) return '';
    for (const dn of [op.review?.dept, (plan?.reviews || []).find(x => x.id === (op.review?.id || op.id))?.dept]) { if (!dn) continue; const d = deps.find(x => x.id === dn); if (d && !mine(d)) return `Fișa departamentului „${d.name}” o completează liderul lui.`; }
    return '';
  }
  if (['startPath', 'savePath', 'pathStep', 'pathEnd', 'deletePath'].includes(k)) {   // 🌱 a path into a department: its leader
    if (all) return '';
    const q = (plan?.paths || []).find(x => x.id === (op.path?.id || op.id));
    for (const dn of [k === 'startPath' ? op.path?.dept : '', q?.dept]) { if (!dn) continue; const d = deps.find(x => x.id === dn); if (d && !mine(d)) return `Integrarea în „${d.name}” o urmărește liderul lui.`; }
    return '';
  }
  if (['saveResource', 'deleteResource', 'resourceDone'].includes(k)) {   // 📚 a department's material: its leader (one with no department: every leader)
    if (all) return '';
    const r = (plan?.resources || []).find(x => x.id === (op.resource?.id || op.id));
    for (const dn of [op.resource?.dept, r?.dept]) { if (!dn) continue; const d = deps.find(x => x.id === dn); if (d && !mine(d)) return `Materialele departamentului „${d.name}” le schimbă liderul lui.`; }
    return '';
  }
  if (PROGRAM_OPS.includes(k) || LEADING_OPS.includes(k)) return '';
  switch (k) {
    case 'assign': { const d = depOfPos(op.position); return mine(d) ? '' : notMine(d); }
    case 'setNeed': { const d = depOfPos(op.position) || deps.find(x => x.id === op.department); return mine(d) ? '' : notMine(d); }
    case 'autoAssign': { if (all) return ''; const d = deps.find(x => x.id === op.department || x.name === op.department); return d && mine(d) ? '' : 'Completează echipa doar pe departamentul tău.'; }
    case 'saveDepartment': { const d = deps.find(x => x.id === op.department?.id);
      if (!d) return all ? '' : 'Un departament nou îl adaugă coordonatorul bisericii.';
      if (!mine(d)) return notMine(d);
      return all || foldN(op.department.name) === foldN(d.name) ? '' : 'Numele departamentului îl schimbă coordonatorul bisericii.'; }
    case 'saveVolunteer': case 'newLink': case 'newCalKey': case 'dropCalKey': { if (all) return '';
      const v = ['newLink', 'newCalKey', 'dropCalKey'].includes(k) ? { id: op.volunteer } : op.volunteer || {}, old = (plan?.volunteers || []).find(x => x.id === v.id);
      const myPos = new Set(deps.filter(mine).flatMap(d => d.positions.map(p => p.id)));
      const before = new Set(old?.positions || []), after = new Set(v.positions === undefined ? before : Array.isArray(v.positions) ? v.positions : before);
      for (const p of new Set([...before, ...after])) if (!myPos.has(p) && before.has(p) !== after.has(p)) return 'Poți schimba doar posturile din departamentul tău.';
      return [...before, ...after].some(p => myPos.has(p)) ? '' : old ? 'Omul nu e în departamentul tău.' : 'Pune-l pe un post din departamentul tău.'; }
    default: return 'Asta o poate face doar coordonatorul bisericii.';   // deleting a service, a department or a person; the year plan; the pastor's message
  }
}
