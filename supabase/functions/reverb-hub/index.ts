// Reverb: the church computer (the app on the Mac mini) talking to Reverb online, with its own key (no person signs in).
//   pull  : the church's program (services, departments, people placed) + who has a link (names, departments; no phones)
//   push  : the merged program back, only if nobody else saved meanwhile (version check)
//   hello : the computer says where it is on the church Wi-Fi (so the links can open Proiectez / MD&TRACK)
// Only the program travels: services, departments, people's names and blocked days. Never phones, e-mails or links.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SECRET = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  || (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default; } catch { return ''; } })();
const admin = createClient(Deno.env.get('SUPABASE_URL')!, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const LAN = /^http:\/\/((10|127)\.[0-9.]+|192\.168\.[0-9.]+|172\.(1[6-9]|2[0-9]|3[01])\.[0-9.]+|[A-Za-z0-9-]+\.local)(:[0-9]{2,5})?$/;

async function sha256(s: string) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}
// the shared part of the program, without anything personal
// deno-lint-ignore no-explicit-any
function clean(doc: any) {
  const arr = (v: unknown) => Array.isArray(v) ? v : [];
  return {
    services: arr(doc?.services).slice(0, 400),
    departments: arr(doc?.departments).slice(0, 40),
    // deno-lint-ignore no-explicit-any
    volunteers: arr(doc?.volunteers).slice(0, 800).map(({ phone, email, token, ...v }: any) => v),
  };
}

