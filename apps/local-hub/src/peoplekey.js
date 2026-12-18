// 🔒 B7 (18 Dec 2026): the church's people list travels between the coordinators' computers through Reverb online, ENCRYPTED.
// The key („cheia oamenilor”) is made on a coordinator's computer and typed once on every other one; it never goes to the server,
// never into a log, never into the plan. Online lies only `contactsSealed`: AES-256-GCM, unreadable without the key.
// The merge between computers happens here, on the opened (plain) copies, so a change made on two computers survives.
// No key on this computer while the list online is sealed → this computer leaves the people list alone (never deletes it).
import crypto from 'node:crypto';

const AAD = Buffer.from('reverb-oameni-v1');
const HEX = /^[0-9a-f]{64}$/;

/** the key as people see it: 64 hex letters in groups of 4 */
export const keyCode = hex => hex.match(/.{4}/g).join(' ');
/** what someone typed or pasted → the key, or '' when it is not one */
export const parseKey = t => { const h = String(t || '').toLowerCase().replace(/[^0-9a-f]/g, ''); return HEX.test(h) ? h : ''; };

export function seal(obj, hex) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', Buffer.from(hex, 'hex'), iv); c.setAAD(AAD);
  const ct = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return 'v1.' + Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64');
}
/** the opened object, or null (wrong key, broken or changed text) */
export function unseal(blob, hex) {
  try {
    if (!/^v1\./.test(blob || '') || !HEX.test(hex || '')) return null;
    const b = Buffer.from(blob.slice(3), 'base64'), d = crypto.createDecipheriv('aes-256-gcm', Buffer.from(hex, 'hex'), b.subarray(0, 12));
    d.setAAD(AAD); d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
  } catch { return null; }
}

/** The lead document as it comes from online → as this computer merges it. { doc, blind, bad }:
 *  blind = the list online is sealed and this computer cannot open it (no key, or another key: bad). */
export function openDoc(doc, hex) {
  if (!doc?.contactsSealed) return { doc, blind: false, bad: false };
  const plain = hex ? unseal(doc.contactsSealed, hex) : null;
  if (!plain) return { doc, blind: true, bad: !!hex };
  const { contactsSealed: _s, ...rest } = doc;
  return { doc: { ...rest, contacts: plain }, blind: false, bad: false };
}
/** The merged document → what goes online: with a key, the list sealed; without one, as it was (a sealed list stays sealed). */
export function sealDoc(doc, hex) {
  if (!hex || !doc?.contacts) return doc;
  const { contacts, ...rest } = doc;
  return { ...rest, contactsSealed: seal(contacts, hex) };
}

/** The key of each church on this computer, in its own file (0600). */
export function keyStore(file, fs) {
  let keys = {};
  try { keys = JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch {}
  const save = () => { fs.writeFileSync(file, JSON.stringify(keys), { mode: 0o600 }); try { fs.chmodSync(file, 0o600); } catch {} };
  return {
    get: church => (HEX.test(keys[church || ''] || '') ? keys[church || ''] : ''),
    make(church) { if (!this.get(church)) { keys[church || ''] = crypto.randomBytes(32).toString('hex'); save(); } return this.get(church); },
    set(church, text) { const h = parseKey(text); if (!h) return false; keys[church || ''] = h; save(); return true; },
  };
}
