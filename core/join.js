// 🚪 Codul bisericii (30 dec. 2026): ce ține de pagină la intrarea cu codul bisericii. Regulile adevărate sunt pe server
// (supabase/functions/_shared/join-server.js); aici e doar curățenia de dinainte de trimitere și vorbele de pe ecran.
export const codeOf = t => { const c = String(t ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-Z2-9]{6}$/.test(c) ? c : ''; };
export const fmtCode = c => (c = codeOf(c)) ? c.slice(0, 3) + '-' + c.slice(3) : '';
export const cleanName = (t, max = 60) => String(t ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
/** secretul cererii: făcut pe telefon, ținut doar pe el; serverul îi păstrează numai amprenta */
export function newSecret(rnd = n => crypto.getRandomValues(new Uint8Array(n))) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  return [...rnd(40)].map(x => A[x & 63]).join('');
}
export const isSecret = s => /^[A-Za-z0-9_-]{32,64}$/.test(String(s || ''));
/** doar felul dispozitivului, ca să-l recunoască coordonatorul; nimic care să-l identifice */
export function deviceName(ua = '', app = false) {
  const u = String(ua), kind = /iPad/.test(u) ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Telefon Android' : /Macintosh|Mac OS X/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Calculator Windows' : 'Alt dispozitiv';
  return kind + (app ? ', aplicația Reverb' : ', din browser');
}
/** cererea ținută pe telefon cât așteaptă: { s, church, name } sau null */
export function held(text) { try { const j = JSON.parse(text || 'null'); return j && isSecret(j.s) ? { s: j.s, church: String(j.church || '').slice(0, 80), name: String(j.name || '').slice(0, 60) } : null; } catch { return null; } }
export const ago = (iso, now = Date.now()) => { const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60000)); return m < 2 ? 'acum' : m < 60 ? `acum ${m} min` : m < 1440 ? `acum ${Math.round(m / 60)} h` : `acum ${Math.round(m / 1440)} zile`; };
/** rândul de sub numele dintr-o cerere */
export const line = (r, now) => [r.kind === 'hub' ? 'Calculator' : 'Om', r.device, ago(r.at, now)].filter(Boolean).join(' · ');
export const inviteText = (code, church, home) => `Intră în Reverb la ${church}: deschide ${home}, scrie codul bisericii ${fmtCode(code)} și numele tău. Un coordonator te acceptă.`;
