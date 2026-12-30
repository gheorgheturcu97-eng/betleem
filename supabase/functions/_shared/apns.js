// 🔔 Notificări pe iPhone, în aplicația Reverb (M2c, 30 dec. 2026): partea de server, fără nimic legat de Deno sau de
// Supabase, ca să poată fi încercată cu teste obișnuite (apps/local-hub/test/telefon-aplicatie.test.js).
// Un telefon cu aplicația stă în push_subs ca adresa pe care Apple o dă pentru el (https://api.push.apple.com/3/device/<semn>),
// cu keys = { apns: 'com.reverbw.app' }. reverb-notify trimite acolo același mesaj pe care îl trimite browserelor.
// Cheia Apple (fișierul .p8) NU e în cod: o pune proprietarul în secretele funcției (APNS_KEY, APNS_KEY_ID, APNS_TEAM_ID).
// Fără ele nu se trimite nimic la Apple și nimic nu se strică: telefoanele cu aplicația sunt doar sărite.
export const APNS = 'https://api.push.apple.com', APNS_SANDBOX = 'https://api.sandbox.push.apple.com';
const ROW = /^https:\/\/api\.push\.apple\.com\/3\/device\/([0-9a-f]{64,200})$/;

/** is this row a phone with the app (and not a browser)? */
export const isApns = s => typeof s?.keys?.apns === 'string' && /^[A-Za-z0-9.-]{3,120}$/.test(s.keys.apns) && ROW.test(String(s?.endpoint || ''));

/** the three secrets, checked; null when one is missing or does not look right (then the app's phones are skipped) */
export function apnsConfig({ key, keyId, teamId } = {}) {
  const pem = String(key || '').replace(/\\n/g, '\n').trim(), k = String(keyId || '').trim(), t = String(teamId || '').trim();
  return /-----BEGIN PRIVATE KEY-----[\s\S]+-----END PRIVATE KEY-----/.test(pem) && /^[A-Z0-9]{10}$/.test(k) && /^[A-Z0-9]{10}$/.test(t) ? { key: pem, keyId: k, teamId: t } : null;
}

const b64u = bytes => { let s = ''; for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const utf8 = t => new TextEncoder().encode(t);
/** the short-lived pass Apple asks for (ES256), signed with the .p8 key; good for under an hour */
export async function apnsJwt(cfg, now = Date.now(), subtle = globalThis.crypto.subtle) {
  const der = Uint8Array.from(atob(cfg.key.replace(/-----[A-Z ]+-----/g, '').replace(/\s+/g, '')), c => c.charCodeAt(0));
  const k = await subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64u(utf8(JSON.stringify({ alg: 'ES256', kid: cfg.keyId }))), body = b64u(utf8(JSON.stringify({ iss: cfg.teamId, iat: Math.floor(now / 1000) })));
  return `${head}.${body}.${b64u(await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, utf8(head + '.' + body)))}`;
}
let kept = null;                                                 // one pass per 40 minutes (Apple refuses passes made too often)
export async function apnsPass(cfg, now = Date.now(), subtle) {
  if (kept && kept.id === cfg.keyId + cfg.teamId && now - kept.at < 40 * 60000) return kept.jwt;
  kept = { id: cfg.keyId + cfg.teamId, at: now, jwt: await apnsJwt(cfg, now, subtle) }; return kept.jwt;
}

/** what Apple gets: the same title, text and address as the browser notification */
export const apnsPayload = m => ({ aps: { alert: { title: String(m.title || 'Reverb').slice(0, 120), body: String(m.body || '').slice(0, 600) }, sound: 'default', ...(m.tag ? { 'thread-id': String(m.tag).slice(0, 60) } : {}) }, url: String(m.url || './') });

/** Sends one message to one phone. → 'sent' · 'gone' (the app was removed or the token is not Apple's: forget the row) · 'error:<why>'.
 *  A phone with the app installed from Xcode lives in Apple's trial world: when the real one does not know it, the trial one is asked. */
export async function apnsSend({ fetch, jwt, sub, msg, ttl = 86400, now = Date.now() }) {
  const token = (String(sub.endpoint).match(ROW) || [])[1]; if (!token) return 'error:row';
  const headers = { authorization: 'bearer ' + jwt, 'apns-topic': sub.keys.apns, 'apns-push-type': 'alert', 'apns-priority': '10', 'apns-expiration': String(Math.floor(now / 1000) + ttl),
    ...(msg.tag ? { 'apns-collapse-id': String(msg.tag).slice(0, 60) } : {}), 'content-type': 'application/json' };
  const body = JSON.stringify(apnsPayload(msg));
  const ask = async host => { try { const r = await fetch(`${host}/3/device/${token}`, { method: 'POST', headers, body }); return r.status === 200 ? { ok: true } : { status: r.status, reason: String((await r.json().catch(() => ({})))?.reason || '') }; } catch { return { status: 0, reason: 'network' }; } };
  let r = await ask(APNS);
  if (!r.ok && r.status === 400 && r.reason === 'BadDeviceToken') r = await ask(APNS_SANDBOX);
  if (r.ok) return 'sent';
  if (r.status === 410 || (r.status === 400 && ['BadDeviceToken', 'DeviceTokenNotForTopic'].includes(r.reason))) return 'gone';
  return 'error:' + (r.reason || r.status);                       // never the token: only Apple's short reason
}
