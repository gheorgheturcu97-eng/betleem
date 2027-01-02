// 🧑‍🤝‍🧑 Comunitate (23 Dec 2026): Departamente, Ucenicie and the groups, each as its own place in the owner's chosen look:
// a list of cards (who answers, where it stands in words, what comes next) and one page for each card, with what is to be
// done in the middle and the people at the right. It only draws and calls what Planificare already has: the same records,
// the same operations, the same windows (editDept, pathDialog, editGroup, meetGroup, taskDialog, editGoal). No rule of data
// lives here (they are in plan.js and comunitate-core.js) and no name: every name comes from the plan.
import { icon, landscape } from '/atelier.js';
import { deptCards, deptTasks, pathCards, groupCards } from '/comunitate-core.js';
import { bySub } from '/core/plan.js';   // 🧩 the teams inside a department (Band, Voci, Media in Închinare)

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ini = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
const av = n => `<span class="co-av" aria-hidden="true">${esc(ini(n))}</span>`;
const dm = (d, o = { day: 'numeric', month: 'long' }) => new Date(d).toLocaleDateString('ro-RO', o);
const hm = d => new Date(d).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' });
const day = s => dm(s + 'T12:00:00');
const box = d => `<span class="co-date"><strong>${new Date(d).getDate()}</strong><i>${esc(dm(d, { month: 'short' }))}</i></span>`;
const nr = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const ring = (p, sub) => `<div class="co-stats"><span class="co-ring" style="--v:${p}%"><b>${p}%</b></span><span>${sub}</span></div>`;
const hero = (tag, title, sub) => `<div class="co-hero"><div class="co-land" aria-hidden="true">${landscape()}</div><small>${esc(tag)}</small><h1>${esc(title)}</h1><p>${sub}</p></div>`;
const head = t => `<h2 class="co-h">${esc(t)}</h2>`;
const part = (title, body, btn = '') => `<section class="co-part"><div class="co-ph"><h3>${esc(title)}</h3>${btn}</div>${body}</section>`;
const link = (act, label, extra = '') => `<button class="co-link" data-act="${act}"${extra}>${esc(label)}</button>`;
const person = (name, sub = '') => `<div class="co-member">${av(name)}<span><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></div>`;
const empty = t => `<p class="co-empty">${esc(t)}</p>`;

/** What the church has next (programs and meetings), for the right side of every page. */
function ahead(P, n = 4) {
  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  return [...(P.services || []).filter(s => !s.archived).map(s => ({ k: 'svc', id: s.id, date: s.date, title: s.title, sub: 'Program' })),
    ...(P.meetings || []).map(m => ({ k: 'meet', id: m.id, date: m.date, title: m.title, sub: (P.departments || []).find(d => d.id === m.dept)?.name || 'Întâlnire' }))]
    .filter(x => Date.parse(x.date) >= t0.getTime()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, n);
}
const entry = x => `<button class="co-entry" data-act="${x.k}" data-id="${esc(x.id)}">${box(x.date)}<span><b>${esc(x.title)}</b><small>${esc(hm(x.date) + ' · ' + x.sub)}</small></span></button>`;
/** The month, small: a dot under every day with a program or a meeting. A day opens the calendar of the month. */
function month(P) {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  const has = new Set([...(P.services || []).filter(s => !s.archived), ...(P.meetings || [])].map(x => new Date(x.date)).filter(d => d.getFullYear() === y && d.getMonth() === m).map(d => d.getDate()));
  const title = now.toLocaleDateString('ro-RO', { month: 'long', year: 'numeric' });
  return part(title[0].toUpperCase() + title.slice(1), `<div class="co-mini">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => `<b>${d}</b>`).join('')}${'<span></span>'.repeat(first)}${Array.from({ length: days }, (_, i) => `<button data-act="cal" class="${has.has(i + 1) ? 'mark' : ''}${i + 1 === now.getDate() ? ' today' : ''}">${i + 1}</button>`).join('')}</div>`);
}
const side = P => { const A = ahead(P); return month(P) + part('Urmează în biserică', A.map(entry).join('') || empty('Nimic pus în calendar.')); };

