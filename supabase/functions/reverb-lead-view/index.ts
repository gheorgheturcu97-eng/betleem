// 🌉 Reverb: the leaders' part (vision, goals, tasks, meetings, groups) for a PERSON signed in on the phone (29 Dec 2026).
// Until now church_lead was read only by a church computer's key (reverb-lead). This door reads it for a person and gives
// back only that person's part: the vision to everybody, the goals to coordinators and leaders, a volunteer's own tasks
// and groups. The people list (contacts) never leaves through here. Who the person is comes from the sign-in itself
// (the JWT, checked here) and from the members table: nothing the phone says about itself is believed.
//   POST { church_id, action: 'view' }            → { lead, version }
//   POST { church_id, action: 'ops', ops: [...] } → { lead, version, done } or { error } (403 with the reason, 409 when others kept saving)
// The rules are _shared/leadserver.js (the same file as apps/web/core/leadserver.js; a test checks the copies).
// NOT deployed yet: shown to the owner first.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { leadView, saveLeadOps } from '../_shared/leadserver.js';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const SECRET = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  || (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default; } catch { return ''; } })();
const admin = createClient(URL_, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' };
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return out(405, { error: 'Doar POST' });
  // deno-lint-ignore no-explicit-any
  let m: any;
  try { m = await req.json(); } catch { return out(400, { error: 'Cerere greșită' }); }
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: u } = jwt ? await admin.auth.getUser(jwt) : { data: { user: null } };
  if (!u?.user) return out(401, { error: 'Intră întâi în Reverb online.' });
  const church = String(m.church_id || '');
  if (!/^[0-9a-f-]{36}$/i.test(church)) return out(400, { error: 'Lipsește biserica.' });
  const [{ data: mem }, { data: adm }] = await Promise.all([
    admin.from('members').select('role, leads, person_id').eq('church_id', church).eq('user_id', u.user.id).maybeSingle(),
    admin.from('reverb_admins').select('user_id').eq('user_id', u.user.id).maybeSingle()]);
  if (!mem && !adm) return out(403, { error: 'Nu ești în această biserică.' });
  const actor = { role: adm ? 'coordinator' : mem!.role, leads: mem?.leads || [], admin: !!adm, person: mem?.person_id || '' };
  const loadLead = async () => (await admin.from('church_lead').select('doc, version').eq('church_id', church).maybeSingle()).data;
  try {
    if (m.action === 'view') {
      const row = await loadLead();
      return out(200, { lead: leadView(row?.doc || {}, actor), version: row?.version || 0 });
    }
    if (m.action === 'ops') {
      const r = await saveLeadOps({
        actor, ops: m.ops, loadLead,
        loadPlan: async () => (await admin.from('plans').select('doc').eq('church_id', church).maybeSingle()).data,
        storeLead: async (doc: unknown, v: number) => {
          if (JSON.stringify(doc).length > 3_000_000) return 0;
          const q = v ? admin.from('church_lead').update({ doc, version: v + 1, updated_at: new Date().toISOString() }).eq('church_id', church).eq('version', v).select('version')
            : admin.from('church_lead').insert({ church_id: church, doc, version: 1 }).select('version');
          const { data, error } = await q;
          return !error && data?.length ? data[0].version : 0;
        },
      });
      if (r.error) return out(r.status || 400, { error: r.error, op: r.op });
      await admin.from('plan_ops').insert(r.done.map((o: unknown) => ({ church_id: church, op: o, user_id: u.user!.id })));
      return out(200, { lead: r.lead, version: r.version, done: r.done });
    }
    return out(400, { error: 'Acțiune necunoscută' });
  } catch (e) {
    console.error('reverb-lead-view', (e as Error).message);
    return out(500, { error: 'N-a mers. Mai încearcă peste un minut.' });
  }
});
