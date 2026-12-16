// 🔐 Planificare Next Level, etapa 2: the phone sends OPERATIONS, the server checks who may do them and saves.
//   POST { church_id, ops: [{ op: 'assign', … }, …] }  with the person's own sign-in (Authorization: Bearer <jwt>)
//   → { doc, version } or { error } (403 with the reason when the person may not do it, 409 when others kept saving)
// Who: members.role + members.leads (a leader of a department changes only that department); reverb_admins = coordinator.
// The rules are the same file as on the church computer and the phone (_shared/plan.js, _shared/planserver.js; a test
// in apps/local-hub checks the copies). Every saved operation also goes to plan_ops (who, what), like before.
// NOT deployed yet: Reverb online uses it only when „rv.planFn” is switched on; the old way stays until it is tried.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { savePlanOps } from '../_shared/planserver.js';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const SECRET = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  || (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default; } catch { return ''; } })();
const ANON = Deno.env.get('SUPABASE_ANON_KEY') || '';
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
  if (!church) return out(400, { error: 'Lipsește biserica.' });
  const [{ data: mem }, { data: adm }] = await Promise.all([
    admin.from('members').select('role, leads, person_id').eq('church_id', church).eq('user_id', u.user.id).maybeSingle(),
    admin.from('reverb_admins').select('user_id').eq('user_id', u.user.id).maybeSingle()]);
  if (!mem && !adm) return out(403, { error: 'Nu ești în această biserică.' });
  const actor = { role: adm ? 'coordinator' : mem!.role, leads: mem?.leads || [], admin: !!adm, person: mem?.person_id || '' };   // person: a volunteer may tick his own task
  // the base of the plan, read as the person (the same as the page does): the departments and the people with a link
  const asMe = createClient(URL_, ANON, { global: { headers: { Authorization: 'Bearer ' + jwt } }, auth: { persistSession: false } });
  const [{ data: ds }, { data: people }] = await Promise.all([
    admin.from('departments').select('name').eq('church_id', church).order('sort'),
    asMe.rpc('reverb_people', { c: church })]);
  const r = await savePlanOps({
    actor, ops: m.ops, deps: (ds || []).map((d: { name: string }) => d.name), people: people || [],
    load: async () => (await admin.from('plans').select('doc, version').eq('church_id', church).maybeSingle()).data,
    store: async (doc: unknown, v: number) => {
      const q = v ? admin.from('plans').update({ doc, version: v + 1, updated_at: new Date().toISOString(), updated_by: u.user!.id }).eq('church_id', church).eq('version', v).select('version')
        : admin.from('plans').insert({ church_id: church, doc, version: 1, updated_by: u.user!.id }).select('version');
      const { data, error } = await q;
      return !error && data?.length ? data[0].version : 0;
    },
  });
  if (r.error) return out(r.status || 400, { error: r.error, op: r.op });
  await admin.from('plan_ops').insert(r.done.map((o: unknown) => ({ church_id: church, op: o, user_id: u.user!.id })));
  return out(200, { doc: r.doc, version: r.version, done: r.done });   // done: the ops as applied (autoAssign says how many it filled)
});