// ───────────────────────────── the lists of cards
function card(id, sym, right, name, sub, state, p, late, nextLabel, next) {
  return `<button class="co-card" data-open="${esc(id)}"><span class="co-top"><span class="co-sym">${icon(sym)}</span><span class="co-n">${esc(right)}</span>${icon('right')}</span>
    <span class="co-name">${esc(name)}</span><span class="co-sub">${sub}</span>
    <span class="co-state${late ? ' flag' : ''}">${esc(state)}</span><span class="co-meter"><i style="width:${p}%"></i></span>
    <span class="co-next"><small>${esc(nextLabel)}</small><b>${esc(next)}</b></span></button>`;
}
const hub = (c, title, hint, count, action, cards, none, below = '') => `<div class="co-hub">${hero(c.church, title, esc(hint))}
  <div class="co-bar"><h2>${esc(count)}</h2><button class="co-link" data-act="new">${icon('plus')}${esc(action)}</button></div>
  ${cards.length ? `<div class="co-dir">${cards.join('')}</div>` : empty(none)}${below}</div>`;

function depHub(c) {
  const C = deptCards(c.P, new Date(), c.page), A = ahead({ services: [], meetings: (c.P.meetings || []).filter(m => m.dept) }, 6);
  return hub(c, 'Departamente', 'Echipe, responsabilități și obiective comune.', 'Echipe · ' + C.length, 'Departament nou', C.map(d => card(d.id, 'dept', nr(d.members, 'om', 'oameni'), d.name,
    d.lead ? 'Lider · ' + esc(d.lead) : 'Fără lider scris',
    d.total ? `${d.done} din ${d.total} sarcini${d.late ? ' · ' + nr(d.late, 'întârziată', 'întârziate') : d.next ? ' · ' + d.next : ''}` : 'Nicio sarcină acum', d.pct, d.late,
    d.meet ? 'Următoarea întâlnire' : d.service ? 'Următorul program' : 'Următoarea întâlnire',
    d.meet ? [dm(d.meet.date), hm(d.meet.date), d.meet.place].filter(Boolean).join(' · ') : d.service ? dm(d.service.date) + ' · ' + (d.service.empty ? nr(d.service.empty, 'loc gol', 'locuri goale') : 'toate locurile ocupate') : 'Nepusă încă')),
  'Niciun departament încă. Apasă „Departament nou”.', A.length ? head('Întâlniri în calendar') + `<div class="co-list">${A.map(entry).join('')}</div>` : '');
}
function uceHub(c) {
  const C = pathCards(c.P), act = C.filter(q => q.state === 'activ'), past = C.filter(q => q.state !== 'activ');
  return hub(c, 'Ucenicie', 'Mentori, pași și următorul pas pentru fiecare om.', 'Parcursuri · ' + act.length, 'Parcurs nou', act.map(q => card(q.id, 'mentor', q.deptName, q.personName || 'om scos',
    q.mentorName ? 'Mentor · ' + esc(q.mentorName) : 'Fără mentor încă',
    `${q.done} din ${q.total} pași${q.next ? ' · ' + q.next : ''}`, q.pct, false, q.idle >= 30 ? 'Stă pe loc' : 'A început', q.idle >= 30 ? `de ${q.idle} de zile` : day(q.start))),
  'Niciun parcurs acum. Pornește unul pentru un om nou dintr-o echipă.',
  past.length ? head('Încheiate · ' + past.length) + `<div class="co-list">${past.map(q => `<div class="co-entry"><span><b>${esc(q.personName || 'om scos')}</b><small>${esc(q.deptName)} · ${q.state === 'integrat' ? 'integrat' : 'oprit'}${q.end ? ' pe ' + esc(day(q.end)) : ''}</small></span>${link('again', 'Reia', ` data-id="${esc(q.id)}"`)}</div>`).join('')}</div>` : '');
}
function grpHub(c) {
  const C = groupCards(c.P), N = C.filter(g => g.next).sort((a, b) => a.next.localeCompare(b.next) || a.time.localeCompare(b.time)).slice(0, 6);
  return hub(c, c.words, 'Oameni, întâlniri și prezență.', c.words + ' · ' + C.length, c.word, C.map(g => card(g.id, 'home', nr(g.size, 'om', 'oameni'), g.name,
    g.leaderName ? 'Lider · ' + esc(g.leaderName) : 'Fără lider',
    g.last ? `${day(g.last.date)}: ${nr(g.last.present, 'prezent', 'prezenți')}${g.last.guests ? ' · ' + nr(g.last.guests, 'oaspete', 'oaspeți') : ''}` : 'Prezența încă nenotată',
    g.last && g.size ? Math.min(100, Math.round(100 * g.last.present / g.size)) : 0, false, 'Se întâlnesc', [g.day && g.day + (g.time ? ', ' + g.time : ''), g.place].filter(Boolean).join(' · ') || 'fără zi și loc')),
  'Niciun grup încă.', N.length ? head('Întâlniri în calendar') + `<div class="co-list">${N.map(g => `<button class="co-entry" data-open="${esc(g.id)}">${box(g.next + 'T12:00:00')}<span><b>${esc(g.name)}</b><small>${esc([g.time, g.leaderName, g.place].filter(Boolean).join(' · '))}</small></span></button>`).join('')}</div>` : '');
}

