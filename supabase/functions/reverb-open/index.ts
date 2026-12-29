// 🏠 Reverb: a church opens itself (29 Dec 2026). Called only by the church computer (the desktop app), never by a page.
//   open      {name, city, admin, device} : a new church, this computer's key, and the first coordinator link (shown by the
//                                            computer as a QR to the person sitting at it). Counted and limited.
//   adminLink {key, lost}                  : the church's own computer asks for a new link for the same coordinator
//                                            (new or lost phone). Only for churches that opened themselves.
// The rules are in _shared/openserver.js (tested in apps/local-hub/test/openserver.test.js). Keys and links are kept only
// as fingerprints; nothing typed by the person is written to the log.
// NOT deployed yet: shown to the owner first. Needs the migration 20261229200000_reverb_self_open.sql.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { openChurch, adminLink } from '../_shared/openserver.js';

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
    return out(400, { error: 'Acțiune necunoscută' });
  } catch (e) {
    console.error('reverb-open', (e as Error).message);
    return out(500, { error: 'N-a mers. Mai încearcă peste un minut.' });
  }
});
