// 💡 „⚙ Instalația DMX”: the window where the leader says where the lights are (outputs, lights, universe + address),
// sees the universe map with the live values, and checks a light (Identifică = it blinks) or one channel (test de canal).
// Everything is decided in the hub (src/lights/); this page only shows and sends dmx… commands.
const ATTR_RO = { intensity: 'dimmer', red: 'roșu', green: 'verde', blue: 'albastru', white: 'alb', amber: 'chihlimbar', uv: 'UV', warm: 'alb cald',
  cool: 'alb rece', lime: 'lime', cyan: 'cyan', magenta: 'magenta', yellow: 'galben', pan: 'pan', tilt: 'tilt', zoom: 'zoom', focus: 'focus', iris: 'iris',
  cto: 'CTO', colorwheel: 'roata de culori', gobo: 'gobo', goborotation: 'rotire gobo', prism: 'prismă', shutter: 'shutter', strobe: 'strobe', frost: 'frost',
  speed: 'viteză', macro: 'macro', control: 'control', generic: 'altceva' };
const KIND_RO = { artnet: 'Art-Net', sacn: 'sACN (E1.31)', sim: 'Simulat (fără aparate)' };
const hue = id => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

const CSS = `
#dmxModal .glass.dmx{width:min(1040px,95vw);max-height:92vh;overflow:auto;padding:18px 20px}
#dmxModal h4{margin:16px 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:var(--mute)}
#dmxModal .dmx-head{display:flex;gap:10px;align-items:center;flex-wrap:wrap;position:sticky;top:-18px;z-index:2;padding:6px 0 10px;background:inherit}
#dmxModal .dmx-head b{font-size:17px}
#dmxModal .dmx-bo{background:#d70015;color:#fff;font-weight:700;border-color:transparent;min-width:120px;height:40px}
#dmxModal .dmx-bo.on{box-shadow:0 0 0 3px #ff453a;animation:dmxBlink 1s steps(2) infinite}
@keyframes dmxBlink{50%{background:#5a0008}}
#dmxModal .dmx-pill{font-size:12px;padding:3px 9px;border-radius:99px;background:var(--glass-2);border:1px solid var(--stroke)}
#dmxModal .dmx-pill.ok{color:#30d158} #dmxModal .dmx-pill.bad{color:#ff9f0a}
#dmxModal table{width:100%;border-collapse:collapse;font-size:13px}
#dmxModal td,#dmxModal th{padding:4px 5px;text-align:left;vertical-align:middle} #dmxModal th{font-weight:500;color:var(--mute);font-size:12px}
#dmxModal td input,#dmxModal td select{width:100%;min-width:0} #dmxModal td input[type=number]{width:72px}
#dmxModal tr.err td{background:rgba(255,69,58,.12)}
#dmxModal .dmx-sw{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-1px;margin-right:4px}
#dmxModal .dmx-chip{font-size:12px;padding:3px 10px;margin:2px 0;opacity:.6} #dmxModal .dmx-chip.on{opacity:1;background:hsla(var(--h),70%,50%,.35);border-color:hsl(var(--h),70%,55%)}
#dmxModal .dmx-errs{color:#ff6961;font-size:13px;margin:6px 0} #dmxModal .dmx-errs div::before{content:'⚠ '}
#dmxModal .dmx-unis{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px}
#dmxModal .dmx-unis button.sel{box-shadow:0 0 0 2px var(--acc,#f5a300)}
#dmxModal .dmx-grid{display:grid;grid-template-columns:repeat(32,1fr);gap:2px}
#dmxModal .dmx-c{position:relative;height:26px;border-radius:4px;background:rgba(127,127,127,.12);font-size:8.5px;line-height:1;color:var(--mute);overflow:hidden;cursor:pointer;padding:2px}
#dmxModal .dmx-c.f{background:hsla(var(--h),70%,50%,.22);color:var(--fg)} #dmxModal .dmx-c.start{box-shadow:inset 2px 0 0 hsl(var(--h),80%,60%)}
#dmxModal .dmx-c i{position:absolute;left:0;right:0;bottom:0;height:calc(var(--v,0) * 100%);background:hsla(var(--h,0),80%,60%,.55);pointer-events:none}
#dmxModal .dmx-c.raw{outline:2px solid #ff9f0a} #dmxModal .dmx-c.pick{outline:2px solid var(--fg)}
#dmxModal .dmx-test{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px;padding:8px 10px;border-radius:12px;background:var(--glass-2)}
#dmxModal .dmx-test input[type=range]{flex:1;min-width:160px}
@media (max-width:700px){#dmxModal .dmx-grid{grid-template-columns:repeat(16,1fr)}}
`;