// ───────────────────────────── one page
const page = (back, heroHtml, tools, rows, aside) => `<div class="co-layout"><div class="co-paper"><button class="co-back" data-act="back">${icon('left')}${esc(back)}</button>${heroHtml}
  <div class="co-tools">${tools}</div><div class="co-rows">${rows}</div></div><aside class="co-inspect">${aside}</aside></div>`;
const tool = (act, ic, label, cls = '') => `<button data-act="${act}" class="${cls}">${icon(ic)}${esc(label)}</button>`;
const taskRow = (c, t, late) => `<div class="co-line task${t.done ? ' done' : ''}"><button class="co-tick${t.done ? ' on' : ''}" data-act="tick" data-id="${esc(t.id)}" role="checkbox" aria-checked="${!!t.done}" aria-label="${t.done ? 'Făcută' : 'De făcut'}: ${esc(t.text)}">${t.done ? icon('check') : ''}</button>
  <button class="co-text" data-act="task" data-id="${esc(t.id)}">${esc(t.text)}</button><span class="co-meta">${c.name(t.who) || t.taken ? av(c.name(t.who) || t.taken) + `<span class="who">${esc(c.name(t.who) || t.taken)}</span>` : ''}<span class="co-due${late ? ' flag' : ''}">${t.due ? esc(dm(t.due + 'T12:00:00', { day: 'numeric', month: 'short' })) : ''}</span></span></div>`;
const eventRow = (act, id, date, small, title, right = '', flag = false) => `<div class="co-line event"><span class="co-ti">${icon('event')}</span><button class="co-info" data-act="${act}" data-id="${esc(id)}"><small>${esc(small)}</small><b>${esc(title)}</b></button>${right ? `<span class="co-meta${flag ? ' flag' : ''}">${right}</span>` : ''}</div>`;

