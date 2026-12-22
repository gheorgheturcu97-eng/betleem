// 💬 Feedback după program (22 dec. 2026). Two faces of one page:
//   /feedback.html?r=<rundă>&k=<cheie>  → the one who answers: one theme on the screen, a note 1–5, a free line. No name, no PIN.
//   /feedback.html                      → the leaders: ask for feedback on a program that has passed, read the result.
// The rules (themes, what a clean answer is, the result from 3 answers on) are in /feedback-core.js, shared with the server.
import { OPEN, SCALE } from '/feedback-core.js';

const $ = q => document.querySelector(q), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Q = new URLSearchParams(location.search), fmt = d => d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
let timer; function notify(t) { clearTimeout(timer); $('#toast').hidden = false; $('#toast').textContent = t; timer = setTimeout(() => { $('#toast').hidden = true; }, 3500); }
const some = (n, one, many) => n === 1 ? one : n + ' ' + many;

// ───────────────────────────── the one who answers ─────────────────────────────
async function answerPage() {
  const r = Q.get('r'), k = Q.get('k');
  let d = ''; try { d = localStorage.getItem('rv-fb-d') || ''; if (!d) { d = crypto.randomUUID().replace(/-/g, ''); localStorage.setItem('rv-fb-d', d); } } catch { d = crypto.randomUUID().replace(/-/g, ''); }
  const get = () => fetch('/api/program-feedback/form?' + new URLSearchParams({ r, k, d })).then(async x => { const j = await x.json(); if (!x.ok) throw new Error(j.error); return j; });
  let F; try { F = await get(); } catch (e) { $('#body').innerHTML = '<div class="form"><h1>Feedback</h1><p>' + esc(e.message || 'Nu pot deschide formularul.') + '</p></div>'; return; }
  const A = { role: 'echipa', notes: {}, why: {}, ...(F.mine || {}) }; A.notes ||= {}; A.why ||= {};
  let step = F.mine ? -2 : -1;                                    // -2 = „ai răspuns deja”, -1 = start, 0…n-1 = themes, n = the three questions, n+1 = thanks
  const themes = () => [...F.themes, ...(A.role === 'lider' ? F.leaderThemes : [])];
  const keepText = () => { for (const t of document.querySelectorAll('[data-why]')) { const v = t.value.trim(); if (v) A.why[t.dataset.why] = v; else delete A.why[t.dataset.why]; }
    for (const t of document.querySelectorAll('[data-open]')) { const v = t.value.trim(); if (v) A[t.dataset.open] = v; else delete A[t.dataset.open]; } };
  const top = () => '<div class="top">' + esc(F.title) + (F.date ? ' · ' + esc(fmt(F.date)) : '') + '</div>';
  function draw() {
    const T = themes(), n = T.length; let h = '';
    if (!F.open && step !== n + 1) h = top() + '<h1>Feedbackul s-a închis</h1><p>Mulțumim. Dacă mai ai ceva de spus, spune-i liderului tău.</p>';
    else if (step === -2) h = top() + '<h1>Ai răspuns deja</h1><p>Mulțumim. Poți schimba răspunsul până la ' + esc(fmt(F.until)) + '.</p><div class="foot"><button class="primary" data-go="0">Schimbă răspunsul</button></div>';
    else if (step === -1) h = top() + '<h1>Cum a fost?</h1><p>Durează cam două minute. Răspunsul tău nu are nume: liderii văd doar rezultatul adunat, de la ' + F.min + ' răspunsuri în sus.</p><p class="muted">Poți sări peste orice temă.</p>' +
      '<div class="choice"><button data-role="echipa" class="' + (A.role === 'echipa' ? 'on' : '') + '">Am slujit în echipă</button><button data-role="lider" class="' + (A.role === 'lider' ? 'on' : '') + '">Sunt lider (primesc două teme în plus)</button></div><div class="foot"><button class="primary" data-go="0">Începe</button></div>';
    else if (step < n) { const [id, name, q] = T[step], v = A.notes[id] || 0;
      h = top().replace('</div>', ' · ' + (step + 1) + ' din ' + (n + 1) + '<div class="prog"><i style="width:' + Math.round(100 * step / (n + 1)) + '%"></i></div></div>') + '<h2>' + esc(name) + '</h2><p class="q">' + esc(q) + '</p>' +
        '<div class="scale">' + [1, 2, 3, 4, 5].map(x => '<button data-note="' + x + '" class="' + (v === x ? 'on' : '') + '" aria-label="Nota ' + x + ': ' + SCALE[x] + '">' + x + '</button>').join('') + '</div><div class="scalehint"><span>' + SCALE[1] + '</span><span>' + SCALE[5] + '</span></div><div class="picked">' + (v ? SCALE[v] : '') + '</div>' +
        '<label for="why">Vrei să spui de ce? (nu e obligatoriu)</label><textarea id="why" rows="3" maxlength="600" data-why="' + id + '">' + esc(A.why[id] || '') + '</textarea>' +
        '<div class="foot"><button class="quiet" data-go="' + (step - 1) + '">Înapoi</button><button class="primary" data-go="' + (step + 1) + '">' + (v || A.why[id] ? 'Înainte' : 'Sari peste') + '</button></div>'; }
    else if (step === n) h = top().replace('</div>', ' · ' + (n + 1) + ' din ' + (n + 1) + '<div class="prog"><i style="width:' + Math.round(100 * n / (n + 1)) + '%"></i></div></div>') + '<h2>La final</h2><p class="muted">Un rând la fiecare e de ajuns.</p>' +
      F.questions.map(([key, q]) => '<label for="o-' + key + '">' + esc(q) + '</label><textarea id="o-' + key + '" rows="3" maxlength="1500" data-open="' + key + '">' + esc(A[key] || '') + '</textarea>').join('') +
      '<div class="foot"><button class="quiet" data-go="' + (n - 1) + '">Înapoi</button><button class="primary" data-send>Trimite</button></div>';
    else h = top() + '<h1>Am primit. Mulțumim!</h1><p>Poți schimba răspunsul până la ' + esc(fmt(F.until)) + ', de pe același telefon.</p><div class="foot"><button data-go="0">Schimbă răspunsul</button></div>';
    $('#body').innerHTML = '<div class="form">' + h + '</div>'; scrollTo(0, 0);
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.role) { A.role = b.dataset.role; return draw(); }
    if (b.dataset.note) { keepText(); const T = themes()[step], x = Number(b.dataset.note); if (A.notes[T[0]] === x) delete A.notes[T[0]]; else A.notes[T[0]] = x; return draw(); }
    if (b.dataset.go !== undefined) { keepText(); step = Math.max(-1, Number(b.dataset.go)); return draw(); }
    if (b.dataset.send !== undefined) {
      keepText(); b.disabled = true;
      try { const x = await fetch('/api/program-feedback/answer', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ r, k, d, answer: A }) }), j = await x.json(); if (!x.ok) throw new Error(j.error);
        step = themes().length + 1; draw(); } catch (err) { b.disabled = false; notify(err.message || 'Nu s-a trimis. Mai încearcă o dată.'); }
    }
  });
  document.addEventListener('input', e => { if (e.target.matches('[data-why]')) { const p = $('.foot .primary'), id = e.target.dataset.why; if (p && !A.notes[id]) p.textContent = e.target.value.trim() ? 'Înainte' : 'Sari peste'; } });
  draw();
}