import { initLive } from '/lights-live.js';
import { profilesHtml, createProfileEditor } from '/lights-profiles.js';

export function initDmx({ send, toast, esc, state, role, sel = () => -1, midiOn = () => {} }) {
  let learnCb = null, midiAsked = false;
  /** 🎹 the next MIDI note / CC that comes in (through control.html's MIDI input) */
  const learnMidi = () => new Promise((ok, bad) => {
    midiOn();
    const t = setTimeout(() => { learnCb = null; bad(new Error('Nu a venit nicio notă MIDI. E pornit Ableton și trimite pe IAC Driver?')); }, 15000);
    learnCb = q => { clearTimeout(t); ok(q); };
  });
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const box = document.createElement('div'); box.className = 'modal'; box.id = 'dmxModal';
  box.innerHTML = '<div class="glass dmx"></div>'; document.body.append(box);
  const el = box.firstElementChild;
  let frames = {}, uni = 1, pick = 0, rawSet = new Set(), isOpen = false, newProf = 'generic-drgbw';
  const D = () => state()?.dmx;
  const leader = () => role() === 'leader';
  const prof = id => D()?.profiles.find(p => p.id === id);
  const label = p => p ? `${p.manufacturer} · ${p.model}` : '?';

  function head(d) {
    const outs = d.outputs || [];
    const bad = outs.filter(o => o.status && !o.status.ok);
    const pill = !d.on ? '<span class="dmx-pill">oprit: nu iese nimic</span>'
      : !outs.length ? '<span class="dmx-pill bad">pornit, dar fără ieșire</span>'
      : bad.length ? `<span class="dmx-pill bad">⚠ ${esc(bad.map(o => KIND_RO[o.kind] + ' ' + (o.host || '') + ': ' + o.status.error).join(' · '))}</span>`
      : `<span class="dmx-pill ok">● ${esc(outs.map(o => KIND_RO[o.kind].split(' (')[0] + (o.host ? ' ' + o.host : '')).join(' · '))}</span>`;
    return `<div class="dmx-head"><b>💡 Instalația de lumini (DMX)</b>${pill}<span class="grow"></span>
      <label class="check" title="Doar liderul. Oprit = nu iese nimic spre lumini."><input type="checkbox" data-a="enable" ${d.on ? 'checked' : ''} ${leader() ? '' : 'disabled'}> Lumini DMX pornite</label>
      <label class="hint" title="Master: cât de tare sunt toate luminile">Master <input type="range" min="0" max="100" value="${Math.round(d.master * 100)}" data-a="master" style="width:110px"></label>
      <button class="dmx-bo ${d.blackout ? 'on' : ''}" data-a="blackout" title="Stinge tot pe loc (pozițiile rămân). Încă o apăsare le aprinde la loc.">${d.blackout ? '■ BLACKOUT activ' : 'BLACKOUT'}</button>
      <button class="icon" data-a="close" title="Închide">✕</button></div>`;
  }

  function outputs(d) {
    const rows = (d.outputs || []).map(o => `<tr data-o="${o.id}">
      <td><select data-f="kind" ${leader() ? '' : 'disabled'}>${Object.entries(KIND_RO).map(([k, v]) => `<option value="${k}" ${k === o.kind ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
      <td>${o.kind === 'sim' ? '<span class="hint">nimic nu pleacă pe rețea; vezi valorile pe hartă</span>' : `<input data-f="host" value="${esc(o.host || '')}" placeholder="${o.kind === 'sacn' ? 'gol = multicast' : 'IP-ul nodului (ex. 2.0.0.10)'}" ${leader() ? '' : 'disabled'}>`}</td>
      <td>${o.kind === 'sim' ? '' : `<label class="hint" title="${o.kind === 'artnet' ? 'Universul 1 din Reverb = acest univers Art-Net (de obicei 0)' : 'Universul 1 din Reverb = acest univers sACN minus 1 (de obicei 0)'}">decalaj <input type="number" data-f="base" min="0" value="${o.base || 0}" ${leader() ? '' : 'disabled'}></label>`}</td>
      <td class="hint">${o.status ? (o.status.ok ? '● merge' : `⚠ ${esc(o.status.error)}`) : d.on ? '' : 'oprit'}</td>
      <td>${leader() ? '<button class="icon ghost" data-a="delOut" title="Șterge ieșirea">🗑</button>' : ''}</td></tr>`).join('');
    return `<h4>Ieșiri</h4>${rows ? `<table>${rows}</table>` : '<p class="hint">Nicio ieșire. Fără aparate, alege „Simulat”: vezi pe hartă ce s-ar trimite.</p>'}
      ${leader() ? '<div class="row"><button class="btn" data-a="addOut" data-k="sim">＋ Simulat</button><button class="btn" data-a="addOut" data-k="artnet">＋ Art-Net</button><button class="btn" data-a="addOut" data-k="sacn">＋ sACN</button><button class="btn" data-a="betleem" title="Pune deodată luminile bisericii Betleem pe canalele lor (sala, fundal, față, barele LED pe 017), grupurile și cele 33 de scene de pe pupitru, cu aceleași note: programele merg prin nod fără să refaci nimic. Apăsat din nou, le pune la loc.">📥 Instalația Betleem</button></div>' : ''}`;
  }

  function fixtures(d) {
    const errIds = new Set((d.errors || []).map(e => e.id));
    const opts = sel => (d.profiles || []).map(p => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(label(p))}</option>`).join('');
    const dis = leader() ? '' : 'disabled';
    const rows = (d.fixtures || []).map(f => { const p = prof(f.profile);
      return `<tr data-f-id="${f.id}" class="${errIds.has(f.id) ? 'err' : ''}">
      <td><span class="dmx-sw" style="background:hsl(${hue(f.id)},70%,55%)"></span></td>
      <td><input data-f="name" value="${esc(f.name)}" ${dis}></td>
      <td><select data-f="profile" ${dis}>${opts(f.profile)}</select></td>
      <td><select data-f="mode" ${dis}>${(p?.modes || []).map(m => `<option ${m.name === f.mode ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></td>
      <td><input type="number" data-f="universe" min="1" value="${f.universe}" ${dis}></td>
      <td><input type="number" data-f="address" min="1" max="512" value="${f.address}" ${dis}></td>
      <td class="hint">${f.channels ? `${f.address}–${f.address + f.channels - 1}` : ''}</td>
      <td><input type="number" data-f="limit" min="0" max="100" placeholder="100" value="${f.limit?.intensity ?? ''}" title="Cel mult atât la sută (de ex. 80 pentru o lumină care orbește)" ${dis}></td>
      <td style="white-space:nowrap"><button class="btn" data-a="ident" title="Clipește de câteva ori, ca s-o găsești în sală">Identifică</button>${leader() ? '<button class="icon ghost" data-a="delFix" title="Șterge aparatul">🗑</button>' : ''}</td></tr>`; }).join('');
    return `<h4>Aparate (patch)</h4>
      ${d.errors?.length ? `<div class="dmx-errs">${d.errors.map(e => `<div>${esc(e.msg)}</div>`).join('')}<div style="color:var(--mute)">Cât timp sunt greșeli, luminile primesc ultima variantă corectă.</div></div>` : ''}
      ${rows ? `<table><tr><th></th><th>Nume</th><th>Profil</th><th>Mod</th><th>Univers</th><th>Adresă</th><th>Canale</th><th>Limită %</th><th></th></tr>${rows}</table>` : '<p class="hint">Niciun aparat încă.</p>'}
      ${leader() ? `<div class="row"><select id="dmxNewProf">${opts(newProf)}</select><button class="btn" data-a="addFix">＋ Aparat</button>
        <span class="hint">Adresa se pune singură pe primul loc liber. Profilul îl alegi după lista de canale din manualul aparatului.</span></div>` : ''}`;
  }

  function groupsHtml(d) {
    const fx = d.fixtures || [], dis = leader() ? '' : 'disabled';
    const rows = (d.groups || []).map(g => `<tr data-g="${g.id}"><td style="width:180px"><input data-f="gname" value="${esc(g.name)}" ${dis}></td>
      <td>${fx.map(f => `<button class="dmx-chip ${g.fixtures.includes(f.id) ? 'on' : ''}" data-gf="${f.id}" ${dis} style="--h:${hue(f.id)}">${esc(f.name)}</button>`).join(' ') || '<span class="hint">adaugă întâi aparate</span>'}</td>
      <td>${leader() ? '<button class="icon ghost" data-a="delGroup" title="Șterge grupul (aparatele rămân)">🗑</button>' : ''}</td></tr>`).join('');
    return `<h4>Grupuri</h4><p class="hint" style="margin:0 0 6px">Un grup e un nume pentru mai multe aparate (Față, Spate, Scenă, Sală). Un aparat poate fi în mai multe grupuri. Scenele și faderele din tabul Lumini lucrează pe grupuri.</p>
      ${rows ? `<table>${rows}</table>` : ''}${leader() ? `<div class="row"><button class="btn" data-a="addGroup">＋ Grup</button>${fx.length ? '<button class="btn" data-a="addAll">＋ Grupul „Toate”</button>' : ''}</div>` : ''}`;
  }

  function mapHtml(d) {
    const us = [...new Set([...(d.fixtures || []).map(f => f.universe).filter(u => u >= 1), uni])].sort((a, b) => a - b);
    const owner = Array(513).fill(null);
    for (const f of d.fixtures || []) if (f.universe === uni && f.channels) {
      const p = prof(f.profile), m = p?.modes.find(x => x.name === f.mode);
      for (let i = 0; i < f.channels; i++) if (f.address + i <= 512) owner[f.address + i] ??= { f, i, attr: m?.channels[i] || '' };
    }
    const vals = frames[uni] || [];
    let cells = '';
    for (let c = 1; c <= 512; c++) {
      const o = owner[c], v = vals[c - 1] || 0;
      const tip = `Univers ${uni} · canal ${c}${o ? ` · ${o.f.name} (${ATTR_RO[o.attr.split(' ')[0]] || o.attr}${o.attr.endsWith(' fin') ? ' fin' : ''})` : ''} = ${v}`;
      cells += `<div class="dmx-c ${o ? 'f' : ''} ${o && o.i === 0 ? 'start' : ''} ${rawSet.has(uni + ':' + c) ? 'raw' : ''} ${pick === c ? 'pick' : ''}" data-c="${c}" title="${esc(tip)}" style="${o ? `--h:${hue(o.f.id)};` : ''}--v:${v / 255}">${c}<i></i></div>`;
    }
    const o = pick && owner[pick];
    const test = pick ? `<div class="dmx-test"><b>Test: canalul ${pick}</b><span class="hint">${o ? esc(o.f.name) + ' · ' + esc(ATTR_RO[o.attr.split(' ')[0]] || o.attr) : 'liber'}</span>
      <input type="range" min="0" max="255" value="${vals[pick - 1] || 0}" data-a="raw"><span id="dmxRawV">${vals[pick - 1] || 0}</span>
      <button class="btn" data-a="raw255">Plin</button><button class="btn" data-a="raw0">0</button><button class="btn" data-a="rawOff" title="Canalul revine la ce cere programul">Eliberează</button>
      ${rawSet.size ? `<button class="btn" data-a="rawAll">Eliberează toate (${rawSet.size})</button>` : ''}</div>` : '<p class="hint" style="margin:6px 0 0">Clic pe un canal = test de canal (îl duci de mână de la 0 la 255). Culoarea arată aparatul, bara de jos valoarea de acum.</p>';
    return `<h4>Harta universurilor</h4><div class="dmx-unis">${us.map(u => `<button class="${u === uni ? 'sel' : ''}" data-u="${u}">Universul ${u}</button>`).join('')}
      <button class="ghost" data-a="nextUni" title="Arată un univers fără aparate">＋</button></div><div class="dmx-grid" id="dmxGrid">${cells}</div>${test}`;
  }

  function render() {
    const d = D(); if (!d || !isOpen) return;
    const a = document.activeElement, mine = a && el.contains(a) && a !== el;
    // keep what is being typed and where the cursor is: the window is redrawn when anything changes
    const tr = mine && a.closest('tr'), key = mine && { row: tr?.dataset.fId || tr?.dataset.o || tr?.dataset.g || '', f: a.dataset.f || a.dataset.a || a.id, v: a.value, typing: a.tagName === 'INPUT' && !['range', 'checkbox'].includes(a.type) };
    const y = el.scrollTop;
    el.innerHTML = head(d) + outputs(d) + fixtures(d) + profilesHtml(d, esc, leader()) + groupsHtml(d) + mapHtml(d);
    el.scrollTop = y;
    if (key) {
      const rowEl = key.row ? el.querySelector(`tr[data-f-id="${key.row}"],tr[data-o="${key.row}"],tr[data-g="${key.row}"]`) : el;
      const b = rowEl?.querySelector(`[data-f="${key.f}"],[data-a="${key.f}"]`) || (key.f && !key.row ? el.querySelector('#' + CSS.escape(key.f)) : null);
      if (b) { if (key.typing) b.value = key.v; b.focus({ preventScroll: true }); }
    }
  }
  /** only the values on the map (several times a second): no full redraw */
  function paintFrame() {
    const g = el.querySelector('#dmxGrid'); if (!g) return;
    const vals = frames[uni] || [];
    for (const c of g.children) { const v = vals[+c.dataset.c - 1] || 0; c.style.setProperty('--v', v / 255); c.classList.toggle('raw', rawSet.has(uni + ':' + c.dataset.c)); }
    const r = el.querySelector('[data-a=raw]'); if (r && document.activeElement !== r) { r.value = vals[pick - 1] || 0; el.querySelector('#dmxRawV').textContent = r.value; }
  }

  const fixMsg = (tr, extra = {}) => {
    const f = D().fixtures.find(x => x.id === tr.dataset.fId); if (!f) return;
    const q = k => tr.querySelector(`[data-f=${k}]`).value;
    const lim = q('limit');
    send({ type: 'dmxFixture', fixture: { id: f.id, name: q('name'), profile: q('profile'), mode: q('mode'), universe: +q('universe'), address: +q('address'),
      limit: lim === '' ? null : { intensity: +lim }, ...extra } });
  };
  el.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.a === 'enable') return send({ type: 'dmxEnable', on: t.checked });
    if (t.dataset.a === 'master') return send({ type: 'dmxMaster', value: t.value / 100 });
    if (t.id === 'dmxNewProf') { newProf = t.value; return; }
    if (t.id === 'dmxProfFile' && t.files[0]) { const f = t.files[0]; f.text().then(text => send({ type: 'dmxImport', name: f.name, text })); t.value = ''; return; }
    if (t.dataset.f === 'gname') { const g = D().groups.find(x => x.id === t.closest('tr').dataset.g); if (g) send({ type: 'dmxGroup', group: { ...g, name: t.value } }); return; }
    const tr = t.closest('tr');
    if (tr?.dataset.o) { const o = D().outputs.find(x => x.id === tr.dataset.o); if (!o) return;
      const kind = tr.querySelector('[data-f=kind]').value;
      return send({ type: 'dmxOutput', output: { ...o, status: undefined, kind, host: kind === o.kind ? tr.querySelector('[data-f=host]')?.value || '' : '', base: kind === o.kind ? +(tr.querySelector('[data-f=base]')?.value || 0) : 0 } }); }
    if (tr?.dataset.fId) return fixMsg(tr, t.dataset.f === 'profile' ? { mode: '' } : {});
  });
  let rawT = 0;
  el.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.a === 'master') send({ type: 'dmxMaster', value: t.value / 100, live: true });
    if (t.dataset.a === 'raw') { el.querySelector('#dmxRawV').textContent = t.value; rawSet.add(uni + ':' + pick);
      if (!rawT) rawT = requestAnimationFrame(() => { rawT = 0; send({ type: 'dmxChannel', universe: uni, channel: pick, value: +t.value }); }); }
  });
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-a],[data-u],[data-c],[data-gf]'); if (!b) return;
    if (b.dataset.gf) { const g = D().groups.find(x => x.id === b.closest('tr').dataset.g); if (!g) return;
      const has = g.fixtures.includes(b.dataset.gf); return send({ type: 'dmxGroup', group: { ...g, fixtures: has ? g.fixtures.filter(x => x !== b.dataset.gf) : [...g.fixtures, b.dataset.gf] } }); }
    if (b.dataset.u) { uni = +b.dataset.u; pick = 0; return render(); }
    if (b.dataset.c) { pick = +b.dataset.c === pick ? 0 : +b.dataset.c; return render(); }
    const d = D(), tr = b.closest('tr');
    const raw = v => { rawSet.add(uni + ':' + pick); send({ type: 'dmxChannel', universe: uni, channel: pick, value: v }); };
    switch (b.dataset.a) {
      case 'close': return close();
      case 'blackout': return send({ type: 'dmxBlackout', on: !d.blackout });
      case 'betleem': {                        // 🔌 22 Dec 2026: the church's lights, groups and desk scenes in one click (public/lights-presets.js)
        if (!confirm('Pun luminile Betleem (8 aparate pe canalele 1–8 și 17), 6 grupuri și cele 33 de scene de pe pupitru? Ce ai cu aceleași nume se înlocuiește; restul rămâne.')) return;
        return import('/lights-presets.js').then(({ betleemDmx }) => { const B = betleemDmx();
          B.fixtures.forEach(f => send({ type: 'dmxFixture', fixture: f })); B.groups.forEach(g => send({ type: 'dmxGroup', group: g })); B.scenes.forEach(sc => send({ type: 'dmxScene', scene: sc }));
          if (!(d.outputs || []).some(o => o.kind === 'artnet')) send({ type: 'dmxOutput', output: { kind: 'artnet', host: '2.255.255.255', name: 'Nodul Art-Net' } }); }); }
      case 'addOut': return send({ type: 'dmxOutput', output: { kind: b.dataset.k, ...(b.dataset.k === 'artnet' ? { host: '2.255.255.255' } : {}) } });
      case 'delOut': { const o = d.outputs.find(x => x.id === tr.dataset.o); send({ type: 'dmxOutputDelete', id: o.id }); return toast('Ieșire ștearsă', () => send({ type: 'dmxOutput', output: { ...o, status: undefined } })); }
      case 'addFix': { const p = prof(el.querySelector('#dmxNewProf').value); const n = (d.fixtures || []).filter(f => f.profile === p.id).length + 1;
        return send({ type: 'dmxFixture', fixture: { name: `${p.model} ${n}`, profile: p.id, mode: p.modes[0].name, universe: uni } }); }
      case 'delFix': { const f = d.fixtures.find(x => x.id === tr.dataset.fId); send({ type: 'dmxFixtureDelete', id: f.id }); return toast(`„${f.name}” scos din patch`, () => send({ type: 'dmxFixture', fixture: f })); }
      case 'ident': return send({ type: 'dmxIdentify', id: tr.dataset.fId });
      case 'raw255': return raw(255);
      case 'raw0': return raw(0);
      case 'rawOff': rawSet.delete(uni + ':' + pick); send({ type: 'dmxChannel', universe: uni, channel: pick, value: null }); return render();
      case 'rawAll': rawSet.clear(); send({ type: 'dmxChannelsOff' }); return render();
      case 'impProf': return el.querySelector('#dmxProfFile').click();
      case 'newProf': return profEd.open(null);
      case 'copyProf': return send({ type: 'dmxProfileCopy', id: el.querySelector('#dmxCopyProf').value });
      case 'editProf': return profEd.open(d.custom.find(x => x.id === tr.dataset.p));
      case 'delProf': { const p = d.custom.find(x => x.id === tr.dataset.p); send({ type: 'dmxProfileDelete', id: p.id }); return toast(`Profilul „${p.model}” șters`, () => send({ type: 'dmxProfile', profile: p })); }
      case 'addGroup': return send({ type: 'dmxGroup', group: { name: 'Grup ' + ((d.groups || []).length + 1), fixtures: [] } });
      case 'addAll': return send({ type: 'dmxGroup', group: { name: 'Toate', fixtures: (d.fixtures || []).map(f => f.id) } });
      case 'delGroup': { const g = d.groups.find(x => x.id === tr.dataset.g); send({ type: 'dmxGroupDelete', id: g.id }); return toast(`Grupul „${g.name}” șters`, () => send({ type: 'dmxGroup', group: g })); }
      case 'nextUni': { const us = (d.fixtures || []).map(f => f.universe); uni = Math.max(uni, ...us, 0) + 1; pick = 0; return render(); }
    }
  });
  box.addEventListener('click', e => { if (e.target === box) close(); });
  box.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  function open() { isOpen = true; box.classList.add('show'); send({ type: 'dmxWatch', on: true }); render(); }
  function close() { isOpen = false; box.classList.remove('show'); send({ type: 'dmxWatch', on: false }); }

  const profEd = createProfileEditor({ send, toast, esc });
  const live = initLive({ send, toast, esc, state, role, sel, hue, learnMidi, openInstall: () => open() });
  live.render();                                     // the state may have come before this module
  return {
    open, close,
    /** 🎹 a MIDI note / CC came in (control.html's MIDI input): the DMX scene that has it starts. True when one did. */
    midi(type, ch, n) {
      const z = (D()?.scenes || []).find(x => x.midi && x.midi.type === type && x.midi.ch === ch && x.midi.n === n);
      if (!z) return false;
      send({ type: 'dmxGo', id: z.id }); toast('💡 ' + z.name); return true;
    },
    state(s) { if (isOpen) render(); setTimeout(live.render, 0); if (!midiAsked && (s?.dmx?.scenes || []).some(x => x.midi)) { midiAsked = true; midiOn(); } },
    learn(type, ch, n) { if (!learnCb) return false; const cb = learnCb; learnCb = null; cb({ type, ch, n }); return true; },   // after client.js has read the role from the same message
    event(e) {
      if (e.type === 'online' && isOpen) send({ type: 'dmxWatch', on: true });
      if (profEd.event(e)) return;
      if (e.type === 'dmxImported') return profEd.open(e.profile, e.warnings, e.errors);
      if (e.type === 'dmxDone' && !e.ok && e.error) toast('💡 ' + e.error);
      if (e.type === 'dmxFrame') { frames = e.frames || {}; if (!e.engine?.raw) rawSet.clear(); if (isOpen) paintFrame(); }
    },
  };
}
