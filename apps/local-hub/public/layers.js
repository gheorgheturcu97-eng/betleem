// 🧱 Layers: independent objects on a slide or in a Prop (text, picture, video, shape).
// One renderer for the projector (main.html), the slide editor and the Props editor, so what you edit is what shows.
// Positions are in % of the screen, sizes in cqh (1 = 1% of the screen height): the same layer looks the same on a
// 1080p projector, a small preview or a TV. Nothing here talks to the hub: the pages save what the editor returns.

const CSS = `
.ly-box{position:absolute;inset:0;pointer-events:none;container-type:size;overflow:hidden}
.ly{position:absolute;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden}
.ly>img,.ly>video{width:100%;height:100%;display:block}
.ly .lt{white-space:pre-line;width:100%;overflow-wrap:anywhere}
.ly-edit .ly{pointer-events:auto;cursor:move;touch-action:none;overflow:visible}
.ly-edit .ly.locked{pointer-events:none}
.ly-edit .ly.off{opacity:.3!important;outline:1px dashed rgba(255,255,255,.6)}
.ly-edit .ly:hover{outline:1px solid rgba(120,180,255,.8)}
.ly-edit .ly.sel{outline:2px solid #4da3ff;outline-offset:1px}
.ly .h,.ly .rot{display:none}
.ly .lt[contenteditable]{cursor:text;outline:none;caret-color:#4da3ff;user-select:text;-webkit-user-select:text}
.ly-edit .ly.typing{outline:2px solid #ff4fa3!important}
.ly-edit .ly.sel .rot{display:block;position:absolute;left:50%;top:-26px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#fff;border:2px solid #4da3ff;cursor:grab;z-index:2}
.ly-edit .ly.sel .rot::after{content:"";position:absolute;left:5px;top:12px;width:1px;height:12px;background:#4da3ff}
.ly-uguide{position:absolute;z-index:3;background:rgba(0,200,255,.75);pointer-events:none}
.ly-uguide.v{top:0;bottom:0;width:1px} .ly-uguide.h{left:0;right:0;height:1px}
.ly-tb{display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:6px 8px;border-radius:12px;background:rgba(28,30,36,.96);border:1px solid rgba(255,255,255,.12)}
.ly-tb[hidden]{display:none} .ly-tb select{height:28px;max-width:150px} .ly-tb input[type=number]{width:54px;height:28px}
.ly-tb button{height:28px;min-width:28px;padding:0 7px;border-radius:8px;font-size:13px} .ly-tb button.on{background:#4da3ff;color:#fff}
.ly-tb input[type=color]{width:32px;height:28px;padding:2px;border-radius:8px} .ly-tb .sep{width:1px;height:20px;background:rgba(255,255,255,.15);margin:0 3px}
.ly-tb .lbl{font-size:11px;opacity:.65}
.ly .lt.tick{white-space:nowrap;width:max-content;animation:lyTick var(--ts,12s) linear infinite;padding-left:100%!important}
@keyframes lyTick{from{transform:translateX(0)}to{transform:translateX(-100%)}}
.ly-guide{position:absolute;z-index:5;background:#ff4fa3;pointer-events:none}
.ly-guide.v{top:0;bottom:0;width:1px} .ly-guide.h{left:0;right:0;height:1px}
.ly-safe{position:absolute;pointer-events:none;z-index:4;border:1px dashed rgba(255,255,255,.45);border-radius:2px}
.ly-safe.t{border-color:rgba(255,200,90,.55)} .ly-safe b{position:absolute;left:4px;top:2px;font:600 10px/1 Inter,sans-serif;color:rgba(255,255,255,.6)}
.lye-al{display:flex;gap:4px;flex-wrap:wrap} .lye-al button{min-width:30px;height:28px;padding:0 6px;font-size:13px}
.lye-sw{display:flex;gap:4px;flex-wrap:wrap;margin:2px 0 4px 100px} .lye-sw button{width:20px;height:20px;min-width:0;padding:0;border-radius:6px;border:1px solid rgba(255,255,255,.25)}
.lye-tools .on{background:color-mix(in srgb,var(--acc,#4da3ff) 30%,transparent)}
.ly-edit .ly.sel .h{display:block;position:absolute;right:-7px;bottom:-7px;width:13px;height:13px;border-radius:4px;background:#4da3ff;cursor:nwse-resize;z-index:2}
.lye{display:flex;flex-direction:column;gap:8px}
.lye-tools{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.lye-tools button{height:30px;padding:0 10px;border-radius:999px;font-size:12.5px}
.lye-list{display:flex;flex-direction:column;gap:3px;max-height:170px;overflow:auto}
.lye-row{display:flex;align-items:center;gap:6px;padding:4px 6px;border-radius:9px;background:rgba(255,255,255,.05);cursor:pointer;font-size:12.5px}
.lye-row.sel{background:rgba(77,163,255,.25)} .lye-row .nm{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lye-row button{height:24px;min-width:24px;padding:0 5px;border-radius:7px;font-size:12px;background:transparent}
.lye-row button.off{opacity:.35}
.lye-props{display:flex;flex-direction:column;gap:7px}
.lye-props .lf{display:flex;align-items:center;gap:8px}.lye-props .lf>span{width:92px;color:var(--mute,#999);font-size:12px;flex:none}
.lye-props .lf input[type=range]{flex:1;padding:0}.lye-props .lf select,.lye-props .lf input[type=text]{flex:1;min-width:0}
.lye-props .lf input[type=number]{width:62px}.lye-props textarea{width:100%;min-height:64px}
.lye-props input[type=color]{width:42px;height:28px;padding:2px;border-radius:8px}
.lye-empty{color:var(--mute,#999);font-size:12px}
.lye-menu{position:fixed;z-index:9999;min-width:190px;padding:6px;border-radius:12px;background:rgba(28,30,36,.97);border:1px solid rgba(255,255,255,.12);box-shadow:0 10px 30px rgba(0,0,0,.5);display:flex;flex-direction:column}
.lye-menu button{border:0;box-shadow:none;color:inherit;text-align:left;height:30px;padding:0 10px;border-radius:8px;background:transparent;font-size:13px;display:flex;justify-content:space-between;gap:14px}
.lye-menu button:hover{background:rgba(255,255,255,.08)} .lye-menu small{opacity:.55}
`;
let cssOn = false;
function ensureCss() { if (cssOn || typeof document === 'undefined') return; cssOn = true; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }

const uid = () => Math.random().toString(36).slice(2, 10);
const NAMES = { text: 'Text', image: 'Imagine', video: 'Video', shape: 'Formă' };
const V = { top: 'flex-start', middle: 'center', bottom: 'flex-end' };

/** A new layer with sensible defaults, in the middle of the screen. */
export function newLayer(type, extra = {}) {
  const base = { id: uid(), type, name: NAMES[type] || 'Strat', x: 30, y: 35, w: 40, h: 30, opacity: 1, hidden: false, locked: false, under: false, anim: 'fade' };
  if (type === 'text') Object.assign(base, { text: 'Text nou', font: 'Inter', size: 6, color: '#ffffff', weight: 700, align: 'center', valign: 'middle', shadow: true, y: 40, h: 20 });
  if (type === 'image' || type === 'video') Object.assign(base, { src: '', fit: 'contain' });
  if (type === 'shape') Object.assign(base, { shape: 'rect', bg: '#000000', bgAlpha: 0.6, radius: 1.5, border: '', borderW: 0, y: 78, h: 14, x: 0, w: 100 });
  return Object.assign(base, extra);
}

