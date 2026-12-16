// 🎯 Analiza planului: the leaders' vision, goals and activities looked at through SMART and SWOT.
// Pure rules, shared by the hub (tests, the AI prompt) and the page. Every sentence here is built from what is written in the plan:
// counts of goals, tasks, dates. Nothing is estimated or invented; what cannot be known from the data is left for people (or the
// assistant's suggestions, which a leader accepts one by one).

const DAY = 864e5;
const t0 = d => +new Date(d + (String(d).length <= 10 ? 'T00:00:00' : ''));
const words = s => String(s || '').trim().split(/\s+/).filter(Boolean);
const VAGUE = /(mai mult|mai bine|mai bun|mai mare|îmbunăt|imbunat|să creștem|sa crestem|să dezvolt|sa dezvolt|cât mai|cat mai|să fim mai|sa fim mai)/i;
export const SMART = [['S', 'Specific'], ['M', 'Măsurabil'], ['A', 'Abordabil'], ['R', 'Relevant'], ['T', 'În timp']];
export const SWOT = [['s', 'Puncte tari', 'Ce merge bine, din interior'], ['w', 'Puncte slabe', 'Ce ne ține în loc, din interior'], ['o', 'Oportunități', 'Ce putem folosi, din afară'], ['t', 'Amenințări', 'Ce ne poate încurca, din afară']];

/** When a goal starts and ends: its period of the year plan, else its own deadline, else the calendar year. */
export function goalSpan(g, year) {
  const per = year?.periods?.find(p => p.id === g.period), y = Number(g.year) || new Date().getFullYear();
  const start = per?.start ? t0(per.start) : t0(`${y}-01-01`), end = g.due ? t0(g.due) + DAY : per?.end ? t0(per.end) + DAY : t0(`${y}-12-31`) + DAY;
  return { start, end: Math.max(end, start + DAY), dated: !!(g.due || per?.end) };
}

/** Is the goal moving as fast as the calendar? Only for goals with a number. */
export function pace(g, year, now = Date.now()) {
  if (g.target == null) return { state: 'unknown', text: 'fără țintă în cifre' };
  const { start, end } = goalSpan(g, year), frac = Math.max(0, Math.min(1, (now - start) / (end - start))), expected = g.target * frac, done = Number(g.done) || 0;
  if (done >= g.target) return { state: 'done', text: 'atins', frac, expected };
  if (frac <= 0) return { state: 'notyet', text: 'încă n-a început', frac, expected };
  if (frac >= 1) return { state: 'late', text: `termenul a trecut: ${done} din ${g.target}`, frac, expected };
  const ok = done >= expected * 0.9;
  return { state: ok ? 'on' : 'behind', frac, expected, text: ok ? 'în grafic' : `în urmă: ${done} din ${Math.round(expected)} cât ar fi trebuit până azi` };
}

