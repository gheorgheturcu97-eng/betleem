// 🔔 Reverb pe telefon, pasul M2c (30 Dec 2026): notifications in the phone APP (iPhone), where the browser's Web Push
// does not exist. Used ONLY inside the app (Capacitor); the browser page never loads this file.
// The phone gives the app a token from Apple; it is kept in the same table as the browser subscriptions (push_subs), as
// the address Apple itself gives for that phone, so the server sends to it the same messages, to the same person.
// Nothing here asks for the permission: the page asks only after the person presses „Pornește”.
export const APNS = 'https://api.push.apple.com/3/device/';
export const TOPIC = 'com.reverbw.app';

/** the row's address for a phone's token ('' = not a token: nothing is saved) */
export function apnsEndpoint(token) {
  const t = String(token ?? '').trim().toLowerCase();
  return /^[0-9a-f]{64,200}$/.test(t) ? APNS + t : '';
}
/** the row saved for this phone and this account */
export const apnsRow = (token, user) => { const endpoint = apnsEndpoint(token); return endpoint && user ? { endpoint, user_id: user, keys: { apns: TOPIC } } : null; };

/** where a tapped notification leads INSIDE the app: only the page's own short addresses; anything else opens the home page */
export function pushUrl(data) {
  const u = String(data?.url ?? '');
  return /^\.\/\?(tab|go|puls)=[A-Za-z0-9_\-\/%.]{1,80}$/.test(u) ? u : './';
}
