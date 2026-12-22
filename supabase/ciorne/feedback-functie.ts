// CIORNĂ (22 dec. 2026). NU e pusă pe Supabase. Ar deveni supabase/functions/reverb-feedback/index.ts, după acordul proprietarului.
// 💬 Feedback după program, din Reverb online. Singura cale spre tabelele reverb_feedback și reverb_feedback_answers (feedback.sql).
//   POST { church_id, action, … }  cu autentificarea omului (Authorization: Bearer <jwt>)
//   • oricine e în biserică:  'list' (rundele deschise, fără răspunsuri) · 'form' { round, d } · 'answer' { round, d, answer }
//   • liderii și coordonatorii: 'board' (runde + rezultat) · 'open' { service, days } · 'close' · 'reopen' · 'remove' · 'task' { round, text }
// Regulile sunt aceleași ca pe calculatorul bisericii: _shared/feedback-core.js (copie a apps/local-hub/public/feedback-core.js).
// Ce NU face, intenționat: nu scrie nicăieri cine a răspuns. „d” e un număr la întâmplare ținut pe telefon; aici se amestecă
// cu runda și doar semnul rezultat ajunge în tabel. Funcția știe cine cheamă (ca să verifice că e din biserică), dar nu notează.
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as FB from '../_shared/feedback-core.js';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const SECRET = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  || (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default; } catch { return ''; } })();
const admin = createClient(URL_, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' };
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });
const sha = async (t: string) => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, 32);
// deno-lint-ignore no-explicit-any
type Row = any;
// a round as feedback-core.js knows it (the hub's shape), from the table's row and its answers
const asRound = (r: Row, answers: Row[] = []) => ({ id: r.id, service: r.service_id, title: r.title, date: r.service_date || '', opened: r.opened_at, until: r.until, closed: r.closed_at || '', tasks: r.tasks || [], answers: answers.map(a => a.answer) });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return out(405, { error: 'Doar POST' });
  let m: Row;
  try { m = await req.json(); } catch { return out(400, { error: 'Cerere greșită' }); }
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: u } = jwt ? await admin.auth.getUser(jwt) : { data: { user: null } };
  if (!u?.user) return out(401, { error: 'Intră întâi în Reverb online.' });
  const church = String(m.church_id || ''); if (!church) return out(400, { error: 'Lipsește biserica.' });
  const [{ data: mem }, { data: adm }] = await Promise.all([
    admin.from('members').select('role').eq('church_id', church).eq('user_id', u.user.id).maybeSingle(),
    admin.from('reverb_admins').select('user_id').eq('user_id', u.user.id).maybeSingle()]);
  if (!mem && !adm) return out(403, { error: 'Nu ești în această biserică.' });
  const lead = !!adm || ['leader', 'coordinator'].includes(mem!.role), now = new Date();
  const rounds = async () => (await admin.from('reverb_feedback').select('*').eq('church_id', church).is('deleted_at', null).order('opened_at', { ascending: false }).limit(300)).data || [];
  const one = async (id: unknown) => (await admin.from('reverb_feedback').select('*').eq('church_id', church).eq('id', String(id || '')).is('deleted_at', null).maybeSingle()).data;
  const answersOf = async (id: string) => (await admin.from('reverb_feedback_answers').select('answer').eq('round_id', id).limit(500)).data || [];
  const services = async () => ((await admin.from('plans').select('doc').eq('church_id', church).maybeSingle()).data?.doc?.services || []) as Row[];

  // ── oricine e în biserică ──
  if (m.action === 'list') return out(200, { rounds: (await rounds()).map((r: Row) => asRound(r)).filter(r => FB.isOpen(r, now)).map(r => FB.formOf(r, now)) });
  if (m.action === 'form' || m.action === 'answer') {
    const r = await one(m.round); if (!r) return out(404, { error: 'Feedbackul pentru acest program nu mai există.' });
    if (!/^[\w-]{16,80}$/.test(String(m.d || ''))) return out(400, { error: 'Răspuns fără semn' });
    const mark = await sha(r.id + ':' + m.d), round = asRound(r);
    if (m.action === 'form') {
      const mine = (await admin.from('reverb_feedback_answers').select('answer').eq('round_id', r.id).eq('mark', mark).maybeSingle()).data?.answer || null;
      return out(200, { ...FB.formOf(round, now), mine });
    }
    if (!FB.isOpen(round, now)) return out(400, { error: 'Feedbackul pentru acest program s-a închis.' });
    const clean = FB.cleanAnswer(m.answer); if (typeof clean === 'string') return out(400, { error: clean });
    const { count } = await admin.from('reverb_feedback_answers').select('mark', { count: 'exact', head: true }).eq('round_id', r.id);
    if ((count || 0) >= 500) return out(400, { error: 'Prea multe răspunsuri' });
    const { error } = await admin.from('reverb_feedback_answers').upsert({ round_id: r.id, mark, answer: clean });   // fără user_id, fără oră
    return error ? out(500, { error: 'Nu s-a salvat. Mai încearcă o dată.' }) : out(200, { ok: true });
  }

  // ── liderii ──
  if (!lead) return out(403, { error: 'Feedbackul îl deschid și îl citesc doar liderii.' });
  if (m.action === 'open') {
    const all = (await rounds()).map((r: Row) => asRound(r)), s = (await services()).find(x => x.id === m.service);
    if (!s || !s.date || new Date(s.date) > now) return out(400, { error: 'Alege un program care a trecut.' });
    const made = FB.openRound(all, s, { days: m.days, id: crypto.randomUUID(), key: crypto.randomUUID() }, now);   // key: cerută de regulă, nefolosită online
    if (typeof made === 'string') return out(400, { error: made });
    const { error } = await admin.from('reverb_feedback').insert({ id: made.id, church_id: church, service_id: made.service, title: made.title, service_date: made.date || null, opened_at: made.opened, until: made.until, opened_by: u.user.id });
    if (error) return out(500, { error: 'Nu s-a deschis.' });
  } else if (['close', 'reopen', 'remove', 'task'].includes(m.action)) {
    const r = await one(m.round); if (!r) return out(404, { error: 'Runda nu există' });
    const text = String(m.text || '').trim().slice(0, 300);
    if (m.action === 'task' && !text) return out(400, { error: 'Rând gol' });
    const week = new Date(now.getTime() + 7 * 86400000).toISOString();
    const set = m.action === 'close' ? { closed_at: now.toISOString() } : m.action === 'reopen' ? { closed_at: null, until: r.until > week ? r.until : week }
      : m.action === 'remove' ? { deleted_at: now.toISOString() }                       // în coș: rândul rămâne, ascuns
      : { tasks: [...new Set([...(r.tasks || []), text])].slice(0, 200) };              // sarcina în sine o scrie telefonul prin reverb-plan (saveTask)
    const { error } = await admin.from('reverb_feedback').update(set).eq('id', r.id).eq('church_id', church);
    if (error) return out(500, { error: 'Nu s-a salvat.' });
  } else if (m.action !== 'board') return out(400, { error: 'Nu știu ce să fac' });
  const all = await rounds(), svc = await services(), board = [];
  for (const r of all) board.push({ ...FB.summaryOf(asRound(r, await answersOf(r.id)), now), numbers: FB.numbersOf(svc.find(x => x.id === r.service_id)) });
  return out(200, { rounds: board, min: FB.MIN, services: FB.pastOf(svc, now).filter((s: Row) => !board.some(b => b.service === s.id && b.open)) });
});