/** The five SMART questions for one goal, each with the reason and what to write to fix it. */
export function smartCheck(g, { tasks = [], year = null } = {}) {
  const mine = tasks.filter(t => t.goal === g.id), w = words(g.text), hasNum = /\d/.test(g.text) || g.target != null;
  const owner = !!(g.owner || mine.some(t => t.who)), span = goalSpan(g, year);
  const linked = !!(g.period && year?.periods?.some(p => p.id === g.period)) || (g.stages || []).length > 0;
  const L = [];
  const vague = VAGUE.test(g.text) && !hasNum && !g.indicator;
  L.push({ k: 'S', ok: w.length >= 4 && !vague, why: w.length < 4 ? 'E prea scurt ca să se înțeleagă ce se schimbă.' : vague ? 'Spune „mai mult / mai bine”, fără să spună cât sau ce anume.' : 'Se înțelege ce se schimbă.',
    fix: 'Scrie exact ce se schimbă și pentru cine (de ex. „Să vizităm 30 de familii din cartier”).' });
  L.push({ k: 'M', ok: g.target != null || !!g.indicator, why: g.target != null ? `Are o țintă: ${g.target} ${g.unit || ''}`.trim() + '.' : g.indicator ? 'Are un semn după care se vede că e atins.' : 'Nu are nicio cifră și niciun semn după care să știm că e atins.',
    fix: 'Pune o țintă în cifre și unitatea ei (oameni, întâlniri, vizite).' });
  L.push({ k: 'A', ok: mine.length > 0 && owner, why: !mine.length ? 'Nu are nicio activitate legată de el: nu e clar cum se ajunge acolo.' : !owner ? 'Are activități, dar nimeni nu răspunde de el.' : `Are ${mine.length} ${mine.length === 1 ? 'activitate' : 'activități'} și cineva răspunde de el.`,
    fix: !mine.length ? 'Adaugă măcar o sarcină legată de acest obiectiv.' : 'Alege cine răspunde de obiectiv.' });
  L.push({ k: 'R', ok: year ? linked : !!g.focus, why: year ? (linked ? 'E legat de o perioadă sau o etapă din planul anului.' : 'Nu e legat de nicio perioadă sau etapă din planul anului.') : (g.focus ? 'Știm spre ce merge: ' + g.focus + '.' : 'Nu e spus dacă merge spre oameni sau spre programe.'),
    fix: year ? 'Leagă-l de perioada din planul anului în care se lucrează la el.' : 'Alege „spre ce merge”: oameni sau programe.' });
  L.push({ k: 'T', ok: span.dated, why: span.dated ? 'Are un termen: ' + new Date(span.end - DAY).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' }) + '.' : 'Nu are termen: rămâne „cândva în acest an”.',
    fix: 'Pune o dată până la care trebuie atins.' });
  return { letters: L, score: L.filter(x => x.ok).length, tasks: mine.length };
}

/** What the plan says about itself, in numbers. */
export function planFacts(plan = {}, now = Date.now()) {
  const goals = plan.goals || [], tasks = plan.tasks || [], year = plan.year || null;
  const checks = goals.map(g => ({ g, c: smartCheck(g, { tasks, year }), p: pace(g, year, now) }));
  const today = new Date(now).toISOString().slice(0, 10), closed = tasks.filter(t => t.done), imp = String(year?.importedAt || '').slice(0, 10),
    dueDone = closed.filter(t => t.due && t.doneAt && !(t.code && imp && t.doneAt.slice(0, 10) >= imp && t.due < imp));   // an activity that came in already done with the plan has no real closing day
  const f = { goals: goals.length, smartFull: checks.filter(x => x.c.score === 5).length, smartLow: checks.filter(x => x.c.score <= 2).length, noTarget: goals.filter(g => g.target == null).length,
    noTasks: checks.filter(x => !x.c.tasks).length, measurable: checks.filter(x => ['on', 'behind', 'late', 'done'].includes(x.p.state)).length,
    onTrack: checks.filter(x => ['on', 'done'].includes(x.p.state)).length, behind: checks.filter(x => ['behind', 'late'].includes(x.p.state)).length,
    tasks: tasks.length, open: tasks.filter(t => !t.done).length, overdue: tasks.filter(t => !t.done && t.due && t.due < today).length, noOwner: tasks.filter(t => !t.done && !t.who).length,
    onTime: dueDone.length ? Math.round(dueDone.filter(t => t.doneAt.slice(0, 10) <= t.due).length / dueDone.length * 100) : null, closed: closed.length,
    people: closed.filter(t => t.focus === 'oameni').length, programs: closed.filter(t => t.focus === 'programe').length,
    vision: !!(year?.vision), mission: !!(year?.mission), theme: year?.theme || '', questions: (year?.questions || []).length,
    stages: (year?.stages || []).map(s => ({ id: s.id, name: s.name, goals: goals.filter(g => (g.stages || []).includes(s.id)).length })),
    periods: (year?.periods || []).map(p => ({ id: p.id, name: p.name, goals: goals.filter(g => g.period === p.id).length, now: p.start && p.end && t0(p.start) <= now && now < t0(p.end) + DAY })),
    hasYear: !!year };
  return { f, checks };
}

