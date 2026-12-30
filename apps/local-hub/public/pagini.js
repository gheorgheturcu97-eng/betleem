// 📄 Paginile de lucru ale liderilor (22 dec. 2026). The look and the way of working are the ones the owner chose (his prototype
// „Reverb · Planificare”): a page is written like a document, row by row; Enter makes a new row, „/” picks its kind, the handle
// drags it. What is different from the prototype is only where the data lives: in Reverb. A row „sarcină / obiectiv / eveniment”
// IS the church's task, goal or leaders' meeting (the same one Planificare shows), and the calendar also shows the programs and
// the work sessions. The pure part is in /pagini-core.js.
import { connect } from '/client.js';
import { TYPES as types, VIEWS as views, REF, TEMPLATES, modelOf, rowsOf, itemsFor, saveOp, deleteOp, rawOp, canon, whoId, statsOf, datedOf, upcomingOf, boardOf, bornOf, originOf, roadOf, isoDay as iso } from '/pagini-core.js';
import { retroYears, retroYear, retroFind } from '/retro-core.js';   // 🗄 the years that passed, read from what the plan already holds
import { STAGE_CARD, churchProfile, PAGE_FONTS, PAGE_SIZES, nextMeetDay, teamLinesOn, AGENDA_WEIGHTS, yearRowsOf } from '/core/plan.js';   // what the card of a stage holds: the same list the computer keeps by
import { stagesOf, smartCheck, SWOT, swotHints, goalReview } from '/analyze-core.js';   // the church's road of discipleship and the SMART check, the same ones Planificare uses
import { paths, icon, cover } from '/atelier.js';   // the same icons as Planificare, and the cover of a document
import { NAV, topHTML, sideHTML, libraryDocs, syncState, churchMenu, churchAnswer, meMenu, wire, MODULE_URL } from '/rv-shell.js';   // 🧭 the shell: the same header and places as Planificare

const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
paths.service = paths.event; paths.session = paths.note; paths.analysis = paths.bars || paths.goal;
const btn = (a, t = '', ic = '', cl = '', label = '') => '<button type="button" class="' + cl + '" data-act="' + a + '" ' + (label ? 'aria-label="' + esc(label) + '" title="' + esc(label) + '"' : '') + '>' + (ic ? icon(ic) : '') + t + '</button>';
const gap = '<span class="space"></span>', uid = () => crypto.randomUUID();
const now = new Date(), today = iso(now), toD = d => new Date(d + 'T12:00:00'), fmt = (d, long = false) => d ? toD(d).toLocaleDateString('ro-RO', { day: 'numeric', month: long ? 'long' : 'short' }) : '', monthName = d => d.toLocaleDateString('ro-RO', { month: 'long', year: 'numeric' }).replace(/^./, x => x.toUpperCase());
const FIXED = { service: 'Program', session: 'Sesiune de lucru' };

