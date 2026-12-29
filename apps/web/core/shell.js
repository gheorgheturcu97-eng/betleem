// 📱 Carcasa aplicației de telefon (29 dec. 2026): cele cinci meniuri, scurtăturile Planificării, grupele din „Mai mult”,
// calendarul și cifrele echipei. Doar funcții curate, fără ecran: pagina (index.html) le desenează și le leagă de date.
// Regula: un rând de meniu apare numai dacă are în spate o funcție reală pentru omul respectiv (`who`).
// Locurile unui serviciu (`places`) vin de la pagină: placesOf(plan, s) din core/plan.js, ca să existe o singură socoteală.

// who: 'all' = oricine; 'lead' = liderii și coordonatorii; 'coord' = coordonatorii
export const MOBILE_TABS = Object.freeze([
  { id: 'planning', view: 'vProg', label: 'Planificare', icon: 'calendar-days' },
  { id: 'projection', view: 'vProj', label: 'Proiecție', icon: 'monitor-play' },
  { id: 'lighting', view: 'vLum', label: 'Lumini', icon: 'sliders-horizontal' },
  { id: 'md-track', view: 'vMd', label: 'MD & Track', icon: 'audio-lines' },
  { id: 'more', view: 'vMore', label: 'Mai mult', icon: 'ellipsis' },
]);

export const PLANNING_SHORTCUTS = Object.freeze([
  { id: 'calendar', label: 'Calendar', icon: 'calendar-days', who: 'all' },
  { id: 'documents', label: 'Documente', icon: 'file-text', who: 'lead' },
  { id: 'team', label: 'Echipa mea', icon: 'users', who: 'all' },
  { id: 'availability', label: 'Disponibilitate', icon: 'calendar-check', who: 'all' },
  { id: 'objectives', label: 'Obiective', icon: 'target', who: 'lead' },
  { id: 'services', label: 'Servicii', icon: 'calendar-clock', who: 'all' },
]);

export const MORE_GROUPS = Object.freeze([
  { id: 'community', title: 'Comunitate', items: [
    { id: 'people', label: 'Oameni și voluntari', note: 'Echipa, rolurile și linkurile personale', icon: 'users', who: 'coord' },
    { id: 'departments', label: 'Departamente', note: 'Posturile fiecărui departament și ce e de rezolvat', icon: 'layers', who: 'lead' },
    { id: 'groups', label: 'Grupuri', note: 'Grupurile bisericii și liderii lor', icon: 'users-round', who: 'lead', need: 'groups' },
  ] },
  { id: 'organization', title: 'Organizare', items: [
    { id: 'meetings', label: 'Întâlniri', note: 'Întâlnirile liderilor și deciziile deschise', icon: 'calendar', who: 'lead', need: 'meetings' },
    { id: 'objectives', label: 'Obiective', note: 'Obiectivele perioadei și cât s-a făcut', icon: 'chart-no-axes-column', who: 'lead' },
  ] },
  { id: 'system', title: 'Sistem', items: [
    { id: 'settings', label: 'Setări', note: 'Aspect, notificări, identitatea bisericii', icon: 'settings', who: 'all' },
    { id: 'devices', label: 'Dispozitive', note: 'Calculatorul bisericii și adresa lui', icon: 'monitor-smartphone', who: 'coord' },
    { id: 'calendar-sync', label: 'Calendarul telefonului', note: 'Serviciile tale în calendarul telefonului', icon: 'calendar-check', who: 'all' },
    { id: 'profile', label: 'Profil', note: 'Numele, rolul și bisericile tale', icon: 'user', who: 'all' },
    { id: 'help', label: 'Ghid și ajutor', note: 'Ghidul aplicației, pe secțiuni', icon: 'circle-help', who: 'all' },
  ] },
]);

/** Ce rânduri vede omul: după rol și după ce există cu adevărat în planul bisericii. */
export const allowed = (item, { lead = false, coord = false, has = {} } = {}) =>
  (item.who === 'all' || (item.who === 'lead' && (lead || coord)) || (item.who === 'coord' && coord)) && (!item.need || !!has[item.need]);

