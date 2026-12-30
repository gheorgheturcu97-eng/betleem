// 📋 „Ordinea de zi” (29 Dec 2026, asked by the owner): the first page of Planificare. What the team talks about at its weekly
// meeting: every leader adds a line during the week (here or on the phone), and at the meeting the lines stand in the order of
// their importance. From a line you leave into a task or an objective. Under the lines: what was left untalked the weeks
// before, and what the people answered in the short feedback after each program.
// It only draws and sends operations: the rules are in plan.js (`agendaItem`, `agendaView`, `nextMeetDay`) and, for the
// feedback, in puls-core.js. No name lives in this file: every name comes from the plan.
import { icon, landscape } from '/atelier.js';
import { agendaView, decisionsView, nextMeetDay, meetDayOf, AGENDA_WEIGHTS, MEET_DAYS } from '/core/plan.js';
import { pulseCards } from '/puls-core.js';
import { agendaCard, roundsFor, agendaPoint, onAgenda } from '/feedback-core.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const noon = day => new Date(day + 'T12:00:00');
const long = day => noon(day).toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' });
const short = v => new Date(String(v).length > 10 ? v : v + 'T12:00:00').toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' });
export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shift = (day, n) => { const d = noon(day); d.setDate(d.getDate() + n); return localDay(d); };
const newId = () => crypto.randomUUID();

/** Is someone writing here? Then the page is not drawn again under them. */
export const odTyping = root => { const a = document.activeElement; return !!(a && root.contains(a) && a.matches('input:not([type=checkbox]), textarea, select')); };

const WCLS = { 3: 'w3', 2: 'w2', 1: 'w1' };
/** 🗳 a decision still open: what, who answers, until when, where it was taken, what became of its task */
function decision(d) {
  const meta = [d.who ? esc(d.who) : 'fără om', d.due ? (d.late ? 'termenul a trecut: ' : 'până la ') + esc(short(d.due)) : 'fără termen', `hotărâtă la „${esc(d.title)}”, ${esc(short(d.date))}`,
    d.task ? (d.taskDone ? 'sarcina ei e făcută' : 'are sarcină în lucru') : ''].filter(Boolean).join(' · ');
  return `<div class="od-l od-d${d.late ? ' late' : ''}" data-dec="${esc(d.id)}" data-meet="${esc(d.meeting)}">
    <button class="od-tick" data-act="decClose" title="Închide decizia: s-a făcut" aria-label="Închide decizia: ${esc(d.text)}">${icon('check')}</button>
    <div class="od-b"><b>${esc(d.text)}</b><small>${meta}</small>
      <div class="od-acts">${d.task ? '<button data-act="openTask">Vezi sarcina</button>' : '<button data-act="decTask">Fă o sarcină</button>'}<button data-act="decEdit">Schimbă</button><button data-act="decDrop">Scoate</button></div></div>
    ${d.late ? '<span class="od-chip late">Termen trecut</span>' : ''}</div>`;
}
function line(P, a, o = {}) {
  const w = a.weight || 1, who = P.volunteers?.find(v => v.id === a.by)?.name || a.by || '';
  const task = a.task && (P.tasks || []).find(t => t.id === a.task), goal = a.goal && (P.goals || []).find(g => g.id === a.goal);
  const made = [task ? `<button class="od-made" data-act="openTask" title="Deschide sarcinile">sarcină${task.done ? ' făcută' : task.who ? ' · ' + esc(P.volunteers?.find(v => v.id === task.who)?.name || task.who) : ''}</button>` : '', goal ? `<button class="od-made" data-act="openGoal" title="Deschide obiectivele">obiectiv</button>` : '',
    (P.meetings || []).some(m => (m.decisions || []).some(d => d.line === a.id)) ? '<span class="od-took">decizie luată</span>' : ''].filter(Boolean).join('');
  const meta = [who ? esc(who) : '', a.at ? esc(short(a.at)) : '', a.from?.kind === 'puls' || a.from?.kind === 'feedback' ? 'din feedbackul unui program' : '', o.day ? 'de la ' + esc(short(o.day)) : ''].filter(Boolean).join(' · ');
  return `<div class="od-l ${WCLS[w]}${a.done ? ' done' : ''}" data-id="${esc(a.id)}"${o.day ? ` data-day="${o.day}"` : ''}>
    ${o.day ? '' : `<button class="od-tick" data-act="done" aria-pressed="${a.done ? 'true' : 'false'}" title="${a.done ? 'Am vorbit despre asta (apasă ca să o deschizi iar)' : 'Bifează când ați vorbit despre asta'}" aria-label="Discutat: ${esc(a.text)}">${icon('check')}</button>`}
    <div class="od-b"><b>${esc(a.text)}</b>${a.note ? `<p>${esc(a.note)}</p>` : ''}<small>${meta}${made ? (meta ? ' · ' : '') + made : ''}</small>
      <div class="od-acts">${o.day ? `<button data-act="bring">Adu la întâlnirea asta</button><button data-act="drop">Scoate</button>`
        : `<button data-act="task">${a.task && task ? 'Altă sarcină' : 'Fă o sarcină'}</button><button data-act="goal">Fă un obiectiv</button><button data-act="decide" title="Scrie ce ați hotărât, cine răspunde și până când">Decizie</button><button data-act="edit">Schimbă</button><button data-act="later" title="Mută rândul la întâlnirea de săptămâna viitoare">Amână</button><button data-act="drop">Scoate</button>`}</div></div>
    ${o.day ? '' : `<button class="od-w" data-act="weight" title="Schimbă importanța">${esc(AGENDA_WEIGHTS[w])}</button>
    <button class="od-p${a.plus?.length ? ' on' : ''}" data-act="plus" title="Și eu vreau să vorbim despre asta">+${a.plus?.length || ''}</button>`}</div>`;
}

