// 📴 M2a (29 Dec 2026): Reverb pe telefon, fără internet. apps/web/core/offline.js is used only inside the phone app.
// Invented data only: no real church, person, token or song text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { keyOf, songIdOf, soonSongs, makeOffline, memStore, SONG_COLS } from '../../web/core/offline.js';
import { prepare } from '../../mobile/scripts/prepare-www.mjs';

const ROOT = path.join(import.meta.dirname, '..', '..'), BASE = 'https://proba.example';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
const USER = { authorization: 'Bearer token-de-om', apikey: 'anon' }, ANON = { authorization: 'Bearer anon', apikey: 'anon' };
// a pretend internet: `on` says whether it answers; `routes` gives the answers; `calls` remembers what was asked
function net(routes) {
  const n = { on: true, calls: [], hang: false };
  n.fetch = async (input, init = {}) => {
    const url = String(input?.url || input); n.calls.push(url);
    if (n.hang) return new Promise((_, no) => init.signal?.addEventListener('abort', () => no(Object.assign(new Error('aborted'), { name: 'AbortError' }))));
    if (!n.on) throw new TypeError('Failed to fetch');
    for (const [re, f] of routes) if (re.test(url)) return f(url, init);
    return json({ message: 'not found' }, 404);
  };
  return n;
}

test('what is kept and what never is', () => {
  assert.ok(keyOf(BASE + '/rest/v1/plans?select=doc%2Cversion&church_id=eq.c1', 'GET', {}));
  assert.notEqual(keyOf(BASE + '/rest/v1/songs?id=eq.s1', 'GET', { accept: 'application/vnd.pgrst.object+json' }), keyOf(BASE + '/rest/v1/songs?id=eq.s1', 'GET', { accept: 'application/json' }), 'one row and a list are different answers');
  assert.ok(keyOf(BASE + '/rest/v1/rpc/reverb_people', 'POST', {}, '{"c":"c1"}'));
  assert.notEqual(keyOf(BASE + '/rest/v1/rpc/reverb_people', 'POST', {}, '{"c":"c1"}'), keyOf(BASE + '/rest/v1/rpc/reverb_people', 'POST', {}, '{"c":"c2"}'));
  for (const [u, m] of [['/rest/v1/plans?church_id=eq.c1', 'PATCH'], ['/rest/v1/invites?select=*', 'GET'], ['/rest/v1/push_subs', 'POST'], ['/rest/v1/rpc/reverb_plan_answer', 'POST'],
    ['/functions/v1/reverb-link', 'POST'], ['/storage/v1/object/sign/repetitii/x.mp3', 'POST'], ['/auth/v1/token?grant_type=refresh_token', 'POST'], ['/rest/v1/songs?select=id&id=in.%28a%2Cb%29', 'GET']])
    assert.equal(keyOf(BASE + u, m, {}, '{}'), null, `${m} ${u}`);
  assert.equal(songIdOf(BASE + '/rest/v1/songs?select=id%2Cbody&id=eq.abc-1'), 'abc-1'); assert.equal(songIdOf(BASE + '/rest/v1/plans?id=eq.x'), null);
});

test('a read is kept while signed in and given back when the internet does not answer', async () => {
  const n = net([[/\/rest\/v1\/plans/, () => json({ doc: { services: [{ id: 'a' }] }, version: 7 })]]), store = memStore(); let stale = 0;
  const off = makeOffline({ fetch: n.fetch, store, anonKey: 'anon', onStale: () => stale++ });
  const url = BASE + '/rest/v1/plans?select=doc%2Cversion&church_id=eq.c1';
  assert.equal((await (await off.fetch(url, { headers: USER })).json()).version, 7); await sleep(20);
  n.on = false;
  const r = await off.fetch(url, { headers: USER });
  assert.equal(r.status, 200); assert.equal((await r.json()).version, 7); assert.equal(stale, 1, 'the page is told it shows a kept copy');
  await assert.rejects(off.fetch(BASE + '/rest/v1/plans?select=doc&church_id=eq.ALTA', { headers: USER }), /Failed to fetch/, 'nothing kept for it: the error goes on, as before');
  await assert.rejects(off.fetch(BASE + '/rest/v1/plans?church_id=eq.c1', { method: 'PATCH', headers: USER, body: '{}' }), /Failed to fetch/, 'a write is never answered from the phone');
});

test('what was read without being signed in never replaces a good copy', async () => {
  let rows = [{ church_id: 'c1', role: 'leader' }];
  const n = net([[/\/rest\/v1\/members/, () => json(rows)]]), off = makeOffline({ fetch: n.fetch, store: memStore(), anonKey: 'anon' });
  const url = BASE + '/rest/v1/members?select=church_id%2Crole&user_id=eq.u1';
  await off.fetch(url, { headers: USER }); await sleep(20);
  rows = []; await off.fetch(url, { headers: ANON }); await sleep(20);          // the token was missing for a moment: an empty answer
  n.on = false;
  assert.equal((await (await off.fetch(url, { headers: USER })).json()).length, 1, 'still the copy read while signed in');
});

