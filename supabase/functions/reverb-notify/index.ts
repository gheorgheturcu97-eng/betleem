// Reverb: 🔔 notifications on the phone.
//   key  : the public Web Push key (made here the first time and kept server-side; the private half never leaves)
//   scan : looks at a church's program and tells every newly placed person ("Ai fost programat"), once per service and place.
//          Called by the page after a leader saves, and by reverb-hub after the church computer syncs.
//   cron : run by pg_cron 3 times a day (migration 20261201090000): `scan` for every church, plus the reminder
//          "Nu ai răspuns la programare" to whoever has not answered on the day before / the day of the service,
//          at most once per morning, noon and evening (nag.ts). Works with the phone closed.
//          On the 1st of the month, in the morning: leaders and coordinators get "Început de lună" (ask the team when they can serve).
//          Where the church switched „Feedback scurt după program” on: 2–26 hours after a program started, everyone in the team
//          gets „Cum a fost programul?” once (it opens the short form; it can be skipped).
//          Only callable with the `x-reverb-cron` secret, which lives in app_secrets and is read by the database itself.
// Only people who said "yes" on their phone get anything; nobody else's data is read or sent.
// 30 Dec 2026: a phone with the Reverb APP (iPhone) is a row whose address is Apple's; it gets the same messages through Apple
// (_shared/apns.js), only when the owner has put the three APNS_* secrets on the function. Without them those rows are skipped.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import { nagsFor, monthStartSlot, monthName, pulseAsksFor } from './nag.ts';
import { isApns, apnsConfig, apnsPass, apnsSend } from '../_shared/apns.js';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const SECRET = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  || (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default; } catch { return ''; } })();
const admin = createClient(URL_, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' };
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });

