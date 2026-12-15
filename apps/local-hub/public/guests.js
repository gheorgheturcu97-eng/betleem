// 💌 Evenimente și invitați: the whole path of a person around one event (a service of the plan):
// choose people → invitation → answers → who came → what the numbers say → keeping in touch afterwards.
// Leaders only. The data comes from /api/contacts (contacte.json on this computer + the team members of the plan).
// Every number on this page is counted from the records; a step the channel cannot confirm (delivered, read) is not shown as a number.
import { STATUS, SENT, ANSWERED, FOLLOW, CATEGORIES, CAT_LABEL, TEMPLATES, blocked, stats, attendance, followUps, fillTemplate, toCsv, fold, initials } from '/guests-core.js';

export function mountGuests({ root, esc, toast, dialog, wa, pin, plan, churchName }) {
  if (!document.getElementById('evCss')) { const l = document.createElement('link'); l.id = 'evCss'; l.rel = 'stylesheet'; l.href = '/guests.css'; document.head.appendChild(l); }
  let G = null, loading = false, tab = 'overview', eid = '', msgKind = 'invitatie';
  const F = { q: '', status: new Set(), cat: '', sort: 'status', pq: '', pcat: new Set(), pgroup: '', pwhen: '', dq: '' };   // filters of the tabs
  const picked = new Set(), prePicked = new Set();
  const $ = id => document.getElementById(id);
  const ic = n => `<i data-ic="${n}"></i>`;

  // ---------- data
  const api = async o => { const r = await fetch('/api/contacts', { method: o ? 'POST' : 'GET', headers: { 'x-pin': pin(), 'content-type': 'application/json' }, body: o ? JSON.stringify(o) : undefined });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Nu am putut salva'); return j; };
  const op = async (o, quiet) => { try { G = await api(o); if (!quiet) draw(); return true; } catch (e) { toast(e.message); return false; } };
  const events = () => (plan()?.services || []).filter(s => !s.archived).sort((a, b) => a.date.localeCompare(b.date));
  const ev = () => events().find(s => s.id === eid);
  const recs = (id = eid) => G.ev[id] || {};
  const evInfo = () => { const s = ev() || {}, m = G.meta[eid] || {}; return { title: s.title || '', date: s.date, place: m.place || churchName(), link: m.link || '' }; };
  const evTime = (id = eid) => { const s = events().find(x => x.id === id); return s ? +new Date(s.date) : 0; };
  const shown = (p, r) => !r ? '' : r.status === 'pending' ? (blocked(p) ? 'pending' : 'ready') : r.status;
  const chip = (st, extra = '') => st ? `<span class="ev-chip ${STATUS[st].tone}">${esc(STATUS[st].label)}${extra}</span>` : '<span class="ev-chip mute">Nu e pe listă</span>';
  const av = p => `<span class="ev-av ${p.member ? 'm' : ''}">${esc(initials(p.name))}</span>`;
  const dt = (t, time) => !t ? '' : new Date(t).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' }) + (time ? ', ' + new Date(t).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' }) : '');
  const hm = t => t ? new Date(t).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' }) : '';
  const pc = (a, b) => b ? Math.round(a / b * 100) : 0;
  const catName = c => ({ membru: 'Membru', vizitator: 'Vizitator', 'tânăr': 'Tânăr', familie: 'Familie' })[c] || c;
  const templates = () => [...TEMPLATES, ...(G.templates || [])];
  const msgText = () => msgKind === 'invitatie' ? (G.meta[eid]?.text || TEMPLATES[0].text) : (templates().find(t => t.id === msgKind)?.text || TEMPLATES[0].text);
  const ago = t => { const m = Math.round((Date.now() - new Date(t)) / 60000); return m < 1 ? 'acum' : m < 60 ? `acum ${m} min` : m < 1440 ? `acum ${Math.round(m / 60)} h` : dt(t); };

  // ---------- frame
  const TABS = [['overview', 'Prezentare', 'layout-dashboard'], ['prepare', 'Pregătire', 'users'], ['track', 'Urmărire', 'list-checks'], ['day', 'Ziua evenimentului', 'check'], ['analysis', 'Analiză', 'bar-chart-3'], ['follow', 'După eveniment', 'heart-handshake']];
  function frame() {
    root.innerHTML = `<div class="ev"><section class="glass ev-head"><h2>Evenimente și invitați</h2><select id="evSel" title="Evenimentul (din Servicii)"></select>
      <div class="ev-tabs" id="evTabs">${TABS.map(([k, l]) => `<button data-t="${k}">${l}<span class="n" hidden></span></button>`).join('')}</div></section>
      <div class="ev-body" id="evBody"></div></div>`;
    $('evSel').onchange = e => { eid = e.target.value; picked.clear(); prePicked.clear(); draw(); };
    root.querySelectorAll('#evTabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; $('evBody').scrollTop = 0; draw(); });
  }
  function render() {
    if (!root.querySelector('.ev')) frame();
    if (!G) { if (!loading) { loading = true; api().then(j => { G = j; draw(); }).catch(e => { $('evBody').innerHTML = `<section class="glass ev-card"><p class="ev-empty">${esc(e.message)}</p></section>`; }).finally(() => loading = false); } return; }
    draw();
  }
  function draw() {
    const evs = events(), now = Date.now();
    if (!evs.some(s => s.id === eid)) eid = (evs.find(s => +new Date(s.date) > now - 6 * 3600e3) || evs[evs.length - 1])?.id || '';
    $('evSel').innerHTML = evs.map(s => `<option value="${esc(s.id)}" ${s.id === eid ? 'selected' : ''}>${esc(dt(s.date))} · ${esc(s.title)}</option>`).join('') || '<option value="">Niciun eveniment: adaugă unul în Servicii</option>';
    root.querySelectorAll('#evTabs button').forEach(b => b.classList.toggle('sel', b.dataset.t === tab));
    const fu = eid ? followUps(G.people, recs(), G.ev, evTime()).filter(x => !['done', 'contacted'].includes(x.r.fu?.status)).length : 0;
    const badge = root.querySelector('#evTabs [data-t=follow] .n'); badge.hidden = !fu; badge.textContent = fu;
    const body = $('evBody'), keep = document.activeElement?.id, pos = document.activeElement?.selectionStart, sc = body.scrollTop;
    if (!eid) { body.innerHTML = `<section class="glass ev-card"><p class="ev-empty">Încă nu ai niciun eveniment. Adaugă-l în „Servicii”, apoi revino aici ca să inviți oamenii.</p></section>`; return; }
    ({ overview: drawOverview, prepare: drawPrepare, track: drawTrack, day: drawDay, analysis: drawAnalysis, follow: drawFollow })[tab](body);
    body.scrollTop = sc;
    if (keep && $(keep)) { $(keep).focus(); try { $(keep).setSelectionRange(pos, pos); } catch {} }
  }

  // ---------- small charts (inline SVG, drawn from the numbers given; nothing decorative)
  function spark(vals, color) {
    if (vals.filter(v => v > 0).length < 2) return '';
    const max = Math.max(...vals), w = 64, h = 26, pts = vals.map((v, i) => [(i / (vals.length - 1)) * w, h - 2 - (v / max) * (h - 5)]);
    return `<svg class="sp" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }
  /** How many records reached one of `sts` on each of the last `n` days (from the kept history). */
  function perDay(rs, sts, n = 14) {
    const days = Array(n).fill(0), start = new Date(); start.setHours(0, 0, 0, 0);
    for (const r of Object.values(rs)) { const h = (r.hist || []).find(x => sts.includes(x.s)); if (!h) continue; const d = Math.floor((start - new Date(new Date(h.at).setHours(0, 0, 0, 0))) / 864e5); if (d >= 0 && d < n) days[n - 1 - d]++; }
    return days;
  }
  function funnelHtml(s) {
    const steps = [['Baza de date', s.db, '', 'Toți oamenii: echipele și invitații'], ['Eligibili', s.eligible, 'eligible', 'Au acord, telefon bun și nu au cerut să nu fie invitați'], ['Selectați', s.selected, 'selected', 'Puși pe lista acestui eveniment'],
      ['Trimise', s.sent, 'sent', 'Un lider a confirmat că a apăsat Trimite'], ['Au răspuns', s.answered, 'answered', 'Au scris înapoi, orice răspuns'], ['Au confirmat', s.yes, 'yes', 'Au spus că vin'], ['Au venit', s.invitedCame, 'came', 'Dintre cei invitați, bifați la eveniment']];
    const top = Math.max(1, s.db);
    return `<div class="ev-funnel">${steps.map(([l, n, key, hint], k) => { const prev = k ? steps[k - 1][1] : n, lost = prev - n;
      return (k ? `<div class="ev-fgap"><i>${prev ? `${pc(n, prev)}% trec mai departe${lost > 0 ? ` · <b class="loss">${lost} se opresc aici</b>` : ''}` : ''}</i></div>` : '')
        + `<div class="ev-fstep ${k === steps.length - 1 ? 'last' : ''}" data-fun="${key}" title="${esc(hint)}"><span class="fl">${l}</span><div class="ft"><div class="fb" style="width:${Math.max(n ? 7 : 0, n / top * 100).toFixed(1)}%">${n || ''}</div></div><span class="fv">${n ? pc(n, top) + '% din bază' : '0'}</span></div>`; }).join('')}</div>
      <p class="ev-note">„Livrat” și „citit” nu apar aici: WhatsApp deschis din Reverb nu ne confirmă aceste lucruri, deci nu le numărăm.${s.walkins ? ` Veniți fără să fie pe listă: ${s.walkins}.` : ''}</p>`;
  }
  const bindFunnel = body => body.querySelectorAll('[data-fun]').forEach(b => b.onclick = () => { const k = b.dataset.fun; if (!k) return;
    if (k === 'eligible') { tab = 'prepare'; return draw(); }
    F.status = new Set(k === 'sent' ? SENT : k === 'answered' ? ANSWERED : k === 'yes' ? ['yes'] : []); F.cameOnly = k === 'came'; tab = 'track'; $('evBody').scrollTop = 0; draw(); });

  // ---------- A. Prezentare
  function drawOverview(body) {
    const rs = recs(), s = stats(G.people, rs, evTime()), sentDays = perDay(rs, SENT), ansDays = perDay(rs, ANSWERED);
    const kpi = (l, v, d, o = {}) => `<div class="ev-kpi ${o.cls || ''}" title="${esc(o.hint || '')}">${o.spark || ''}<div class="l">${l}</div><div class="v">${v}</div><div class="d">${d}</div></div>`;
    const feed = Object.entries(rs).flatMap(([pid, r]) => [...(r.hist || []).filter(h => h.s !== 'pending' && h.s !== 'uninvited').map(h => ({ pid, at: h.at, t: STATUS[h.s]?.label || h.s })), ...(r.att ? [{ pid, at: r.att.at, t: 'A venit', good: 1 }] : [])])
      .sort((a, b) => b.at.localeCompare(a.at)).slice(0, 9);
    const left = Math.ceil((evTime() - Date.now()) / 864e5);
    body.innerHTML = `<section class="glass ev-card"><h3>${esc(ev().title)} · ${esc(dt(ev().date, true))}</h3><p class="sub">${left > 1 ? `Mai sunt ${left} zile.` : left === 1 ? 'E mâine.' : left === 0 ? 'E azi.' : 'A trecut.'} Cifrele se schimbă pe măsură ce notați ce se întâmplă.</p>
      <div class="ev-kpis">
        ${kpi('În baza de date', s.db, `<b>${G.people.filter(p => p.member).length}</b> din echipe · <b>${G.people.filter(p => !p.member).length}</b> invitați`)}
        ${kpi('Eligibili pentru invitație', s.eligible, `<b>${pc(s.eligible, s.db)}%</b> din bază`, { hint: 'Au acord, telefon bun și nu au cerut să nu fie invitați' })}
        ${kpi('Pe lista evenimentului', s.selected, `<b>${pc(s.selected, s.eligible)}%</b> din eligibili`)}
        ${kpi('Pregătite, netrimise', s.ready + s.app, s.app ? `<b>${s.app}</b> deschise în WhatsApp, neconfirmate` : 'așteaptă să fie trimise')}
        ${kpi('Trimise', s.sent, `<b>${pc(s.sent, s.selected)}%</b> din listă`, { spark: spark(sentDays, 'var(--ev-blue)') })}
        ${kpi('Livrate · Citite', 'nu se pot măsura', 'WhatsApp nu ne confirmă', { cls: 'na', hint: 'Afișăm doar ce canalul poate confirma. Vor apărea când invitația va avea pagina ei cu link.' })}
        ${kpi('Răspunsuri primite', s.answered, `<b>${pc(s.answered, s.sent)}%</b> din trimise`, { spark: spark(ansDays, 'var(--ev-blue)') })}
        ${kpi('Au confirmat', s.yes, `<b>${pc(s.yes, s.sent)}%</b> din trimise · ${s.no} au refuzat`)}
        ${kpi('Prezenți', s.came, `${s.party ? `<b>+${s.party}</b> însoțitori · ` : ''}${s.walkins ? `<b>${s.walkins}</b> neinvitați` : 'bifați la eveniment'}`)}
        ${kpi('Rata de participare', s.sent && (s.came || evTime() < Date.now()) ? pc(s.invitedCame, s.sent) + '%' : '–', !s.sent ? 'apare după primele invitații' : s.came || evTime() < Date.now() ? `<b>${s.invitedCame}</b> veniți din <b>${s.sent}</b> invitați` : 'se știe la eveniment', { cls: 'hero' })}
      </div></section>
      <div class="ev-grid2"><section class="glass ev-card"><h3>Traseul invitației</h3><p class="sub">Unde se opresc oamenii pe drum. Apasă pe un pas ca să vezi cine e acolo.</p>${funnelHtml(s)}</section>
      <section class="glass ev-card"><h3>Ce s-a întâmplat de curând</h3><p class="sub">Ultimele mișcări notate la acest eveniment.</p>
        <div class="ev-tl">${feed.map(f => { const p = G.people.find(x => x.id === f.pid); return `<div><i style="${f.good ? 'background:var(--ev-good)' : ''}"></i><span><b>${esc(p?.name || 'cineva șters')}</b> · ${esc(f.t)}</span><time>${esc(ago(f.at))}</time></div>`; }).join('') || '<p class="ev-empty">Încă nimic. Începe din „Pregătire”: alege oamenii și trimite invitațiile.</p>'}</div></section></div>`;
    bindFunnel(body);
  }

  // ---------- B. Pregătire: who gets invited, and the message
  function audience() {
    const times = attendance(G.ev), past = events().filter(s => +new Date(s.date) < Date.now()).slice(-2).map(s => s.id), q = fold(F.pq);
    return G.people.filter(p => (!q || fold(p.name + ' ' + (p.source || '') + ' ' + (p.groups || []).join(' ')).includes(q)) && (!F.pcat.size || F.pcat.has(p.category)) && (!F.pgroup || (p.groups || []).includes(F.pgroup))
      && (F.pwhen === 'came' ? times[p.id] > 0 : F.pwhen === 'long' ? times[p.id] > 0 && !past.some(id => G.ev[id]?.[p.id]?.att) : F.pwhen === 'never' ? !times[p.id] : true))
      .sort((a, b) => a.name.localeCompare(b.name, 'ro'));
  }
  function drawPrepare(body) {
    const rs = recs(), list = audience(), groups = [...new Set(G.people.flatMap(p => p.groups || []))].sort(), E = evInfo();
    const prob = { 'Fără telefon': 0, 'Telefon greșit': 0, 'Fără acord': 0, 'Nu dorește invitații': 0 }; for (const p of G.people) { const b = blocked(p); if (b) prob[b]++; }
    const can = list.filter(p => !rs[p.id] && !p.optOut && p.consent), sel = [...prePicked].filter(id => can.some(p => p.id === id));
    const sample = G.people.find(p => rs[p.id] && !blocked(p)) || G.people.find(p => !blocked(p)) || { name: 'Maria' };
    body.innerHTML = `<div class="ev-grid2"><section class="glass ev-card"><h3>Pe cine invităm</h3><p class="sub">${Object.keys(rs).filter(id => rs[id].status !== 'uninvited').length} sunt deja pe lista acestui eveniment. Nimeni nu poate fi pus de două ori.</p>
      <div class="ev-tools"><input class="q" id="evPq" placeholder="Caută după nume, sursă sau grup…" value="${esc(F.pq)}"><button id="evImport">${ic('upload')} Adu o listă</button><button id="evAdd" class="acc">＋ Om</button></div>
      <div class="ev-filters" style="margin-bottom:8px">${CATEGORIES.map(c => `<button class="ev-chip ${F.pcat.has(c) ? 'on' : ''}" data-pcat="${c}">${CAT_LABEL[c]} · ${G.people.filter(p => p.category === c).length}</button>`).join('')}
        ${groups.length ? `<select id="evPg"><option value="">Orice grup</option>${groups.map(g => `<option ${g === F.pgroup ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>` : ''}
        <select id="evPw"><option value="">Oricând au venit</option><option value="came" ${F.pwhen === 'came' ? 'selected' : ''}>Au mai venit la evenimente</option><option value="long" ${F.pwhen === 'long' ? 'selected' : ''}>N-au mai venit de mult</option><option value="never" ${F.pwhen === 'never' ? 'selected' : ''}>N-au venit niciodată</option></select></div>
      <div class="ev-bulk"><label style="display:flex;gap:8px;align-items:center;margin:0"><input type="checkbox" id="evPall" ${can.length && sel.length === can.length ? 'checked' : ''}> Toți cei afișați care pot fi invitați (${can.length})</label><span class="grow"></span>
        <button id="evPadd" class="acc" ${sel.length ? '' : 'disabled'}>Pune pe listă ${sel.length || ''}</button></div>
      <div class="ev-list" style="max-height:52vh;overflow:auto">${list.map(p => { const r = rs[p.id], b = blocked(p), no = p.optOut || !p.consent;
        return `<label class="ev-row" data-p="${esc(p.id)}"><input type="checkbox" data-pp ${r && r.status !== 'uninvited' ? 'checked disabled' : no ? 'disabled' : prePicked.has(p.id) ? 'checked' : ''}>${av(p)}
          <span class="g"><b>${esc(p.name)}</b><small>${esc([p.phone, catName(p.category), ...(p.groups || []), p.source].filter(Boolean).join(' · '))}</small></span>
          ${b ? `<span class="ev-chip ${no ? 'bad' : 'wait'}">${esc(b)}</span>` : ''}${r && r.status !== 'uninvited' ? '<span class="ev-chip good">Pe listă</span>' : ''}<button type="button" class="icon ghost" data-prof title="Profil">${ic('pencil')}</button></label>`; }).join('') || '<p class="ev-empty">Nimeni nu se potrivește. Schimbă filtrele sau adu o listă.</p>'}</div>
      <p class="ev-note">De verificat în baza de date: ${Object.entries(prob).map(([k, n]) => `${k.toLowerCase()} <b>${n}</b>`).join(' · ')}.${G.bin.length ? ` <a href="#" id="evBin">Coș (${G.bin.length})</a>` : ''}</p></section>
      <section class="glass ev-card ev-msg"><h3>Invitația</h3><p class="sub">În mesaj se pun singure: {nume} {eveniment} {data} {ora} {loc} {link}.</p>
        <div class="ev-tools"><select id="evTpl"><option value="">Pornește de la un șablon…</option>${templates().map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}</select><button id="evTplSave" title="Păstrează mesajul ca șablon, pentru alte evenimente">Salvează ca șablon</button></div>
        <textarea id="evText">${esc(G.meta[eid]?.text || TEMPLATES[0].text)}</textarea>
        <div class="ev-tools" style="margin-top:8px"><input class="q" id="evPlace" placeholder="Locul (apare la {loc})" value="${esc(G.meta[eid]?.place || '')}"><input class="q" id="evLink" placeholder="Link, dacă ai (https://…)" value="${esc(G.meta[eid]?.link || '')}"></div>
        <p class="sub" style="margin:12px 0 6px">Așa îl primește ${esc(String(sample.name).split(' ')[0])}:</p><div class="ev-preview" id="evPrev">${esc(fillTemplate(G.meta[eid]?.text || TEMPLATES[0].text, sample, E))}</div>
        <p class="ev-note">Trimiterea se face din „Urmărire”: apeși pe săgeată la fiecare om, se deschide WhatsApp cu mesajul scris și tu apeși Trimite. Reverb nu poate trimite singur și nu marchează nimic ca trimis până nu confirmi.</p></section></div>`;
    $('evPq').oninput = e => { F.pq = e.target.value; draw(); };
    body.querySelectorAll('[data-pcat]').forEach(b => b.onclick = () => { F.pcat.has(b.dataset.pcat) ? F.pcat.delete(b.dataset.pcat) : F.pcat.add(b.dataset.pcat); draw(); });
    if ($('evPg')) $('evPg').onchange = e => { F.pgroup = e.target.value; draw(); };
    $('evPw').onchange = e => { F.pwhen = e.target.value; draw(); };
    $('evPall').onchange = e => { for (const p of can) e.target.checked ? prePicked.add(p.id) : prePicked.delete(p.id); draw(); };
    body.querySelectorAll('[data-p]').forEach(row => { const p = G.people.find(x => x.id === row.dataset.p);
      row.querySelector('[data-pp]').onchange = e => { e.target.checked ? prePicked.add(p.id) : prePicked.delete(p.id); draw(); };
      row.querySelector('[data-prof]').onclick = e => { e.preventDefault(); profile(p); }; });
    $('evPadd').onclick = async () => { const n = sel.length; if (await op({ op: 'select', event: eid, ids: sel })) { prePicked.clear(); toast(`${n} oameni puși pe listă. Mergi la „Urmărire” ca să trimiți.`); draw(); } };
    $('evImport').onclick = importDialog; $('evAdd').onclick = () => editPerson();
    if ($('evBin')) $('evBin').onclick = e => { e.preventDefault(); binDialog(); };
    const saveMeta = () => op({ op: 'meta', event: eid, text: $('evText').value, place: $('evPlace').value, link: $('evLink').value }, true);
    const prev = () => { $('evPrev').textContent = fillTemplate($('evText').value, sample, { ...E, place: $('evPlace').value || churchName(), link: $('evLink').value }); };
    for (const id of ['evText', 'evPlace', 'evLink']) { $(id).oninput = prev; $(id).onchange = saveMeta; }
    $('evTpl').onchange = e => { const t = templates().find(x => x.id === e.target.value); if (t) { $('evText').value = t.text; prev(); saveMeta(); } };
    $('evTplSave').onclick = () => dialog('Salvează ca șablon', '<label>Numele șablonului</label><input id="evTn" placeholder="de ex. Concert de Crăciun">', () => op({ op: 'template', template: { name: $('evTn').value, text: $('evText').value } }).then(ok => { if (ok) toast('Șablon salvat.'); return ok; }));
  }

  // ---------- C. Urmărire: the table of this event
  function trackRows() {
    const rs = recs(), q = fold(F.q), past = evTime() < Date.now();
    const rows = G.people.filter(p => rs[p.id]).map(p => ({ p, r: rs[p.id], st: shown(p, rs[p.id]) }))
      .filter(x => (!q || fold(x.p.name + ' ' + x.p.phone + ' ' + (x.r.note || '') + ' ' + (x.r.owner || x.p.owner || '')).includes(q)) && (!F.status.size || F.status.has(x.st)) && (!F.cat || x.p.category === F.cat) && (!F.cameOnly || x.r.att));
    const last = x => x.r.att?.at || x.r.repliedAt || x.r.sentAt || x.r.hist?.[x.r.hist.length - 1]?.at || '';
    rows.sort(F.sort === 'name' ? (a, b) => a.p.name.localeCompare(b.p.name, 'ro') : F.sort === 'recent' ? (a, b) => last(b).localeCompare(last(a)) : (a, b) => STATUS[a.st].rank - STATUS[b.st].rank || a.p.name.localeCompare(b.p.name, 'ro'));
    return { rows, past };
  }
  function drawTrack(body) {
    const rs = recs(), { rows } = trackRows(), counts = {}; for (const p of G.people) { const st = shown(p, rs[p.id]); if (st) counts[st] = (counts[st] || 0) + 1; }
    const sel = rows.filter(x => picked.has(x.p.id));
    body.innerHTML = `<section class="glass ev-card"><h3>Urmărirea invitațiilor</h3><p class="sub">Fiecare om cu starea lui. Apasă pe un rând pentru profil și istoric.</p>
      <div class="ev-tools"><input class="q" id="evQ" placeholder="Caută după nume, telefon, observații…" value="${esc(F.q)}">
        <select id="evCat"><option value="">Toate categoriile</option>${CATEGORIES.map(c => `<option value="${c}" ${F.cat === c ? 'selected' : ''}>${CAT_LABEL[c]}</option>`).join('')}</select>
        <select id="evSort"><option value="status">Sortat după stare</option><option value="recent" ${F.sort === 'recent' ? 'selected' : ''}>După ultima mișcare</option><option value="name" ${F.sort === 'name' ? 'selected' : ''}>După nume</option></select>
        <select id="evKind" title="Ce mesaj se deschide în WhatsApp">${templates().map(t => `<option value="${esc(t.id)}" ${t.id === msgKind ? 'selected' : ''}>Mesaj: ${esc(t.name)}</option>`).join('')}</select>
        <button id="evCsv" title="Tabelul de pe ecran, pentru Excel">${ic('download')} Export</button></div>
      <div class="ev-filters" style="margin-bottom:10px">${Object.keys(STATUS).filter(k => counts[k]).map(k => `<button class="ev-chip ${F.status.has(k) ? 'on' : ''}" data-fs="${k}">${esc(STATUS[k].label)} · ${counts[k]}</button>`).join('')}
        ${F.cameOnly ? '<button class="ev-chip on" id="evCameOff">Doar cei veniți ✕</button>' : ''}${F.status.size ? '<button class="ev-chip" id="evFsOff">Șterge filtrele</button>' : ''}</div>
      ${sel.length ? `<div class="ev-bulk"><b>${sel.length} aleși</b><button data-bulk="sent">Marchează trimise</button><button data-bulk="noreply">Fără răspuns</button><button data-bulk="yes">Confirmați</button><button data-bulk="no">Refuzat</button><button data-bulk="group">Pune într-un grup…</button><button data-bulk="off" class="ghost">Scoate de pe listă</button></div>` : ''}
      <div class="ev-tablewrap"><table class="ev-table"><thead><tr><th><input type="checkbox" id="evAll" ${rows.length && sel.length === rows.length ? 'checked' : ''} title="Toți cei afișați"></th><th>Om</th><th>Categorie</th><th>Invitație</th><th>Trimisă</th><th>Ultimul răspuns</th><th>Vine</th><th>A venit</th><th>Răspunde de el</th><th>Observații</th><th></th></tr></thead>
        <tbody>${rows.map(({ p, r, st }) => { const b = blocked(p);
          return `<tr class="rw ${picked.has(p.id) ? 'pick' : ''}" data-r="${esc(p.id)}"><td><input type="checkbox" data-pk ${picked.has(p.id) ? 'checked' : ''}></td>
            <td><div class="who">${av(p)}<span><b>${esc(p.name)}</b><small>${esc(p.phone || 'fără telefon')}</small></span></div></td><td>${esc(catName(p.category))}</td>
            <td>${chip(st)}${st === 'pending' ? ` <small class="hint">${esc(b)}</small>` : ''}</td><td>${esc(dt(r.sentAt, true)) || '–'}</td><td>${esc(dt(r.repliedAt, true)) || '–'}</td>
            <td>${r.status === 'yes' ? '<span class="ev-chip good">Da</span>' : r.status === 'no' ? '<span class="ev-chip bad">Nu</span>' : '–'}</td><td>${r.att ? `<span class="ev-chip good">${esc(hm(r.att.at))}${r.att.party ? ' +' + r.att.party : ''}</span>` : '–'}</td>
            <td>${esc(r.owner || p.owner || '') || '–'}</td><td class="note" title="${esc(r.note || '')}">${esc(r.note || '')}</td>
            <td><div class="acts">${st === 'app' ? `<button data-sent class="acc" title="Am apăsat Trimite în WhatsApp">Am trimis</button>` : ''}
              <button class="icon ghost" data-wa ${b ? 'disabled' : ''} title="${b ? esc(b) + ': nu îi scriem' : 'Deschide WhatsApp cu mesajul scris'}">${ic('send')}</button>
              <select data-st title="Schimbă starea" style="width:auto;max-width:132px">${['pending', 'sent', 'noreply', 'replied', 'yes', 'no'].map(k => `<option value="${k}" ${r.status === k ? 'selected' : ''}>${esc(k === 'pending' ? 'Netrimisă' : STATUS[k].label)}</option>`).join('')}${r.status === 'app' ? '<option selected value="app">Deschisă în WhatsApp</option>' : ''}${r.status === 'uninvited' ? '<option selected value="uninvited">Neinvitat</option>' : ''}</select></div></td></tr>`; }).join('')}</tbody></table>
        ${rows.length ? '' : `<p class="ev-empty">${Object.keys(rs).length ? 'Nimeni nu se potrivește cu filtrele.' : 'Lista e goală. Alege oamenii în „Pregătire”.'}</p>`}</div></section>`;
    $('evQ').oninput = e => { F.q = e.target.value; draw(); }; $('evCat').onchange = e => { F.cat = e.target.value; draw(); }; $('evSort').onchange = e => { F.sort = e.target.value; draw(); };
    $('evKind').onchange = e => { msgKind = e.target.value; };
    body.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { F.status.has(b.dataset.fs) ? F.status.delete(b.dataset.fs) : F.status.add(b.dataset.fs); draw(); });
    if ($('evFsOff')) $('evFsOff').onclick = () => { F.status.clear(); draw(); }; if ($('evCameOff')) $('evCameOff').onclick = () => { F.cameOnly = false; draw(); };
    $('evAll').onchange = e => { for (const x of rows) e.target.checked ? picked.add(x.p.id) : picked.delete(x.p.id); draw(); };
    $('evCsv').onclick = () => { const csv = toCsv([['Nume', 'Telefon', 'Categorie', 'Invitație', 'Trimisă', 'Ultimul răspuns', 'A venit', 'Însoțitori', 'Răspunde de el', 'Observații'],
      ...rows.map(({ p, r, st }) => [p.name, p.phone, catName(p.category), STATUS[st].label, dt(r.sentAt, true), dt(r.repliedAt, true), r.att ? hm(r.att.at) : '', r.att?.party || '', r.owner || p.owner || '', r.note || ''])]);
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `invitati-${fold(ev().title).replace(/[^a-z0-9]+/g, '-')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
    body.querySelectorAll('[data-bulk]').forEach(b => b.onclick = () => { const ids = sel.map(x => x.p.id), k = b.dataset.bulk;
      if (k === 'off') return op({ op: 'select', event: eid, ids, on: false }).then(ok => ok && picked.clear());
      if (k === 'group') return dialog('Pune într-un grup', '<label>Numele grupului</label><input id="evGn" placeholder="de ex. Vecini, City Hope, Părinți">', () => op({ op: 'pref', ids, addGroup: $('evGn').value }));
      op({ op: 'status', event: eid, ids, status: k }); });
    body.querySelectorAll('[data-r]').forEach(tr => { const p = G.people.find(x => x.id === tr.dataset.r), r = rs[p.id];
      tr.onclick = e => { if (e.target.closest('button,select,input')) return; profile(p); };
      tr.querySelector('[data-pk]').onchange = e => { e.target.checked ? picked.add(p.id) : picked.delete(p.id); draw(); };
      tr.querySelector('[data-st]').onchange = e => op({ op: 'status', event: eid, ids: [p.id], status: e.target.value });
      tr.querySelector('[data-wa]').onclick = async () => { const text = fillTemplate(msgText(), p, evInfo()); if (!text) return toast('Scrie mesajul în „Pregătire”');
        wa(p.phone, text); if (r.status === 'pending' && msgKind === 'invitatie') await op({ op: 'status', event: eid, ids: [p.id], status: 'app' }); };
      const sb = tr.querySelector('[data-sent]'); if (sb) sb.onclick = () => op({ op: 'status', event: eid, ids: [p.id], status: 'sent' }); });
  }

  // ---------- D. Ziua evenimentului: fast check-in, for a phone at the door
  function drawDay(body) {
    const rs = recs(), s = stats(G.people, rs, evTime()), q = fold(F.dq);
    const list = G.people.filter(p => q ? fold(p.name + ' ' + p.phone).includes(q) : rs[p.id]).sort((a, b) => (rs[a.id]?.att ? 1 : 0) - (rs[b.id]?.att ? 1 : 0) || a.name.localeCompare(b.name, 'ro')).slice(0, 120);
    body.innerHTML = `<section class="glass ev-card ev-day"><div class="ev-kpis k4" style="margin-bottom:12px">
        <div class="ev-kpi hero"><div class="l">Prezenți</div><div class="v">${s.came}</div><div class="d">din ${s.yes} confirmați</div></div>
        <div class="ev-kpi"><div class="l">Cu însoțitori</div><div class="v">${s.came + s.party}</div><div class="d">oameni în total</div></div>
        <div class="ev-kpi"><div class="l">Vizitatori noi</div><div class="v">${s.fresh}</div><div class="d">prima dată la noi</div></div>
        <div class="ev-kpi"><div class="l">Neinvitați</div><div class="v">${s.walkins}</div><div class="d">au venit fără invitație</div></div></div>
      <div class="ev-tools"><input class="q big" id="evDq" placeholder="Caută numele celui care a sosit…" value="${esc(F.dq)}" autocomplete="off"><button id="evWalk" class="acc big">＋ Persoană nouă</button></div>
      <div class="ev-list">${list.map(p => { const r = rs[p.id], a = r?.att;
        return `<div class="ev-row ${a ? 'in' : ''}" data-d="${esc(p.id)}">${av(p)}<span class="g"><b>${esc(p.name)}</b><small>${esc([catName(p.category), r ? (r.status === 'yes' ? 'a confirmat' : r.status === 'uninvited' ? 'neinvitat' : STATUS[shown(p, r)].label.toLowerCase()) : 'nu e pe listă', a ? 'sosit la ' + hm(a.at) : ''].filter(Boolean).join(' · '))}</small></span>
          ${a ? `<span class="ev-step" title="Câți au venit împreună cu el"><button data-pm="-1">−</button><span>+${a.party || 0}</span><button data-pm="1">＋</button></span>` : ''}
          <button class="ev-came ${a ? 'on' : ''}" data-came>${a ? '✓ A venit' : 'A venit'}</button></div>`; }).join('')
        || `<p class="ev-empty">${q ? 'Nu găsesc pe nimeni cu acest nume. Apasă „＋ Persoană nouă”.' : 'Nimeni pe listă încă. Caută un nume sau adaugă o persoană nouă.'}</p>`}</div></section>`;
    $('evDq').oninput = e => { F.dq = e.target.value; draw(); };
    body.querySelectorAll('[data-d]').forEach(row => { const pid = row.dataset.d, a = rs[pid]?.att;
      row.querySelector('[data-came]').onclick = () => op({ op: 'attend', event: eid, ids: [pid], on: !a });
      row.querySelectorAll('[data-pm]').forEach(b => b.onclick = () => op({ op: 'attend', event: eid, ids: [pid], party: Math.max(0, (a.party || 0) + Number(b.dataset.pm)) })); });
    $('evWalk').onclick = () => dialog('Persoană nouă la eveniment', `<label>Nume</label><input id="evWn" value="${esc(F.dq)}"><label>Telefon (dacă îl dă)</label><input id="evWp" placeholder="07…" inputmode="tel">
      <label>Câți au venit împreună cu el</label><input id="evWc" type="number" min="0" max="30" value="0">
      <label style="display:flex;gap:8px;align-items:center;margin-top:14px"><input type="checkbox" id="evWo" style="width:auto"> E de acord să îi scriem</label>`,
      () => op({ op: 'walkin', event: eid, name: $('evWn').value, phone: $('evWp').value, party: $('evWc').value, consent: $('evWo').checked, source: ev().title }).then(ok => { if (ok) { F.dq = ''; draw(); } return ok; }), 'A venit');
  }

  // ---------- E. Analiză
  function bars(items, { h = 170, colors = ['var(--ev-blue)', 'var(--ev-good)'], names = [] } = {}) {      // grouped vertical bars: items = [{ label, v: [a, b] }]
    const max = Math.max(1, ...items.flatMap(i => i.v)), W = 520, pad = 26, bw = (W - pad) / items.length, k = items[0]?.v.length || 1, w = Math.min(34, (bw - 14) / k);
    return `<svg class="ev-chart" viewBox="0 0 ${W} ${h + 34}" width="100%" role="img"><line class="ax" x1="${pad}" x2="${W}" y1="${h}" y2="${h}"/>
      ${items.map((it, i) => { const x0 = pad + i * bw + (bw - w * k - 4 * (k - 1)) / 2;
        return `<g class="b">${it.v.map((v, j) => { const bh = v / max * (h - 22); return `<rect x="${(x0 + j * (w + 4)).toFixed(1)}" y="${(h - bh).toFixed(1)}" width="${w.toFixed(1)}" height="${bh.toFixed(1)}" rx="5" fill="${colors[j]}"><title>${esc(it.label)}: ${esc(names[j] || '')} ${v}</title></rect>
          <text x="${(x0 + j * (w + 4) + w / 2).toFixed(1)}" y="${(h - bh - 5).toFixed(1)}" text-anchor="middle" font-weight="700">${v}</text>`; }).join('')}
          <text x="${(pad + i * bw + bw / 2).toFixed(1)}" y="${h + 16}" text-anchor="middle" opacity=".7">${esc(it.label.length > 16 ? it.label.slice(0, 15) + '…' : it.label)}</text>${it.sub ? `<text x="${(pad + i * bw + bw / 2).toFixed(1)}" y="${h + 29}" text-anchor="middle" opacity=".45">${esc(it.sub)}</text>` : ''}</g>`; }).join('')}</svg>
      ${names.length > 1 ? `<div class="ev-legend">${names.map((n, j) => `<span><i style="background:${colors[j]}"></i>${esc(n)}</span>`).join('')}</div>` : ''}`;
  }
  function line(points, { h = 170 } = {}) {                 // points = [{ label, v }], cumulative
    const max = Math.max(1, ...points.map(p => p.v)), W = 520, pad = 26, x = i => pad + i * (W - pad - 12) / Math.max(1, points.length - 1), y = v => h - v / max * (h - 22);
    return `<svg class="ev-chart" viewBox="0 0 ${W} ${h + 22}" width="100%" role="img"><line class="ax" x1="${pad}" x2="${W}" y1="${h}" y2="${h}"/>
      <polygon points="${pad},${h} ${points.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')} ${x(points.length - 1).toFixed(1)},${h}" fill="var(--ev-blue)" opacity=".13"/>
      <polyline points="${points.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--ev-blue)" stroke-width="2.5" stroke-linejoin="round"/>
      ${points.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="4" fill="var(--ev-blue)"><title>${esc(p.label)}: ${p.v} răspunsuri</title></circle>${i === 0 || i === points.length - 1 ? `<text x="${x(i).toFixed(1)}" y="${h + 16}" text-anchor="${i ? 'end' : 'start'}" opacity=".7">${esc(p.label)}</text>` : ''}`).join('')}
      <text x="${x(points.length - 1).toFixed(1)}" y="${(y(points[points.length - 1].v) - 9).toFixed(1)}" text-anchor="end" font-weight="700">${points[points.length - 1].v}</text></svg>`;
  }
  function drawAnalysis(body) {
    const rs = recs(), s = stats(G.people, rs, evTime()), times = attendance(G.ev);
    const evs = events().filter(e => Object.keys(G.ev[e.id] || {}).length).slice(-6).map(e => ({ e, s: stats(G.people, G.ev[e.id], +new Date(e.date)) }));
    const firstAns = Object.values(rs).map(r => (r.hist || []).find(h => ANSWERED.includes(h.s))?.at).filter(Boolean).map(t => t.slice(0, 10)).sort();
    const days = [...new Set(firstAns)], cum = days.map((d, i) => ({ label: dt(d), v: firstAns.filter(x => x <= d).length }));
    const cats = CATEGORIES.map(c => { const ppl = G.people.filter(p => p.category === c); return { label: CAT_LABEL[c], v: [ppl.filter(p => SENT.includes(rs[p.id]?.status)).length, ppl.filter(p => rs[p.id]?.att).length] }; }).filter(c => c.v[0] || c.v[1]);
    const dist = [['Niciodată', p => !times[p.id]], ['O dată', p => times[p.id] === 1], ['De 2 ori', p => times[p.id] === 2], ['De 3+ ori', p => times[p.id] >= 3]].map(([label, f]) => ({ label, v: [G.people.filter(f).length] }));
    const prev = evs.length > 1 && evs[evs.length - 1].e.id === eid ? evs[evs.length - 2].s : evs.filter(x => x.e.id !== eid && +new Date(x.e.date) < evTime()).pop()?.s;
    const cmp = (now, was) => prev ? (now === was ? 'la fel ca data trecută' : `${now > was ? '▲' : '▼'} ${Math.abs(now - was)} față de data trecută`) : 'primul eveniment măsurat';
    const k = (l, v, d, cls = '') => `<div class="ev-kpi ${cls}"><div class="l">${l}</div><div class="v">${v}</div><div class="d">${d}</div></div>`;
    const none = t => `<p class="ev-empty">${t}</p>`;
    body.innerHTML = `<section class="glass ev-card"><h3>Rezultatele evenimentului</h3><p class="sub">${esc(ev().title)} · ${esc(dt(ev().date, true))}</p><div class="ev-kpis k4">
        ${k('Invitați', s.selected, cmp(s.selected, prev?.selected))}${k('Invitații trimise', s.sent, `${pc(s.sent, s.selected)}% din listă`)}${k('Au confirmat', s.yes, `${pc(s.yes, s.sent)}% din trimise`)}${k('Au venit', s.came, (s.walkins ? `${s.walkins} fără invitație · ` : '') + cmp(s.came, prev?.came), 'hero')}
        ${k('Au confirmat, dar n-au venit', s.noShow, evTime() > Date.now() ? 'se știe după eveniment' : `${pc(s.noShow, s.yes)}% din confirmați`)}${k('Vizitatori noi', s.fresh, 'prima dată la noi')}
        ${k('Rata de conversie', s.sent ? pc(s.yes, s.sent) + '%' : '–', 'confirmați din invitațiile trimise')}${k('Rata de participare', s.sent ? pc(s.invitedCame, s.sent) + '%' : '–', 'veniți din invitațiile trimise')}</div></section>
      <div class="ev-grid2"><section class="glass ev-card"><h3>Traseul invitației</h3><p class="sub">Câți trec de la un pas la altul.</p>${funnelHtml(s)}</section>
        <section class="glass ev-card"><h3>Răspunsurile în timp</h3><p class="sub">Câte răspunsuri s-au strâns, zi după zi.</p>${cum.length > 1 ? line(cum) : none('Apare după ce vin răspunsuri în cel puțin două zile diferite.')}</section></div>
      <div class="ev-grid3"><section class="glass ev-card"><h3>Invitați și veniți, pe evenimente</h3><p class="sub">Ultimele evenimente cu invitații.</p>${evs.length ? bars(evs.map(x => ({ label: x.e.title, sub: dt(x.e.date), v: [x.s.sent, x.s.came] })), { names: ['Invitații trimise', 'Au venit'] }) : none('Încă nu e niciun eveniment cu invitații.')}</section>
        <section class="glass ev-card"><h3>Pe categorii</h3><p class="sub">Cine a fost invitat și cine a venit.</p>${cats.length ? bars(cats, { names: ['Invitații trimise', 'Au venit'] }) : none('Apare după primele invitații trimise.')}</section>
        <section class="glass ev-card"><h3>De câte ori au venit oamenii</h3><p class="sub">Toată baza de date, la toate evenimentele.</p>${Object.keys(times).length ? bars(dist, { colors: ['var(--ev-blue)'] }) : none('Apare după primul eveniment cu prezență notată.')}</section></div>
      <section class="glass ev-card"><h3>Comparație între evenimente</h3><p class="sub">Aceleași cifre, pentru fiecare eveniment cu invitații.</p>${evs.length ? `<div class="ev-tablewrap"><table class="ev-table" style="min-width:620px"><thead><tr><th>Eveniment</th><th>Pe listă</th><th>Trimise</th><th>Au răspuns</th><th>Au confirmat</th><th>Au venit</th><th>Neinvitați</th><th>Participare</th></tr></thead><tbody>
        ${evs.slice().reverse().map(x => `<tr class="rw" data-go="${esc(x.e.id)}"><td><b>${esc(x.e.title)}</b> <small class="hint">${esc(dt(x.e.date))}</small></td><td>${x.s.selected}</td><td>${x.s.sent}</td><td>${x.s.answered}</td><td>${x.s.yes}</td><td>${x.s.came}</td><td>${x.s.walkins}</td><td>${x.s.sent ? pc(x.s.invitedCame, x.s.sent) + '%' : '–'}</td></tr>`).join('')}</tbody></table></div>` : none('Încă nu e niciun eveniment cu invitații.')}</section>`;
    bindFunnel(body);
    body.querySelectorAll('[data-go]').forEach(tr => tr.onclick = () => { eid = tr.dataset.go; draw(); });
  }

  // ---------- F. După eveniment: who needs a call, a visit, a thank-you
  function drawFollow(body) {
    const list = followUps(G.people, recs(), G.ev, evTime()), open = list.filter(x => !['done'].includes(x.r.fu?.status));
    const owners = [...new Set([...G.people.filter(p => p.member).map(p => p.name), ...list.map(x => x.r.fu?.owner).filter(Boolean)])].sort((a, b) => a.localeCompare(b, 'ro'));
    const tone = w => w.startsWith('Vizitator') || w.includes('prima') ? 'good' : w.includes('nu a venit') ? 'bad' : w.includes('nou contact') ? 'wait' : 'info';
    body.innerHTML = `<section class="glass ev-card"><h3>Cu cine ținem legătura</h3><p class="sub">Lista se face singură din ce s-a notat la eveniment: ${open.length} de contactat, ${list.length - open.length} încheiate.${evTime() > Date.now() ? ' Evenimentul n-a avut loc încă, deci lista se umple după.' : ''}</p>
      <div class="ev-tools"><select id="evFk" title="Ce mesaj se deschide în WhatsApp">${templates().map(t => `<option value="${esc(t.id)}" ${t.id === (F.fk || 'multumire') ? 'selected' : ''}>Mesaj: ${esc(t.name)}</option>`).join('')}</select>
        <select id="evFnext" title="Invitația la următorul eveniment folosește datele lui"><option value="">Mesajul vorbește despre acest eveniment</option>${events().filter(e => +new Date(e.date) > Date.now() && e.id !== eid).map(e => `<option value="${esc(e.id)}" ${F.fnext === e.id ? 'selected' : ''}>Despre: ${esc(e.title)} (${esc(dt(e.date))})</option>`).join('')}</select></div>
      <datalist id="evOwners">${owners.map(o => `<option value="${esc(o)}">`).join('')}</datalist>
      <div class="ev-list">${list.map(({ p, r, why }) => { const f = r.fu || {}, b = blocked(p);
        return `<div class="ev-row ${f.status === 'done' ? 'in' : ''}" data-f="${esc(p.id)}" style="display:block"><div class="ev-fu"><span class="g" style="display:flex;gap:10px;align-items:center">${av(p)}<span style="min-width:0"><b>${esc(p.name)}</b><small>${esc(p.phone || 'fără telefon')}</small></span><span class="ev-chip ${tone(why)}">${esc(why)}</span></span>
          <select data-fs title="Starea">${Object.entries(FOLLOW).map(([k, v]) => `<option value="${k}" ${(f.status || 'todo') === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
          <input data-fo list="evOwners" placeholder="Cine îl contactează" value="${esc(f.owner || p.owner || '')}">
          <input data-fn placeholder="Ce urmează (vizită, telefon, invitație…)" value="${esc(f.next || '')}">
          <span style="display:flex;gap:4px"><input data-fd type="date" value="${esc(f.at || '')}" title="Când a fost contactat" style="width:138px"><button class="icon ghost" data-fw ${b ? 'disabled' : ''} title="${b ? esc(b) + ': nu îi scriem' : 'Deschide WhatsApp cu mesajul scris'}">${ic('send')}</button><button class="icon ghost" data-fp title="Profil și istoric">${ic('pencil')}</button></span></div>
          <input data-fx placeholder="Observații" value="${esc(f.note || '')}" style="width:100%;margin-top:6px"></div>`; }).join('') || '<p class="ev-empty">Deocamdată nimeni. Aici apar vizitatorii noi, cei care au venit prima dată, cei care au confirmat și n-au ajuns și cei care n-au răspuns.</p>'}</div></section>`;
    $('evFk').onchange = e => { F.fk = e.target.value; }; $('evFnext').onchange = e => { F.fnext = e.target.value; };
    body.querySelectorAll('[data-f]').forEach(row => { const p = G.people.find(x => x.id === row.dataset.f), q = s => row.querySelector(s);
      const save = () => op({ op: 'follow', event: eid, ids: [p.id], fu: { status: q('[data-fs]').value, owner: q('[data-fo]').value, next: q('[data-fn]').value, at: q('[data-fd]').value, note: q('[data-fx]').value } }, document.activeElement?.tagName === 'INPUT');
      q('[data-fs]').onchange = save; for (const s of ['[data-fo]', '[data-fn]', '[data-fd]', '[data-fx]']) q(s).onchange = save;
      q('[data-fp]').onclick = () => profile(p);
      q('[data-fw]').onclick = () => { const t = templates().find(x => x.id === (F.fk || 'multumire')), other = events().find(e => e.id === F.fnext);
        wa(p.phone, fillTemplate(t.text, p, other ? { title: other.title, date: other.date, place: G.meta[other.id]?.place || churchName(), link: G.meta[other.id]?.link || '' } : evInfo()));
        if ((q('[data-fs]').value || 'todo') === 'todo') { q('[data-fs]').value = 'contacted'; if (!q('[data-fd]').value) q('[data-fd]').value = new Date().toISOString().slice(0, 10); save(); } }; });
  }

  // ---------- one person: details, preferences, and the history at every event
  function profile(p) {
    const hist = events().map(e => ({ e, r: G.ev[e.id]?.[p.id] })).filter(x => x.r).reverse(), r = recs()[p.id], guest = !p.member;
    dialog(p.name, `${guest ? `<label>Nume</label><input id="pfName" value="${esc(p.name)}"><label>Telefon</label><input id="pfPhone" value="${esc(p.phone || '')}" placeholder="07…"><label>De unde îl știm</label><input id="pfSrc" value="${esc(p.source || '')}">` : `<p class="hint">E în echipe: numele și telefonul se schimbă din „Echipe”. Aici ții doar ce privește invitațiile.</p><p><b>${esc(p.phone || 'fără telefon')}</b></p>`}
      <div class="row" style="gap:10px"><div class="grow"><label>Categorie</label><select id="pfCat">${CATEGORIES.map(c => `<option value="${c}" ${p.category === c ? 'selected' : ''}>${catName(c)}</option>`).join('')}</select></div><div class="grow"><label>Răspunde de el</label><input id="pfOwner" value="${esc(p.owner || '')}"></div></div>
      <label>Grupuri (cu virgulă)</label><input id="pfGroups" value="${esc((p.groups || []).join(', '))}" placeholder="de ex. Vecini, City Hope">
      ${guest ? `<label style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="pfOk" ${p.consent ? 'checked' : ''} style="width:auto"> A fost de acord să îi scriem</label>` : ''}
      <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="pfOut" ${p.optOut ? 'checked' : ''} style="width:auto"> Nu dorește să primească invitații</label>
      ${r ? `<label>Observații la acest eveniment</label><input id="pfNote" value="${esc(r.note || '')}">` : ''}
      <h3 style="margin:16px 0 6px">Istoric${hist.length ? ` · a venit la ${hist.filter(x => x.r.att).length} din ${hist.length}` : ''}</h3>
      <div class="ev-hist">${hist.map(({ e, r }) => `<div><b>${esc(e.title)}</b><small class="hint">${esc(dt(e.date))}</small>${chip(shown(p, r))}${r.att ? `<span class="ev-chip good">a venit ${esc(hm(r.att.at))}${r.att.party ? ' +' + r.att.party : ''}</span>` : ''}${r.fu ? `<span class="ev-chip info">${esc(FOLLOW[r.fu.status] || '')}</span>` : ''}</div>
        ${e.id === eid ? (r.hist || []).map(h => `<div style="padding-left:14px"><small class="hint">${esc(dt(h.at, true))} · ${esc(STATUS[h.s]?.label || h.s)}</small></div>`).join('') + (r.fu?.hist || []).map(h => `<div style="padding-left:14px"><small class="hint">${esc(dt(h.at, true))} · ${esc(FOLLOW[h.s] || '')}${h.note ? ': ' + esc(h.note) : ''}</small></div>`).join('') : ''}`).join('') || '<p class="hint">Încă n-a fost pe lista niciunui eveniment.</p>'}</div>
      ${guest ? '<div class="row" style="margin-top:14px"><button type="button" class="ghost" id="pfDel">Șterge din listă</button><button type="button" class="ghost" id="pfErase" title="Omul a cerut să nu mai avem datele lui: se șterge cu tot istoricul">Șterge de tot</button></div>' : ''}`,
      async () => {
        if (guest && !await op({ op: 'save', contact: { id: p.id, name: $('pfName').value, phone: $('pfPhone').value, source: $('pfSrc').value, consent: $('pfOk').checked } }, true)) return false;
        if (!await op({ op: 'pref', ids: [p.id], category: $('pfCat').value, owner: $('pfOwner').value, groups: $('pfGroups').value, optOut: $('pfOut').checked }, true)) return false;
        if (r && $('pfNote').value !== (r.note || '')) await op({ op: 'note', event: eid, ids: [p.id], note: $('pfNote').value }, true);
        draw();
      });
    if (guest) {
      $('pfDel').onclick = async () => { if (await op({ op: 'delete', ids: [p.id] })) { document.getElementById('modal').classList.remove('show'); toast('L-am pus în coș. Îl aduci înapoi din „Pregătire” → Coș.'); } };
      $('pfErase').onclick = () => { const b = $('pfErase'); if (b.dataset.sure) op({ op: 'erase', ids: [p.id] }).then(ok => ok && document.getElementById('modal').classList.remove('show')); else { b.dataset.sure = 1; b.textContent = 'Sigur? Se șterge cu tot istoricul'; } };
    }
  }
  function editPerson() {
    dialog('Om nou', `<label>Nume</label><input id="npName"><label>Telefon</label><input id="npPhone" placeholder="07…"><label>De unde îl știm</label><input id="npSrc" placeholder="de ex. City Hope 2025">
      <label>Categorie</label><select id="npCat">${CATEGORIES.filter(c => c !== 'membru').concat('membru').map(c => `<option value="${c}">${catName(c)}</option>`).join('')}</select>
      <label style="display:flex;gap:8px;align-items:center;margin-top:14px"><input type="checkbox" id="npOk" style="width:auto"> A fost de acord să îi scriem</label>`,
      () => op({ op: 'save', contact: { name: $('npName').value, phone: $('npPhone').value, source: $('npSrc').value, category: $('npCat').value, consent: $('npOk').checked } }));
  }
  function importDialog() {
    dialog('Adu o listă', `<p class="hint">Câte un om pe rând: numele și telefonul (în orice ordine). Poți lipi din Word, Excel sau WhatsApp, sau alegi fișierul. Cine e deja în baza de date nu se dublează.</p>
      <textarea id="giText" rows="8" style="width:100%" placeholder="Maria Popescu 0722 123 456&#10;Ion Ionescu, 0733…"></textarea>
      <div class="row" style="margin-top:6px"><input type="file" id="giFile" accept=".docx,.txt,.csv" style="width:auto"></div>
      <div class="row" style="gap:10px"><div class="grow"><label>De unde sunt</label><input id="giSrc" placeholder="de ex. Medgidia City Hope 2025"></div><div><label>Categorie</label><select id="giCat">${CATEGORIES.filter(c => c !== 'membru').map(c => `<option value="${c}">${catName(c)}</option>`).join('')}</select></div></div>
      <label style="display:flex;gap:8px;align-items:center;margin-top:14px"><input type="checkbox" id="giOk" style="width:auto"> Toți au fost de acord să le scriem când și-au lăsat numărul</label>
      <p class="hint">Fără bifă intră „fără acord”: îi vezi, dar nu îi poți invita până nu bifezi acordul la fiecare.</p>`,
      async () => { if (!$('giText').value.trim()) { toast('Lipește lista sau alege fișierul'); return false; }
        const n0 = G.people.length; if (!await op({ op: 'import', text: $('giText').value, source: $('giSrc').value, category: $('giCat').value, consent: $('giOk').checked })) return false;
        toast(`Am adăugat ${G.people.length - n0} oameni.`); }, 'Adaugă');
    $('giFile').onchange = async e => { const f = e.target.files[0]; if (!f) return;
      try {
        if (/\.docx$/i.test(f.name)) { const { unzip } = await import('/importer.js'); const z = await unzip(f); const x = (await z.text('word/document.xml')) || '';
          $('giText').value = x.replace(/<\/w:tc>/g, '\t').replace(/<\/w:p>|<w:br[^>]*>|<\/w:tr>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\t+\n/g, '\n').replace(/\n{2,}/g, '\n').trim(); }
        else $('giText').value = await f.text();
        if (!$('giSrc').value) $('giSrc').value = f.name.replace(/\.[^.]+$/, '').replace(/^contacte de la /i, '');
      } catch { toast('Nu am putut citi fișierul. Deschide-l și lipește lista aici.'); } };
  }
  function binDialog() {
    dialog('Coș', `<p class="hint">Oamenii șterși din listă. Apasă pe un nume ca să îl aduci înapoi.</p><div class="row" style="flex-wrap:wrap;gap:6px">${G.bin.map(c => `<button type="button" data-gback="${esc(c.id)}">↩ ${esc(c.name)}</button>`).join('')}</div>`,
      async () => { const b = document.getElementById('mOk'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sigur? Nu se mai pot aduce înapoi'; return false; } await op({ op: 'erase' }); }, 'Golește coșul de tot');
    document.querySelectorAll('[data-gback]').forEach(b => b.onclick = async () => { if (await op({ op: 'restore', ids: [b.dataset.gback] })) { b.remove(); toast('L-am adus înapoi.'); } });
  }

  return { render };
}