Deno.serve(async req => {
  if (req.method !== 'POST') return out(405, { error: 'Doar POST' });
  // deno-lint-ignore no-explicit-any
  let m: any;
  try { m = await req.json(); } catch { return out(400, { error: 'Cerere greșită' }); }
  const key = String(m.key || '');
  if (key.length < 24 || key.length > 80) return out(403, { error: 'Cheia calculatorului nu e bună' });
  const { data: dev } = await admin.from('hub_devices').select('*').eq('token_hash', await sha256(key)).maybeSingle();
  if (!dev || dev.revoked_at) return out(403, { error: 'Cheia calculatorului nu mai e valabilă. Fă una nouă din Reverb online.' });
  const church = dev.church_id as string;
  try {
    await admin.from('hub_devices').update({ last_seen: new Date().toISOString() }).eq('id', dev.id);
    if (m.action === 'hello') {
      const url = String(m.hub_url || '');
      if (url && LAN.test(url) && dev.main) await admin.from('churches').update({ hub_url: url }).eq('id', church);   // only the church computer: the phones open it
      return out(200, { ok: true });
    }
    // 🔗 9 Dec 2026 („un singur clic și gata”): a linked church computer, after a person pressed „Permite” on it, makes the key
    // for a computer next to it (a coordinator's laptop). The key goes to that laptop over the church Wi-Fi; nobody copies it.
    if (m.action === 'mintExtra') {
      if (!dev.main) return out(403, { error: 'Doar calculatorul bisericii poate lega alt calculator.' });
      const { count } = await admin.from('hub_devices').select('id', { count: 'exact', head: true }).eq('church_id', church).is('revoked_at', null);
      if ((count || 0) >= 10) return out(400, { error: 'Sunt deja 10 calculatoare legate. Scoate unul din Reverb online.' });
      const b = new Uint8Array(24); crypto.getRandomValues(b);
      const extra = btoa(String.fromCharCode(...b)).replace(/[+/=]/g, c => ({ '+': '-', '/': '_', '=': '' }[c] as string));
      const { error } = await admin.from('hub_devices').insert({ church_id: church, token_hash: await sha256(extra), main: false,
        name: String(m.name || 'Alt calculator').slice(0, 60) });
      if (error) throw new Error(error.message);
      return out(200, { key: extra });
    }
    // 📝 9 Dec 2026: „nu pot să schimb asta”: what a volunteer missed, told to the assistant → for the developer to read
    if (m.action === 'request') {
      const text = String(m.text || '').trim().slice(0, 2000);
      if (!text) return out(400, { error: 'Gol' });
      const { error } = await admin.from('reverb_requests').insert({ church_id: church, text, place: String(m.place || '').slice(0, 120) || null,
        kind: ['lipsa', 'problema', 'idee'].includes(m.kind) ? m.kind : 'lipsa' });
      if (error) throw new Error(error.message);
      return out(200, { ok: true });
    }
    if (m.action === 'pull') {
      const [{ data: c }, { data: plan }, { data: own }, { data: guests }, { data: deps }] = await Promise.all([
        admin.from('churches').select('id, name').eq('id', church).single(),
        admin.from('plans').select('doc, version').eq('church_id', church).maybeSingle(),
        admin.from('invites').select('id, person_id, display_name, departments').eq('church_id', church).is('revoked_at', null),
        admin.from('invites').select('id, person_id, display_name, also').is('revoked_at', null),
        admin.from('departments').select('name').eq('church_id', church).order('sort'),
      ]);
      const people = [...(own || []).map(i => ({ id: i.person_id || i.id, name: i.display_name || '', departments: i.departments || [] })),
        // deno-lint-ignore no-explicit-any
        ...(guests || []).flatMap(i => (i.also || []).filter((x: any) => x?.church_id === church).map((x: any) => ({ id: i.person_id || i.id, name: i.display_name || '', departments: x.departments || [] })))];
      // ✦ requests for the local AI (Ollama on this computer) waiting from the phones
      const { count: aiJobs } = await admin.from('ai_jobs').select('id', { count: 'exact', head: true }).eq('church_id', church).eq('status', 'new');
      return out(200, { church: c, doc: plan?.doc ? clean(plan.doc) : null, version: plan?.version || 0, people, departments: (deps || []).map(d => d.name), ai_jobs: aiJobs || 0 });
    }
    // ✦ planificare cu AI prin Ollama: the computer takes the phones' requests and gives back the list of changes
    if (m.action === 'aiTake') {
      await admin.from('ai_jobs').delete().eq('church_id', church).lt('created_at', new Date(Date.now() - 2 * 864e5).toISOString());
      const { data: jobs } = await admin.from('ai_jobs').select('id, service_id, text, created_at').eq('church_id', church).eq('status', 'new').order('created_at').limit(3);
      const ids = (jobs || []).map(j => j.id);
      if (ids.length) await admin.from('ai_jobs').update({ status: 'working', picked_at: new Date().toISOString() }).in('id', ids).eq('status', 'new');
      return out(200, { jobs: jobs || [] });
    }
    if (m.action === 'aiDone') {
      const res = m.result && typeof m.result === 'object' ? m.result : {};
      if (JSON.stringify(res).length > 400_000) return out(413, { error: 'Rezultatul e prea mare' });
      await admin.from('ai_jobs').update({ status: m.error ? 'error' : 'done', result: m.error ? { error: String(m.error).slice(0, 500) } : res })
        .eq('id', String(m.id || '')).eq('church_id', church);
      return out(200, { ok: true });
    }
    if (m.action === 'push') {
      const doc = clean(m.doc), body = JSON.stringify(doc);
      if (body.length > 1_800_000) return out(413, { error: 'Programul e prea mare' });
      const v = Number(m.version) || 0;
      const { data: row } = await admin.from('plans').select('doc, version').eq('church_id', church).maybeSingle();
      if ((row?.version || 0) !== v) return out(409, { conflict: true, version: row?.version || 0 });
      // keep whatever else the web page keeps in the document (nothing personal is ever in it)
      const full = { ...(row?.doc || {}), ...doc };
      const q = row
        ? admin.from('plans').update({ doc: full, version: v + 1, updated_at: new Date().toISOString(), updated_by: null }).eq('church_id', church).eq('version', v).select('version')
        : admin.from('plans').insert({ church_id: church, doc: full, version: 1 }).select('version');
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      if (!data?.length) return out(409, { conflict: true });
      await admin.from('plan_ops').insert({ church_id: church, op: { op: 'hubSync', version: data[0].version } });
      // 🔔 people newly placed from the church computer get their notification too
      await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/reverb-notify`, { method: 'POST', signal: AbortSignal.timeout(15000),
        headers: { 'content-type': 'application/json', apikey: SECRET, authorization: 'Bearer ' + SECRET }, body: JSON.stringify({ action: 'scan', church_id: church }) }).catch(() => {});
      return out(200, { version: data[0].version });
    }
    // 🔁 the church's look, the same on all its computers (R2): pull / push with a version check, like the program
    // 🩺 the door seen from outside (8 Dec): the hub cannot test its own Tailscale address from inside (MagicDNS answers
    // locally), so we call it from here. Only https://<name>.ts.net, only /api/door-ping, 10 s.
    if (m.action === 'doorCheck') {
      const u = String(m.url || ''), t = String(m.t || '');
      if (!/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.ts\.net$/i.test(u) || !/^[a-f0-9]{32}$/.test(t)) return out(400, { error: 'Adresă greșită' });
      try {
        const r = await fetch(`${u}/api/door-ping?t=${t}`, { signal: AbortSignal.timeout(10000), redirect: 'error' });
        const j = await r.json().catch(() => ({}));
        return out(200, { ok: r.ok && j.ok === true, status: r.status });
      } catch (e) { return out(200, { ok: false, error: String((e as Error)?.name || e).slice(0, 80) }); }
    }
    // 🖼 R3 (8 Dec): the background pictures, the same on every computer of the church (private bucket „media”).
    //   mediaList {}                      : what is online (name, sha256, bytes)
    //   mediaPut  {name, sha256, bytes}   : a signed upload link, or {exists} when the same picture is already there
    //   mediaDone {name, sha256, bytes}   : the picture is uploaded → its row
    //   mediaGet  {names}                 : signed links to download (1 hour), at most 40
    if (String(m.action || '').startsWith('media')) {
      const MB = 'media', QUOTA = 400 * 1024 * 1024, EXT = /\.(jpe?g|png|webp|gif|viu)$/i;
      if (m.action === 'mediaList') {
        const { data } = await admin.from('media_files').select('name, sha256, bytes, updated_at').eq('church_id', church).limit(5000);
        return out(200, { files: data || [] });
      }
      if (m.action === 'mediaGet') {
        const names = (Array.isArray(m.names) ? m.names : []).slice(0, 40).map((x: unknown) => String(x).slice(0, 200));
        const { data } = await admin.from('media_files').select('name, path, sha256').eq('church_id', church).in('name', names);
        const links = [];
        for (const r of data || []) { const { data: u } = await admin.storage.from(MB).createSignedUrl(r.path, 3600); if (u?.signedUrl) links.push({ name: r.name, sha256: r.sha256, url: u.signedUrl }); }
        return out(200, { links });
      }
      const name = String(m.name || '').trim(), sha = String(m.sha256 || ''), bytes = Number(m.bytes) || 0;
      if (!name || name.length > 200 || /[\/\\]|^\./.test(name) || !EXT.test(name) || !/^[0-9a-f]{64}$/.test(sha) || bytes <= 0 || bytes > 6291456)
        return out(400, { error: 'Date greșite pentru poză' });
      const filePath = `${church}/${sha}${(name.match(EXT)?.[0] || '').toLowerCase()}`;
      if (m.action === 'mediaPut') {
        const { data: same } = await admin.from('media_files').select('name').eq('church_id', church).eq('path', filePath).limit(1);
        if (same?.length) {                                            // the same picture is already online (maybe under another name)
          await admin.from('media_files').upsert({ church_id: church, name, sha256: sha, bytes, path: filePath, updated_at: new Date().toISOString() });
          return out(200, { exists: true });
        }
        const { data: all } = await admin.from('media_files').select('bytes').eq('church_id', church);
        if ((all || []).reduce((t, r) => t + Number(r.bytes || 0), 0) + bytes > QUOTA) return out(413, { error: 'Spațiul pentru poze e plin (400 MB).' });
        const { data: up, error } = await admin.storage.from(MB).createSignedUploadUrl(filePath, { upsert: true });
        if (error || !up) throw new Error(error?.message || 'upload url');
        return out(200, { url: up.signedUrl });
      }
      if (m.action === 'mediaDone') {
        const { data: files } = await admin.storage.from(MB).list(church, { search: filePath.slice(church.length + 1) });
        if (!(files || []).some(x => `${church}/${x.name}` === filePath)) return out(400, { error: 'Poza n-a ajuns în Reverb online.' });
        const { error } = await admin.from('media_files').upsert({ church_id: church, name, sha256: sha, bytes, path: filePath, updated_at: new Date().toISOString() });
        if (error) throw new Error(error.message);
        return out(200, { ok: true });
      }
    }
    if (m.action === 'settingsPull') {
      const { data } = await admin.from('church_settings').select('doc, version').eq('church_id', church).maybeSingle();
      return out(200, { doc: data?.doc || null, version: data?.version || 0, main: !!dev.main, name: dev.name });
    }
    if (m.action === 'settingsPush') {
      const doc = m.doc && typeof m.doc === 'object' && !Array.isArray(m.doc) ? m.doc : null;
      if (!doc) return out(400, { error: 'Date greșite' });
      if (JSON.stringify(doc).length > 1_500_000) return out(413, { error: 'Aspectul e prea mare' });
      const v = Number(m.version) || 0;
      const { data: row } = await admin.from('church_settings').select('version').eq('church_id', church).maybeSingle();
      if ((row?.version || 0) !== v) return out(409, { conflict: true, version: row?.version || 0 });
      const q = row
        ? admin.from('church_settings').update({ doc, version: v + 1, updated_at: new Date().toISOString() }).eq('church_id', church).eq('version', v).select('version')
        : admin.from('church_settings').insert({ church_id: church, doc, version: 1 }).select('version');
      const { data, error } = await q;
      if (error) { if (/duplicate/i.test(error.message)) return out(409, { conflict: true }); throw new Error(error.message); }
      if (!data?.length) return out(409, { conflict: true });
      return out(200, { version: data[0].version });
    }
    // 🎚 R4: MD&TRACK on every song (markers, slides on the timeline, tempo, each track's settings), one document per
    // church, merged on every computer three ways (like the look above). Never the audio files: only their names.
    if (m.action === 'tracksPull') {
      const { data } = await admin.from('church_tracks').select('doc, version').eq('church_id', church).maybeSingle();
      return out(200, { doc: data?.doc || null, version: data?.version || 0 });
    }
    if (m.action === 'tracksPush') {
      const doc = m.doc && typeof m.doc === 'object' && !Array.isArray(m.doc) ? m.doc : null;
      if (!doc) return out(400, { error: 'Date greșite' });
      if (Object.keys(doc).length > 3000 || JSON.stringify(doc).length > 4_000_000) return out(413, { error: 'Track-urile sunt prea multe' });
      const v = Number(m.version) || 0;
      const { data: row } = await admin.from('church_tracks').select('version').eq('church_id', church).maybeSingle();
      if ((row?.version || 0) !== v) return out(409, { conflict: true, version: row?.version || 0 });
      const q = row
        ? admin.from('church_tracks').update({ doc, version: v + 1, updated_at: new Date().toISOString() }).eq('church_id', church).eq('version', v).select('version')
        : admin.from('church_tracks').insert({ church_id: church, doc, version: 1 }).select('version');
      const { data, error } = await q;
      if (error) { if (/duplicate/i.test(error.message)) return out(409, { conflict: true }); throw new Error(error.message); }
      if (!data?.length) return out(409, { conflict: true });
      return out(200, { version: data[0].version });
    }
    // 🎵 the song library: what changed online (written or corrected from a link) comes to the computer, and back
    if (m.action === 'songsPull') {
      const since = typeof m.since === 'string' && m.since ? m.since : '1970-01-01T00:00:00Z';
      const { data } = await admin.from('songs').select('local_id, title, author, key, bpm, body, arrangement, tags, updated_at')
        .eq('church_id', church).gt('updated_at', since).order('updated_at').limit(300);
      return out(200, { songs: data || [] });
    }
    if (m.action === 'songsPush') {
      const str = (v: unknown, n: number) => (v == null ? null : String(v).slice(0, n));
      // deno-lint-ignore no-explicit-any
      const list = (Array.isArray(m.songs) ? m.songs : []).slice(0, 150).filter((x: any) => x?.local_id && x?.title);
      if (!list.length) return out(200, { saved: 0 });
      const { data: have } = await admin.from('songs').select('local_id, updated_at').eq('church_id', church).in('local_id', list.map((x: { local_id: unknown }) => String(x.local_id)));
      const newer = new Map((have || []).map(h => [h.local_id, h.updated_at]));
      // deno-lint-ignore no-explicit-any
      const rows = list.filter((x: any) => !newer.has(String(x.local_id)) || Date.parse(String(newer.get(String(x.local_id)))) < (Date.parse(x.updatedAt) || 0)).map((x: any) => ({
        church_id: church, local_id: str(x.local_id, 80), title: str(x.title, 200)!, author: str(x.author, 200) || null, key: str(x.key, 8) || null,
        bpm: Number(x.bpm) > 0 && Number(x.bpm) < 400 ? Number(x.bpm) : null, body: str(x.body, 40000) || '',
        arrangement: Array.isArray(x.arrangement) ? x.arrangement.slice(0, 60).map((a: unknown) => String(a).slice(0, 20)) : null,
        tags: Array.isArray(x.tags) ? x.tags.slice(0, 12).map((a: unknown) => String(a).slice(0, 40)) : [],
        updated_at: x.updatedAt && !isNaN(Date.parse(x.updatedAt)) ? x.updatedAt : new Date().toISOString() }));
      if (rows.length) { const { error } = await admin.from('songs').upsert(rows, { onConflict: 'church_id,local_id' }); if (error) throw new Error(error.message); }
      return out(200, { saved: rows.length });
    }
    // 🗺 the Song Map of songs with rehearsal audio: where each section starts (seconds), for the phone to follow and jump.
    //   songMaps {maps:[{local_id, map:{v, order:[label], sec:[{i,t,e,c,l}], dur}}]} → only songs.map changes (not updated_at)
    if (m.action === 'songMaps') {
      const num = (v: unknown, lo: number, hi: number) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n * 100) / 100)) : null; };
      // deno-lint-ignore no-explicit-any
      const list = (Array.isArray(m.maps) ? m.maps : []).slice(0, 100).filter((x: any) => x?.local_id);
      let saved = 0;
      for (const x of list) {
        const mp = x.map;
        const map = mp && Array.isArray(mp.sec) && mp.sec.length ? {
          v: 1, dur: num(mp.dur, 0, 7200),
          order: (Array.isArray(mp.order) ? mp.order : []).slice(0, 60).map((a: unknown) => String(a ?? '').slice(0, 30)),
          // deno-lint-ignore no-explicit-any
          sec: mp.sec.slice(0, 80).map((s: any) => ({ i: Math.max(0, Math.min(59, Math.floor(Number(s.i) || 0))), t: num(s.t, 0, 7200), e: num(s.e, 0, 7200),
            ...(s.c != null ? { c: num(s.c, 0, 1) } : {}), ...(s.l ? { l: true } : {}), n: String(s.n ?? '').slice(0, 30) }))
            // deno-lint-ignore no-explicit-any
            .filter((s: any) => s.t != null && s.e != null && s.e > s.t),
        } : null;
        const { error } = await admin.from('songs').update({ map }).eq('church_id', church).eq('local_id', String(x.local_id).slice(0, 80));
        if (!error) saved++;
      }
      return out(200, { saved });
    }
    // 🎧 Repetițiile mele: the rehearsal copies (AAC) of a song's tracks, in the private bucket "repetitii".
    //   audioList {song}            : what is online for the song + how much space is used
    //   audioPut  {song,kind,name,sha256,bytes,seconds} : a signed upload link (or {exists} when the same file is there)
    //   audioDone {same}            : the file is uploaded → the row; a replaced copy (same kind + name) is removed
    //   audioDel  {id}              : remove a copy (row + file)
    //   audioGc   {}                : remove files no row points to (an upload whose row was refused)
    // kinds: click · guide · band (Trupa) · track (a fader of its own) · full (the whole mix) · instrumental (older copies)
    if (String(m.action || '').startsWith('audio')) {
      const QUOTA = 850 * 1024 * 1024, BUCKET = 'repetitii';
      const song = String(m.song || '').slice(0, 80);
      const used = async () => {
        const { data } = await admin.from('song_audio').select('bytes');
        return (data || []).reduce((s, r) => s + Number(r.bytes || 0), 0);
      };
      if (m.action === 'audioList') {
        if (!song) return out(400, { error: 'Lipsește cântarea' });
        const { data } = await admin.from('song_audio').select('id, kind, name, bytes, seconds, sha256, updated_at')
          .eq('church_id', church).eq('song_local_id', song).order('kind').order('name');
        return out(200, { audio: data || [], used: await used(), quota: QUOTA });
      }
      if (m.action === 'audioDel') {
        const { data: row } = await admin.from('song_audio').select('id, path').eq('church_id', church).eq('id', String(m.id || '')).maybeSingle();
        if (!row) return out(404, { error: 'Nu mai există' });
        await admin.storage.from(BUCKET).remove([row.path]);
        await admin.from('song_audio').delete().eq('id', row.id);
        return out(200, { ok: true, used: await used(), quota: QUOTA });
      }
      // files in the bucket that no row points to (an upload whose row was refused): removed, so the space stays honest
      if (m.action === 'audioGc') {
        const { data: rows } = await admin.from('song_audio').select('path').eq('church_id', church);
        const keep = new Set((rows || []).map(r => r.path)), gone: string[] = [];
        const { data: dirs } = await admin.storage.from(BUCKET).list(church, { limit: 1000 });
        for (const d of dirs || []) {
          if (d.id) continue;                                         // a file at the top: not ours
          const { data: files } = await admin.storage.from(BUCKET).list(`${church}/${d.name}`, { limit: 1000 });
          for (const f of files || []) { const p = `${church}/${d.name}/${f.name}`; if (f.id && !keep.has(p)) gone.push(p); }
        }
        for (let i = 0; i < gone.length; i += 100) await admin.storage.from(BUCKET).remove(gone.slice(i, i + 100));
        return out(200, { removed: gone.length, used: await used(), quota: QUOTA });
      }
      const kind = String(m.kind || ''), name = String(m.name || '').trim().slice(0, 120), sha = String(m.sha256 || ''), bytes = Number(m.bytes) || 0;
      if (!song || !['guide', 'instrumental', 'full', 'track', 'click', 'band'].includes(kind) || !name || !/^[0-9a-f]{64}$/.test(sha) || bytes <= 0 || bytes > 52428800)
        return out(400, { error: 'Date greșite pentru fișier' });
      const { data: s } = await admin.from('songs').select('id').eq('church_id', church).eq('local_id', song).maybeSingle();
      if (!s) return out(404, { error: 'Cântarea nu e încă în Reverb online. Așteaptă sincronizarea (un minut) și mai încearcă.' });
      const filePath = `${church}/${song}/${sha}.m4a`;
      if (m.action === 'audioPut') {
        const { data: same } = await admin.from('song_audio').select('id').eq('path', filePath).maybeSingle();
        if (same) return out(200, { exists: true });
        if (await used() + bytes > QUOTA) return out(413, { error: 'Spațiul pentru repetiții e plin (850 MB). Șterge audio-ul pieselor vechi.' });
        const { data: up, error } = await admin.storage.from(BUCKET).createSignedUploadUrl(filePath, { upsert: true });
        if (error || !up) throw new Error(error?.message || 'upload url');
        return out(200, { url: up.signedUrl, path: filePath });
      }
      if (m.action === 'audioDone') {
        const { data: files } = await admin.storage.from(BUCKET).list(`${church}/${song}`, { search: `${sha}.m4a` });
        if (!(files || []).some(x => x.name === `${sha}.m4a`)) return out(400, { error: 'Fișierul n-a ajuns în Reverb online.' });
        const { data: old } = await admin.from('song_audio').select('id, path').eq('church_id', church).eq('song_local_id', song).eq('kind', kind).eq('name', name).maybeSingle();
        // the same file already kept under another kind / name: that row is moved, so the file is never kept twice
        const { data: twin } = await admin.from('song_audio').select('id').eq('path', filePath).maybeSingle();
        const row = { church_id: church, song_local_id: song, kind, name, path: filePath, bytes, sha256: sha, mime: 'audio/mp4',
          seconds: Number(m.seconds) >= 0 ? Number(m.seconds) : null, updated_at: new Date().toISOString() };
        try {
          if (twin && old?.id !== twin.id) {
            if (old) await admin.from('song_audio').delete().eq('id', old.id);
            const { error } = await admin.from('song_audio').update(row).eq('id', twin.id); if (error) throw new Error(error.message);
          } else if (old) {
            const { error } = await admin.from('song_audio').update(row).eq('id', old.id); if (error) throw new Error(error.message);
          } else {
            const { error } = await admin.from('song_audio').insert(row); if (error) throw new Error(error.message);
          }
        } catch (e) {                                                  // the row was refused: the file must not stay behind alone
          if (!twin) await admin.storage.from(BUCKET).remove([filePath]).catch(() => {});
          throw e;
        }
        if (old && old.path !== filePath) await admin.storage.from(BUCKET).remove([old.path]);
        return out(200, { ok: true, used: await used(), quota: QUOTA });
      }
    }
    return out(400, { error: 'Acțiune necunoscută' });
  } catch (e) {
    console.error('reverb-hub', (e as Error).message);
    return out(500, { error: 'N-a mers. Mai încearcă peste un minut.' });
  }
});