// ---- the data: the church's plan (P), and what the leaders see of it (M) ------------------------------------------------------
let P = null, M = { pages: [], loose: [], extra: [] }, church = '', leader = true;
let currentId = '', view = 'doc', month = new Date(now), active = '', who = '', pageF = '', status = '', stageF = '', undo = [], timer, believed = {};
try { currentId = localStorage.getItem('rv-pagini-cur') || ''; } catch { /* a private window */ }
const cur = () => M.pages.find(p => p.id === currentId) || M.pages[0] || null;
const rows = () => rowsOf(M), pageOf = id => M.pages.find(p => p.items.some(i => i.id === id)), find = id => rows().find(i => i.id === id) || M.extra.find(i => i.id === id);
const dated = () => datedOf(M), ent = (type, id) => (P?.[REF[type]] || []).find(x => x.id === id) || null;
const people = () => [...new Set([...(P?.volunteers || []).map(v => v.name), ...rows().map(r => r.who)].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ro'));
let online = true, liveWas = null;
const liveOn = () => !!hub.state?.live && hub.state.live.item !== -1;
const hub = connect(s => { const c = s.church, l = !!s.live && s.live.item !== -1; if (c?.name && c.name !== church) { church = c.name; if (P) draw(); } else if (l !== liveWas && P && leader) top(); liveWas = l; },
  m => { if (m.type === 'planChanged') remote(); if (m.type === 'church') churchAnswer(m, hub); if (m.type === 'online' || m.type === 'offline') { online = m.type === 'online'; if (P && leader) top(); } });
// 🔒 Redesign, stage 2: the pages on the screen belong to one church (planChurch); a write for a church that is no longer the active one is refused by the computer
let planChurch = '';
const api = body => fetch('/api/plan', { method: body ? 'POST' : 'GET', headers: { 'x-pin': hub.pin(), 'content-type': 'application/json', ...(body && planChurch ? { 'x-church': planChurch } : {}) }, body: body ? JSON.stringify(body) : undefined })
  .then(async r => { const j = await r.json(); if (r.status === 409 && j.moved) setTimeout(remote, 0); if (!r.ok) throw new Error(j.error || 'Nu s-a salvat'); planChurch = r.headers.get('x-church') || planChurch; return j; });
function take(p) { P = p; leader = Array.isArray(p.log); M = modelOf(p); believed = Object.fromEntries((p.pages || []).map(x => [x.id, x.items.map(r => r.id)])); }
const typing = () => !!document.activeElement?.matches?.('.edit, .vedit');

// One change after another, in order. An op may be a function: it is read when its turn comes, from the plan as it is then
// (so two quick changes of the same task do not undo each other).
let chain = Promise.resolve(), waiting = 0, stale = false;
function send(...ops) {
  for (const o of ops) { waiting++; saved();
    chain = chain.then(async () => { const op = await (typeof o === 'function' ? o() : o); if (op) P = await api(op); })
      .catch(async e => { notify(e.message); undo = []; try { take(await api()); draw(); } catch { /* the computer does not answer: the next change says so again */ } })
      .finally(() => { waiting--; saved(); if (!waiting) settle(); }); }
  return chain;
}
function settle() {   // everything sent: what the computer kept is the truth (it may have cleaned something)
  if (typing() || dirty.size) return;
  const same = canon(modelOf(P)) === canon(M); take(P); if (!same) draw(); if (stale) remote();
}
async function remote() {   // somebody else changed the plan (another leader, Planificare in another window)
  if (waiting || typing() || dirty.size || modal.open) { stale = true; return; }
  stale = false; try { const p = await api(); if (waiting || typing() || dirty.size || modal.open) { stale = true; return; } const same = canon(modelOf(p)) === canon(M); take(p); if (!same) draw(); } catch { /* next time */ }
}
function saved() { const el = $('.saved'); if (!el) return; el.classList.toggle('busy', waiting > 0 || dirty.size > 0); el.querySelector('span').textContent = waiting > 0 || dirty.size > 0 ? 'Se salvează…' : 'Salvat'; }
/** the rows of a page, sent whole (after a row was added, moved, taken out or changed in place) */
function pageOp(pid) { const p = M.pages.find(x => x.id === pid); if (!p) return null; const op = { op: 'pageItems', id: pid, items: itemsFor(p.items), was: believed[pid] }; believed[pid] = p.items.map(r => r.id); return op; }

// what is being written, row by row: a text row is saved a moment after the last key; a task / goal / meeting when the row is left
const dirty = new Map();
function touch(row) {
  clearTimeout(dirty.get(row.id)); dirty.set(row.id, setTimeout(() => flush(row.id), REF[row.type] ? 1500 : 700)); saved();
}
function flush(id) {
  if (!dirty.has(id)) return; clearTimeout(dirty.get(id)); dirty.delete(id);
  const r = find(id); if (!r) return saved();
  if (!REF[r.type]) return void send({ op: 'pageLine', page: r.page, item: { id: r.id, text: r.text } });
  if (!r.text.trim()) { const e = ent(r.type, id); r.text = (r.type === 'event' ? e?.title : e?.text) || r.text; const el = document.querySelector('[data-id="' + id + '"] .edit'); if (el && el !== document.activeElement) el.textContent = r.text; return saved(); }
  const text = r.text; send(() => ent(r.type, id) ? saveOp(r.type, ent(r.type, id), { id, text }) : null);
}
const flushAll = () => { for (const id of [...dirty.keys()]) flush(id); };

// ---- drawing (as in the prototype) --------------------------------------------------------------------------------------------
const avatar = name => '<span class="avatar" style="background:' + ['#e3e7fb', '#d5f1e7', '#fcebd6', '#f4e1f3'][name.length % 4] + '">' + esc(name.split(' ').map(x => x[0]).join('').slice(0, 2)) + '</span>';
function notify(t, revert = false) { clearTimeout(timer); $('#toast').hidden = false; $('#toast').innerHTML = esc(t) + (revert ? btn('undo', 'Anulează') : ''); timer = setTimeout(() => $('#toast').hidden = true, 5500); }
// 🧭 the shell (29 Dec 2026): the global header, the eight places of Planificare, and the library of documents by folder
let sync = null, folds = {}, inspOn = false;
try { inspOn = localStorage.getItem('rv.doc.insp') === '1'; } catch { /* a private window */ }
const late = () => rows().filter(t => t.type === 'task' && !t.done && t.due && t.due < today).length;
function top() { $('#top').innerHTML = btn('burger', '', 'menu', 'burger rv-ibtn', 'Meniu') + topHTML({ church, module: 'plan', live: liveOn(), online, due: late() }); }
function sidebar() {
  top();
  $('#rail').innerHTML = sideHTML(railOn(), { sync });
  const li = (attr, label, ic, on, extra = '') => '<button type="button" class="rv-lib-item" ' + attr + (on ? ' aria-current="page"' : '') + '>' + icon(ic) + '<span>' + label + '</span>' + extra + '</button>';
  $('#lib').innerHTML = '<div class="rv-lib-head"><h2>Documente</h2>' + btn('new', '', 'plus', '', 'Document nou') + btn('help', '', 'more', '', 'Cum se lucrează aici') + '</div>'
    + li('data-act="v:vision"', 'Viziunea', 'goal', view === 'vision') + libraryDocs(M.pages.filter(p => p.id !== HOME), view === 'doc' ? cur()?.id || '' : '-', folds)
    + '<div class="rv-lib-cap">Arhivă</div>' + li('data-act="v:retro"', 'Retrospectiva anilor', 'year', view === 'retro')
    + '<div class="rv-lib-cap">Liste din documente</div>' + Object.entries(views).map(([v, n]) => li('data-act="v:' + v + '"', n, v, view === v, v === 'task' ? '<small>' + rows().filter(t => t.type === 'task' && !t.done).length + '</small>' : '')).join('')
    + '<div class="rv-lib-cap">În Planificare</div>' + li('data-rv="dn:plan:planul"', 'Planul anului', 'year') + li('data-rv="dn:plan:meet"', 'Întâlniri', 'feedback');
}
const leave = url => { flushAll(); chain.then(() => { location.href = url; }); };
const toPlan = dn => { try { if (dn) { localStorage.setItem('rv.dnav', dn); sessionStorage.setItem('rv.go', '1'); /* a place was asked for: Planificare does not open on its first page */ } } catch { /* fine */ } leave('/planning.html'); };
wire($('#top'), { mod: k => k === 'plan' ? toPlan('') : leave(MODULE_URL[k]), church: (v, b) => churchMenu(b, hub), search: () => search(), bell: () => toPlan('azi'),
  ai: () => { try { sessionStorage.setItem('rv.open', 'ai'); } catch { /* fine */ } toPlan(''); },
  me: (v, b) => meMenu(b, { role: (leader ? 'Lider' : 'Operator') + ' · pe acest calculator', rows: [
    { html: '<span style="flex:1">Aspect</span><select aria-label="Aspectul">' + options([['zi', 'Zi'], ['noapte', 'Noapte'], ['auto', 'Automat']], (v => v === 'noapte' || v === 'auto' ? v : 'zi')(window.rvTheme())) + '</select>', wire: el => { el.querySelector('select').onchange = e => window.rvTheme(e.target.value); } },
    '-', { n: 'Cum se lucrează aici', ic: 'book', run: () => document.querySelector('[data-act="help"]')?.click() }, { n: 'Tipărește sau salvează PDF', ic: 'print', run: () => window.print() },
    { n: 'Setări', ic: 'gear', run: () => leave('/control.html#setari') }] }) });
wire($('#rail'), { go: k => k === 'acasa' ? openHome() : k === 'doc' ? go('doc', cur()?.id === HOME ? M.pages.find(p => p.id !== HOME) || cur() : cur()) : toPlan(NAV.find(x => x.k === k).dn[0]) });
wire($('#lib'), { page: id => go('doc', M.pages.find(p => p.id === id)), dn: k => toPlan(k),
  fold: (name, b) => { folds[name] = b.getAttribute('aria-expanded') !== 'true'; sidebar(); } });
// 🛤 idee → obiectiv → viziune: the steps of the church's road a goal serves, and what grew out of an idea or a feedback
const ST = () => stagesOf(P || {}), stgNames = x => (x.stages || []).map(id => ST().find(s => s.id === id)?.name).filter(Boolean);
const some = (n, one, many) => n === 1 ? one : n + ' ' + many;
function grown(x) {
  if (!['idea', 'feedback'].includes(x.type)) return '';
  const b = bornOf(M, x.id), g = b.filter(r => r.type === 'goal').length, t = b.filter(r => r.type === 'task').length;
  return [g && some(g, 'obiectiv', 'obiective'), t && some(t, 'sarcină', 'sarcini')].filter(Boolean).join(', ');
}
const goalTag = x => x.target ? x.value + ' din ' + x.target + ' ' + (x.unit || '') : x.value + ' ' + (x.unit || '');
function line(x) {
  const meta = (x.who ? avatar(x.who) + '<span class="who">' + esc(x.who.split(' ')[0]) + '</span>' : '') + '<span class="due ' + (!x.done && x.due && x.due < today ? 'flag' : !x.done && x.due && x.due <= soonDay ? 'soon' : '') + '">' + (fmt(x.due) || '') + '</span>';
  const text = '<div contenteditable="plaintext-only" role="textbox" aria-label="' + types[x.type] + '" data-placeholder="Scrie sau apasă / pentru opțiuni" class="edit ' + (x.bold ? 'bold ' : '') + (x.italic ? 'italic ' : '') + (x.under ? 'under ' : '') + (x.font ? 'f-' + x.font : '') + '"' + (x.size || x.color ? ' style="' + (x.size ? 'font-size:' + x.size + 'px;' : '') + (x.color ? 'color:' + x.color : '') + '"' : '') + '>' + esc(x.text) + '</div>';
  const tag = x.type === 'event' ? [fmt(x.due, true), x.time, x.place].filter(Boolean).join(' · ') : x.type === 'goal' ? [goalTag(x), ...stgNames(x)].join(' · ') : types[x.type] + (grown(x) ? ' → ' + grown(x) : '');
  return '<div class="line ' + x.type + '" data-id="' + x.id + '">' + btn('move:' + x.id, icon('drag'), '', 'handle', 'Mută sau schimbă tipul') + (x.type === 'task' ? btn('tick:' + x.id, '', x.done ? 'check' : '', 'tick ' + (x.done ? 'done' : ''), x.done ? 'Redeschide' : 'Marchează gata') + text + btn('edit:' + x.id, meta, '', 'meta', 'Responsabil și termen') : ['head', 'note'].includes(x.type) ? text : btn('edit:' + x.id, '', x.type, 'typeicon', types[x.type]) + '<div class="info"><small>' + esc(tag) + '</small>' + text + '</div>' + (x.who ? btn('edit:' + x.id, avatar(x.who), '', 'meta', x.who) : '')) + btn('edit:' + x.id, '', 'more', 'more', 'Detalii') + '</div>';
}
// 🏔 the picture of a document is the document's own choice: soft ranges, a warm dawn, or none. Kept on this computer for now.
const FONTS = [['', 'Inter'], ['serif', 'Instrument Serif'], ['georgia', 'Georgia'], ['mono', 'Mono']], COLORS = [['', 'Culoarea obișnuită'], ['#e5484d', 'Roșu'], ['#d9822b', 'Portocaliu'], ['#b7891f', 'Galben'], ['#2f9e63', 'Verde'], ['#3f7fbf', 'Albastru'], ['#6b57d6', 'Violet'], ['#6b7280', 'Gri']];
const soonDay = iso(new Date(now.getTime() + 2 * 864e5)), HOME = 'acasa-document';   // 🏠 the leaders' home document: one page, opened from Acasă
const COVERS = ['munti', 'zori', 'none'];
const coverOf = id => { let v = ''; try { v = localStorage.getItem('rv.doc.cover.' + id) || ''; } catch { /* fine */ } return COVERS.includes(v) ? v : 'munti'; };
const TINT = ['#7C8CE0', '#5DBB8A', '#E6B25A', '#A77BDE'];
const ved = (k, text, cls, label, ph) => '<div class="vedit ' + cls + '" contenteditable="plaintext-only" role="textbox" aria-label="' + label + '" data-prof="' + k + '" data-placeholder="' + ph + '">' + esc(text) + '</div>';
/** 🧭 „Viziunea”: a document made of what the church already has (the vision and the mission from „Cum lucrăm noi”, the steps
 *  of its road with the goals that serve each). Written in place; a direction opens its goals. Nothing is kept twice. */
function visionDoc() {
  const pr = churchProfile(P), R = roadOf(M, ST()), yr = P.year?.year || now.getFullYear();
  const dirs = R.stages.map((s, i) => { const st = ST().find(x => x.id === s.id) || {}, n = s.goals.length;
    return '<button type="button" class="rv-strategy-row" data-act="vstage:' + s.id + '" style="--strategy-color:' + (st.color && st.color !== '#888' ? st.color : TINT[i % TINT.length]) + '"><span class="rv-strategy-index">' + String(i + 1).padStart(2, '0') + '</span><span><span class="rv-strategy-title">' + esc(s.name) + '</span><span class="rv-strategy-description">' + esc(st.desc || s.goals[0]?.text || 'Niciun obiectiv încă pentru acest pas.') + '</span></span><span class="rv-strategy-meta">' + (n ? some(n, 'un obiectiv', 'obiective') : '') + '</span></button>'; }).join('');
  $('#body').innerHTML = '<div class="layout"><div class="paper vision"><div class="hero big">' + cover('munti') + '<small>' + esc([church, yr].filter(Boolean).join(' · ')) + '</small><h1>Viziunea noastră</h1>' + ved('vision', pr.vision || hub.state?.church?.vision || '', 'lede', 'Viziunea', 'Scrie aici viziunea bisericii, într-o frază.') + '</div><i class="rule"></i>'
    + '<h2 class="sec">Misiune</h2>' + ved('mission', pr.mission, 'body', 'Misiunea', 'Scrie aici misiunea bisericii.')
    + '<h2 class="sec">Direcții strategice</h2>' + (dirs ? '<div class="dirs">' + dirs + '</div>' : '<p class="quiet">Pașii drumului se aleg în Planificare, la „Cum lucrăm noi”.</p>')
    + (pr.values.length ? '<h2 class="sec">Valori</h2><p class="vals">' + pr.values.map(v => '<span>' + esc(v) + '</span>').join('') + '</p>' : '') + '</div></div>';
}
/** 🏠 under the text of the home page: what waits, the most urgent first. The same lines, tasks and programs as in Planificare. */
function homeLists() {
  const c = cur(), day = churchProfile(P).on.includes('ordinea') ? nextMeetDay(P, today) : '', far = iso(new Date(now.getTime() + 28 * 864e5));
  const lines = day ? teamLinesOn(P, day).filter(a => !a.done).sort((a, b) => (b.weight || 1) - (a.weight || 1)) : [], tone = d => !d ? '' : d < today ? 'late' : d <= soonDay ? 'soon' : '';
  const tasks = rows().filter(x => x.type === 'task' && !x.done && x.page !== c.id).sort((a, b) => (a.due || '9').localeCompare(b.due || '9')), svc = M.extra.filter(x => x.type === 'service' && x.due >= today && x.due <= far).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);
  const row = (act, text, side, cl) => '<button type="button" class="hrow ' + cl + '" data-act="' + act + '"><span>' + esc(text) + '</span><small>' + esc(side) + '</small></button>', none = t => '<p class="quiet">' + t + '</p>';
  return '<div class="hlists">' + (day ? '<h2>Ordinea de zi, ' + fmt(day, true) + '</h2>' + (lines.map(a => row('plan:ord', a.text, AGENDA_WEIGHTS[a.weight || 1], (a.weight || 1) === 3 ? 'late' : a.weight === 2 ? 'soon' : '')).join('') || none('Nimic încă. Selectează un rând de mai sus și alege „Ordinea de zi”.')) : '')
    + '<h2>De făcut</h2>' + (tasks.slice(0, 12).map(x => row('edit:' + x.id, x.text, [x.who.split(' ')[0], x.due && fmt(x.due)].filter(Boolean).join(' · '), tone(x.due))).join('') || none('Nicio altă sarcină deschisă.')) + (tasks.length > 12 ? btn('v:task', 'Toate sarcinile (' + tasks.length + ')', '', 'end') : '')
    + '<h2>Programele care vin</h2>' + (svc.map(x => row('open:' + x.id, x.text, [fmt(x.due), x.time].filter(Boolean).join(' · '), '')).join('') || none('Niciun program în următoarele patru săptămâni.')) + '</div>';
}
function paper() {
  const c = cur();
  if (!c) { $('#body').innerHTML = '<div class="gate"><h1>Prima pagină</h1><p>O pagină e ca un document: scrii, iar în text pui sarcini, întâlniri, obiective, idei și feedback. Reverb le adună singur în liste și în calendar.</p>' + btn('new', 'Pagină nouă', 'plus', 'primary') + '</div>'; return; }
  const home = c.id === HOME, cv = home ? 'none' : coverOf(c.id);
  const pr = churchProfile(P), Y = P.year || {}, vis = pr.vision || Y.vision || '', mis = pr.mission || Y.mission || '';
  const strip = !home ? '' : '<button type="button" class="homevis" data-act="v:vision" title="Deschide viziunea ca s-o scrii sau s-o schimbi"><small>Viziunea bisericii' + (Y.theme ? ' · ' + esc(Y.year || '') : '') + '</small>' + (Y.theme ? '<b>' + esc(Y.theme) + '</b>' : '') + '<span>' + esc(vis || 'Scrie viziunea bisericii') + '</span>' + (mis ? '<em>Misiunea: ' + esc(mis) + '</em>' : '') + (ST().length ? '<i>' + ST().map(s => esc(s.name)).join(' → ') + '</i>' : '') + '</button>';
  const bar = '<div class="tools">' + '<select id="fmStyle" aria-label="Stilul rândului" title="Stilul rândului">' + options([['note', 'Text'], ['head', 'Titlu']], 'note') + '</select><select id="fmFont" aria-label="Fontul" title="Fontul">' + options(FONTS, '') + '</select><select id="fmSize" aria-label="Mărimea" title="Mărimea literei">' + options([['', 'Mărime'], ...PAGE_SIZES.map(n => [String(n), String(n)])], '') + '</select>'
    + btn('format:bold', '<b>B</b>', '', '', 'Aldin') + btn('format:italic', '<i>I</i>', '', '', 'Cursiv') + btn('format:under', '<u>U</u>', '', '', 'Subliniat') + '<span class="swatches" role="group" aria-label="Culoarea textului">' + COLORS.map(([c, n]) => '<button type="button" data-act="format:color:' + c + '" title="' + n + '" aria-label="Culoare: ' + n + '"' + (c ? ' style="--sw:' + c + '"' : ' class="none"') + '></button>').join('') + '</span><i class="divider"></i>' + ['task', 'event', 'goal', 'idea', 'feedback'].map(t => btn('type:' + t, t === 'event' ? 'Calendar' : types[t], t)).join('') + '</div>';
  $('#body').innerHTML = '<div class="layout' + (inspOn ? ' insp' : '') + '"><div class="paper' + (home ? ' home' : '') + '">' + (home ? bar + strip : '') + '<div class="hero' + (cv === 'none' ? ' plain' : '') + '">' + (cv === 'none' ? '' : cover(cv)) + '<small>' + esc([church, c.tag].filter(Boolean).join(' · ')) + '</small><h1 data-act="rename" tabindex="0" title="Redenumește documentul">' + esc(c.title) + '</h1>' + (home ? '' : btn('cover', '', 'image', 'covbtn', 'Imaginea documentului: schimbă sau scoate')) + '</div>' + (home ? '' : bar) + '<div class="rows">' + c.items.map(line).join('') + '</div>' + btn('write', 'Scrie un rând sau tastează /', 'plus', 'end') + (home ? homeLists() : '') + '</div><section class="inspect"></section></div>';
  for (const el of document.querySelectorAll('.handle')) el.draggable = true;
  inspect();
}
function progress(x) { return '<button class="measure" data-act="edit:' + x.id + '"><span>' + esc(x.text) + '</span><div class="meter"><i style="width:' + (x.target ? Math.min(100, 100 * x.value / x.target) : 0) + '%"></i></div><div class="sub">' + (x.target ? x.value + ' / ' + x.target : x.value) + ' ' + esc(x.unit) + '</div></button>'; }
function stats(items, goals = items) {
  const s = statsOf(items, today);
  return '<div class="stats"><div class="ring" style="--value:' + s.pct + '%"><b>' + s.pct + '%</b></div><div><b>' + s.done + ' din ' + s.tasks + ' sarcini</b><small>' + (s.late ? s.late + ' cu termen depășit' : s.tasks === s.done && s.done ? 'Toate sunt gata' : 'finalizate') + '</small></div></div>' + goals.filter(x => x.type === 'goal').map(progress).join('');
}
function inspect() {
  if (!$('.inspect') || !cur()) return;
  $('.inspect').innerHTML = '<div class="part"><h3>Progresul paginii</h3>' + stats(cur().items) + '</div><div class="part">' + calendar(true) + '</div><h3>Urmează în biserică</h3>' + (upcomingOf(M, today).map(entry).join('') || '<p class="empty">Nimic în calendar deocamdată.</p>');
}
function entry(x) {
  const d = x.due && toD(x.due);
  return '<button class="entry" data-act="' + (x.fixed ? 'open:' : 'edit:') + x.id + '">' + (d ? '<span class="datebox"><strong>' + d.getDate() + '</strong><i>' + esc(d.toLocaleDateString('ro-RO', { month: 'short' })) + '</i></span>' : icon(x.type)) + '<span><b>' + esc(x.text || types[x.type]) + '</b><small>' + esc([x.time, x.who, x.fixed ? FIXED[x.type] : pageOf(x.id)?.title, x.type === 'goal' ? stgNames(x).join(', ') : grown(x) && '→ ' + grown(x)].filter(Boolean).join(' · ')) + '</small></span></button>';
}
function calendar(mini) {
  const y = month.getFullYear(), m = month.getMonth(), offset = (new Date(y, m, 1).getDay() + 6) % 7, total = new Date(y, m + 1, 0).getDate(), all = dated();
  return '<div class="flex"><h3>' + monthName(month) + '</h3>' + gap + btn('month:-1', '', 'left', 'arrow', 'Luna trecută') + btn('month:1', '', 'right', 'arrow', 'Luna următoare') + '</div><div class="' + (mini ? 'mini' : 'month') + '">' + (mini ? 'L M M J V S D' : 'Luni Marți Miercuri Joi Vineri Sâmbătă Duminică').split(' ').map(d => '<b>' + d + '</b>').join('') + Array.from({ length: Math.ceil((offset + total) / 7) * 7 }, (_, i) => {
    const num = i - offset + 1, d = iso(new Date(y, m, num)), set = all.filter(x => x.due === d);
    if (num < 1 || num > total) return '<div></div>';
    const c = (d === today ? 'today ' : '') + (set.length ? 'mark ' : '') + (mini && d === today ? 'chosen' : '');
    return mini ? '<button data-act="day:' + d + '" title="' + esc(set.map(x => x.text).join(' · ') || 'Adaugă în calendar') + '" class="' + c + '">' + num + '</button>' : '<div class="' + c + '" data-act="day:' + d + '">' + num + set.map(x => btn((x.fixed ? 'open:' : 'edit:') + x.id, esc((x.time || '') + ' ' + x.text), '', x.type, x.text)).join('') + '</div>';
  }).join('') + '</div>';
}
const options = (list, id) => list.map(([k, n]) => '<option value="' + esc(k) + '" ' + (k === id ? 'selected' : '') + '>' + esc(n) + '</option>').join('');
function board() {
  if (view === 'analysis') return analysis();
  const known = new Set(ST().map(e => e.id)), inStage = x => stageF === '-' ? !(x.stages || []).some(e => known.has(e)) : (x.stages || []).includes(stageF);
  const list = boardOf(M, view, { who, page: pageF, status, today }).filter(x => view !== 'goal' || !stageF || inStage(x)), held = rows().filter(x => x.page);
  $('#body').innerHTML = '<div class="wide"><h1>' + views[view] + '</h1>' + (view === 'event' ? calendar(false) : (view === 'all' ? '<div class="overview">' + stats(rows(), held.some(x => x.type === 'goal') ? held : rows().filter(x => x.type === 'goal').slice(0, 6)) + '</div><h2>Sarcini deschise</h2>' : view === 'goal' ? road() : '') + '<div class="flex filters"><select id="who" aria-label="Responsabil">' + options([['', 'Toată echipa'], ...people().map(n => [n, n])], who) + '</select><select id="pageF" aria-label="Pagina">' + options([['', 'Toate paginile'], ...M.pages.map(p => [p.id, p.title]), ['-', 'În afara paginilor']], pageF) + '</select>' + (view === 'task' ? Object.entries({ '': 'Toate', open: 'De făcut', late: 'Întârziate', done: 'Gata' }).map(([v, n]) => btn('filter:' + v, n, '', v === status ? 'active' : '')).join('') : '') + gap + btn('add:' + (view === 'all' ? 'task' : view), 'Adaugă', 'plus', 'outline') + '</div>' + (list.map(x => '<div class="flex">' + (x.type === 'task' ? btn('tick:' + x.id, '', x.done ? 'check' : '', 'tick ' + (x.done ? 'done' : ''), 'Schimbă starea') : '') + entry(x) + (x.type === 'goal' ? '<div class="score">' + progress(x) + '</div>' : '') + '</div>').join('') || '<p class="empty">Niciun rezultat aici.</p>')) + '</div>';
}
/** 🛤 „Drumul viziunii”, above the goals: each step of the church's road with the goals that serve it. A step with no goal is
 *  where nothing is planned for people at that point. A press on a step shows only its goals. */
function road() {
  const R = roadOf(M, ST()); if (!R.stages.length) return '';
  const cols = [...R.stages, ...(R.none.length ? [{ id: '-', name: 'Fără pas ales', goals: R.none }] : [])];
  if (stageF && !cols.some(c => c.id === stageF)) stageF = '';
  return '<h2>Drumul viziunii</h2><div class="road">' + cols.map(c => '<button type="button" data-act="stage:' + c.id + '" class="' + (stageF === c.id ? 'on' : '') + (c.goals.length ? '' : ' none') + '"><b>' + esc(c.name) + '</b><small>' + (c.goals.length ? some(c.goals.length, 'un obiectiv', 'obiective') : 'niciun obiectiv') + '</small>' + c.goals.slice(0, 3).map(g => '<span>' + esc(g.text) + '</span>').join('') + (c.goals.length > 3 ? '<span>și încă ' + (c.goals.length - 3) + '</span>' : '') + '</button>').join('') + '</div>' +
    (ST().find(s => s.id === stageF) ? stageCard(ST().find(s => s.id === stageF)) : '<p class="quiet roadnote">Apasă pe un pas ca să-i vezi fișa și obiectivele.</p>') +
    (R.ideas.length ? '<p class="quiet roadnote">' + some(R.ideas.length, 'O idee', 'idei') + ' din care nu a crescut încă nimic. ' + btn('v:idea', 'Vezi ideile', 'right') + '</p>' : '');
}
// 🪜 the card of a stage (the church's vision document): for whom, where, with what, how long, who coordinates
function stageCard(s) {
  const c = s.card || {}, n = STAGE_CARD.filter(([k]) => c[k]).length;
  return '<section class="fisa"><div class="flex"><h3>Fișa pasului „' + esc(s.name) + '”</h3>' + gap + btn('card:' + s.id, n ? 'Schimbă fișa' : 'Completează fișa', '', 'outline') + '</div>' + (s.desc ? '<p class="quiet">' + esc(s.desc) + '</p>' : '') +
    '<dl>' + STAGE_CARD.map(([k, label]) => '<div><dt>' + label + '</dt><dd class="' + (c[k] ? '' : 'empty') + '">' + (c[k] ? esc(c[k]) : 'necompletat') + '</dd></div>').join('') + '</dl></section>';
}
function stageWin(id) {
  const s = ST().find(x => x.id === id); if (!s) return; const c = s.card || {};
  dialog('Fișa pasului „' + s.name + '”', '<p class="quiet" style="margin:0">Scrie pe scurt. Ce lași gol rămâne „necompletat”.</p>' +
    STAGE_CARD.map(([k, label, hint]) => k === 'lead' ? field(label, k, c[k], 'text', 'list="names" maxlength="120" placeholder="' + esc(hint) + '"') + '<datalist id="names">' + options(people().map(n => [n, n])) + '</datalist>'
      : '<label>' + label + '<textarea name="' + k + '" rows="2" maxlength="400" placeholder="' + esc(hint) + '">' + esc(c[k] || '') + '</textarea></label>').join(''),
    v => { send({ op: 'saveStageCard', id, card: Object.fromEntries(STAGE_CARD.map(([k]) => [k, v[k] || ''])) }).then(draw); });
}
// 🗄 „Retrospectiva anilor” (30 Dec 2026): an archive to look into, on this computer only. Each past year with its theme, its days
// as they were planned, its documents word for word and its meetings. Nothing is written from here and no program is made.
let retroY = 0, retroQ = '';
const longDay = d => toD(d).toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, x => x.toUpperCase());
const many = (n, one, more) => n === 1 ? '1 ' + one : n + (n % 100 > 19 || (n && n % 100 === 0) ? ' de ' : ' ') + more;
function retroDays(Y) {
  const list = retroFind(Y.days, retroQ), months = [...new Set(list.map(d => d.day.slice(0, 7)))], of = (d, id) => d.cells.find(c => c.id === id)?.text || '';
  return list.length ? months.map(m => '<h3 class="rmonth">' + toD(m + '-01').toLocaleDateString('ro-RO', { month: 'long' }) + '</h3>' + list.filter(d => d.day.startsWith(m)).map(d => '<details class="rday"' + (retroQ ? ' open' : '') + '><summary><time>' + fmt(d.day) + '</time><span>' + esc(of(d, 'predica') || of(d, 'seria') || d.services[0]?.title || of(d, 'special') || 'Fără titlu scris') + '</span><small>' + esc(of(d, 'predicator')) + '</small></summary><div><b class="rdate">' + longDay(d.day) + '</b><dl>'
    + d.cells.map(c => '<dt>' + esc(c.name) + '</dt><dd>' + esc(c.text) + '</dd>').join('') + (d.services.length ? '<dt>În Reverb</dt><dd>' + d.services.map(s => esc(s.title)).join(', ') + '</dd>' : '') + '</dl></div></details>').join('')).join('')
    : '<p class="empty">' + (retroQ ? 'Nicio zi cu acest cuvânt.' : 'Pentru anul acesta nu e scrisă nicio zi în „Anul pe o pagină”.' + (Y.docs.length ? ' Ce s-a planificat e în documentele de mai jos.' : '')) + '</p>';
}
function retro() {
  const ys = retroYears(P, today); if (!ys.length) { $('#body').innerHTML = '<div class="gate"><h1>Retrospectiva anilor</h1><p>Aici se adună singuri anii care au trecut: ce ați scris în „Anul pe o pagină”, documentele fiecărui an și întâlnirile. Deocamdată nu e scris nimic.</p></div>'; return; }
  if (!ys.includes(retroY)) retroY = ys.find(y => y < now.getFullYear()) || ys[0];
  const Y = retroYear(P, yearRowsOf(P), retroY, today), top5 = l => l.slice(0, 8).map(x => esc(x.name) + (x.n > 1 ? ' <small>' + x.n + '</small>' : '')).join(', '), fact = (n, v) => v ? '<dt>' + n + '</dt><dd>' + v + '</dd>' : '';
  $('#body').innerHTML = '<div class="wide retro"><nav class="ryears" aria-label="Anul">' + ys.map(y => '<button type="button" data-act="ryear:' + y + '"' + (y === retroY ? ' aria-current="true"' : '') + '>' + y + '</button>').join('') + '</nav>'
    + '<h1>' + retroY + '</h1>' + (Y.theme ? '<p class="rtheme">' + esc(Y.theme) + '</p>' : '')
    + '<dl class="rfacts">' + fact('Scris', [Y.days.length && many(Y.days.length, 'zi', 'zile'), Y.docs.length && many(Y.docs.length, 'document', 'documente'), Y.meetings.length && many(Y.meetings.length, 'întâlnire', 'întâlniri')].filter(Boolean).join(', ')) + fact('Serii', top5(Y.series)) + fact('Au predicat', top5(Y.preachers)) + '</dl>'
    + '<div class="flex rhead"><h2>Zilele anului</h2>' + gap + '<input id="retroQ" type="search" value="' + esc(retroQ) + '" placeholder="Caută în zilele anului" aria-label="Caută în zilele anului"></div><div id="rdays">' + retroDays(Y) + '</div>'
    + (Y.meetings.length ? '<h2>Întâlnirile</h2>' + Y.meetings.map(m => '<details class="rday"><summary><time>' + fmt(m.day) + '</time><span>' + esc(m.title) + '</span></summary><div>' + (m.decisions.length ? '<b class="rdate">Ce s-a hotărât</b><ul>' + m.decisions.map(d => '<li>' + esc(d) + '</li>').join('') + '</ul>' : '') + (m.agenda.length ? '<b class="rdate">Ordinea de zi</b><ul>' + m.agenda.map(d => '<li>' + esc(d) + '</li>').join('') + '</ul>' : '') + (m.notes ? '<p class="rtext">' + esc(m.notes) + '</p>' : '') + '</div></details>').join('') : '')
    + (Y.docs.length ? '<h2>Ce ați scris în anul acesta</h2>' + Y.docs.map(d => '<details class="rday rdoc" data-doc="' + d.id + '"><summary><span>' + esc(d.title) + '</span><small>' + many(d.rows, 'rând', 'rânduri') + '</small></summary><div></div></details>').join('') : '') + '</div>';
}
/** a document of the archive is drawn when it is opened: word for word, only to read */
document.addEventListener('toggle', e => { const el = e.target; if (!el.open || !el.dataset?.doc) return; const p = M.pages.find(x => x.id === el.dataset.doc), box = el.lastElementChild; if (!p || box.firstChild) return;
  box.innerHTML = btn('doc:' + p.id, 'Deschide documentul ca să scrii în el', 'note', 'outline') + p.items.map(r => r.type === 'head' ? '<h4>' + esc(r.text) + '</h4>' : '<p class="rtext' + (r.bold ? ' b' : '') + (r.italic ? ' i' : '') + '">' + esc(r.text) + '</p>').join(''); }, true);