/** The part of a SWOT the data can speak about: strengths and weaknesses of how we plan and follow through. */
export function swotDraft(f) {
  const s = [], w = [], t = [], n = (k, one, many) => `${k} ${k === 1 ? one : many}`;
  if (f.vision && f.mission) s.push('Viziunea și misiunea sunt scrise și stau la vedere pentru lideri.'); else w.push(f.hasYear ? 'Planul anului nu are scrisă ' + (!f.vision && !f.mission ? 'nici viziunea, nici misiunea.' : !f.vision ? 'viziunea.' : 'misiunea.') : 'Nu există încă un plan al anului (viziune, perioade, etape).');
  if (f.goals) {
    if (f.smartFull >= Math.ceil(f.goals / 2)) s.push(`${f.smartFull} din ${f.goals} obiective trec toate cele cinci întrebări SMART.`);
    if (f.smartLow) w.push(`${n(f.smartLow, 'obiectiv trece', 'obiective trec')} cel mult două din cele cinci întrebări SMART.`);
    if (f.noTarget) w.push(`${n(f.noTarget, 'obiectiv nu are', 'obiective nu au')} o țintă în cifre, deci nu putem ști când e atins.`);
    if (f.noTasks) w.push(`${n(f.noTasks, 'obiectiv nu are', 'obiective nu au')} nicio activitate legată.`);
    if (f.measurable) { if (f.onTrack >= Math.ceil(f.measurable * 0.6)) s.push(`${f.onTrack} din ${f.measurable} obiective cu țintă sunt în grafic.`); if (f.behind) w.push(`${n(f.behind, 'obiectiv cu țintă e', 'obiective cu țintă sunt')} în urmă față de calendar.`); }
  } else w.push('Nu e scris niciun obiectiv.');
  if (f.onTime != null) (f.onTime >= 70 ? s : w).push(`${f.onTime}% din sarcinile cu termen au fost încheiate la timp.`);
  if (f.overdue) w.push(`${n(f.overdue, 'sarcină a trecut', 'sarcini au trecut')} de termen și ${f.overdue === 1 ? 'e' : 'sunt'} încă deschise.`);
  if (f.noOwner) w.push(`${n(f.noOwner, 'sarcină deschisă nu are', 'sarcini deschise nu au')} un om care să răspundă de ${f.noOwner === 1 ? 'ea' : 'ele'}.`);
  if (f.people + f.programs >= 5) { const p = Math.round(f.people / (f.people + f.programs) * 100); (p >= 50 ? s : w).push(`${p}% din sarcinile încheiate au mers spre oameni, ${100 - p}% spre programe.`); }
  for (const st of f.stages) if (!st.goals && f.goals) w.push(`Etapa „${st.name}” nu are niciun obiectiv.`);
  const empty = f.periods.filter(p => !p.goals); if (empty.length && f.goals) w.push(`${n(empty.length, 'perioadă a anului nu are', 'perioade ale anului nu au')} niciun obiectiv: ${empty.map(p => p.name).slice(0, 3).join(', ')}.`);
  if (f.questions) t.push(`${n(f.questions, 'întrebare deschisă a rămas', 'întrebări deschise au rămas')} nehotărâtă în planul anului.`);
  return { s, w, o: [], t };
}