const rgba = (hex, a = 1) => { const n = parseInt(String(hex || '#000000').slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
const kindKey = l => l.type + '|' + (l.src || '');

function make(l) {
  const el = document.createElement('div'); el.className = 'ly';
  if (l.type === 'image' && l.src) el.append(Object.assign(document.createElement('img'), { src: '/media/' + encodeURIComponent(l.src), alt: '', draggable: false }));
  if (l.type === 'video' && l.src) el.append(Object.assign(document.createElement('video'), { src: '/media/' + encodeURIComponent(l.src), autoplay: true, loop: true, muted: true, playsInline: true }));
  if (l.type === 'text') el.append(Object.assign(document.createElement('div'), { className: 'lt' }));
  el.append(Object.assign(document.createElement('i'), { className: 'h' }), Object.assign(document.createElement('i'), { className: 'rot', title: 'Trage ca să rotești (⇧ = liber)' }));
  return el;
}

function paint(el, l, editing) {
  const s = el.style;
  Object.assign(s, { left: l.x + '%', top: l.y + '%', width: l.w + '%', height: l.h + '%', opacity: l.opacity ?? 1,
    background: l.bg ? (l.grad ? `linear-gradient(${l.gradAngle ?? 180}deg, ${rgba(l.bg, l.bgAlpha ?? 1)}, ${rgba(l.grad, l.bgAlpha ?? 1)})` : rgba(l.bg, l.bgAlpha ?? 1)) : '',
    backdropFilter: l.blur ? `blur(${l.blur}cqh)` : '', borderRadius: l.shape === 'ellipse' ? '50%' : (l.radius || 0) + 'cqh',
    border: l.border && l.borderW ? `${l.borderW}cqh solid ${l.border}` : '', justifyContent: V[l.valign] || 'center', rotate: l.rot ? l.rot + 'deg' : '' });
  el.classList.toggle('off', !!(editing && l.hidden)); el.classList.toggle('locked', !!(editing && l.locked));
  if (l.type === 'text') {
    const t = el.querySelector('.lt');
    if (!el._typing) { if (l.rich?.length) paintRuns(t, l.rich); else if (t._runs || t.textContent !== (l.text || '')) { t._runs = ''; t.textContent = l.text || ''; } }   // ✍️ while you type in it, the DOM is the truth
    Object.assign(t.style, { fontFamily: `"${l.font || 'Inter'}", "Segoe UI", Arial, sans-serif`, fontSize: (l.size || 6) + 'cqh', color: l.color || '#fff',
      fontWeight: l.weight || 700, textAlign: l.align || 'center', fontStyle: l.italic ? 'italic' : 'normal', textTransform: l.upper ? 'uppercase' : 'none',
      lineHeight: l.lineHeight || 1.25, textShadow: l.shadow ? '0 .3cqh 1.2cqh rgba(0,0,0,.85)' : 'none', padding: (l.pad ?? 1) + 'cqh',
      webkitTextStroke: l.stroke && l.strokeW ? `${l.strokeW}cqh ${l.stroke}` : '', paintOrder: 'stroke fill', letterSpacing: l.ls ? l.ls + 'em' : '' });
    t.classList.toggle('tick', !!l.ticker); if (l.ticker) t.style.setProperty('--ts', (l.tickSpeed || 12) + 's');
    if (!l.rich?.length && (l.text || '').includes('{')) t.dataset.raw = l.text; else delete t.dataset.raw;   // ⏱ {ceas} {timer:…} {titlu}: filled by the page, live
  }
  const m = el.querySelector('img,video'); if (m) m.style.objectFit = l.fit || 'contain';
}

// ✍️ 18 Dec 2026: rich text in a text layer, like Canva: any selection (one letter, a word) gets its own font, size,
// colour, weight, italic, underline, letter spacing. Kept as runs: [{t, f, s, c, w, i, u, ls}], s = × the layer's size,
// ls = em. A layer without runs is plain `text` (older layers stay as they were). `text` always holds the plain words.
export const RUN_KEYS = ['f', 's', 'c', 'w', 'i', 'u', 'ls'];
const runStyle = r => Object.fromEntries(RUN_KEYS.filter(k => r[k] !== undefined && r[k] !== null && r[k] !== '' && r[k] !== false).map(k => [k, r[k]]));
const sameStyle = (a, b) => JSON.stringify(runStyle(a)) === JSON.stringify(runStyle(b));
/** merge neighbours with the same look, drop empty ones */
export function tidyRuns(runs) {
  const out = [];
  for (const r of runs || []) { if (!r?.t) continue; const last = out[out.length - 1]; if (last && sameStyle(last, r)) last.t += r.t; else out.push({ t: String(r.t), ...runStyle(r) }); }
  return out;
}
export const runsText = runs => (runs || []).map(r => r.t).join('');
/** runs of a layer: its own, or one run with the plain text */
export const runsOf = l => l.rich?.length ? l.rich : [{ t: l.text || '' }];
/** the same runs, with `patch` on the letters from a to b (a value of null removes that setting) */
export function styleRange(runs, a, b, patch) {
  const out = []; let pos = 0;
  for (const r of runs) {
    const s = pos, e = pos + r.t.length; pos = e;
    const cut = [[s, Math.max(s, Math.min(e, a))], [Math.max(s, a), Math.min(e, b)], [Math.max(s, Math.min(e, b)), e]];
    cut.forEach(([x, y], k) => { if (y <= x) return; const n = { ...r, t: r.t.slice(x - s, y - s) };
      if (k === 1) for (const [key, v] of Object.entries(patch)) { if (v === null || v === undefined) delete n[key]; else n[key] = v; }
      out.push(n); });
  }
  return tidyRuns(out);
}
/** the look shared by every letter from a to b (a key is there only if all letters agree) */
export function styleAt(runs, a, b) {
  let pos = 0, got = null;
  for (const r of runs) { const s = pos, e = pos + r.t.length; pos = e;
    if (e <= a || s >= Math.max(b, a + 1)) continue;
    const st = runStyle(r); if (!got) { got = { ...st }; continue; }
    for (const k of RUN_KEYS) if (got[k] !== st[k]) delete got[k]; }
  return got || {};
}
const FONT = f => `"${f}", "Segoe UI", Arial, sans-serif`;
export function paintRuns(t, runs, force = false) {
  const key = JSON.stringify(runs); if (!force && t._runs === key && t.childNodes.length) return; t._runs = key;   // same letters: keep the elements (a click on them must stay a click)
  t.replaceChildren(...runs.map(r => {
    const sp = document.createElement('span'); sp.textContent = r.t; const st = runStyle(r);
    if (Object.keys(st).length) sp.dataset.s = JSON.stringify(st);
    Object.assign(sp.style, { fontFamily: st.f ? FONT(st.f) : '', fontSize: st.s ? st.s + 'em' : '', color: st.c || '', fontWeight: st.w || '',
      fontStyle: st.i ? 'italic' : '', textDecoration: st.u ? 'underline' : '', letterSpacing: st.ls !== undefined ? st.ls + 'em' : '' });
    return sp;
  }));
}
/** the text pieces of an edited box in order (a <br> or a new block counts as a new line) */
function pieces(root) {
  const out = [];
  const rec = (n, st) => { for (const c of n.childNodes) {
    if (c.nodeType === 3) out.push({ n: c, t: c.data, st });
    else if (c.nodeName === 'BR') out.push({ n: c, t: '\n', st, br: true });
    else if (c.nodeType === 1) { let s2 = st; try { if (c.dataset.s) s2 = { ...st, ...JSON.parse(c.dataset.s) }; } catch {}
      if (/^(DIV|P)$/.test(c.nodeName) && out.length && !out[out.length - 1].t.endsWith('\n')) out.push({ n: null, t: '\n', st });
      rec(c, s2); } } };
  rec(root, {}); return out;
}
export function readRuns(root) { return tidyRuns(pieces(root).map(p => ({ t: p.t, ...p.st }))); }
/** where a point of the selection falls, counted in letters from the start of the box */
export function textOffset(root, node, off) {
  const r = document.createRange(); r.setStart(node, off); r.collapse(true);
  const ps = pieces(root); let pos = 0;
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i];
    if (p.n && p.n === node && node.nodeType === 3) return pos + off;
    const ref = p.n || ps[i + 1]?.n; if (!ref) break;
    const c = ref.nodeType === 3 ? r.comparePoint(ref, 0) : r.comparePoint(ref.parentNode, [...ref.parentNode.childNodes].indexOf(ref));
    if (c >= 0) return pos;                              // this piece starts at or after the point
    pos += p.t.length;
  }
  return pos;
}
export function setSelection(root, a, b = a) {
  const ps = pieces(root), at = x => { let pos = 0; for (const p of ps) { const L = p.t.length;
    if (p.n?.nodeType === 3 && x <= pos + L) return [p.n, x - pos]; if (p.br && x === pos) return [p.n.parentNode, [...p.n.parentNode.childNodes].indexOf(p.n)]; pos += L; }
    const last = ps.filter(p => p.n?.nodeType === 3).pop(); return last ? [last.n, last.n.data.length] : [root, root.childNodes.length]; };
  const r = document.createRange(), [n1, o1] = at(a), [n2, o2] = at(b); r.setStart(n1, o1); r.setEnd(n2, o2);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
}

