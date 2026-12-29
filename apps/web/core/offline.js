// 📴 Reverb pe telefon, fără internet (M2a, 29 Dec 2026). Used ONLY inside the phone app (Capacitor): the browser page
// never loads this file. There the page already has its service worker; in the app (WKWebView) there is none.
//
// One idea, in one place: the page talks to Reverb online through `fetch`. Here that fetch is wrapped:
//   · what the page READS while signed in (who I am, my churches, the program, the people, the song list) is kept on the phone;
//   · when the internet does not answer, the page gets the last copy kept, and is told so (onStale);
//   · the words and chords of the songs in the services that come next are fetched ahead and kept, one row per song;
//   · the sign-in itself: without internet the token cannot be renewed, and the library would wait ~25 s and then
//     show the entry door. So a renewal that cannot reach the server is answered with the session already on this
//     phone, for two minutes at a time. The real renewal happens by itself as soon as the internet is back.
// Nothing here writes to the server. What the leader changes without internet waits in the page's own queue (rv.queue).

export const TABLES = ['members', 'churches', 'networks', 'plans', 'departments', 'songs', 'song_audio', 'reverb_admins'];
export const RPCS = ['reverb_people', 'reverb_me'];
export const SONG_COLS = 'id, church_id, local_id, title, author, key, bpm, body, arrangement, map';
const MAX_KEPT = 300;                     // answers kept (the song rows fetched ahead are counted apart)
const WAIT = 7000;                        // a read that gets no answer in 7 s counts as „no internet” (a hall with a weak signal)

const head = (h, name) => { try { return new Headers(h || {}).get(name) || ''; } catch { return ''; } };

// which request is kept, and under what name. null = never kept (writes, files, functions, sign-in).
export function keyOf(url, method = 'GET', headers, body) {
  let u; try { u = new URL(String(url)); } catch { return null; }
  const m = String(method).toUpperCase(), accept = head(headers, 'accept').includes('vnd.pgrst.object') ? 'one' : 'list';
  const t = (u.pathname.match(/\/rest\/v1\/([a-z_]+)$/) || [])[1], f = (u.pathname.match(/\/rest\/v1\/rpc\/([a-z_]+)$/) || [])[1];
  if (m === 'GET' && t === 'songs' && /^in\./.test(u.searchParams.get('id') || '')) return null;   // the songs fetched ahead are kept one by one (keepSongs), not as one big answer
  if (m === 'GET' && TABLES.includes(t)) return `get ${t}${u.search} ${accept}`;
  if (m === 'POST' && RPCS.includes(f)) return `rpc ${f} ${typeof body === 'string' ? body : ''}`;
  return null;
}
// …/rest/v1/songs?…&id=eq.<id>: one song asked by its id
export function songIdOf(url) { try { const u = new URL(String(url)); return /\/rest\/v1\/songs$/.test(u.pathname) ? (u.searchParams.get('id')?.match(/^eq\.(.+)$/) || [])[1] || null : null; } catch { return null; } }
const isRefresh = (url, method) => /\/auth\/v1\/token\?(.*&)?grant_type=refresh_token/.test(String(url)) && String(method).toUpperCase() === 'POST';

// the songs of the services that come next (from yesterday, 21 days ahead): their ids in the online library, nearest first
export function soonSongs(doc, songOf, now = Date.now(), { days = 21, max = 80 } = {}) {
  const from = now - 864e5, to = now + days * 864e5, ids = [];
  const near = (doc?.services || []).filter(s => { const t = Date.parse(s.date); return t >= from && t <= to; }).sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  for (const s of near) for (const it of s.items || []) { if (it.kind !== 'song') continue; const id = songOf(it)?.id; if (id && !ids.includes(id)) ids.push(id); }
  return ids.slice(0, max);
}

