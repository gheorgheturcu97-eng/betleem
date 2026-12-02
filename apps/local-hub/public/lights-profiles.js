// 💡 The church's fixture profiles: the list in ⚙ Instalația DMX (import from QLC+ / Open Fixture Library, copy a generic
// one, edit, delete) and the profile editor (modes, channels, their job, fine byte, start value, ranges with names).
// The hub checks every profile (src/lights/fixtures.js validateProfile) before it can be used; its errors come back here.
export const ATTR_RO = { intensity: 'dimmer', red: 'roșu', green: 'verde', blue: 'albastru', white: 'alb', amber: 'chihlimbar', uv: 'UV', warm: 'alb cald',
  cool: 'alb rece', lime: 'lime', cyan: 'cyan', magenta: 'magenta', yellow: 'galben', pan: 'pan', tilt: 'tilt', zoom: 'zoom', focus: 'focus', iris: 'iris',
  cto: 'temperatură (CTO)', colorwheel: 'roata de culori', gobo: 'gobo', goborotation: 'rotire gobo', prism: 'prismă', shutter: 'shutter / strobe', strobe: 'strobe',
  frost: 'frost', speed: 'viteză', macro: 'macro / efect', control: 'control / resetare', generic: 'altceva (nu se mișcă)' };

const CSS = `
#dmxProfModal .glass{width:min(900px,96vw);max-height:92vh;overflow:auto}
#dmxProfModal table{width:100%;border-collapse:collapse;font-size:13px} #dmxProfModal td,#dmxProfModal th{padding:3px 4px;text-align:left}
#dmxProfModal th{font-weight:500;color:var(--mute);font-size:12px} #dmxProfModal td input,#dmxProfModal td select{width:100%}
#dmxProfModal td input[type=number]{width:62px} #dmxProfModal td input[type=checkbox]{width:auto}
#dmxProfModal .dp-warn{font-size:12.5px;color:#ff9f0a;margin:6px 0} #dmxProfModal .dp-err{font-size:12.5px;color:#ff6961;margin:6px 0}
#dmxProfModal .dp-warn div::before{content:'⚠ '} #dmxProfModal .dp-err div::before{content:'✖ '}
#dmxProfModal .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0}
#dmxProfModal label{display:inline-flex!important;flex-direction:row!important;align-items:center;gap:6px}
`;

/** the „Profile” section of ⚙ Instalația DMX */
export function profilesHtml(d, esc, leader) {
  const custom = d.custom || [], used = id => (d.fixtures || []).filter(f => f.profile === id).length;
  const rows = custom.map(p => `<tr data-p="${esc(p.id)}"><td><b>${esc(p.manufacturer)}</b> · ${esc(p.model)}</td>
    <td class="hint">${p.modes.length} ${p.modes.length === 1 ? 'mod' : 'moduri'} · ${p.modes.map(m => m.channels.length).join(' / ')} canale${p.source ? ' · din ' + esc(p.source) : ''}${used(p.id) ? ' · folosit de ' + used(p.id) : ''}</td>
    <td style="white-space:nowrap">${leader ? '<button class="btn" data-a="editProf">✎ Editează</button><button class="icon ghost" data-a="delProf" title="Șterge profilul">🗑</button>' : ''}</td></tr>`).join('');
  return `<h4>Profile (ce face fiecare canal)</h4>
    <p class="hint" style="margin:0 0 6px">Pe lângă profilele generice, poți aduce profilul exact al aparatului: din QLC+ (fișier .qxf) sau de pe open-fixture-library.org (Download → .json). Reverb îți arată ce n-a înțeles, înainte să-l salvezi.</p>
    ${rows ? `<table>${rows}</table>` : ''}
    ${leader ? `<div class="row"><button class="btn" data-a="impProf">📥 Importă profil (.qxf / .json)</button><input type="file" id="dmxProfFile" accept=".qxf,.json,.xml" hidden>
      <select id="dmxCopyProf">${(d.profiles || []).map(p => `<option value="${esc(p.id)}">${esc(p.manufacturer + ' · ' + p.model)}</option>`).join('')}</select><button class="btn" data-a="copyProf" title="Fă o copie pe care o poți schimba">⧉ Copiază ca să-l schimbi</button>
      <button class="btn" data-a="newProf">＋ Profil nou</button></div>` : ''}`;
}

