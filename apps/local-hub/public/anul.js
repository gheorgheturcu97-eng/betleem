// 📅 „Anul pe o pagină” (23 Dec 2026): the year as the church kept it in a spreadsheet, in the owner's chosen look: a column
// for every Sunday (and the days added by hand), a row for each thing decided ahead. You write in the cell; a row tied to a
// post shows (and changes) who is on that post in the day's program, through the usual `assign`. It only draws and sends
// operations: which days get a column and what a cell shows is in anul-core.js, the rules of saving are in plan.js
// (`yearCell`, `yearRows`). No name lives in this file: every name comes from the plan.
import { icon, landscape } from '/atelier.js';
import { yearColumns, yearCell, postPeople, sundayTime, quarters, dayOf } from '/anul-core.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const noon = day => new Date(day + 'T12:00:00');
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const MON = Array.from({ length: 12 }, (_, m) => cap(new Date(2026, m, 1, 12).toLocaleDateString('ro-RO', { month: 'long' })));
const mon3 = day => noon(day).toLocaleDateString('ro-RO', { month: 'short' });
const long = day => noon(day).toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' });
const plain = t => /^serviciu( (de )?duminic[ăa])?$/i.test(String(t || '').trim());   // a title that says nothing more than the day does
const STATE = { pending: 'așteaptă răspuns', confirmed: 'confirmat', declined: 'nu poate', leave: 'cere să fie scos' };

/** Two people with the same name on a post are told apart by the posts each has (never guessed by the name). */
function twins(P, people) {
  const n = new Map(); for (const p of people) n.set(p.name, (n.get(p.name) || 0) + 1);
  const posts = new Map((P.departments || []).flatMap(d => d.positions.map(p => [p.id, p.name])));
  return people.map(p => n.get(p.name) > 1 ? { ...p, name: p.name + ' · ' + ((P.volunteers.find(v => v.id === p.id)?.positions || []).map(q => posts.get(q)).filter(Boolean).slice(0, 3).join(', ') || 'fără alt post') } : p);
}

/** Is someone writing in a cell? Then the page is not drawn again under them (it is, when they leave the cell). */
export const anTyping = root => { const a = document.activeElement; return !!(a && root.contains(a) && (a.isContentEditable || a.matches('input:not([type=checkbox]), textarea'))); };

const edit = (col, row, text, extra = '') => `<div class="an-e" contenteditable="plaintext-only" role="textbox" aria-multiline="true" aria-label="${esc(row.name + ', ' + long(col.day))}" data-k="${col.day}|${row.id}" data-day="${col.day}" data-row="${esc(row.id)}"${extra}>${esc(text)}</div>`;