/** The assistant's answer as lists: only lines that start with S: W: O: T: are kept. */
export function parseSwotLines(text) {
  const out = { s: [], w: [], o: [], t: [] };
  for (const line of String(text || '').split(/\r?\n/)) { const m = line.match(/^\s*[-*•]?\s*\**([SWOT])\**\s*[:.)-]\s*(.+)$/i); if (!m) continue; const k = m[1].toLowerCase(), v = m[2].replace(/\*+/g, '').trim().slice(0, 240); if (v && out[k].length < 4) out[k].push(v); }
  return out;
}
/** The plan as plain text for the assistant: goals, numbers and the facts above. No names of people. */
export function planBrief(plan = {}, now = Date.now()) {
  const { f, checks } = planFacts(plan, now), y = plan.year || {}, d = swotDraft(f);
  return [y.theme && 'Tema anului: ' + y.theme, y.vision && 'Viziunea: ' + y.vision, y.mission && 'Misiunea: ' + y.mission, (y.values || []).length && 'Valori: ' + y.values.join(', '),
    'Obiective:', ...checks.map(({ g, c, p }) => `- ${g.text} (${g.target == null ? 'fără țintă' : `${g.done} din ${g.target} ${g.unit || ''}`}; SMART ${c.score}/5; ${p.text})`),
    'Ce arată datele:', ...[...d.s, ...d.w, ...d.t].map(x => '- ' + x), (y.questions || []).length && 'Întrebări deschise:', ...(y.questions || []).slice(0, 8).map(q => '- ' + q)].filter(Boolean).join('\n').slice(0, 6000);
}

/** 🤖 What the assistant is asked for the SWOT (it sees only planBrief: numbers and goals, no names). Its lines are proposals:
 *  each one enters a leader's list only when he presses ＋. */
export const SWOT_SYSTEM = 'Ești un consultant pentru liderii unei biserici. Primești planul lor (viziune, obiective, cifre) și propui rânduri pentru o analiză SWOT, în română, scurte (cel mult 20 de cuvinte), concrete, fără nume de oameni și fără să inventezi cifre. Scrie DOAR rânduri care încep cu S: (puncte tari), W: (puncte slabe), O: (oportunități din afară), T: (amenințări din afară); cel mult 3 pe fiecare literă. Oportunitățile și amenințările sunt despre comunitate, oraș, perioadă, nu despre echipă.';

/** 📈 Tasks per month, for the last `months` months: closed (by doneAt) and opened (by at). Counts only, no people. */
export function tasksByMonth(plan = {}, months = 6, now = Date.now()) {
  const d0 = new Date(now), out = [];
  for (let k = months - 1; k >= 0; k--) {
    const ym = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() - k, 1)).toISOString().slice(0, 7);
    const T = plan.tasks || [];
    out.push({ month: ym, closed: T.filter(t => t.done && (t.doneAt || '').slice(0, 7) === ym).length, opened: T.filter(t => (t.at || '').slice(0, 7) === ym).length });
  }
  return out;
}
/** 📈 A goal with a target, in time: its points (from goal.hist) as a share of the target, month by month (the last value of each month). */
export function goalSeries(g, months = 6, now = Date.now()) {
  if (!g || !g.target) return [];
  const d0 = new Date(now), H = (g.hist || []).slice().sort((a, b) => a.d.localeCompare(b.d)), out = [];
  let last = null;
  for (let k = months - 1; k >= 0; k--) {
    const ym = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() - k, 1)).toISOString().slice(0, 7);
    for (const h of H) if (h.d.slice(0, 7) <= ym) last = h.v;
    out.push({ month: ym, v: last, pct: last == null ? null : Math.min(100, Math.round(last / g.target * 100)) });
  }
  return out;
}

/** 📒 „Unde suntem”: what the period of a session says, counted only from what is written (no people's names, no scores on people).
 *  { from, to } (YYYY-MM-DD; default: since the previous session of the same scope, else the last 90 days), dept ('' = the church). */