document.addEventListener('input', e => { if (e.target.id !== 'retroQ') return; retroQ = e.target.value; $('#rdays').innerHTML = retroDays(retroYear(P, yearRowsOf(P), retroY, today)); });
function draw() {
  active = '';
  if (!leader) { top(); $('#rail').innerHTML = sideHTML('doc'); $('#lib').innerHTML = ''; $('#bar').innerHTML = ''; $('#body').innerHTML = '<div class="gate"><h1>Doar pentru lideri</h1><p>Paginile de lucru le văd și le scriu doar liderii. Intră în Planificare cu PIN-ul de lider, apoi deschide din nou pagina aceasta.</p>' + btn('back', 'Înapoi la Planificare', 'left', 'outline') + '</div>'; return; }
  sidebar();
  $('#bar').innerHTML = '<span class="crumb">' + esc(view === 'doc' ? cur()?.tag || 'Documente' : view === 'vision' ? 'Viziune și strategie' : view === 'retro' ? 'Arhivă' : 'Documente') + '</span>' + icon('right') + '<strong class="truncate">' + esc(view === 'doc' ? cur()?.title || 'Documente' : view === 'vision' ? 'Viziunea' : view === 'retro' ? 'Retrospectiva anilor' : views[view]) + '</strong>' + gap + '<span class="saved">' + icon('check') + '<span>Salvat</span></span>' + btn('print', '', 'print', 'ghost', 'Tipărește sau salvează PDF') + (view === 'doc' && cur() ? btn('insp', '', 'side', 'ghost' + (inspOn ? ' active' : ''), 'Panoul din dreapta: progres, calendar, ce urmează') : '') + btn('create', 'Adaugă', 'plus', 'primary');
  if (view === 'doc') paper(); else if (view === 'vision') visionDoc(); else if (view === 'retro') retro(); else board();
  saved();
}
function go(v, p = cur()) { flushAll(); currentId = p?.id || ''; try { localStorage.setItem('rv-pagini-cur', currentId); } catch { /* fine */ } view = v; who = ''; pageF = ''; status = ''; $('#work').classList.remove('menu'); draw(); $('main').scrollTo(0, 0); }

