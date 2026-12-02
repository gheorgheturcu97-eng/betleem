// 🎧 Repetițiile mele (pachetul 2): from MD&TRACK, the song goes to Reverb online, compressed, so the team can rehearse
// at home. One window: each track of the song with its group (Click / Guide / Trupa / a fader of its own / the whole mix
// / not sent; guessed from the name, changeable), what the phone will have (one fader per group), whether the song has
// its section map, and one ☁ Trimite for the whole song. The space used is under it.
const LABEL = { click: 'Click', guide: 'Guide', band: 'Trupa', track: 'Fader separat', full: 'Mix întreg', '': '— nu se trimite —' };
const KIND = { click: 'Click', guide: 'Guide', band: 'Trupa', track: 'Fader', full: 'Mix (ecran blocat)', instrumental: 'Instrumental' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mb = b => (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + ' MB';

let box = null;
function shell() {
  if (box) return box;
  box = document.createElement('div');
  box.className = 'modal'; box.id = 'repModal';
  box.innerHTML = `<div class="glass" style="width:min(760px,94vw);max-height:88vh;overflow:auto;padding:18px 20px">
    <div style="display:flex;align-items:center;gap:10px"><h3 style="margin:0;flex:1" id="repTitle">☁ Pentru repetiții</h3>
      <button class="btn" id="repClose" title="Închide">✕</button></div>
    <p class="hint" style="margin:6px 0 12px">Pe telefon, în Reverb online → 🎧 Repetițiile mele, fiecare grupă e un fader: Click, Guide, Trupa
      (track-urile ei amestecate aici) și ce lași separat. Mixul întreg cântă cu ecranul blocat. Doar cei puși pe program și liderii le aud.</p>
    <label class="check" style="margin-bottom:10px"><input type="checkbox" id="repRights"> Avem dreptul să dăm aceste track-uri echipei pentru repetiții</label>
    <div id="repList">Se încarcă…</div>
    <div id="repPlan" style="margin-top:14px"></div>
    <div style="display:flex;gap:10px;align-items:center;margin-top:14px;flex-wrap:wrap"><button class="btn pill" id="repSend">☁ Trimite cântarea</button>
      <span class="hint" id="repMsg" style="flex:1;min-width:200px"></span></div>
    <p class="hint" id="repUsed" style="margin:12px 0 0"></p></div>`;
  document.body.append(box);
  box.addEventListener('click', e => { if (e.target === box || e.target.id === 'repClose') box.classList.remove('show'); });
  return box;
}

/** opts: { songId, title, pin: () => string, toast } */
export async function openRehearsal({ songId, title, pin, toast = alert }) {
  const el = shell(); el.classList.add('show');
  el.querySelector('#repTitle').textContent = '☁ Pentru repetiții · ' + (title || '');
  const $ = s => el.querySelector(s), list = $('#repList'), planBox = $('#repPlan'), used = $('#repUsed'), rights = $('#repRights'), send = $('#repSend'), msg = $('#repMsg');
  const req = (url, body) => fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-pin': pin() }, body: JSON.stringify(body) }
    : { headers: { 'x-pin': pin() } }).then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'N-a mers'); return j; });
  msg.textContent = '';

  function drawPlan(d) {
    const online = d.audio || [];
    const rows = (d.plan || []).map(o => { const have = online.find(a => a.kind === o.kind && a.name === o.name);
      return `<div style="display:flex;gap:8px;padding:3px 0"><b style="flex:1">${esc(o.kind === 'track' ? o.name : KIND[o.kind])}</b>
        <span class="hint">${o.tracks > 1 ? o.tracks + ' track-uri amestecate' : '1 track'}</span>
        <span class="hint" style="min-width:110px;text-align:right">${have ? '✓ online · ' + mb(have.bytes) : 'nou'}</span></div>`; });
    const gone = online.filter(a => !(d.plan || []).some(o => o.kind === a.kind && o.name === a.name))
      .map(a => `<div style="display:flex;gap:8px;padding:3px 0;opacity:.7"><span style="flex:1">${esc(a.name)}</span><span class="hint">${mb(a.bytes)} · se șterge la trimitere</span></div>`);
    const map = d.map?.stale ? `🗺 Harta secțiunilor nu se mai potrivește cu versurile (${esc(d.map.stale)}): versurile sau ordinea s-au schimbat după ce a fost făcută. Refă-o în MD&TRACK (✦ Secțiuni automat); până atunci telefonul cântă, dar nu urmărește versurile.`
      : d.map ? `🗺 Harta secțiunilor: ${d.map.sections} ${d.map.sections === 1 ? 'secțiune' : 'secțiuni'}${d.map.sure < d.map.sections ? ` (${d.map.sections - d.map.sure} de verificat în MD&TRACK)` : ', toate sigure'}. Pe telefon, secțiunea curentă e colorată și se poate sări la ea.`
      : '🗺 Cântarea n-are încă harta secțiunilor (MD&TRACK → ✦ Secțiuni automat). Fără ea, telefonul cântă, dar nu urmărește versurile.';
    planBox.innerHTML = `<b>Pe telefon</b>${rows.join('') || '<p class="hint">Nimic de trimis: alege o grupă la cel puțin un track.</p>'}${gone.join('')}<p class="hint" style="margin:8px 0 0">${map}</p>`;
    used.textContent = d.quota ? `Spațiul pentru repetiții: ${mb(d.used || 0)} din ${mb(d.quota)} (toate cântările).` : '';
  }

  async function draw() {
    list.textContent = 'Se încarcă…';
    let d;
    try { d = await req('/api/rehearsal?song=' + encodeURIComponent(songId)); }
    catch (e) { list.innerHTML = `<p class="hint">⚠ ${esc(e.message)}</p>`; planBox.innerHTML = ''; used.textContent = ''; return; }
    const opts = g => ['click', 'guide', 'band', 'track', 'full', ''].map(k => `<option value="${k}"${k === g ? ' selected' : ''}>${LABEL[k]}</option>`).join('');
    list.innerHTML = (d.error ? `<p class="hint" style="color:var(--warn,#d97706)">⚠ ${esc(d.error)}</p>` : '') + ((d.stems || []).map(s =>
      `<div class="row" style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line,#8883)" data-file="${esc(s.file)}">
        <b style="flex:1 1 auto;min-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(s.file)}">${esc(s.name || s.file)}</b>
        <select data-g style="flex:0 0 170px;width:170px">${opts(s.group)}</select>
        <span class="hint" style="flex:0 0 78px">${s.group === s.guess ? 'după nume' : 'ales de tine'}</span></div>`).join('')
      || '<p class="hint">Cântarea nu are track-uri. Adaugă-le cu ＋ Track-uri.</p>');
    drawPlan(d);
  }

  list.onchange = async e => {
    const sel = e.target.closest('[data-g]'); if (!sel) return;
    const file = sel.closest('[data-file]').dataset.file;
    try { await req('/api/rehearsal/groups', { song: songId, groups: { [file]: sel.value } }); await draw(); }
    catch (err) { toast('⚠ ' + err.message); draw(); }
  };
  send.onclick = async () => {
    if (!rights.checked) return toast('Bifează întâi că aveți dreptul să le dați echipei.');
    send.disabled = true; msg.textContent = '⏳ Amestec, comprim și trimit… (câteva secunde pe fiecare grupă)';
    try {
      const r = await req('/api/rehearsal/send', { song: songId });
      msg.textContent = (r.sent.length ? `☁ Trimise: ${r.sent.length}` : 'Nimic nou de trimis') + (r.skipped ? ` · ${r.skipped} erau deja` : '')
        + (r.removed ? ` · ${r.removed} vechi șterse` : '') + (r.errors.length ? ' · ⚠ ' + r.errors.join(' · ') : '');
    } catch (err) { msg.textContent = '⚠ ' + err.message; }
    send.disabled = false; draw();
  };
  await draw();
}