// a small key → value store in the phone's own database (IndexedDB): bigger than localStorage and not lost with it
export function idbStore(name = 'reverb-offline') {
  const open = new Promise((ok, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const run = (mode, f) => open.then(db => new Promise((ok, no) => { const tx = db.transaction('kv', mode), q = f(tx.objectStore('kv')); tx.oncomplete = () => ok(q?.result); tx.onerror = tx.onabort = () => no(tx.error); }));
  return { get: k => run('readonly', s => s.get(k)), set: (k, v) => run('readwrite', s => s.put(v, k)), del: k => run('readwrite', s => s.delete(k)),
    keys: () => run('readonly', s => s.getAllKeys()), clear: () => run('readwrite', s => s.clear()) };
}
export function memStore() {               // the same thing in memory (tests, or a phone that refuses the database)
  const m = new Map();
  return { get: async k => m.get(k), set: async (k, v) => void m.set(k, v), del: async k => void m.delete(k), keys: async () => [...m.keys()], clear: async () => m.clear() };
}

export function makeOffline({ fetch: net, store, anonKey = '', session = () => null, onStale = () => {}, onBack = () => {}, wait = WAIT, now = () => Date.now() }) {
  let faked = false;                       // true while the sign-in is being answered from this phone
  const signedIn = h => { const a = head(h, 'authorization'); return !!a && a !== 'Bearer ' + anonKey; };
  const answer = hit => new Response(hit.body, { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', ...(hit.range ? { 'content-range': hit.range } : {}) } });
  // a read waits at most `wait` ms; the page's own signal (it may give up earlier) is respected
  async function timed(input, init) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), wait);
    if (init?.signal) { if (init.signal.aborted) ac.abort(); else init.signal.addEventListener('abort', () => ac.abort(), { once: true }); }
    try { return await net(input, { ...init, signal: ac.signal }); } finally { clearTimeout(t); }
  }
  const back = () => { if (!faked) return; faked = false; try { onBack(); } catch {} };
  async function kept(k, url, headers) {
    const hit = await store.get(k).catch(() => null); if (hit) return hit;
    const id = songIdOf(url), row = id && await store.get('song ' + id).catch(() => null);
    return row ? { body: JSON.stringify(head(headers, 'accept').includes('vnd.pgrst.object') ? row : [row]) } : null;
  }
  async function prune() {
    const ks = (await store.keys()).filter(k => /^(get|rpc) /.test(k)); if (ks.length <= MAX_KEPT) return;
    const rows = await Promise.all(ks.map(async k => [k, (await store.get(k))?.at || 0]));
    for (const [k] of rows.sort((a, b) => a[1] - b[1]).slice(0, ks.length - MAX_KEPT)) await store.del(k);
  }
  let puts = 0;
  async function offlineFetch(input, init = {}) {
    const url = String(input?.url || input), method = init.method || input?.method || 'GET', headers = init.headers || input?.headers;
    if (isRefresh(url, method)) {
      try { const r = await timed(input, init); if (r.status < 500) back(); return r; }
      catch (e) {
        const s = session(); if (!s?.access_token || !s?.refresh_token || !s?.user) throw e;
        faked = true; onStale();
        return new Response(JSON.stringify({ access_token: s.access_token, token_type: 'bearer', expires_in: 120, refresh_token: s.refresh_token, user: s.user }),
          { status: 200, headers: { 'content-type': 'application/json' } });
      }
    }
    const k = keyOf(url, method, headers, init.body);
    if (!k) { const r = await net(input, init); back(); return r; }
    let r;
    try { r = await timed(input, init); }
    catch (e) { const hit = await kept(k, url, headers); if (!hit) throw e; onStale(); return answer(hit); }
    if (r.status === 401 && faked) { const hit = await kept(k, url, headers); if (hit) { back(); onStale(); return answer(hit); } }   // the old token, just back online: the copy now, the real sign-in follows
    back();
    if (r.ok && signedIn(headers)) {          // never keep what was read without being signed in: it would be an empty copy over a good one
      r.clone().text().then(body => store.set(k, { body, range: r.headers.get('content-range') || '', at: now() })).then(() => { if (++puts % 40 === 0) return prune(); }).catch(() => {});
    }
    return r;
  }
  // the rows of the songs that come next, fetched by the page: one per song; those no longer needed go
  async function keepSongs(rows) {
    const want = new Set((rows || []).map(r => 'song ' + r.id));
    for (const r of rows || []) await store.set('song ' + r.id, r);
    for (const k of await store.keys()) if (k.startsWith('song ') && !want.has(k)) await store.del(k);
    return want.size;
  }
  return { fetch: offlineFetch, keepSongs, clear: () => store.clear(), get faked() { return faked; } };
}