/** 🏠 the home document is made the first time somebody opens Acasă; after that it is a page like the others */
function homePage() {
  if (M.pages.some(x => x.id === HOME)) return;
  const page = { id: HOME, title: 'Acasă', tag: 'Acasă', items: [{ id: uid(), type: 'head', text: 'De rezolvat săptămâna asta' }, { id: uid(), type: 'note', text: '' }] };
  M.pages.unshift({ ...page, items: page.items.map(r => ({ ...r, page: HOME })) }); believed[HOME] = page.items.map(r => r.id); send({ op: 'savePage', page });
}
const openHome = () => { homePage(); go('doc', M.pages.find(p => p.id === HOME)); };
const railOn = () => view === 'doc' && cur()?.id === HOME ? 'acasa' : 'doc';

// ---- windows ------------------------------------------------------------------------------------------------------------------
const modal = $('#modal');
function dialog(title, content, submit, extra = '') {
  modal.innerHTML = '<div class="flex"><h2>' + esc(title) + '</h2>' + gap + btn('close', '', 'close', '', 'Închide') + '</div><form>' + content + (submit ? '<div class="foot">' + extra + gap + btn('close', 'Renunță') + '<button class="primary">Salvează</button></div>' : '') + '</form>';
  modal.querySelector('form').onsubmit = e => { e.preventDefault(); if (!submit) return; const data = Object.fromEntries(new FormData(e.target)); if (submit(data) !== false) modal.close(); };
  if (!modal.open) modal.showModal();
  modal.querySelector('textarea,input:not([type=hidden])')?.focus();
}
modal.addEventListener('close', () => { if (stale) remote(); });
const field = (label, k, v = '', type = 'text', attrs = '') => '<label>' + label + '<input name="' + k + '" type="' + type + '" value="' + esc(v) + '" ' + attrs + '></label>';
const select = (label, k, opts, v) => '<label>' + label + '<select name="' + k + '">' + options(opts, v) + '</select></label>';
function choose(id = '', add = false) {
  dialog(id ? 'Transformă rândul' : 'Adaugă în pagină', '<div class="menu">' + Object.keys(types).map(t => btn('convert:' + t + ':' + id, types[t], t)).join('') + '</div>' + (add ? btn('new', 'Pagină nouă', 'doc', 'end') : '') + (id ? '<div class="flex">' + btn('up:' + id, 'Mai sus') + btn('down:' + id, 'Mai jos') + gap + btn('remove:' + id, 'Șterge', '', 'danger') + '</div>' : ''));
}
function newPage(edit = false) {
  const c = cur(); if (edit && !c) return;
  dialog(edit ? 'Detaliile paginii' : 'Pagină nouă', field('Titlu', 'title', edit ? c.title : '', 'text', 'required maxlength="95"') + field('Categorie', 'tag', edit ? c.tag : 'Planificare', 'text', 'maxlength="60"') + (edit ? '' : '<label>Pornește de la<select name="template"><option value="">Pagină liberă</option>' + Object.keys(TEMPLATES).map(t => '<option>' + t + '</option>').join('') + '</select></label>'), v => {
    if (!v.title.trim()) return false;
    flushAll();
    if (edit) {
      const was = { id: c.id, title: c.title, tag: c.tag }; Object.assign(c, { title: v.title.trim(), tag: v.tag.trim() });
      send({ op: 'savePage', page: { id: c.id, title: c.title, tag: c.tag } }); undo.push(() => { const p = M.pages.find(x => x.id === was.id); if (p) Object.assign(p, was); send({ op: 'savePage', page: was }); });
      draw(); return;
    }
    const note = () => ({ id: uid(), type: 'note', text: '' }), items = v.template ? TEMPLATES[v.template].flatMap(h => [{ id: uid(), type: 'head', text: h }, note()]) : [note()];
    const page = { id: uid(), title: v.title.trim(), tag: v.tag.trim(), items: items.map(r => ({ ...r })) };
    M.pages.unshift({ ...page, items: page.items.map(r => ({ ...r, page: page.id })) }); believed[page.id] = page.items.map(r => r.id);
    send({ op: 'savePage', page }); undo.push(() => { M.pages = M.pages.filter(p => p.id !== page.id); send({ op: 'deletePage', id: page.id }); go(M.pages.length ? 'doc' : 'all'); });
    go('doc', M.pages[0]); focus(page.items.find(i => i.type === 'note').id);
  }, edit ? btn('dropPage', 'Șterge pagina', '', 'danger') : '');
}
function dropPage() {
  const c = cur(); if (!c) return;
  const held = c.items.filter(r => REF[r.type]).length;
  if (!confirm('Ștergi pagina „' + c.title + '”?' + (held ? ' Sarcinile, obiectivele și întâlnirile din ea rămân în listele bisericii.' : ''))) return;
  flushAll(); const index = M.pages.indexOf(c), id = c.id;
  send(() => { const raw = (P.pages || []).find(p => p.id === id); if (raw) undo.push(() => { send({ op: 'restorePage', page: structuredClone(raw), index }).then(() => { take(P); go('doc', M.pages.find(p => p.id === id)); }); }); return { op: 'deletePage', id }; });
  M.pages = M.pages.filter(p => p.id !== id); for (const r of c.items) if (REF[r.type]) M.loose.push({ ...r, page: '' });
  modal.close(); go(M.pages.length ? 'doc' : 'all', M.pages[0]); notify('Pagină ștearsă', true);
}
function details(x, type = x?.type || 'task', due = '', from = '', text = '') {
  const old = pageOf(x?.id) || (x ? null : cur()), convert = x && x.type !== type, t = x || {}, datedType = ['task', 'goal', 'event'].includes(type);
  const pageOpts = [...M.pages.map(p => [p.id, p.title]), ...(REF[type] ? [['', 'Fără pagină (doar în lista bisericii)']] : [])];
  if (!pageOpts.length) { notify('Fă întâi o pagină.'); return newPage(); }
  const fieldText = '<label>' + types[type] + '<textarea name="text" rows="3" required>' + esc(t.text) + '</textarea></label>';
  const html = fieldText + select('Pagină', 'page', pageOpts, old ? old.id : REF[type] ? '' : pageOpts[0][0]) +
    (['note', 'head'].includes(type) ? '' : '<div class="flex">' + field(type === 'feedback' ? 'De la' : 'Responsabil', 'who', t.who, 'text', 'list="names" maxlength="' + (type === 'task' ? 40 : 60) + '"') + (datedType ? field(type === 'event' ? 'Data' : 'Termen', 'due', due || t.due || (type === 'event' ? today : ''), 'date', type === 'event' ? 'required' : '') : '') + '</div><datalist id="names">' + options(people().map(n => [n, n])) + '</datalist>') +
    (['task', 'goal'].includes(type) ? select('Trimite la departamentul', 'dept', [['', 'Toată biserica'], ...(P.departments || []).map(d => [d.id, d.name])], t.dept || '') : '') +
    (type === 'event' ? '<div class="flex">' + field('Ora', 'time', t.time || '10:00', 'time', 'required') + field('Locul', 'place', t.place, 'text', 'maxlength="80"') + '</div>' : '') +
    (type === 'goal' ? '<div class="flex">' + field('Realizat', 'value', t.value || 0, 'number', 'min="0" required') + field('Țintă', 'target', t.target || 1, 'number', 'min="1" required') + field('Unitate', 'unit', t.unit || 'persoane', 'text', 'maxlength="30"') + '</div>' : '') +
    (type === 'task' ? select('Obiectiv asociat', 'goal', [['', 'Fără obiectiv'], ...rows().filter(i => i.type === 'goal' && i !== x).map(i => [i.id, i.text])], t.goal || '') : '') +
    (['note', 'head'].includes(type) ? '' : '<label>' + (type === 'event' ? 'Agendă și detalii' : type === 'goal' ? 'Cum măsurăm' : 'Notițe') + '<textarea rows="3" name="notes" maxlength="' + (type === 'goal' ? 200 : 2000) + '">' + esc(t.notes) + '</textarea></label>') +
    (x && !convert ? '<div class="flex">' + (pageOf(x.id) ? btn('goto:' + t.id, 'În pagină', 'note') : '') + btn('move:' + t.id, 'Transformă') + '</div>' : '') +
    (type === 'goal' && ST().length ? '<div class="cap">Ce pas din drumul uceniciei slujește</div><div class="stg">' + ST().map(e => btn('stg:' + e.id, esc(e.name), '', (t.stages || []).includes(e.id) ? 'on' : '')).join('') + '</div><input type="hidden" name="stages" value="' + esc((t.stages || []).join(',')) + '">' : '') +
    (type === 'goal' && x && !convert ? smartLine(x) + '<div id="gswot">' + swotBox(x) + '</div>' : '') +
    (x && ['feedback', 'idea', 'goal'].includes(x.type) && !convert ? '<div class="flex">' + (x.type === 'goal' ? '' : btn('aim:' + x.id, 'Fă un obiectiv', 'goal', 'outline')) + btn('follow:' + x.id, 'Creează o sarcină', 'task', 'outline') + '</div>' : '') +
    (x && !convert && originOf(M, x.id).length ? '<div class="cap">Vine din</div>' + originOf(M, x.id).map(entry).join('') : '') +
    (x && !convert && bornOf(M, x.id).length ? '<div class="cap">' + (x.type === 'goal' ? 'Sarcinile lui' : 'Ce a crescut de aici') + '</div>' + bornOf(M, x.id).map(entry).join('') : '');
  dialog((convert ? 'Transformă în ' : x ? '' : 'Adaugă · ') + types[type], html, v => {
    if (!v.text.trim()) return false;
    if (['task', 'goal'].includes(type) && whoId(P, v.who) === null) { notify('Alege responsabilul din lista oamenilor bisericii.'); modal.querySelector('[name=who]').focus(); return false; }
    if (convert && REF[x.type] && !confirm(types[x.type] + ' „' + x.text + '” iese din lista bisericii și rămâne aici ca ' + types[type].toLowerCase() + '. Continui?')) return false;
    apply(x, type, v, from); return true;
  }, x ? btn('remove:' + x.id, 'Șterge', '', 'danger') : '');
  if (from) {
    const src = find(from), form = modal.querySelector('form');
    if (pageOf(from)) form.elements.page.value = pageOf(from).id; form.elements.text.value = src.type === 'goal' ? '' : src.text;
    if (src.type === 'goal' && form.elements.goal) form.elements.goal.value = src.id;
  }
  if (text) modal.querySelector('form').elements.text.value = text;
}
/** 🎯 the SMART check of a goal, where the leader is looking at it: the five letters, and what the first missing one asks for */
function smartLine(x) {
  const g = ent('goal', x.id); if (!g) return '';
  const c = smartCheck(g, { tasks: P.tasks || [], year: P.year || null }), miss = c.letters.find(l => !l.ok);
  return '<div class="cap">SMART</div><div class="smart">' + c.letters.map(l => '<b class="' + (l.ok ? 'ok' : '') + '" title="' + esc(l.why) + '">' + l.k + '</b>').join('') + '<small>' + esc(miss ? miss.fix : 'Are tot ce îi trebuie.') + '</small></div>';
}
// ---- 🔎 23 Dec 2026: SWOT and SMART where the leader writes --------------------------------------------------------------------
// A goal carries its own short SWOT (what helps it, what holds it back), next to the SMART letters. The church's SWOT lines that
// touch it are offered as hints: a press takes one. Every change is saved at once, as the goal's own field.
const SW = [['s', 'Ce îl ajută'], ['w', 'Ce îl ține în loc'], ['o', 'Ce ocazie avem'], ['t', 'Ce îl poate opri']];
function swotBox(x) {
  const g = ent('goal', x.id); if (!g) return '';
  const own = g.swot || {}, hint = swotHints(P, g);
  return '<div class="cap">SWOT pentru acest obiectiv</div><div class="gswot">' + SW.map(([k, name]) => '<div class="' + k + '"><b>' + name + '</b>' +
    (own[k] || []).map((t, i) => '<span class="ln">' + esc(t) + btn('gsx:' + x.id + ':' + k + i, '', 'close', '', 'Scoate rândul') + '</span>').join('') +
    hint[k].map((t, i) => '<button type="button" class="hint" data-act="gsh:' + x.id + ':' + k + i + '" title="Din SWOT-ul bisericii. Apasă ca să-l iei.">' + icon('plus') + '<span>' + esc(t) + '</span></button>').join('') +
    '<input data-gsw="' + k + '" data-goal="' + x.id + '" maxlength="160" placeholder="Scrie și apasă Enter" aria-label="' + name + '"></div>').join('') + '</div>';
}
function goalSwot(id, change) {
  const g = ent('goal', id); if (!g) return;
  const sw = Object.fromEntries(['s', 'w', 'o', 't'].map(k => [k, [...(g.swot?.[k] || [])]])); change(sw);
  g.swot = sw; const r = find(id); if (r) r.swot = structuredClone(sw);
  send(() => { const cur = ent('goal', id); return cur ? { op: 'saveGoal', goal: { ...cur, swot: sw } } : null; });
  const box = $('#gswot'); if (box) box.innerHTML = swotBox({ id });
}
// the church's own SWOT, changed from a page (a selected word put in it) or from „Analiză”
let swText = '';
function swotPick(text) { swText = text; dialog('Pune în SWOT-ul bisericii', '<p class="quiet" style="margin:10px 0">„' + esc(text) + '”</p><div class="menu">' + SWOT.map(([k, n]) => btn('swadd:' + k, n, 'goal')).join('') + '</div>'); }
function swotSave(change) {
  return send(() => { const w = { s: [], w: [], o: [], t: [], ...structuredClone(P.swot || {}) }; return change(w) === false ? null : { op: 'saveSwot', swot: w }; }).then(() => { if (view === 'analysis' && !modal.open) draw(); });
}
/** 🔁 „Analiză”: every goal with its SMART letters and what it still asks for (found by itself, each time the plan is looked
 *  at), then the church's SWOT, where any line becomes a goal or a task. A leader decides one by one; nothing is made alone. */
