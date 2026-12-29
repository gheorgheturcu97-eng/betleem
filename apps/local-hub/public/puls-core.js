// 💬 „Feedback scurt după program” (29 Dec 2026, asked by the owner): after each program every person of the team gets a short
// form on the phone (a minute; it can be skipped). The answers come to the leaders gathered, without names, in „Ordinea de zi”,
// where a line of them can be put on the agenda and from there become a task or an objective.
// Pure rules, no names and no storage: the same file runs on the church computer (public/), in the phone page
// (apps/web/core/) and in the online function (supabase/functions/_shared/); a test checks the three copies are the same.

/** the questions, in the order the phone asks them. scale = 1…5 (low … high); text = a few words, optional. */
export const PULSE_QUESTIONS = [
  { id: 'stare', kind: 'scale', name: 'Starea ta', ask: 'Cum ești tu după acest program?', low: 'obosit, descurajat', high: 'plin de bucurie' },
  { id: 'inima', kind: 'scale', name: 'Inima', ask: 'Te-ai putut închina și tu, cu inima?', low: 'deloc', high: 'din toată inima' },
  { id: 'calitate', kind: 'scale', name: 'Calitatea programului', ask: 'Cât de bine a ieșit programul?', low: 'slab', high: 'foarte bine' },
  { id: 'pregatire', kind: 'scale', name: 'Pregătirea', ask: 'Cât de bine am fost pregătiți (repetiție, informații primite la timp)?', low: 'deloc', high: 'foarte bine' },
  { id: 'bine', kind: 'text', name: 'Ce a mers bine', ask: 'Ce a mers bine?' },
  { id: 'schimbam', kind: 'text', name: 'Ce schimbăm data viitoare', ask: 'Ce schimbăm data viitoare?' },
];
export const PULSE_MIN = 3;          // fewer answers than this are not shown: with one or two, everyone would know who wrote
export const PULSE_DAYS = 6;         // how long after a program its form still waits on the phone
export const PULSE_AFTER_H = 2;      // how long after the start of a program the form (and its notification) appears
const txt = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n);

/** what a person sent → the answers kept: only the known questions, only values that make sense. {} = nothing answered. */
export function cleanPulse(input) {
  const a = input && typeof input === 'object' ? input : {}, out = {};
  for (const q of PULSE_QUESTIONS) {
    if (q.kind === 'scale') { const n = Number(a[q.id]); if (Number.isInteger(n) && n >= 1 && n <= 5) out[q.id] = n; }
    else { const t = txt(a[q.id], 500); if (t) out[q.id] = t; }
  }
  return out;
}

/** The answers of one program, gathered. rows = [{ answers, skipped }] (who wrote them is not given here, on purpose).
 *  The texts come in a fixed order that does not follow the order of arrival (sorted), so a line cannot be tied to who answered last. */
export function pulseSummary(rows) {
  const list = Array.isArray(rows) ? rows : [], got = list.filter(r => r && !r.skipped && r.answers && Object.keys(cleanPulse(r.answers)).length).map(r => cleanPulse(r.answers));
  const out = { answered: got.length, skipped: list.filter(r => r?.skipped).length, enough: got.length >= PULSE_MIN, scales: [], texts: [] };
  if (!out.enough) return out;
  for (const q of PULSE_QUESTIONS) {
    if (q.kind === 'scale') { const v = got.map(a => a[q.id]).filter(Boolean); if (v.length) { const avg = Math.round(10 * v.reduce((s, x) => s + x, 0) / v.length) / 10; out.scales.push({ id: q.id, name: q.name, avg, n: v.length, low: avg < 3.5 }); } }
    else out.texts.push({ id: q.id, name: q.name, lines: got.map(a => a[q.id]).filter(Boolean).sort((x, y) => x.localeCompare(y, 'ro')) });
  }
  return out;
}

const dayOfIso = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** The cards „Ordinea de zi” shows for the meeting on `day`: the programs held since the meeting before (the 7 days up to this
 *  one), the newest first, each with its gathered answers. summaries = [{ service, asked, ...pulseSummary }] from the server. */
export function pulseCards(plan, summaries, { day, today } = {}) {
  const until = day || today || '', from = until ? dayOfIso(new Date(Date.parse(until + 'T12:00:00') - 7 * 864e5).toISOString()) : '';
  const by = new Map((Array.isArray(summaries) ? summaries : []).map(s => [s.service, s]));
  return (plan?.services || []).filter(s => !s.archived && dayOfIso(s.date) >= from && dayOfIso(s.date) <= until && (!today || dayOfIso(s.date) <= today))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .map(s => { const x = by.get(s.id) || {}; return { service: s.id, title: s.title || 'Program', date: s.date, answered: x.answered || 0, skipped: x.skipped || 0, asked: x.asked || 0, enough: !!x.enough, scales: x.scales || [], texts: x.texts || [] }; });
}

/** The programs whose short form waits for this person now: started more than PULSE_AFTER_H hours ago and at most PULSE_DAYS
 *  days ago, not answered and not skipped yet. done = the ids of the programs this person already answered or skipped. */
export function pulseDue(plan, done, now = Date.now()) {
  const seen = new Set(Array.isArray(done) ? done : []);
  return (plan?.services || []).filter(s => { const t = Date.parse(s.date); return !s.archived && !isNaN(t) && now - t >= PULSE_AFTER_H * 36e5 && now - t <= PULSE_DAYS * 864e5 && !seen.has(s.id); })
    .sort((a, b) => String(b.date).localeCompare(String(a.date))).map(s => ({ service: s.id, title: s.title || 'Program', date: s.date }));
}