function depPage(c, d) {
  const x = c.page(d.id), T = deptTasks(c.P, d.id), K = deptCards(c.P, new Date(), c.page).find(k => k.id === d.id), m = c.mods;
  const meets = (c.P.meetings || []).filter(q => q.dept === d.id && Date.parse(q.date) >= new Date().setHours(0, 0, 0, 0)).slice(0, 3);
  const members = (c.P.volunteers || []).filter(v => (v.positions || []).some(p => d.positions.some(q => q.id === p))).sort((a, b) => a.name.localeCompare(b.name, 'ro'));
  const rows = head('Scopul')
    + `<div class="co-line"><div class="co-edit" contenteditable="plaintext-only" role="textbox" aria-label="Scopul departamentului" data-purpose data-placeholder="Scrie scopul departamentului: de ce există, într-o propoziție.">${esc(d.purpose || '')}</div></div>`
    + meets.map(q => eventRow('meet', q.id, q.date, [dm(q.date), hm(q.date), q.place].filter(Boolean).join(' · '), q.title)).join('')
    + (m.sarcini === false ? '' : head('Ce avem de făcut') + T.open.map(t => taskRow(c, t, T.late.includes(t))).join('') + T.done.map(t => taskRow(c, t, false)).join('')
      + `<form class="co-line co-add" data-form="task">${icon('plus')}<input aria-label="Sarcină nouă" placeholder="Scrie o sarcină pentru ${esc(d.name)} și apasă Enter" maxlength="300"></form>`)
    + (x?.services.length ? head('Următoarele programe') + x.services.map(s => eventRow('svc', s.id, s.date, dm(s.date, { weekday: 'long', day: 'numeric', month: 'long' }), s.title,
      esc(s.empty.length ? 'lipsesc: ' + s.empty.join(', ') : s.wait ? nr(s.wait, 'neconfirmat', 'neconfirmați') : 'toate locurile ocupate'), !!s.empty.length)).join('') : '')
    + (m.obiective === false ? '' : head('Obiective') + (x?.goals || []).map(g => `<div class="co-line goal"><span class="co-ti">${icon('goal')}</span><button class="co-info" data-act="goal" data-id="${esc(g.id)}"><small>${g.target ? `${g.done} din ${g.target} ${esc(g.unit || '')}` : 'ținta: de stabilit'}${g.due ? ' · până pe ' + esc(day(g.due)) : ''}</small><b>${esc(g.text)}</b></button></div>`).join('')
      + (x?.goals.length ? '' : empty('Niciun obiectiv al departamentului încă.')))
    + (m.intalniri !== false && x?.decisions.length ? head('Decizii încă deschise') + x.decisions.map(q => `<div class="co-line idea"><span class="co-ti">${icon('idea')}</span><span class="co-info"><small>${esc(q.title + ' · ' + dm(q.date))}</small><b>${esc(q.text)}</b></span>${q.id ? link('decision', 'Făcută', ` data-id="${esc(q.meeting + '|' + q.id)}"`) : ''}</div>`).join('') : '');
  const lead = (x?.leaders || []).filter(r => r.role), G = bySub(d);
  const aside = part('Progres', ring(T.pct, `<b>${T.done.length} din ${T.total} sarcini</b><small>făcute în ultimele 30 de zile</small>${T.late.length ? `<small class="flag">${nr(T.late.length, 'întârziată', 'întârziate')}</small>` : ''}`))
    + part('Lider', (K.lead ? person(K.lead, (d.helpers || []).length ? 'Responsabili: ' + d.helpers.join(', ') : '') : empty('Liderul nu e scris încă.'))
      + lead.map(r => `<div class="co-role${r.backup ? '' : ' flag'}"><b>${esc(r.role)}</b><small>${esc(c.name(r.who) || '—')} · ${r.backup ? 'înlocuitor: ' + esc(c.name(r.backup)) : 'fără înlocuitor'}${r.trains ? ' · formează: ' + esc(c.name(r.trains)) : ''}</small></div>`).join(''), link('edit', 'Modifică'))
    + part('Echipa · ' + members.length, members.slice(0, 10).map(v => person(v.name, v.positions.map(p => d.positions.find(q => q.id === p)?.name).filter(Boolean).join(', '))).join('')
      + (members.length > 10 ? `<p class="co-more">și încă ${members.length - 10}</p>` : '') + (members.length ? '' : empty('Nimeni în echipă încă.')) + (x?.noBackup.length ? `<p class="co-more flag">Un singur om la: ${esc(x.noBackup.join(', '))}</p>` : ''), link('members', 'Membri și roluri'))
    + part(G.some(g => g.sub) ? 'Echipe și roluri' : 'Poziții', G.map(g => `${g.sub ? `<p class="co-sub">${esc(g.sub)}</p>` : ''}<p class="co-chips">${g.positions.map(p => `<span>${esc(p.name)}${p.needed > 1 ? ' ×' + p.needed : ''}${p.optional ? ' (opțional)' : ''}</span>`).join('')}</p>`).join('') || '<p class="co-chips">fără poziții</p>')
    + (m.integrare === false ? '' : part('În formare', (x?.paths || []).map(q => `<button class="co-entry" data-act="path" data-id="${esc(q.id)}">${av(c.name(q.person))}<span><b>${esc(c.name(q.person) || 'om scos')}</b><small>${q.done} din ${q.total} pași${q.idle >= 30 ? ' · stă pe loc' : ''}</small></span></button>`).join('') || empty('Nimeni în formare acum.'), link('paths', 'Parcurs nou')))
    + (m.materiale === false ? '' : part('Materiale', `<p class="co-more">${x.resources.count} ${x.resources.count === 1 ? 'material' : 'materiale'}${x.resources.given ? ` · ${x.resources.done} din ${x.resources.given} date au fost parcurse` : ''}</p>`, link('res', 'Deschide')))
    + (m.statistici === false ? '' : part('Fișa lunii', `<p class="co-more${x.sheet.done ? '' : ' flag'}">${esc(x.sheet.per.label)}: ${x.sheet.done ? 'completată' : 'încă necompletată'}</p>`, link('review', x.sheet.done ? 'Vezi' : 'Completează')))
    + side(c.P);
  return page('Departamente', hero('Departament', d.name, K.lead ? 'Lider · ' + esc(K.lead) : 'Fără lider scris'),
    (m.sarcini === false ? '' : tool('addTask', 'task', 'Sarcină')) + (m.intalniri === false ? '' : tool('newMeet', 'event', 'Întâlnire')) + (m.obiective === false ? '' : tool('newGoal', 'goal', 'Obiectiv')) + '<i class="co-div"></i>' + tool('members', 'people', 'Membri și roluri') + tool('edit', 'note', 'Scop, roluri, proceduri'), rows, aside);
}
function ucePage(c, q) {
  const K = pathCards(c.P).find(k => k.id === q.id), d = (c.P.departments || []).find(z => z.id === q.dept), on = q.state === 'activ';
  const team = (c.P.volunteers || []).filter(v => v.id !== q.person && (!d || (v.positions || []).some(p => d.positions.some(z => z.id === p)))).sort((a, b) => a.name.localeCompare(b.name, 'ro'));
  const rows = head('Pași') + (q.steps || []).map((s, i) => `<div class="co-line task${s.done ? ' done' : ''}"><button class="co-tick${s.done ? ' on' : ''}" data-act="step" data-id="${i}" role="checkbox" aria-checked="${!!s.done}" aria-label="${esc(s.t)}"${on ? '' : ' disabled'}>${s.done ? icon('check') : ''}</button><span class="co-text">${esc(s.t)}</span><span class="co-meta"><span class="co-due">${s.at ? esc(dm(s.at, { day: 'numeric', month: 'short' })) : ''}</span></span></div>`).join('')
    + ((q.steps || []).length ? '' : empty('Parcursul nu are pași scriși.'))
    + `<div class="co-private">${head('Nota liderului')}<div class="co-line"><div class="co-edit" contenteditable="plaintext-only" role="textbox" aria-label="Nota liderului" data-note data-placeholder="Ce a mers, ce urmează (opțional)">${esc(q.note || '')}</div></div><p class="co-more">Nota nu apare în căutare și nici la tipărire.</p></div>`;
  const aside = part('Progres', ring(K.pct, `<b>${K.done} din ${K.total} pași</b><small>din ${esc(day(q.start))}</small>${on && K.idle >= 30 ? `<small class="flag">stă pe loc de ${K.idle} de zile</small>` : ''}${on ? '' : `<small>${q.state === 'integrat' ? 'integrat' : 'oprit'}${q.end ? ' pe ' + esc(day(q.end)) : ''}</small>`}`))
    + part('Mentor', (K.mentorName ? person(K.mentorName) : empty('Fără mentor încă.')) + `<select data-mentor aria-label="Mentorul"${on ? '' : ' disabled'}><option value="">— nimeni încă —</option>${team.map(v => `<option value="${esc(v.id)}"${q.mentor === v.id ? ' selected' : ''}>${esc(v.name)}</option>`).join('')}</select>`)
    + part('Echipa', d ? `<button class="co-entry" data-act="dept" data-id="${esc(d.id)}"><span class="co-sym">${icon('dept')}</span><span><b>${esc(d.name)}</b><small>${esc(q.name || 'Integrare')}</small></span></button>` : empty('Departamentul nu mai există.'))
    + (K.resGiven ? part('Materiale', `<p class="co-more">${K.resDone} din ${K.resGiven} parcurse</p>`) : '') + side(c.P);
  return page('Ucenicie', hero('Parcurs' + (K.deptName ? ' · ' + K.deptName : ''), K.personName || 'om scos', K.mentorName ? 'Mentor · ' + esc(K.mentorName) : 'Fără mentor încă'),
    (on ? tool('pathOk', 'check', 'E integrat', 'prim') + tool('pathStop', 'close', 'Oprește') : tool('pathAgain', 'right', 'Reia parcursul', 'prim')) + '<i class="co-div"></i>' + tool('pathDel', 'close', 'Șterge parcursul'), rows, aside);
}
function grpPage(c, g) {
  const K = groupCards(c.P).find(k => k.id === g.id), all = [...new Set([g.leader, g.helper, ...(g.members || [])].filter(Boolean))], meets = (g.meets || []).slice(-12).reverse();
  const where = [K.day && K.day + (K.time ? ', ' + K.time : ''), K.place].filter(Boolean).join(' · ');
  const rows = head('Când și unde') + `<div class="co-line"><p class="co-note">${esc(where || 'Ziua și locul nu sunt scrise încă.')}</p></div>`
    + (K.next ? eventRow('meetNow', '', K.next + 'T12:00:00', [day(K.next), K.time, K.place].filter(Boolean).join(' · '), 'Următoarea întâlnire', link('meetNow', 'Prezență')) : '')
    + head('Întâlniri') + (meets.map(x => `<div class="co-line event"><span class="co-ti">${icon('check')}</span><button class="co-info" data-act="meetAt" data-id="${esc(x.date)}"><small>${esc(day(x.date))}${x.note ? ' · ' + esc(x.note) : ''}</small><b>${nr(x.present.length, 'prezent', 'prezenți')}${x.guests ? ' · ' + nr(x.guests, 'oaspete', 'oaspeți') : ''}</b></button></div>`).join('')
      || empty('Nicio prezență notată încă. Asta nu înseamnă că n-a venit nimeni: doar că nu s-a scris.'));
  const aside = part('Prezență', K.last ? ring(K.size ? Math.min(100, Math.round(100 * K.last.present / K.size)) : 0, `<b>${nr(K.last.present, 'prezent', 'prezenți')}</b><small>ultima dată, ${esc(day(K.last.date))}</small>${K.avg == null ? '' : `<small>vin de obicei ${K.avg}</small>`}`) : empty('Încă nenotată.'), link('meetNow', 'Notează'))
    + part('Lider', (K.leaderName ? person(K.leaderName, 'Lider') : empty('Fără lider.')) + (K.helperName ? person(K.helperName, 'Ajutor') : '') + (K.overName ? person(K.overName, 'Supraveghează') : ''), link('edit', 'Modifică'))
    + part('Oameni · ' + K.size, all.map(v => person(c.name(v))).join('') + (K.free == null ? '' : `<p class="co-more">${K.free ? nr(K.free, 'loc liber', 'locuri libere') : 'Niciun loc liber'}</p>`) + (all.length ? '' : empty('Grupul nu are încă oameni.')), link('edit', 'Adaugă'))
    + side(c.P);
  return page(c.words, hero(c.word, g.name, K.leaderName ? 'Lider · ' + esc(K.leaderName) : 'Fără lider'), tool('meetNow', 'check', 'Notează prezența', 'prim') + '<i class="co-div"></i>' + tool('edit', 'note', 'Schimbă grupul'), rows, aside);
}

