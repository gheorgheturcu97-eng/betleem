// 🖥 Zonele calculatoarelor (docs/PLAN.md, Pasul 2++, faza Z1): în fereastra 🖥 alegi ce face acest calculator
// (Planificare · Proiecție · MD&TRACK · Lumini) și vezi într-un tabel ce are fiecare calculator și dacă e online.
// Alegerea stă pe calculatorul respectiv (hub-ul lui, /api/zones). Și când pagina vine de la alt calculator (conectat 🖥),
// bifele sunt ale calculatorului din fața ta: le scriem la hub-ul lui de pe localhost.
export const ZONES = [
  { id: 'plan', label: 'Planificare', icon: '🗓' },
  { id: 'proiectie', label: 'Proiecție', icon: '🖥' },
  { id: 'md', label: 'MD&TRACK', icon: '🎚' },
  { id: 'lumini', label: 'Lumini', icon: '💡' },
];

/** Z2: the zones of the computer in front of you (its own hub, also when the page comes from another computer).
 *  Not answering in time / an old hub = all zones, as before (Sunday never waits on this). */
export async function myZones({ remote = false, localBase = '', timeout = 1500 } = {}) {
  const all = { zones: ZONES.map(z => z.id), can: [], chosen: false };
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeout);
    const r = await fetch((remote ? localBase : '') + '/api/zones', { signal: ctl.signal }); clearTimeout(t);
    if (!r.ok) return all;
    const s = (await r.json()).this; return s?.zones?.length ? s : all;
  } catch { return all; }
}

/** which door („Ce faci astăzi?”) belongs to which zone; „complet” (Toate funcțiile) belongs to none and is always there */
export const DOOR_ZONE = { pregatesc: 'plan', proiectez: 'proiectie', cant: 'md', lumini: 'lumini' };

/** Z4: what this computer can carry, from what it has. Only a suggestion: the owner ticks.
 *  cap: { ram (GB), cpus, load (0–1), displays (0 = unknown) }, outputs: audio outputs seen by the page (-1 = unknown) */
export function suggestZones(cap = {}, outputs = -1) {
  const ram = cap.ram || 0, d = cap.displays || 0, busy = (cap.load || 0) > 0.8;
  const say = {
    plan: { ok: true, why: 'merge pe orice calculator' },
    proiectie: d === 0 ? { ok: true, why: 'nu știu câte monitoare are (doar în aplicația Reverb)', unsure: true }
      : d >= 2 ? { ok: true, why: `${d} monitoare` } : { ok: false, why: 'un singur monitor: proiectorul nu are unde să meargă' },
    md: ram && ram < 8 ? { ok: false, why: `doar ${ram} GB RAM: track-urile unei cântări pot lua 0,5–1 GB` }
      : { ok: true, why: `${ram || '?'} GB RAM${outputs > 1 ? `, ${outputs} ieșiri audio (placă de sunet)` : outputs === 1 ? ', doar ieșirea audio a calculatorului' : ''}` },
    lumini: { ok: true, why: 'luminile sunt ușoare' },
  };
  const ai = ram >= 16 ? { ok: true, why: `${ram} GB RAM: AI-ul local încape` } : { ok: false, why: `${ram || '?'} GB RAM: AI-ul local (5–7 GB) ar încetini restul` };
  return { zones: ZONES.map(z => z.id).filter(id => say[id].ok), say, ai, busy };
}