/** Legăturile directe: ?go=planning/calendar, ?go=more/settings… (și vechiul ?tab=vProg|vProj|vMd rămâne valabil). */
export function routeOf(search = '') {
  const q = new URLSearchParams(search), old = q.get('tab'), go = String(q.get('go') || '').replace(/^\/?(mobile\/)?/, '').split('/');
  const t = MOBILE_TABS.find(x => x.id === go[0]);
  if (t) return { view: t.view, page: /^[a-z-]{1,24}$/.test(go[1] || '') ? go[1] : 'home' };
  return { view: ['vProg', 'vProj', 'vMd'].includes(old) ? old : 'vProg', page: 'home' };
}
export const getActiveMobileTab = view => (MOBILE_TABS.find(t => t.view === ({ vAzi: 'vProg', vPeople: 'vMore' }[view] || view)) || MOBILE_TABS[0]).id;

const pad = n => String(n).padStart(2, '0');
export const isoDay = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Ziua unui serviciu, în ora telefonului (data lui e păstrată cu oră). */
export const dayOf = iso => isoDay(new Date(iso));

/** Cele șapte zile ale săptămânii în care cade `reference`, de luni. */
export function getWeekDays(reference = new Date()) {
  const monday = new Date(reference); monday.setHours(12, 0, 0, 0);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, i) => { const date = new Date(monday); date.setDate(monday.getDate() + i);
    return { date, iso: isoDay(date), dayNumber: date.getDate(), dayLabel: new Intl.DateTimeFormat('ro-RO', { weekday: 'short' }).format(date).replace('.', '') }; });
}
/** Zilele unei luni, pe săptămâni întregi (de luni până duminică); `out` = zi din luna vecină. */
export function getMonthDays(reference = new Date()) {
  const first = new Date(reference.getFullYear(), reference.getMonth(), 1, 12), last = new Date(reference.getFullYear(), reference.getMonth() + 1, 0, 12);
  const out = []; let d = getWeekDays(first)[0].date;
  while (d <= last || out.length % 7) { out.push({ date: new Date(d), iso: isoDay(d), dayNumber: d.getDate(), out: d.getMonth() !== reference.getMonth() }); d = new Date(d); d.setDate(d.getDate() + 1); }
  return out;
}

const serves = (s, me) => !!me && Object.values(s.assignments || {}).some(a => a?.volunteer === me && a.status !== 'declined');
/** Ce e în fiecare zi: serviciile (cu „eu slujesc”), iar pentru lideri și întâlnirile. { 'YYYY-MM-DD': [{ kind, id, title, date, mine }] } */
export function dayEvents(plan, me = '', lead = false) {
  const by = {}, put = (iso, e) => (by[iso] ||= []).push(e);
  for (const s of plan?.services || []) if (!s.archived && s.date) put(dayOf(s.date), { kind: 'service', id: s.id, title: s.title || 'Serviciu', date: s.date, mine: serves(s, me) });
  if (lead) for (const m of plan?.meetings || []) if (m.date) put(dayOf(m.date), { kind: 'meeting', id: m.id, title: m.title || 'Întâlnire', date: m.date, mine: true });
  for (const k of Object.keys(by)) by[k].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return by;
}

/** Cifrele echipei unui serviciu, din locurile lui reale. Un loc neocupat nu e același lucru cu o invitație fără răspuns. */
export function teamStatus(places, s) {
  const P = places || [], A = s?.assignments || {};
  const total = P.length;
  const confirmed = P.filter(x => A[x.k]?.volunteer && A[x.k].status === 'confirmed').length;
  const vacant = P.filter(x => !A[x.k]?.volunteer || A[x.k].status === 'declined').length;
  return { total, confirmed, vacant, pending: total - confirmed - vacant, completion: total > 0 ? Math.round(confirmed / total * 100) : 0 };
}
/** Primul serviciu de azi încolo (nearhivat). */
export function nextService(plan, now = new Date()) {
  const today = isoDay(now);
  return (plan?.services || []).filter(s => !s.archived && s.date && dayOf(s.date) >= today).sort((a, b) => a.date.localeCompare(b.date))[0] || null;
}
/** Echipa unui serviciu, pe departamente: [{ dept, rows: [{ post, who, status }] }] (status: confirmed | pending | leave | declined | free). */
export function teamOf(places, s, nameOf = id => id) {
  const A = s?.assignments || {}, by = new Map();
  for (const x of places || []) { const a = A[x.k], free = !a?.volunteer || a.status === 'declined';
    if (!by.has(x.d.id)) by.set(x.d.id, { dept: x.d.name, rows: [] });
    by.get(x.d.id).rows.push({ post: x.p.name, who: free ? '' : nameOf(a.volunteer), status: free ? 'free' : (a.status || 'pending') }); }
  return [...by.values()];
}

