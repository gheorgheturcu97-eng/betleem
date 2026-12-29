// 💬 Reverb: the short feedback after a program (29 Dec 2026). Every person of the team answers a few questions on the phone
// or skips them; the leaders get the answers gathered, with no names, in „Ordinea de zi”.
//   POST { church_id, action: 'mine' }                                   → { on, due: [{ service, title, date }], leads }
//   POST { church_id, action: 'answer', service, answers | skip: true }  → { ok, due }
//   POST { church_id, action: 'summary' }                                → { on, list }   (coordinators and leaders only)
//   POST { action: 'hub', key }                                          → { on, list }   (a church computer, with its own key)
// Who the person is comes from the sign-in itself (the JWT, checked here) and from the members table; the church of a
// computer comes from its key. Nothing the caller says about itself is believed. The rules are _shared/pulseserver.js
// (tested without a database). Table program_pulse has no policy for people: only this function reads or writes it, and a row
// holds no user and no hour: only a fingerprint of the person for that one program (so nobody answers twice).
// NOT deployed yet: shown to the owner first.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { pulseMine, pulseAnswer, pulseSummaries, pulseForHub } from '../_shared/pulseserver.js';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const SECRET = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  || (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default; } catch { return ''; } })();
const admin = createClient(URL_, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' };
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });
async function sha256(s: string) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}
/** the person's sign for ONE program: a fingerprint, so the table holds neither the user nor a way to follow one person across programs */
const markOf = (church: string, service: string, uid: string) => sha256(`puls:${church}:${service}:${uid}`);
const fail = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

/** the database, as the rules ask for it, for ONE church */
const dbOf = (church: string) => ({
  loadPlan: async () => (await admin.from('plans').select('doc').eq('church_id', church).maybeSingle()).data?.doc || null,
  loadLead: async () => (await admin.from('church_lead').select('doc').eq('church_id', church).maybeSingle()).data?.doc || null,
  mine: async (uid: string, ids: string[]) => {
    const marks = await Promise.all(ids.map(id => markOf(church, id, uid)));
    const { data, error } = await admin.from('program_pulse').select('service_id, mark').eq('church_id', church).in('mark', marks); fail(error);
    return (data || []).map(r => r.service_id); },
  put: async (row: { service_id: string; uid: string; answers: unknown; skipped: boolean }) => {
    const { error } = await admin.from('program_pulse').upsert({ church_id: church, service_id: row.service_id, mark: await markOf(church, row.service_id, row.uid), answers: row.answers, skipped: row.skipped },
      { onConflict: 'church_id,service_id,mark' }); fail(error); },
  rows: async (ids: string[]) => { const { data, error } = await admin.from('program_pulse').select('service_id, answers, skipped').eq('church_id', church).in('service_id', ids); fail(error); return data || []; },
  members: async () => { const { count, error } = await admin.from('members').select('user_id', { count: 'exact', head: true }).eq('church_id', church); fail(error); return count || 0; },
});

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return out(405, { error: 'Doar POST' });
  // deno-lint-ignore no-explicit-any
  let m: any;
  try { m = await req.json(); } catch { return out(400, { error: 'Cerere greșită' }); }
  try {
    if (m.action === 'hub') {                                   // a church computer: its key says which church
      const key = String(m.key || '');
      if (key.length < 24 || key.length > 80) return out(403, { error: 'Cheia calculatorului nu e bună' });
      const { data: dev } = await admin.from('hub_devices').select('church_id, revoked_at').eq('token_hash', await sha256(key)).maybeSingle();
      if (!dev || dev.revoked_at) return out(403, { error: 'Cheia calculatorului nu mai e valabilă. Fă una nouă din Reverb online.' });
      const r = await pulseForHub({ db: dbOf(dev.church_id as string) });
      return out(r.status, r);
    }
    const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u } = jwt ? await admin.auth.getUser(jwt) : { data: { user: null } };
    if (!u?.user) return out(401, { error: 'Intră întâi în Reverb online.' });
    const church = String(m.church_id || '');
    if (!/^[0-9a-f-]{36}$/i.test(church)) return out(400, { error: 'Lipsește biserica.' });
    const [{ data: mem }, { data: adm }] = await Promise.all([
      admin.from('members').select('role').eq('church_id', church).eq('user_id', u.user.id).maybeSingle(),
      admin.from('reverb_admins').select('user_id').eq('user_id', u.user.id).maybeSingle()]);
    // an answer is a member's own; the administrator of Reverb who is not in this church may read the gathered answers, not answer
    const actor = { uid: u.user.id, member: !!mem || (m.action === 'summary' && !!adm), role: mem?.role || '', admin: !!adm };
    const db = dbOf(church);
    const r = m.action === 'mine' ? await pulseMine({ actor, db })
      : m.action === 'answer' ? await pulseAnswer({ actor, input: { service: m.service, answers: m.answers, skip: m.skip === true }, db })
      : m.action === 'summary' ? await pulseSummaries({ actor, db })
      : { status: 400, error: 'Acțiune necunoscută' };
    return out(r.status, r);
  } catch (e) {
    console.error('reverb-pulse', (e as Error).message);
    return out(500, { error: 'N-a mers. Mai încearcă peste un minut.' });
  }
});