const stars = (v, of = 5) => `<span class="od-bar" role="img" aria-label="${String(v).replace('.', ',')} din ${of}"><i style="width:${Math.round(100 * v / of)}%"></i></span><b>${String(v).replace('.', ',')}</b>`;
function pulse(card, lines = []) {
  const onIt = t => lines.some(a => a.from?.kind === 'puls' && a.from.service === card.service && a.text === t.slice(0, 300));   // this answer is already a line of this meeting
  const head = `<div class="od-ph"><b>${esc(card.title)}</b><small>${esc(short(card.date))} · ${card.answered} ${card.answered === 1 ? 'răspuns' : 'răspunsuri'}${card.asked ? ` din ${card.asked}` : ''}${card.skipped ? ` · ${card.skipped === 1 ? '1 a sărit' : card.skipped + ' au sărit'}` : ''}</small></div>`;
  if (!card.enough) return `<section class="od-pc" data-svc="${esc(card.service)}">${head}<p class="od-hint">${card.answered ? 'Prea puține răspunsuri ca să le arăt fără să se ghicească cine a scris. Apar de la 3 în sus.' : 'Încă n-a răspuns nimeni.'}</p></section>`;
  return `<section class="od-pc" data-svc="${esc(card.service)}">${head}
    <div class="od-ps">${card.scales.map(q => `<div class="od-pq${q.low ? ' low' : ''}"><span>${esc(q.name)}</span>${stars(q.avg)}</div>`).join('')}</div>
    ${card.texts.map(q => q.lines.length ? `<div class="od-pt"><h4>${esc(q.name)}</h4>${q.lines.map((t, i) => `<div class="od-pl"><span>${esc(t)}</span>${onIt(t) ? '<em>e pe ordinea de zi</em>' : `<button data-act="fromPulse" data-q="${esc(q.id)}" data-i="${i}" title="Pune pe ordinea de zi">${icon('plus')}<span>Pe ordinea de zi</span></button>`}</div>`).join('')}</div>` : '').join('')}</section>`;
}

/** 📋 a round of „Feedback după program” (a concert, an evening), gathered: every perspective with its mean, the weakest
 *  questions, what people would change. Each point goes on the agenda with one press. */