const ANIM = { fade: [{ opacity: 0 }, {}], rise: [{ opacity: 0, transform: 'translateY(4cqh)' }, { transform: 'none' }],
  zoom: [{ opacity: 0, transform: 'scale(.85)' }, { transform: 'none' }], left: [{ opacity: 0, transform: 'translateX(-8cqw)' }, { transform: 'none' }],
  right: [{ opacity: 0, transform: 'translateX(8cqw)' }, { transform: 'none' }], down: [{ opacity: 0, transform: 'translateY(-4cqh)' }, { transform: 'none' }],
  blur: [{ opacity: 0, filter: 'blur(2cqh)' }, { filter: 'blur(0)' }], type: [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
  // 📺 11 Dec 2026, for the band at the bottom (lower third): a wipe from the left, a bar that grows, words that rise out of
  // their line. These leave the way they came (reversed); the older ones keep their short fade.
  wipe: [{ clipPath: 'inset(-15% 100% -15% 0)' }, { clipPath: 'inset(-15% -2% -15% 0)' }],
  grow: [{ transform: 'scaleX(0)', transformOrigin: 'left center' }, { transform: 'scaleX(1)', transformOrigin: 'left center' }],
  mask: [{ clipPath: 'inset(-30% -5% 100% -5%)', transform: 'translateY(2cqh)', opacity: 0 }, { clipPath: 'inset(-30% -5% -30% -5%)', transform: 'none', opacity: 1 }] };
const BACK = new Set(['wipe', 'grow', 'mask']);
/** ⏱ The text layers with live parts ({ceas}, {timer:…}): `fill(raw)` gives the text for now. Call it every half second. */
export function refreshLive(root, fill) { root.querySelectorAll('.lt[data-raw]').forEach(t => { const v = fill(t.dataset.raw); if (t.textContent !== v) t.textContent = v; }); }

/**
 * Show `layers` in `box` (a .ly-box). Elements are kept by id, so a picture or video that stays from one slide to the
 * next is not reloaded; new ones come in with their own animation when `animate` is on.
 */
export function renderLayers(box, layers, { animate = false, editing = false } = {}) {
  ensureCss();
  const want = (layers || []).filter(l => editing || !l.hidden);
  const have = new Map([...box.children].filter(e => e.dataset.id).map(e => [e.dataset.id, e]));
  const keep = new Set();
  want.forEach((l, i) => {
    let el = have.get(l.id);
    if (el && el.dataset.k !== kindKey(l)) { el.remove(); el = null; }
    const fresh = !el;
    if (!el) { el = make(l); el.dataset.id = l.id; el.dataset.k = kindKey(l); }
    paint(el, l, editing);
    if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null);
    if (fresh && animate && ANIM[l.anim]) el.animate(ANIM[l.anim], { duration: l.anim === 'type' ? 900 : BACK.has(l.anim) ? 750 : 450, delay: +l.delay || 0, fill: 'backwards',
      easing: l.anim === 'type' ? 'steps(24)' : BACK.has(l.anim) ? 'cubic-bezier(.16,1,.3,1)' : 'cubic-bezier(.2,.7,.2,1)' });
    el._anim = l.anim;
    keep.add(l.id);
  });
  for (const [id, el] of have) if (!keep.has(id)) {
    if (animate && el.isConnected) el.animate(BACK.has(el._anim) ? [...ANIM[el._anim]].reverse() : [{}, { opacity: 0 }], { duration: BACK.has(el._anim) ? 450 : 250, easing: 'cubic-bezier(.7,0,.84,0)', fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove());
    else el.remove();
  }
}

/** Keep only what a layer may hold (the hub does the same before saving). */
export function sameLayers(a, b) { return JSON.stringify(a || []) === JSON.stringify(b || []); }

const clone = o => JSON.parse(JSON.stringify(o));
const r1 = v => Math.round(v * 10) / 10;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * The editor: drag and resize on the preview, a list of layers (👁 🔒 ↑ ↓), the properties of the chosen one,
 * a right-click menu, Ctrl+Z / Ctrl+Shift+Z, Ctrl+D, Delete and the arrow keys.
 * `under` and `over` are .ly-box elements inside the preview (below and above the lyrics); `panel` gets the controls.
 * `extra` (optional) adds outside state (the lyrics look) to the undo history: { get(), set(v) }.
 */
export class LayerEditor {
  constructor({ under, over, panel, fonts = () => '', media = async () => [], onChange = () => {}, extra = null, toolbar = null, others = () => [] }) {
    ensureCss();
    Object.assign(this, { under, over, panel, fonts, media, onChange, extra, toolbar, others, layers: [], selId: null, past: [], future: [], mediaList: [], typing: null, lastRg: null, showGuides: false });
    try { this.uguides = JSON.parse(localStorage.rvGuides || '{"x":[],"y":[]}'); } catch { this.uguides = { x: [], y: [] }; }
    if (toolbar) this.buildToolbar();
    document.addEventListener('selectionchange', () => { const ty = this.typing; if (!ty) return; const sl = getSelection();
      if (sl.rangeCount && ty.t.contains(sl.getRangeAt(0).startContainer)) { this.lastRg = this.selRange(true); this.toolbarSync(); } });
    try { this.safe = localStorage.rvSafe === '1'; } catch { this.safe = false; }
    LayerEditor.brand ||= fetch('/api/brand').then(r => r.json()).then(b => b.accent || '').catch(() => '');   // 🎨 the church's colour, for the palette
    under.classList.add('ly-edit'); over.classList.add('ly-edit');
    panel.innerHTML = `<div class="lye"><div class="lye-tools">
        <button data-add="text" title="Un text oriunde pe ecran">＋ Text</button><button data-add="image" title="O imagine din Fundaluri">＋ Imagine</button>
        <button data-add="video" title="Un video din Fundaluri (fără sunet, în buclă)">＋ Video</button><button data-add="shape" title="Bandă, chenar, cerc">＋ Formă</button>
 <button data-u="safe" title="Zona sigură: unde nu taie niciun proiector (5 %) și unde stau bine titlurile (10 %)">▭ Zonă sigură</button>
        <span style="flex:1"></span><button data-u="undo" title="Anulează (Ctrl+Z)"><i data-ic="undo-2"></i></button><button data-u="redo" title="Refă (Ctrl+Shift+Z)"><i data-ic="redo-2"></i></button></div>
      <div class="lye-list"></div><div class="lye-props"></div></div>`;
    this.list = panel.querySelector('.lye-list'); this.props = panel.querySelector('.lye-props');
    panel.querySelector('.lye-tools').onclick = e => {
      const a = e.target.closest('[data-add]')?.dataset.add, u = e.target.closest('[data-u]')?.dataset.u;
      if (a) this.add(a); if (u === 'undo') this.undo(); if (u === 'redo') this.redo();
      if (u === 'safe') { this.safe = !this.safe; try { localStorage.rvSafe = this.safe ? '1' : ''; } catch {} this.safeLines(); }
    };
    for (const box of [under, over]) {
      box.addEventListener('pointerdown', e => this.drag(e));
      box.addEventListener('contextmenu', e => { const id = e.target.closest('.ly')?.dataset.id; if (!id) return; e.preventDefault(); e.stopPropagation(); this.select(id); this.menu(e.clientX, e.clientY); });
      box.addEventListener('dblclick', e => { const el = e.target.closest('.ly'), id = el?.dataset.id; if (!id) return;
        if (this.find(id)?.type === 'text') { if (!el._typing) this.typeIn(id); return; }   // ✍️ write straight on the slide, like Canva
        this.select(id); this.props.querySelector('textarea,select')?.focus(); });
    }
    this.list.addEventListener('click', e => {
      const row = e.target.closest('.lye-row'); if (!row) return; const id = row.dataset.id, b = e.target.closest('button')?.dataset.b;
      if (b === 'eye') this.update(id, l => { l.hidden = !l.hidden; });
      else if (b === 'lock') this.update(id, l => { l.locked = !l.locked; });
      else if (b === 'up') this.order(id, 1); else if (b === 'down') this.order(id, -1);
      else this.select(id);
    });
    this.list.addEventListener('contextmenu', e => { const id = e.target.closest('.lye-row')?.dataset.id; if (!id) return; e.preventDefault(); e.stopPropagation(); this.select(id); this.menu(e.clientX, e.clientY); });
  }
  /** Start editing these layers (a copy is kept; get() returns the result). */
  async set(layers) {
    this.endType(false);
    this.layers = clone(layers || []); this.selId = null; this.past = []; this.future = [];
    this.render();
    try { this.mediaList = await this.media(); } catch { this.mediaList = []; }
    this.renderProps();
  }
  get() { return clone(this.layers); }
  snap() { return JSON.stringify({ l: this.layers, x: this.extra ? this.extra.get() : null }); }
  /** remember the state before a change (for ↶) */
  record() { this.past.push(this.snap()); if (this.past.length > 80) this.past.shift(); this.future = []; }
  restore(s) { const o = JSON.parse(s); this.layers = o.l; if (this.extra && o.x) this.extra.set(o.x); if (!this.layers.some(l => l.id === this.selId)) this.selId = null; this.render(); this.onChange(); }
  undo() { const s = this.past.pop(); if (!s) return; this.future.push(this.snap()); this.restore(s); }
  redo() { const s = this.future.pop(); if (!s) return; this.past.push(this.snap()); this.restore(s); }
  find(id) { return this.layers.find(l => l.id === id); }
  update(id, fn, rec = true) { const l = this.find(id); if (!l) return; if (rec) this.record(); fn(l); this.render(); this.onChange(); }
  add(type) {
    this.record();
    const l = newLayer(type);
    if ((type === 'image' || type === 'video') && this.mediaList.length) l.src = this.mediaList.find(f => (type === 'video') === /\.(mp4|webm|mov)$/i.test(f)) || '';
    this.layers.push(l); this.selId = l.id; this.render(); this.onChange();
  }
  remove(id) { this.record(); this.layers = this.layers.filter(l => l.id !== id); if (this.selId === id) this.selId = null; this.render(); this.onChange(); }
  duplicate(id) { const l = this.find(id); if (!l) return; this.record(); const c = { ...clone(l), id: uid(), name: l.name + ' (copie)', x: Math.min(95, l.x + 2), y: Math.min(95, l.y + 2) };
    this.layers.splice(this.layers.indexOf(l) + 1, 0, c); this.selId = c.id; this.render(); this.onChange(); }
  order(id, d) {                                       // d = +1 forward, -1 back, +99 front, -99 back
    const i = this.layers.findIndex(l => l.id === id); if (i < 0) return;
    const j = Math.max(0, Math.min(this.layers.length - 1, d > 1 ? this.layers.length - 1 : d < -1 ? 0 : i + d)); if (j === i) return;
    this.record(); const [l] = this.layers.splice(i, 1); this.layers.splice(j, 0, l); this.render(); this.onChange();
  }
  select(id) { if (this.typing && this.typing.id !== id) this.endType(false); this.selId = id; this.render(); }
  render() {
    renderLayers(this.under, this.layers.filter(l => l.under), { editing: true });
    renderLayers(this.over, this.layers.filter(l => !l.under), { editing: true });
    for (const el of [...this.under.children, ...this.over.children]) el.classList.toggle('sel', el.dataset.id === this.selId);
    this.safeLines(); this.renderGuides(); this.toolbarSync();
    this.list.innerHTML = this.layers.length ? this.layers.slice().reverse().map(l => `<div class="lye-row ${l.id === this.selId ? 'sel' : ''}" data-id="${l.id}">
        <button data-b="eye" class="${l.hidden ? 'off' : ''}" title="Arată / ascunde"><i data-ic="eye"></i></button><button data-b="lock" class="${l.locked ? '' : 'off'}" title="Blochează (nu se mai mută din greșeală)"><i data-ic="lock"></i></button>
        <span class="nm">${esc(l.name)}${l.under ? ' <small style="opacity:.6">· sub versuri</small>' : ''}</span>
        <button data-b="up" title="Mai în față">↑</button><button data-b="down" title="Mai în spate">↓</button></div>`).join('')
      : '<p class="lye-empty">Niciun strat. Adaugă text, imagine, video sau o formă (de ex. o bandă sub versuri).</p>';
    this.renderProps();
  }
  /** ▭ the safe area, drawn over the slide while editing (5 % = no projector cuts there, 10 % = titles sit well) */
  safeLines() {
    this.over.querySelectorAll('.ly-safe').forEach(x => x.remove());
    this.panel.querySelector('[data-u=safe]')?.classList.toggle('on', !!this.safe);
    if (!this.safe) return;
    for (const [m, c, t] of [[5, '', '5 % · nu se taie'], [10, 't', '10 % · titluri']]) this.over.append(Object.assign(document.createElement('i'), { className: 'ly-safe ' + c, style: `left:${m}%;top:${m}%;right:${m}%;bottom:${m}%`, innerHTML: `<b>${t}</b>` }));
  }
  /** ⇤ ↔ ⇥ ⤒ ↕ ⤓ a layer to an edge or the middle of the screen (inside the 5 % safe area) */
  align(id, how) {
    this.update(id, l => {
      const m = 5;
      if (how === 'l') l.x = m; if (how === 'c') l.x = r1(50 - l.w / 2); if (how === 'r') l.x = r1(100 - m - l.w);
      if (how === 't') l.y = m; if (how === 'm') l.y = r1(50 - l.h / 2); if (how === 'b') l.y = r1(100 - m - l.h);
      if (how === 'fw') { l.x = 0; l.w = 100; } if (how === 'fh') { l.y = 0; l.h = 100; }
      l.x = Math.max(0, Math.min(l.x, 100 - Math.min(100, l.w))); l.y = Math.max(0, Math.min(l.y, 100 - Math.min(100, l.h)));   // never off the screen
    });
  }
  renderProps() {
    const l = this.find(this.selId);
    if (!l) { this.props.innerHTML = this.layers.length ? '<p class="lye-empty">Clic pe un strat (pe ecran sau în listă) ca să-l editezi. Clic dreapta = comenzi rapide.</p>' : ''; return; }
    const opt = (v, t, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${t}</option>`;
    const media = this.mediaList.filter(f => (l.type === 'video') === /\.(mp4|webm|mov)$/i.test(f));
    const row = (label, html) => `<div class="lf"><span>${label}</span>${html}</div>`;
    let h = row('Nume', `<input type="text" data-k="name" value="${esc(l.name)}">`);
    if (l.type === 'text') {
      h += l.rich?.length ? `<p class="lye-empty">✍️ Textul are litere cu stil propriu: scrie-l direct pe slide (dublu-clic pe el). <button type="button" data-plain>Fă-l text simplu</button></p>`
        : `<textarea data-k="text" spellcheck="false" placeholder="Textul (sau dublu-clic pe slide și scrii acolo)">${esc(l.text)}</textarea>`;
      h += row('Font', `<select data-k="font">${this.fonts()}</select>`);
      h += row('Mărime', `<input type="range" data-k="size" data-n="1" min="1" max="30" step="0.2" value="${l.size}">`);
      h += row('Culoare', `<input type="color" data-k="color" value="${l.color}"><select data-k="weight" data-n="1">${[400, 500, 600, 700, 800].map(w => opt(w, { 400: 'Normal', 500: 'Medium', 600: 'Semibold', 700: 'Bold', 800: 'Foarte gros' }[w], l.weight)).join('')}</select>`);
      h += row('Aliniere', `<select data-k="align">${opt('left', 'Stânga', l.align)}${opt('center', 'Mijloc', l.align)}${opt('right', 'Dreapta', l.align)}</select><select data-k="valign">${opt('top', 'Sus', l.valign)}${opt('middle', 'Mijloc', l.valign)}${opt('bottom', 'Jos', l.valign)}</select>`);
      h += row('', `<label class="check"><input type="checkbox" data-k="italic" ${l.italic ? 'checked' : ''}> <i>Italic</i></label><label class="check"><input type="checkbox" data-k="upper" ${l.upper ? 'checked' : ''}> MAJ</label><label class="check"><input type="checkbox" data-k="shadow" ${l.shadow ? 'checked' : ''}> Umbră</label>`);
      h += row('Contur', `<input type="color" data-k="stroke" value="${l.stroke || '#000000'}"><input type="range" data-k="strokeW" data-n="1" min="0" max="1" step="0.05" value="${l.strokeW || 0}" title="Grosimea conturului literelor">`);
      h += row('Rânduri', `<input type="range" data-k="lineHeight" data-n="1" min="0.8" max="2.4" step="0.05" value="${l.lineHeight || 1.25}">`);
      h += row('', `<label class="check" title="Textul trece de la dreapta la stânga, ca o bandă de știri"><input type="checkbox" data-k="ticker" ${l.ticker ? 'checked' : ''}> Text care curge</label><input type="range" data-k="tickSpeed" data-n="1" min="4" max="40" step="1" value="${l.tickSpeed || 12}" title="Cât de încet (secunde pe trecere)">`);
      h += `<p class="lye-empty">În text: {ceas} = ora, {timer:Nume} = un timer, {titlu} = momentul de pe ecran.</p>`;
    }
    if (l.type === 'image' || l.type === 'video') {
      h += row(l.type === 'video' ? 'Video' : 'Imagine', `<select data-k="src">${opt('', media.length ? '— alege —' : '(încarcă întâi la Fundaluri)', l.src)}${media.map(f => opt(esc(f), esc(f), l.src)).join('')}</select>`);
      h += row('Încadrare', `<select data-k="fit">${opt('contain', 'Întreagă', l.fit)}${opt('cover', 'Umple caseta', l.fit)}</select>`);
    }
    if (l.type === 'shape') h += row('Formă', `<select data-k="shape">${opt('rect', 'Dreptunghi / bandă', l.shape)}${opt('ellipse', 'Cerc / elipsă', l.shape)}</select>`);
    h += row('Fundal', `<input type="color" data-k="bg" value="${l.bg || '#000000'}"><input type="range" data-k="bgAlpha" data-n="1" min="0" max="1" step="0.05" value="${l.bg ? l.bgAlpha ?? 1 : 0}" title="Cât de plin e fundalul">`);
    h += row('Gradient', `<input type="color" data-k="grad" value="${l.grad || '#000000'}" title="A doua culoare (gol = o singură culoare)"><input type="range" data-k="gradAngle" data-n="1" min="0" max="360" step="15" value="${l.gradAngle ?? 180}" title="Direcția"><button type="button" data-nograd title="Fără gradient">✕</button>`);
    h += row('Sticlă', `<input type="range" data-k="blur" data-n="1" min="0" max="6" step="0.5" value="${l.blur || 0}" title="Încețoșează ce e în spatele casetei">`);
    h += row('Colțuri', `<input type="range" data-k="radius" data-n="1" min="0" max="10" step="0.5" value="${l.radius || 0}">`);
    h += row('Chenar', `<input type="color" data-k="border" value="${l.border || '#ffffff'}"><input type="range" data-k="borderW" data-n="1" min="0" max="2" step="0.1" value="${l.borderW || 0}">`);
    h += row('Opacitate', `<input type="range" data-k="opacity" data-n="1" min="0" max="1" step="0.05" value="${l.opacity ?? 1}">`);
    h += row('Poziție', ['x', 'y', 'w', 'h'].map(k => `<input type="number" data-k="${k}" data-n="1" step="0.5" min="0" max="100" value="${l[k]}" title="${{ x: 'Stânga', y: 'Sus', w: 'Lățime', h: 'Înălțime' }[k]} (%)">`).join(''));
    h += row('Strat', `<select data-k="under">${opt('0', 'Peste versuri', l.under ? 1 : 0)}${opt('1', 'Sub versuri', l.under ? 1 : 0)}</select>`);
    h += row('Apare cu', `<select data-k="anim">${opt('none', 'Direct', l.anim)}${opt('fade', 'Stingere', l.anim)}${opt('rise', 'Ridicare', l.anim)}${opt('zoom', 'Zoom', l.anim)}${opt('left', 'Din stânga', l.anim)}${opt('right', 'Din dreapta', l.anim)}${opt('down', 'De sus', l.anim)}${opt('blur', 'Din ceață', l.anim)}${opt('type', 'Scris pe loc', l.anim)}${opt('wipe', 'Ștergere din stânga', l.anim)}${opt('grow', 'Bară care crește', l.anim)}${opt('mask', 'Urcă din linia lui', l.anim)}</select>`);
    h += row('După (secunde)', `<input type="range" data-k="delay" data-n="1" min="0" max="3000" step="50" value="${l.delay || 0}" title="Cât așteaptă înainte să apară (ex. întâi bara, apoi numele)">`);
    h = row('Aliniere pe ecran', `<div class="lye-al">${[['l', '⇤', 'La stânga'], ['c', '↔', 'Pe mijloc (orizontal)'], ['r', '⇥', 'La dreapta'], ['t', '⤒', 'Sus'], ['m', '↕', 'Pe mijloc (vertical)'], ['b', '⤓', 'Jos'], ['fw', '⟷', 'Pe toată lățimea'], ['fh', '⟷', 'Pe toată înălțimea']]
      .map(([k, i, t]) => `<button data-al="${k}" title="${t}${k.length === 1 ? ' (în zona sigură)' : ''}"${k === 'fh' ? ' style="transform:rotate(90deg)"' : ''}>${i}</button>`).join('')}</div>`) + h;
    this.props.innerHTML = h;
    this.props.querySelectorAll('[data-al]').forEach(b => b.onclick = () => this.align(l.id, b.dataset.al));
    // 🎨 the palette under every colour: the church's colour, the colours already on this slide, the last ones picked, a few classics
    LayerEditor.brand.then(brand => {
      let recent = []; try { recent = JSON.parse(localStorage.rvRecentColors || '[]'); } catch {}
      const used = this.layers.flatMap(x => [x.color, x.bg, x.border, x.grad, x.stroke]).filter(Boolean);
      const sw = [...new Set([brand, ...used, ...recent, '#ffffff', '#000000', '#e2bd6e', '#f5c542', '#8a1d14', '#1b2a55', '#f2e9d8', '#7fd0ff'].filter(c => /^#[0-9a-f]{6}$/i.test(c || '')).map(c => c.toLowerCase()))].slice(0, 14);
      for (const inp of this.props.querySelectorAll('input[type=color]')) {
        if (inp.parentElement.nextElementSibling?.classList.contains('lye-sw')) continue;
        const d = Object.assign(document.createElement('div'), { className: 'lye-sw' });
        d.innerHTML = sw.map(c => `<button style="background:${c}" data-c="${c}" title="${c === brand ? 'Culoarea bisericii' : c}"></button>`).join('');
        d.onclick = e => { const c = e.target.dataset.c; if (!c) return; inp.value = c; inp.dispatchEvent(new Event('input', { bubbles: true })); };
        inp.closest('.lf')?.after(d);
        inp.addEventListener('change', () => { try { const r = [inp.value, ...JSON.parse(localStorage.rvRecentColors || '[]').filter(x => x !== inp.value)].slice(0, 6); localStorage.rvRecentColors = JSON.stringify(r); } catch {} });
      }
    });
    this.props.querySelector('[data-plain]')?.addEventListener('click', () => { this.record(); delete l.rich; this.render(); this.onChange(); });
    this.props.querySelector('[data-nograd]')?.addEventListener('click', () => { this.record(); delete l.grad; this.renderProps(); renderLayers(l.under ? this.under : this.over, this.layers.filter(x => !!x.under === !!l.under), { editing: true }); this.onChange(); });
    const fs = this.props.querySelector('[data-k=font]'); if (fs) { fs.value = l.font; if (fs.value !== l.font) fs.insertAdjacentHTML('afterbegin', opt(esc(l.font), esc(l.font), l.font)); }
    let lastKey = '', lastAt = 0;
    const apply = e => {
      const el = e.target, k = el.dataset.k; if (!k) return;
      let v = el.type === 'checkbox' ? el.checked : el.dataset.n ? +el.value : el.value;
      if (k === 'under') v = el.value === '1';
      const rec = !(k === lastKey && Date.now() - lastAt < 1200); lastKey = k; lastAt = Date.now();   // a slider moved = one ↶ step
      if (rec) this.record();
      if (k === 'bgAlpha' && !l.bg) l.bg = this.props.querySelector('[data-k=bg]').value;
      if (k === 'borderW' && !l.border) l.border = this.props.querySelector('[data-k=border]').value;
      l[k] = v;
      if (k === 'bg' && !(l.bgAlpha > 0)) l.bgAlpha = 1;
      if (k === 'border' && !(l.borderW > 0)) l.borderW = 0.3;
      if (['x', 'y', 'w', 'h'].includes(k)) l[k] = Math.max(0, Math.min(100, v));
      renderLayers(this.under, this.layers.filter(x => x.under), { editing: true });
      renderLayers(this.over, this.layers.filter(x => !x.under), { editing: true });
      for (const x of [...this.under.children, ...this.over.children]) x.classList.toggle('sel', x.dataset.id === this.selId);
      if (['name', 'under'].includes(k)) { const keep = this.props.scrollTop; this.render(); this.props.scrollTop = keep; }
      this.onChange();
    };
    this.props.oninput = apply; this.props.onchange = e => { if (e.target.type === 'checkbox' || e.target.tagName === 'SELECT') apply(e); };
  }
  /** 📏 where a box of size w×h dragged to (x, y) snaps: the screen middle and edges, the 5 % margins, the other boxes
   *  (every layer and the lyrics box) and your own guide lines. Returns {x, y, gx, gy} (gx/gy = the line it caught). */
  snapMove(w, h, x, y, skip) {
    const xs = [[50 - w / 2, 50], [0, 0], [100 - w, 100], [5, 5], [95 - w, 95]], ys = [[50 - h / 2, 50], [0, 0], [100 - h, 100], [5, 5], [95 - h, 95]];
    const others = [...this.layers.filter(o => o !== skip && !o.hidden), ...(this.others(skip) || []).filter(o => o && o !== skip)];
    for (const o of others) {
      xs.push([o.x, o.x], [o.x + o.w - w, o.x + o.w], [o.x + o.w / 2 - w / 2, o.x + o.w / 2], [o.x + o.w, o.x + o.w], [o.x - w, o.x]);
      ys.push([o.y, o.y], [o.y + o.h - h, o.y + o.h], [o.y + o.h / 2 - h / 2, o.y + o.h / 2], [o.y + o.h, o.y + o.h], [o.y - h, o.y]);
    }
    if (this.showGuides) { for (const g of this.uguides.x) xs.push([g, g], [g - w, g], [g - w / 2, g]); for (const g of this.uguides.y) ys.push([g, g], [g - h, g], [g - h / 2, g]); }
    let bx = 1.2, by = 1.2, gx = null, gy = null; const x0 = x, y0 = y;   // the nearest line wins
    for (const [t, g] of xs) { const d = Math.abs(x0 - t); if (d < bx) { bx = d; x = t; gx = g; } }
    for (const [t, g] of ys) { const d = Math.abs(y0 - t); if (d < by) { by = d; y = t; gy = g; } }
    return { x: r1(x), y: r1(y), gx, gy };
  }
  /** the pink lines where something snapped (null = none) */
  pinkLines(gx, gy) {
    for (const b of [this.under, this.over]) b.querySelectorAll('.ly-guide').forEach(g => g.remove());
    if (gx !== null && gx !== undefined) this.over.append(Object.assign(document.createElement('i'), { className: 'ly-guide v', style: `left:${gx}%` }));
    if (gy !== null && gy !== undefined) this.over.append(Object.assign(document.createElement('i'), { className: 'ly-guide h', style: `top:${gy}%` }));
  }
  /** 📏 your own guide lines (pulled out of the rulers), the same on every slide of this computer */
  renderGuides() {
    this.over.querySelectorAll('.ly-uguide').forEach(g => g.remove());
    if (!this.showGuides) return;
    for (const ax of ['x', 'y']) this.uguides[ax].forEach((v, i) => { const g = Object.assign(document.createElement('i'),
      { className: 'ly-uguide ' + (ax === 'x' ? 'v' : 'h'), style: (ax === 'x' ? 'left:' : 'top:') + v + '%', title: `${r1(v)} % · trage afară din slide ca s-o ștergi (dublu-clic la fel)` });
      g.dataset.ax = ax; g.dataset.i = i; this.over.append(g); });
  }
  saveGuides() { try { localStorage.rvGuides = JSON.stringify(this.uguides); } catch {} this.renderGuides(); }
  /** pull a new guide out of a ruler (ax 'x' = vertical line), or move an existing one; dropped outside the slide = gone */
  dragGuide(e, ax, i = -1) {
    e.preventDefault(); e.stopPropagation();
    const box = this.over.getBoundingClientRect(); if (i < 0) { this.uguides[ax].push(50); i = this.uguides[ax].length - 1; }
    const move = m => { const v = ax === 'x' ? (m.clientX - box.left) / box.width * 100 : (m.clientY - box.top) / box.height * 100;
      let g = r1(v); for (const t of [50, 5, 95, 33.3, 66.7]) if (Math.abs(g - t) < 0.8) g = t;   // the middle, margins and thirds pull it
      this.uguides[ax][i] = g; this.renderGuides(); };
    const up = m => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      const v = this.uguides[ax][i]; if (!(v > 0.3 && v < 99.7)) this.uguides[ax].splice(i, 1); this.saveGuides(); };
    move(e); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  }
  drag(e) {
    const gd = e.target.closest('.ly-uguide');
    if (gd && e.button === 0) { if (e.detail === 2) { this.uguides[gd.dataset.ax].splice(+gd.dataset.i, 1); this.saveGuides(); return; } return this.dragGuide(e, gd.dataset.ax, +gd.dataset.i); }
    const el = e.target.closest('.ly'); if (!el || e.button !== 0) return;
    if (el._typing && e.target.closest('.lt')) return;   // ✍️ inside the words you are writing: select letters, do not move
    const l = this.find(el.dataset.id); if (!l || l.locked) return;
    const now = Date.now(), dbl = this._press && this._press.id === l.id && now - this._press.at < 400; this._press = { id: l.id, at: now };
    if (dbl && l.type === 'text' && !e.target.classList.contains('h') && !e.target.classList.contains('rot')) { e.preventDefault(); this._press = null; return this.typeIn(l.id); }   // ✍️ a double press = write in it
    e.preventDefault(); e.stopPropagation(); this.select(l.id);
    const box = (l.under ? this.under : this.over).getBoundingClientRect(), resize = e.target.classList.contains('h'), rot = e.target.classList.contains('rot');
    const start = { x: l.x, y: l.y, w: l.w, h: l.h }, x0 = e.clientX, y0 = e.clientY; let moved = false;
    const before = this.snap();
    const er = el.getBoundingClientRect(), cx = er.left + er.width / 2, cy = er.top + er.height / 2;
    const move = m => {
      const dx = (m.clientX - x0) / box.width * 100, dy = (m.clientY - y0) / box.height * 100, c = (v, a, b) => Math.min(b, Math.max(a, v));
      if (!moved && Math.abs(dx) + Math.abs(dy) < 0.3) return; moved = true;
      if (rot) {                                          // ⟲ 18 Dec 2026: rotate like Canva; it catches 0°, 45°, 90°… (⇧ = free)
        let a = Math.atan2(m.clientY - cy, m.clientX - cx) * 180 / Math.PI + 90; a = ((a + 540) % 360) - 180;
        if (!m.shiftKey) { const n = Math.round(a / 45) * 45; if (Math.abs(a - n) < 4) a = n; }
        l.rot = Math.round(a) || 0; if (!l.rot) delete l.rot;
      } else if (resize) { l.w = r1(c(start.w + dx, 2, 100 - start.x)); l.h = r1(c(start.h + dy, 2, 100 - start.y)); }
      else { const sn = this.snapMove(start.w, start.h, c(start.x + dx, -start.w + 2, 98), c(start.y + dy, -start.h + 2, 98), l);
        l.x = sn.x; l.y = sn.y; this.pinkLines(sn.gx, sn.gy); }
      renderLayers(l.under ? this.under : this.over, this.layers.filter(x => !!x.under === !!l.under), { editing: true });
      this.toolbarSync();
    };
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      this.pinkLines(null, null);
      if (moved) { this.past.push(before); this.future = []; this.render(); this.onChange(); }
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  }
  elOf(id) { return [...this.under.children, ...this.over.children].find(e => e.dataset.id === id); }
  repaint() {
    renderLayers(this.under, this.layers.filter(x => x.under), { editing: true });
    renderLayers(this.over, this.layers.filter(x => !x.under), { editing: true });
    for (const x of [...this.under.children, ...this.over.children]) x.classList.toggle('sel', x.dataset.id === this.selId);
  }
  /** ✍️ write straight in a text box on the slide (double-click); Esc or a click outside ends it */
  typeIn(id, all = true) {
    const l = this.find(id); if (!l || l.type !== 'text' || l.locked) return;
    this.select(id);
    const el = this.elOf(id); if (!el) return; const t = el.querySelector('.lt');
    el._typing = true; el.classList.add('typing'); delete t.dataset.raw;
    paintRuns(t, runsOf(l), true); t.contentEditable = 'plaintext-only'; t.spellcheck = false; t.focus();
    if (all) setSelection(t, 0, runsText(runsOf(l)).length);
    this.typing = { id, el, t }; let rec = false;
    t.oninput = () => {
      if (!rec) { this.record(); rec = true; }
      const sl = getSelection(), at = sl.rangeCount ? textOffset(t, sl.focusNode, sl.focusOffset) : 0;
      const runs = readRuns(t);
      if (runs.some(r => Object.keys(r).length > 1)) l.rich = runs; else delete l.rich;
      l.text = runsText(runs);
      if (t.querySelector('br,div,p')) { paintRuns(t, runsOf(l), true); setSelection(t, at); }   // keep one clean shape (new lines as \n)
      this.onChange();
    };
    t.onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.endType(); } };
    t.onblur = () => setTimeout(() => { if (this.typing?.t === t && !this.toolbar?.contains(document.activeElement) && document.activeElement !== t) this.endType(); }, 0);
    this.lastRg = this.selRange(true); this.toolbarSync();
  }
  endType(redraw = true) {
    const ty = this.typing; if (!ty) return; this.typing = null; this.lastRg = null;
    ty.el._typing = false; ty.t._runs = '__'; ty.el.classList.remove('typing'); ty.t.removeAttribute('contenteditable'); ty.t.oninput = ty.t.onkeydown = ty.t.onblur = null;
    if (redraw) this.render();
  }
  /** the letters chosen in the box you are writing in: [from, to], or null (raw = also an empty caret) */
  selRange(raw = false) {
    const ty = this.typing; if (!ty) return null; const sl = getSelection(); if (!sl.rangeCount) return null;
    const r = sl.getRangeAt(0); if (!ty.t.contains(r.startContainer)) return raw ? this.lastRg : null;
    let a = textOffset(ty.t, r.startContainer, r.startOffset), b = textOffset(ty.t, r.endContainer, r.endOffset); if (a > b) [a, b] = [b, a];
    return [a, b];
  }
  /** 🎨 a change from the text bar: on the chosen letters while writing, otherwise on the whole box.
   *  `run` = what the letters keep (f, s, c, w, i, u, ls); `whole(l)` = the same for the whole box. */
  styleText(run, whole) {
    const l = this.find(this.selId); if (!l || l.type !== 'text') return;
    const rg = this.typing ? this.lastRg : null; this.record();
    if (rg && rg[1] > rg[0]) {
      l.rich = styleRange(runsOf(l), rg[0], rg[1], run); l.text = runsText(l.rich);
      if (!l.rich.some(r => Object.keys(r).length > 1)) delete l.rich;
      paintRuns(this.typing.t, runsOf(l), true); setSelection(this.typing.t, rg[0], rg[1]); this.typing.t.focus();
    } else {
      whole(l);
      if (l.rich) { l.rich = tidyRuns(l.rich.map(r => { const n = { ...r }; for (const k of Object.keys(run)) delete n[k]; return n; }));
        if (!l.rich.some(r => Object.keys(r).length > 1)) delete l.rich; }
      if (this.typing) { paintRuns(this.typing.t, runsOf(l), true); if (rg) setSelection(this.typing.t, rg[0], rg[1]); this.typing.t.focus(); }
      this.repaint(); this.renderProps();
    }
    this.onChange(); this.toolbarSync();
  }
  /** the Canva-like bar over the slide: font, size, colour, B I U, spacing, alignment, CAPS, rotation, front / back */
  buildToolbar() {
    const tb = this.toolbar; tb.classList.add('ly-tb'); tb.hidden = true;
    tb.innerHTML = `<select data-t="f" title="Fontul (pe literele alese, sau pe toată caseta)"></select>
      <button data-t="s-" title="Mai mic">−</button><input type="number" data-t="s" min="0.5" max="60" step="0.5" title="Mărimea (% din înălțimea ecranului)"><button data-t="s+" title="Mai mare">＋</button>
      <input type="color" data-t="c" title="Culoarea"><span class="sep"></span>
      <button data-t="w" title="Gros"><b>B</b></button><button data-t="i" title="Înclinat"><i>I</i></button><button data-t="u" title="Subliniat"><u>U</u></button><button data-t="up" title="MAJUSCULE (toată caseta)">Aa</button>
      <span class="sep"></span><span class="lbl">spațiu</span><input type="number" data-t="ls" min="-0.2" max="1.5" step="0.02" title="Spațiu între litere (em)">
      <span class="lbl">rânduri</span><input type="number" data-t="lh" min="0.6" max="3" step="0.05" title="Spațiu între rânduri (toată caseta)">
      <span class="sep"></span><button data-t="al" data-v="left" title="La stânga">⇤</button><button data-t="al" data-v="center" title="Pe mijloc">↔</button><button data-t="al" data-v="right" title="La dreapta">⇥</button>
      <span class="sep"></span><span class="lbl">⟲</span><input type="number" data-t="rot" min="-180" max="180" step="1" title="Rotire (grade)">
      <button data-t="front" title="Adu în față">▲</button><button data-t="back" title="Trimite în spate">▼</button><span class="sep"></span><span class="lbl ly-tb-hint"></span>`;
    // a click on a button keeps the letters chosen in the box
    tb.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    tb.addEventListener('click', e => {
      const b = e.target.closest('button[data-t]'); if (!b) return; const k = b.dataset.t, l = this.find(this.selId); if (!l) return;
      if (k === 'front') return this.order(l.id, 99); if (k === 'back') return this.order(l.id, -99);
      if (l.type !== 'text') return;
      const cur = this.curStyle(l);
      if (k === 's-' || k === 's+') { const v = Math.max(0.5, r1(cur.size * (k === 's+' ? 1.1 : 1 / 1.1))); return this.setSize(l, v); }
      if (k === 'w') { const on = (cur.w || 400) >= 700; return this.styleText({ w: on ? 400 : 700 }, x => { x.weight = on ? 400 : 700; }); }
      if (k === 'i') return this.styleText({ i: cur.i ? null : 1 }, x => { x.italic = !cur.i; });
      if (k === 'u') return this.styleText({ u: cur.u ? null : 1 }, x => { x.rich = styleRange(runsOf(x), 0, runsText(runsOf(x)).length, { u: cur.u ? null : 1 }); });
      if (k === 'up') { this.record(); l.upper = !l.upper; this.repaint(); this.onChange(); return this.toolbarSync(); }
      if (k === 'al') { this.record(); l.align = b.dataset.v; this.repaint(); this.onChange(); return this.toolbarSync(); }
    });
    const onVal = e => {
      const k = e.target.dataset.t, l = this.find(this.selId); if (!k || !l) return; const v = e.target.value;
      if (k === 'rot') { this.record(); l.rot = Math.max(-180, Math.min(180, Math.round(+v || 0))); if (!l.rot) delete l.rot; this.repaint(); return this.onChange(); }
      if (l.type !== 'text') return;
      if (k === 'f') return this.styleText({ f: v }, x => { x.font = v; });
      if (k === 'c') return this.styleText({ c: v }, x => { x.color = v; });
      if (k === 's') return this.setSize(l, Math.max(0.5, Math.min(60, +v || l.size)));
      if (k === 'ls') { const n = Math.max(-0.2, Math.min(1.5, +v || 0)); return this.styleText({ ls: n }, x => { x.ls = n || undefined; if (!n) delete x.ls; }); }
      if (k === 'lh') { this.record(); l.lineHeight = Math.max(0.6, Math.min(3, +v || 1.25)); this.repaint(); return this.onChange(); }
    };
    tb.addEventListener('change', onVal); tb.addEventListener('input', e => { if (e.target.type === 'color') onVal(e); });
  }
  /** size in % of the screen height: on the letters chosen (× the box size), or the whole box */
  setSize(l, v) { v = r1(v); this.styleText({ s: Math.round(v / (l.size || 6) * 100) / 100 }, x => { x.size = v; }); }
  /** the look of the chosen letters (or of the whole box), for the bar */
  curStyle(l) {
    const rg = this.typing ? this.lastRg : null, st = rg && rg[1] > rg[0] ? styleAt(runsOf(l), rg[0], rg[1]) : rg ? styleAt(runsOf(l), Math.max(0, rg[0] - 1), rg[0]) : {};
    return { f: st.f || l.font, size: r1((st.s || 1) * (l.size || 6)), c: st.c || l.color, w: st.w || l.weight, i: st.i ?? (l.italic ? 1 : 0), u: st.u, ls: st.ls ?? l.ls ?? 0 };
  }
  toolbarSync() {
    const tb = this.toolbar; if (!tb) return; const l = this.find(this.selId);
    tb.hidden = !l; if (!l) return;
    const txt = l.type === 'text';
    tb.querySelectorAll('[data-t]').forEach(x => { if (!['rot', 'front', 'back'].includes(x.dataset.t)) x.style.display = txt ? '' : 'none'; });
    tb.querySelectorAll('.sep,.lbl').forEach(x => { x.style.display = txt || x.classList.contains('ly-tb-hint') || x.textContent === '⟲' ? '' : 'none'; });
    const q = k => tb.querySelector(`[data-t="${k}"]`), act = document.activeElement;
    q('rot').value !== String(l.rot || 0) && act !== q('rot') && (q('rot').value = l.rot || 0);
    const hint = tb.querySelector('.ly-tb-hint');
    if (!txt) { hint.textContent = ''; return; }
    const c = this.curStyle(l), rg = this.typing ? this.lastRg : null;
    hint.textContent = this.typing ? (rg && rg[1] > rg[0] ? `pe ${rg[1] - rg[0]} ${rg[1] - rg[0] === 1 ? 'literă' : 'litere'} alese` : 'alege litere ca să schimbi doar acolo') : 'dublu-clic pe text = scrii și alegi litere';
    const fs = q('f'); if (!fs.options.length || fs.dataset.src !== String(this.fonts().length)) { fs.innerHTML = this.fonts(); fs.dataset.src = String(this.fonts().length); }
    if (act !== fs) { fs.value = c.f; if (fs.value !== c.f) { fs.insertAdjacentHTML('afterbegin', `<option value="${esc(c.f)}">${esc(c.f)}</option>`); fs.value = c.f; } }
    if (act !== q('s')) q('s').value = c.size; if (act !== q('c') && /^#[0-9a-f]{6}$/i.test(c.c || '')) q('c').value = c.c;
    if (act !== q('ls')) q('ls').value = c.ls || 0; if (act !== q('lh')) q('lh').value = l.lineHeight || 1.25;
    q('w').classList.toggle('on', (c.w || 400) >= 700); q('i').classList.toggle('on', !!c.i); q('u').classList.toggle('on', !!c.u); q('up').classList.toggle('on', !!l.upper);
    tb.querySelectorAll('[data-t=al]').forEach(b => b.classList.toggle('on', b.dataset.v === (l.align || 'center')));
  }
  menu(x, y) {
    document.querySelector('.lye-menu')?.remove();
    const l = this.find(this.selId); if (!l) return;
    const m = document.createElement('div'); m.className = 'lye-menu';
    const items = [['dup', 'Duplică', 'Ctrl+D'], ['front', 'Adu în față', ''], ['fwd', 'Un pas în față', ''], ['back', 'Un pas în spate', ''], ['bottom', 'Trimite în spate', ''],
      ['under', l.under ? 'Pune peste versuri' : 'Pune sub versuri', ''], ['center', 'Centrează pe ecran', ''], ['full', 'Pe tot ecranul', ''],
      ['hide', l.hidden ? 'Arată' : 'Ascunde', ''], ['lock', l.locked ? 'Deblochează' : 'Blochează', ''], ['del', 'Șterge', 'Del']];
    m.innerHTML = items.map(([k, t, s]) => `<button data-m="${k}">${t}<small>${s}</small></button>`).join('');
    document.body.append(m);
    const r = m.getBoundingClientRect();
    Object.assign(m.style, { left: Math.min(x, innerWidth - r.width - 8) + 'px', top: Math.min(y, innerHeight - r.height - 8) + 'px' });
    const close = () => { m.remove(); window.removeEventListener('pointerdown', out, true); };
    const out = e => { if (!m.contains(e.target)) close(); };
    setTimeout(() => window.addEventListener('pointerdown', out, true), 0);
    m.onclick = e => {
      const k = e.target.closest('[data-m]')?.dataset.m; if (!k) return; close(); const id = l.id;
      if (k === 'dup') this.duplicate(id); if (k === 'del') this.remove(id);
      if (k === 'front') this.order(id, 99); if (k === 'bottom') this.order(id, -99); if (k === 'fwd') this.order(id, 1); if (k === 'back') this.order(id, -1);
      if (k === 'under') this.update(id, x => { x.under = !x.under; });
      if (k === 'center') this.update(id, x => { x.x = r1(50 - x.w / 2); x.y = r1(50 - x.h / 2); });
      if (k === 'full') this.update(id, x => { Object.assign(x, { x: 0, y: 0, w: 100, h: 100 }); });
      if (k === 'hide') this.update(id, x => { x.hidden = !x.hidden; }); if (k === 'lock') this.update(id, x => { x.locked = !x.locked; });
    };
  }
  /** Keys while the editor is open. Returns true when the key was used. */
  key(e) {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return false;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z') { e.shiftKey ? this.redo() : this.undo(); return true; }
    if (mod && e.key.toLowerCase() === 'y') { this.redo(); return true; }
    const l = this.find(this.selId); if (!l) return false;
    if (mod && e.key.toLowerCase() === 'd') { this.duplicate(l.id); return true; }
    if (e.key === 'Delete' || e.key === 'Backspace') { this.remove(l.id); return true; }
    const step = e.shiftKey ? 5 : 0.5, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (d && !l.locked) { this.update(l.id, x => { x.x = r1(x.x + d[0]); x.y = r1(x.y + d[1]); }); return true; }
    return false;
  }
}