/** how many audio outputs this computer has (the page asks the browser; -1 = cannot tell) */
export async function audioOutputs() {
  try { const l = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput' && d.deviceId !== 'default' && d.deviceId !== 'communications'); return l.length; }
  catch { return -1; }
}

export function initZones({ esc, toast, remote, localBase, api }) {
  const mine = remote ? localBase : '';             // this computer's hub
  const get = base => fetch(base + '/api/zones').then(r => r.json());
  const post = v => fetch(mine + '/api/zones', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(v) })
    .then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Nu am putut salva'); return j; });

  /** the checkboxes of this computer (drawn once when 🖥 opens, so a click is never lost to a refresh) */
  async function renderMine(el, onChange) {
    let s; try { s = (await get(mine)).this; } catch { el.innerHTML = '<p class="hint">Nu pot citi zonele acestui calculator.</p>'; return; }
    const box = (kind, z, on, dis) => `<label class="zn-chip ${on ? 'on' : ''}"><input type="checkbox" data-${kind}="${z.id}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}>${z.icon} ${esc(z.label)}</label>`;
    el.innerHTML = `<div class="zn-row">${ZONES.map(z => box('z', z, s.zones.includes(z.id))).join('')}</div>
      <p class="hint" style="margin:6px 0 2px">Poate duce ca rezervă (dacă niciun alt calculator nu are zona):</p>
      <div class="zn-row">${ZONES.map(z => box('c', z, s.can.includes(z.id), s.zones.includes(z.id))).join('')}</div>
      <p class="hint">${s.chosen ? '' : 'Încă nu ai ales: acest calculator face tot, ca până acum. '}${s.cap ? `Are ${s.cap.ram} GB RAM și ${s.cap.cpus} nuclee.` : ''}</p>
      <div class="zn-sug" id="znSug"></div>`;
    // 🔎 Z4: what it can carry, as a suggestion you tick yourself
    const g = suggestZones(s.cap, await audioOutputs());
    el.querySelector('#znSug').innerHTML = `<p class="hint" style="margin:8px 0 4px"><b>Ce poate duce acest calculator</b> (verificare, tu decizi)${g.busy ? ' · ⚠ acum e foarte ocupat' : ''}:</p>
      <ul class="zn-why">${ZONES.map(z => `<li class="${g.say[z.id].ok ? 'ok' : 'no'}">${g.say[z.id].ok ? (g.say[z.id].unsure ? '?' : '✓') : '✕'} ${z.icon} ${esc(z.label)}: ${esc(g.say[z.id].why)}</li>`).join('')}
      <li class="${g.ai.ok ? 'ok' : 'no'}">${g.ai.ok ? '✓' : '✕'} ✦ AI local: ${esc(g.ai.why)}</li></ul>
      <button class="mini" id="znApply">Bifează propunerea (${g.zones.map(id => ZONES.find(z => z.id === id).label).join(', ')})</button>`;
    el.querySelector('#znApply').onclick = async () => {
      try { await post({ zones: g.zones }); toast('🖥 Am bifat zonele propuse pentru acest calculator'); } catch (e) { toast(e.message); }
      renderMine(el, onChange); onChange?.();
    };
    el.onchange = async () => {
      const zones = [...el.querySelectorAll('[data-z]:checked')].map(x => x.dataset.z), can = [...el.querySelectorAll('[data-c]:checked')].map(x => x.dataset.c);
      try { await post({ zones, can }); toast('🖥 Am salvat zonele acestui calculator'); } catch (e) { toast(e.message); }
      renderMine(el, onChange); onChange?.();
    };
  }

  /** the table: every computer, its zones (● are, ◐ poate duce), online or not; then the zones nobody has */
  async function renderTable(el) {
    let d; try { d = await get(''); } catch { return; }
    const cell = (c, z) => c.zones.includes(z.id) ? '<td class="zn-has" title="are zona">●</td>' : c.can.includes(z.id) ? '<td class="zn-can" title="poate duce">◐</td>' : '<td class="zn-no">·</td>';
    const rows = d.computers.map(c => `<tr class="${c.online ? '' : 'zn-off'}"><td><span class="zn-dot ${c.online ? 'on' : ''}"></span><b>${esc(c.name)}</b>${c.here ? ' <small>(programul e aici)</small>' : ''}
      <small>${c.online ? 'online' : 'offline'}${d.computers.filter(x => x.name === c.name).length > 1 ? ' · ' + esc(c.url.replace('http://', '')) : ''}${c.cap?.ram ? ` · ${c.cap.ram} GB · ${c.cap.cpus} nuclee` : ''}${c.zonesKnown === false ? ' · versiune veche: face tot' : ''}${c.joined && !c.here ? ' · lucrează pe acest program' : ''}</small></td>${ZONES.map(z => cell(c, z)).join('')}</tr>`).join('');
    const none = ZONES.filter(z => !d.who[z.id].has.length);
    el.innerHTML = `<table class="zn-tab"><thead><tr><th></th>${ZONES.map(z => `<th>${z.icon}<br>${esc(z.label)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
      ${none.length ? `<p class="hint zn-warn">⚠ Niciun calculator online nu are: ${none.map(z => esc(z.label)).join(', ')}.${none.some(z => d.who[z.id].can.length) ? ' O preia cine „poate duce”.' : ''}</p>` : ''}`;
  }
  /** ✦ Z4: on which computer the Assistant's local AI (Ollama) runs; the Assistant itself stays where the program is */
  async function renderAi(el) {
    let d, st; try { d = await get(''); st = await api('/api/ai/settings'); } catch { el.innerHTML = ''; return; }
    const cur = String(st.ollamaUrl || 'http://localhost:11434').replace(/\/+$/, '');
    const opts = d.computers.filter(c => c.here || c.url).map(c => {
      const url = c.here ? 'http://localhost:11434' : c.url.replace(/:\d+$/, ':11434');
      return { url, label: `${c.name}${c.here ? ' (acesta)' : ''}${c.cap?.ram ? ` · ${c.cap.ram} GB` : ''}${c.online ? '' : ' · offline'}` };
    });
    if (!opts.some(o => o.url === cur)) opts.push({ url: cur, label: cur.replace('http://', '') + ' (scris de mână)' });
    el.innerHTML = `<div class="row"><label class="grow">AI-ul local al Asistentului (Ollama) rulează pe
      <select id="znAi">${opts.map(o => `<option value="${esc(o.url)}" ${o.url === cur ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>
      <button class="mini" id="znAiTest">Verifică</button></div><p class="hint" id="znAiNote"></p>`;
    const test = async () => {
      const n = el.querySelector('#znAiNote'); n.textContent = 'Verific…';
      const r = await api('/api/zones/ollama').catch(() => ({ ok: false }));
      n.textContent = r.ok ? `✓ Răspunde${r.models?.length ? ': ' + r.models.slice(0, 4).join(', ') : ', dar nu are încă niciun model (ollama pull qwen2.5:7b)'}.`
        : r.url?.includes('localhost') ? '✕ Nu răspunde. Pornește aplicația Ollama pe acest calculator.'
        : '✕ Nu răspunde. Pe acel calculator Ollama trebuie pornit și deschis pentru rețea: acolo, în Terminal, rulezi o dată „launchctl setenv OLLAMA_HOST 0.0.0.0”, apoi repornești Ollama.';
    };
    el.querySelector('#znAi').onchange = async e => {
      try { await api('/api/ai/settings', { method: 'POST', body: JSON.stringify({ ollamaUrl: e.target.value }) }); toast('✦ AI-ul local: ' + e.target.selectedOptions[0].text); } catch (x) { toast(x.message); }
      test();
    };
    el.querySelector('#znAiTest').onclick = test;
  }
  return { renderMine, renderTable, renderAi };
}
