// 💬 Feedback după program, din Reverb online. Singura cale spre tabelele reverb_feedback și reverb_feedback_answers.
// NEPUSĂ pe Supabase până nu spune proprietarul da. Se pune cu verify_jwt = false: cine răspunde nu are cont (linkul rundei
// e permisiunea), iar partea liderilor își verifică singură autentificarea, mai jos.
// Regulile sunt în _shared/feedback-server.js (încercate cu teste) și _shared/feedback-core.js (aceleași ca pe calculatorul bisericii).
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as FB from '../_shared/feedback-core.js';
import { handle } from '../_shared/feedback-server.js';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const SECRET = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  || (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default; } catch { return ''; } })();
const admin = createClient(URL_, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' };
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
// deno-lint-ignore no-explicit-any
type Row = any;
const R = 'reverb_feedback', A = 'reverb_feedback_answers';
const store = {
  round: async (id: string) => (await admin.from(R).select('*').eq('id', id).is('deleted_at', null).maybeSingle()).data,
  rounds: async (church: string) => (await admin.from(R).select('*').eq('church_id', church).is('deleted_at', null).order('opened_at', { ascending: false }).limit(300)).data || [],
  answers: async (id: string) => ((await admin.from(A).select('answer').eq('round_id', id).limit(500)).data || []).map((x: Row) => x.answer),
  mine: async (id: string, mark: string) => (await admin.from(A).select('answer').eq('round_id', id).eq('mark', mark).maybeSingle()).data?.answer || null,
  count: async (id: string) => (await admin.from(A).select('mark', { count: 'exact', head: true }).eq('round_id', id)).count || 0,
  put: async (id: string, mark: string, answer: Row) => !(await admin.from(A).upsert({ round_id: id, mark, answer })).error,   // fără utilizator, fără oră
  insert: async (row: Row) => !(await admin.from(R).insert(row)).error,
  update: async (id: string, church: string, set: Row) => !(await admin.from(R).update(set).eq('id', id).eq('church_id', church)).error,
  services: async (church: string) => ((await admin.from('plans').select('doc').eq('church_id', church).maybeSingle()).data?.doc?.services || []) as Row[],
  // 📋 a church computer's own key → its church ('' when the key is unknown or was taken back). The same check as reverb-pulse.
  hubChurch: async (key: string) => {
    if (key.length < 24 || key.length > 80) return '';
    const hex = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)))].map(x => x.toString(16).padStart(2, '0')).join('');
    const { data: dev } = await admin.from('hub_devices').select('church_id, revoked_at').eq('token_hash', hex).maybeSingle();
    return dev && !dev.revoked_at ? String(dev.church_id) : '';
  },
  // the church this user leads: the one asked for, or the first one where he is a leader or the coordinator
  leaderChurch: async (user: string, wanted: string) => {
    let q = admin.from('members').select('church_id, role').eq('user_id', user).in('role', ['leader', 'coordinator']);
    if (wanted) q = q.eq('church_id', wanted);
    return (await q.limit(1)).data?.[0]?.church_id || '';
  },
};
const ctx = () => ({ now: new Date(), uuid: () => crypto.randomUUID(), key: () => b64(crypto.getRandomValues(new Uint8Array(18))),
  sha: async (t: string) => b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))) });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const send = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });
  if (req.method !== 'POST') return send(405, { error: 'Doar POST' });
  let m: Row;
  try { const t = await req.text(); if (t.length > 60000) return send(413, { error: 'Prea mult text' }); m = JSON.parse(t); } catch { return send(400, { error: 'Cerere greșită' }); }
  let user = '';
  if (m?.action !== 'form' && m?.action !== 'answer' && m?.action !== 'hub') {          // only the leaders' side looks at who calls
    const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (jwt) user = (await admin.auth.getUser(jwt)).data?.user?.id || '';
  }
  try { const r = await handle(FB, store, m, user, ctx()); return send(r.status, r.body); }
  catch { return send(500, { error: 'Nu a mers. Mai încearcă o dată.' }); }   // nothing about the request is logged
});
