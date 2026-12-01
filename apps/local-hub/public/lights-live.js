// 💡 The DMX live panel at the top of the Lumini tab (big scene buttons, Blackout, Master, group faders „peste automat”)
// and the scene editor. It shows only once a leader has DMX lights (switched on or patched): the MIDI scenes below stay
// exactly as they were. Blackout also sits next to the Fundaluri | Lumini tabs, so it is visible from the other tabs too.
const CSS = `
#dmxLive{margin:0 0 12px;padding:10px 12px;border-radius:16px;background:var(--glass-2);border:1px solid var(--stroke)}
#dmxLive .dl-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
#dmxLive .dl-now{font-size:13px} #dmxLive .dl-now b{font-weight:650}
#dmxLive .dl-top>*{flex-shrink:0;white-space:nowrap} #dmxLive .dl-top>button{width:auto!important;min-width:max-content;padding:0 12px} #dmxLive .dl-top>button:not(.dmx-bo2){height:32px} #dmxLive .dl-top label{display:inline-flex!important;flex-direction:row!important;align-items:center;gap:6px}
.dmx-bo2{background:#d70015!important;color:#fff!important;font-weight:750;border-color:transparent!important;letter-spacing:.04em}
.dmx-bo2.on{box-shadow:0 0 0 3px #ff453a;animation:dmxBlink2 1s steps(2) infinite} @keyframes dmxBlink2{50%{background:#5a0008!important}}
#dmxLive .dmx-bo2{height:44px;min-width:130px;font-size:15px}
#dmxBoTab{margin-left:8px;padding:4px 12px;font-size:12px}
#lightPanel .lt-top>button{flex-shrink:0;white-space:nowrap;width:auto}
#dmxLive .dl-scenes{display:flex;flex-wrap:wrap;gap:8px}
#dmxLive .dl-scenes button{min-width:130px;height:68px;border-radius:14px;display:flex;flex-direction:column;justify-content:center;gap:4px;font-weight:650;
  border:1px solid color-mix(in srgb,var(--lc) 60%,transparent);background:color-mix(in srgb,var(--lc) 16%,transparent)}
#dmxLive .dl-scenes button.on{box-shadow:0 0 0 3px var(--lc);background:color-mix(in srgb,var(--lc) 34%,transparent)}
#dmxLive .dl-dots{display:flex;gap:3px;justify-content:center} #dmxLive .dl-dots i{width:9px;height:9px;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.25)}
#dmxLive .dl-groups{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px}
#dmxLive .dl-g{display:flex;align-items:center;gap:6px;font-size:13px;padding:3px 8px;border-radius:10px}
#dmxLive .dl-g.man{background:rgba(255,159,10,.16);outline:1px solid rgba(255,159,10,.5)}
#dmxLive .dl-g input{width:110px}
#dmxSceneModal .glass{width:min(760px,95vw);max-height:92vh;overflow:auto}
#dmxSceneModal .ds-row{display:grid;grid-template-columns:minmax(140px,1.1fr) 150px 1.6fr auto;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--stroke)}
#dmxSceneModal label{display:inline-flex!important;flex-direction:row!important;align-items:center;gap:6px;white-space:nowrap} #dmxSceneModal .row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:8px 0}
#dmxSceneModal label input[type=number]{width:64px!important;display:inline-block} #dmxSceneModal label input[type=range]{width:80px!important;display:inline-block}
#dmxSceneModal .ds-cols{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
#dmxSceneModal .ds-cols button{width:22px;height:22px;min-width:0;padding:0;border-radius:50%;background:var(--c)!important}
#dmxSceneModal .ds-cols button.on{box-shadow:0 0 0 2px var(--fg)}
#dmxSceneModal .ds-cols input[type=color]{width:30px;height:24px;padding:0}
#dmxSceneModal .ds-prev{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;padding:10px;border-radius:12px;background:#000}
#dmxSceneModal .ds-prev span{display:flex;flex-direction:column;align-items:center;font-size:10px;color:#aaa;gap:3px;width:56px;text-align:center}
#dmxSceneModal .ds-prev i{width:30px;height:30px;border-radius:50%}
@media (max-width:640px){#dmxSceneModal .ds-row{grid-template-columns:1fr 1fr}}
`;

/** per light: what the scene makes it look like ({ color, intensity }); same rules as src/lights/scenes.js */
function preview(scene, groups) {
  const out = {};
  for (const it of scene?.items || []) for (const id of it.fixture ? [it.fixture] : groups.find(g => g.id === it.group)?.fixtures || [])
    out[id] = { intensity: it.intensity, color: it.color || out[id]?.color || '#ffffff' };
  return out;
}
const glow = (c, k) => { const n = parseInt(c.slice(1), 16), f = 0.15 + 0.85 * k; return `rgb(${Math.round((n >> 16) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`; };

