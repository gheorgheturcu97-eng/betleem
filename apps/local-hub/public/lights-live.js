// 💡 The DMX live panel at the top of the Lumini tab (big scene buttons, Blackout, Master, group faders „peste automat”)
// and the scene editor. It shows only once a leader has DMX lights (switched on or patched): the MIDI scenes below stay
// exactly as they were. Blackout also sits next to the Fundaluri | Lumini tabs, so it is visible from the other tabs too.
const CSS = `
#lightPanel{overflow-y:auto;min-height:0;max-height:100%} #lightPanel:not([hidden]){display:block}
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
#dmxLive .dl-scenes button.auto{box-shadow:0 0 0 2px color-mix(in srgb,var(--lc) 70%,transparent) inset} #dmxLive .dl-link{font-weight:400;font-size:10px;color:var(--mute)}
#dmxLive .dl-top .btn.off{background:rgba(255,159,10,.25)}
#dmxMenu{position:fixed;z-index:60;display:flex;flex-direction:column;padding:6px;border-radius:12px;min-width:220px;max-width:420px}
#dmxMenu button{text-align:left;border:0;background:transparent;border-radius:8px;padding:7px 10px;white-space:normal;width:auto!important;height:auto}
#dmxMenu button:hover{background:var(--glass-2)}
#dmxLive .dl-groups{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px}
#dmxLive .dl-g{display:flex;align-items:center;gap:6px;font-size:13px;padding:3px 8px;border-radius:10px}
#dmxLive .dl-g.man{background:rgba(255,159,10,.16);outline:1px solid rgba(255,159,10,.5)}
#dmxLive .dl-g input{width:110px}
#dmxSceneModal .glass{width:min(760px,95vw);max-height:92vh;overflow:auto}
#dmxSceneModal .ds-row{display:grid;grid-template-columns:minmax(140px,1.1fr) 150px 1.6fr auto;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--stroke)}
#dmxSceneModal label{display:inline-flex!important;flex-direction:row!important;align-items:center;gap:6px;white-space:nowrap} #dmxSceneModal .row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:8px 0}
#dmxSceneModal label input[type=number]{width:64px!important;display:inline-block} #dmxSceneModal label input[type=range]{width:80px!important;display:inline-block}
#dmxSceneModal .ds-fx{grid-column:1/-1;display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding-left:2px} #dmxSceneModal .ds-fx select{width:auto}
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
const DISCRETE_RO = { colorwheel: 'Roata de culori', gobo: 'Gobo', goborotation: 'Rotire gobo', prism: 'Prismă', shutter: 'Shutter', strobe: 'Strobe', frost: 'Frost',
  macro: 'Macro', speed: 'Viteză', zoom: 'Zoom', focus: 'Focus', iris: 'Iris', cto: 'CTO', control: 'Control' };
/** what the lights of a row can do beyond dimmer and colour: pan/tilt, and the named ranges of wheels / gobo / shutter
 *  (only when all the lights of the row have the same profile and mode, so a name means the same value for all) */
function rowCaps(d, it) {
  const ids = it.fixture ? [it.fixture] : d.groups.find(g => g.id === it.group)?.fixtures || [];
  const fx = ids.map(id => d.fixtures.find(f => f.id === id)).filter(Boolean);
  const modes = fx.map(f => d.profiles.find(p => p.id === f.profile)?.modes.find(m => m.name === f.mode)).filter(Boolean);
  const pos = modes.some(m => m.channels.includes('pan') || m.channels.includes('tilt'));
  const same = fx.length && fx.every(f => f.profile === fx[0].profile && f.mode === fx[0].mode);
  const disc = [];
  if (same && modes[0]) modes[0].channels.forEach((c, i) => { const a = c.split(' ')[0]; if (!c.endsWith(' fin') && modes[0].ranges?.[i]?.length && DISCRETE_RO[a]) disc.push({ attr: a, ranges: modes[0].ranges[i] }); });
  return { pos, disc };
}
const rangeValue = r => r.to - r.from > 15 ? Math.round((r.from + r.to) / 2) : r.from;
const glow = (c, k) => { const n = parseInt(c.slice(1), 16), f = 0.15 + 0.85 * k; return `rgb(${Math.round((n >> 16) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`; };

export function initLive({ send, toast, esc, state, role, sel = () => -1, hue, learnMidi, openInstall }) {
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
    const show = (d.fixtures || []).length > 0;          // only with DMX lights in the patch: otherwise the MIDI scenes below keep the room
    live.hidden = !show; bo.hidden = !d.on;
    bo.classList.toggle('on', !!d.blackout); bo.textContent = d.blackout ? '■ BLACKOUT' : 'BLACKOUT';
    if (!show) return;
    if (dragging) return;                          // a fader is being moved: redraw when it is let go
    const act = d.scenes.find(s => s.id === d.active), auto = d.scenes.find(s => s.id === d.autoScene), bad = (d.outputs || []).filter(o => o.status && !o.status.ok);
    const out = !d.on ? '<span class="hint">⏻ Lumini DMX oprite (pornește din ⚙ Instalația DMX)</span>'
      : bad.length ? `<span class="hint" style="color:#ff9f0a">⚠ ieșirea: ${esc(bad.map(o => o.status.error).join(', '))}</span>`
      : `<span class="hint" style="color:#30d158">● ${esc((d.outputs || []).map(o => ({ artnet: 'Art-Net', sacn: 'sACN', sim: 'Simulat' })[o.kind]).join(' · ') || 'fără ieșire')}</span>`;
    const man = Object.keys(d.manual || {}).length;
    const fx = d.fixtures || [];
    const dots = s => { const p = preview(s, d.groups); return fx.slice(0, 14).map(f => p[f.id] ? `<i style="background:${glow(p[f.id].color, p[f.id].intensity)}"></i>` : '').join(''); };
    live.innerHTML = `<div class="dl-top"><b>💡 Lumini DMX</b>${out}<span class="dl-now">· Acum: <b>${act ? esc(act.name) + '</b> (de mână)' : auto ? esc(auto.name) + '</b> (automat)' : '—</b>'}</span><span class="grow"></span>
        <button class="btn ${d.autoOn ? '' : 'off'}" data-a="autoOn" title="${d.autoOn ? 'Luminile se schimbă singure la momentele și secțiunile legate. Apasă ca să oprești automatul.' : 'Automatul e oprit: luminile se schimbă doar de mână. Apasă ca să-l pornești.'}">🤖 Automat: ${d.autoOn ? 'pornit' : 'OPRIT'}</button>
        ${act ? '<button class="btn" data-a="auto" title="Scena apăsată de mână se oprește; rămâne ce a cerut programul">⟲ Înapoi la automat</button>' : ''}
        ${d.effects || d.fxStop ? `<button class="btn ${d.fxStop ? 'off' : ''}" data-a="fx" title="${d.fxStop ? 'Efectele scenei sunt oprite. Apasă ca să pornească iar.' : 'Oprește efectele (chase, puls, curcubeu); luminile rămân aprinse.'}">${d.fxStop ? '▶ Pornește efectele' : '⏹ Stop efecte'}</button>` : ''}
        ${man ? `<button class="btn" data-a="release" title="Faderele mutate de mână revin la scenă / automat">Eliberează manual (${man})</button>` : ''}
        <label class="hint" title="Master: cât de tare sunt toate luminile">Master <input type="range" min="0" max="100" value="${Math.round(d.master * 100)}" data-a="master" style="width:100px"></label>
        <button class="dmx-bo2 ${d.blackout ? 'on' : ''}" data-a="blackout">${d.blackout ? '■ BLACKOUT' : 'BLACKOUT'}</button></div>
      <div class="dl-scenes">${d.scenes.map(s => { const n = links(s.id);
        return `<button data-s="${s.id}" class="${s.id === d.active ? 'on' : ''} ${!act && s.id === d.autoScene ? 'auto' : ''}" style="--lc:${s.color}" title="Clic = pornește de mână (trecere ${s.fadeIn} s) · clic dreapta = editează sau leagă de program">${esc(s.name)}${s.items.some(it => it.fx) ? ' 〰' : ''}<span class="dl-dots">${dots(s)}</span>${n ? `<small class="dl-link">🔗 ${n}</small>` : ''}</button>`; }).join('')}
        ${op() ? '<button data-a="new" style="--lc:#8e8e93;min-width:96px">＋ Scenă DMX</button>' : ''}</div>
      ${d.groups.length ? `<div class="dl-groups">${d.groups.map(g => { const v = d.manual?.[g.id];
        return `<span class="dl-g ${v != null ? 'man' : ''}" title="Fader de mână peste automat și peste scenă, până apeși ✕">${esc(g.name)}<input type="range" min="0" max="100" value="${Math.round((v ?? 0) * 100)}" data-g="${g.id}">
          <small>${v != null ? Math.round(v * 100) + '%' : 'auto'}</small>${v != null ? `<button class="icon ghost" data-gx="${g.id}" title="Eliberează">✕</button>` : ''}</span>`; }).join('')}</div>`
        : fx.length ? '<p class="hint" style="margin:8px 0 0">Fă grupuri (Față, Spate…) în ⚙ Instalația DMX ca să ai fadere aici.</p>' : ''}`;
  }

  /** where a scene is linked: moments of the program (it.light) and song sections (it.lights) in today's program */
  function links(id) {
    let n = 0; for (const it of state()?.setlist || []) { if (it.light === id) n++; for (const v of Object.values(it.lights || {})) if (v === id) n++; }
    return n;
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
      case 'autoOn': return send({ type: 'dmxAuto', on: !d.autoOn });
      case 'fx': return send({ type: 'dmxFxStop', on: !d.fxStop });
      case 'release': return send({ type: 'dmxRelease' });
      case 'new': return open(null);
    }
  });
  live.addEventListener('contextmenu', e => {
    const b = e.target.closest('[data-s]'); if (!b || !op()) return; e.preventDefault(); e.stopPropagation();
    const S = state(), z = D().scenes.find(s => s.id === b.dataset.s), i = sel(), it = S.setlist[i], L = S.live;
    const song = L.item >= 0 && S.setlist[L.item]?.kind === 'song' ? S.setlist[L.item] : null, label = song && !L.pre ? L.slides?.[L.slide]?.label || '' : '';
    menu(e.clientX, e.clientY, [
      ['✎ Editează', () => open(z)],
      it && ['🔗 Pornește singură la „' + (it.title || it.kind) + '” (momentul ales din program)', () => send({ type: 'linkLight', item: i, id: z.id })],
      label && ['🔗 Pornește singură la fiecare „' + label + '” din „' + song.title + '”', () => send({ type: 'linkLight', item: L.item, section: label, id: z.id })],
      it?.light === z.id && ['Scoate de la momentul ales', () => send({ type: 'linkLight', item: i, id: '' })],
      label && song.lights?.[label] === z.id && ['Scoate de la „' + label + '”', () => send({ type: 'linkLight', item: L.item, section: label, id: '' })],
    ].filter(Boolean));
  });
  /** a small menu (the one in control.html is not reachable from a module) */
  function menu(x, y, items) {
    document.getElementById('dmxMenu')?.remove();
    const m = document.createElement('div'); m.id = 'dmxMenu'; m.className = 'glass';
    m.innerHTML = items.map((it, k) => `<button data-k="${k}">${esc(it[0])}</button>`).join('');
    document.body.append(m);
    m.style.left = Math.min(x, innerWidth - m.offsetWidth - 8) + 'px'; m.style.top = Math.min(y, innerHeight - m.offsetHeight - 8) + 'px';
    m.onclick = e => { const b = e.target.closest('[data-k]'); if (b) { m.remove(); items[+b.dataset.k][1](); } };
    setTimeout(() => document.addEventListener('pointerdown', function off(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('pointerdown', off); } }), 0);
  }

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
        <label title="Cât așteaptă înainte să înceapă trecerea">Întârziere <input type="number" data-e="delay" min="0" max="60" step="0.5" value="${s.delay}" style="width:64px"> s</label>
        <button class="ghost" data-e="midi" title="Scena pornește și când vine această notă MIDI (de ex. din Ableton, pe IAC Driver) sau acest buton de pe un controler">🎹 ${s.midi ? `${s.midi.type === 'note' ? 'nota' : 'CC'} ${s.midi.n} · canal ${s.midi.ch}` : 'notă MIDI'}</button>${s.midi ? '<button class="icon ghost" data-e="nomidi" title="Fără notă MIDI">✕</button>' : ''}</div>
      ${!d.fixtures.length ? '<p class="hint">Nu ai încă aparate. Adaugă-le în ⚙ Instalația DMX.</p>' : ''}
      <div>${s.items.map((it, i) => `<div class="ds-row" data-i="${i}">
        <select data-k="target">${targets(d, it.group ? 'g:' + it.group : 'f:' + it.fixture)}</select>
        <label class="hint" title="Dimmer">💡 <input type="range" min="0" max="100" value="${Math.round(it.intensity * 100)}" data-k="intensity" style="width:80px"> <span>${Math.round(it.intensity * 100)}%</span></label>
        <span class="ds-cols"><button class="${!it.color ? 'on' : ''}" data-k="nocolor" title="Fără culoare (rămâne cum e)" style="--c:repeating-linear-gradient(45deg,#666 0 3px,#333 3px 6px)"></button>
          ${d.presets.map(c => `<button class="${it.color === c.color ? 'on' : ''}" data-k="preset" data-c="${c.color}" title="${esc(c.name)}" style="--c:${c.color}"></button>`).join('')}
          <input type="color" data-k="color" value="${it.color || '#ffffff'}" title="Altă culoare"></span>
        <button class="icon ghost" data-k="del" title="Scoate rândul">✕</button>
        ${(() => { const cap = rowCaps(d, it); if (!cap.pos && !cap.disc.length) return '';
          return `<div class="ds-fx">${cap.pos ? `<label class="hint"><input type="checkbox" data-k="posOn" ${it.pos ? 'checked' : ''}> 🎯 Poziție</label>
            ${it.pos ? `<select data-k="posPreset"><option value="">alege…</option>${(d.positions || []).map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>
              <label class="hint">pan <input type="range" min="0" max="1000" value="${Math.round(it.pos.pan * 1000)}" data-k="pan" style="width:90px"></label>
              <label class="hint">tilt <input type="range" min="0" max="1000" value="${Math.round(it.pos.tilt * 1000)}" data-k="tilt" style="width:90px"></label>
              <button class="ghost" data-k="posSave" title="Păstrează poziția cu un nume (Pupitru, Cor, Sală…), ca s-o alegi și la alte scene">💾 poziția</button>
              <button class="ghost" data-k="posTry" title="Mișcă acum aparatele pe poziție (doar această scenă, pe Live)">▶ încearcă</button>` : ''}` : ''}
            ${cap.disc.map(x => `<label class="hint">${DISCRETE_RO[x.attr]} <select data-k="set" data-attr="${x.attr}"><option value="">cum e</option>${x.ranges.map(r => `<option value="${rangeValue(r)}" ${it.set?.[x.attr] === rangeValue(r) ? 'selected' : ''}>${esc(r.label || r.from + '–' + r.to)}</option>`).join('')}</select></label>`).join('')}</div>`; })()}
        <div class="ds-fx"><select data-k="fx" title="Un efect care mișcă luminile în timp">${[['', 'fără efect'], ['chase', '〰 Chase (pe rând)'], ['pulse', '〰 Puls (respiră)'], ['rainbow', '🌈 Curcubeu']].map(([v, t]) => `<option value="${v}" ${(it.fx?.type || '') === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
          ${it.fx ? `<label class="hint" title="Câte secunde ține o tură">o tură <input type="number" data-k="period" min="0.1" max="60" step="0.1" value="${it.fx.period}"> s</label>
          <button class="ghost" data-k="dir" title="Direcția">${it.fx.dir === -1 ? '← invers' : '→ înainte'}</button>
          <select data-k="spread" title="Val = una după alta; împreună = toate deodată"><option value="1" ${it.fx.spread ? 'selected' : ''}>val</option><option value="0" ${!it.fx.spread ? 'selected' : ''}>toate împreună</option></select>` : ''}</div></div>`).join('')}</div>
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
    if (t.dataset.k === 'fx') { if (t.value) it.fx = { type: t.value, period: it.fx?.period || 2, dir: it.fx?.dir || 1, spread: t.value === 'pulse' ? 0 : 1 }; else delete it.fx; }
    if (t.dataset.k === 'period' && it.fx) { it.fx.period = Math.max(0.1, +t.value || 2); readHead(); return; }
    if (t.dataset.k === 'spread' && it.fx) it.fx.spread = +t.value;
    if (t.dataset.k === 'posOn') { if (t.checked) it.pos = { pan: 0.5, tilt: 0.5 }; else delete it.pos; }
    if (t.dataset.k === 'posPreset' && t.value) { const p = D().positions.find(x => x.id === t.value); if (p) it.pos = { pan: p.pan, tilt: p.tilt }; }
    if ((t.dataset.k === 'pan' || t.dataset.k === 'tilt') && it.pos) { it.pos[t.dataset.k] = t.value / 1000; readHead(); return; }
    if (t.dataset.k === 'set') { it.set ||= {}; if (t.value === '') delete it.set[t.dataset.attr]; else it.set[t.dataset.attr] = +t.value; if (!Object.keys(it.set).length) delete it.set; }
    if (t.dataset.k === 'target') { delete it.group; delete it.fixture; const [k, id] = t.value.split(':'); it[k === 'g' ? 'group' : 'fixture'] = id; }
    readHead(); if (t.type !== 'range') edRender(); else ed.querySelector('.ds-prev').innerHTML = prevHtml(D(), edit);   // while dragging: only the preview
  });
  ed.addEventListener('change', e => { if (e.target.dataset.k === 'intensity') edRender(); });
  ed.addEventListener('click', async e => {
    const b = e.target.closest('[data-e],[data-k]'); if (!b) return;
    readHead();
    const row = b.closest('[data-i]'), it = row && edit.items[+row.dataset.i];
    if (b.dataset.k === 'preset') { it.color = b.dataset.c; return edRender(); }
    if (b.dataset.k === 'nocolor') { it.color = ''; return edRender(); }
    if (b.dataset.k === 'del') { edit.items.splice(+row.dataset.i, 1); return edRender(); }
    if (b.dataset.k === 'dir' && it.fx) { it.fx.dir = it.fx.dir === -1 ? 1 : -1; return edRender(); }
    if (b.dataset.k === 'posSave' && it.pos) { const name = prompt('Numele poziției (ex. Pupitru, Cor, Sală):'); if (name) { send({ type: 'dmxPosition', position: { name, ...it.pos } }); toast('Poziția „' + name + '” e păstrată'); } return; }
    if (b.dataset.k === 'posTry') { const id = edit.id || 'sc-' + Date.now().toString(36); edit.id = id; send({ type: 'dmxScene', scene: { ...edit, name: edit.name || 'Scenă' } }); send({ type: 'dmxGo', id, fade: 1 }); toast('Pe Live: ' + (edit.name || 'Scenă')); return; }
    const d = D();
    switch (b.dataset.e) {
      case 'close': return close();
      case 'midi': {
        b.textContent = '🎹 Trimite nota acum (din Ableton sau de pe controler)…';
        try { const q = await learnMidi();
          edit.midi = { type: q.type, ch: q.ch, n: q.n }; toast('Am învățat: ' + (q.type === 'note' ? 'nota ' : 'CC ') + q.n + ', canalul ' + q.ch);
        } catch (err) { toast(err.message); }
        return edRender();
      }
      case 'nomidi': delete edit.midi; return edRender();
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
