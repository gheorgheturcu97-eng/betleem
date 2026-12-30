// 🚪 Codul bisericii: intrarea unui om sau a unui calculator cu codul fix al bisericii și cu acceptul unui coordonator.
// Singura cale spre tabelele church_codes și join_requests. NEPUSĂ pe Supabase până nu spune proprietarul da.
// Se pune cu verify_jwt = false: cine cere intrarea nu are încă un cont; partea coordonatorilor își verifică singură
// autentificarea, mai jos. Regulile sunt în _shared/join-server.js (încercate cu teste).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { handle } from '../_shared/join-server.js';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const SECRET = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  || (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default; } catch { return ''; } })();
const admin = createClient(URL_, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' };
// deno-lint-ignore no-explicit-any
type Row = any;
const J = 'join_requests';
const hex = async (t: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
const token = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const list = (v: unknown) => (Array.isArray(v) ? v : []).map(x => String(x).trim().slice(0, 60)).filter(Boolean).slice(0, 12);

const store = {
  // coduri greșite, numărate la un loc cu cele ale codurilor de calculator (aceeași ușă, aceeași răbdare)
  fails: async () => (await admin.from('hub_code_fails').select('id', { count: 'exact', head: true }).gt('at', new Date(Date.now() - 10 * 60000).toISOString())).count || 0,
  fail: async () => { await admin.from('hub_code_fails').insert({}); await admin.from('hub_code_fails').delete().lt('at', new Date(Date.now() - 864e5).toISOString()); },
  churchByCode: async (code: string) => {
    const { data: c } = await admin.from('church_codes').select('church_id').eq('code', code).maybeSingle();
    if (!c) return null;
    const { data: ch } = await admin.from('churches').select('id, name, closed_at').eq('id', c.church_id).maybeSingle();
    return ch ? { id: String(ch.id), name: String(ch.name || ''), closed: !!ch.closed_at } : null;
  },
  code: async (church: string) => (await admin.from('church_codes').select('code').eq('church_id', church).maybeSingle()).data?.code || '',
  setCode: async (church: string, code: string, by: string) => !(await admin.from('church_codes').upsert({ church_id: church, code, made_by: by, created_at: new Date().toISOString() })).error,
  bySecret: async (hashes: string[]) => (await admin.from(J).select('*').in('secret_hash', hashes).limit(1)).data?.[0] || null,
  request: async (id: string) => (await admin.from(J).select('*').eq('id', id).maybeSingle()).data,
  waiting: async (church: string, now: Date) => (await admin.from(J).select('id, kind, name, device, created_at').eq('church_id', church).eq('state', 'waiting').gt('expires_at', now.toISOString()).order('created_at').limit(40)).data || [],
  add: async (row: Row) => {
    await admin.from(J).delete().lt('expires_at', new Date(Date.now() - 30 * 864e5).toISOString());      // curățenie: ce s-a stins de o lună
    return !(await admin.from(J).insert(row)).error;
  },
  drop: async (id: string) => { await admin.from(J).delete().eq('id', id).eq('state', 'waiting'); },
  // hotărârea se scrie o singură dată: doar dacă cererea e încă în starea așteptată (doi coordonatori nu răspund de două ori)
  decide: async (id: string, set: Row, from = 'waiting') => ((await admin.from(J).update(set).eq('id', id).eq('state', from).select('id')).data || []).length === 1,
  canManage: async (uid: string, church: string) => {
    const { data: adm } = await admin.from('reverb_admins').select('user_id').eq('user_id', uid).maybeSingle();
    if (adm) return true;
    const { data: m } = await admin.from('members').select('role').eq('church_id', church).eq('user_id', uid).maybeSingle();
    return m?.role === 'coordinator';
  },
  hubs: async (church: string) => (await admin.from('hub_devices').select('main, last_seen').eq('church_id', church).is('revoked_at', null)).data || [],
  // 🔗 exact ce face „Leagă” după scanarea codului QR (reverb-link · hubCode cu pair): calculatorului i se dă voie, cheia și-o ia singur
  letHub: async (r: Row, main: boolean, until: string) => {
    const { error } = await admin.from('hub_codes').insert({ code_hash: r.secret_hash, church_id: r.church_id, main, expires_at: until });
    return !error || error.code === '23505';
  },
  invite: async (id: string) => (await admin.from('invites').select('id, church_id, revoked_at').eq('id', id).maybeSingle()).data,
  // un om nou la „Oameni”: membru, fără departamente. Linkul lui nu îl vede nimeni (coordonatorul poate face oricând „Link nou”).
  newInvite: async (church: string, by: string, name: string) => {
    const { data, error } = await admin.from('invites').insert({ church_id: church, token_hash: await hex(token()), role: 'member', departments: [], leads: [],
      display_name: name, created_by: by, expires_at: new Date(Date.now() + 60 * 864e5).toISOString() }).select('id').single();
    if (error) return '';
    await admin.from('invites').update({ person_id: data.id }).eq('id', data.id);
    return String(data.id);
  },
  dropInvite: async (id: string) => { await admin.from('invites').update({ revoked_at: new Date().toISOString() }).eq('id', id).is('user_id', null); },
  // intrarea omului acceptat: aceiași pași ca la deschiderea unui link personal (reverb-link · redeem)
  signIn: async (r: Row) => {
    const { data: inv } = await admin.from('invites').select('*').eq('id', r.invite_id || '').maybeSingle();
    if (!inv || inv.revoked_at || inv.church_id !== r.church_id) return null;
    let uid = inv.user_id as string | null, email = '';
    if (uid) { const { data } = await admin.auth.admin.getUserById(uid); email = data.user?.email || ''; if (!email) uid = null; }
    if (!uid) {
      email = `${inv.id}@membri.reverbw.com`;
      const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { name: inv.display_name || '' } });
      if (error) throw new Error(error.message);
      uid = data.user.id;
      await admin.from('invites').update({ user_id: uid }).eq('id', inv.id);
    }
    await admin.from('members').upsert({ church_id: inv.church_id, user_id: uid, role: inv.role, departments: inv.departments || [], leads: inv.leads || [],
      person_id: inv.person_id || inv.id, display_name: inv.display_name }, { onConflict: 'church_id,user_id' });
    for (const x of Array.isArray(inv.also) ? inv.also : []) {
      if (!x?.church_id) continue;
      await admin.from('members').upsert({ church_id: x.church_id, user_id: uid, role: ['member', 'leader', 'coordinator'].includes(x.role) ? x.role : 'member',
        departments: list(x.departments), leads: x.role === 'leader' ? list(x.leads) : [], person_id: inv.person_id || inv.id, display_name: inv.display_name },
        { onConflict: 'church_id,user_id', ignoreDuplicates: true });
    }
    const { data: link, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email });
    if (error) throw new Error(error.message);
    await admin.from('invites').update({ last_used_at: new Date().toISOString() }).eq('id', inv.id);
    return { token_hash: link.properties.hashed_token, type: 'magiclink' };
  },
  // 🔔 coordonatorii află că așteaptă cineva (reverb-notify · join). Dacă nu merge, cererea rămâne oricum în listă.
  tell: async (church: string, kind: string) => {
    try { await fetch(`${URL_}/functions/v1/reverb-notify`, { method: 'POST', signal: AbortSignal.timeout(6000),
      headers: { 'content-type': 'application/json', authorization: `Bearer ${SECRET}` }, body: JSON.stringify({ action: 'join', church_id: church, kind }) }); } catch { /* fără notificare */ }
  },
};
const ctx = () => ({ now: new Date(), sha: hex, bytes: (n: number) => crypto.getRandomValues(new Uint8Array(n)) });
const OPEN = ['ask', 'wait', 'cancel'];

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const send = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });
  if (req.method !== 'POST') return send(405, { error: 'Doar POST' });
  let m: Row;
  try { const t = await req.text(); if (t.length > 4000) return send(413, { error: 'Prea mult text' }); m = JSON.parse(t); } catch { return send(400, { error: 'Cerere greșită' }); }
  let user = '';
  if (!OPEN.includes(String(m?.action))) {                       // doar partea coordonatorilor se uită la cine cheamă
    const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (jwt) user = (await admin.auth.getUser(jwt)).data?.user?.id || '';
  }
  try { const r = await handle(store, m, user, ctx()); return send(r.status, r.body); }
  catch { return send(500, { error: 'Nu a mers. Mai încearcă o dată.' }); }   // nimic despre cerere nu ajunge în jurnal
});