/** Sarcinile mele nefăcute (cele cu termen întâi, cele întârziate în față). */
export function myTasks(plan, me, now = new Date()) {
  if (!me) return [];
  const today = isoDay(now);
  return (plan?.tasks || []).filter(t => t.who === me && !t.done).map(t => ({ id: t.id, text: t.text || '', due: t.due || '', late: !!t.due && t.due < today }))
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
}
/** Sarcinile date oamenilor din echipă: cele deschise (după termen), apoi cele bifate în ultimele 14 zile, cu ziua bifării.
 *  `deptIds` = departamentele unui lider de departament (null = toată biserica, pentru coordonator). */
export function teamTasks(plan, deptIds = null, now = new Date()) {
  const today = isoDay(now), since = new Date(now.getTime() - 14 * 864e5).toISOString();
  const pos = deptIds && new Set((plan?.departments || []).filter(d => deptIds.includes(d.id)).flatMap(d => (d.positions || []).map(p => p.id)));
  const team = pos && new Set((plan?.volunteers || []).filter(v => (v.positions || []).some(p => pos.has(p))).map(v => v.id));
  const all = (plan?.tasks || []).filter(t => t.who && (!deptIds || (t.dept ? deptIds.includes(t.dept) : team.has(t.who))))
    .map(t => ({ id: t.id, text: t.text || '', who: t.who, due: t.due || '', done: !!t.done, doneAt: t.doneAt || '', late: !t.done && !!t.due && t.due < today }));
  return { open: all.filter(t => !t.done).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999')),
    done: all.filter(t => t.done && (!t.doneAt || t.doneAt >= since)).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || '')).slice(0, 20) };
}
/** Obiectivele perioadei în care suntem (sau ale anului), cu cât s-a făcut. */
export function goalsNow(plan, now = new Date()) {
  const today = isoDay(now), per = (plan?.year?.periods || []).find(p => p.start <= today && today <= p.end) || null;
  const list = (plan?.goals || []).filter(g => per ? g.period === per.id : String(g.year || today.slice(0, 4)) === today.slice(0, 4));
  return { period: per?.name || '', goals: list.map(g => { const target = Number(g.target) || 0, done = Number(g.done) || 0;
    return { id: g.id, text: g.text || '', done, target, unit: g.unit || '', reached: g.status === 'realizat' || (target ? done >= target : false), pct: target ? Math.min(100, Math.round(done / target * 100)) : (g.status === 'realizat' ? 100 : 0) }; }) };
}
/** Agenda mea, de azi încolo: serviciile în care slujesc, sarcinile mele cu termen și, pentru lideri, întâlnirile. */
export function agenda(plan, me, lead = false, now = new Date(), days = 60) {
  const from = isoDay(now), to = isoDay(new Date(now.getTime() + days * 864e5)), out = [];
  for (const s of plan?.services || []) if (!s.archived && s.date && serves(s, me)) { const d = dayOf(s.date); if (d >= from && d <= to) out.push({ kind: 'service', id: s.id, day: d, date: s.date, title: s.title || 'Serviciu' }); }
  for (const t of plan?.tasks || []) if (me && t.who === me && !t.done && t.due && t.due <= to) out.push({ kind: 'task', id: t.id, day: t.due < from ? from : t.due, date: t.due, title: t.text || 'Sarcină', late: t.due < from });
  if (lead) for (const m of plan?.meetings || []) if (m.date) { const d = dayOf(m.date); if (d >= from && d <= to) out.push({ kind: 'meeting', id: m.id, day: d, date: m.date, title: m.title || 'Întâlnire' }); }
  return out.sort((a, b) => a.day.localeCompare(b.day) || String(a.date).localeCompare(String(b.date)));
}

export const initials = name => String(name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '·';
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ic = name => `<i data-ic="${name}"></i>`;

/** Bara de jos: aceleași cinci meniuri pe toate paginile. */
export const tabsHTML = () => MOBILE_TABS.map(t => `<button class="rv-tab" data-tab="${t.view}">${ic(t.icon)}<span><b>${t.label}</b></span></button>`).join('');
export const rowHTML = (it, attr = 'data-more') => `<button class="rv-menu-row" ${attr}="${it.id}"><span class="rv-shortcut-icon">${ic(it.icon)}</span><span><span class="rv-menu-title">${esc(it.label)}</span>${it.note ? `<span class="rv-menu-description">${esc(it.note)}</span>` : ''}</span>${ic('chevron-right')}</button>`;