function cell(P, row, col) {
  const x = yearCell(P, row, col), cls = `an-c${col.past ? ' past' : ''}${col.next ? ' next' : ''}`;
  if (row.kind === 'post') {
    const people = twins(P, postPeople(P, row.pos)), cur = x.first?.id || '';
    const opts = [...people, ...(cur && !people.some(p => p.id === cur) ? [{ id: cur, name: x.first.name || 'om scos' }] : [])];
    return `<div class="${cls} post"><select class="an-s${cur ? '' : ' none'}${x.first?.status === 'declined' ? ' flag' : ''}" aria-label="${esc(row.name + ', ' + long(col.day))}" data-k="${col.day}|${row.id}" data-day="${col.day}" data-row="${esc(row.id)}" data-pos="${esc(row.pos)}" data-sid="${esc(x.service)}" data-cur="${esc(cur)}"${x.first ? ` title="${esc(STATE[x.first.status] || '')}"` : ''}>
      <option value="">—</option>${opts.map(p => `<option value="${esc(p.id)}"${p.id === cur ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}<option value="+">Scrie alt nume…</option></select>
      ${x.first?.status === 'declined' ? '<small class="an-n flag">nu poate</small>' : ''}${x.more.length ? `<small class="an-n">și ${esc(x.more.map(a => a.name || 'om scos').join(', '))}</small>` : ''}
      ${edit(col, { ...row, name: row.name + ' (alt nume)' }, x.text, ` data-alt${x.text ? '' : ' hidden'} data-placeholder="alt nume"`)}</div>`;
  }
  if (row.kind === 'away') return `<div class="${cls}">${x.away.length ? `<small class="an-n" title="Din zilele blocate de oameni">${esc(x.away.join(', '))}</small>` : ''}${edit(col, row, x.text)}</div>`;
  if (row.kind === 'sermon') return `<div class="${cls}">${edit(col, row, x.text, ` data-sid="${esc(x.service)}"${x.hint ? ` data-placeholder="${esc(x.hint)}" title="Titlul din program"` : ''}`)}</div>`;
  return `<div class="${cls}">${edit(col, row, x.text)}</div>`;
}

function head(col, i, cols) {
  const S = col.services, first = !i || cols[i - 1].month !== col.month, t = S.length > 1 ? S.length + ' programe' : S[0] && !plain(S[0].title) ? S[0].title : '';
  const sub = [col.sunday ? '' : noon(col.day).toLocaleDateString('ro-RO', { weekday: 'short' }), t].filter(Boolean).join(' · ');
  const inner = `<b>${col.date}</b><i>${esc(mon3(col.day))}</i>${sub ? `<small>${esc(sub)}</small>` : ''}`;
  return `<div class="an-dayh${col.past ? ' past' : ''}${col.next ? ' next' : ''}${first ? ' m0' : ''}" data-col="${col.day}" data-m="${col.month}">${S[0]
    ? `<button class="an-open" data-act="svc" data-id="${esc(S[0].id)}" title="Deschide programul: ${esc(S[0].title)}">${inner}</button>` : `<span class="an-open" title="Încă fără program">${inner}</span>`}${
    !col.sunday && col.kept && !col.written && !S.length ? `<button class="an-x" data-act="unpin" data-id="${col.day}" title="Scoate ziua din pagină" aria-label="Scoate ziua ${esc(long(col.day))} din pagină">${icon('close')}</button>` : ''}</div>`;
}

/** Draws the year `c.year`. Everything it does goes through `c` (the plan, the operations, the windows of Planificare). */
export function drawYear(root, c) {
  const P = c.P, rows = c.rows, cols = yearColumns(P, c.year, { all: c.all }), now = new Date().getFullYear();
  const sc0 = root.querySelector('.an-scroll'), keep = root.dataset.at === String(c.year) && sc0 ? [sc0.scrollLeft, sc0.scrollTop] : null;
  const act = document.activeElement, focusK = act && root.contains(act) ? act.dataset?.k || '' : '';
  const months = []; for (const col of cols) { const m = months[months.length - 1]; if (m && m.m === col.month) m.n++; else months.push({ m: col.month, n: 1 }); }
  root.dataset.at = String(c.year);
  root.innerHTML = `<div class="an-top"><div class="an-hero"><div class="an-land" aria-hidden="true">${landscape()}</div><small>${esc(c.church)}</small><h1>Anul ${c.year}</h1></div>
    <div class="an-tools"><span class="an-year"><button data-act="prev" title="Anul dinainte" aria-label="Anul ${c.year - 1}">${icon('left')}</button><b>${c.year}</b><button data-act="nextY" title="Anul următor" aria-label="Anul ${c.year + 1}">${icon('right')}</button></span>
      <button data-act="today">Azi</button><i class="an-div"></i>
      <span class="an-months">${MON.map((m, i) => `<button data-month="${i}" title="${m}"${months.some(x => x.m === i) ? '' : ' disabled'}>${m.slice(0, 3)}</button>`).join('')}</span><span class="an-space"></span>
      <label class="an-all" title="Arată și zilele din săptămână care au un program"><input type="checkbox" data-all${c.all ? ' checked' : ''}>Toate programele</label>
      <button data-act="addDay">${icon('plus')}Zi specială</button><button data-act="rows">${icon('menu')}Rânduri</button><button data-act="print">${icon('print')}Tipărește</button></div></div>
    <div class="an-scroll"><div class="an-grid" style="--n:${cols.length}">
      <div class="an-corner an-m"></div>${months.map(m => `<div class="an-month" style="grid-column:span ${m.n}"><span>${MON[m.m]}</span></div>`).join('')}
      <div class="an-corner an-d"></div>${cols.map(head).join('')}
      ${rows.map(r => `<div class="an-lab">${esc(r.name)}</div>${cols.map(col => cell(P, r, col)).join('')}`).join('')}
    </div></div>`;
  const sc = root.querySelector('.an-scroll'), lab = () => root.querySelector('.an-corner')?.offsetWidth || 0;
  const toCol = (el, smooth) => el && sc.scrollTo({ left: Math.max(0, el.getBoundingClientRect().left - sc.getBoundingClientRect().left + sc.scrollLeft - lab()), behavior: smooth ? 'smooth' : 'auto' });   // the column right after the names of the rows
  const asked = c.day && root.querySelector(`[data-col="${c.day}"]`);   // opened at one day (from a program, or a day just added)
  if (keep) { sc.scrollLeft = keep[0]; sc.scrollTop = keep[1]; } if (asked || !keep) toCol(asked || root.querySelector('.an-dayh.next'));
  if (focusK) root.querySelector(`[data-k="${CSS.escape(focusK)}"]`)?.focus({ preventScroll: true });

  // ── writing in a cell: saved when you leave it; Enter goes to the cell below, Escape puts back what was there
  const save = async el => {
    const was = (el._was ?? '').trim(), text = el.textContent.replace(/\u00a0/g, ' ').trim(); el._was = undefined;
    if (text === was) { if (!text && el.hasAttribute('data-alt')) el.hidden = true; return; }
    const ok = await c.op({ op: 'yearCell', day: el.dataset.day, row: el.dataset.row, text, was, ...(el.dataset.sid ? { id: el.dataset.sid } : {}) });
    el.classList.toggle('err', !ok); if (!ok) el.title = 'Nu s-a salvat. Scrie din nou sau reîncarcă pagina.';
  };
  const below = el => { const i = rows.findIndex(r => r.id === el.dataset.row);
    for (const r of rows.slice(i + 1)) { const n = root.querySelector(`[data-k="${CSS.escape(el.dataset.day + '|' + r.id)}"]:not([hidden])`); if (n) return n; } return null; };
  // (focusin / focusout have no on… property in the browser: listened once, they call what the last drawing left in root._an)
  if (!root._an) { root._an = {}; root.addEventListener('focusin', e => root._an.in(e)); root.addEventListener('focusout', e => root._an.out(e)); }
  root._an.in = e => { const el = e.target.closest?.('.an-e'); if (el && el._was === undefined) el._was = el.textContent; };
  root._an.out = e => { const el = e.target.closest?.('.an-e'); if (el && el._was !== undefined) save(el); };
  root.onkeydown = e => { const el = e.target.closest?.('.an-e'); if (!el) return;
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const n = below(el); if (n) n.focus(); else el.blur(); }
    if (e.key === 'Escape') { e.stopPropagation(); el.textContent = el._was ?? el.textContent; el._was = undefined; el.blur(); if (!el.textContent && el.hasAttribute('data-alt')) el.hidden = true; } };

  // ── a post: the person chosen is put on the post in the day's program (made now, if the day had none)
  const setPost = async sel => {
    const { day, pos, cur } = sel.dataset, v = sel.value; let sid = sel.dataset.sid;
    if (v === '+') { const line = sel.parentElement.querySelector('.an-e'); sel.value = cur; line.hidden = false; line.focus(); return; }
    if (!sid) {
      if (!v) return;
      const [hh, mm] = sundayTime(P).split(':').map(Number), d = noon(day); d.setHours(hh, mm, 0, 0);
      const why = c.act.cannot(d.toISOString(), v); if (why) { c.toast(why); return c.redraw(); }   // no empty program left behind by a refusal
      if (!await c.op({ op: 'addService', date: d.toISOString(), title: d.getDay() === 0 ? 'Serviciu duminică' : 'Serviciu' })) return c.redraw();
      sid = (c.plan().services || []).find(s => !s.archived && dayOf(s.date) === day)?.id; if (!sid) return c.redraw();
    }
    if (!await c.op({ op: 'assign', id: sid, position: pos, slot: 0, volunteer: v, was: cur })) c.redraw();
  };
  root.onchange = e => { const t = e.target; if (t.matches('.an-s')) setPost(t); else if (t.matches('[data-all]')) c.go(c.year, { all: t.checked }); };

  const run = {
    prev: () => c.go(c.year - 1), nextY: () => c.go(c.year + 1), svc: id => c.act.service(id),
    today: () => c.year === now ? toCol(root.querySelector('.an-dayh.next') || [...root.querySelectorAll('.an-dayh')].pop(), true) : c.go(now),
    unpin: day => c.op({ op: 'yearCell', day, pin: false }),
    rows: () => rowsDialog(c), print: () => printYear(c, cols),
    addDay: () => c.act.dialog('Zi specială', `<label>Ziua<input id="anDay" type="date" value="${c.year === now ? dayOf(new Date()) : c.year + '-01-01'}"></label>
      <p class="hint">Ziua primește coloana ei în pagină (o sărbătoare, o seară). Programul i-l faci din Servicii, când ai nevoie.</p>`, async () => {
      const day = document.getElementById('anDay').value; if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) { c.toast('Alege ziua'); return false; }
      if (await c.op({ op: 'yearCell', day, pin: true })) c.go(+day.slice(0, 4), { day }); }, 'Adaugă'),
  };
  root.onclick = e => { const m = e.target.closest('[data-month]'); if (m) return toCol(root.querySelector(`.an-dayh[data-m="${m.dataset.month}"]`), true);
    const b = e.target.closest('[data-act]'); if (b && root.contains(b)) run[b.dataset.act]?.(b.dataset.id); };
}

/** The rows of the grid, the church's own: name, what the row holds, order. */
function rowsDialog(c) {
  let R = structuredClone(c.rows).map(r => ({ ...r })), warn = -1;
  const G = c.P.yearGrid || {}, used = id => Object.values(G).filter(d => d[id]).length;
  const posts = (c.P.departments || []).map(d => [d.name, d.positions.map(p => [p.id, p.name])]).filter(x => x[1].length);
  const val = r => r.kind === 'post' ? 'post:' + r.pos : r.kind;
  const html = () => R.map((r, i) => `<div class="an-row" data-i="${i}"><input data-name maxlength="40" value="${esc(r.name)}" aria-label="Numele rândului ${i + 1}">
    <select data-kind aria-label="Ce ține rândul ${esc(r.name)}"><option value="text"${val(r) === 'text' ? ' selected' : ''}>Text scris de mână</option><option value="sermon"${val(r) === 'sermon' ? ' selected' : ''}>Titlul predicii</option><option value="away"${val(r) === 'away' ? ' selected' : ''}>Cine lipsește</option>
      ${posts.map(([d, ps]) => `<optgroup label="Un post din ${esc(d)}">${ps.map(([id, n]) => `<option value="post:${esc(id)}"${val(r) === 'post:' + id ? ' selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select>
    <button type="button" data-up title="Mai sus" aria-label="Mută rândul ${esc(r.name)} mai sus"${i ? '' : ' disabled'}>↑</button><button type="button" data-down title="Mai jos" aria-label="Mută rândul ${esc(r.name)} mai jos"${i < R.length - 1 ? '' : ' disabled'}>↓</button>
    <button type="button" data-del title="Scoate rândul" aria-label="Scoate rândul ${esc(r.name)}">${icon('close')}</button>
    ${warn === i ? `<p class="hint flag">Rândul are ${used(r.id)} ${used(r.id) === 1 ? 'căsuță scrisă' : 'căsuțe scrise'}. Apasă încă o dată pe ✕ ca să-l scoți.</p>` : ''}</div>`).join('');
  c.act.dialog('Rândurile din „Anul pe o pagină”', `<div class="an-rows" id="anRows">${html()}</div><button type="button" class="ghost" id="anRowAdd">${icon('plus')} Rând nou</button>
    <p class="hint">Un rând legat de un post arată omul pus pe postul acela în programul zilei. Dacă îl schimbi de aici, se schimbă și în program.</p>`,
  async () => { read(); R = R.filter(r => r.name); if (!R.length) { c.toast('Lasă măcar un rând'); return false; } return await c.op({ op: 'yearRows', rows: R }); });
  const box = document.getElementById('anRows');
  const read = () => box.querySelectorAll('.an-row').forEach(el => { const r = R[+el.dataset.i], k = el.querySelector('[data-kind]').value; r.name = el.querySelector('[data-name]').value.trim();
    if (k.startsWith('post:')) { r.kind = 'post'; r.pos = k.slice(5); } else { r.kind = k; delete r.pos; } });
  const draw = () => { box.innerHTML = html(); };
  box.onclick = e => { const el = e.target.closest('.an-row'); if (!el) return; const i = +el.dataset.i, b = e.target.closest('button'); if (!b) return; read();
    if (b.hasAttribute('data-up')) { [R[i - 1], R[i]] = [R[i], R[i - 1]]; warn = -1; }
    else if (b.hasAttribute('data-down')) { [R[i + 1], R[i]] = [R[i], R[i + 1]]; warn = -1; }
    else if (b.hasAttribute('data-del')) { if (warn !== i && used(R[i].id)) warn = i; else { R.splice(i, 1); warn = -1; } }
    draw(); };
  document.getElementById('anRowAdd').onclick = () => { read(); if (R.length >= 16) return c.toast('Cel mult 16 rânduri'); R.push({ id: '', name: '', kind: 'text' }); warn = -1; draw(); box.querySelector('.an-row:last-child [data-name]')?.focus(); };
}

/** On paper: one sheet for each quarter, white, with everything the cells show. */
function printYear(c, cols) {
  document.getElementById('anPrint')?.remove();
  const P = c.P, what = (r, col) => { const x = yearCell(P, r, col);
    return [r.kind === 'post' ? [x.first, ...x.more].filter(Boolean).map(a => a.name).join(', ') : '', r.kind === 'away' ? x.away.join(', ') : '', x.text || x.hint || ''].filter(Boolean).join('\n'); };
  const el = Object.assign(document.createElement('div'), { id: 'anPrint' });
  el.innerHTML = quarters(cols).map(Q => `<section><h1>${esc(c.church)} · Anul ${c.year} · ${esc(MON[Q[0].month])} – ${esc(MON[Q[Q.length - 1].month])}</h1>
    <table><thead><tr><th></th>${Q.map(col => `<th>${col.date} ${esc(mon3(col.day))}${col.sunday ? '' : `<small>${esc(noon(col.day).toLocaleDateString('ro-RO', { weekday: 'short' }))}</small>`}</th>`).join('')}</tr></thead>
    <tbody>${c.rows.map(r => `<tr><th>${esc(r.name)}</th>${Q.map(col => `<td>${esc(what(r, col))}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`).join('');
  document.body.append(el); document.documentElement.classList.add('an-print-on');
  const done = () => { document.documentElement.classList.remove('an-print-on'); el.remove(); removeEventListener('afterprint', done); };
  addEventListener('afterprint', done); print();
}
