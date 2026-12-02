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

export function initZones({ esc, toast, remote, localBase }) {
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
      <p class="hint">${s.chosen ? '' : 'Încă nu ai ales: acest calculator face tot, ca până acum. '}${s.cap ? `Are ${s.cap.ram} GB RAM și ${s.cap.cpus} nuclee.` : ''}</p>`;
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
  return { renderMine, renderTable };
}