export function periodReview(plan = {}, session = {}, now = Date.now()) {
  const day = t => new Date(t).toISOString().slice(0, 10), dept = session.dept || '';
  const prev = (plan.sessions || []).filter(x => x.id !== session.id && (x.dept || '') === dept && x.date < (session.date || day(now))).sort((a, b) => b.date.localeCompare(a.date))[0];
  const to = session.to || day(session.date || now), from = session.from || (prev ? prev.date.slice(0, 10) : day(Date.parse(to) - 90 * 864e5));
  const inDept = x => !dept || x.dept === dept, inP = d => d && d.slice(0, 10) >= from && d.slice(0, 10) <= to;
  const T = (plan.tasks || []).filter(inDept);
  const closed = T.filter(t => t.done && inP(t.doneAt)), late = T.filter(t => !t.done && t.due && t.due < to), opened = T.filter(t => inP(t.at));
  const G = (plan.goals || []).filter(inDept), checks = G.map(g => ({ g, c: smartCheck(g, { tasks: plan.tasks || [], year: plan.year }), p: pace(g, plan.year, Date.parse(to)) }));
  const decisions = (plan.meetings || []).filter(m => (!dept || !m.dept || m.dept === dept) && m.date.slice(0, 10) <= to).flatMap(m => (m.decisions || []).filter(d => !d.closed).map(d => ({ text: d.text, date: m.date })));
  const meetings = (plan.meetings || []).filter(m => (!dept || m.dept === dept) && inP(m.date)).length;
  const prevTasks = prev ? (plan.tasks || []).filter(t => t.session === prev.id) : [];
  return { from, to, prev: prev ? { id: prev.id, title: prev.title, date: prev.date, done: prevTasks.filter(t => t.done).length, of: prevTasks.length } : null,
    closed: closed.length, opened: opened.length, late: late.length, lateList: late.slice(0, 8).map(t => ({ text: t.text, due: t.due })), meetings, decisions: decisions.slice(0, 12),
    goals: checks.map(({ g, c, p }) => ({ id: g.id, text: g.text, code: g.code || '', score: c.score, letters: c.letters.map(l => l.ok ? l.k : '·').join(''), pace: p.state, paceText: p.text })) };
}
/** 🌡 the thermometer's averages; the lowest is the „factorul minim” (where work helps the most) */
export function thermometer(session = {}, qualities = []) {
  const rows = qualities.map((name, i) => { const V = session.votes?.[i] || []; return { i, name, n: V.length, avg: V.length ? Math.round(V.reduce((a, b) => a + b, 0) / V.length * 10) / 10 : null }; });
  const voted = rows.filter(r => r.avg != null), min = voted.length ? voted.reduce((a, b) => b.avg < a.avg ? b : a) : null;
  return { rows, min: min ? min.i : null };
}

/** 📒 pasul 2: what the session itself already says, as SWOT proposals (the leader takes them with ＋):
 *  „ce merge” → puncte tari, „ce nu merge” / „ce e confuz” → puncte slabe, „ce lipsește” → slabe; the thermometer's lowest (≤ 3) → slab, its highest (≥ 4) → tare. */
export function sessionSwotDraft(session = {}, qualities = []) {
  const L = k => (session.lines?.[k] || []).map(l => l.text), th = thermometer(session, qualities), voted = th.rows.filter(r => r.avg != null);
  const top = voted.length ? voted.reduce((a, b) => b.avg > a.avg ? b : a) : null, low = th.min != null ? th.rows[th.min] : null;
  return { s: [...L('merge'), ...(top && top.avg >= 4 && top !== low ? [`${top.name}: nota ${top.avg} în termometru`] : [])],
    w: [...L('nu'), ...L('lipseste').map(t => 'Lipsește: ' + t), ...L('confuz').map(t => 'Nu e limpede: ' + t), ...(low && low.avg <= 3 ? [`${low.name}: cea mai slabă notă în termometru (${low.avg})`] : [])], o: [], t: [] };
}
/** the previous session of the same scope that has a SWOT, and what changed letter by letter (same text, case and spaces ignored) */
export function swotCompare(plan = {}, session = {}) {
  const norm = t => String(t || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const prev = (plan.sessions || []).filter(x => x.id !== session.id && (x.dept || '') === (session.dept || '') && x.date < session.date && x.swot && ['s', 'w', 'o', 't'].some(k => x.swot[k]?.length)).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!prev) return null;
  const out = { prev: { id: prev.id, title: prev.title, date: prev.date } };
  for (const k of ['s', 'w', 'o', 't']) { const A = prev.swot[k] || [], B = session.swot?.[k] || [], a = new Set(A.map(x => norm(x.text))), b = new Set(B.map(x => norm(x.text)));
    out[k] = { kept: B.filter(x => a.has(norm(x.text))).map(x => x.text), added: B.filter(x => !a.has(norm(x.text))).map(x => x.text), gone: A.filter(x => !b.has(norm(x.text))).map(x => x.text) }; }
  return out;
}
/** what the assistant may read about a session: the plan brief of its scope plus what the leaders wrote, without names */
export function sessionBrief(plan = {}, session = {}, qualities = [], now = Date.now()) {
  const dept = session.dept || '', inD = x => !dept || x.dept === dept, th = thermometer(session, qualities);
  const base = planBrief({ ...plan, goals: (plan.goals || []).filter(inD), tasks: (plan.tasks || []).filter(inD) }, now);
  const L = (k, n) => (session.lines?.[k] || []).length ? [n + ':', ...session.lines[k].map(l => '- ' + l.text)] : [];
  return [base, '', `Sesiunea: ${session.title || ''}${dept ? ' (un departament)' : ' (toată biserica)'}`, ...L('merge', 'Ce merge'), ...L('nu', 'Ce nu merge'), ...L('lipseste', 'Ce lipsește'), ...L('confuz', 'Ce e confuz'),
    ...(th.rows.some(r => r.avg != null) ? ['Termometru (media notelor 1–5, fără nume):', ...th.rows.filter(r => r.avg != null).map(r => `- ${r.name}: ${r.avg}`)] : [])].join('\n');
}

