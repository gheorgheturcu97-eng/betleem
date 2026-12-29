// 🔒 One source for „which church am I working in" on the phone (redesign, stage 2: data safety).
// Until now the page had two selectors (one at the top, one in Oameni) that did not follow each other, the choice was
// forgotten at every reload, and what was still being saved could land in the church chosen meanwhile. The rules here:
//   1. one chosen church, kept on this phone;
//   2. everything that saves is tied to the church it STARTED for, never to „the one on the screen now";
//   3. what comes back late for a church that is no longer on the screen is kept for that church, not drawn.
// Pure functions, no page, no network: tested in apps/local-hub/test/telefon-o-singura-biserica.test.js.

export const KEY = 'rv.church';

// the church to open: the one kept on this phone if the person is still in it, else the first one
export const pick = (churches, saved) => (churches.find(c => c.church_id === saved) || churches[0])?.church_id || '';
export const recall = store => { try { return store.getItem(KEY) || ''; } catch { return ''; } };
export const remember = (store, id) => { try { id ? store.setItem(KEY, id) : store.removeItem(KEY); } catch {} };

// „is the church this started for still the one on the screen?"  const at = pin(curId); … await … ; if (!at.on()) return;
export const pin = current => { const id = current(); return { id, on: () => current() === id }; };

// the changes that wait to be sent, of ONE church (never „the current one": the queue of A stays the queue of A)
export function queueOf(store, church) {
  const key = 'rv.queue.' + (church || '');
  const get = () => { try { return JSON.parse(store.getItem(key) || '[]'); } catch { return []; } };
  const set = q => { try { q.length ? store.setItem(key, JSON.stringify(q)) : store.removeItem(key); } catch {} };
  return { church, key, get, set };
}

// send what waits in one queue, in the order made. `send(list)` → falsy = stop (try later), { err } = refused (dropped,
// reported), anything else = sent. A network error (throw) stops too. Only what was really answered leaves the queue.
export async function drain(q, send) {
  const lost = [];
  for (let list = q.get(); list.length; list = q.get()) {
    let r; try { r = await send(list[0]); } catch { break; }
    if (r?.err) lost.push(r.err); else if (!r) break;
    q.set(q.get().slice(1));
  }
  return lost;
}

// the churches where this person manages people (coordinator), the chosen one first
export const coordOf = churches => churches.filter(c => c.role === 'coordinator');

// signing out: nothing of the churches stays on this phone (kept programs, waiting changes, the chosen church)
export function wipe(store) {
  try {
    const gone = [];
    for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k === KEY || /^rv\.(doc|queue|lead)\./.test(k)) gone.push(k); }
    for (const k of gone) store.removeItem(k);
    return gone.length;
  } catch { return 0; }
}