/** Is someone writing in a page of Comunitate? Then the page is not drawn again under them (it is, when they leave the field). */
export const comTyping = root => { const a = document.activeElement; return !!(a && root.contains(a) && (a.isContentEditable || a.matches('input, textarea'))); };

/** Draws the place `c.kind` ('dep' | 'uce' | 'grp'): the cards, or the page of `c.id`. Everything it does goes through `c`. */
export function drawCom(root, c) {
  const P = c.P, list = c.kind === 'dep' ? P.departments || [] : c.kind === 'uce' ? P.paths || [] : P.groups || [];
  const it = c.id ? list.find(x => x.id === c.id) : null, top = root.scrollTop;
  if (c.id && !it) return c.go(c.kind, '');
  root.dataset.kind = c.kind; root.style.setProperty('--co-h', root.clientHeight + 'px');   // the right side stays in view while the page scrolls
  root.innerHTML = it ? (c.kind === 'dep' ? depPage : c.kind === 'uce' ? ucePage : grpPage)(c, it) : (c.kind === 'dep' ? depHub : c.kind === 'uce' ? uceHub : grpHub)(c);
  if (root.dataset.at === c.kind + ':' + c.id) root.scrollTop = top; else { root.dataset.at = c.kind + ':' + c.id; root.scrollTop = 0; }
  const A = c.act, d = it;
  root.querySelectorAll('[data-open]').forEach(b => b.onclick = () => c.go(c.kind, b.dataset.open));
  const run = {
    back: () => c.go(c.kind, '', d?.id), cal: () => A.calendar(), svc: id => A.service(id), meet: id => A.meeting(id), vols: () => A.volunteers(),
    new: () => c.kind === 'dep' ? A.newDept() : c.kind === 'uce' ? A.newPath() : A.editGroup(),
    again: id => c.op({ op: 'pathEnd', id, state: 'activ' }),
    edit: () => c.kind === 'dep' ? A.editDept(d) : A.editGroup(d), members: () => A.members(d),
    task: id => A.task(P.tasks.find(t => t.id === id)),
    tick: id => { const t = P.tasks.find(k => k.id === id); if (t) c.op({ op: 'saveTask', task: { ...t, done: !t.done, status: t.status ? (t.done ? 'in_curs' : 'realizat') : '' } }); },
    goal: id => A.goal(P.goals.find(g => g.id === id)), newGoal: () => A.goal({ text: '', target: 10, done: 0, unit: '', focus: 'oameni', dept: d.id }),
    addTask: () => { const i = root.querySelector('[data-form="task"] input'); i?.scrollIntoView({ block: 'center' }); i?.focus(); },
    newMeet: () => A.newMeeting(d), decision: id => { const [meeting, decision] = id.split('|'); c.op({ op: 'closeDecision', meeting, decision }); },
    path: id => c.go('uce', id), paths: () => A.paths(d), res: () => A.resources(d), review: () => A.review(d.id), dept: id => c.go('dep', id),
    step: i => c.op({ op: 'pathStep', id: d.id, i: +i, done: !d.steps[+i].done }),
    pathOk: () => c.op({ op: 'pathEnd', id: d.id, state: 'integrat' }).then(ok => ok && c.toast(`${c.name(d.person)} e integrat`)),
    pathStop: () => c.op({ op: 'pathEnd', id: d.id, state: 'oprit' }), pathAgain: () => c.op({ op: 'pathEnd', id: d.id, state: 'activ' }),
    pathDel: () => A.confirm('Ștergi parcursul?', 'Se șterg pașii bifați și nota. Materialele date rămân.', () => c.op({ op: 'deletePath', id: d.id })),
    meetNow: () => A.meetGroup(d), meetAt: date => A.meetGroup(d, date),
  };
  root.querySelectorAll('[data-act]').forEach(b => b.onclick = () => run[b.dataset.act]?.(b.dataset.id));
  // written in place: the purpose of a department, the leader's note of a path, a new task (Enter). Saved when you leave the field.
  const edit = (sel, was, save) => { const el = root.querySelector(sel); if (!el) return;
    el.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); el.blur(); } if (e.key === 'Escape') { e.stopPropagation(); el.textContent = was; el.blur(); } };
    el.onblur = () => { const v = el.textContent.trim(); if (v !== was) save(v); }; };
  if (c.kind === 'dep' && d) edit('[data-purpose]', d.purpose || '', v => c.op({ op: 'saveDepartment', department: { id: d.id, name: d.name, color: d.color, positions: d.positions, purpose: v } }));
  if (c.kind === 'uce' && d) { edit('[data-note]', d.note || '', v => c.op({ op: 'savePath', path: { id: d.id, note: v } }));
    const m = root.querySelector('[data-mentor]'); if (m) m.onchange = () => c.op({ op: 'savePath', path: { id: d.id, mentor: m.value } }); }
  const f = root.querySelector('[data-form="task"]');
  if (f) f.onsubmit = async e => { e.preventDefault(); const i = f.querySelector('input'), t = i.value.trim(); if (!t) return; i.value = ''; i.blur(); await c.op({ op: 'saveTask', task: { text: t, dept: d.id } }); root.querySelector('[data-form="task"] input')?.focus(); };
  if (c.focus) { const el = [...root.querySelectorAll('[data-open]')].find(b => b.dataset.open === c.focus); el?.focus(); }
}