/** 📒 pasul 3: SMART on a priority that is still being written (not yet a goal). „Realizabil” here = someone answers for it and
 *  there is a weekly action (4DX: the lead measure), since a priority has no tasks yet. */
export function priorityCheck(q = {}, year = null) {
  const g = { text: q.text || '', target: q.target ?? null, unit: q.unit, indicator: q.measure, owner: q.owner, due: q.due, stages: q.stage ? [q.stage] : [] };
  const c = smartCheck(g, { tasks: [], year }), A = c.letters.find(l => l.k === 'A'), ok = !!(q.owner && q.measure);
  Object.assign(A, { ok, why: ok ? 'Cineva răspunde de ea și știm ce facem în fiecare săptămână.' : !q.owner ? 'Nimeni nu răspunde de ea.' : 'Nu știm ce facem săptămânal ca să ajungem acolo.',
    fix: !q.owner ? 'Alege cine răspunde.' : 'Scrie ce faceți în fiecare săptămână (de ex. „2 vizite pe săptămână”).' });
  if (year && q.stage) Object.assign(c.letters.find(l => l.k === 'R'), { ok: true, why: 'E legată de o etapă a uceniciei.' });
  c.score = c.letters.filter(l => l.ok).length; return c;
}
/** the ⭐ lines of the session's SWOT: the candidates for priorities */
export const starred = (session = {}) => ['w', 's', 'o', 't'].flatMap(k => (session.swot?.[k] || []).filter(x => x.prio).map(x => ({ k, text: x.text })));

/** 📒 pasul 4: where the problems come from — the weak and threatening SWOT lines, „ce nu merge” / „ce e confuz”, what is late and the
 *  decisions still open in the period (texts only, no names); those already in the list are left out */
export function issueDraft(plan = {}, session = {}) {
  const norm = t => String(t || '').toLowerCase().replace(/\s+/g, ' ').trim(), have = new Set((session.issues || []).map(z => norm(z.text))), R = periodReview(plan, session);
  const all = [...(session.swot?.w || []).map(z => [z.text, 'swot']), ...(session.swot?.t || []).map(z => [z.text, 'swot']), ...(session.lines?.nu || []).map(z => [z.text, 'sesiune']),
    ...(session.lines?.confuz || []).map(z => [z.text, 'sesiune']), ...R.lateList.map(t => ['Întârziat: ' + t.text, 'cifre']), ...R.decisions.map(d => ['Decizie deschisă: ' + d.text, 'cifre'])];
  const seen = new Set(); return all.filter(([t]) => { const k = norm(t); if (!k || have.has(k) || seen.has(k)) return false; seen.add(k); return true; }).slice(0, 15).map(([text, src]) => ({ text, src }));
}
