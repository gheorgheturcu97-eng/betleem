// Reverb: what the coordinators plan with (the year plan and the vision, goals, tasks, meetings, SWOT, the guests and their
// invitations), one document per church, shared between the coordinators' computers (16 Dec 2026).
// Table church_lead has no policy for people: only this function reads or writes it, and only for a computer's key that a
// coordinator made (hub_devices). It never goes to a personal link or to the web page.
//   leadPull {key}                : { doc, version }
//   leadPush {key, doc, version}  : saved only if nobody else saved meanwhile (409 otherwise)
import { createClient } from 'npm:@supabase/supabase-js@2';

const SECRET = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  || (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default; } catch { return ''; } })();
const admin = createClient(Deno.env.get('SUPABASE_URL')!, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

async function sha256(s: string) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async req => {
  if (req.method !== 'POST') return out(405, { error: 'Doar POST' });
  // deno-lint-ignore no-explicit-any
  let m: any;
  try { m = await req.json(); } catch { return out(400, { error: 'Cerere greșită' }); }
  const key = String(m.key || '');
  if (key.length < 24 || key.length > 80) return out(403, { error: 'Cheia calculatorului nu e bună' });
  const { data: dev } = await admin.from('hub_devices').select('id, church_id, revoked_at').eq('token_hash', await sha256(key)).maybeSingle();
  if (!dev || dev.revoked_at) return out(403, { error: 'Cheia calculatorului nu mai e valabilă. Fă una nouă din Reverb online.' });
  const church = dev.church_id as string;
  try {
    if (m.action === 'leadPull') {
      const { data } = await admin.from('church_lead').select('doc, version').eq('church_id', church).maybeSingle();
      return out(200, { doc: data?.doc || null, version: data?.version || 0 });
    }
    if (m.action === 'leadPush') {
      const doc = m.doc && typeof m.doc === 'object' && !Array.isArray(m.doc) ? m.doc : null;
      if (!doc) return out(400, { error: 'Date greșite' });
      if (JSON.stringify(doc).length > 3_000_000) return out(413, { error: 'Zona liderilor e prea mare' });
      const v = Number(m.version) || 0;
      const { data: row } = await admin.from('church_lead').select('version').eq('church_id', church).maybeSingle();
      if ((row?.version || 0) !== v) return out(409, { conflict: true, version: row?.version || 0 });
      const q = row
        ? admin.from('church_lead').update({ doc, version: v + 1, updated_at: new Date().toISOString() }).eq('church_id', church).eq('version', v).select('version')
        : admin.from('church_lead').insert({ church_id: church, doc, version: 1 }).select('version');
      const { data, error } = await q;
      if (error) { if (/duplicate/i.test(error.message)) return out(409, { conflict: true }); throw new Error(error.message); }
      if (!data?.length) return out(409, { conflict: true });
      return out(200, { version: data[0].version });
    }
    return out(400, { error: 'Acțiune necunoscută' });
  } catch (e) {
    console.error('reverb-lead', (e as Error).message);
    return out(500, { error: 'N-a mers. Mai încearcă peste un minut.' });
  }
});