let anaProps = [];
function analysis() {
  anaProps = goalReview(P);
  const dn = id => (P.departments || []).find(d => d.id === id)?.name || '', goals = rows().filter(r => r.type === 'goal');
  const cards = goals.map(g => { const c = smartCheck(ent('goal', g.id) || {}, { tasks: P.tasks || [], year: P.year || null }), todo = anaProps.map((p, i) => [p, i]).filter(([p]) => p.goal === g.id);
    return '<section class="acard"><div class="flex"><button type="button" class="atitle" data-act="edit:' + g.id + '">' + esc(g.text) + '</button>' + gap + (dn(g.dept) ? '<span class="adept">' + esc(dn(g.dept)) + '</span>' : '') +
      '<div class="smart">' + c.letters.map(l => '<b class="' + (l.ok ? 'ok' : '') + '" title="' + esc(l.why) + '">' + l.k + '</b>').join('') + '</div></div>' +
      (todo.length ? todo.map(([p, i]) => '<div class="aprop"><div><b>' + esc(p.title) + '</b><small>' + esc(p.text) + '</small></div>' + (p.task ? btn('ayes:' + i, 'Fă sarcină', 'task', 'outline') : btn('edit:' + g.id, 'Deschide', 'goal', 'outline')) + btn('ano:' + i, 'Nu acum') + '</div>').join('')
        : '<p class="quiet aok">' + icon('check') + 'Are tot ce îi trebuie.</p>') + '</section>'; }).join('');
  $('#body').innerHTML = '<div class="wide ana"><h1>' + views.analysis + '</h1><p class="quiet">Fiecare obiectiv trece singur prin SMART și prin SWOT, de fiecare dată când se schimbă ceva. Aici vezi ce îi lipsește și hotărăști ce devine sarcină.</p>' +
    '<h2>Obiectivele, unul câte unul</h2>' + (cards || '<p class="empty">Niciun obiectiv încă. Scrie unul într-o pagină sau fă-l dintr-un rând de SWOT.</p>') +
    '<h2>SWOT-ul bisericii</h2><div class="swgrid">' + SWOT.map(([k, n, h]) => '<section class="' + k + '"><h3>' + n + '</h3><small>' + esc(h) + '</small>' +
      (P.swot?.[k] || []).map(x => '<div class="swline"><span>' + esc(x.text) + '</span>' + btn('sw2:goal:' + x.id, '', 'goal', '', 'Fă un obiectiv din rând') + btn('sw2:task:' + x.id, '', 'task', '', 'Fă o sarcină din rând') + btn('swx:' + k + ':' + x.id, '', 'close', '', 'Scoate rândul') + '</div>').join('') +
      '<input data-sw="' + k + '" maxlength="240" placeholder="Scrie un rând și apasă Enter" aria-label="' + n + '"></section>').join('') + '</div></div>';
}
function anaDecide(i, yes) {
  const p = anaProps[i]; if (!p) return;
  send(...(yes && p.task ? [{ op: 'saveTask', task: p.task }] : []), { op: 'autoDone', key: p.key, ...(yes ? {} : { how: 'nu' }) }).then(() => { take(P); if (view === 'analysis' && !modal.open) draw(); });
  notify(yes ? 'Sarcină făcută. O găsești la Sarcini.' : 'Lăsat deoparte.');
}
// ✂ any word or line of a page becomes a task, a goal, an idea or a line of the church's SWOT: select it, then pick. The new
// row remembers the row it was taken from („Vine din”).
const selbar = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'selbar', hidden: true }));
let picked = null;
document.addEventListener('selectionchange', () => {
  const sel = getSelection(), node = sel.rangeCount && !sel.isCollapsed ? sel.anchorNode : null, el = (node?.nodeType === 1 ? node : node?.parentElement)?.closest?.('.paper .edit');
  const text = el && el.contains(sel.focusNode) ? sel.toString().replace(/\s+/g, ' ').trim() : '';
  if (!text || modal.open) { selbar.hidden = true; return; }
  picked = { text: text.slice(0, 200), row: el.closest('.line').dataset.id };
  if (selbar.hidden) selbar.innerHTML = '<span>Fă din asta</span>' + [['task', 'Sarcină'], ['goal', 'Obiectiv'], ['idea', 'Idee']].map(([t, n]) => btn('pick:' + t, n, t)).join('') + btn('pick:swot', 'SWOT', 'analysis') + (churchProfile(P).on.includes('ordinea') ? btn('pick:agenda', 'Ordinea de zi', 'check') : '');
  const r = sel.getRangeAt(0).getBoundingClientRect(); selbar.hidden = false;
  selbar.style.top = Math.max(8, r.top + scrollY - 48) + 'px'; selbar.style.left = Math.max(8, Math.min(innerWidth - selbar.offsetWidth - 8, r.left + scrollX)) + 'px';
});
selbar.addEventListener('pointerdown', e => e.preventDefault());   // the selection stays while a button is pressed

