// 🔗 Reverb pe telefon, pasul M2d (29 Dec 2026): a Reverb link tapped in WhatsApp opens the APP, not the browser.
// Used ONLY inside the phone app (Capacitor); the browser page never loads this file.
// The phone gives the app the whole address; here it is read and nothing else: the page then does with it exactly
// what it does in a browser (the personal link signs the person in, the code of a computer's QR links that computer).
// Only https://app.reverbw.com/ is taken: an address from anywhere else, or of another page, is ignored.
export const HOSTS = ['app.reverbw.com'];
export const PATHS = ['/', '/index.html'];

// → null (not ours) · {} (ours, nothing to do: the app just opens) · { t } (personal link) · { leaga } (a computer's code)
export function appLink(url, hosts = HOSTS) {
  let u; try { u = new URL(String(url)); } catch { return null; }
  if (u.protocol !== 'https:' || !hosts.includes(u.hostname) || !PATHS.includes(u.pathname)) return null;
  const p = new URLSearchParams(u.hash.slice(1)), t = p.get('t') || '', k = (p.get('leaga') || '').toUpperCase();
  if (/^[A-Za-z0-9_-]{20,}$/.test(t)) return { t };
  if (/^[A-Z2-9]{24}$/.test(k)) return { leaga: k };
  return {};
}

// the two small files app.reverbw.com must hold so the phones trust the app with its links (made by scripts/make-links.mjs)
export function appleFile(teamId, appId = 'com.reverbw.app') {
  if (!/^[A-Z0-9]{10}$/.test(String(teamId))) throw new Error('Numărul echipei Apple are 10 caractere (litere mari și cifre).');
  return { applinks: { details: [{ appIDs: [`${teamId}.${appId}`], components: PATHS.map(p => ({ '/': p })) }] } };
}
export function androidFile(prints, appId = 'com.reverbw.app') {
  const list = [].concat(prints).map(s => String(s).trim().toUpperCase());
  if (!list.length || list.some(s => !/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(s))) throw new Error('Amprenta Android (SHA-256) are 32 de perechi despărțite prin două puncte.');
  return [{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: appId, sha256_cert_fingerprints: list } }];
}
