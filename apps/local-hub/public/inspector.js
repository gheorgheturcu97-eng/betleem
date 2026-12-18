// 🔍 The inspector: double-click (or hold a finger / the mouse for half a second) on anything in Proiectez and a panel
// opens on the right with every detail of that thing, like the Inspector in ProPresenter: a slide (text, section, font,
// colours, position, transition, lights), a moment of the program (name, minutes, key, lines, Look, background, lights,
// auto-advance), a background, a song from the library. Every change goes on the screens at once and ⌘Z undoes it.
// It only sends the commands the hub already knows; nothing here is a second copy of a feature.
import { KEYS } from '/core/song.js';
import { KIN, PRESETS } from '/kinetic.js';

const SECTIONS = ['Verse 1', 'Verse 2', 'Verse 3', 'Verse 4', 'Pre-Chorus', 'Chorus', 'Chorus 2', 'Bridge', 'Tag', 'Intro', 'Interlude', 'Ending'];
const TR = [['cut', 'Tăiere'], ['fade', 'Stingere'], ['crossfade', 'Trecere lină'], ['dissolve', 'Dizolvare'],
  ['kin', '🎬 Text animat (după secțiune)'], ...Object.entries(PRESETS).map(([k, p]) => ['kin:' + k, '🎬 ' + p.label]),   // 🎬 the words move, the look stays
  ...KIN];   // ✨ concert styles: font + motion, in the song's tempo (kinetic.js)

/** 💡 every light scene: the MIDI ones (sent by the computer with the cable) and the DMX ones (sent by the hub) */
const allLights = S => [...(S.lights?.scenes || []), ...(S.dmx?.scenes || []).map(x => ({ id: x.id, name: 'DMX · ' + x.name }))];