/** what the details window saved: a new row, a changed one, one turned into another kind, or one moved to another page */
function apply(x, type, v, from) {
  flushAll(); x = x && find(x.id);
  const was = x ? pageOf(x.id) : null, dest = M.pages.find(p => p.id === v.page) || null, convert = x && x.type !== type, fresh = !x || convert;
  const touched = [...new Set([was, dest].filter(Boolean))], before = touched.map(p => [p.id, p.items.map(r => ({ ...r }))]), looseBefore = M.loose.map(r => ({ ...r }));
  const oldEnt = x && REF[x.type] ? structuredClone(ent(x.type, x.id)) : null;
  const row = fresh ? { id: REF[type] || (x && REF[x.type]) || !x ? uid() : x.id, type, page: '' } : x;
  for (const k of ['who', 'due', 'time', 'place', 'unit', 'goal', 'notes', 'dept']) if (v[k] !== undefined) row[k] = String(v[k]).trim();
  row.text = v.text.trim(); if (type === 'goal') { row.value = Number(v.value) || 0; row.target = Number(v.target) || 0; if (v.stages !== undefined) row.stages = v.stages.split(',').filter(Boolean).slice(0, 4); } if (type === 'task') row.done = fresh ? false : !!x.done;
  if (fresh && x) for (const k of ['bold', 'italic', 'under', 'font', 'size', 'color']) if (x[k] && !REF[type]) row[k] = x[k];
  if (from) { row.source = from; if (find(from)?.type === 'goal' && type === 'task' && !row.goal) row.goal = from; }
  // its place: the same spot when it only changed kind, the end of the page it was sent to otherwise
  if (convert) { if (was) was.items[was.items.indexOf(x)] = row; else M.loose = M.loose.filter(r => r !== x); row.page = was?.id || ''; }
  const home = M.pages.find(p => p.items.includes(row)) || null;
  if (home !== dest) { if (home) home.items = home.items.filter(r => r !== row); else M.loose = M.loose.filter(r => r !== row); if (dest) dest.items.push(row); else if (REF[type]) M.loose.push(row); row.page = dest?.id || ''; }
  else if (!home && REF[type] && !M.loose.includes(row)) M.loose.push(row);
  const made = REF[type] && fresh, gone = convert && REF[x.type];
  if (REF[type]) { const r = { ...row }; if (type !== 'event') r.who = whoId(P, r.who) || ''; send(() => saveOp(type, made ? null : ent(type, r.id), r)); }
  send(...touched.map(p => pageOp(p.id)));
  if (gone) send(deleteOp(x.type, x.id));
  undo.push(() => {
    if (gone && oldEnt) send(rawOp(x.type, oldEnt));
    else if (REF[type] && !made && oldEnt) send(rawOp(type, oldEnt));
    for (const [pid, items] of before) { const p = M.pages.find(q => q.id === pid); if (p) p.items = items; }
    M.loose = looseBefore; send(...before.map(([pid]) => pageOp(pid)));
    if (made) send(deleteOp(type, row.id));
    send().then(() => { if (!typing()) { take(P); draw(); } });
  });
  if (view === 'doc' && dest) currentId = dest.id;
  if (view === 'event' && row.due) month = toD(row.due);
  draw(); if (view === 'doc') reveal(row.id); notify(dest ? 'Salvat în „' + dest.title + '”' : 'Salvat în lista bisericii', true);
}
function reveal(id) { document.querySelector('[data-id="' + id + '"]')?.scrollIntoView({ block: 'nearest' }); }
function focus(id) {
  const el = document.querySelector('[data-id="' + id + '"] .edit');
  if (!el) return;
  el.focus(); const sel = getSelection(); sel.selectAllChildren(el); sel.collapseToEnd(); reveal(id);
}
/** a change of the rows of one page (added, moved, taken out, changed in place), with its way back */
function change(page, mutate) {
  flushAll(); const before = page.items.map(r => ({ ...r })); mutate();
  send(pageOp(page.id)); undo.push(() => { const p = M.pages.find(q => q.id === page.id); if (!p) return; p.items = before; send(pageOp(p.id)); draw(); });
  if (undo.length > 35) undo.shift();
}
function insert(after = '', type = 'note', text = '') {
  const c = cur(); if (!c) return newPage();
  const x = { id: uid(), type, text, page: c.id }, i = c.items.findIndex(r => r.id === after);
  change(c, () => c.items.splice(i < 0 ? c.items.length : i + 1, 0, x)); draw(); focus(x.id);
}
function remove(id) {
  const x = find(id), o = pageOf(id); if (!x || x.fixed) return;
  if (!confirm(REF[x.type] ? 'Ștergi ' + types[x.type].toLowerCase() + ' „' + x.text + '”? Iese și din lista bisericii.' : 'Ștergi acest rând din „' + o.title + '”?')) return;
  if (!REF[x.type]) { change(o, () => { o.items = o.items.filter(r => r.id !== id); }); }
  else {
    flushAll(); const copy = structuredClone(ent(x.type, id)), before = o ? o.items.map(r => ({ ...r })) : null;
    if (o) { o.items = o.items.filter(r => r.id !== id); send(pageOp(o.id)); } else M.loose = M.loose.filter(r => r.id !== id);
    send(deleteOp(x.type, id));
    undo.push(() => { if (!copy) return; send(rawOp(x.type, copy)); const p = o && M.pages.find(q => q.id === o.id); if (p) { p.items = before; send(pageOp(p.id)); } send().then(() => { if (!typing()) { take(P); draw(); } }); });
  }
  modal.close(); draw(); notify('Rând șters', true);
}
function relocate(id, index) {
  const o = pageOf(id); if (!o) return; const from = o.items.findIndex(x => x.id === id);
  if (index < 0 || index >= o.items.length || from === index) return;
  change(o, () => o.items.splice(index, 0, ...o.items.splice(from, 1))); draw(); reveal(id);
}
function undoLast() {
  if (!undo.length) return notify('Nu sunt modificări de anulat');
  flushAll(); undo.pop()(); draw(); notify('Modificare anulată');
}
function tick(x) {
  const id = x.id, flip = () => { const r = find(id); if (!r) return; r.done = !r.done; const done = r.done; send(() => ent('task', id) ? saveOp('task', ent('task', id), { id, done }) : null); };
  flushAll(); flip(); undo.push(() => flip()); draw(); notify(find(id).done ? 'Sarcină finalizată' : 'Sarcină redeschisă', true);
}
function search() {
  dialog('Caută în biserică', '<input style="width:100%;margin:16px 0" placeholder="Pagină, persoană, sarcină…" aria-label="Caută"><div id="results"></div>');
  const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const inp = modal.querySelector('input'); inp.oninput = () => {
    const q = norm(inp.value); $('#results').innerHTML = M.pages.filter(d => norm(d.title).includes(q)).map(d => btn('doc:' + d.id, esc(d.title), 'note')).join('') + [...rows(), ...M.extra].filter(r => norm([r.text, r.notes, r.who, r.place].join(' ')).includes(q)).slice(0, 30).map(entry).join('') || 'Niciun rezultat.'; }; inp.oninput();
}

