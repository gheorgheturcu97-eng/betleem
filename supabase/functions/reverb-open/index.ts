// 🏠 Reverb: a church opens itself (29 Dec 2026). open / adminLink are called only by the church computer (the desktop
// app), never by a page; close / reopen only by the administrator's page, with his sign-in.
//   open      {name, city, admin, device} : a new church, this computer's key, and the first coordinator link (shown by the
//                                            computer as a QR to the person sitting at it). Counted and limited.
//   adminLink {key, lost}                  : the church's own computer asks for a new link for the same coordinator
//                                            (new or lost phone). Only for churches that opened themselves.
//   close / reopen {church_id, name}      : only the Reverb administrator (his sign-in is checked here, on the server). Closing
//                                            stops the church's computers, links and people's access and deletes nothing;
//                                            what was stopped is kept in church_closed and put back by reopen.
// The rules are in _shared/openserver.js (tested in apps/local-hub/test/openserver.test.js). Keys and links are kept only
// as fingerprints; nothing typed by the person is written to the log.
// On Supabase since 29 Dec 2026, after the owner's yes (with the migration 20261229200000_reverb_self_open.sql).
// close / reopen: NOT on Supabase yet (need the migration 20261229210000_reverb_church_close.sql and the owner's yes).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { openChurch, adminLink, closeChurch, reopenChurch } from '../_shared/openserver.js';

const SECRET = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  || (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default; } catch { return ''; } })();
const admin = createClient(Deno.env.get('SUPABASE_URL')!, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

async function sha256(s: string) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}
function newToken() {
  const b = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
// deno-lint-ignore no-explicit-any
const must = async (q: any) => { const { data, error } = await q; if (error) throw new Error(error.message); return data; };
// deno-lint-ignore no-explicit-any
async function insertInvite(row: any) {
  const d = await must(admin.from('invites').insert(row).select('id').single());
  if (!row.person_id) await must(admin.from('invites').update({ person_id: d.id }).eq('id', d.id));   // the person in the program, kept on a new link
  return d.id;
}

Deno.serve(async req => {
  if (req.method !== 'POST') return out(405, { error: 'Doar POST' });
  // deno-lint-ignore no-explicit-any
  let m: any;
  try { m = await req.json(); } catch { return out(400, { error: 'Cerere greșită' }); }
  try {
    if (m.action === 'open') {
      const source = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
      await admin.from('church_opens').delete().lt('at', new Date(Date.now() - 3 * 864e5).toISOString());
      const r = await openChurch({
        input: m, source, newToken, sha256,
        db: {
          countOpens: async (since: string, src: string | null) => {
            let q = admin.from('church_opens').select('id', { count: 'exact', head: true }).gt('at', since);
            if (src) q = q.eq('source', src);
            const { count, error } = await q; if (error) throw new Error(error.message); return count || 0;
          },
          logOpen: (src: string) => must(admin.from('church_opens').insert({ source: src || null })),
          insertChurch: (row: unknown) => must(admin.from('churches').insert(row).select('id, name').single()),
          dropChurch: (id: string) => must(admin.from('churches').delete().eq('id', id).eq('self_opened', true)),
          insertDevice: (row: unknown) => must(admin.from('hub_devices').insert(row)),
          insertInvite,
        },
      });
      return out(r.status, r.status === 200 ? { key: r.key, token: r.token, church: r.church, minutes: r.minutes } : { error: r.error });
    }
    if (m.action === 'adminLink') {
      const r = await adminLink({
        key: m.key, lost: m.lost === true, newToken, sha256,
        db: {
          deviceByHash: async (h: string) => (await admin.from('hub_devices').select('id, church_id, main, revoked_at').eq('token_hash', h).maybeSingle()).data,
          church: async (id: string) => (await admin.from('churches').select('id, name, self_opened').eq('id', id).maybeSingle()).data,
          hubInvites: (c: string) => must(admin.from('invites').select('id, user_id, person_id, display_name, revoked_at, created_at')
            .eq('church_id', c).eq('role', 'coordinator').eq('by_hub', true).order('created_at', { ascending: false }).limit(50)),
          countLinks: async (c: string, since: string) => {
            const { count, error } = await admin.from('invites').select('id', { count: 'exact', head: true }).eq('church_id', c).eq('role', 'coordinator').eq('by_hub', true).gt('created_at', since);
            if (error) throw new Error(error.message); return count || 0;
          },
          revokeInvite: (id: string) => must(admin.from('invites').update({ revoked_at: new Date().toISOString() }).eq('id', id)),
          killSessions: (uid: string) => must(admin.rpc('reverb_kill_sessions', { uid })),
          insertInvite,
        },
      });
      return out(r.status, r.status === 200 ? { token: r.token, minutes: r.minutes } : { error: r.error });
    }
    if (m.action === 'close' || m.action === 'reopen') {
      const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
      const uid = jwt ? (await admin.auth.getUser(jwt)).data.user?.id || '' : '';
      const ids = (rows: { id: string }[] | null) => (rows || []).map(x => x.id);
      const db = {
        isAdmin: async (u: string) => !!(await admin.from('reverb_admins').select('user_id').eq('user_id', u).maybeSingle()).data,
        church: async (id: string) => /^[0-9a-f-]{36}$/i.test(id) ? (await admin.from('churches').select('id, name, closed_at').eq('id', id).maybeSingle()).data : null,
        closure: async (id: string) => must(admin.from('church_closed').select('*').eq('church_id', id).maybeSingle()),
        saveClosure: (row: unknown) => must(admin.from('church_closed').upsert(row, { onConflict: 'church_id' })),
        dropClosure: (id: string) => must(admin.from('church_closed').delete().eq('church_id', id)),
        openDevices: async (id: string) => ids(await must(admin.from('hub_devices').select('id').eq('church_id', id).is('revoked_at', null))),
        openInvites: async (id: string) => ids(await must(admin.from('invites').select('id').eq('church_id', id).is('revoked_at', null))),
        members: (id: string) => must(admin.from('members').select('*').eq('church_id', id)),
        setClosed: (id: string, at: string | null) => must(admin.from('churches').update({ closed_at: at }).eq('id', id)),
        stampDevices: (list: string[], at: string | null) => must(admin.from('hub_devices').update({ revoked_at: at }).in('id', list)),
        dropCodes: (id: string) => must(admin.from('hub_codes').delete().eq('church_id', id)),
        stampInvites: (list: string[], at: string | null) => must(admin.from('invites').update({ revoked_at: at }).in('id', list)),
        dropMembers: (id: string) => must(admin.from('members').delete().eq('church_id', id)),
        putMember: async (row: unknown) => !(await admin.from('members').upsert(row, { onConflict: 'church_id,user_id' })).error,
      };
      const r = m.action === 'close' ? await closeChurch({ uid, church: m.church_id, name: m.name, db }) : await reopenChurch({ uid, church: m.church_id, db });
      return out(r.status, r);
    }
    return out(400, { error: 'Acțiune necunoscută' });
  } catch (e) {
    console.error('reverb-open', (e as Error).message);
    return out(500, { error: 'N-a mers. Mai încearcă peste un minut.' });
  }
});
