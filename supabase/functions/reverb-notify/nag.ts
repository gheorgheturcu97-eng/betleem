// Reverb: 🔔 who still has to answer, for the reminder sent from the server 3 times a day (morning, noon, evening),
// even with the phone closed. Same rule as the page (`urgency` in apps/local-hub/src/plan.js): the day before the
// service and the day itself are "red", and an unanswered place (status "pending") is reminded once per part of the day.
// Pure and dependency-free, so the hub's tests can run it (apps/local-hub/test/notify-nag.test.js).

const TZ = 'Europe/Bucharest';
const ymd = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const hourRo = (d: Date) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' }).format(d));

/** whole days between today and the service day, both counted in Romania's calendar */
export function daysLeft(serviceIso: string, now: Date = new Date()): number {
  const a = Date.parse(ymd(new Date(serviceIso)) + 'T00:00:00Z'), b = Date.parse(ymd(now) + 'T00:00:00Z');
  return Math.round((a - b) / 864e5);
}
/** 0 = morning (before 11), 1 = noon (11–17), 2 = evening, Romanian time */
export function partOfDay(now: Date = new Date()): number {
  const h = hourRo(now);
  return h < 11 ? 0 : h < 17 ? 1 : 2;
}

export type Nag = { person: string; service: string; place: string; slot: string; title: string; body: string };

/**
 * The reminders due now for one church's program document.
 * `slot` (day + part of day) is what makes each one go out at most once per morning / noon / evening.
 */
// deno-lint-ignore no-explicit-any
export function nagsFor(doc: any, now: Date = new Date()): Nag[] {
  const slot = `${ymd(now)}#${partOfDay(now)}`;
  const posName: Record<string, string> = {};
  for (const d of doc?.departments || []) for (const p of d?.positions || []) posName[p.id] = p.name;
  const out: Nag[] = [];
  for (const s of doc?.services || []) {
    if (!s?.id || !s?.date || Date.parse(s.date) < now.getTime()) continue;      // already started or over
    const left = daysLeft(s.date, now);
    if (left < 0 || left > 1) continue;                                          // only the red days
    const when = new Date(s.date).toLocaleString('ro-RO', { timeZone: TZ, weekday: 'long', hour: '2-digit', minute: '2-digit' });
    for (const [place, a] of Object.entries(s.assignments || {}) as [string, { volunteer?: string; status?: string }][]) {
      if (!a?.volunteer || a.status !== 'pending') continue;
      out.push({ person: a.volunteer, service: s.id, place, slot, title: 'Nu ai răspuns la programare',
        body: `${posName[place.split('#')[0]] || 'Slujești'} · ${s.title || 'Serviciu'}, ${left === 0 ? 'azi' : 'mâine'} (${when}). Apasă Pot sau Nu pot.` });
    }
  }
  return out;
}

/**
 * 🗓 The monthly reminder for leaders and coordinators: "ask your people when they can serve this month".
 * It is due on the 1st of the month in the morning (Romania's calendar): then this gives the slot under which it is
 * recorded (so it goes out once), else ''. The cron runs at 05:00 UTC = 07:00 in winter, 08:00 in summer.
 */
export function monthStartSlot(now: Date = new Date()): string {
  const d = ymd(now);
  return d.endsWith('-01') && partOfDay(now) === 0 ? `${d}#m` : '';
}
/** "decembrie" */
export const monthName = (now: Date = new Date()): string => new Intl.DateTimeFormat('ro-RO', { timeZone: TZ, month: 'long' }).format(now);

/**
 * 💬 „Cum a fost programul?” (29 Dec 2026): the programs whose short feedback is announced now: started between 2 and 26
 * hours ago, not archived. The cron runs 3 times a day, so each program is met at least once; who was already told is
 * kept in push_sent (place 'puls'), so nobody is told twice. Sent only where the church switched the short feedback on.
 */
// deno-lint-ignore no-explicit-any
export function pulseAsksFor(doc: any, now: Date = new Date()): { service: string; title: string }[] {
  const out: { service: string; title: string }[] = [];
  for (const s of doc?.services || []) {
    const t = Date.parse(s?.date);
    if (!s?.id || s.archived || isNaN(t)) continue;
    const h = (now.getTime() - t) / 36e5;
    if (h >= 2 && h <= 26) out.push({ service: s.id, title: s.title || 'Program' });
  }
  return out;
}