// ---- what the hands do --------------------------------------------------------------------------------------------------------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const [a, k, id] = b.dataset.act.split(':'), x = find(a === 'open' ? b.dataset.act.slice(5) : k);
  if (a === 'close') return modal.close();
  if (a === 'burger') return $('#work').classList.toggle('menu');
  if (a === 'insp') { inspOn = !inspOn; try { localStorage.setItem('rv.doc.insp', inspOn ? '1' : '0'); } catch { /* fine */ } return draw(); }
  if (a === 'cover') { const c = cur(); if (!c) return; try { localStorage.setItem('rv.doc.cover.' + c.id, COVERS[(COVERS.indexOf(coverOf(c.id)) + 1) % COVERS.length]); } catch { /* fine */ } return draw(); }
  if (a === 'vstage') { stageF = k; return go('goal'); }
  if (a === 'plan') return toPlan(k);
  if (a === 'back' || a === 'open') { flushAll(); return void chain.then(() => { location.href = '/planning.html'; }); }
  if (a === 'new' || a === 'rename') return newPage(a === 'rename');
  if (a === 'dropPage') return dropPage();
  if (a === 'search') return search();
  if (a === 'print') return window.print();
  if (a === 'ryear') { retroY = Number(k); retroQ = ''; retro(); return $('main').scrollTo(0, 0); }
  if (a === 'v') return go(k);
  if (a === 'doc') { modal.close(); return go('doc', M.pages.find(p => p.id === k)); }
  if (a === 'create') return choose('', true);
  if (a === 'move') return choose(k);
  if (a === 'undo') return undoLast();
  if (a === 'write') return insert();
  if (a === 'edit' && x) return details(x);
  if (a === 'pick') { const p = picked; selbar.hidden = true; if (!p) return; getSelection().removeAllRanges(); flushAll();
    if (k === 'agenda') { const day = nextMeetDay(P, today); send({ op: 'agendaItem', day, item: { id: uid(), text: p.text } }); return notify('Pus pe ordinea de zi a întâlnirii din ' + fmt(day, true) + '.'); }
    return k === 'swot' ? swotPick(p.text) : details(null, k, '', p.row, p.text); }
  if (a === 'swadd') { modal.close(); const t = swText; swotSave(w => { if (w[k].length >= 14) { notify('Sunt deja 14 rânduri acolo.'); return false; } w[k].push({ text: t }); }); return notify('Pus în SWOT-ul bisericii, la „' + SWOT.find(x => x[0] === k)[1] + '”.'); }
  if (a === 'gsx') return goalSwot(k, sw => { sw[id[0]].splice(Number(id.slice(1)), 1); });
  if (a === 'gsh') { const g = ent('goal', k), t = g && swotHints(P, g)[id[0]][Number(id.slice(1))]; return t ? goalSwot(k, sw => { if (sw[id[0]].length < 6) sw[id[0]].push(t); }) : undefined; }
  if (a === 'ayes' || a === 'ano') return anaDecide(Number(k), a === 'ayes');
  if (a === 'sw2') { const t = ['s', 'w', 'o', 't'].flatMap(q => P.swot?.[q] || []).find(l => l.id === id)?.text; return t ? details(null, k, '', '', t) : undefined; }
  if (a === 'swx') { if (!confirm('Scot rândul din SWOT-ul bisericii?')) return; return void swotSave(w => { w[k] = w[k].filter(l => l.id !== id); }); }
  if (a === 'follow') return details(null, 'task', '', k);
  if (a === 'aim') return details(null, 'goal', '', k);             // 🛤 an idea or a feedback becomes a goal that remembers it
  if (a === 'stg') { const h = modal.querySelector('[name=stages]'); if (!b.classList.contains('on') && modal.querySelectorAll('.stg .on').length >= 4) return notify('Cel mult patru pași.');
    b.classList.toggle('on'); h.value = [...modal.querySelectorAll('.stg .on')].map(e => e.dataset.act.slice(4)).join(','); return; }
  if (a === 'stage') { stageF = stageF === k ? '' : k; draw(); return; }
  if (a === 'card') return stageWin(k);
  if (a === 'goto') { modal.close(); const p = pageOf(k); if (!p) return; go('doc', p); return focus(k); }
  if (a === 'add') return details(null, k, id);
  if (a === 'filter') { status = k; draw(); return; }
  if (a === 'remove') return remove(k);
  if (a === 'up' || a === 'down') { modal.close(); const o = pageOf(k); if (!o) return; return relocate(k, o.items.indexOf(x) + (a === 'up' ? -1 : 1)); }
  if (a === 'format') return setFmt(k, id);
  if (a === 'type' || a === 'convert') {
    const r = find(a === 'type' ? active : id);
    if (a === 'type' && r && ['idea', 'feedback', 'goal'].includes(r.type) && k === 'task') return details(null, 'task', '', r.id);
    if (['note', 'head'].includes(k)) {
      modal.close(); if (!r) return insert('', k);
      if (!['note', 'head'].includes(r.type)) return details(r, k);
      change(pageOf(r.id), () => { r.type = k; }); draw(); return focus(r.id);
    }
    return details(r, k);
  }
  if (a === 'tick' && x) return tick(x);
  if (a === 'month') { month = new Date(month.getFullYear(), month.getMonth() + Number(k), 1); if (view === 'doc') inspect(); else draw(); return; }
  if (a === 'day') {
    const items = dated().filter(r => r.due === k);
    return dialog(fmt(k, true), items.map(entry).join('') + '<div class="flex">' + btn('add:event:' + k, 'Eveniment', 'plus', 'outline') + btn('add:task:' + k, 'Sarcină', 'plus', 'outline') + '</div>');
  }
  if (a === 'help') return dialog('Spațiul de lucru', '<p>Scrie în pagină. Enter adaugă un rând, Shift + Enter continuă paragraful. Apasă / pentru tipul rândului sau alege o comandă de deasupra paginii. Trage de mânerul din stânga pentru a muta rândul.</p><p>Sarcinile, obiectivele și întâlnirile puse aici sunt chiar cele din Planificare: le vezi și acolo. Programele și sesiunile de lucru apar singure în calendar. Paginile rămân pe acest calculator și le văd doar liderii.</p>' + btn('undo', 'Anulează ultima schimbare'));
});
// ✍️ the writing bar shows the row the cursor is in, and a choice in it changes that row
function setFmt(k, v) {
  const r = find(active); if (!r) return notify('Alege mai întâi un rând.');
  if (REF[r.type]) { toolsShow(); return notify('Fontul, mărimea și culoarea se pun pe text, titluri, idei și feedback.'); }
  change(pageOf(r.id), () => { if (k === 'color') r.color = v || ''; else if (k === 'font') r.font = PAGE_FONTS.includes(v) ? v : ''; else if (k === 'size') r.size = PAGE_SIZES.includes(Number(v)) ? Number(v) : 0; else r[k] = !r[k]; }); draw(); focus(r.id);
}
function toolsShow() { const r = find(active), T = $('.tools'); if (!r || !T) return; const txt = !REF[r.type];
  if ($('#fmStyle')) $('#fmStyle').value = r.type === 'head' ? 'head' : 'note'; if ($('#fmFont')) $('#fmFont').value = r.font || ''; if ($('#fmSize')) $('#fmSize').value = r.size ? String(r.size) : '';
  for (const k of ['bold', 'italic', 'under']) T.querySelector('[data-act="format:' + k + '"]')?.classList.toggle('active', txt && !!r[k]);
  for (const b of T.querySelectorAll('.swatches button')) b.classList.toggle('active', txt && (b.dataset.act.split(':')[2] || '') === (r.color || '')); }
