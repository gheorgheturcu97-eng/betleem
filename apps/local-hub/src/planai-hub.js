// ✦ Planificare cu AI de pe telefon, prin Ollama pe acest calculator (Mac mini): cererea vine prin Reverb online
// (reverb-sync.js → aiTake), se face cu același „creier” ca la Claude (public/planai.js) și lista de schimbări se
// întoarce pe telefon. Nimic nu se salvează aici: omul apasă ✓ pe telefon.
// Modelul local mic se pierde în comenzi lungi (2026-12-03): comanda e tăiată întâi în bucăți („…, apoi …”), fiecare
// pe același serviciu deschis.
import { SYSTEM, ollamaTools, planSession, runPlanAgent, songFinder, sectionLabels, splitCommand } from '../public/planai.js';

const toOllama = (system, messages) => [{ role: 'system', content: system }, ...messages.flatMap(m =>
  m.role === 'user' ? [{ role: 'user', content: m.text }]
  : m.role === 'assistant' ? [{ role: 'assistant', content: m.text || '', tool_calls: m.calls.map(c => ({ function: { name: c.name, arguments: c.args } })) }]
  : m.results.map(r => ({ role: 'tool', content: r.content, tool_name: r.name })))];

/** One job from a phone → { reply, ops, changes, missing, service, provider } */
export async function planWithOllama(job, doc, { settings, songs, fetchImpl = fetch, now = new Date() }) {
  const base = (settings.ollamaUrl || 'http://localhost:11434').replace(/\/+$/, ''), model = settings.ollamaModel || 'qwen2.5:7b';
  const session = planSession({ doc, serviceId: job.service_id || '', now, findSongs: songFinder(songs, s => sectionLabels(s.body)) });
  const today = now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Bucharest' });
  const chat = async messages => {
    const open = session.current();
    const system = SYSTEM + `\nAzi este ${today}.` + (open ? `\nServiciul deschis: ${open.title}, ${String(open.date).slice(0, 10)} (${(open.items || []).length} momente).` : '');
    let r;
    try {
      r = await fetchImpl(`${base}/api/chat`, { method: 'POST', signal: AbortSignal.timeout(240000), headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model, messages: toOllama(system, messages), tools: ollamaTools(), stream: false, think: false,
          keep_alive: settings.ollamaKeepAlive || '15m', options: { num_ctx: Number(settings.ollamaContext) >= 2048 ? Number(settings.ollamaContext) : 8192 } }) });
    } catch { throw new Error('Ollama nu e pornit pe Mac mini. Deschide aplicația Ollama acolo și trimite din nou.'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(/not found/.test(j.error || '') ? `Pe Mac mini lipsește modelul ${model} (ollama pull ${model}).` : (j.error || 'AI-ul local a dat o eroare.'));
    const msg = j.message || {};
    return { text: (msg.content || '').trim(), calls: (msg.tool_calls || []).map((c, i) => {
      let args = c.function?.arguments; if (typeof args === 'string') { try { args = JSON.parse(args); } catch { args = {}; } }
      return { id: String(i), name: c.function?.name, args: args || {} };
    }) };
  };
  const pieces = splitCommand(job.text), replies = [];
  for (const p of pieces) {
    const r = await runPlanAgent({ text: p, chat, session, maxSteps: 6 });
    if (r.reply) replies.push(r.reply);
  }
  return { ...session.result(), reply: replies.at(-1) || '', provider: 'ollama' };
}
