// 🛤 B8 + 📊 B9: the road of a new person and the numbers that count themselves. Pure code: the page gives the people list
// (which never leaves the church's computers unsealed) and gets back columns and counts. Only NUMBERS are ever shown outside
// the people list; no score is kept on a person: a stage and a tick say where someone is, not how good he is.

/** 🎓 formation, ticked on a person with the day it happened */
export const MARKS = { ucenicie: 'Cursul de ucenicie', lideri: 'Școala de lideri', botez: 'Botezul' };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** marks as they are kept: { ucenicie: '2026-12-22', … } (only the known ones, only with a day) */
export function cleanMarks(m) {
  const out = {};
  for (const k of Object.keys(MARKS)) { const v = m?.[k]; if (v) out[k] = DAY.test(String(v).slice(0, 10)) ? String(v).slice(0, 10) : new Date().toISOString().slice(0, 10); }
  return out;
}
/** the stage of a person changes: the new stage and the trace of the road (when he reached each stage; the last 30) */
export function moveStage(target, stage, at = new Date().toISOString()) {
  const s = String(stage || '').slice(0, 8); if ((target.stage || '') === s) return false;
  target.stage = s; target.road = [...(Array.isArray(target.road) ? target.road : []), { s, at }].slice(-30);
  return true;
}

const came = (ev, pid) => Object.entries(ev || {}).filter(([, recs]) => recs?.[pid]?.att).map(([eid, recs]) => ({ event: eid, at: recs[pid].att.at || '' }));

/** 🛤 The road: one column per stage with the people on it, and „waiting”: the ones who CAME to something and are on no stage
 *  yet, so a guest does not vanish after the event (the latest first). `first` = the stage a leader would most likely start
 *  them on; it is only shown as a proposal, the leader chooses. People of the teams are never „waiting”: they already serve. */
export function roadBoard(people = [], stages = [], ev = {}) {
  const known = new Set(stages.map(s => s.id));
  const cols = stages.map(s => ({ ...s, people: people.filter(p => p.stage === s.id).sort((a, b) => a.name.localeCompare(b.name, 'ro')) }));
  const waiting = people.filter(p => !p.member && !known.has(p.stage || '')).map(p => { const c = came(ev, p.id); return { ...p, times: c.length, last: c.map(x => x.at).sort().pop() || '' }; })
    .filter(p => p.times > 0).sort((a, b) => b.last.localeCompare(a.last) || a.name.localeCompare(b.name, 'ro'));
  return { cols, waiting, first: stages[0]?.id || '', on: cols.reduce((n, c) => n + c.people.length, 0) };
}

/** 📊 What the church measures, counted from what is already written down (attendance ticks, teams, groups, the road, the
 *  formation ticks) instead of being typed by hand. `step(p)` = the step of a person (aparținător / membru / voluntar / lider). */
export function churchNumbers({ people = [], ev = {}, plan = {}, step = () => '', stages = [], now = Date.now() } = {}) {
  const day = new Date(now).toISOString().slice(0, 10), year = day.slice(0, 4), ids = new Set(people.map(p => p.id));
  const past = (plan.services || []).filter(s => !s.archived && +new Date(s.date) <= now + 864e5).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const counted = past.map(s => Object.entries(ev[s.id] || {}).filter(([pid, r]) => r?.att && ids.has(pid)).reduce((n, [, r]) => n + 1 + (Number(r.att.party) || 0), 0)).filter(n => n > 0).slice(0, 8);
  const groups = plan.groups || [], since = new Date(now - 35 * 864e5).toISOString().slice(0, 10);
  const mark = k => people.filter(p => p.marks?.[k]), steps = people.map(step);
  return {
    people: people.length,
    attendance: { avg: counted.length ? Math.round(counted.reduce((a, b) => a + b, 0) / counted.length) : 0, programs: counted.length },
    serving: { n: steps.filter(s => s === 'voluntar' || s === 'lider').length, leaders: steps.filter(s => s === 'lider').length },
    groups: { met: groups.filter(g => (g.meets || []).some(m => String(m.date || '') >= since)).length, all: groups.length, people: new Set(groups.flatMap(g => [g.leader, g.helper, ...(g.members || [])].filter(Boolean))).size },
    discipled: mark('ucenicie').length, trained: mark('lideri').length,
    baptized: { all: mark('botez').length, year: mark('botez').filter(p => String(p.marks.botez).startsWith(year)).length },
    road: stages.map(s => ({ id: s.id, name: s.name, n: people.filter(p => p.stage === s.id).length })),
  };
}

const lastN = n => n === 1 ? 'ultimul program' : `ultimele ${n} programe`;
const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** One indicator written by the church (its text) → the number counted now, as a short text, or '' when nothing here counts it. */
export function indicatorNow(text, N) {
  const t = fold(text); if (!N) return '';
  if (/prezent|participa|vin duminic|frecvent/.test(t)) return N.attendance.programs ? `${N.attendance.avg} în medie (${lastN(N.attendance.programs)} cu prezența bifată)` : '';
  if (/botez/.test(t)) return `${N.baptized.year} anul acesta (${N.baptized.all} în total)`;
  if (/scoala de lideri|lideri formati|lideri noi|formare de lideri|formati ca lideri/.test(t)) return `${N.trained} au făcut școala de lideri`;
  if (/ucenici|catehe/.test(t)) return `${N.discipled} au făcut cursul de ucenicie`;
  if (/grup/.test(t)) return N.groups.all ? `${N.groups.met} din ${N.groups.all} grupuri s-au întâlnit în ultimele 5 săptămâni (${N.groups.people} oameni în grupuri)` : '';
  if (/slujesc|slujire|voluntar|echipe|implicat/.test(t)) return `${N.serving.n} slujesc în echipe (din ${N.people} oameni)`;
  if (/lider/.test(t)) return `${N.serving.leaders} lideri`;
  return '';
}
/** the counted numbers as one line for the people list */
export function numbersLine(N) {
  if (!N) return '';
  return [N.attendance.programs ? `prezența medie ${N.attendance.avg} (${lastN(N.attendance.programs)} cu prezența bifată)` : '', `slujesc ${N.serving.n} din ${N.people}`,
    N.groups.all ? `${N.groups.met} din ${N.groups.all} grupuri s-au întâlnit luna aceasta` : '', N.road.some(r => r.n) ? 'pe drum: ' + N.road.filter(r => r.n).map(r => `${r.name} ${r.n}`).join(', ') : '',
    N.discipled ? `cursul de ucenicie ${N.discipled}` : '', N.trained ? `școala de lideri ${N.trained}` : '', N.baptized.all ? `botezați ${N.baptized.all} (${N.baptized.year} anul acesta)` : ''].filter(Boolean).join(' · ');
}