export function createInspector(ctx) {
  const { esc, send, toast, ask } = ctx;
  const el = document.createElement('aside');
  el.id = 'insp'; el.className = 'insp'; el.setAttribute('aria-label', 'Detalii');
  el.innerHTML = `<header><span class="k" id="inK"></span><b id="inT"></b><button class="icon x" id="inX" title="Închide (Esc)">✕</button></header>
    <div class="quick" id="inQ"></div><div class="body" id="inB"></div>`;
  document.body.appendChild(el);
  const $ = id => el.querySelector('#' + id);
  let cur = null;              // { kind, i, slide, name, id }
  let scope = 'slide';         // where a slide's look goes: this slide / the whole song / every song
  const open = what => { const h = document.querySelector('header.top')?.getBoundingClientRect(); if (h && h.bottom > 0 && innerWidth > 700) el.style.top = Math.round(h.bottom + 10) + 'px';
    cur = what; el.classList.add('show'); document.body.classList.add('insp-on'); draw(true); };
  const close = () => { cur = null; el.classList.remove('show'); document.body.classList.remove('insp-on'); };
  $('inX').onclick = close;
  addEventListener('keydown', e => { if (e.key === 'Escape' && cur && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) { e.stopImmediatePropagation(); close(); } }, true);

  // ---- small builders (one look for every control)
  const openSecs = new Set(['Text', 'Secțiunea', 'Aspect', 'Detalii', 'Cântarea', 'Versuri']);   // remembered while the app is open
  const IC = { Text: 'type', 'Secțiunea': 'tag', Aspect: 'palette', Fundal: 'image', Lumini: 'lightbulb', Props: 'layers', Detalii: 'list', 'Cântarea': 'music', Prezentarea: 'presentation', Versuri: 'file-text', 'Comandă': 'zap' };
  const sec = (title, body) => `<details class="sec" data-sec-name="${title}" ${openSecs.has(title) ? 'open' : ''}><summary><i data-ic="${IC[title] || 'circle-dot'}"></i>${title}</summary><div class="in">${body}</div></details>`;
  const row = (label, ctl) => `<label class="r"><span>${label}</span>${ctl}</label>`;
  const opt = (v, t, c) => `<option value="${esc(v)}"${String(v) === String(c) ? ' selected' : ''}>${esc(t)}</option>`;
  const seg = (k, list, c) => `<span class="sg" data-k="${k}">${list.map(([v, t, tip]) => `<button type="button" data-v="${esc(v)}" class="${String(v) === String(c) ? 'on' : ''}" ${tip ? `title="${esc(tip)}"` : ''}>${t}</button>`).join('')}</span>`;
  const range = (k, v, min, max, step, unit = '') => `<span class="rg"><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}"><output>${v}${unit}</output></span>`;
  const tog = (k, on, t) => `<button type="button" class="tg${on ? ' on' : ''}" data-tog="${k}">${t}</button>`;

  function draw(first) {
    const S = ctx.S; if (!cur || !S) return;
    if (!first && el.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.activeElement.type !== 'range') return;  // no redraw under the cursor
    const keep = el.querySelector('.body')?.scrollTop || 0;
    const fn = { slide: drawSlide, item: drawItem, bg: drawBg, song: drawSong }[cur.kind];
    if (!fn || fn(S) === false) return close();
    ctx.posters?.($('inB'));
    $('inB').scrollTop = first ? 0 : keep;
  }

  // ---- shared pieces: the backgrounds as pictures, the Props as switches
  // 🖼 a film shows as its small picture (ctx.posters fills it in): ninety films opened at once here closed the window
  const thumb = n => /\.(mp4|webm|mov)$/i.test(n) ? `<img data-poster="${esc(n)}" alt="">` : `<img loading="lazy" src="/media/${encodeURIComponent(n)}" alt="">`;
  // 18 Dec 2026: every background (not only the first 90), with a search box; the pictures load as you scroll to them
  let bgScope = 'slide', bgQ = '';                   // a slide's Fundal: only this slide (default) · its section · the whole song
  const bgGrid = cur => `<input class="bgq" data-bgq placeholder="Caută fundal…" value="${esc(bgQ)}"><div class="bgs">${['', ...(ctx.media() || []).filter(m => m !== 'logo.png' && !/\.(mp3|wav|m4a|ogg|aac)$/i.test(m))]
    .map(n => `<button data-bg="${esc(n)}" class="${cur === n ? 'on' : ''}" title="${esc(n || 'Fără fundal')}">${n ? thumb(n) : '<span>Fără</span>'}</button>`).join('')}</div>`;
  const propsList = S => (S.props || []).length ? `<div class="props">${S.props.map(p => `<button data-prop="${esc(p.id)}" class="${p.on ? 'on' : ''}"><i data-ic="layers"></i>${esc(p.name)}<span class="sw"></span></button>`).join('')}</div><small class="hint">Stau peste orice slide până le oprești.</small>`
    : '<p class="hint">Niciun Prop încă (logo, bandă, anunț). Le faci din Fundaluri → Props.</p>';
  const macroPick = (doKey, curId, when) => (ctx.S.macros || []).length
    ? row('Rulează', `<select data-do="${doKey}">${opt('', '— nimic —', curId || '')}${ctx.S.macros.map(m => opt(m.id, m.name, curId || '')).join('')}</select>`) + `<small class="hint">${when}</small>`
    : '<p class="hint">Nicio comandă încă. Le scrii din (bara de sus) → Editează.</p>';
  // ---- a slide
  function styleOf(S, it, i) {
    const base = { ...S.display.main, ...(it.display || {}) };
    return scope === 'slide' ? { ...base, ...(it.slideStyles?.[i] || {}) } : scope === 'song' ? base : S.display.main;
  }
  function drawSlide(S) {
    const it = S.setlist[cur.i]; const slides = cur.i === ctx.sel ? ctx.slides() : null;
    const sl = slides?.[cur.slide]; if (!it || !sl) return false;
    const song = it.kind === 'song', st = styleOf(S, it, cur.slide), live = S.live.item === cur.i && S.live.slide === cur.slide && !S.live.pre;
    $('inK').textContent = 'Slide'; $('inK').style.setProperty('--c', sl.label ? ctx.sectionColor(sl.label) : '#8c929a');
    $('inT').textContent = `${cur.slide + 1} · ${sl.label || 'fără secțiune'} · ${it.title || ''}`;
    $('inQ').innerHTML = `<button data-do="live" class="${live ? 'on' : ''}"><i data-ic="${live ? 'circle-dot' : 'play'}"></i>${live ? 'Pe ecran' : 'Pe ecran'}</button>
      ${song ? `<button data-do="dup" title="Repetă slide-ul după el (doar în acest program)"><i data-ic="copy"></i>Repetă</button><button data-do="full" title="Editorul mare: straturi, poziția textului, imagini"><i data-ic="square-pen"></i>Editor mare</button><button data-do="del" class="dng" title="Scoate slide-ul din acest program"><i data-ic="trash-2"></i></button>` : ''}
      <span style="flex:1"></span><button data-do="prev" title="Slide-ul anterior"><i data-ic="chevron-left"></i></button><button data-do="next" title="Slide-ul următor"><i data-ic="chevron-right"></i></button>`;
    const text = sl.lines.map(l => ctx.stripChords(l)).join('\n');
    const lights = allLights(S);
    const words = song || !!it.texts?.length;
    $('inB').innerHTML = (words ? sec('Text', `<textarea id="inText" rows="${Math.max(3, sl.lines.length + 1)}" spellcheck="false">${esc(text)}</textarea>
        <div class="bar"><small>${song ? 'Acordurile rămân pe cuvintele lor.' : ''}</small><span class="grow"></span><button data-do="saveText" class="acc-b">Salvează textul</button></div>`)
        + (sl.notes ? `<div class="sub">Notițele (le vede predicatorul)</div><p class="hint" style="padding:0;white-space:pre-line">${esc(sl.notes)}</p>` : '') : '')
      + (song ? sec('Secțiunea', `<div class="chips">${SECTIONS.map(x => `<button data-sec="${esc(x)}" class="${x === sl.label ? 'on' : ''}" style="--c:${ctx.sectionColor(x)}">${x}</button>`).join('')}<button data-sec="" title="Alt nume">Alt nume…</button></div>`) : '')
      + sec('Aspect', `${seg('scope', [['slide', 'Acest slide'], ['song', 'Toată cântarea'], ['all', 'Toate']], scope)}
        ${row('Font', `<select data-k="font">${ctx.fonts()}</select>`)}
        ${row('Mărime', range('size', st.size ?? 6, 2, 16, 0.1))}
        ${row('Greutate', `<select data-k="weight">${[[400, 'Normal'], [500, 'Medium'], [600, 'Semibold'], [700, 'Bold'], [800, 'Extra bold']].map(([v, t]) => opt(v, t, st.weight ?? 600)).join('')}</select>`)}
        ${row('Culoare', `<input type="color" data-k="color" value="${esc(st.color || '#ffffff')}">${song ? `<small>acorduri</small><input type="color" data-k="chordColor" value="${esc(st.chordColor || '#ffcc66')}">` : ''}`)}
        ${row('Aliniere', seg('align', [['left', '⇤', 'Stânga'], ['center', '↔', 'Centru'], ['right', '⇥', 'Dreapta']], st.align || 'center') + seg('valign', [['top', 'Sus'], ['middle', 'Mijloc'], ['bottom', 'Jos']], st.valign || 'middle'))}
        ${row('Rânduri', range('lineHeight', st.lineHeight ?? 1.3, 0.8, 2.2, 0.05))}
        ${row('Fundal mai întunecat', range('dim', st.dim ?? 35, 0, 90, 1, '%'))}
        <div class="tgs">${tog('upper', st.upper, 'MAJUSCULE')}${tog('shadow', st.shadow, 'Umbră')}${tog('italic', st.italic, 'Italic')}</div>
        <div class="sub">Tranziția</div>
        ${row('Felul', `<select data-k="tr">${TR.map(([v, t]) => opt(v, t, st.tr || 'cut')).join('')}</select>`)}
        ${row('Durata', range('trDur', st.trDur ?? 500, 0, 3000, 50, ' ms'))}
        <div class="bar">${scope === 'song' ? '<button data-do="copyLook" title="Același text, Look și fundal pe toate cântările din program"><i data-ic="copy"></i> Pe toate cântările</button>' : ''}<span class="grow"></span><button data-do="resetLook" title="Înapoi la aspectul general"><i data-ic="refresh-cw"></i> Aspectul general</button></div>`)
      + sec('Fundal', (() => {   // 🖼 18 Dec 2026: on one slide (so the picture can build slide by slide), on its section, or on all of it
          const k = bgScope === 'sec' && !sl.label ? 'slide' : bgScope, b = it.slideBgs || {};
          const now = k === 'slide' ? b['s:' + cur.slide] ?? '' : k === 'sec' ? b['l:' + sl.label] ?? '' : it.background || '';
          const btn = (v, t, tip) => `<button type="button" data-bgs="${v}" class="${k === v ? 'on' : ''}" title="${tip}">${t}</button>`;
          return `<span class="sg bgsc">${btn('slide', 'Doar acest slide', 'Fundalul apare doar pe slide-ul ' + (cur.slide + 1))}${sl.label ? btn('sec', esc(sl.label), 'Pe toate slide-urile secțiunii ' + esc(sl.label)) : ''}${btn('song', song ? 'Toată cântarea' : 'Tot momentul', 'Fundalul întregului moment')}</span>`
            + bgGrid(now) + `<small class="hint">${k === 'slide' ? `Doar slide-ul ${cur.slide + 1}: are prioritate față de secțiune și cântare. „Fără” îl scoate.` : k === 'sec' ? `Toate slide-urile „${esc(sl.label)}”.` : `Fundalul ${song ? 'întregii cântări' : 'acestui moment'}: apare singur când intră pe ecran.`}</small>`; })())
      + sec('Lumini', lights.length ? (song ? row(esc(sl.label || 'Secțiunea'), `<select data-do="light">${opt('', '— fără —', '')}${lights.map(x => opt(x.id, x.name, ctx.songLight?.(it, sl.label))).join('')}</select>`) : '')
          + row('Acest slide', `<select data-do="slideLight">${opt('', '— fără —', it.slideLights?.[cur.slide] || '')}${lights.map(l => opt(l.id, l.name, it.slideLights?.[cur.slide] || '')).join('')}</select>`)
          + row('Tot momentul', `<select data-do="itemLight">${opt('', '— fără —', it.light || '')}${lights.map(l => opt(l.id, l.name, it.light || '')).join('')}</select>`)
          + `<small class="hint">Scena pornește singură când intră pe ecran ${song ? esc(sl.label || 'secțiunea') + ', acest slide sau momentul' : 'acest slide sau momentul'}. Pe slide-ul cu lumină vezi (doar aici, nu pe proiector).</small>`
        : '<p class="hint">Nicio scenă de lumini încă. Le faci din Fundaluri → Lumini.</p>')
      + sec('Props', propsList(S))
      + sec('Comandă', macroPick('slideMacro', it.slideMacros?.[cur.slide], 'Comanda pornește singură când acest slide intră pe ecran (lumini, mesaj, Look, semnal la mixer…).'));
    const f = $('inB').querySelector('[data-k="font"]'); if (f) f.value = st.font || '';
  }
  function setStyle(patch) {
    const S = ctx.S, it = S.setlist[cur.i]; if (!it) return;
    if (scope === 'all') return send({ type: 'slideStyle', item: cur.i, scope: 'all', patch });
    if (scope === 'song') return send({ type: 'slideStyle', item: cur.i, scope: 'song', patch: { ...(it.display || {}), ...patch } });
    send({ type: 'slideStyle', item: cur.i, slide: cur.slide, patch: { ...(it.slideStyles?.[cur.slide] || {}), ...patch } });
  }

  // ---- a moment of the program
  function drawItem(S) {
    const it = S.setlist[cur.i]; if (!it) return false;
    const song = it.kind === 'song', media = ctx.media() || [], looks = S.looks || [], lights = allLights(S);
    $('inK').textContent = song ? 'Cântare' : (ctx.KIND[it.kind] || 'Moment'); $('inK').style.setProperty('--c', song ? '#4d7cff' : '#d9a441');
    $('inT').textContent = `${cur.i + 1} · ${it.title || ctx.KIND[it.kind] || ''}`;
    const live = S.live.item === cur.i;
    $('inQ').innerHTML = `<button data-do="go" class="${live ? 'on' : ''}"><i data-ic="${live ? 'circle-dot' : 'play'}"></i>Pe ecran</button>
      ${song ? '<button data-do="md" title="Deschide în MD&TRACK"><i data-ic="audio-lines"></i>MD&TRACK</button><button data-do="pdf" title="Foaia cu acorduri"><i data-ic="file-text"></i>PDF</button>' : '<button data-do="attach" title="PowerPoint, Keynote, PDF, poze"><i data-ic="paperclip"></i>Prezentare</button>'}
      <button data-do="dupItem" title="Dublează"><i data-ic="copy"></i></button><button data-do="delItem" class="dng" title="Scoate din program"><i data-ic="trash-2"></i></button>`;
    $('inB').innerHTML = sec('Detalii', `${row('Nume', `<input data-it="title" value="${esc(it.title || '')}" ${song ? 'disabled title="Numele cântării se schimbă în bibliotecă"' : ''}>`)}
        ${row('Minute', `<input data-it="minutes" type="number" min="0" max="240" value="${esc(it.minutes ?? '')}" placeholder="—">`)}
        ${row('Cine', `<input data-it="leader" value="${esc(it.leader || '')}" placeholder="ex. Andrei">`)}`)
      + (song ? sec('Cântarea', `${row('Ton', `<select data-do="key">${opt('', '— original —', it.key || '')}${KEYS.map(k => opt(k, k, it.key || '')).join('')}</select>`)}
        ${row('Rânduri pe slide', `<span class="step"><button data-do="rows-">−</button><b>${it.maxLines || S.linesDefault || 4}</b><button data-do="rows+">＋</button></span>`)}
        <div class="tgs">${tog('bilingual', it.bilingual, 'Bilingv (engleza dedesubt)')}${tog('collect', !!it.collect, 'Colectă: versuri sus + QR')}</div>
        <div class="bar"><span class="grow"></span><button data-do="arr" title="Ordinea secțiunilor, aranjamentele salvate">Ordinea secțiunilor…</button></div>`) : '')
      + (!song && it.kind !== 'bible' ? sec('Prezentarea', `${row('Singur, la fiecare', `<span class="step"><input data-do="auto" type="number" min="0" max="600" value="${esc(it.autoAdvance || '')}" placeholder="—" style="width:80px"><small>secunde</small></span>`)}
        <div class="tgs">${tog('loop', it.loop, 'În buclă (anunțuri)')}</div>
        <div class="bar"><span class="grow"></span><button data-do="canva">Din Canva…</button></div>`) : '')
      + sec('Aspect', row('Look', `<select data-do="look">${opt('', '— rămâne cum e —', it.look || '')}${looks.map(l => opt(l.id, l.name, it.look || '')).join('')}</select>`)
        + `<small class="hint">Când momentul intră pe ecran, trece singur la Look-ul ales.</small>`
        + `<div class="bar"><span class="grow"></span><button data-do="copyLook" title="Același aspect al textului, Look și fundal pe ${song ? 'toate cântările' : 'toate momentele'} din program"><i data-ic="copy"></i> ${song ? 'Pe toate cântările' : 'Pe tot programul'}</button></div>`)
      + sec('Fundal', bgGrid(it.background || ''))
      + sec('Lumini', lights.length ? row('Scena', `<select data-do="itemLight">${opt('', '— fără —', it.light || '')}${lights.map(l => opt(l.id, l.name, it.light || '')).join('')}</select>`)
        : '<p class="hint">Nicio scenă de lumini încă. Le faci din Fundaluri → Lumini.</p>')
      + sec('Props', propsList(S))
      + sec('Comandă', macroPick('itemMacro', it.macro, 'Comanda pornește singură când acest moment începe (de ex. „Rugăciune”: lumină caldă + fundal + numărătoare).'));
  }

  // ---- a background, a song from the library
  function drawBg() {
    if (cur.name && !(ctx.media() || []).includes(cur.name)) return false;
    $('inK').textContent = 'Fundal'; $('inK').style.setProperty('--c', '#30a46c'); $('inT').textContent = cur.name || 'Fără fundal';
    $('inQ').innerHTML = `<button data-do="bgNow"><i data-ic="play"></i>Pune acum</button><button data-do="bgPin" title="Apare singur când intră momentul ales din program"><i data-ic="pin"></i>Pe momentul ales</button>${cur.name ? '<button data-do="bgDel" class="dng" title="Mută în Coș"><i data-ic="trash-2"></i></button>' : ''}`;
    $('inB').innerHTML = cur.name ? `<div class="pv">${/\.(mp4|webm|mov)$/i.test(cur.name) ? `<video src="/media/${encodeURIComponent(cur.name)}" muted autoplay loop playsinline></video>` : `<img src="/media/${encodeURIComponent(cur.name)}" alt="">`}</div>` : '';
  }
  function drawSong() {
    $('inK').textContent = 'Bibliotecă'; $('inK').style.setProperty('--c', '#4d7cff'); $('inT').textContent = cur.title || 'Cântare';
    $('inQ').innerHTML = '<button data-do="songAdd"><i data-ic="plus"></i>În program</button><button data-do="songEdit"><i data-ic="pencil"></i>Editează</button><button data-do="songCopy"><i data-ic="clipboard"></i>Copiază</button><button data-do="songDel" class="dng" title="Șterge din bibliotecă"><i data-ic="trash-2"></i></button>';
    $('inB').innerHTML = cur.body ? sec('Versuri', `<pre class="lyr">${esc(cur.body.split('\n').map(l => ctx.stripChords(l)).join('\n'))}</pre>`) : '<p class="hint">Se încarcă…</p>';
    if (!cur.body) fetch('/api/songs/' + cur.id).then(r => r.json()).then(s => { if (cur?.id === s.id) { cur.body = s.body; cur.title = s.title; draw(true); } }).catch(() => {});
  }

  // ---- what the controls do
  el.addEventListener('toggle', e => { const d = e.target; if (d.dataset?.secName) d.open ? openSecs.add(d.dataset.secName) : openSecs.delete(d.dataset.secName); }, true);
  el.addEventListener('click', async e => {
    const S = ctx.S; if (!cur || !S) return;
    const b = e.target.closest('button'); if (!b) return;
    const it = S.setlist[cur.i];
    const sg = b.closest('.sg');
    if (sg) {
      const k = sg.dataset.k, v = b.dataset.v;
      if (k === 'scope') { scope = v; return draw(true); }
      setStyle({ [k]: v }); return;
    }
    if (b.dataset.tog) {
      const k = b.dataset.tog, on = !b.classList.contains('on');
      if (k === 'bilingual') send({ type: 'itemBilingual', item: cur.i, on });
      else if (k === 'collect') send({ type: 'collect', item: cur.i, on });
      else if (k === 'loop') send({ type: 'autoAdvance', item: cur.i, seconds: it?.autoAdvance || 8, loop: on });
      else setStyle({ [k]: on });
      b.classList.toggle('on', on); return;
    }
    if (b.dataset.sec != null) {
      let label = b.dataset.sec;
      if (!label) { const r = await ask('Numele secțiunii', [{ label: 'Nume', value: '' }], 'Pune'); label = r?.[0]?.trim(); if (!label) return; }
      send({ type: 'slideSection', item: cur.i, slide: cur.slide, label }); return;
    }
    if (b.dataset.prop) { const on = !b.classList.contains('on'); send({ type: 'toggleProp', id: b.dataset.prop, on }); b.classList.toggle('on', on); return; }
    if (b.dataset.bgs) { bgScope = b.dataset.bgs; draw(false); return; }
    if (b.dataset.bg != null) {
      if (cur.kind === 'slide') { const sl = ctx.slides()?.[cur.slide], k = bgScope === 'sec' && sl?.label ? 'l:' + sl.label : bgScope === 'song' ? '' : 's:' + cur.slide;
        if (k) { send({ type: 'slideBg', item: cur.i, key: k, value: b.dataset.bg || null }); toast(b.dataset.bg ? (k.startsWith('s:') ? `Fundal pus doar pe slide-ul ${cur.slide + 1}` : `Fundal pus pe „${sl.label}”`) : 'Fundalul scos'); return; } }
      send({ type: 'itemBackground', item: cur.i, value: b.dataset.bg }); return; }
    const d = b.dataset.do; if (!d) return;
    const slides = ctx.slides();
    switch (d) {
      case 'live': send({ type: 'go', item: cur.i, slide: cur.slide }); break;
      case 'prev': case 'next': { const n = cur.slide + (d === 'next' ? 1 : -1); if (slides[n]) { cur.slide = n; draw(true); } break; }
      case 'dup': send({ type: 'duplicateSlide', item: cur.i, slide: cur.slide }); toast('Slide-ul se repetă după el'); break;
      case 'full': ctx.openSlideEditor(cur.slide); break;
      case 'del': ctx.removeSlide(cur.slide); close(); break;
      case 'saveText': { const t = $('inText').value; if (!t.trim()) return toast('Slide-ul nu poate fi gol'); send({ type: 'editSlide', item: cur.i, slide: cur.slide, text: t }); toast('Textul e salvat'); $('inText').blur(); break; }
      case 'resetLook': if (scope === 'slide') send({ type: 'slideStyle', item: cur.i, slide: cur.slide, patch: null }); else if (scope === 'song') send({ type: 'slideStyle', item: cur.i, scope: 'song', patch: null }); else toast('„Toate” e chiar aspectul general'); break;
      case 'go': send({ type: 'go', item: cur.i, slide: 0 }); break;
      case 'copyLook': { const all = it.kind !== 'song'; send({ type: 'copyLook', item: cur.i, to: all ? 'all' : 'songs' }); toast((all ? 'Tot programul' : 'Toate cântările din program') + ' arată acum ca „' + (it.title || 'acesta') + '” · ⌘Z anulează'); break; }
      case 'md': ctx.openMusic(cur.i); close(); break;
      case 'pdf': window.open('/print.html?song=' + encodeURIComponent(it.songId) + (it.key ? '&key=' + encodeURIComponent(it.key) : ''), '_blank'); break;
      case 'attach': ctx.attachTo(cur.i); break;
      case 'canva': ctx.openCanva(cur.i); break;
      case 'arr': ctx.openArrangement(cur.i); close(); break;
      case 'dupItem': ctx.A.item.dup({ i: cur.i }); break;
      case 'delItem': ctx.A.item.del({ i: cur.i }); close(); break;
      case 'rows-': case 'rows+': { const n = Math.min(8, Math.max(1, (it.maxLines || S.linesDefault || 4) + (d === 'rows+' ? 1 : -1)));
        send({ type: 'arrangement', item: cur.i, value: it.arrangement || null, maxLines: n }); break; }
      case 'bgNow': send({ type: 'background', value: cur.name }); break;
      case 'bgPin': { const i = ctx.sel; if (!S.setlist[i]) return toast('Alege întâi un moment din program'); send({ type: 'itemBackground', item: i, value: cur.name }); toast('Fundalul apare la „' + (S.setlist[i].title || '') + '”'); break; }
      case 'bgDel': ctx.A.bg.del({ name: cur.name }); close(); break;
      case 'songAdd': ctx.addSong(cur.id); break;
      case 'songEdit': ctx.A.song.open({ id: cur.id }); close(); break;
      case 'songCopy': ctx.A.song.copy({ id: cur.id }); break;
      case 'songDel': ctx.A.song.del({ id: cur.id }); close(); break;
    }
  });
  el.addEventListener('input', e => {
    const t = e.target, k = t.dataset.k;
    if (t.dataset.bgq != null) { bgQ = t.value; const q = bgQ.toLowerCase(); t.nextElementSibling?.querySelectorAll('button[data-bg]').forEach(x => { x.hidden = !!q && !!x.dataset.bg && !x.dataset.bg.toLowerCase().includes(q); }); return; }
    if (t.type === 'range') { const o = t.nextElementSibling; if (o) o.textContent = t.value + (k === 'dim' ? '%' : k === 'trDur' ? ' ms' : ''); }
    if (k && (t.type === 'range' || t.type === 'color')) { clearTimeout(t._t); t._t = setTimeout(() => setStyle({ [k]: t.type === 'range' ? +t.value : t.value }), 60); }
  });
  el.addEventListener('change', e => {
    const S = ctx.S, t = e.target, k = t.dataset.k, it = S?.setlist[cur?.i]; if (!it) return;
    if (k && t.tagName === 'SELECT') return setStyle({ [k]: k === 'weight' ? +t.value : t.value });
    if (t.dataset.it) { const v = t.dataset.it === 'minutes' ? (t.value === '' ? undefined : Math.max(0, +t.value)) : t.value.slice(0, 80); return send({ type: 'updateItem', item: cur.i, patch: { [t.dataset.it]: v } }); }
    const d = t.dataset.do;
    if (d === 'key') send({ type: 'setKey', item: cur.i, key: t.value });
    else if (d === 'look') send({ type: 'itemLook', item: cur.i, id: t.value });
    else if (d === 'itemLight') send({ type: 'linkLight', item: cur.i, id: t.value });
    else if (d === 'slideLight') send({ type: 'linkLight', item: cur.i, slide: cur.slide, id: t.value });
    else if (d === 'light') { const sl = ctx.slides()[cur.slide]; send({ type: 'linkLight', item: cur.i, section: sl?.label || '', id: t.value }); }
    else if (d === 'slideMacro') send({ type: 'slideMacro', item: cur.i, slide: cur.slide, id: t.value });
    else if (d === 'itemMacro') send({ type: 'itemMacro', item: cur.i, id: t.value });
    else if (d === 'auto') send({ type: 'autoAdvance', item: cur.i, seconds: +t.value || 0, loop: !!it.loop });
  });

  // ---- how it opens: double-click, or hold (touch screens, iPad) on a slide, a moment, a background, a song
  const target = e => {
    const x = e.target;
    if (x.closest('#insp, button.tools, .tools button, input, select, textarea')) return null;
    let n;
    if ((n = x.closest('#slides .slide:not(.gol)'))) return ctx.S.setlist[ctx.sel] && ctx.slides()[+n.dataset.s] ? { kind: 'slide', i: ctx.sel, slide: +n.dataset.s } : null;
    if ((n = x.closest('#setlist .item'))) return { kind: 'item', i: +n.dataset.i };
    if ((n = x.closest('#gallery .bg'))) return { kind: 'bg', name: n.dataset.n || '' };
    if (x.closest('.libpv')) return null;
    if (!e.type.startsWith('dbl') && (n = x.closest('#results .lib[data-id]:not(.web)'))) return { kind: 'song', id: n.dataset.id, title: n.querySelector('.t')?.firstChild?.textContent?.trim() || '' };   // a double click on a song renames it (control.html); one click opens it here
    return null;
  };
  addEventListener('dblclick', e => { if (!ctx.enabled()) return;
    if (e.target.closest?.('#setlist [data-go]:not([data-go="screen"])') && document.documentElement.classList.contains('og')) return;   // a moment's light / time / tracks / command: its own place (control.html)
    const w = target(e); if (!w) return; e.preventDefault(); e.stopPropagation(); getSelection()?.removeAllRanges(); open(w); }, true);
  let hold = null;
  addEventListener('pointerdown', e => {
    if (!ctx.enabled() || e.button !== 0) return; const w = target(e); if (!w) return;
    const x0 = e.clientX, y0 = e.clientY;
    hold = { t: setTimeout(() => { hold.fired = true; navigator.vibrate?.(10); open(w); }, 520), x0, y0, fired: false };
  }, true);
  addEventListener('pointermove', e => { if (hold && !hold.fired && Math.hypot(e.clientX - hold.x0, e.clientY - hold.y0) > 8) { clearTimeout(hold.t); hold = null; } }, true);
  const end = e => { if (!hold) return; clearTimeout(hold.t); if (hold.fired) { e.preventDefault(); e.stopPropagation(); const stop = ev => { ev.stopPropagation(); ev.preventDefault(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 400); } hold = null; };
  addEventListener('pointerup', end, true); addEventListener('pointercancel', () => { if (hold) clearTimeout(hold.t); hold = null; }, true);

  return { open, close, refresh: () => draw(false), get current() { return cur; } };
}
