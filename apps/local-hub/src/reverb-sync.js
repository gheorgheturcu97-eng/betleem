// 🔗 Reverb online ⇄ Planificarea of this computer.
// The church computer is linked once with a key made by a coordinator on the web page (no person signs in here).
// Every minute (and a few seconds after a change here) it brings the program from Reverb online and sends its own:
// a three-way merge per service / department / person against the copy both sides last agreed on, so a change made
// on a phone and another made here both survive. Only the program travels: services, departments, people's names
// and blocked days. Phones, e-mails, personal links and journals never leave this computer.
// Sunday safety: without internet nothing changes here; the screens use their own copy of the program anyway.

export const REVERB = { url: 'https://wkkqvlnjauwpnuiwldem.supabase.co', key: 'sb_publishable_-a0JcujMA1Bm4MjksNJiuA_VAe242mt' };
import { createHash, randomInt } from 'node:crypto';
export const APP_URL = 'https://app.reverbw.com';        // where the phones open Reverb online (the QR that links a computer points here)
const PAIR_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';      // the same letters as the short codes: no 0/O, 1/I/L
const PRIVATE = ['phone', 'email', 'token', 'journal', 'calKey'];
// 📅 the calendar key stays here; online goes only its fingerprint (calHash), which reverb-cal checks. A stopped key takes its hash away.
// 📱 29 dec. 2026: a link made on a phone has no key here, only its fingerprint (op setCalHash): it is kept as it came. Before,
// this computer threw it away at the next sync and the person's calendar stopped by itself.
const HASH = /^[0-9a-f]{64}$/, shaOf = k => createHash('sha256').update(k).digest('hex');
export const pub = v => { const o = Object.fromEntries(Object.entries(v || {}).filter(([k]) => !PRIVATE.includes(k) && k !== 'calHash'));
  if (v?.calKey) o.calHash = shaOf(v.calKey); else if (HASH.test(v?.calHash || '')) o.calHash = v.calHash; return o; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const byId = a => new Map((a || []).filter(x => x?.id).map(x => [x.id, x]));
export const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Three-way merge of one list (by id). prefer(id) says who wins when both sides changed the same thing;
 *  combine(l, b, c, id), when given, merges the two changed copies instead of picking one. */
export function merge3(local, base, cloud, prefer = () => 'cloud', combine = null) {
  const L = byId(local), B = byId(base), C = byId(cloud), out = [];
  const order = [...new Set([...C.keys(), ...L.keys(), ...B.keys()])];
  for (const id of order) {
    const l = L.get(id), b = B.get(id), c = C.get(id);
    if (!b) { if (l && c) out.push(prefer(id) === 'local' ? l : c); else if (l || c) out.push(l || c); continue; }
    if (!l && !c) continue;                                       // deleted on both sides
    if (!l) { if (!same(c, b)) out.push(c); continue; }           // deleted here: gone, unless changed meanwhile in the cloud
    if (!c) { if (!same(l, b)) out.push(l); continue; }           // deleted online: gone, unless changed meanwhile here
    out.push(same(l, b) ? c : same(c, b) ? l : combine ? combine(l, b, c, id) : prefer(id) === 'local' ? l : c);
  }
  return out;
}

/** One value changed on one side only: that change; changed on both: the preferred side. */
const pick3 = (l, b, c, local) => (same(l, b) ? c : same(c, b) ? l : local ? l : c);
const byKey = (o, k) => (o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
/** A service changed on both sides (e.g. songs added here, the team placed on a phone): merge it field by field,
 *  the moments one by one (by id) and the places in the team one by one, so both changes survive. */
export function mergeService(l, b, c, local = false) {
  const out = {};
  for (const k of new Set([...Object.keys(c), ...Object.keys(l)])) {
    if (k === 'items' || k === 'assignments') continue;
    const v = pick3(byKey(l, k), byKey(b, k), byKey(c, k), local);
    if (v !== undefined) out[k] = v;
  }
  const li = l.items || [], bi = b.items || [], ci = c.items || [];
  if (same(li, bi)) out.items = ci; else if (same(ci, bi)) out.items = li;
  else {
    const merged = byId(merge3(li, bi, ci, () => (local ? 'local' : 'cloud'))), first = local ? li : ci, second = local ? ci : li;
    out.items = [...first, ...second].map(x => x?.id && merged.get(x.id)).filter((x, i, a) => x && a.indexOf(x) === i);
  }
  const la = l.assignments || {}, ba = b.assignments || {}, ca = c.assignments || {}, a = {};
  for (const k of new Set([...Object.keys(ca), ...Object.keys(la)])) {
    const v = pick3(byKey(la, k), byKey(ba, k), byKey(ca, k), local);
    if (v !== undefined) a[k] = v;
  }
  out.assignments = a;
  return out;
}

/** The people with a link become this church's volunteers: a local volunteer with the same name takes the link's id
 *  (his places in every service follow him); people not here yet are added. Returns true if anything changed. */
export function adoptPeople(plan, people, newToken) {
  let changed = false;
  const ids = new Set(plan.volunteers.map(v => v.id));
  for (const p of people || []) {
    if (!p?.id || ids.has(p.id)) continue;
    const v = plan.volunteers.find(x => !people.some(q => q.id === x.id) && fold(x.name) === fold(p.name));
    if (v) {
      const old = v.id; v.id = p.id; ids.add(p.id);
      for (const s of plan.services) for (const a of Object.values(s.assignments || {})) if (a.volunteer === old) a.volunteer = p.id;
      for (const s of plan.services) if (s.no?.includes(old)) s.no = [...new Set(s.no.map(x => x === old ? p.id : x))];
      for (const t of plan.tasks || []) if (t.who === old) t.who = p.id;
    } else {
      const pos = plan.departments.filter(d => (p.departments || []).includes(d.name)).flatMap(d => d.positions.map(x => x.id));
      plan.volunteers.push({ id: p.id, name: p.name || '', phone: '', email: '', positions: pos, away: [], maxPerMonth: 0, leader: false, photographer: false, token: newToken() });
      ids.add(p.id);
    }
    changed = true;
  }
  return changed;
}

/** The first time: a department made online with the same name as one here is the same department (positions by name). */
export function alignDepartments(plan, cloud) {
  if (!cloud?.departments?.length) return;
  const posMap = {};
  cloud.departments = cloud.departments.filter(cd => {
    const ld = plan.departments.find(d => fold(d.name) === fold(cd.name)); if (!ld) return true;
    for (const cp of cd.positions || []) { const lp = ld.positions.find(p => fold(p.name) === fold(cp.name)); if (lp) posMap[cp.id] = lp.id; }
    return false;
  });
  for (const s of cloud.services || []) {
    const a = {};
    for (const [k, v] of Object.entries(s.assignments || {})) { const [pid, slot] = k.split('#'); a[`${posMap[pid] || pid}#${slot}`] = v; }
    s.assignments = a;
  }
  for (const v of cloud.volunteers || []) v.positions = (v.positions || []).map(x => posMap[x] || x);
}

/** Merge the cloud's program into the local plan (in place). Returns the shared copy both sides now agree on. */
export function mergePlan(plan, base, cloud, { liveId, newToken }) {
  const prefer = id => (id === liveId ? 'local' : 'cloud');       // the program on the screens: this computer wins
  plan.services = merge3(plan.services, base?.services, cloud?.services, prefer, (l, b, c, id) => mergeService(l, b, c, prefer(id) === 'local')).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  plan.departments = merge3(plan.departments, base?.departments, cloud?.departments);
  const mine = byId(plan.volunteers);
  const vols = merge3(plan.volunteers.map(pub), base?.volunteers, cloud?.volunteers);
  plan.volunteers = vols.map(v => {
    const old = mine.get(v.id);
    const out = { phone: '', email: '', ...Object.fromEntries(PRIVATE.map(k => [k, old?.[k]]).filter(([, x]) => x !== undefined)), ...v, token: old?.token || newToken() };
    // 📅 the key this computer holds follows what was agreed: replaced from a phone (another fingerprint) or stopped from a
    // phone (the fingerprint it had online is gone) → the old key goes, or it would put its own fingerprint back.
    if (out.calKey) { const h = shaOf(out.calKey), was = (base?.volunteers || []).find(x => x.id === v.id)?.calHash;
      if (v.calHash ? v.calHash !== h : was === h) delete out.calKey; }
    if (!out.calKey && !HASH.test(out.calHash || '')) delete out.calHash;
    return out;
  });
  return shared(plan);
}
export const shared = plan => ({ services: plan.services, departments: plan.departments, volunteers: plan.volunteers.map(pub) });

/** The runner: keeps the key and the agreed copy in a private file (0600), syncs every minute and soon after a change. */
// 🔁 three-way merge of the church's look (R2): what changed on one side since the last agreed copy wins; changed on both
// sides → inside plain objects key by key, inside lists of {id} item by item; the same value changed on both → the online
// one (it was saved first). Keys missing on one side but in the base were deleted there.
// the same whatever the order of the keys: Postgres (jsonb) gives the online copy back with its keys in its own order,
// and a copy that only looks different made every round push again, and the merge take a deletion for a change there
const sorted = (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(y => [y, x[y]])) : x;
const eqv = (a, b) => JSON.stringify(a, sorted) === JSON.stringify(b, sorted);
const plain = v => v && typeof v === 'object' && !Array.isArray(v);
const idList = v => Array.isArray(v) && v.every(x => plain(x) && x.id != null);
export function mergeDoc(l, b, c) {
  if (eqv(l, c)) return structuredClone(l);
  if (eqv(l, b)) return structuredClone(c);
  if (eqv(c, b)) return structuredClone(l);
  if (plain(l) && plain(c)) {
    const bb = plain(b) ? b : {}, out = {};
    for (const k of new Set([...Object.keys(l), ...Object.keys(c), ...Object.keys(bb)])) {
      const inL = k in l, inC = k in c, inB = k in bb;
      if (!inL && !inC) continue;
      if (!inL) { if (inB && eqv(c[k], bb[k])) continue; out[k] = structuredClone(c[k]); continue; }   // deleted here (unchanged there) → stays deleted
      if (!inC) { if (inB && eqv(l[k], bb[k])) continue; out[k] = structuredClone(l[k]); continue; }
      out[k] = mergeDoc(l[k], bb[k], c[k]);
    }
    return out;
  }
  if (idList(l) && idList(c)) {
    const bm = new Map((idList(b) ? b : []).map(x => [x.id, x])), lm = new Map(l.map(x => [x.id, x])), cm = new Map(c.map(x => [x.id, x]));
    // the order: the side that moved things decides (both did → the online one); what only the other side has goes right after the
    // line it followed there, so a paragraph added in the middle of a page stays in the middle
    const names = a => a.map(x => x.id), kept = (a, m) => names(a).filter(id => bm.has(id) && m.has(id)).join(), still = kept(idList(b) ? b : [], cm) === kept(c, cm) && bm.size;
    const [lead, other] = still ? [l, c] : [c, l], ids = names(lead), have = new Set(ids), out = [];
    names(other).forEach((id, i, all) => { if (have.has(id)) return; have.add(id); const at = i ? ids.indexOf(all[i - 1]) : -1; if (!i && !bm.size) ids.push(id); else ids.splice(at + 1, 0, id); });
    for (const id of ids) {
      const x = lm.get(id), y = cm.get(id), z = bm.get(id);
      if (!x) { if (z && eqv(y, z)) continue; out.push(structuredClone(y)); continue; }
      if (!y) { if (z && eqv(x, z)) continue; out.push(structuredClone(x)); continue; }
      out.push(mergeDoc(x, z, y));
    }
    return out;
  }
  return structuredClone(c);
}

/** 📄 30 Dec 2026: whole parts that one computer may not know (an older version, or one that never had them). A part missing on one
 *  side is „not known there”, never „deleted”: a deletion leaves an empty list. Without this, an older computer wiped the church's pages. */
export function unknownParts(mine, base, cloud, keys) {
  const m = { ...mine }, b = { ...base }, c = { ...cloud };
  for (const k of new Set([...Object.keys(b), ...Object.keys(c)])) if (!keys.all.includes(k) && !(k in m)) { if (k in c) m[k] = c[k]; delete b[k]; }   // from a newer Reverb: carried on untouched
  for (const k of keys.keep) {
    if (!(k in m)) delete b[k];                              // new here: take the church's
    else if (!(k in c) && k in b) c[k] = b[k];                // dropped by an older computer: put back
  }
  // the first meeting: a page here that says nothing the church's own does not (the empty „Acasă” each computer starts, the same document brought in twice) gives way
  if (m.pages && !b.pages && c.pages) m.pages = m.pages.filter(p => { const t = c.pages.find(x => x.id === p.id) || c.pages.find(x => x.title === p.title); if (!t) return true;
    const has = new Set(t.items.map(r => r.text || r.id)); return !p.items.every(r => ('text' in r ? !r.text.trim() || has.has(r.text) : has.has(r.id))); });
  return [m, b, c];
}

/** 📄 The merge of the leaders' part between computers of different ages. `rev` counts each computer's changes to the travelling parts
 *  ({ computer: n }). An older computer drops them online and another puts back the copy IT knew, which may miss a third one's last
 *  lines: the third one sees its own count gone back, so nothing there means „deleted” — both are kept, its own words first. */
export function mergeLead(mine, base, cloud, keys, pc, trusted = true) {
  const { rev: _m, ...m0 } = mine, { rev: br, ...b0 } = base || {}, { rev: cr, ...c0 } = cloud, travel = keys.travel || [];
  if (!trusted) for (const k of travel) delete b0[k];            // the last agreed copy was written by a version that did not know these parts
  const [m, b, c] = unknownParts(m0, b0, c0, keys), was = (trusted && br) || {}, is = cr || was;
  if (Object.keys(was).some(k => (is[k] || 0) < was[k])) for (const k of travel) if (k in m && k in c) { m[k] = c[k] = mergeDoc(c[k], undefined, m[k]); delete b[k]; }
  const agreed = mergeDoc(m, b, c), some = travel.some(k => k in agreed);
  if (!some) return cr ? { ...agreed, rev: cr } : agreed;
  const top = {}; for (const r of [was, is]) for (const [k, n] of Object.entries(r)) top[k] = Math.max(top[k] || 0, n);
  if (cr && travel.every(k => eqv(agreed[k], c0[k]))) return { ...agreed, rev: eqv(top, cr) ? cr : top };
  return { ...agreed, rev: { ...top, [pc]: (top[pc] || 0) + 1 } };
}

/** 👥 The first time two computers meet, the same plan or the same list of guests may have been brought in on both, each with
 *  its own ids. What the cloud already has wins: the local twin (same code for goals and activities, same phone or same name for
 *  guests) is dropped and what pointed at it (a task's goal, an invitation's person) points at the cloud's one. */
export function firstMeet(mine, cloud) {
  const m = structuredClone(mine), re = new Map();
  for (const k of ['goals', 'tasks']) {
    const codes = new Map((cloud[k] || []).filter(x => x.code).map(x => [x.code, x.id]));
    m[k] = (m[k] || []).filter(x => { const twin = x.code && codes.get(x.code); if (twin && twin !== x.id) { re.set(x.id, twin); return false; } return true; });
  }
  for (const t of m.tasks || []) if (re.has(t.goal)) t.goal = re.get(t.goal);
  const key = c => (c.phone ? 'p:' + String(c.phone).replace(/\D/g, '') : 'n:' + fold(c.name)), theirs = new Map((cloud.contacts?.contacts || []).map(c => [key(c), c.id])), pre = new Map();
  if (m.contacts) {
    m.contacts.contacts = (m.contacts.contacts || []).filter(c => { const twin = theirs.get(key(c)); if (twin && twin !== c.id) { pre.set(c.id, twin); return false; } return true; });
    for (const ev of Object.values(m.contacts.state?.ev || {})) for (const [pid, rec] of Object.entries(ev)) if (pre.has(pid)) { ev[pre.get(pid)] ??= rec; delete ev[pid]; }
  }
  return m;
}

export function createReverbSync({ file, fs, getPlan, applied, liveId, newToken, hubUrl, songs = null, fresh = null, settings = null, tracks = null, lead = null, pulse = null, aiRun = null, log = () => {}, fetchImpl = fetch, every = 60000 }) {
  let st = {}; try { st = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  let timer = null, soon = null, running = false, oldFn = 0, oldLead = 0, again = false, saidHello = '', aiSeen = 0, hurry = null;
  let pulseGot = { at: 0, on: false, list: [], error: '' };   // 💬 the short feedback, gathered (no names): kept in memory only
  let fbGot = { at: 0, list: [], error: '' };                 // 📋 the long feedback's rounds, gathered (no names), for „Ordinea de zi”: kept in memory only
  let pair = null, held = null;                       // 📷 the QR being shown now; a key an older online function gave too early
  const status = { state: st.key ? 'linked' : 'off', church: st.church || null, lastSync: st.lastSync || null, error: '' };
  const keep = () => { try { fs.writeFileSync(file, JSON.stringify(st), { mode: 0o600 }); } catch (e) { log('reverb: ' + e.message); } };
  async function call(action, extra = {}, fn = 'reverb-hub', key = st.key) {
    let r;
    try {
      r = await fetchImpl(`${REVERB.url}/functions/v1/${fn}`, { method: 'POST', signal: AbortSignal.timeout(20000),
        headers: { 'content-type': 'application/json', apikey: REVERB.key }, body: JSON.stringify({ action, key, ...extra }) });
    } catch { throw Object.assign(new Error('Fără internet: lucrez cu programul de aici.'), { offline: true }); }
    const j = await r.json().catch(() => ({}));
    if (r.status === 409) return { conflict: true };
    if (!r.ok) throw Object.assign(new Error(j.error || `Reverb online a răspuns ${r.status}`), { status: r.status });
    return j;
  }
  async function syncNow(now = false) {
    if (!st.key) return status;
    if (running) { again = true; return status; }
    running = true;
    try {
      for (let round = 0; round < 3; round++) {
        const url = hubUrl(); if (url && url !== saidHello) { await call('hello', { hub_url: url }); saidHello = url; }
        const r = await call('pull'); aiSeen = r.ai_jobs || 0;
        st.church = r.church; status.church = r.church;
        const plan = getPlan(st.local); if (!plan) throw new Error('Biserica legată nu mai e pe acest calculator.');
        if (st.base && !st.version && !r.doc?.departments?.length) st.base = null;      // nothing online yet: what is here is the beginning
        if (!st.base && r.doc) alignDepartments(plan, r.doc);
        const peopleChanged = adoptPeople(plan, r.people, newToken);
        const agreed = mergePlan(plan, st.base, r.doc || { services: [], departments: [], volunteers: [] }, { liveId: liveId(st.local), newToken });
        applied(peopleChanged || !same(agreed, st.base), st.local);
        // the agreed copy is kept as a snapshot: sharing objects with the live program would make every change made
        // here look already agreed, and the next sync would put the online copy back over it
        if (r.doc && same(agreed, { services: r.doc.services, departments: r.doc.departments, volunteers: r.doc.volunteers })) { st.base = structuredClone(agreed); st.version = r.version; break; }
        const p = await call('push', { doc: agreed, version: r.version });
        if (p.conflict) continue;                                 // someone saved online meanwhile: once more, on the newest
        st.base = structuredClone(agreed); st.version = p.version; break;
      }
      if (songs) await syncSongs();
      if (settings && !st.ownLook && settings.ready(st.local)) await syncSettings();
      if (tracks) await syncTracks().catch(e => { if (e.status === 400) { if (!oldFn++) log('reverb: track-urile încă nu se pot sincroniza (funcția online e veche)'); } else throw e; });
      if (lead) await syncLead(now === true).catch(e => { if (e.status === 400 || e.status === 404) { if (!oldLead++) log('reverb: zona liderilor încă nu se poate sincroniza (funcția online e veche)'); } else throw e; });
      if (pulse) await syncPulse();
      if (aiRun && aiSeen) await aiJobs();
      st.lastSync = new Date().toISOString(); Object.assign(status, { state: 'linked', lastSync: st.lastSync, error: '' });
    } catch (e) {
      status.error = e.message;
      if (e.status === 403) { status.state = 'bad-key'; }
      log('reverb: ' + e.message);
    } finally {
      // 🎚 what waited (tracks playing, the hall in use, WAVs not here yet) comes in as soon as it can, online or not
      if (tracks) { try { tracks.settle?.(); } catch (e) { log('reverb: ' + e.message); } }
      keep(); running = false; if (again) { again = false; setTimeout(syncNow, 500); } }
    return status;
  }
  // 🔁 the church's look (backgrounds and folders, slide style, stage layouts, light scenes, macros) between all the linked
  // computers: merged three ways against the last agreed copy; what can't be applied now (the hall is live) waits for the
  // next round and is not marked agreed, so it is not lost.
  async function syncSettings() {
    for (let round = 0; round < 3; round++) {
      const r = await call('settingsPull'), mine = settings.get();
      if (st.askLook) { delete st.askLook; if (r.doc && !eqv(r.doc, mine)) { st.ownLook = true; return; } }
      const cloud = r.doc || {}, agreed = r.doc ? mergeDoc(mine, st.setBase || {}, cloud) : mine;
      const done = eqv(agreed, mine) ? true : settings.apply(agreed);          // false = waits (live), true = applied
      if (done === false) return;
      if (eqv(agreed, cloud)) { st.setBase = structuredClone(agreed); st.setVersion = r.version; return; }
      const p = await call('settingsPush', { doc: agreed, version: r.version || 0 });
      if (p.conflict) continue;
      st.setBase = structuredClone(agreed); st.setVersion = p.version; return;
    }
  }
  // 🧭 16 Dec 2026: everything the coordinators plan with (the year plan and the vision, goals, tasks, meetings, SWOT, resources,
  // how the church works, and the guests with their invitations) between the linked computers, the same three-way merge.
  // It lives in its own table that only this function reads (no person's link, no phone): a computer has it only if a
  // coordinator gave it the church's key.
  // Checked every minute; once the pages made it large, a round in which nothing changed here asks only every 3 minutes (internet).
  let leadGot = { at: 0, big: false, mine: '' };
  async function syncLead(now) {
    if (!now && leadGot.big && Date.now() - leadGot.at < 170e3 && leadGot.mine === JSON.stringify(lead.get(st.local))) return;
    const n = await leadRounds(); leadGot = { at: Date.now(), big: n > 60000, mine: JSON.stringify(lead.get(st.local)) };
  }
  async function leadRounds() {
    for (let round = 0; round < 3; round++) {
      const r = await call('leadPull', {}, 'reverb-lead'), size = JSON.stringify(r.doc || '').length; let mine = lead.get(st.local); if (!mine) return 0;
      // 🔒 B7: the people list online is sealed; it is opened (with this computer's key) and merged here, plain, then sealed again.
      // A computer that cannot open it leaves it alone: the list is taken out of all three copies, so nothing reads as „deleted”.
      const o = r.doc && lead.open ? lead.open(st.local, r.doc) : { doc: r.doc || null, blind: false };
      const strip = d => { if (!o.blind || !d) return d; const { contacts: _c, ...x } = d; return x; };
      const cloud = o.doc; mine = strip(mine); if (cloud && !st.leadBase) mine = firstMeet(mine, cloud);
      const agreed = !cloud ? mine : lead.keys ? mergeLead(mine, strip(st.leadBase), cloud, lead.keys, st.pc ||= Math.random().toString(36).slice(2, 8), !st.leadBase || st.parts === 1) : mergeDoc(mine, strip(st.leadBase) || {}, cloud);
      const seen = lead.keys ? Object.fromEntries(Object.entries(agreed).filter(([k]) => lead.keys.all.includes(k))) : agreed;
      if (!eqv(seen, strip(lead.get(st.local)))) lead.apply(st.local, agreed);
      if (cloud && eqv(agreed, cloud)) { st.leadBase = structuredClone(agreed); if (lead.keys) st.parts = 1; return size; }
      const p = await call('leadPush', { doc: lead.seal ? lead.seal(st.local, agreed) : agreed, version: r.version || 0 }, 'reverb-lead');
      if (p.conflict) continue;
      st.leadBase = structuredClone(agreed); if (lead.keys) st.parts = 1; return size;
    }
  }
  // 💬 29 Dec 2026: the short feedback after a program. Only where the church switched it on (pulse.on), at most once in 5
  // minutes: the answers come already gathered, with no names (reverb-pulse „hub”), for „Ordinea de zi”. They are not written
  // to disk and they never stop the sync: a function not there yet, or no internet, only leaves a note.
  async function syncPulse() {
    if (!pulse.on(st.local)) { pulseGot = { at: 0, on: false, list: [], error: '' }; return; }
    if (Date.now() - pulseGot.at < 5 * 60000) return;
    try { const r = await call('hub', {}, 'reverb-pulse'); pulseGot = { at: Date.now(), on: r.on !== false, list: Array.isArray(r.list) ? r.list : [], error: '' }; }
    catch (e) { pulseGot = { ...pulseGot, at: Date.now(), error: e.offline ? 'offline' : 'server' }; }
  }
  // 📋 29 Dec 2026: the rounds of „Feedback după program” opened in Reverb online (a concert, an evening), gathered, for
  // „Ordinea de zi”. Asked for only when a leader opens that page, at most once in 5 minutes (1 after a failure); never
  // written to disk. An older function online (no „hub” door yet) or no internet only leaves a note.
  async function feedbackRounds() {
    if (!st.key) return { list: [], error: '' };
    if (Date.now() - fbGot.at < 5 * 60000) return fbGot;
    try { const r = await call('hub', {}, 'reverb-feedback'); fbGot = { at: Date.now(), list: Array.isArray(r.rounds) ? r.rounds : [], error: '' }; }
    catch (e) { fbGot = { ...fbGot, at: Date.now() - 4 * 60000, error: e.offline ? 'offline' : 'server' }; }
    return fbGot;
  }
  // 🎚 R4: MD&TRACK on every song (markers, slides on the timeline, tempo, each track's settings; never the audio files)
  // between the linked computers: the same three-way merge as the look. What can't be applied here now (the tracks play,
  // the hall is in use, the WAVs are not here yet) waits on this computer, and tracks.get() already shows it as taken.
  async function syncTracks() {
    for (let round = 0; round < 3; round++) {
      const r = await call('tracksPull'), mine = tracks.get();
      const cloud = r.doc || {}, agreed = r.doc ? (tracks.merge ? tracks.merge(mergeDoc, mine, st.trkBase || {}, cloud) : mergeDoc(mine, st.trkBase || {}, cloud)) : mine;
      if (!eqv(agreed, mine)) tracks.apply(agreed);
      if (eqv(agreed, cloud)) { st.trkBase = structuredClone(agreed); st.trkVersion = r.version; return; }
      const p = await call('tracksPush', { doc: agreed, version: r.version || 0 });
      if (p.conflict) continue;
      st.trkBase = structuredClone(agreed); st.trkVersion = p.version; return;
    }
  }
  // 🎵 songs written or corrected from a link come into the library here; songs changed here go up (newest wins)
  async function syncSongs() {
    const lib = songs.list(); let changed = 0;
    // 🏠 25 Dec 2026: a church that shares this computer with another one (songs.scoped) keeps the libraries apart: only the
    // songs of its own programs go up, and from online come only the songs this computer already has or its programs ask
    // for. What was left online is remembered (songsSkip) and brought the day a program asks for it.
    if (songs.scoped && (songs.missing?.() || []).some(id => st.songsSkip?.[id])) st.songsSince = '';
    for (let page = 0; page < 20; page++) {
      const r = await call('songsPull', { since: st.songsSince || '' });
      for (const c of r.songs || []) {
        const took = songs.apply(c);
        if (took === 'skip') (st.songsSkip ||= {})[c.local_id] = 1; else { if (st.songsSkip) delete st.songsSkip[c.local_id]; changed += took ? 1 : 0; }
        if (!st.songsSince || Date.parse(c.updated_at) > Date.parse(st.songsSince)) st.songsSince = c.updated_at;
      }
      if ((r.songs || []).length < 300) break;
    }
    if (changed) songs.saved(changed);
    const since = Date.parse(st.songsPushed || 0) || 0, startedAt = new Date().toISOString(), sent = songs.scoped ? (st.songsSent ||= {}) : null;
    const up = lib.filter(x => x?.id && x?.title && ((Date.parse(x.updatedAt || x.createdAt || 0) || 1) > since || (sent && !sent[x.id])))
      .map(x => ({ local_id: x.id, title: x.title, author: x.author || '', key: x.key || '', bpm: x.bpm || null, body: x.body || '',
        arrangement: Array.isArray(x.arrangement) ? x.arrangement : null, tags: x.tags || [], updatedAt: x.updatedAt || x.createdAt || '2000-01-01T00:00:00Z' }));
    for (let i = 0; i < up.length; i += 120) await call('songsPush', { songs: up.slice(i, i + 120) });
    st.songsPushed = startedAt; if (sent) for (const x of up) sent[x.local_id] = 1;
  }
  // ✦ a phone asked the local AI (Ollama) to plan: do it on the program as it is online now and send back the list of
  // changes (the phone saves them after ✓). While a person plans from the phone this computer looks every 5 s (for 10
  // minutes), not once a minute, so the next answer comes fast.
  async function answer(jobs, doc) {
    for (const j of jobs) {
      try { await call('aiDone', { id: j.id, result: await aiRun(j, structuredClone(doc || {})) }); }
      catch (e) { log('reverb ai: ' + e.message); await call('aiDone', { id: j.id, error: e.message }).catch(() => {}); }
    }
  }
  async function aiJobs() {
    const { jobs = [] } = await call('aiTake'); await answer(jobs, st.base);
    clearInterval(hurry); let n = 0;
    hurry = setInterval(() => { if (++n > 120) { clearInterval(hurry); hurry = null; return; } quickAi().catch(() => {}); }, 5000); hurry.unref?.();
  }
  async function quickAi() {
    if (running || !st.key) return;
    running = true;
    try { const { jobs = [] } = await call('aiTake'); if (jobs.length) { const p = await call('pull'); await answer(jobs, p.doc); } }
    finally { running = false; }
  }
  function start() { clearInterval(timer); if (st.key) { timer = setInterval(syncNow, every); timer.unref?.(); setTimeout(syncNow, 1500); } }
  return {
    pulse: () => ({ on: pulseGot.on, list: structuredClone(pulseGot.list), error: pulseGot.error }),
    feedbackRounds: async () => { const g = await feedbackRounds(); return { list: structuredClone(g.list), error: g.error }; },
    status: () => ({ ...status, linked: !!st.key, local: st.local || null, ...(st.self ? { self: true } : {}), ...(pair ? { pair: { state: pair.state, why: pair.why || null, church: pair.church || null, error: pair.error || '', ...(pair.asked ? { asked: true } : {}) } } : {}) }),
    // 🔑 17 Dec 2026: the short code. makeCode: this (linked) computer asks for one, to read to a coordinator.
    // useCode: this computer gives a code it was told and is linked with a key of its own, which nobody sees.
    async makeCode() { if (!st.key) throw new Error('Calculatorul acesta nu e legat încă.'); return call('make', {}, 'reverb-code'); },
    async useCode(code, local, name) { await this.codeLink(code, local, name, { sure: true }); return status; },
    // 🛡 23 Dec 2026: before linking, ask whose code it is (peek: nothing is used up) and let `guard(church)` say why the
    // person should think twice (this computer holds another church). → { ask, church } | { waiting } | { linked }.
    // An online function older than „peek” answers with the key at once: it is kept for the „yes”, not asked for twice.
    async codeLink(code, local, name, { guard = null, sure = false } = {}) {
      const c = String(code || '').trim().slice(0, 40);
      if (held && held.code !== c) held = null;
      if (!sure) {
        const p = await call('use', { code: c, peek: true, name: String(name || '').slice(0, 60) }, 'reverb-code', '');
        if (p.waiting) return { waiting: true };
        if (p.key) held = { code: c, key: p.key };
        const why = p.church && guard ? guard(p.church) : null;
        if (why) return { ask: why, church: p.church };
      }
      const r = held || await call('use', { code: c, name: String(name || '').slice(0, 60) }, 'reverb-code', '');
      if (!r?.key) throw new Error('Codul nu e bun sau a expirat. Cere unul nou.');
      held = null; await this.link(r.key, local); return { linked: true };
    },
    // 📷 the QR: this computer makes a long code of its own, shows it, and asks online every few seconds until the
    // coordinator who scanned it agrees on the phone. Nobody types anything; the key is seen by nobody.
    pairStart({ local, name, guard = null, every = 2500, minutes = 5 } = {}) {
      this.pairStop();
      pair = { code: Array.from({ length: 24 }, () => PAIR_ABC[randomInt(PAIR_ABC.length)]).join(''), local, name, guard, until: Date.now() + minutes * 60000, state: 'waiting', busy: false };
      pair.timer = setInterval(() => this.pairStep().catch(() => {}), every); pair.timer.unref?.();
      return { code: pair.code, link: `${APP_URL}/#leaga=${pair.code}`, minutes };
    },
    async pairStep() {
      const p = pair; if (!p || p.state !== 'waiting' || p.busy) return;
      if (Date.now() > p.until) { p.state = 'expired'; clearInterval(p.timer); return; }
      if (p.asked && ++p.n % 2) return;                   // waiting for a coordinator: asked half as often (it may take a while)
      p.busy = true;
      try {
        // 🚪 the church's code was written here: until a coordinator answers, only the request is watched (refused → said at once)
        if (p.asked && p.n % 6 === 0) { const w = await call('wait', { secret: p.code }, 'reverb-join', '').catch(() => null);
          if (pair !== p) return;
          if (w?.state === 'refused' || w?.state === 'gone') { p.state = w.state === 'refused' ? 'refused' : 'expired'; clearInterval(p.timer); return; } }
        const r = await this.codeLink(p.code, p.local, p.name, { guard: p.guard });
        if (pair !== p || r.waiting) return;
        clearInterval(p.timer);
        if (r.ask) Object.assign(p, { state: 'ask', why: r.ask, church: r.church }); else p.state = 'done';
      } catch (e) { if (!e.offline && pair === p) { p.state = 'error'; p.error = e.message; clearInterval(p.timer); } }
      finally { p.busy = false; }
    },
    async pairYes() {
      const p = pair; if (!p || p.state !== 'ask') return;
      try { await this.codeLink(p.code, p.local, p.name, { sure: true }); p.state = 'done'; } catch (e) { p.state = 'error'; p.error = e.message; }
    },
    // 🚪 30 Dec 2026: the church's fixed code, written on this computer. Nothing is linked by it: a request goes to the church's
    // coordinators, and this computer waits (an hour at most) with the same long code it would have shown as a QR. When one
    // of them agrees, the key comes on the usual road (codeLink). → { church }
    async pairAsk(churchCode) {
      const p = pair; if (!p || p.state !== 'waiting') throw new Error('Închide și deschide din nou „Reverb online”.');
      const r = await call('ask', { code: String(churchCode || '').slice(0, 20), kind: 'hub', name: String(p.name || 'Calculator').slice(0, 60), device: process.platform === 'darwin' ? 'Mac' : process.platform === 'win32' ? 'Calculator Windows' : 'Calculator', secret: p.code }, 'reverb-join', '');
      if (pair !== p) throw new Error('Închide și deschide din nou „Reverb online”.');
      Object.assign(p, { asked: true, n: 0, until: Date.now() + 60 * 60000, church: r.church || null });
      return { church: r.church || null };
    },
    pairStop() { if (pair && pair.asked && pair.state === 'waiting') call('cancel', { secret: pair.code }, 'reverb-join', '').catch(() => {});
      if (pair) clearInterval(pair.timer); pair = null; held = null; },
    // 🏠 29 Dec 2026: the church is not in Reverb online yet → this computer opens it itself (no account, nobody's help): it
    // gets its own key (kept like any other, seen by nobody) and a coordinator link, given back ONLY to be shown as a QR to
    // the person sitting here (never written to disk, never logged). self: this computer may later ask for a new such
    // code (new or lost phone): adminLink.
    async openChurch({ name, city, admin, device, local } = {}) {
      if (st.key) throw new Error('Calculatorul acesta e deja legat la Reverb online.');
      const r = await call('open', { name, city, admin, device }, 'reverb-open', '');
      if (!r.key || !r.token) throw new Error('Reverb online n-a putut deschide biserica. Mai încearcă.');
      st = { key: String(r.key), local, self: true, church: r.church || null }; status.state = 'linked'; status.church = r.church || null; saidHello = ''; keep(); start();
      syncNow().catch(() => {});                          // what is on this computer goes up now; a failure shows in the status line
      return { church: r.church, link: `${APP_URL}/#t=${r.token}`, minutes: r.minutes || 60 };
    },
    async adminLink(lost = false) {
      if (!st.key) throw new Error('Calculatorul acesta nu e legat încă.');
      const r = await call('adminLink', { lost: !!lost }, 'reverb-open');
      return { link: `${APP_URL}/#t=${r.token}`, minutes: r.minutes || 60 };
    },
    async link(key, local) { st = { key: String(key || '').trim(), local };
      // 🚪 30 Dec 2026: an app just installed holds only what every new Reverb starts with (seven departments, the first look). It is taken
      // as „already agreed”, so the church's own replaces it. Before, a coordinator's empty Mac wrote its starting departments and look over the church's.
      const f = fresh?.(local); if (f?.plan) st.base = { services: [], departments: structuredClone(getPlan(local)?.departments || []), volunteers: [] };
      if (f?.look && settings?.ready(local)) st.setBase = structuredClone(settings.get());
      // 🖥 30 Dec 2026 (the Mac mini in the hall): a computer that already works (songs, programs) keeps its own screens and lights when it is
      // linked; the program, the songs and the leaders' part come as usual. Its look neither comes from the others nor goes to them.
      // (decided at the first sync: the first computer of a church, with no look online yet, sends its own)
      if (f?.own && settings) st.askLook = true;
      status.state = 'linked'; saidHello = ''; keep(); start(); return syncNow(); },
    /** 🖥 its own screens and lights (true) or the same on every computer of the church (false: where they differ, the church's win) */
    ownLook(on) { if (on === undefined) return !!st.ownLook; if (!st.key || !settings) return false; if (on) st.ownLook = true; else delete st.ownLook; delete st.askLook; delete st.setBase; delete st.setVersion; keep(); return !!st.ownLook; },
    unlink() { st = {}; keep(); clearInterval(timer); Object.assign(status, { state: 'off', church: null, lastSync: null, error: '' }); return status; },
    changed() { if (!st.key) return; clearTimeout(soon); soon = setTimeout(syncNow, 3000); soon.unref?.(); },
    syncNow, start,
    /** one request to reverb-hub with this computer's key (🎧 the rehearsal audio uses it) */
    async call(action, extra = {}) {
      if (!st.key) throw Object.assign(new Error('Leagă întâi acest calculator de Reverb online (Planificare → 🔗 Reverb online).'), { status: 403 });
      return call(action, extra);
    },
  };
}