test('a hall with a weak signal: a read that gets no answer in time counts as no internet', async () => {
  const n = net([[/plans/, () => json({ version: 3 })]]), off = makeOffline({ fetch: n.fetch, store: memStore(), anonKey: 'anon', wait: 60 });
  const url = BASE + '/rest/v1/plans?church_id=eq.c1';
  await off.fetch(url, { headers: USER }); await sleep(20);
  n.hang = true; const t = Date.now();
  assert.equal((await (await off.fetch(url, { headers: USER })).json()).version, 3); assert.ok(Date.now() - t < 1000);
});

test('the songs that come next: which ones, kept one by one, opened without internet', async () => {
  const day = 864e5, now = Date.parse('2026-12-29T10:00:00Z'), iso = d => new Date(now + d * day).toISOString();
  const doc = { services: [{ date: iso(5), items: [{ kind: 'song', songId: 'L2' }, { kind: 'sermon', title: 'Predica' }, { kind: 'song', songId: 'L1' }] },
    { date: iso(-10), items: [{ kind: 'song', songId: 'L9' }] }, { date: iso(40), items: [{ kind: 'song', songId: 'L8' }] }, { date: iso(1), items: [{ kind: 'song', songId: 'L1' }, { kind: 'song', title: 'fără pereche' }] }] };
  const lib = { L1: { id: 's1' }, L2: { id: 's2' }, L8: { id: 's8' }, L9: { id: 's9' } };
  assert.deepEqual(soonSongs(doc, it => lib[it.songId], now), ['s1', 's2'], 'from yesterday, 21 days ahead, nearest first, each once');
  assert.equal(soonSongs(doc, it => lib[it.songId], now, { max: 1 }).length, 1);
  assert.deepEqual(soonSongs(null, () => null, now), []);

  const n = net([]), store = memStore(), off = makeOffline({ fetch: n.fetch, store, anonKey: 'anon' });
  assert.equal(await off.keepSongs([{ id: 's1', title: 'Cântare de probă', body: 'Strofa 1:\n[G]Rând inventat' }, { id: 's2', title: 'Alta', body: 'x' }]), 2);
  n.on = false;
  const one = await off.fetch(BASE + '/rest/v1/songs?select=id%2Ctitle%2Cbody&id=eq.s1', { headers: { ...USER, accept: 'application/vnd.pgrst.object+json' } });
  assert.equal((await one.json()).body, 'Strofa 1:\n[G]Rând inventat');
  assert.equal((await (await off.fetch(BASE + '/rest/v1/songs?select=id&id=eq.s2', { headers: USER })).json())[0].title, 'Alta', 'asked as a list: a list comes back');
  await assert.rejects(off.fetch(BASE + '/rest/v1/songs?select=id&id=eq.s7', { headers: USER }), /Failed to fetch/, 'a song that was not kept');
  await off.keepSongs([{ id: 's2', title: 'Alta', body: 'x' }]);
  assert.deepEqual((await store.keys()).filter(k => k.startsWith('song ')), ['song s2'], 'a song no longer in the next services goes');
  await off.clear(); assert.deepEqual(await store.keys(), [], 'signing out empties everything');
  assert.match(SONG_COLS, /body, arrangement/);
});

test('the sign-in without internet: answered from this phone, never for someone who is not signed in', async () => {
  const n = net([[/grant_type=refresh_token/, () => json({ access_token: 'nou', refresh_token: 'r2', expires_in: 3600, token_type: 'bearer', user: { id: 'u1' } })]]);
  let kept = { access_token: 'vechi', refresh_token: 'r1', user: { id: 'u1' } }, back = 0;
  const off = makeOffline({ fetch: n.fetch, store: memStore(), anonKey: 'anon', session: () => kept, onBack: () => back++ });
  const url = BASE + '/auth/v1/token?grant_type=refresh_token', post = { method: 'POST', headers: ANON, body: '{"refresh_token":"r1"}' };
  assert.equal((await (await off.fetch(url, post)).json()).access_token, 'nou', 'with internet: the real answer, untouched'); assert.equal(off.faked, false);
  n.on = false;
  const f = await (await off.fetch(url, post)).json();
  assert.deepEqual([f.access_token, f.refresh_token, f.expires_in, f.user.id], ['vechi', 'r1', 120, 'u1']); assert.equal(off.faked, true);
  n.on = true; await off.fetch(url, post); assert.equal(off.faked, false); assert.equal(back, 1, 'the internet is back: the page is told once');
  n.on = false; kept = null;
  await assert.rejects(off.fetch(url, post), /Failed to fetch/, 'nobody signed in on this phone: no answer is invented');
});

