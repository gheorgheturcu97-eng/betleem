// ✦ Reverb online: planificare cu AI de pe telefon, cu Claude („deschide programul de pe 6 decembrie, pune Întoarce-te,
// de 2 ori refrenul, pe Eddie la bas…”). Cheia Claude e doar aici, ca secret (ANTHROPIC_API_KEY): niciodată pe telefoane
// sau în repo. Funcția NU salvează nimic: întoarce lista de schimbări; telefonul o arată, omul apasă ✓ și o salvează el.
// Fără cheie sau fără credit răspunde { fallback: 'ollama' }: telefonul trimite atunci cererea la Mac mini.
import { createClient } from 'npm:@supabase/supabase-js@2';
import Anthropic from 'npm:@anthropic-ai/sdk';
import { SYSTEM, claudeTools, planSession, runPlanAgent, songFinder, sectionLabels } from '../_shared/planai.js';

const SECRET = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  || (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default; } catch { return ''; } })();
const admin = createClient(Deno.env.get('SUPABASE_URL')!, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const KEY = Deno.env.get('ANTHROPIC_API_KEY') || '';
// the model: the church can choose a cheaper one with the CLAUDE_MODEL secret (ex. claude-sonnet-5-5)
const MODEL = Deno.env.get('CLAUDE_MODEL') || 'claude-opus-5-5';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' };
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });

// deno-lint-ignore no-explicit-any
type Msg = any;
/** neutral messages (planai.js) → Claude's; the assistant turn goes back exactly as Claude sent it (thinking blocks included) */
function toClaude(messages: Msg[]) {
  return messages.map(m => m.role === 'user' ? { role: 'user', content: m.text }
    : m.role === 'assistant' ? { role: 'assistant', content: m.raw }
    : { role: 'user', content: m.results.map((r: Msg) => ({ type: 'tool_result', tool_use_id: r.id, content: r.content })) });
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return out(405, { error: 'Doar POST' });
  // deno-lint-ignore no-explicit-any
  let m: any;
  try { m = await req.json(); } catch { return out(400, { error: 'Cerere greșită' }); }
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: u } = jwt ? await admin.auth.getUser(jwt) : { data: { user: null } };
  if (!u?.user) return out(401, { error: 'Intră întâi în Reverb online.' });
  const church = String(m.church_id || ''), text = String(m.text || '').trim().slice(0, 4000);
  if (!church || !text) return out(400, { error: 'Lipsește biserica sau textul.' });
  const { data: mem } = await admin.from('members').select('role').eq('church_id', church).eq('user_id', u.user.id).maybeSingle();
  const { data: adm } = await admin.from('reverb_admins').select('user_id').eq('user_id', u.user.id).maybeSingle();
  if (!adm && !['leader', 'coordinator'].includes(mem?.role || '')) return out(403, { error: 'Doar liderii pot schimba programul.' });
  if (!KEY) return out(200, { fallback: 'ollama', reason: 'nokey', error: 'Claude nu e pus încă în Reverb online.' });

  const [{ data: plan }, { data: songs }] = await Promise.all([
    admin.from('plans').select('doc').eq('church_id', church).maybeSingle(),
    admin.from('songs').select('local_id, title, key, body').eq('church_id', church).limit(5000),
  ]);
  if (!plan?.doc) return out(200, { error: 'Biserica nu are încă un program online.' });
  const lib = (songs || []).filter(s => s.local_id).map(s => ({ id: s.local_id, title: s.title || '', key: s.key || '', body: s.body || '' }));
  const session = planSession({ doc: plan.doc, serviceId: String(m.service_id || ''), findSongs: songFinder(lib, s => sectionLabels(s.body)) });

  const client = new Anthropic({ apiKey: KEY });
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Bucharest' });
  const system = SYSTEM + `\nAzi este ${today}.`;
  const chat = async (messages: Msg[]) => {
    const r = await client.beta.messages.create({
      model: MODEL, max_tokens: 16000, system, tools: claudeTools(), messages: toClaude(messages),
      output_config: { effort: 'medium' },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    // deno-lint-ignore no-explicit-any
    } as any);
    // deno-lint-ignore no-explicit-any
    const content = r.content as any[];
    if (r.stop_reason === 'refusal') return { text: 'Claude n-a vrut să facă asta. Încearcă altfel.', calls: [] };
    return { raw: content, text: content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim(),
      calls: r.stop_reason === 'tool_use' ? content.filter(b => b.type === 'tool_use').map(b => ({ id: b.id, name: b.name, args: b.input })) : [] };
  };
  try {
    const r = await runPlanAgent({ text, chat, session });
    return out(200, { ...r, provider: 'claude' });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError)
      return out(200, { fallback: 'ollama', reason: 'key', error: 'Cheia Claude nu mai e bună.' });
    if (e instanceof Anthropic.BadRequestError && /credit|billing|balance/i.test(String((e as Error).message)))
      return out(200, { fallback: 'ollama', reason: 'credit', error: 'Claude nu mai are credit.' });
    if (e instanceof Anthropic.RateLimitError) return out(200, { error: 'Claude e ocupat acum. Mai încearcă într-un minut.' });
    if (e instanceof Anthropic.APIError) return out(200, { fallback: 'ollama', reason: 'down', error: 'Claude nu răspunde acum.' });
    return out(500, { error: 'A apărut o eroare: ' + (e as Error).message });
  }
});
