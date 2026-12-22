// 💬 Feedback după program (22 dec. 2026). Two faces of one page:
//   /feedback.html?r=<rundă>&k=<cheie>  → the one who answers: one theme on the screen, a note 1–5, a free line. No name, no PIN.
//   /feedback.html                      → the leaders: ask for feedback on a program that has passed, read the result.
//   /feedback.html?proba                → the form on trial: the same questions, nothing is sent or kept; at the end the reader sends
//                                         their notes and question suggestions themselves (share sheet or copy). apps/web/proba-feedback/
//                                         is the same page for people who are not on the church network (identical copies, a test checks).
// The rules (themes, what a clean answer is, the result from 3 answers on) are in /feedback-core.js, shared with the server.
import { OPEN, SCALES, SUGGEST, THEMES, LEADER_THEMES, ROLES, MIN, weak, themesFor } from './feedback-core.js';

const $ = q => document.querySelector(q), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Q = new URLSearchParams(location.search), fmt = d => d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
let timer; function notify(t) { clearTimeout(timer); $('#toast').hidden = false; $('#toast').textContent = t; timer = setTimeout(() => { $('#toast').hidden = true; }, 3500); }
const some = (n, one, many) => n === 1 ? one : n + ' ' + many;
const PROBA = Q.has('proba') || document.documentElement.hasAttribute('data-proba');
// 🌐 the same page on the internet (apps/web/feedback/, <html data-online>): the answers go to the edge function „reverb-feedback”
// instead of the church's computer. Answering needs only the link; the leaders' side needs the Reverb online sign-in.
const ONLINE = document.documentElement.hasAttribute('data-online');
let CFG = null;
async function cloud(body, token = '') {
  CFG ||= await import('../reverb-config.js');
  const r = await fetch(CFG.SUPABASE_URL + '/functions/v1/reverb-feedback', { method: 'POST', headers: { 'content-type': 'application/json', apikey: CFG.SUPABASE_KEY, ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Nu a mers. Mai încearcă o dată.'); return j;
}

// ───────────────────────────── the one who answers ─────────────────────────────
async function answerPage() {
  const r = Q.get('r'), k = Q.get('k');
  let d = ''; if (!PROBA) try { d = localStorage.getItem('rv-fb-d') || ''; if (!d) { d = crypto.randomUUID().replace(/-/g, ''); localStorage.setItem('rv-fb-d', d); } } catch { d = crypto.randomUUID().replace(/-/g, ''); }
  const get = () => ONLINE ? cloud({ action: 'form', r, k, d }) : fetch('/api/program-feedback/form?' + new URLSearchParams({ r, k, d })).then(async x => { const j = await x.json(); if (!x.ok) throw new Error(j.error); return j; });
  let F; if (PROBA) F = { title: 'Formular de probă', date: '', until: '', open: true, min: MIN, themes: [...THEMES, ...LEADER_THEMES], roles: ROLES, questions: OPEN, suggest: SUGGEST, scales: SCALES, mine: null };
  else try { F = await get(); } catch (e) { $('#body').innerHTML = '<div class="form"><h1>Feedback</h1><p>' + esc(e.message || 'Nu pot deschide formularul.') + '</p></div>'; return; }
  const A = { role: '', ...(F.mine || {}) }; A.notes ||= {}; A.picks ||= {}; A.why ||= {}; A.na ||= []; if (A.role === 'lider') A.role = 'echipa';
  const noted = new Set();                                        // questions where the reader asked for a note line
  let sent = '';                                                  // on trial: the message the reader sends themselves
  let step = F.mine ? -2 : -1;                                    // -2 = „ai răspuns deja”, -1 = start, 0…n-1 = themes, n = the three questions, n+1 = thanks
  const themes = () => themesFor(F.themes, A.role);               // one form; those who sat in the hall get only what one can tell from a seat
  const val = q => q.kind === 'pick' ? A.picks[q.id] : A.notes[q.id], touched = t => t.qs.some(q => val(q) || A.why[q.id] || A.na.includes(q.id));
  const keepText = () => { for (const t of document.querySelectorAll('[data-why]')) { const v = t.value.trim(); if (v) A.why[t.dataset.why] = v; else delete A.why[t.dataset.why]; }
    for (const t of document.querySelectorAll('[data-open]')) { const v = t.value.trim(); if (v) A[t.dataset.open] = v; else delete A[t.dataset.open]; } };
  const top = (extra = '') => '<div class="top">' + esc(F.title) + (F.date ? ' · ' + esc(fmt(F.date)) : '') + extra + '</div>';
  const bar = (i, n) => ' · ' + (i + 1) + ' din ' + (n + 1) + '<div class="prog"><i style="width:' + Math.round(100 * i / (n + 1)) + '%"></i></div>';
  // one question: its words, the five notes (or the three choices), and „Ce anume?” under a weak answer
  function ask(q, many) {
    const v = val(q), S = F.scales[q.scale] || [], off = A.na.includes(q.id);
    const body = q.kind === 'pick' ? '<div class="picks">' + q.opts.map(([id, label]) => '<button data-pick="' + q.id + ':' + id + '" class="' + (v === id ? 'on' : '') + '">' + esc(label) + '</button>').join('') + '</div>'
      : '<div class="scale">' + [1, 2, 3, 4, 5].map(x => '<button data-note="' + q.id + ':' + x + '" class="' + (v === x ? 'on' : '') + '" aria-label="Nota ' + x + ': ' + S[x] + '">' + x + '</button>').join('') + '</div><div class="scalehint"><span>' + S[1] + '</span><b>' + (v ? S[v] : '') + '</b><span>' + S[5] + '</span></div>';
    const low = weak(q, v);                                       // every question has room for a personal note; under a weak answer it opens by itself
    const line = low || A.why[q.id] || noted.has(q.id) ? '<label for="w-' + q.id + '">' + (low ? 'Ce anume? (nu e obligatoriu)' : 'Notița ta (nu e obligatoriu)') + '</label><textarea id="w-' + q.id + '" rows="2" maxlength="400" data-why="' + q.id + '">' + esc(A.why[q.id] || '') + '</textarea>'
      : '<button class="addnote" data-addnote="' + q.id + '">+ Adaugă o notiță</button>';
    const na = '<button class="addnote na' + (off ? ' on' : '') + '" data-na="' + q.id + '" aria-pressed="' + off + '">' + (off ? '✓ Nu e cazul' : 'Nu e cazul') + '</button>';
    return '<div class="ask' + (off ? ' off' : '') + '">' + (many ? '<h3>' + esc(q.name) + '</h3>' : '') + '<p class="q">' + esc(q.q) + '</p>' + body + '<div class="under">' + line + na + '</div></div>';
  }
  function draw(stay = false) {
    const T = themes(), n = T.length, y = scrollY; let h = '';
    if (!F.open && step !== n + 1) h = top() + '<h1>Feedbackul s-a închis</h1><p>Mulțumim. Dacă mai ai ceva de spus, spune-i liderului tău.</p>';
    else if (step === -2) h = top() + '<h1>Ai răspuns deja</h1><p>Mulțumim. Poți schimba răspunsul până la ' + esc(fmt(F.until)) + '.</p><div class="foot"><button class="primary" data-go="0">Schimbă răspunsul</button></div>';
    else if (step === -1 && PROBA) h = top() + '<h1>Formularul de feedback, de probă</h1><p>Aceasta e o probă: răspunsurile tale nu se trimit și nu se păstrează nicăieri. Parcurge întrebările și spune ce lipsește, ce e în plus și ce ai spune altfel.</p><p class="muted">La fiecare întrebare poți lăsa o notiță, iar la final e rubrica „Sugestii de întrebări”. De acolo trimiți tu părerea ta, printr-un mesaj.</p>' +
      '<p class="pickrole">Alege și începi:</p><div class="choice">' + (F.roles || ROLES).map(([id, label]) => '<button data-role="' + id + '" class="' + (A.role === id ? 'on' : '') + '">' + esc(label) + '</button>').join('') + '</div>';
    else if (step === -1) h = top() + '<h1>Cum a fost?</h1><p>Întrebările sunt scurte: cam șase minute dacă ai slujit, cam trei dacă ai fost în sală. Așa aflăm exact ce a mers și ce nu. Răspunsul tău nu are nume: liderii văd doar rezultatul adunat, de la ' + F.min + ' răspunsuri în sus.</p><p class="muted">Poți sări peste orice întrebare și poți lăsa o notiță la oricare. Unde ceva n-a mers, te întrebăm „Ce anume?”, ca să știm exact ce reparăm. Dacă o întrebare nu te privește, apasă „Nu e cazul”.</p>' +
      '<p class="pickrole">Alege și începi:</p><div class="choice">' + (F.roles || ROLES).map(([id, label]) => '<button data-role="' + id + '" class="' + (A.role === id ? 'on' : '') + '">' + esc(label) + '</button>').join('') + '</div>';
    else if (step < n) { const t = T[step];
      h = top(bar(step, n)) + '<h2>' + esc(t.name) + '</h2>' + (t.hint ? '<p class="muted">' + esc(t.hint) + '</p>' : '') + t.qs.map(q => ask(q, t.qs.length > 1)).join('') +
        '<div class="foot"><button class="quiet" data-go="' + (step - 1) + '">Înapoi</button><button class="primary" data-go="' + (step + 1) + '">' + (touched(t) ? 'Înainte' : 'Sari peste') + '</button></div>'; }
    else if (step === n) h = top(bar(n, n)) + '<h2>La final</h2><p class="muted">Un rând la fiecare e de ajuns.</p>' +
      F.questions.map(([key, q]) => '<label for="o-' + key + '">' + esc(q) + '</label><textarea id="o-' + key + '" rows="3" maxlength="1500" data-open="' + key + '">' + esc(A[key] || '') + '</textarea>').join('') +
      '<div class="sugg"><h3>' + esc(F.suggest[1]) + '</h3><label for="o-suggest">' + esc(F.suggest[2]) + '</label><textarea id="o-suggest" rows="3" maxlength="1500" data-open="suggest">' + esc(A.suggest || '') + '</textarea>' + (PROBA ? '' : '<p class="muted">Sugestiile ajung la lideri imediat, tot fără nume.</p>') + '</div>' +
      '<div class="foot"><button class="quiet" data-go="' + (n - 1) + '">Înapoi</button>' + (PROBA ? '<button class="primary" data-share>Trimite părerea ta</button>' : '<button class="primary" data-send>Trimite</button>') + '</div>';
    else if (PROBA) h = top() + '<h1>Mulțumim!</h1><p>Trimite mesajul de mai jos celui care ți-a dat linkul. Dacă nu s-a deschis nimic, l-am copiat: lipește-l într-un mesaj.</p><textarea class="sent" rows="8" readonly>' + esc(sent) + '</textarea><div class="foot"><button class="quiet" data-go="0">Înapoi la întrebări</button><button class="primary" data-share>Trimite din nou</button></div>';
    else h = top() + '<h1>Am primit. Mulțumim!</h1><p>Poți schimba răspunsul până la ' + esc(fmt(F.until)) + ', de pe același telefon.</p><div class="foot"><button data-go="0">Schimbă răspunsul</button></div>';
    $('#body').innerHTML = '<div class="form">' + h + '</div>'; scrollTo(0, stay ? y : 0);
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.role) { A.role = b.dataset.role; step = 0; return draw(); }   // the choice is also the start
    const unNa = id => { A.na = A.na.filter(x => x !== id); };
    if (b.dataset.na) { keepText(); const id = b.dataset.na; if (A.na.includes(id)) unNa(id); else { A.na.push(id); delete A.notes[id]; delete A.picks[id]; } return draw(true); }
    if (b.dataset.note) { keepText(); const [id, x] = b.dataset.note.split(':'); if (A.notes[id] === Number(x)) delete A.notes[id]; else { A.notes[id] = Number(x); unNa(id); } return draw(true); }
    if (b.dataset.pick) { keepText(); const [id, x] = b.dataset.pick.split(':'); if (A.picks[id] === x) delete A.picks[id]; else { A.picks[id] = x; unNa(id); } return draw(true); }
    if (b.dataset.addnote) { keepText(); noted.add(b.dataset.addnote); draw(true); return document.getElementById('w-' + b.dataset.addnote)?.focus(); }
    if (b.dataset.share !== undefined) {                          // on trial nothing goes to a server: the reader sends their own words
      keepText(); const L = [];
      for (const t of themes()) for (const q of t.qs) if (A.why[q.id]) L.push('• ' + t.name + ' · ' + q.name + ': ' + A.why[q.id]);
      for (const [key, q] of F.questions) if (A[key]) L.push('• ' + q + ' ' + A[key]);
      if (A.suggest) L.push('• ' + F.suggest[1] + ': ' + A.suggest);
      sent = 'Formularul de feedback (probă), părerea mea:\n' + (L.length ? L.join('\n') : 'Mi se pare în regulă așa, nu am nimic de adăugat.');
      try { if (navigator.share) await navigator.share({ text: sent }); else await navigator.clipboard.writeText(sent); } catch (err) { if (err?.name !== 'AbortError') try { await navigator.clipboard.writeText(sent); } catch {} }
      step = themes().length + 1; return draw();
    }
    if (b.dataset.go !== undefined) { keepText(); step = Math.max(-1, Number(b.dataset.go)); return draw(); }
    if (b.dataset.send !== undefined) {
      keepText(); b.disabled = true;
      try { if (ONLINE) await cloud({ action: 'answer', r, k, d, answer: A }); else { const x = await fetch('/api/program-feedback/answer', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ r, k, d, answer: A }) }), j = await x.json(); if (!x.ok) throw new Error(j.error); }
        step = themes().length + 1; draw(); } catch (err) { b.disabled = false; notify(err.message || 'Nu s-a trimis. Mai încearcă o dată.'); }
    }
  });
  draw();
}

