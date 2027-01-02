// 🧭 Carcasa Reverb (29 dec. 2026): antetul global și bara cu cele opt locuri ale Planificării, aceleași în Planificare
// (planning.html) și în Documente (pagini.html). Nu ține date și nu hotărăște nimic: desenează, iar fiecare apăsare cheamă
// ce exista deja (schimbarea bisericii pe calculator, căutarea, modulele). Regulile de aspect: /rv.css.
import { paths, icon } from '/atelier.js';

Object.assign(paths, {
  bell: 'M6 9a6 6 0 0 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9z M10 20a2 2 0 0 0 4 0',
  down: 'M6 9l6 6 6-6', folder: 'M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  cal: 'M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z M4 10h16 M8 3v4 M16 3v4',
  people: 'M16 19v-1.5A3.5 3.5 0 0 0 12.5 14h-6A3.5 3.5 0 0 0 3 17.5V19 M9.5 10.5a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5z M21 19v-1.5a3.5 3.5 0 0 0-2.6-3.4 M15.5 4.2a3.25 3.25 0 0 1 0 6.2',
  svc: 'M5 4h14v16H5z M9 8.5h6 M9 12h6 M9 15.5h3.5',
  image: 'M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z M4 16l4.5-4.5 4 4 3-3L20 17 M9.5 9.5h.01',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7z',
  share: 'M8.6 13.5l6.8 4 M15.4 6.5l-6.8 4 M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  side: 'M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z M15 4v16',
  lock: 'M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  book: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z M5 19.5A1.5 1.5 0 0 0 6.5 21H19 M9 7h6',
  swap: 'M7 7h13l-3.5-3.5 M17 17H4l3.5 3.5', gear: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M19 12a7 7 0 0 0-.1-1.3l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2.2-1.3L14 3h-4l-.4 2.4a7 7 0 0 0-2.2 1.3l-2.3-.9-2 3.4 2 1.5a7 7 0 0 0 0 2.6l-2 1.5 2 3.4 2.3-.9a7 7 0 0 0 2.2 1.3L10 21h4l.4-2.4a7 7 0 0 0 2.2-1.3l2.3.9 2-3.4-2-1.5A7 7 0 0 0 19 12z',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z', pencil: 'M4 20l4-1L19 8l-3-3L5 16z M14 7l3 3',
});
export { paths, icon };
const esc = s => String(s ?? '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));

/** Cele opt locuri ale Planificării (harta aprobată pe 29 dec.). `dn` = intrările meniului pe domenii care țin de loc
 *  (aceleași chei ca până acum: nicio funcție nu și-a schimbat adresa, doar s-a așezat sub alt nume). */
export const NAV = [
  { k: 'acasa', n: 'Acasă', ic: 'home', dn: ['casa', 'ord', 'azi', 'plan:viz'] },   // 'casa' = the leaders' home document (pagini.html#acasa); 'ord' (Ordinea de zi) is there only once the church switched it on
  { k: 'doc', n: 'Documente', ic: 'note', dn: ['plan:planul', 'plan:meet'], pages: true },
  { k: 'cal', n: 'Calendar', ic: 'cal', dn: ['inch:cal', 'inch:an'] },
  { k: 'svc', n: 'Servicii', ic: 'svc', dn: ['inch:svc'] },
  { k: 'com', n: 'Comunitate', ic: 'people', dn: ['oam:dep', 'oam:vol', 'oam:ppl', 'oam:uce', 'oam:grp'] },
  { k: 'ev', n: 'Evenimente', ic: 'event', dn: ['ev:evs', 'ev:inv'] },
  { k: 'song', n: 'Cântări', ic: 'music', dn: ['inch:song'] },
  { k: 'an', n: 'Analiză', ic: 'bars', dn: ['plan:tools'] },
];
/** locul din cele opt în care stă o intrare a meniului pe domenii */
export const placeOf = dn => (NAV.find(x => x.dn.includes(dn)) || NAV.find(x => x.dn.some(d => d.split(':')[0] === String(dn).split(':')[0])) || NAV[3]).k;
/** numele sub care apare o intrare în noul loc (restul își păstrează numele) */
export const LABEL = { ord: 'Ordinea de zi', azi: 'Azi', 'plan:viz': 'Viziunea', 'plan:planul': 'Planul anului', 'inch:cal': 'Luna', 'inch:an': 'Anul pe o pagină', 'plan:tools': 'Obiective și analize' };

const initials = name => String(name || 'R').replace(/^biserica\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || 'R';

/** antetul: logoul original, biserica, modulele, starea LIVE, căutarea, ce cere atenție, profilul */
export function topHTML({ church = '', module = 'plan', live = false, online = true, due = 0, lights = true, music = true } = {}) {
  const mod = (k, n, hide, m) => `<button type="button" data-rv="mod:${k}" ${m ? `data-mod="${m}"` : ''} ${k === module ? 'aria-current="page"' : ''} ${hide ? 'hidden' : ''}>${n}</button>`;
  return `<a class="rv-logo" href="/planning.html" aria-label="Reverb" title="Reverb"></a>
    <button type="button" class="rv-church" data-rv="church" title="Biserica în care lucrezi" aria-haspopup="true"><span>${esc(church || 'Biserica')}</span>${icon('down')}</button>
    <nav class="rv-modules" aria-label="Module">${mod('plan', 'Planificare')}${mod('live', 'Proiecție')}${mod('lights', 'Lumini', !lights, 'lumini')}${mod('music', 'MD &amp; Track', !music, 'md')}</nav>
    <span class="rv-live ${!online ? 'off' : live ? 'on' : ''}" title="${!online ? 'Fără legătură cu calculatorul bisericii' : live ? 'Un program e pe ecran acum' : 'Nimic pe ecran acum'}">${!online ? 'FĂRĂ LEGĂTURĂ' : live ? 'LIVE' : 'PREGĂTIRE'}</span>
    <button type="button" class="rv-ibtn" data-rv="ai" data-mod="asistent" title="Asistentul" aria-label="Asistentul">${icon('sparkle')}</button>
    <button type="button" class="rv-ibtn" data-rv="search" title="Caută (⌘K)" aria-label="Caută">${icon('search')}</button>
    <button type="button" class="rv-ibtn" data-rv="bell" title="${due ? due + ' de rezolvat' : 'Ce cere atenție'}" aria-label="Ce cere atenție">${icon('bell')}<i class="rv-dot" ${due ? '' : 'hidden'}></i></button>
    <button type="button" class="rv-me" data-rv="me" title="Profil și setări" aria-haspopup="true">${esc(initials(church))}</button>`;
}

/** bara din stânga: cele opt locuri; jos, dacă lucrul ajunge și în Reverb online */
export function sideHTML(sel, { sync = null, counts = {} } = {}) {
  const s = sync == null ? '' : `<div class="rv-sync ${sync.ok ? '' : 'off'}" title="${esc(sync.title || '')}">${esc(sync.text)}</div>`;
  return NAV.map(x => `<button type="button" class="rv-nav-item" data-rv="go:${x.k}" ${x.k === 'doc' || x.k === 'an' ? 'data-mod="lideri"' : ''} ${x.k === sel ? 'aria-current="page"' : ''}>${icon(x.ic)}<span>${x.n}</span>${counts[x.k] ? `<i class="rv-count">${counts[x.k]}</i>` : ''}</button>`).join('') + `<span class="rv-grow"></span><a class="rv-guide" href="/ghid-coordonator.html" title="Ghidul, cu poze din aplicație">${icon('book')}<span>Ghid</span></a><button type="button" class="rv-guide rv-lock" title="Închide Planificarea pe acest calculator, până se scrie codul">${icon('lock')}<span>Încuie</span></button>` + s;
}

/** documentele bisericii, pe dosare (eticheta paginii); `cur` = pagina deschisă */
export function foldersOf(pages = []) {
  const map = new Map();
  for (const p of pages) { const t = String(p.tag || '').trim() || 'Fără dosar'; if (!map.has(t)) map.set(t, []); map.get(t).push(p); }
  return [...map].map(([name, list]) => ({ name, pages: list }));
}
export function libraryDocs(pages, cur, state = {}) {
  const f = foldersOf(pages);
  if (!f.length) return '<p class="rv-lib-empty">Niciun document încă. Apasă + ca să scrii primul.</p>';
  return f.map((d, i) => { const here = d.pages.some(p => p.id === cur), isOpen = d.name in state ? !!state[d.name] : here || (!cur && !i);
    return `<div class="rv-folder ${isOpen ? 'open' : ''}"><button type="button" data-rv="fold:${esc(d.name)}" aria-expanded="${isOpen}">${icon('folder')}<span>${esc(d.name)}</span>${icon('down').replace('<svg ', '<svg class="rv-chev" ')}</button>
      <div>${d.pages.map(p => `<button type="button" class="rv-lib-item" data-rv="page:${esc(p.id)}" ${p.id === cur ? 'aria-current="page"' : ''} title="${esc(p.title)}">${icon('note')}<span>${esc(p.title)}</span></button>`).join('')}</div></div>`; }).join('');
}

/** ce spune bara despre Reverb online (întrebat o dată; doar liderul primește răspuns) */
export async function syncState(pin) {
  try { const r = await fetch('/api/reverb', { headers: { 'x-pin': pin || '' } }); if (!r.ok) return null; const s = await r.json();
    if (!s.linked) return { ok: false, text: 'Doar pe acest calculator', title: 'Calculatorul nu e legat de Reverb online' };
    return s.error || s.state === 'bad-key' ? { ok: false, text: 'Nesincronizat', title: s.error || 'Legătura cu Reverb online trebuie refăcută' } : { ok: true, text: 'Sincronizat', title: s.lastSync ? 'Ultima dată: ' + new Date(s.lastSync).toLocaleString('ro-RO') : 'Legat de Reverb online' };
  } catch { return null; }
}

// ---- ce se deschide din antet ------------------------------------------------------------------------------------------------
let pop = null;
export function closePop() { pop?.remove(); pop = null; }
function openPop(anchor, html, align = 'left') {
  closePop(); pop = document.createElement('div'); pop.className = 'rv-pop'; pop.innerHTML = html;
  const host = anchor.closest('.rv-top') || document.body, a = anchor.getBoundingClientRect(), h = host.getBoundingClientRect();
  host.appendChild(pop); if (align === 'right') pop.style.right = Math.max(8, h.right - a.right) + 'px'; else pop.style.left = Math.max(8, a.left - h.left) + 'px';
  setTimeout(() => addEventListener('pointerdown', function out(e) { if (!pop || pop.contains(e.target) || anchor.contains(e.target)) { if (pop) addEventListener('pointerdown', out, { once: true }); return; } closePop(); }, { once: true }), 0);
  return pop;
}
addEventListener('keydown', e => { if (e.key === 'Escape') closePop(); });

/** Schimbarea bisericii din antet: aceeași comandă ca în Proiecție (`switchChurch`), cu codul bisericii și cu a doua
 *  confirmare când un program e pe ecran (etapa 2). `answer` e chemat de pagină când calculatorul răspunde `church`. */
let asked = null;
export function churchMenu(anchor, hub) {
  const S = hub.state || {}, list = S.churches || [], cur = S.church?.id;
  const box = openPop(anchor, `<div class="rv-pop-h">Biserica în care lucrezi</div>` + list.map(c => `<button type="button" data-c="${esc(c.id)}" ${c.id === cur ? 'aria-current="true"' : ''}><span>${esc(c.name)}</span>${c.city ? `<small>${esc(c.city)}</small>` : ''}</button>`).join('')
    + `<div class="rv-form" data-f hidden></div>`);
  const form = box.querySelector('[data-f]');
  const send = (c, code, sure) => { asked = { c, code, form }; hub.send({ type: 'switchChurch', id: c.id, ...(code ? { code } : {}), ...(sure ? { sure: true } : {}) }); };
  box.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const c = list.find(x => x.id === b.dataset.c); if (!c || c.id === cur) return closePop();
    if (!c.locked) return send(c, '');
    form.hidden = false; form.innerHTML = `<p>Codul pentru „${esc(c.name)}”</p><input type="password" autocomplete="off" aria-label="Codul bisericii"><p class="rv-err" hidden></p><div class="rv-btns"><button type="button" data-no>Renunță</button><button type="button" class="rv-go" data-ok>Intră</button></div>`;
    const inp = form.querySelector('input'); inp.focus(); const ok = () => send(c, inp.value);
    form.querySelector('[data-ok]').onclick = ok; form.querySelector('[data-no]').onclick = closePop; inp.onkeydown = e => { if (e.key === 'Enter') ok(); }; });
}
export function churchAnswer(e, hub) {
  if (!asked) return false; const { c, code, form } = asked;
  if (e.ok) { asked = null; closePop(); return true; }
  if (!form?.isConnected) { asked = null; return false; }
  if (e.live) { form.hidden = false; form.innerHTML = `<p><b>Un program e pe ecran acum.</b></p><label><input type="checkbox"> <span>Trec la „${esc(c.name)}” și golesc ecranul</span></label><div class="rv-btns"><button type="button" data-no>Renunță</button><button type="button" class="rv-go" data-ok>Schimbă biserica</button></div>`;
    form.querySelector('[data-no]').onclick = () => { asked = null; closePop(); };
    form.querySelector('[data-ok]').onclick = () => { if (!form.querySelector('input').checked) return; asked = { c, code, form }; hub.send({ type: 'switchChurch', id: c.id, ...(code ? { code } : {}), sure: true }); };
    return true; }
  const err = form.querySelector('.rv-err'); if (err) { err.hidden = false; err.textContent = e.error || 'Nu a mers'; } return true;
}

