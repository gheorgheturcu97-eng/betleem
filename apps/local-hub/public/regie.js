// 🎬 Regie: the program as a run-sheet for the people who coordinate a concert or a service: what is on now and how much
// time it has left, how late we are against the plan, when it will end, what comes next and at what time, and the cues of
// each team (Copii, Lumini, Sunet, Scenă…) at the moment they are due. Pure functions: the phone page and the tests use them.

export const TEAMS = ['Copii', 'Lumini', 'Sunet', 'Scenă', 'Video', 'Trupă', 'Cor', 'Toți'];

/** The acts (Act I, Act II…): the moments of each, its planned minutes. An item with `act` starts a new one. */
export function acts(setlist) {
  const out = [];
  (setlist || []).forEach((it, i) => {
    if (it.act || !out.length) out.push({ name: it.act || '', from: i, minutes: 0 });
    out.at(-1).minutes += Number(it.minutes) || 0;
  });
  return out.filter(a => a.name || out.length > 1);
}

/**
 * Where we are. `live`: { item, since, serviceStart }; `startsAt`: the planned start (ISO), used when it is today.
 * Returns null before the program starts. Times in ms.
 */
export function schedule(setlist, live, startsAt, now = Date.now()) {
  const list = setlist || [], cur = live?.item ?? -1;
  if (cur < 0 || !list[cur] || !live.since) return null;
  const min = i => (Number(list[i]?.minutes) || 0) * 60000;
  const planned = Date.parse(startsAt || '');
  const base = planned && Math.abs(live.since - planned) < 4 * 3600000 ? planned : (live.serviceStart || live.since);
  let before = 0; for (let i = 0; i < cur; i++) before += min(i);
  const used = now - live.since, plan = min(cur), left = plan - used;
  // late = how far the clock is from the plan: the moment started late, plus what it ran over
  const late = (live.since - (base + before)) + Math.max(0, -left);
  let at = now + Math.max(0, left);
  const next = [];
  for (let i = cur + 1; i < list.length; i++) { next.push({ i, at, item: list[i] }); at += min(i); }
  const level = !plan ? 0 : left < 0 ? 3 : left <= plan * 0.1 ? 2 : left <= plan * 0.25 ? 1 : 0;
  const act = acts(list).filter(a => a.from <= cur).at(-1) || null;
  return { cur, item: list[cur], used, plan, left, level, late, endAt: at, next, act };
}

/**
 * The cues to show now, for some teams (empty = all): the ones of the moment on now, and the ones of the next moments
 * whose time to warn has come (`before` minutes before the moment starts). Each: { i, team, text, before, at, due }.
 */
export function dueCues(sch, teams = [], now = Date.now()) {
  if (!sch) return [];
  const want = c => !teams.length || teams.includes(c.team) || c.team === 'Toți';
  const out = [];
  (sch.item.cues || []).filter(want).forEach(c => out.push({ i: sch.cur, ...c, at: 0, due: true, now: true }));
  for (const n of sch.next) {
    for (const c of (n.item.cues || []).filter(want)) {
      const warn = n.at - (Number(c.before) || 0) * 60000;
      if (warn - now <= 60000 * 10) out.push({ i: n.i, ...c, at: n.at, due: now >= warn });   // the next 10 minutes: seen, and due ones ring
    }
  }
  return out;
}

export const mmss = ms => { const a = Math.abs(Math.round(ms / 1000)); return Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0'); };
export const hhmm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