// the real library, as the app uses it (apps/mobile/node_modules; skipped where the phone app's packages are not installed)
const lib = path.join(ROOT, 'mobile', 'node_modules', '@supabase', 'supabase-js');
test('with the real Supabase library: opened without internet with an old sign-in, the program appears at once', { skip: !fs.existsSync(lib) && 'apps/mobile: npm install not run' }, async () => {
  const { createClient } = createRequire(path.join(ROOT, 'mobile', 'package.json'))('@supabase/supabase-js');
  const mem = new Map(), storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v), removeItem: k => void mem.delete(k) };
  const sess = sec => ({ access_token: 'aaa.bbb.ccc', refresh_token: 'r1', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + sec, user: { id: 'u1', aud: 'authenticated' } });
  const n = net([[/grant_type=refresh_token/, () => json(sess(3600))], [/\/rest\/v1\/plans/, () => json([{ doc: { services: [{ id: 'duminica' }] }, version: 4 }])]]);
  const store = memStore(); let stale = 0;
  const make = () => { const off = makeOffline({ fetch: n.fetch, store, anonKey: 'anon', session: () => JSON.parse(mem.get('reverb-session') || 'null'), onStale: () => stale++ });
    return createClient(BASE, 'anon', { auth: { persistSession: true, autoRefreshToken: false, storageKey: 'reverb-session', storage }, global: { fetch: off.fetch } }); };
  // Saturday, with internet: signed in, the program read once
  mem.set('reverb-session', JSON.stringify(sess(3600)));
  let sb = make();
  assert.equal((await sb.from('plans').select('doc, version').eq('church_id', 'c1')).data[0].version, 4); await sleep(30);
  // Sunday, in the hall: no internet, and the sign-in from yesterday is long expired
  mem.set('reverb-session', JSON.stringify(sess(-3600))); n.on = false; sb = make();
  const t = Date.now(), { data: { session } } = await sb.auth.getSession();
  assert.ok(session?.user?.id === 'u1', 'still signed in (before: no session, the entry door)'); assert.ok(Date.now() - t < 3000, 'at once (the library alone would try for about 25 seconds)');
  const again = await sb.from('plans').select('doc, version').eq('church_id', 'c1');
  assert.equal(again.error, null); assert.equal(again.data[0].doc.services[0].id, 'duminica'); assert.ok(stale >= 1);
  assert.equal(JSON.parse(mem.get('reverb-session')).refresh_token, 'r1', 'the real key for signing in is still on the phone, untouched');
});

test('the copy inside the app opens with no signal; the page for the browser is not changed by it', { skip: !fs.existsSync(lib) && 'apps/mobile: npm install not run' }, () => {
  const to = fs.mkdtempSync(path.join(os.tmpdir(), 'reverb-www-'));
  try {
    prepare(path.join(ROOT, 'web'), to);
    const html = fs.readFileSync(path.join(to, 'index.html'), 'utf8');
    assert.match(html, /import \{ createClient \} from '\.\/vendor\/supabase\.mjs';/); assert.doesNotMatch(html, /cdn\.jsdelivr\.net\/npm\/@supabase/);
    assert.ok(fs.statSync(path.join(to, 'vendor', 'supabase.js')).size > 50000); assert.match(fs.readFileSync(path.join(to, 'vendor', 'supabase.mjs'), 'utf8'), /globalThis\.supabase\.createClient/);
    assert.ok(html.indexOf('<script src="vendor/supabase.js"></script>') > 0 && html.indexOf('<script src="vendor/supabase.js"></script>') < html.indexOf('<script type="module">'), 'the library comes as a plain script, before the page code (inside a module it stops the page in the app)');
    assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/, 'no font comes from the internet');
    for (const f of ['inter.css', 'instrument-serif.css', 'inter-latin-ext-wght-normal.woff2', 'instrument-serif-latin-ext-400-normal.woff2']) assert.ok(fs.existsSync(path.join(to, 'fonts', f)), 'the font is inside the app: ' + f);
    assert.doesNotMatch(fs.readFileSync(path.join(to, 'fonts', 'inter.css'), 'utf8'), /url\(\//, 'relative addresses: they open from inside the app too');
    assert.ok(fs.existsSync(path.join(to, 'core', 'offline.js')));
  } finally { fs.rmSync(to, { recursive: true, force: true }); }
  const web = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
  assert.match(web, /from 'https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2\.45\.4\/\+esm'/, 'the browser page still takes the library as before');
  assert.match(web, /const OFFM = NATIVE \? await import\('\.\/core\/offline\.js'\)/, 'the browser never loads the offline part');
  assert.match(web, /\.\.\.\(OFF \? \{ global: \{ fetch: OFF\.fetch \} \} : \{\}\)/);
  assert.equal((web.match(/isNativePlatform/g) || []).length, 1, 'one switch: NATIVE');
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'web', 'sw.js'), 'utf8'), /offline\.js/);
});