/** Profil și setări: rolul, apoi rândurile primite de la pagină (fiecare apasă ceva ce exista deja) */
export function meMenu(anchor, { role = '', rows = [] } = {}) {
  const box = openPop(anchor, `<div class="rv-pop-h">${esc(role)}</div>` + rows.map((r, i) => r === '-' ? '<hr>' : r.html ? `<div class="rv-row" data-i="${i}">${r.html}</div>` : `<button type="button" data-i="${i}">${icon(r.ic || 'right')}<span>${esc(r.n)}</span>${r.note ? `<small>${esc(r.note)}</small>` : ''}</button>`).join(''), 'right');
  box.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => { const r = rows[+b.dataset.i]; closePop(); r.run?.(); });
  rows.forEach((r, i) => r.wire?.(box.querySelector(`[data-i="${i}"]`)));
  return box;
}

/** leagă apăsările din antet și din bară de ce face pagina (`on.mod(k)`, `on.go(k)`, `on.search()` …) */
export function wire(root, on) {
  root.addEventListener('click', e => { const b = e.target.closest('[data-rv]'); if (!b || !root.contains(b)) return;
    const [a, ...rest] = b.dataset.rv.split(':'), v = rest.join(':'); on[a]?.(v, b, e); });
}
/** unde duce un modul, când pagina nu are butonul lui */
export const MODULE_URL = { plan: '/planning.html', live: '/control.html?mode=complet', lights: '/control.html?mode=complet#lumini', music: '/control.html?mode=complet#muzica' };
/** aspectul ales pe acest calculator (același ca în Planificare): 'zi' | 'noapte' */
// modulele pe care biserica nu le folosește (stratul ei, citit și de glass.js): butoanele lor nu apar nici în carcasă
try { const off = JSON.parse(localStorage.getItem('betleem.brand') || 'null')?.off || []; for (const m of ['md', 'lumini', 'lideri', 'asistent']) if (off.includes(m)) document.documentElement.classList.add('no-' + m); } catch { /* fine */ }
export function themeNow() { let v = 'zi'; try { v = localStorage.getItem('rv.plan.look') || 'zi'; } catch { /* fine */ } return v === 'noapte' || (v === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'noapte' : 'zi'; }

// 🔐 Planificarea with a code on this computer (src/planlock.js): while somebody works it stays open; after 15 quiet minutes, or „Încuie”, the page
// goes to the code. The data itself is kept behind the code by the computer; this only takes the open page off the screen.
if (typeof document !== 'undefined' && typeof location !== 'undefined' && /^\/(planning|pagini)\.html$/.test(location.pathname)) {
  let used = Date.now(); const shut = () => location.replace('/incuiat.html?la=' + location.pathname + location.hash);
  for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, () => { used = Date.now(); }, { passive: true, capture: true });
  const look = async () => { try { const s = await fetch('/api/plan-lock' + (Date.now() - used < 60000 ? '?activ=1' : '')).then(r => r.json()); document.documentElement.classList.toggle('rv-has-lock', !!s.on); if (s.on && !s.open) shut(); } catch { /* the computer does not answer */ } };
  look(); setInterval(look, 30000); addEventListener('pageshow', e => { if (e.persisted) look(); }); addEventListener('focus', look);
  addEventListener('click', async e => { if (!e.target.closest?.('.rv-lock')) return; document.activeElement?.blur?.(); await new Promise(r => setTimeout(r, 900)); await fetch('/api/plan-lock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"close":true}' }).catch(() => {}); shut(); });
}
