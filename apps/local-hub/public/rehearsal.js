// 🎧 Repetițiile mele (etapa 2): from MD&TRACK, the song's tracks go to Reverb online, compressed, so the team can
// rehearse at home. One window: every track of the song with its kind (GUIDE / INSTRUMENTAL / FULL MIX / TRACK,
// guessed from the name, changeable), what is already online, ☁ Trimite / ↻ Înlocuiește / 🗑, and the space used.
const LABEL = { guide: 'GUIDE', instrumental: 'INSTRUMENTAL', full: 'FULL MIX', track: 'TRACK' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mb = b => (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + ' MB';
const clean = s => String(s || '').replace(/\.[a-z0-9]+$/i, '').slice(0, 120);

let box = null;
function shell() {
  if (box) return box;
  box = document.createElement('div');
  box.className = 'modal'; box.id = 'repModal';
  box.innerHTML = `<div class="glass" style="width:min(720px,94vw);max-height:86vh;overflow:auto;padding:18px 20px">
    <div style="display:flex;align-items:center;gap:10px"><h3 style="margin:0;flex:1" id="repTitle">☁ Pentru repetiții</h3>
      <button class="btn" id="repClose" title="Închide">✕</button></div>
    <p class="hint" style="margin:6px 0 12px">Echipa ascultă acasă, pe telefon, în Reverb online → 🎧 Repetițiile mele. Track-urile pleacă
      comprimate (AAC), doar cei puși pe programul cu această cântare și liderii le pot asculta. Click și Cue nu se trimit.</p>
    <label class="check" style="margin-bottom:10px"><input type="checkbox" id="repRights"> Avem dreptul să dăm aceste track-uri echipei pentru repetiții</label>
    <div id="repList">Se încarcă…</div>
    <p class="hint" id="repUsed" style="margin:12px 0 0"></p></div>`;
  document.body.append(box);
  box.addEventListener('click', e => { if (e.target === box || e.target.id === 'repClose') box.classList.remove('show'); });
  return box;
}

/** opts: { songId, title, pin: () => string, toast } */
export async function openRehearsal({ songId, title, pin, toast = alert }) {
  const el = shell(); el.classList.add('show');
  el.querySelector('#repTitle').textContent = '☁ Pentru repetiții · ' + (title || '');
  const list = el.querySelector('#repList'), used = el.querySelector('#repUsed'), rights = el.querySelector('#repRights');
  const req = (url, body) => fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-pin': pin() }, body: JSON.stringify(body) }
    : { headers: { 'x-pin': pin() } }).then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'N-a mers'); return j; });

  async function draw() {
    list.textContent = 'Se încarcă…';
    let d;
    try { d = await req('/api/rehearsal?song=' + encodeURIComponent(songId)); }
    catch (e) { list.innerHTML = `<p class="hint">⚠ ${esc(e.message)}</p>`; used.textContent = ''; return; }
    const online = d.audio || [];
    used.textContent = d.quota ? `Spațiul pentru repetiții: ${mb(d.used || 0)} din ${mb(d.quota)} (toate cântările).` : '';
    const rows = (d.stems || []).map(s => {
      const name = clean(s.name || s.file), have = online.find(a => a.name === name);
      const kind = have?.kind || s.kind;
      const opts = ['', 'guide', 'instrumental', 'full', 'track'].map(k => `<option value="${k}"${k === (kind || '') ? ' selected' : ''}>${k ? LABEL[k] : '— nu se trimite —'}</option>`).join('');
      return `<div class="row" style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line,#8883)" data-file="${esc(s.file)}" data-name="${esc(name)}">
        <b style="flex:1 1 auto;min-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(s.file)}">${esc(name)}</b>
        <select data-k style="flex:0 0 160px;width:160px">${opts}</select>
        <span class="hint" style="flex:0 0 auto;min-width:90px;text-align:right">${have ? '✓ online · ' + mb(have.bytes) : '—'}</span>
        <button class="btn pill" data-up>${have ? '↻ Înlocuiește' : '☁ Trimite'}</button>
        ${have ? `<button class="btn" data-del="${esc(have.id)}" title="Șterge din Reverb online (rămâne aici)">🗑</button>` : ''}</div>`;
    });
    const orphans = online.filter(a => !(d.stems || []).some(s => clean(s.name || s.file) === a.name))
      .map(a => `<div class="row" style="display:flex;gap:8px;align-items:center;padding:6px 0"><b style="flex:1">${esc(a.name)}</b>
        <span class="hint">${LABEL[a.kind]} · ${mb(a.bytes)} · nu mai e printre track-uri</span><button class="btn" data-del="${esc(a.id)}">🗑</button></div>`);
    list.innerHTML = (d.error ? `<p class="hint" style="color:var(--warn,#d97706)">⚠ ${esc(d.error)}</p>` : '') +
      (rows.length || orphans.length ? rows.join('') + orphans.join('') : '<p class="hint">Cântarea nu are track-uri. Adaugă-le cu ＋ Track-uri.</p>');
  }

  list.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const row = b.closest('[data-file]');
    try {
      if (b.dataset.del) {
        if (!confirm('Șterg copia din Reverb online? Track-ul rămâne pe acest calculator.')) return;
        b.disabled = true; await req('/api/rehearsal/delete', { id: b.dataset.del }); toast('🗑 Șters din Reverb online'); return draw();
      }
      if (b.dataset.up !== undefined && row) {
        const kind = row.querySelector('[data-k]').value;
        if (!kind) return toast('Alege întâi ce fel de track e (GUIDE, INSTRUMENTAL, FULL MIX sau TRACK).');
        if (!rights.checked) return toast('Bifează întâi că aveți dreptul să le dați echipei.');
        b.disabled = true; b.textContent = '⏳ Comprim și trimit…';
        const r = await req('/api/rehearsal/upload', { song: songId, file: row.dataset.file, kind, name: row.dataset.name });
        toast(`☁ ${row.dataset.name}: e în Reverb online` + (r.used != null ? ` (${mb(r.used)} folosiți)` : ''));
        return draw();
      }
    } catch (err) { toast('⚠ ' + err.message); b.disabled = false; draw(); }
  };
  await draw();
}