export function createProfileEditor({ send, toast, esc }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const modal = document.createElement('div'); modal.className = 'modal'; modal.id = 'dmxProfModal';
  modal.innerHTML = '<div class="glass"></div>'; document.body.append(modal);
  const ed = modal.firstElementChild;
  let p = null, mi = 0, warnings = [], errors = [];

  const rangesText = rs => (rs || []).map(r => `${r.from}-${r.to} ${r.label || ''}`.trim()).join('; ');
  const parseRanges = t => String(t || '').split(/[;\n]+/).map(x => x.trim().match(/^(\d+)\s*[-–]\s*(\d+)\s*(.*)$/)).filter(Boolean)
    .map(m => ({ from: +m[1], to: +m[2], label: m[3].trim() }));

  function render() {
    const m = p.modes[mi] || p.modes[0];
    ed.innerHTML = `<div class="look-head"><b>💡 Profil de aparat</b><span class="grow"></span><button class="icon" data-x="close" title="Închide">✕</button></div>
      ${warnings.length ? `<div class="dp-warn">${warnings.slice(0, 12).map(w => `<div>${esc(w)}</div>`).join('')}${warnings.length > 12 ? `<div>… și încă ${warnings.length - 12}</div>` : ''}</div>` : ''}
      ${errors.length ? `<div class="dp-err">${errors.map(w => `<div>${esc(w)}</div>`).join('')}</div>` : ''}
      <div class="row"><input data-f="manufacturer" value="${esc(p.manufacturer)}" placeholder="Producător (ex. Eurolite)" style="flex:1"><input data-f="model" value="${esc(p.model)}" placeholder="Model (ex. LED PAR-64 RGBW)" style="flex:1.4"></div>
      <div class="row"><span class="hint">Modul DMX:</span><select data-x="mode">${p.modes.map((x, i) => `<option value="${i}" ${i === mi ? 'selected' : ''}>${esc(x.name)} (${x.channels.length} canale)</option>`).join('')}</select>
        <input data-f="modeName" value="${esc(m.name)}" placeholder="numele modului (ex. 8 canale)" style="width:180px">
        <button class="ghost" data-x="addMode">＋ mod</button>${p.modes.length > 1 ? '<button class="ghost" data-x="delMode">🗑 modul</button>' : ''}</div>
      <table><tr><th>#</th><th>Nume în manual</th><th>Ce face</th><th>Fin</th><th title="Valoarea de pornire (0–255)">Pornire</th><th title="Intervale cu nume, ex. 0-7 Închis; 8-249 Strobe; 250-255 Deschis">Intervale</th><th></th></tr>
      ${m.channels.map((c, i) => `<tr data-c="${i}"><td class="hint">${i + 1}</td><td><input data-k="name" value="${esc(c.name || '')}"></td>
        <td><select data-k="attr">${Object.entries(ATTR_RO).map(([k, v]) => `<option value="${k}" ${k === c.attr ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
        <td><input type="checkbox" data-k="fine" ${c.fine ? 'checked' : ''} title="Al doilea octet (16 bit), ex. Pan fin"></td>
        <td><input type="number" data-k="default" min="0" max="255" value="${c.default ?? ''}" placeholder="0"></td>
        <td><input data-k="ranges" value="${esc(rangesText(c.ranges))}" placeholder="ex. 0-7 Închis; 8-249 Strobe"></td>
        <td style="white-space:nowrap"><button class="icon ghost" data-x="up" title="Mai sus">↑</button><button class="icon ghost" data-x="del" title="Scoate canalul">✕</button></td></tr>`).join('')}</table>
      <div class="row"><button class="ghost" data-x="addCh">＋ canal</button><span class="grow"></span><button class="acc" data-x="save">Salvează profilul</button></div>`;
  }
  const cur = () => p.modes[mi];
  ed.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.x === 'mode') { mi = +t.value; return render(); }
    if (t.dataset.f === 'manufacturer' || t.dataset.f === 'model') { p[t.dataset.f] = t.value; return; }
    if (t.dataset.f === 'modeName') { cur().name = t.value; return render(); }
    const row = t.closest('[data-c]'); if (!row) return;
    const c = cur().channels[+row.dataset.c], k = t.dataset.k;
    if (k === 'fine') c.fine = t.checked || undefined;
    else if (k === 'default') { if (t.value === '') delete c.default; else c.default = +t.value; }
    else if (k === 'ranges') { const r = parseRanges(t.value); if (r.length) c.ranges = r; else delete c.ranges; }
    else c[k] = t.value;
    if (k === 'attr' || k === 'ranges') render();
  });
  ed.addEventListener('click', e => {
    const b = e.target.closest('[data-x]'); if (!b) return;
    const row = b.closest('[data-c]'), i = row ? +row.dataset.c : -1, chs = p.modes[mi]?.channels;
    switch (b.dataset.x) {
      case 'close': return modal.classList.remove('show');
      case 'addMode': p.modes.push({ name: (p.modes.length + 1) + ' (nou)', channels: structuredClone(cur().channels) }); mi = p.modes.length - 1; return render();
      case 'delMode': p.modes.splice(mi, 1); mi = 0; return render();
      case 'addCh': chs.push({ attr: 'generic', name: '' }); return render();
      case 'del': chs.splice(i, 1); return render();
      case 'up': if (i > 0) [chs[i - 1], chs[i]] = [chs[i], chs[i - 1]]; return render();
      case 'save': errors = []; send({ type: 'dmxProfile', profile: p }); return;
    }
  });
  modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('show'); });

  return {
    open(profile, w = [], er = []) {
      p = profile ? structuredClone(profile) : { id: '', manufacturer: '', model: '', modes: [{ name: '1 canal', channels: [{ attr: 'intensity', name: 'Dimmer' }] }] };
      mi = 0; warnings = w; errors = er; render(); modal.classList.add('show');
    },
    /** the hub answered: saved (close) or the errors to fix */
    event(e) {
      if (!modal.classList.contains('show')) return false;
      if (e.type === 'dmxDone' && e.id && p && (!p.id || p.id === e.id)) { modal.classList.remove('show'); toast('Profilul e salvat. Îl alegi acum la aparate.'); return true; }
      if (e.type === 'dmxDone' && !e.ok && e.errors) { errors = e.errors; render(); return true; }
      return false;
    },
  };
}