export function initLive({ send, toast, esc, state, role, hue, openInstall }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const panel = document.getElementById('lightPanel'); if (!panel) return { render() {} };
  const live = document.createElement('div'); live.id = 'dmxLive'; live.hidden = true; panel.prepend(live);
  const tabs = document.querySelector('.bgtabs');
  const bo = document.createElement('button'); bo.id = 'dmxBoTab'; bo.className = 'dmx-bo2'; bo.hidden = true; bo.textContent = 'BLACKOUT';
  bo.title = 'Lumini DMX: stinge tot pe loc (încă o apăsare le aprinde la loc)'; tabs?.after(bo);
  const modal = document.createElement('div'); modal.className = 'modal'; modal.id = 'dmxSceneModal';
  modal.innerHTML = '<div class="glass"></div>'; document.body.append(modal);
  const ed = modal.firstElementChild;
  const D = () => state()?.dmx;
  const op = () => ['operator', 'leader'].includes(role());
  let edit = null;                                 // the scene being edited (a copy)
  let dragging = false;

  function render() {
    const d = D(); if (!d) return;
    const show = d.on || (d.fixtures || []).length > 0;
    live.hidden = !show; bo.hidden = !d.on;
    bo.classList.toggle('on', !!d.blackout); bo.textContent = d.blackout ? '■ BLACKOUT' : 'BLACKOUT';
    if (!show) return;
    if (dragging) return;                          // a fader is being moved: redraw when it is let go
    const act = d.scenes.find(s => s.id === d.active), bad = (d.outputs || []).filter(o => o.status && !o.status.ok);
    const out = !d.on ? '<span class="hint">⏻ Lumini DMX oprite (pornește din ⚙ Instalația DMX)</span>'
      : bad.length ? `<span class="hint" style="color:#ff9f0a">⚠ ieșirea: ${esc(bad.map(o => o.status.error).join(', '))}</span>`
      : `<span class="hint" style="color:#30d158">● ${esc((d.outputs || []).map(o => ({ artnet: 'Art-Net', sacn: 'sACN', sim: 'Simulat' })[o.kind]).join(' · ') || 'fără ieșire')}</span>`;
    const man = Object.keys(d.manual || {}).length;
    const fx = d.fixtures || [];
    const dots = s => { const p = preview(s, d.groups); return fx.slice(0, 14).map(f => p[f.id] ? `<i style="background:${glow(p[f.id].color, p[f.id].intensity)}"></i>` : '').join(''); };
    live.innerHTML = `<div class="dl-top"><b>💡 Lumini DMX</b>${out}<span class="dl-now">· Acum: <b>${act ? esc(act.name) : 'automat'}</b></span><span class="grow"></span>
        ${act ? '<button class="btn" data-a="auto" title="Scena apăsată se oprește; luminile urmează din nou programul">⟲ Automat</button>' : ''}
        ${man ? `<button class="btn" data-a="release" title="Faderele mutate de mână revin la scenă / automat">Eliberează manual (${man})</button>` : ''}
        <label class="hint" title="Master: cât de tare sunt toate luminile">Master <input type="range" min="0" max="100" value="${Math.round(d.master * 100)}" data-a="master" style="width:100px"></label>
        <button class="dmx-bo2 ${d.blackout ? 'on' : ''}" data-a="blackout">${d.blackout ? '■ BLACKOUT' : 'BLACKOUT'}</button></div>
      <div class="dl-scenes">${d.scenes.map(s => `<button data-s="${s.id}" class="${s.id === d.active ? 'on' : ''}" style="--lc:${s.color}" title="Clic = pornește (trecere ${s.fadeIn} s) · clic dreapta = editează">${esc(s.name)}<span class="dl-dots">${dots(s)}</span></button>`).join('')}
        ${op() ? '<button data-a="new" style="--lc:#8e8e93;min-width:96px">＋ Scenă DMX</button>' : ''}</div>
      ${d.groups.length ? `<div class="dl-groups">${d.groups.map(g => { const v = d.manual?.[g.id];
        return `<span class="dl-g ${v != null ? 'man' : ''}" title="Fader de mână peste automat și peste scenă, până apeși ✕">${esc(g.name)}<input type="range" min="0" max="100" value="${Math.round((v ?? 0) * 100)}" data-g="${g.id}">
          <small>${v != null ? Math.round(v * 100) + '%' : 'auto'}</small>${v != null ? `<button class="icon ghost" data-gx="${g.id}" title="Eliberează">✕</button>` : ''}</span>`; }).join('')}</div>`
        : fx.length ? '<p class="hint" style="margin:8px 0 0">Fă grupuri (Față, Spate…) în ⚙ Instalația DMX ca să ai fadere aici.</p>' : ''}`;
  }

  bo.onclick = () => send({ type: 'dmxBlackout', on: !D()?.blackout });
  live.addEventListener('pointerdown', e => { if (e.target.type === 'range') dragging = true; });
  window.addEventListener('pointerup', () => { if (dragging) { dragging = false; setTimeout(render, 50); } });
  let gT = 0;
  live.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.a === 'master') send({ type: 'dmxMaster', value: t.value / 100, live: true });
    if (t.dataset.g && !gT) gT = requestAnimationFrame(() => { gT = 0; send({ type: 'dmxGroupLevel', id: t.dataset.g, value: t.value / 100, live: true }); });
  });
  live.addEventListener('change', e => {          // the fader is let go: the last value, told to every page
    const t = e.target;
    if (t.dataset.a === 'master') send({ type: 'dmxMaster', value: t.value / 100 });
    if (t.dataset.g) send({ type: 'dmxGroupLevel', id: t.dataset.g, value: t.value / 100 });
  });
  live.addEventListener('click', e => {
    const b = e.target.closest('[data-a],[data-s],[data-gx]'); if (!b) return;
    const d = D();
    if (b.dataset.s) return send({ type: 'dmxGo', id: b.dataset.s });
    if (b.dataset.gx) return send({ type: 'dmxGroupLevel', id: b.dataset.gx, value: null });
    switch (b.dataset.a) {
      case 'blackout': return send({ type: 'dmxBlackout', on: !d.blackout });
      case 'auto': return send({ type: 'dmxGo', id: '' });
      case 'release': return send({ type: 'dmxRelease' });
      case 'new': return open(null);
    }
  });
  live.addEventListener('contextmenu', e => {
    const b = e.target.closest('[data-s]'); if (!b || !op()) return; e.preventDefault(); e.stopPropagation();
    open(D().scenes.find(s => s.id === b.dataset.s));
  });

  // ---- the scene editor
  function targets(d, sel) {
    const g = d.groups.map(x => `<option value="g:${x.id}" ${sel === 'g:' + x.id ? 'selected' : ''}>👥 ${esc(x.name)}</option>`).join('');
    const f = d.fixtures.map(x => `<option value="f:${x.id}" ${sel === 'f:' + x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
    return (g ? `<optgroup label="Grupuri">${g}</optgroup>` : '') + (f ? `<optgroup label="Aparate">${f}</optgroup>` : '');
  }
  function prevHtml(d, s) {
    const p = preview(s, d.groups);
    return d.fixtures.map(f => { const v = p[f.id];
      return `<span><i style="background:${v ? glow(v.color, v.intensity) : '#111'};${v && v.intensity > 0.05 ? `box-shadow:0 0 ${8 + 14 * v.intensity}px ${glow(v.color, v.intensity)}` : ''}"></i>${esc(f.name)}</span>`; }).join('') || '<span>—</span>';
  }
  function edRender() {
    const d = D(), s = edit;
    ed.innerHTML = `<div class="look-head"><b>💡 Scenă DMX</b><span class="grow"></span><button class="icon" data-e="close" title="Închide">✕</button></div>
      <div class="row"><input data-e="name" class="grow" value="${esc(s.name)}" placeholder="Numele scenei (ex. Închinare, Predică, Colind 1)"><input type="color" data-e="color" value="${s.color}" title="Culoarea butonului" style="width:48px;height:36px;padding:2px"></div>
      <div class="row hint"><label>Aprindere <input type="number" data-e="fadeIn" min="0" max="60" step="0.5" value="${s.fadeIn}" style="width:64px"> s</label>
        <label>Stingere <input type="number" data-e="fadeOut" min="0" max="60" step="0.5" value="${s.fadeOut}" style="width:64px"> s</label>
        <label title="Cât așteaptă înainte să înceapă trecerea">Întârziere <input type="number" data-e="delay" min="0" max="60" step="0.5" value="${s.delay}" style="width:64px"> s</label></div>
      ${!d.fixtures.length ? '<p class="hint">Nu ai încă aparate. Adaugă-le în ⚙ Instalația DMX.</p>' : ''}
      <div>${s.items.map((it, i) => `<div class="ds-row" data-i="${i}">
        <select data-k="target">${targets(d, it.group ? 'g:' + it.group : 'f:' + it.fixture)}</select>
        <label class="hint" title="Dimmer">💡 <input type="range" min="0" max="100" value="${Math.round(it.intensity * 100)}" data-k="intensity" style="width:80px"> <span>${Math.round(it.intensity * 100)}%</span></label>
        <span class="ds-cols"><button class="${!it.color ? 'on' : ''}" data-k="nocolor" title="Fără culoare (rămâne cum e)" style="--c:repeating-linear-gradient(45deg,#666 0 3px,#333 3px 6px)"></button>
          ${d.presets.map(c => `<button class="${it.color === c.color ? 'on' : ''}" data-k="preset" data-c="${c.color}" title="${esc(c.name)}" style="--c:${c.color}"></button>`).join('')}
          <input type="color" data-k="color" value="${it.color || '#ffffff'}" title="Altă culoare"></span>
        <button class="icon ghost" data-k="del" title="Scoate rândul">✕</button></div>`).join('')}</div>
      ${d.fixtures.length ? '<div class="row"><button class="ghost" data-e="add">＋ rând (grup sau aparat)</button><span class="hint">Rândurile de jos câștigă: „Toate 40%”, apoi „Față 100%”.</span></div>' : ''}
      <div class="ds-prev" title="Previzualizare: cum arată scena (nimic nu pleacă spre lumini)">${prevHtml(d, s)}</div>
      <div class="row">${s.id ? '<button class="ghost" data-e="dup">⧉ Duplică</button><button class="ghost" data-e="delete">🗑 Șterge</button>' : ''}<span class="grow"></span>
        <button data-e="go" title="Salvează și pornește acum pe lumini">▶ Salvează și pornește</button><button class="acc" data-e="save">Salvează</button></div>`;
  }
  function open(s) {
    const d = D(); if (!d) return;
    const first = d.groups[0] ? { group: d.groups[0].id } : d.fixtures[0] ? { fixture: d.fixtures[0].id } : null;
    edit = s ? structuredClone(s) : { id: '', name: '', color: '#f5b301', fadeIn: 2, fadeOut: 2, delay: 0, items: first ? [{ ...first, intensity: 1, color: '#ffd8a8' }] : [] };
    edRender(); modal.classList.add('show'); setTimeout(() => ed.querySelector('[data-e=name]')?.focus(), 30);
  }
  const close = () => modal.classList.remove('show');
  const readHead = () => { for (const k of ['name', 'color', 'fadeIn', 'fadeOut', 'delay']) { const x = ed.querySelector(`[data-e=${k}]`); if (x) edit[k] = ['fadeIn', 'fadeOut', 'delay'].includes(k) ? +x.value || 0 : x.value; } };
  ed.addEventListener('input', e => {
    const t = e.target, row = t.closest('[data-i]'); if (!row) return readHead();
    const it = edit.items[+row.dataset.i];
    if (t.dataset.k === 'intensity') { it.intensity = t.value / 100; t.nextElementSibling.textContent = t.value + '%'; }
    if (t.dataset.k === 'color') it.color = t.value;
    if (t.dataset.k === 'target') { delete it.group; delete it.fixture; const [k, id] = t.value.split(':'); it[k === 'g' ? 'group' : 'fixture'] = id; }
    readHead(); if (t.type !== 'range') edRender(); else ed.querySelector('.ds-prev').innerHTML = prevHtml(D(), edit);   // while dragging: only the preview
  });
  ed.addEventListener('change', e => { if (e.target.dataset.k === 'intensity') edRender(); });
  ed.addEventListener('click', e => {
    const b = e.target.closest('[data-e],[data-k]'); if (!b) return;
    readHead();
    const row = b.closest('[data-i]'), it = row && edit.items[+row.dataset.i];
    if (b.dataset.k === 'preset') { it.color = b.dataset.c; return edRender(); }
    if (b.dataset.k === 'nocolor') { it.color = ''; return edRender(); }
    if (b.dataset.k === 'del') { edit.items.splice(+row.dataset.i, 1); return edRender(); }
    const d = D();
    switch (b.dataset.e) {
      case 'close': return close();
      case 'add': { const last = edit.items.at(-1); edit.items.push(last ? { ...last } : { ...(d.groups[0] ? { group: d.groups[0].id } : { fixture: d.fixtures[0].id }), intensity: 1, color: '' }); return edRender(); }
      case 'save': send({ type: 'dmxScene', scene: { ...edit, name: edit.name || 'Scenă' } }); toast('Scena e salvată'); return close();
      case 'go': { const id = edit.id || 'sc-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); /* crypto.randomUUID needs https */ send({ type: 'dmxScene', scene: { ...edit, id, name: edit.name || 'Scenă' } }); send({ type: 'dmxGo', id }); return close(); }
      case 'dup': send({ type: 'dmxScene', scene: { ...structuredClone(edit), id: '', name: edit.name + ' (copie)' } }); toast('Am făcut o copie'); return close();
      case 'delete': { const s = d.scenes.find(x => x.id === edit.id); send({ type: 'dmxSceneDelete', id: edit.id }); close(); return toast(`Scena „${s?.name || ''}” ștearsă`, () => send({ type: 'dmxScene', scene: s })); }
    }
  });
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  modal.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  return { render, openScene: open };
}
