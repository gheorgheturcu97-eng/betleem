// 📅 N6b pas 5: a person's calendar from home (Apple / Google subscribe once; they ask again every hour).
//   GET ?c=<church_id>&k=<calKey>  → text/calendar, or 404. No sign-in (calendar apps cannot send one): the key IS the
//   permission. It is the person's own key (made or stopped on his personal page), not his personal link: stopping it stops
//   only the calendar. The key itself never leaves the church computer: online there is only its SHA-256 (volunteer.calHash,
//   sent by reverb-sync), so a member who can read the plan cannot rebuild anyone's link. The key is never logged here.
// The events come from the same rule as on the church computer: calendarFeed in _shared/plan.js.
// NOT deployed yet: the owner read it on 16 dec. and decided to deploy it AFTER the 20 dec. concert, with the hub update.
// Deploy with verify_jwt = false.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { calendarFeed } from '../_shared/plan.js';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const SECRET = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  || (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default; } catch { return ''; } })();
const admin = createClient(URL_, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const no = () => new Response('Linkul de calendar nu mai e valabil.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
const sha = async (t: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

Deno.serve(async req => {
  if (req.method !== 'GET') return new Response('Doar GET', { status: 405 });
  const q = new URL(req.url).searchParams, church = String(q.get('c') || ''), key = String(q.get('k') || '');
  if (!/^[0-9a-f-]{36}$/i.test(church) || key.length < 20) return no();
  const [{ data: row }, { data: ch }] = await Promise.all([
    admin.from('plans').select('doc').eq('church_id', church).maybeSingle(),
    admin.from('churches').select('name').eq('id', church).maybeSingle()]);
  const h = await sha(key);
  // deno-lint-ignore no-explicit-any
  const v = (row?.doc?.volunteers || []).find((x: any) => typeof x.calHash === 'string' && same(x.calHash, h));
  if (!v) return no();
  return new Response(calendarFeed(row!.doc, v.id, { church: ch?.name || 'Reverb' }), { headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'no-store' } });
});
