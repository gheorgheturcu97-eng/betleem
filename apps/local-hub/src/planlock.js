// 🔐 30 Dec 2026 (asked by the owner, for the Mac mini that shows the lyrics in the hall): on a computer used by many people, Planificarea
// and the documents open only with a code chosen there. The projection, the lights and the tracks never ask for it. The check is here, on
// the computer that holds the data, not in the page. It closes by itself after 15 minutes in which nobody worked in Planificare, and at
// every restart. The code is not kept, only its scrypt fingerprint. It is a lock on the app: somebody who can open the files of this
// computer (Documente/Betleem) can still read them.
import crypto from 'node:crypto';

export const IDLE = 15 * 60000;
const PAGES = new Set(['/planning.html', '/pagini.html']);
const OPEN_FORMS = new Set(['/api/program-feedback/answer', '/api/program-feedback/form']);   // what a phone fills in, with its own link
const PARTS = ['/api/plan', '/api/contacts', '/api/agenda-feedback', '/api/people-key', '/api/pulse', '/api/program-feedback', '/api/link/answer'];
export const isPlanPage = p => PAGES.has(p);
export const isPlanPart = p => !OPEN_FORMS.has(p) && PARTS.some(x => p === x || p.startsWith(x + '/'));

/** store: { get() → { salt, hash } | null, set(v) } */
export function createPlanLock(store, now = Date.now) {
  const open = new Map(); let wrong = 0, wait = 0;
  const hash = (code, salt) => crypto.scryptSync(String(code), salt, 32).toString('hex');
  const good = code => { const s = store.get(); if (!s) return true; const h = Buffer.from(hash(String(code || '').slice(0, 80), s.salt), 'hex'), w = Buffer.from(s.hash, 'hex'); return h.length === w.length && crypto.timingSafeEqual(h, w); };
  const cookie = req => /(?:^|;\s*)rvplan=([\w-]{20,60})/.exec(req.headers.cookie || '')?.[1] || '';
  const alive = t => { const at = t && open.get(t); if (!at) return false; if (now() - at > IDLE) { open.delete(t); return false; } return true; };
  const check = code => {                                         // 5 wrong codes: a minute of waiting
    if (now() < wait) return 'Prea multe încercări. Așteaptă un minut.';
    if (good(code)) { wrong = 0; return ''; }
    if (++wrong >= 5) { wrong = 0; wait = now() + 60000; }
    return 'Codul nu e bun.';
  };
  return {
    on: () => !!store.get(),
    isOpen(req, touch = true) { if (!store.get()) return true; const t = cookie(req); if (!alive(t)) return false; if (touch) open.set(t, now()); return true; },
    /** → { error } or { token } */
    enter(code) { const e = check(code); if (e) return { error: e }; const t = crypto.randomBytes(24).toString('base64url'); open.set(t, now()); return { token: t }; },
    close(req) { open.delete(cookie(req)); },
    set(code, was) { const c = String(code || '').trim(); if (c.length < 4 || c.length > 40) return 'Codul are cel puțin 4 semne.'; if (store.get()) { const e = check(was); if (e) return e; }
      const salt = crypto.randomBytes(16).toString('hex'); store.set({ salt, hash: hash(c, salt) }); open.clear(); return ''; },
    off(code) { if (!store.get()) return ''; const e = check(code); if (e) return e; store.set(null); open.clear(); return ''; },
  };
}