// ───────────────────────────── the leaders ─────────────────────────────
async function leaderPage() {
  const { connect } = await import('/client.js');
  const hub = connect(() => {}, m => { if (m.type === 'feedbackChanged') load(); });
  const api = (url, body) => fetch(url, { method: body ? 'POST' : 'GET', headers: { 'x-pin': hub.pin(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
    .then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Nu a mers'); return j; });
  let D = null;
  const linkOf = r => (D.base || location.origin) + '/feedback.html?r=' + encodeURIComponent(r.id) + '&k=' + encodeURIComponent(r.key);
  const lines = (l, made = null) => l.length ? '<ul class="lines">' + l.map(t => '<li>' + esc(t) + (made ? '<button class="mk" data-task="' + esc(t) + '"' + (made.includes(t.slice(0, 300)) ? ' disabled' : '') + '>' + (made.includes(t.slice(0, 300)) ? 'Sarcină făcută' : 'Fă o sarcină') + '</button>' : '') + '</li>').join('') + '</ul>' : '<p class="muted">Nimic scris.</p>';
  function round(r) {
    const N = r.numbers, nums = N ? '<p class="nums">Din Reverb: ' + [some(N.moments, 'un moment', 'momente'), N.songs && some(N.songs, 'o cântare', 'cântări'), N.minutes && N.minutes + ' min planificate', N.team && 'echipa: ' + some(N.team, 'un om', 'oameni') + ', ' + N.confirmed + ' confirmați'].filter(Boolean).join(' · ') + '</p>' : '';
    const head = '<div class="row"><div><h2>' + esc(r.title) + '</h2><small>' + esc(fmt(r.date)) + '</small></div><span class="gap"></span><span class="state ' + (r.open ? '' : 'off') + '">' + (r.open ? 'Deschis până la ' + esc(fmt(r.until)) : 'Închis') + '</span></div>' +
      '<p style="margin-top:12px"><b>' + (r.count ? some(r.count, 'A răspuns un om', 'răspunsuri') : 'Încă niciun răspuns') + '</b></p>' + nums +
      (r.open ? '<div class="link"><input readonly aria-label="Linkul de feedback" value="' + esc(linkOf(r)) + '"><button data-copy="' + esc(linkOf(r)) + '">Copiază linkul</button></div><small>Linkul merge de pe telefoanele legate la rețeaua bisericii. Trimite-l echipei sau deschide-l aici: <a href="' + esc(linkOf(r).replace(D.base || location.origin, '')) + '">răspunde de pe acest calculator</a>.</small>' : '');
    const body = !r.enough ? '<div class="wait">Rezultatul apare de la ' + r.min + ' răspunsuri în sus, ca nimeni să nu poată fi ghicit.</div>'
      : '<div style="margin-top:18px">' + r.themes.map(t => '<div class="theme ' + (r.lowest.includes(t.id) ? 'low' : '') + '"><div class="head"><div><b>' + esc(t.name) + '</b>' + (r.lowest.includes(t.id) ? '<span class="tag">de lucrat</span>' : '') + '<small>' + esc(t.q) + '</small></div><div class="meter"><i style="width:' + (t.avg ? t.avg * 20 : 0) + '%"></i></div><div class="avg">' + (t.avg != null ? String(t.avg).replace('.', ',') : '–') + '</div></div>' +
          (t.avg == null && t.n ? '<small>Prea puține note la această temă (' + t.n + ').</small>' : '') + (t.why.length ? lines(t.why) : '') + '</div>').join('') + '</div>' +
        '<div class="three">' + OPEN.map(([k, q]) => '<div><h3>' + esc(q) + '</h3>' + lines(r[k], k === 'change' ? r.tasks : null) + '</div>').join('') + '</div>';
    return '<section class="card" data-id="' + r.id + '">' + head + body + '<div class="acts row">' + (r.open ? '<button data-op="close">Închide acum</button>' : '<button data-op="reopen">Redeschide 7 zile</button>') + (r.enough ? '<button data-print>Tipărește</button>' : '') + '<span class="gap"></span><button class="danger quiet" data-op="remove">Șterge</button></div></section>';
  }
  function draw() {
    const back = '<button class="quiet back" data-back>‹ Înapoi la Planificare</button>';
    if (!D.on && !D.rounds.length) { $('#body').innerHTML = '<div class="lead">' + back + '<h1>Feedback după program</h1><div class="card"><p>Funcția e oprită. O pornești din Planificare → „Cum lucrăm noi” → Funcții noi.</p><p class="muted">Echipa răspunde fără nume la opt teme, iar liderii văd rezultatul adunat. Răspunsurile rămân pe acest calculator.</p></div></div>'; return; }
    $('#body').innerHTML = '<div class="lead">' + back + '<h1>Feedback după program</h1><p class="muted">Echipa răspunde fără nume, în două minute. Răspunsurile rămân pe acest calculator.</p>' +
      (D.on ? '<section class="card ask"><h3 style="margin-bottom:10px">Cere feedback pentru un program care a trecut</h3>' + (D.services.length ? '<div class="row"><select id="svc" aria-label="Programul">' + D.services.map(s => '<option value="' + esc(s.id) + '">' + esc(s.title) + ' · ' + esc(fmt(s.date)) + '</option>').join('') + '</select><select id="days" class="days" aria-label="Cât stă deschis"><option value="3">3 zile</option><option value="7" selected>7 zile</option><option value="14">14 zile</option></select><button class="primary" data-open>Cere feedback</button></div>' : '<p class="muted">Niciun program trecut fără feedback deschis.</p>') + '</section>' : '') +
      D.rounds.map(round).join('') + '</div>';
  }
  async function load() { try { D = await api('/api/program-feedback'); draw(); } catch (e) { $('#body').innerHTML = '<div class="lead"><h1>Feedback după program</h1><div class="card"><p>' + esc(e.message) + '</p><p class="muted">Intră în Planificare cu PIN-ul de lider, apoi deschide din nou pagina aceasta.</p><button data-back>Înapoi la Planificare</button></div></div>'; } }
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.dataset.back !== undefined) return void (location.href = '/planning.html');
      if (b.dataset.print !== undefined) return window.print();
      if (b.dataset.copy) { await navigator.clipboard.writeText(b.dataset.copy); return notify('Link copiat'); }
      if (b.dataset.open !== undefined) { D = await api('/api/program-feedback', { op: 'open', service: $('#svc').value, days: Number($('#days').value) }); draw(); return notify('Feedback deschis. Trimite linkul echipei.'); }
      if (b.dataset.task) { D = await api('/api/program-feedback', { op: 'task', id: b.closest('[data-id]').dataset.id, text: b.dataset.task }); draw(); return notify('Sarcină adăugată în Planificare'); }
      const id = b.closest('[data-id]')?.dataset.id, op = b.dataset.op; if (!op || !id) return;
      if (op === 'remove' && !confirm('Ștergi această rundă de feedback? Răspunsurile merg în coș, pe acest calculator.')) return;
      D = await api('/api/program-feedback', { op, id }); draw();
    } catch (err) { notify(err.message || 'Nu a mers'); }
  });
  load();
}

if (Q.get('r') && Q.get('k')) answerPage(); else leaderPage();
