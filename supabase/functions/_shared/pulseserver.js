// 💬 „Feedback scurt după program”: regulile SERVERULUI (29 dec. 2026, cerut de proprietar). Fiecare om din echipă răspunde
// pe telefon la câteva întrebări după program sau sare peste ele; liderii văd răspunsurile ADUNATE, fără nume.
//   • cine răspunde e omul conectat (din conectarea lui, verificată de funcție), membru al acelei biserici: nimic din ce
//     spune telefonul despre sine nu e crezut;
//   • un rând de om și de program: al doilea răspuns îl înlocuiește pe primul. Rândul NU ține utilizatorul și nici ora:
//     doar un semn (o amprentă a omului pentru acel program), ca omul să nu răspundă de două ori;
//   • programul trebuie să existe în planul bisericii și să fie în fereastra lui (de la 2 ore la 6 zile după început);
//   • biserica trebuie să fi pornit comutatorul („Funcții noi” → Feedback scurt după program): altfel nu se primește nimic;
//   • răspunsurile adunate ajung doar la coordonatori și lideri (și la calculatorul bisericii, cu cheia lui); sub 3
//     răspunsuri nu se arată nimic din ele, iar textele vin în ordine alfabetică, nu a sosirii.
// Curat (fără bază de date): baza e dată ca funcții, deci se testează fără ea (apps/local-hub/test/pulseserver.test.js).
//   db = { loadPlan() → doc | null            programul bisericii (ce programe există)
//          loadLead() → doc | null            partea liderilor (acolo stă comutatorul)
//          mine(uid, [service_id]) → [service_id]   la care dintre aceste programe a răspuns sau a sărit omul
//          put({ service_id, uid, answers, skipped })   scrie rândul omului (peste cel vechi); baza ține semnul, nu uid
//          rows([service_id]) → [{ service_id, answers, skipped }]   FĂRĂ cine le-a scris
//          members() → număr                  câți oameni are biserica în Reverb online }
import { cleanPulse, pulseSummary, pulseDue } from './puls-core.js';

export const PULSE_KEEP_DAYS = 35;   // cât timp în urmă se dau răspunsurile adunate (cinci întâlniri de echipă)
export const pulseOn = lead => Array.isArray(lead?.profile?.on) && lead.profile.on.includes('puls');
const leads = a => !!a && (a.admin || a.role === 'coordinator' || a.role === 'leader');
const OFF = 'Feedbackul scurt nu e pornit în această biserică.';

/** formularele deschise acum, fără cele la care omul a răspuns sau a sărit */
async function waiting(uid, plan, db, now) {
  const open = pulseDue(plan, [], now); if (!open.length) return [];
  const done = new Set(await db.mine(uid, open.map(x => x.service)));
  return open.filter(x => !done.has(x.service));
}

/** Ce formulare îl așteaptă pe omul conectat. actor = { uid, member, role, admin }. */
export async function pulseMine({ actor, db, now = Date.now() }) {
  if (!actor?.uid || !actor.member) return { status: 403, error: 'Nu ești în această biserică.' };
  if (!pulseOn(await db.loadLead())) return { status: 200, on: false, due: [], leads: leads(actor) };
  return { status: 200, on: true, due: await waiting(actor.uid, (await db.loadPlan()) || {}, db, now), leads: leads(actor) };
}

/** Omul răspunde (input.answers) sau sare peste (input.skip) formularul unui program. */
export async function pulseAnswer({ actor, input, db, now = Date.now() }) {
  if (!actor?.uid || !actor.member) return { status: 403, error: 'Nu ești în această biserică.' };
  if (!pulseOn(await db.loadLead())) return { status: 403, error: OFF };
  const service = String(input?.service ?? '').slice(0, 60), plan = (await db.loadPlan()) || {};
  if (!service || !pulseDue(plan, [], now).some(x => x.service === service)) return { status: 400, error: 'Formularul acestui program nu mai e deschis.' };
  const answers = input?.skip ? {} : cleanPulse(input?.answers);
  if (!input?.skip && !Object.keys(answers).length) return { status: 400, error: 'Alege măcar un răspuns sau apasă „Sari peste”.' };
  await db.put({ service_id: service, uid: actor.uid, answers, skipped: !!input?.skip });
  return { status: 200, ok: true, due: await waiting(actor.uid, plan, db, now) };
}

/** răspunsurile adunate ale programelor din ultimele PULSE_KEEP_DAYS zile (doar cele la care a răspuns sau a sărit cineva) */
async function gather(db, now) {
  const plan = (await db.loadPlan()) || {};
  const ids = (plan.services || []).filter(s => { const t = Date.parse(s?.date); return s?.id && !isNaN(t) && t <= now && now - t <= PULSE_KEEP_DAYS * 864e5; }).map(s => s.id);
  if (!ids.length) return [];
  const [rows, asked] = await Promise.all([db.rows(ids), db.members()]);
  return ids.map(id => ({ service: id, asked: Number(asked) || 0, ...pulseSummary((rows || []).filter(r => r.service_id === id).map(r => ({ answers: r.answers, skipped: r.skipped }))) }))
    .filter(x => x.answered || x.skipped);
}

/** Pentru un coordonator sau un lider conectat pe telefon. */
export async function pulseSummaries({ actor, db, now = Date.now() }) {
  if (!actor?.uid || !actor.member) return { status: 403, error: 'Nu ești în această biserică.' };
  if (!leads(actor)) return { status: 403, error: 'Doar coordonatorii și liderii văd răspunsurile adunate.' };
  if (!pulseOn(await db.loadLead())) return { status: 200, on: false, list: [] };
  return { status: 200, on: true, list: await gather(db, now) };
}

/** Pentru calculatorul bisericii (cheia lui a fost verificată de funcție): aceleași răspunsuri adunate, pentru „Ordinea de zi”. */
export async function pulseForHub({ db, now = Date.now() }) {
  if (!pulseOn(await db.loadLead())) return { status: 200, on: false, list: [] };
  return { status: 200, on: true, list: await gather(db, now) };
}