const nr = v => String(v).replace('.', ',');
const fbPut = (key, label = 'Pe ordinea de zi') => `<button data-act="fromFb" data-k="${esc(key)}" title="Pune pe ordinea de zi">${icon('plus')}<span>${label}</span></button>`;
const fbWhen = card => card.date ? short(card.date) : '';
function fbCard(card, lines = []) {
  const act = key => onAgenda(card, key, lines, fbWhen(card)) ? '<em>e pe ordinea de zi</em>' : fbPut(key);
  const who = card.roles ? ` (${card.roles.echipa} din echipă, ${card.roles.sala} din sală)` : '';
  const head = `<div class="od-ph"><b>${esc(card.title)}</b><small>${card.date ? esc(short(card.date)) + ' · ' : ''}${card.count} ${card.count === 1 ? 'răspuns' : 'răspunsuri'}${who} · ${card.open ? 'se mai poate răspunde până pe ' + esc(short(card.until)) : 'închis'}</small></div>`;
  if (!card.enough) return `<section class="od-pc" data-round="${esc(card.id)}">${head}<p class="od-hint">${card.count ? `Prea puține răspunsuri ca să le arăt fără să se ghicească cine a scris. Apar de la ${card.min} în sus.` : 'Încă n-a răspuns nimeni.'}</p></section>`;
  const rows = (g, n = 6) => { const one = (t, i) => `<div class="od-pl"><span>${esc(t)}</span>${act(g.id + ':' + i)}</div>`, L = g.lines.map(one);
    return L.length > n ? L.slice(0, n).join('') + `<details class="od-more"><summary>Încă ${L.length - n}</summary>${L.slice(n).join('')}</details>` : L.join(''); };
  return `<section class="od-pc" data-round="${esc(card.id)}">${head}
    <div class="od-ps">${card.themes.map(q => `<div class="od-pq${q.low ? ' low' : ''}"><span>${esc(q.name)}</span>${stars(q.avg)}</div>`).join('')}</div>
    ${card.low.length ? `<div class="od-pt"><h4>Cele mai slabe note</h4>${card.low.map((q, i) => `<div class="od-pl"><span><b>${esc(q.name)}</b> · nota ${nr(q.avg)}<small>${esc(q.q)}${q.why.length ? ' — ' + esc(q.why.slice(0, 3).join(' · ')) : ''}</small></span>${act('low:' + i)}</div>`).join('')}</div>` : ''}
    ${card.off.length ? `<div class="od-pt"><h4>Unde cei mai mulți au răspuns altfel decât ne doream</h4>${card.off.map((q, i) => `<div class="od-pl"><span><b>${esc(q.name)}</b> · ${esc(q.top?.label || '')}${q.top ? ` (${q.top.n} din ${q.n})` : ''}<small>${esc(q.q)}</small></span>${act('off:' + i)}</div>`).join('')}</div>` : ''}
    ${card.texts.map(g => g.lines.length ? `<div class="od-pt"><h4>${esc(g.name)}</h4>${rows(g)}</div>` : '').join('')}</section>`;
}

