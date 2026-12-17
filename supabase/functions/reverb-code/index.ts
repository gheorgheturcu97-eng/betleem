// Reverb: a short code that links one more computer to the church (17 Dec 2026), instead of copying the long key.
//   make {key}          : a computer that is already linked asks for a code (8 characters, 30 minutes, used once)
//   use  {code, name}   : the new computer gives the code and gets its own key (shown to nobody), like „＋ Alt calculator”
// The code is kept only as a hash. Wrong codes are counted: after 30 in ten minutes (from anyone) the door waits.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SECRET = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  || (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default; } catch { return ''; } })();
const admin = createClient(Deno.env.get('SUPABASE_URL')!, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';               // no 0/O, 1/I/L: read aloud or typed from a phone without mistakes

async function sha256(s: string) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async req => {
  if (req.method !== 'POST') return out(405, { error: 'Doar POST' });
  // deno-lint-ignore no-explicit-any
  let m: any;
  try { m = await req.json(); } catch { return out(400, { error: 'Cerere greșită' }); }
  try {
    if (m.action === 'make') {
      const key = String(m.key || '');
      if (key.length < 24 || key.length > 80) return out(403, { error: 'Cheia calculatorului nu e bună' });
      const { data: dev } = await admin.from('hub_devices').select('id, church_id, revoked_at').eq('token_hash', await sha256(key)).maybeSingle();
      if (!dev || dev.revoked_at) return out(403, { error: 'Calculatorul acesta nu mai e legat.' });
      const { count } = await admin.from('hub_devices').select('id', { count: 'exact', head: true }).eq('church_id', dev.church_id).is('revoked_at', null);
      if ((count || 0) >= 10) return out(400, { error: 'Sunt deja 10 calculatoare legate. Scoate unul din Reverb online.' });
      await admin.from('hub_codes').delete().eq('church_id', dev.church_id).lt('expires_at', new Date().toISOString());
      const b = new Uint8Array(8); crypto.getRandomValues(b);
      const code = [...b].map(x => ABC[x % ABC.length]).join('');
      const { error } = await admin.from('hub_codes').insert({ code_hash: await sha256(code), church_id: dev.church_id, made_by: dev.id,
        expires_at: new Date(Date.now() + 30 * 60000).toISOString() });
      if (error) throw new Error(error.message);
      return out(200, { code: code.slice(0, 4) + '-' + code.slice(4), minutes: 30 });
    }
    if (m.action === 'use') {
      const since = new Date(Date.now() - 10 * 60000).toISOString();
      const { count: fails } = await admin.from('hub_code_fails').select('id', { count: 'exact', head: true }).gt('at', since);
      if ((fails || 0) >= 30) return out(429, { error: 'Prea multe coduri greșite. Mai încearcă peste zece minute.' });
      const code = String(m.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const row = code.length === 8
        ? (await admin.from('hub_codes').select('code_hash, church_id, expires_at, used_at').eq('code_hash', await sha256(code)).maybeSingle()).data : null;
      if (!row || row.used_at || Date.parse(row.expires_at) < Date.now()) {
        await admin.from('hub_code_fails').insert({});
        await admin.from('hub_code_fails').delete().lt('at', new Date(Date.now() - 864e5).toISOString());
        return out(403, { error: 'Codul nu e bun sau a expirat. Cere unul nou.' });
      }
      // used once: only the first request that marks it gets a key
      const { data: took } = await admin.from('hub_codes').update({ used_at: new Date().toISOString() }).eq('code_hash', row.code_hash).is('used_at', null).select('code_hash');
      if (!took?.length) return out(403, { error: 'Codul a fost deja folosit. Cere unul nou.' });
      const k = new Uint8Array(24); crypto.getRandomValues(k);
      const key = btoa(String.fromCharCode(...k)).replace(/[+/=]/g, c => ({ '+': '-', '/': '_', '=': '' }[c] as string));
      const { error } = await admin.from('hub_devices').insert({ church_id: row.church_id, token_hash: await sha256(key), main: false,
        name: String(m.name || 'Calculatorul unui coordonator').slice(0, 60) });
      if (error) throw new Error(error.message);
      const { data: c } = await admin.from('churches').select('id, name').eq('id', row.church_id).single();
      return out(200, { key, church: c });
    }
    return out(400, { error: 'Acțiune necunoscută' });
  } catch (e) {
    console.error('reverb-code', (e as Error).message);
    return out(500, { error: 'N-a mers. Mai încearcă peste un minut.' });
  }
});