async function secrets(names: string[]) {
  const { data } = await admin.from('app_secrets').select('name, value').in('name', names);
  return Object.fromEntries((data || []).map(r => [r.name, r.value])) as Record<string, string>;
}
async function keys() {
  const m = await secrets(['vapid_public', 'vapid_private']);
  if (m.vapid_public && m.vapid_private) return m;
  const k = webpush.generateVAPIDKeys();
  await admin.from('app_secrets').upsert([{ name: 'vapid_public', value: k.publicKey }, { name: 'vapid_private', value: k.privateKey }]);
  return { vapid_public: k.publicKey, vapid_private: k.privateKey };
}
const ro = (iso: string) => new Date(iso).toLocaleString('ro-RO', { timeZone: 'Europe/Bucharest', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const same = (a: string, b: string) => {          // constant-time compare for the cron secret
  if (!a || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

type Msg = { person: string; service: string; place: string; title: string; body: string; slot?: string; tag?: string; ttl?: number; url?: string };

/** sends each message to the phones of that person (in that church); returns how many pushes went out.
 *  `mark` records it as done (push_sent for "Ai fost programat", push_nag for the reminders). */
async function deliver(church: string, list: Msg[], mark: (m: Msg) => PromiseLike<unknown>) {
  if (!list.length) return 0;
  const persons = [...new Set(list.map(f => f.person))];
  const { data: mems } = await admin.from('members').select('user_id, person_id').eq('church_id', church).in('person_id', persons);
  const users = [...new Set((mems || []).map(x => x.user_id))];
  const { data: subs } = users.length ? await admin.from('push_subs').select('endpoint, user_id, keys').in('user_id', users) : { data: [] };
  const k = await keys();
  webpush.setVapidDetails('mailto:contact@reverbw.com', k.vapid_public, k.vapid_private);
  const ap = apnsConfig({ key: Deno.env.get('APNS_KEY'), keyId: Deno.env.get('APNS_KEY_ID'), teamId: Deno.env.get('APNS_TEAM_ID') });
  let sent = 0;
  for (const f of list) {
    const uids = (mems || []).filter(x => x.person_id === f.person).map(x => x.user_id);
    const mine = (subs || []).filter(s => uids.includes(s.user_id) && (ap || !isApns(s)));   // the app's phones count only when Apple's key is here
    if (!mine.length) continue;                      // no phone said yes yet: he is told when he turns notifications on
    for (const s of mine) {
      if (isApns(s)) {                               // the phone app: through Apple
        const tag = f.tag || (f.slot ? 'rv-nag' : f.service + f.place);
        const r = await apnsSend({ fetch, jwt: await apnsPass(ap!), sub: s, msg: { title: f.title, body: f.body, url: f.url || './?tab=vProg', tag }, ttl: f.ttl || (f.slot ? 6 * 3600 : 86400) });
        if (r === 'sent') sent++; else if (r === 'gone') await admin.from('push_subs').delete().eq('endpoint', s.endpoint); else console.error('apns', r);
        continue;
      }
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys },
          JSON.stringify({ title: f.title, body: f.body, url: f.url || './?tab=vProg', tag: f.tag || (f.slot ? 'rv-nag' : f.service + f.place) }), { TTL: f.ttl || (f.slot ? 6 * 3600 : 86400) });
        sent++;
      } catch (e) {
        // deno-lint-ignore no-explicit-any
        const code = (e as any)?.statusCode;
        if (code === 404 || code === 410) await admin.from('push_subs').delete().eq('endpoint', s.endpoint);   // phone said no / gone
        else console.error('push', code, (e as Error).message);
      }
    }
    await mark(f);
  }
  return sent;
}

/** 🔔 "Ai fost programat": everyone newly placed in the next 70 days, once per service and place */
// deno-lint-ignore no-explicit-any
async function scan(church: string, doc: any) {
  const now = new Date().toISOString(), until = new Date(Date.now() + 70 * 864e5).toISOString();
  const posName: Record<string, string> = {}; for (const d of doc.departments || []) for (const p of d.positions || []) posName[p.id] = p.name;
  const wanted: Msg[] = [];
  for (const s of doc.services || []) {
    if (!(s.date >= now && s.date <= until)) continue;
    for (const [place, a] of Object.entries(s.assignments || {}) as [string, { volunteer: string; status: string }][]) {
      if (!a?.volunteer || a.status === 'declined') continue;
      wanted.push({ person: a.volunteer, service: s.id, place, title: 'Ai fost programat',
        body: `${posName[place.split('#')[0]] || 'Slujești'} · ${ro(s.date)} · ${s.title}. Apasă ca să confirmi.` });
    }
  }
  if (!wanted.length) return 0;
  const { data: done } = await admin.from('push_sent').select('person_id, service_id, place').eq('church_id', church);
  const seen = new Set((done || []).map(d => `${d.person_id}|${d.service_id}|${d.place}`));
  const fresh = wanted.filter(w => !seen.has(`${w.person}|${w.service}|${w.place}`));
  return deliver(church, fresh, f => admin.from('push_sent').upsert({ church_id: church, person_id: f.person, service_id: f.service, place: f.place }));
}

/** ⏰ "Nu ai răspuns la programare": the red days, once per morning / noon / evening */
// deno-lint-ignore no-explicit-any
async function nag(church: string, doc: any) {
  const due = nagsFor(doc);
  if (!due.length) return 0;
  const { data: done } = await admin.from('push_nag').select('person_id').eq('church_id', church).eq('slot', due[0].slot);
  const seen = new Set((done || []).map(d => d.person_id));
  // one reminder per person per slot (the first open place), even if he has several unanswered places
  const one = new Map<string, Msg>();
  for (const f of due) if (!seen.has(f.person) && !one.has(f.person)) one.set(f.person, f);
  return deliver(church, [...one.values()], f => admin.from('push_nag').upsert({ church_id: church, person_id: f.person, slot: f.slot }));
}

/** 🗓 "Început de lună": on the 1st, in the morning, every leader and coordinator is reminded to ask the team when they can
 *  serve this month („Când pot sluji”). Once per person (push_nag keeps the slot "YYYY-MM-01#m" for 3 days). */
async function monthStart(church: string, slot: string) {
  const { data: lead } = await admin.from('members').select('person_id').eq('church_id', church).in('role', ['leader', 'coordinator']);
  const persons = [...new Set((lead || []).map(x => x.person_id).filter(Boolean))] as string[];
  if (!persons.length) return 0;
  const { data: done } = await admin.from('push_nag').select('person_id').eq('church_id', church).eq('slot', slot);
  const seen = new Set((done || []).map(d => d.person_id));
  const luna = monthName();
  const list: Msg[] = persons.filter(p => !seen.has(p)).map(p => ({ person: p, service: '', place: '', slot, tag: 'rv-month', ttl: 86400, title: 'Început de lună',
    body: `Amintește-le oamenilor să completeze „Când pot sluji” pentru ${luna}. Apasă: ai mesajul gata de trimis.` }));
  return deliver(church, list, f => admin.from('push_nag').upsert({ church_id: church, person_id: f.person, slot: f.slot }));
}

/** 💬 „Cum a fost programul?”: once per person and program, only where the church switched the short feedback on
 *  (the switch lives in the leaders' part: church_lead.doc.profile.on). push_sent with place 'puls' keeps who was told. */
// deno-lint-ignore no-explicit-any
async function pulse(church: string, doc: any) {
  const due = pulseAsksFor(doc);
  if (!due.length) return 0;
  const { data: lead } = await admin.from('church_lead').select('doc').eq('church_id', church).maybeSingle();
  if (!Array.isArray(lead?.doc?.profile?.on) || !lead.doc.profile.on.includes('puls')) return 0;
  const { data: mems } = await admin.from('members').select('person_id').eq('church_id', church);
  const persons = [...new Set((mems || []).map(x => x.person_id).filter(Boolean))] as string[];
  if (!persons.length) return 0;
  const { data: done } = await admin.from('push_sent').select('person_id, service_id').eq('church_id', church).eq('place', 'puls');
  const seen = new Set((done || []).map(d => `${d.person_id}|${d.service_id}`));
  const list: Msg[] = [];
  for (const s of due) for (const p of persons) if (!seen.has(`${p}|${s.service}`))
    list.push({ person: p, service: s.service, place: 'puls', tag: 'rv-puls', ttl: 86400, url: './?puls=' + encodeURIComponent(s.service), title: 'Cum a fost programul?', body: `${s.title}: un minut. Poți sări peste el.` });
  return deliver(church, list, f => admin.from('push_sent').upsert({ church_id: church, person_id: f.person, service_id: f.service, place: 'puls' }));
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return out(405, { error: 'Doar POST' });
  // deno-lint-ignore no-explicit-any
  let m: any; try { m = await req.json(); } catch { return out(400, { error: 'Cerere greșită' }); }
  try {
    if (m.action === 'key') return out(200, { key: (await keys()).vapid_public });
    if (m.action === 'cron') {
      const { cron_secret } = await secrets(['cron_secret']);
      if (!same(req.headers.get('x-reverb-cron') || '', cron_secret || '')) return out(401, { error: 'Nu' });
      const { data: plans } = await admin.from('plans').select('church_id, doc');
      let placed = 0, reminded = 0, monthly = 0, asked = 0; const mslot = monthStartSlot();
      for (const p of plans || []) {
        try { placed += await scan(p.church_id, p.doc || {}); reminded += await nag(p.church_id, p.doc || {}); if (mslot) monthly += await monthStart(p.church_id, mslot); asked += await pulse(p.church_id, p.doc || {}); }
        catch (e) { console.error('cron', p.church_id, (e as Error).message); }      // one church never stops the others
      }
      // keep the reminder log small: what is older than 3 days is no longer needed
      await admin.from('push_nag').delete().lt('at', new Date(Date.now() - 3 * 864e5).toISOString());
      return out(200, { churches: plans?.length || 0, placed, reminded, monthly, asked });
    }
    // 🚪 30 Dec 2026: someone asked to enter a church with its code (reverb-join): its coordinators are told. Only the functions
    // themselves may ask for this. The name typed by a stranger is NOT put in the notification (it would land on lock screens).
    if (m.action === 'join') {
      if ((req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '') !== SECRET) return out(401, { error: 'Nu' });
      const church = String(m.church_id || '');
      const { data: co } = await admin.from('members').select('person_id').eq('church_id', church).eq('role', 'coordinator');
      const persons = [...new Set((co || []).map(x => x.person_id).filter(Boolean))] as string[];
      const title = m.kind === 'hub' ? 'Un calculator vrea să se lege' : 'Cineva vrea să intre în biserică';
      const sent = await deliver(church, persons.map(p => ({ person: p, service: 'join', place: 'join', tag: 'rv-join', ttl: 3600, url: './?go=more/people', title, body: 'Deschide Reverb ca să accepți sau să refuzi.' })), async () => {});
      return out(200, { sent });
    }
    if (m.action !== 'scan') return out(400, { error: 'Acțiune necunoscută' });
    const church = String(m.church_id || '');
    // who may ask: the functions themselves, or a member of that church
    const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (jwt !== SECRET) {
      const { data: u } = await admin.auth.getUser(jwt);
      if (!u.user) return out(401, { error: 'Intră cu linkul tău' });
      const { data: mem } = await admin.from('members').select('role').eq('church_id', church).eq('user_id', u.user.id).maybeSingle();
      if (!mem) return out(403, { error: 'Nu ești în această biserică' });
    }
    const { data: plan } = await admin.from('plans').select('doc').eq('church_id', church).maybeSingle();
    return out(200, { sent: await scan(church, plan?.doc || {}) });
  } catch (e) {
    console.error('reverb-notify', (e as Error).message);
    return out(500, { error: 'N-a mers' });
  }
});