/** Draws the page of the meeting day `c.day`. Everything it does goes through `c`. */
export function drawAgenda(root, c) {
  const P = c.P, today = c.today || localDay(), next = nextMeetDay(P, today), day = c.day || next, V = agendaView(P, day);
  const open = V.lines.filter(a => !a.done), past = day < today, DV = decisionsView(P, today), cards = pulseCards(P, c.pulse || [], { day, today }), rounds = roundsFor(c.rounds || [], day).map(agendaCard);
  const sc = root.querySelector('.od-scroll'), keep = root.dataset.at === day && sc ? sc.scrollTop : 0, typed = root.dataset.at === day ? root.querySelector('#odNew')?.value || '' : '';
  root.dataset.at = day;
  root.innerHTML = `<div class="od-scroll"><div class="od-top">${c.above || ''}<div class="od-hero"><div class="od-land" aria-hidden="true">${landscape()}</div><small>${esc(c.church)}</small><h1>Ordinea de zi</h1>
      <p>Întâlnirea de echipă · ${esc(long(day))}${day === today ? ' · azi' : ''}</p></div>
    <div class="od-tools"><button data-act="prev" title="Întâlnirea dinainte" aria-label="Întâlnirea dinainte">${icon('left')}</button>
      <button data-act="now"${day === next ? ' disabled' : ''}>Întâlnirea care urmează</button>
      <button data-act="nextW" title="Întâlnirea următoare" aria-label="Întâlnirea următoare">${icon('right')}</button><span class="od-gap"></span>
      ${V.meeting ? `<button data-act="notes" title="Notițele, cine a fost și deciziile întâlnirii">Notițe și decizii</button>` : ''}
      <label class="od-day">Ne întâlnim<select id="odDay" aria-label="Ziua întâlnirii de echipă">${MEET_DAYS.map((n, i) => `<option value="${i}"${i === meetDayOf(P) ? ' selected' : ''}>${n.toLowerCase()}</option>`).join('')}</select></label></div></div>
    <div class="od-body">
      ${past ? '' : `<form class="od-add" id="odAdd"><input id="odNew" maxlength="300" placeholder="Ce avem de discutat?" aria-label="Rând nou pe ordinea de zi" autocomplete="off" value="${esc(typed)}">
        <select id="odW" aria-label="Importanța">${[1, 2, 3].map(w => `<option value="${w}">${AGENDA_WEIGHTS[w]}</option>`).join('')}</select><button class="od-go">${icon('plus')}<span>Adaugă</span></button></form>`}
      <h2 class="od-h">${V.lines.length ? `${open.length} ${open.length === 1 ? 'lucru' : 'lucruri'} de discutat${V.lines.length > open.length ? ` · ${V.lines.length - open.length === 1 ? '1 discutat' : (V.lines.length - open.length) + ' discutate'}` : ''}` : 'Nimic pe ordinea de zi încă'}</h2>
      ${V.lines.length ? `<div class="od-list">${V.lines.map(a => line(P, a)).join('')}</div>` : `<p class="od-hint">${past ? 'La această întâlnire nu a fost scris nimic.' : 'Scrie mai sus primul lucru. Liderii pot adăuga și de pe telefon, din Planificare.'}</p>`}
      ${V.left.length && !past ? `<h2 class="od-h">Rămase de la întâlnirile dinainte<button data-act="bringAll">Adu-le pe toate</button></h2><div class="od-list left">${V.left.map(a => line(P, a, { day: a.day })).join('')}</div>` : ''}
      ${DV.open.length && !past ? `<h2 class="od-h">${DV.open.length === 1 ? '1 decizie încă deschisă' : DV.open.length + ' decizii încă deschise'}${DV.late ? ` · ${DV.late} cu termenul trecut` : ''}${DV.closed ? `<span class="od-hn">${DV.closed === 1 ? '1 închisă' : DV.closed + ' închise'} în ultimele 5 săptămâni</span>` : ''}</h2><div class="od-list dec">${DV.open.map(decision).join('')}</div>`
        : DV.closed && !past ? `<h2 class="od-h">Decizii</h2><p class="od-hint">Nicio decizie deschisă. ${DV.closed === 1 ? '1 a fost închisă' : DV.closed + ' au fost închise'} în ultimele 5 săptămâni.</p>` : ''}
      ${c.pulseOn ? `<h2 class="od-h">Ce au spus oamenii după program</h2>${c.pulseNote ? `<p class="od-hint">${esc(c.pulseNote)}</p>` : cards.length ? cards.map(x => pulse(x, V.lines)).join('') : '<p class="od-hint">Niciun program de la întâlnirea trecută încoace.</p>'}` : ''}
      ${rounds.length || c.roundsNote ? `<h2 class="od-h">Feedbackul după program</h2>${c.roundsNote ? `<p class="od-hint">${esc(c.roundsNote)}</p>` : ''}${rounds.map(x => fbCard(x, V.lines)).join('')}` : ''}
      ${c.below || ''}
    </div></div>`;
  root.querySelector('.od-scroll').scrollTop = keep;

  const item = el => { const L = el.closest('.od-l'), d = L.dataset.day || day, a = (L.dataset.day ? V.left : V.lines).find(x => x.id === L.dataset.id); return { a, d }; };
  const send = o => c.op(o);
  const ask = (title, html, ok, okText) => c.act.dialog(title, html, ok, okText);
  const people = (P.volunteers || []).filter(v => v.name).sort((a, b) => a.name.localeCompare(b.name, 'ro'));   // a task and an objective keep the person's id, as everywhere in Planificare
  const whoSel = `<select id="odP"><option value="">Alege omul (se poate și mai târziu)</option>${people.map(v => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join('')}</select>`;
  const nameOf = pid => people.find(v => v.id === pid)?.name || '', idOf = name => { const m = people.filter(v => v.name === name); return m.length === 1 ? m[0].id : ''; };   // two people with one name: never guessed
  const whoFor = pid => whoSel.replace(`value="${esc(pid)}"`, `value="${esc(pid)}" selected`), decOf = el => DV.open.find(x => x.id === el.closest('[data-dec]').dataset.dec);
  const decForm = (d, hint) => `<label>Ce am hotărât<input id="odT" maxlength="400" value="${esc(d.text)}"></label>
        <div class="row"><label class="grow">Cine răspunde${d.who && !idOf(d.who) ? whoSel.replace('<option value="">', `<option value="=" selected>${esc(d.who)}</option><option value="">`) : whoFor(idOf(d.who || ''))}</label><label class="grow">Până când<input id="odD" type="date" value="${esc(d.due || '')}"></label></div>
        <p class="hint">${hint}</p>`;
  const decRead = (D, d) => { const pid = D.getElementById('odP').value; return { text: D.getElementById('odT').value.trim(), who: pid === '=' ? d.who : nameOf(pid), due: D.getElementById('odD').value }; };
  async function add(text, extra = {}) { const t = text.trim(); if (!t) return false; return send({ op: 'agendaItem', day, item: { id: newId(), text: t, by: c.by || '', ...extra } }); }

  const A = {
    prev: () => c.go(shift(day, -7)), nextW: () => c.go(shift(day, 7)), now: () => c.go(''),
    notes: () => c.act.meeting(V.meeting),
    done: el => { const { a } = item(el); send({ op: 'agendaItem', day, item: { id: a.id, done: !a.done } }); },
    weight: el => { const { a } = item(el), w = (a.weight || 1) % 3 + 1; send({ op: 'agendaItem', day, item: { id: a.id, weight: w } }); },
    plus: el => { const { a } = item(el); send({ op: 'agendaItem', day, item: { id: a.id }, plus: c.by || 'Calculatorul bisericii' }); },
    drop: el => { const { a, d } = item(el); send({ op: 'agendaItem', day: d, item: { id: a.id }, drop: true }).then(ok => { if (ok) c.toast('Rândul a fost scos. Îl poți aduce înapoi din istoric.'); }); },
    later: el => { const { a } = item(el); send({ op: 'agendaItem', day, item: { id: a.id }, to: shift(day, 7) }).then(ok => { if (ok) c.toast('Mutat la întâlnirea din ' + long(shift(day, 7)) + '.'); }); },
    bring: el => { const { a, d } = item(el); send({ op: 'agendaItem', day: d, item: { id: a.id }, to: day }); },
    bringAll: async () => { for (const a of V.left) if (!await send({ op: 'agendaItem', day: a.day, item: { id: a.id }, to: day })) break; },
    edit: el => { const { a } = item(el);
      ask('Rândul de pe ordinea de zi', `<label>Despre ce vorbim<input id="odT" maxlength="300" value="${esc(a.text)}"></label>
        <label>Lămurire (cine a cerut, ce s-a întâmplat)<textarea id="odN" rows="4" maxlength="1000">${esc(a.note || '')}</textarea></label>
        <label>Importanța<select id="odWe">${[1, 2, 3].map(w => `<option value="${w}"${w === (a.weight || 1) ? ' selected' : ''}>${AGENDA_WEIGHTS[w]}</option>`).join('')}</select></label>`,
      async () => (await send({ op: 'agendaItem', day, item: { id: a.id, text: root.ownerDocument.getElementById('odT').value, note: root.ownerDocument.getElementById('odN').value, weight: +root.ownerDocument.getElementById('odWe').value } })) || false); },
    task: el => { const { a } = item(el), D = root.ownerDocument;
      ask('Sarcină din ordinea de zi', `<label>Ce e de făcut<input id="odT" maxlength="300" value="${esc(a.text)}"></label>
        <div class="row"><label class="grow">Cine o face${whoSel}</label><label class="grow">Până când<input id="odD" type="date" min="${today}"></label></div>
        <p class="hint">Sarcina apare la „Sarcini” și, pe telefon, la omul ei.</p>`,
      async () => { const tid = newId(), text = D.getElementById('odT').value.trim(); if (!text) { c.toast('Scrie ce e de făcut.'); return false; }
        if (!await send({ op: 'saveTask', task: { id: tid, text, who: D.getElementById('odP').value, due: D.getElementById('odD').value, meeting: V.meeting, ...(a.note ? { notes: a.note } : {}) } })) return false;
        await send({ op: 'agendaItem', day, item: { id: a.id, task: tid } }); c.toast('Sarcina a fost făcută.'); }, 'Fă sarcina'); },
    goal: el => { const { a } = item(el), D = root.ownerDocument;
      ask('Obiectiv din ordinea de zi', `<label>Ce ne propunem<input id="odT" maxlength="200" value="${esc(a.text)}"></label>
        <div class="row"><label class="grow">Cine răspunde de el${whoSel}</label><label class="grow">Până când<input id="odD" type="date" min="${today}"></label></div>
        <p class="hint">Obiectivul apare la „Planul”. Acolo îi pui ținta și pașii.</p>`,
      async () => { const gid = newId(), text = D.getElementById('odT').value.trim(); if (!text) { c.toast('Scrie obiectivul.'); return false; }
        if (!await send({ op: 'saveGoal', goal: { id: gid, text, target: null, done: 0, unit: '', focus: '', owner: D.getElementById('odP').value, due: D.getElementById('odD').value } })) return false;
        await send({ op: 'agendaItem', day, item: { id: a.id, goal: gid } }); c.toast('Obiectivul a fost făcut.'); }, 'Fă obiectivul'); },
    decide: el => { const { a } = item(el), D = root.ownerDocument;
      ask('Decizie', decForm({ text: a.text }, 'Decizia rămâne pe ordinea de zi a fiecărei întâlniri până o închideți. Rândul se bifează ca discutat.'),
      async () => { const x = decRead(D, {}); if (!x.text) { c.toast('Scrie ce s-a hotărât.'); return false; }
        if (!await send({ op: 'decision', day, item: { id: newId(), ...x, line: a.id } })) return false;
        if (!a.done) await send({ op: 'agendaItem', day, item: { id: a.id, done: true } }); c.toast('Decizia a fost scrisă.'); }, 'Scrie decizia'); },
    decClose: el => { const d = decOf(el); send({ op: 'closeDecision', meeting: d.meeting, decision: d.id, day: today }).then(ok => { if (ok) c.toast('Decizia a fost închisă. Rămâne scrisă la întâlnirea ei.'); }); },
    decDrop: el => { const d = decOf(el); send({ op: 'decision', meeting: d.meeting, item: { id: d.id }, drop: true }).then(ok => { if (ok) c.toast('Decizia a fost scoasă. O poți aduce înapoi din istoric.'); }); },
    decEdit: el => { const d = decOf(el), D = root.ownerDocument;
      ask('Decizie', decForm(d, `Hotărâtă la „${esc(d.title)}”, ${esc(short(d.date))}.`), async () => { const x = decRead(D, d); if (!x.text) { c.toast('Scrie ce s-a hotărât.'); return false; }
        return (await send({ op: 'decision', meeting: d.meeting, item: { id: d.id, ...x } })) || false; }); },
    decTask: el => { const d = decOf(el), D = root.ownerDocument;
      ask('Sarcină din decizie', `<label>Ce e de făcut<input id="odT" maxlength="300" value="${esc(d.text.slice(0, 300))}"></label>
        <div class="row"><label class="grow">Cine o face${whoFor(idOf(d.who))}</label><label class="grow">Până când<input id="odD" type="date" value="${esc(d.due || '')}"></label></div>
        <p class="hint">Când sarcina e făcută, decizia arată asta aici și o puteți închide.</p>`,
      async () => { const tid = newId(), text = D.getElementById('odT').value.trim(); if (!text) { c.toast('Scrie ce e de făcut.'); return false; }
        if (!await send({ op: 'saveTask', task: { id: tid, text, who: D.getElementById('odP').value, due: D.getElementById('odD').value, meeting: d.meeting } })) return false;
        await send({ op: 'decision', meeting: d.meeting, item: { id: d.id, task: tid } }); c.toast('Sarcina a fost făcută.'); }, 'Fă sarcina'); },
    openTask: () => c.act.tasks(), openGoal: () => c.act.goals(),
    fromFb: el => { const card = rounds.find(x => x.id === el.closest('.od-pc').dataset.round), x = card && agendaPoint(card, el.dataset.k, fbWhen(card)); if (!x) return;
      add(x.text, { note: x.note, from: x.from, ...(x.weight ? { weight: x.weight } : {}) }).then(ok => { if (ok) c.toast('E pe ordinea de zi.'); }); },
    fromPulse: el => { const card = cards.find(x => x.service === el.closest('.od-pc').dataset.svc), q = card?.texts.find(x => x.id === el.dataset.q), t = q?.lines[+el.dataset.i]; if (!t) return;
      add(t.slice(0, 300), { note: `${q.name} · ${card.title}, ${short(card.date)}`, from: { kind: 'puls', service: card.service, q: q.id } }).then(ok => { if (ok) c.toast('E pe ordinea de zi.'); }); },
  };
  root.onclick = e => { const b = e.target.closest('[data-act]'); if (b && root.contains(b) && !b.disabled && A[b.dataset.act]) A[b.dataset.act](b); };
  const f = root.querySelector('#odAdd');
  if (f) f.onsubmit = async e => { e.preventDefault(); const inp = root.querySelector('#odNew'), w = +root.querySelector('#odW').value, t = inp.value; if (!t.trim()) return inp.focus();
    inp.value = ''; if (!await add(t, w > 1 ? { weight: w } : {})) { const again = root.querySelector('#odNew'); if (again) again.value = t; } else root.querySelector('#odNew')?.focus(); };
  root.querySelector('#odDay').onchange = e => c.act.meetDay(+e.target.value);
}
