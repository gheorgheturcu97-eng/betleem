// 🔐 Planificare Next Level, etapa 2: a change to the program is checked by the SERVER before it is saved.
// The phone sends the operations ("pune-l pe X la Sunet"), the server reads who the person is, checks each operation with
// mayDo (a leader of a department changes only his department), applies it with applyPlanOp on the newest copy and saves
// it only if nobody saved meanwhile (version check, 3 tries). Pure: the database is given as functions, so it is tested
// without a database. The same file runs in Reverb online (apps/web/core) and in the Supabase function (functions/_shared);
// a test checks the two copies are the same.
import { applyPlanOp, mayDo, alignBase } from './plan.js';

const empty = () => ({ services: [], departments: [], volunteers: [] });

/** actor = { role: 'coordinator' | 'leader' | 'member', leads: [names], admin }
 *  load()  → { doc, version } | null          store(doc, version) → the new version, or 0 if someone saved meanwhile
 *  Returns { doc, version, done } or { error, status, op }. */
export async function savePlanOps({ actor, ops, load, store, deps = [], people = [], tries = 3 }) {
  const list = Array.isArray(ops) ? ops : [ops];
  if (!list.length || list.length > 50 || list.some(o => !o || typeof o.op !== 'string')) return { error: 'Operații greșite', status: 400 };
  for (let t = 0; t < tries; t++) {
    const row = await load();
    const doc = alignBase(row?.doc?.services ? structuredClone(row.doc) : empty(), deps, people), v = row?.version || 0;
    const done = [];
    for (const o of list) {
      const why = mayDo(actor, o, doc); if (why) return { error: why, status: 403, op: o.op };
      const x = structuredClone(o), err = applyPlanOp(doc, x); if (err) return { error: err, status: 400, op: o.op };
      done.push(x);
    }
    const saved = await store(doc, v);
    if (saved) return { doc, version: saved, done };
  }
  return { error: 'Altcineva a schimbat programul în același timp. Mai încearcă o dată.', status: 409 };
}