document.addEventListener('change', e => { const t = e.target;
  if (t.id === 'fmFont' || t.id === 'fmSize') return setFmt(t.id === 'fmFont' ? 'font' : 'size', t.value);
  if (t.id === 'fmStyle') { const r = find(active); if (!r) return notify('Alege mai întâi un rând.'); if (!['note', 'head'].includes(r.type)) { toolsShow(); return notify('Titlu sau text se alege pe rândurile scrise, nu pe sarcini sau obiective.'); }
    if (r.type !== t.value) { change(pageOf(r.id), () => { r.type = t.value; }); draw(); focus(r.id); } return; }
  if (e.target.id === 'who') { who = e.target.value; board(); } if (e.target.id === 'pageF') { pageF = e.target.value; board(); } });
document.addEventListener('focusin', e => {
  const el = e.target; if (!el.matches('.edit')) return;
  $('.line.focus')?.classList.remove('focus'); el.parentElement.closest('.line').classList.add('focus'); active = el.closest('.line').dataset.id; toolsShow();
});
document.addEventListener('focusout', e => { const el = e.target;
  if (el.matches?.('.vedit')) { const k = el.dataset.prof, t = el.innerText.replace(/\s+/g, ' ').trim().slice(0, 600), pr = churchProfile(P); if (t === (pr[k] || '') || (k === 'vision' && !pr.vision && t === (hub.state?.church?.vision || ''))) return;
    const { tools, ...rest } = pr;   // the tools are not sent: the server keeps the ones it has („a page that does not send the tools keeps them”)
    return void send({ op: 'saveProfile', profile: { ...rest, [k]: t } }); }
  if (!el.matches?.('.edit')) return; flush(el.closest('.line').dataset.id); if (stale) setTimeout(remote, 50); });
document.addEventListener('input', e => {
  const el = e.target; if (!el.matches('.edit')) return;
  const r = find(el.closest('.line').dataset.id); if (!r) return;
  r.text = el.innerText.replace(/\n$/, ''); touch(r); inspect();
});
modal.addEventListener('keydown', e => {
  const el = e.target; if (e.key !== 'Enter' || !el.matches?.('[data-gsw]')) return;
  e.preventDefault(); const t = el.value.trim(), k = el.dataset.gsw; if (!t) return;
  goalSwot(el.dataset.goal, sw => { if (sw[k].length < 6) sw[k].push(t.slice(0, 160)); else notify('Cel mult șase rânduri.'); }); $('#gswot [data-gsw="' + k + '"]')?.focus();
});
document.addEventListener('keydown', e => {
  if (modal.open) return;
  if (e.key === 'Enter' && e.target.matches?.('[data-sw]')) { const k = e.target.dataset.sw, t = e.target.value.trim(); if (!t) return;
    return void swotSave(w => { if (w[k].length >= 14) { notify('Cel mult 14 rânduri.'); return false; } w[k].push({ text: t.slice(0, 240) }); }).then(() => $('[data-sw="' + k + '"]')?.focus()); }
  const cmd = e.metaKey || e.ctrlKey;
  if (cmd && e.key.toLowerCase() === 'k') { e.preventDefault(); return search(); }
  if (cmd && e.key.toLowerCase() === 'z' && !e.target.isContentEditable) { e.preventDefault(); return undoLast(); }
  if (e.target.matches?.('.vedit')) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.target.blur(); } return; }
  if (e.key === 'Enter' && e.target.matches('h1[data-act]')) return newPage(true);
  if (e.key === 'Escape') { $('#work').classList.remove('menu'); active = ''; $('.line.focus')?.classList.remove('focus'); document.activeElement.blur(); return; }
  if (!e.target.matches('.edit') || e.isComposing) return;
  const r = find(active), c = cur(); if (!r || !c) return;
  if (e.key === '/' && (!r.text || cmd || getSelection().toString())) { e.preventDefault(); return choose(active); }
  if (cmd && ['b', 'i'].includes(e.key.toLowerCase())) { e.preventDefault(); return $('[data-act="format:' + (e.key.toLowerCase() === 'b' ? 'bold' : 'italic') + '"]').click(); }
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault(); const sel = getSelection(), range = sel.getRangeAt(0).cloneRange(); range.selectNodeContents(e.target); range.setEnd(sel.anchorNode, sel.anchorOffset); const pos = range.toString().length;
    const rest = r.text.slice(pos), keep = r.text.slice(0, pos);
    if (REF[r.type]) { if (rest && keep.trim()) { r.text = keep; touch(r); } insert(active, 'note', rest && keep.trim() ? rest : ''); return; }   // a task is never left without its words
    const x = { id: uid(), type: 'note', text: rest, page: c.id };
    change(c, () => { r.text = keep; c.items.splice(c.items.indexOf(r) + 1, 0, x); }); draw(); focus(x.id); const el = document.querySelector('[data-id="' + x.id + '"] .edit'); if (el && rest) getSelection().collapse(el.firstChild || el, 0);
  }
  if (e.key === 'Backspace' && !r.text && c.items.length > 1 && r.type === 'note') {
    e.preventDefault(); const i = c.items.indexOf(r); dirty.delete(r.id); change(c, () => c.items.splice(i, 1)); draw(); focus(c.items[Math.max(0, i - 1)].id);
  }
});
let drag;
document.addEventListener('dragstart', e => { if (e.target.closest?.('.handle')) { drag = e.target.closest('.line').dataset.id; e.dataTransfer.setData('text/plain', drag); } });
document.addEventListener('dragover', e => { const target = e.target.closest?.('.line'); if (drag && target) { e.preventDefault(); $('.over')?.classList.remove('over'); target.classList.add('over'); } });
document.addEventListener('drop', e => { if (!drag) return; e.preventDefault(); const t = e.target.closest?.('.line'), c = cur(); if (t && c) relocate(drag, c.items.findIndex(r => r.id === t.dataset.id)); drag = null; });
document.addEventListener('dragend', () => { drag = null; $('.over')?.classList.remove('over'); });
window.addEventListener('beforeunload', () => flushAll());

api().then(p => { take(p); if (!M.pages.length) view = leader ? 'doc' : view; if (leader && location.hash === '#acasa') { history.replaceState(null, '', location.pathname); homePage(); currentId = HOME; view = 'doc'; try { localStorage.setItem('rv-pagini-cur', HOME); } catch { /* fine */ } }
  if (leader && location.hash === '#retrospectiva') { history.replaceState(null, '', location.pathname); view = 'retro'; }
  if (leader && location.hash === '#viziune') { history.replaceState(null, '', location.pathname); view = 'vision'; } draw();
  if (leader) syncState(hub.pin()).then(x => { sync = x; if (x) $('#rail').innerHTML = sideHTML(railOn(), { sync }); });
  if (leader && location.hash === '#nou') { history.replaceState(null, '', location.pathname); newPage(); }   /* „+” in the rail of Planificare */ }, e => { $('#body').innerHTML = '<div class="gate"><h1>Nu pot deschide</h1><p>' + esc(e.message) + '</p>' + btn('back', 'Înapoi la Planificare', 'left', 'outline') + '</div>'; });