// ───────────────────────────── the leaders ─────────────────────────────
async function leaderPage() {
  let api;
  if (ONLINE) {                                                   // the sign-in Reverb online already keeps on this phone or computer
    CFG = await import('../reverb-config.js');
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');
    const sb = createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'reverb-session' } });
    api = async (_url, body) => { const { data: { session } } = await sb.auth.getSession(); if (!session) throw new Error('Nu ești intrat în Reverb online.');
      return cloud(body ? { action: body.op, round: body.id, service: body.service, title: body.title, date: body.date, days: body.days } : { action: 'board' }, session.access_token); };
  } else {
    const { connect } = await import('/client.js');
    const hub = connect(() => {}, m => { if (m.type === 'feedbackChanged') load(); });
    api = (url, body) => fetch(url, { method: body ? 'POST' : 'GET', headers: { 'x-pin': hub.pin(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Nu a mers'); return j; });
  }
  let D = null;
  const linkOf = r => ONLINE ? location.origin + location.pathname + '?r=' + encodeURIComponent(r.id) + '&k=' + encodeURIComponent(r.key) : (D.base || location.origin) + '/feedback.html?r=' + encodeURIComponent(r.id) + '&k=' + encodeURIComponent(r.key);
  const HERE = ONLINE ? 'Răspunsurile se păstrează în Reverb online, fără nume.' : 'Răspunsurile rămân pe acest calculator.';
  const lines = (l, made = null) => l.length ? '<ul class="lines">' + l.map(t => '<li>' + esc(t) + (made ? '<button class="mk" data-task="' + esc(t) + '"' + (made.includes(t.slice(0, 300)) ? ' disabled' : '') + '>' + (made.includes(t.slice(0, 300)) ? 'Sarcină făcută' : 'Fă o sarcină') + '</button>' : '') + '</li>').join('') + '</ul>' : '<p class="muted">Nimic scris.</p>';
  // what to work on first, before the long list: the weakest notes and the picks where most did not choose the good answer
  function weakBox(r) {
    const all = r.themes.flatMap(t => t.qs.map(q => ({ ...q, theme: t.name }))), low = r.lowest.map(id => all.find(q => q.id === id)).filter(Boolean), off = all.filter(q => q.off);
    if (!low.length && !off.length) return '<div class="wait">Nicio întrebare sub 4. Bine!</div>';
    return '<div class="weakbox"><h3>De lucrat mai întâi</h3>' + low.map(q => '<div><span>' + esc(q.theme) + ' · <b>' + esc(q.name) + '</b></span><b>' + String(q.avg).replace('.', ',') + '</b></div>').join('') +
      off.map(q => '<div><span>' + esc(q.theme) + ' · <b>' + esc(q.name) + '</b></span><span>' + esc(q.picks.filter(p => !p.ok && p.n).map(p => p.label.toLowerCase() + ': ' + p.n).join(', ')) + '</span></div>').join('') + '</div>';
  }
  function round(r) {
    const N = r.numbers, nums = N ? '<p class="nums">Din Reverb: ' + [some(N.moments, 'un moment', 'momente'), N.songs && some(N.songs, 'o cântare', 'cântări'), N.minutes && N.minutes + ' min planificate', N.team && 'echipa: ' + some(N.team, 'un om', 'oameni') + ', ' + N.confirmed + ' confirmați'].filter(Boolean).join(' · ') + '</p>' : '';
    const head = '<div class="row"><div><h2>' + esc(r.title) + '</h2><small>' + esc(fmt(r.date)) + '</small></div><span class="gap"></span><span class="state ' + (r.open ? '' : 'off') + '">' + (r.open ? 'Deschis până la ' + esc(fmt(r.until)) : 'Închis') + '</span></div>' +
      '<p style="margin-top:12px"><b>' + (r.count ? some(r.count, 'A răspuns un om', 'răspunsuri') : 'Încă niciun răspuns') + '</b>' + (r.roles ? ' · ' + r.roles.echipa + ' au slujit, ' + r.roles.sala + ' din sală' : '') + '</p>' + nums +
      (r.open ? '<div class="link"><input readonly aria-label="Linkul de feedback" value="' + esc(linkOf(r)) + '"><button data-copy="' + esc(linkOf(r)) + '">Copiază linkul</button></div><small>' + (ONLINE ? 'Linkul merge de oriunde, fără cont. Trimite-l oamenilor sau ' : 'Linkul merge de pe telefoanele legate la rețeaua bisericii. Trimite-l echipei sau deschide-l aici: ') + '<a href="' + esc(ONLINE ? linkOf(r) : linkOf(r).replace(D.base || location.origin, '')) + '">' + (ONLINE ? 'răspunde chiar tu' : 'răspunde de pe acest calculator') + '</a>.</small>' : '');
    const body = !r.enough ? '<div class="wait">Rezultatul apare de la ' + r.min + ' răspunsuri în sus, ca nimeni să nu poată fi ghicit.</div>'
      : '<div style="margin-top:18px">' + weakBox(r) + r.themes.map(t => '<div class="tgroup"><h3 class="tname">' + esc(t.name) + (t.avg != null ? '<b>' + String(t.avg).replace('.', ',') + '</b>' : '') + '</h3>' + t.qs.map(q => { const low = r.lowest.includes(q.id) || q.off;
          const mid = q.kind === 'pick' ? '<div class="pickrow">' + (q.picks.length ? q.picks.map(p => '<span class="' + (p.ok ? 'ok' : p.n ? 'no' : '') + '">' + esc(p.label) + ' <b>' + p.n + '</b></span>').join('') : '') + '</div>' : '<div class="meter"><i style="width:' + (q.avg ? q.avg * 20 : 0) + '%"></i></div>';
          const few = q.kind === 'pick' ? !q.picks.length : q.avg == null;
          return '<div class="theme ' + (low ? 'low' : '') + '"><div class="head"><div><b>' + esc(q.name) + '</b>' + (low ? '<span class="tag">de lucrat</span>' : '') + '<small>' + esc(q.q) + '</small></div>' + mid + '<div class="avg">' + (q.kind === 'pick' ? '' : q.avg != null ? String(q.avg).replace('.', ',') : '–') + '</div></div>' +
            (few && q.n ? '<small>Prea puține răspunsuri la această întrebare (' + q.n + ').</small>' : '') + (q.na ? '<small>Nu e cazul: ' + q.na + '</small>' : '') + (q.why.length ? lines(q.why) : '') + '</div>'; }).join('') + '</div>').join('') + '</div>' +
        '<div class="three">' + OPEN.map(([k, q]) => '<div><h3>' + esc(q) + '</h3>' + lines(r[k], k === 'change' && !ONLINE ? r.tasks : null) + '</div>').join('') + '</div>';
    const sug = r.suggest?.length ? '<div class="sugg"><h3>' + esc(SUGGEST[1]) + '</h3>' + lines(r.suggest) + '</div>' : '';
    return '<section class="card" data-id="' + r.id + '">' + head + body + sug + '<div class="acts row">' + (r.open ? '<button data-op="close">Închide acum</button>' : '<button data-op="reopen">Redeschide 7 zile</button>') + (r.enough ? '<button data-print>Tipărește</button>' : '') + '<span class="gap"></span><button class="danger quiet" data-op="remove">Șterge</button></div></section>';
  }
  function draw() {
    const back = '<button class="quiet back" data-back>' + (ONLINE ? '‹ Înapoi la Reverb' : '‹ Înapoi la Planificare') + '</button>';
    if (!D.on && !D.rounds.length) { $('#body').innerHTML = '<div class="lead">' + back + '<h1>Feedback după program</h1><div class="card"><p>Funcția e oprită. O pornești din Planificare → „Cum lucrăm noi” → Funcții noi.</p><p class="muted">Echipa răspunde fără nume, pe șase perspective, iar liderii văd rezultatul adunat. ' + HERE + '</p></div></div>'; return; }
    $('#body').innerHTML = '<div class="lead">' + back + '<h1>Feedback după program</h1><p class="muted">Oamenii răspund fără nume, în vreo cinci minute. ' + HERE + '</p>' +
      (D.on ? '<section class="card ask"><h3 style="margin-bottom:10px">Cere feedback pentru un program care a trecut</h3>' + (D.services.length ? '<div class="row"><select id="svc" aria-label="Programul">' + D.services.map(s => '<option value="' + esc(s.id) + '">' + esc(s.title) + ' · ' + esc(fmt(s.date)) + '</option>').join('') + '</select><select id="days" class="days" aria-label="Cât stă deschis"><option value="3">3 zile</option><option value="7" selected>7 zile</option><option value="14">14 zile</option></select><button class="primary" data-open>Cere feedback</button></div>' : ONLINE ? '' : '<p class="muted">Niciun program trecut fără feedback deschis.</p>') +
        (ONLINE ? '<div class="row" style="margin-top:10px"><input id="ttl" maxlength="120" placeholder="Sau scrie numele programului (de ex. Concertul de Crăciun)" aria-label="Numele programului" style="flex:1;min-width:0">' + (D.services.length ? '' : '<select id="days" class="days" aria-label="Cât stă deschis"><option value="3">3 zile</option><option value="7" selected>7 zile</option><option value="14">14 zile</option></select>') + '<button data-open="title">Cere pentru acesta</button></div>' : '') + '</section>' : '') +
      D.rounds.map(round).join('') + '</div>';
  }
  async function load() { try { D = await api('/api/program-feedback'); draw(); } catch (e) { $('#body').innerHTML = '<div class="lead"><h1>Feedback după program</h1><div class="card"><p>' + esc(e.message) + '</p><p class="muted">' + (ONLINE ? 'Intră în Reverb online cu contul tău de lider, apoi deschide din nou pagina aceasta.' : 'Intră în Planificare cu PIN-ul de lider, apoi deschide din nou pagina aceasta.') + '</p><button data-back>' + (ONLINE ? 'Deschide Reverb' : 'Înapoi la Planificare') + '</button></div></div>'; } }
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.dataset.back !== undefined) return void (location.href = ONLINE ? '../' : '/planning.html');
      if (b.dataset.print !== undefined) return window.print();
      if (b.dataset.copy) { await navigator.clipboard.writeText(b.dataset.copy); return notify('Link copiat'); }
      if (b.dataset.open !== undefined) { const days = Number($('#days').value);
        if (b.dataset.open === 'title') { const title = $('#ttl').value.trim(); if (!title) return notify('Scrie numele programului.'); D = await api('', { op: 'open', title, days }); }
        else D = await api('/api/program-feedback', { op: 'open', service: $('#svc').value, days });
        draw(); return notify('Feedback deschis. Trimite linkul oamenilor.'); }
      if (b.dataset.task) { D = await api('/api/program-feedback', { op: 'task', id: b.closest('[data-id]').dataset.id, text: b.dataset.task }); draw(); return notify('Sarcină adăugată în Planificare'); }
      const id = b.closest('[data-id]')?.dataset.id, op = b.dataset.op; if (!op || !id) return;
      if (op === 'remove' && !confirm(ONLINE ? 'Ștergi această rundă de feedback? Nu se mai vede, dar rămâne păstrată în coș.' : 'Ștergi această rundă de feedback? Răspunsurile merg în coș, pe acest calculator.')) return;
      D = await api('/api/program-feedback', { op, id }); draw();
    } catch (err) { notify(err.message || 'Nu a mers'); }
  });
  load();
}

if (PROBA || (Q.get('r') && Q.get('k'))) answerPage(); else leaderPage();
