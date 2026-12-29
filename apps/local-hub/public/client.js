import { filmPos } from './film.js';
// Shared browser client: connects to the hub, reconnects automatically,
// keeps the latest state and lets pages send commands.
// 🧾 errors of the page go to erori.log on the computer (7 Dec 2026): a page that breaks at church is seen, not guessed.
// Only the error text and the file:line of the code, never what is on the screen; at most 10 per page load.
const pageErrors = []; let errSent = 0, errWs = null;
function flushErrors() { while (errWs?.readyState === 1 && pageErrors.length && errSent < 10) { errSent++; errWs.send(JSON.stringify({ type: 'clientError', ...pageErrors.shift() })); } }
if (typeof window !== 'undefined' && !window.__rvErr) {
  window.__rvErr = 1;
  const add = (msg, at) => { if (pageErrors.length + errSent >= 10) return; pageErrors.push({ page: location.pathname, msg: String(msg || '').slice(0, 300), at: String(at || '').slice(0, 200) }); flushErrors(); };
  window.addEventListener('error', e => { if (e.target === window || !e.target?.tagName) add(e.message, (e.filename || '').replace(location.origin, '') + ':' + e.lineno); }, true);
  window.addEventListener('unhandledrejection', e => { const r = e.reason; if (/AbortError|NotAllowedError|NotSupportedError|Failed to fetch|NetworkError/i.test(String(r?.name || r))) return; add('promisiune: ' + (r?.message || r), (r?.stack || '').split('\n')[1]?.trim()); });
}

export function connect(onState, onEvent = () => {}) {
  let ws, state = null, role = 'viewer', retry = 500;
  const pin = () => { try { return localStorage.getItem('bnc-pin') || ''; } catch { return ''; } };

  function open() {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onopen = () => { retry = 500; errWs = ws; flushErrors(); onEvent({ type: 'online' }); if (pin()) ws.send(JSON.stringify({ type: 'login', pin: pin() })); };
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.state) { state = m.state; onState(state); }
      if (m.role) role = m.role;
      onEvent(m);
    };
    ws.onclose = () => { onEvent({ type: 'offline' }); setTimeout(open, retry); retry = Math.min(retry * 2, 5000); };
  }
  open();

  return {
    send: o => ws?.readyState === 1 ? (ws.send(JSON.stringify(o)), true) : false,   // false = it did not leave (no connection): the page decides what to say
    login: p => { try { localStorage.setItem('bnc-pin', p); } catch {} ws.send(JSON.stringify({ type: 'login', pin: p })); },
    pin, get state() { return state; }, get role() { return role; },
  };
}

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Paint a background (image or video file from /media) into an element.
 *  ✨ A .viu file is a live background (public/viu.js), drawn here; opts.still = one picture, no motion (small previews). */
/** 🔁 12 Dec 2026: a background film that does not end where it began (ex. a 20 s clip) no longer jumps back to the start:
 *  near its end a second copy starts from the beginning and fades in over it, so the picture keeps flowing.
 *  Two copies play together only during the fade. A clip shorter than 4 × the fade just loops as before. */
function xfadeLoop(el, first, src, fade) {
  const F = typeof fade === 'number' && fade > 0.3 ? fade : 1.6;
  const st = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;transition:opacity ' + F + 's linear';
  const second = Object.assign(document.createElement('video'), { src, muted: true, playsInline: true, preload: 'auto' });
  first.style.cssText = st + ';opacity:1;z-index:0'; second.style.cssText = st + ';opacity:0;z-index:0'; el.append(second);
  let cur = first, nxt = second, busy = false;
  const check = () => {
    if (!cur.isConnected) return;                      // another background came
    const d = cur.duration;
    if (!d || !isFinite(d)) return;
    if (d < F * 4) { cur.loop = true; return; }
    if (busy || cur.currentTime < d - F - 0.1) return;
    busy = true; nxt.currentTime = 0; nxt.play().catch(() => {});
    nxt.style.zIndex = '1'; cur.style.zIndex = '0';
    requestAnimationFrame(() => { nxt.style.opacity = '1'; });
    setTimeout(() => { const old = cur; cur = nxt; nxt = old; old.style.transition = 'none'; old.style.opacity = '0'; old.pause();
      requestAnimationFrame(() => { old.style.transition = 'opacity ' + F + 's linear'; }); busy = false; }, F * 1000 + 80);
  };
  first.addEventListener('timeupdate', check); second.addEventListener('timeupdate', check);
  first.addEventListener('ended', () => { if (cur === first && !busy) { first.currentTime = 0; first.play().catch(() => {}); } });   // (a stalled clip: at least it goes on)
  second.addEventListener('ended', () => { if (cur === second && !busy) { second.currentTime = 0; second.play().catch(() => {}); } });
}
export function paintBackground(el, name, opts = {}) {
  if (el.dataset.bg === (name || '')) return;
  el.dataset.bg = name || '';
  el._viu?.destroy(); el._viu = null; el._viuReload = null;
  // 🎨 9 Dec 2026: a soft change (opts.fade ms): the old background stays on top a moment and fades out over the new one
  const old = opts.fade > 0 ? [...el.childNodes].filter(n => !n.dataset?.going) : [];
  if (old.length) {
    const wrap = document.createElement('div'); wrap.dataset.going = '1';
    wrap.style.cssText = `position:absolute;inset:0;z-index:1;opacity:1;transition:opacity ${opts.fade}ms ease;pointer-events:none`;
    old.forEach(n => { if (n.style) Object.assign(n.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover' }); wrap.append(n); }); el.innerHTML = ''; el.append(wrap);
    requestAnimationFrame(() => requestAnimationFrame(() => { wrap.style.opacity = '0'; }));
    setTimeout(() => wrap.remove(), opts.fade + 120);
  } else el.innerHTML = '';
  if (!name) return;
  const src = '/media/' + encodeURIComponent(name);
  if (/\.viu$/i.test(name)) {
    const c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; el.append(c);
    import('/viu.js').then(async V => {
      const p = await V.loadPreset(name);
      if (el.dataset.bg !== name || !c.isConnected) return;
      el._viu = V.mount(c, p); if (opts.still) el._viu.still(true);
      if (el._viuS) el._viu.live(el._viuS);                                       // the moment and the LED bars of the show
      el._viuReload = () => V.loadPreset(name).then(q => el._viu?.set(q));      // the preset was changed in the studio
    }).catch(() => {});
    return;
  }
  if (/\.(mp4|webm|mov)$/i.test(name)) {
    const v = Object.assign(document.createElement('video'), { src, autoplay: true, loop: !opts.xfade, muted: true, playsInline: true });
    el.append(v);
    if (opts.xfade) xfadeLoop(el, v, src, opts.xfade);
  } else {
    const i = Object.assign(document.createElement('img'), { src, alt: '' });
    el.append(i);
  }
}

/**
 * A background video that rests on one frame (still = true) or plays. Used by the small preview inside Proiectez while the
 * real hall window is open: the motion is then decoded once (on the projector), not twice on the same computer.
 */
export function restVideo(el, still) {
  el._viu?.still(still);
  const v = el.querySelector('video'); if (!v) return;
  if (still) { v.autoplay = false; if (v.readyState >= 2) { if (!v.paused) v.pause(); } else if (!v._rest) { v._rest = true; v.addEventListener('loadeddata', () => { v._rest = false; if (!v.autoplay) v.pause(); }, { once: true }); } }
  else { v.autoplay = true; if (v.paused) v.play().catch(() => {}); }
}

/** ⏯ where the film on the screens is now (seconds), from the hub's clock (the rules: film.js) */
export const videoPos = (v, skew = 0) => filmPos(v, Date.now() + skew);
/** A silent copy of the film (stage, preview, a second screen) follows the clock: play / pause together, jump when it drifts.
 *  The caller keeps it muted: the sound comes from one screen only (leadVideo), or two copies a moment apart are an echo. */
export function syncVideo(el, v, skew = 0) {
  if (!el || !v) return;
  const go = () => {
    let want = videoPos(v, skew); if (el.duration && isFinite(el.duration)) want = Math.min(want, Math.max(0, el.duration - .05));
    if (Math.abs((el.currentTime || 0) - want) > .6) { try { el.currentTime = want; } catch {} }
    if (v.paused || v.ended) { if (!el.paused) el.pause(); } else if (el.paused && !(el.duration && want >= el.duration - .1)) el.play().catch(() => { el.muted = true; el.play().catch(() => {}); });
  };
  if (el.readyState >= 1) go(); else el.addEventListener('loadedmetadata', go, { once: true });
}
/**
 * ⏯ 28 Dec 2026: the screen with the sound LEADS: it plays the film itself, from its real beginning, and tells the hub where
 * it is (`tell({ type: 'videoAt', … })`), so the clock follows the film that is heard. It moves only when a button asks
 * (v.cmd / v.at: start, play, pause, seek, restart). Before, every screen jumped to a clock that had started before the
 * film was loaded: the beginning was skipped, and a film reached with the arrow key jumped to its end.
 */
export function leadVideo(el, v, skew = 0, tell = () => {}) {
  if (!el || !v) return;
  const st = el._film || (el._film = { at: undefined });
  Object.assign(st, { v, skew, tell });
  const say = () => { const x = st.v; if (x?.key && el.isConnected) st.tell({ type: 'videoAt', key: x.key, t: +(el.currentTime || 0).toFixed(3), dur: isFinite(el.duration) ? +el.duration.toFixed(3) : 0, ended: !!el.ended }); };
  if (!st.wired) {
    st.wired = true;
    for (const ev of ['playing', 'ended', 'seeked', 'durationchange']) el.addEventListener(ev, say);
    st.timer = setInterval(() => { if (!el.isConnected) return clearInterval(st.timer);
      const x = st.v; if (x && !x.paused && !x.ended && !el.paused && Math.abs(el.currentTime - videoPos(x, st.skew)) > .25) say(); }, 1000);   // it stalled (a slow disk): the clock waits for it
  }
  const go = () => {
    const x = st.v, want = videoPos(x, st.skew);
    if (st.at !== x.at) {                                   // a new order (or this window opened just now)
      const fromItsStart = st.at === undefined && x.cmd === 'start' && want < 3;   // the film just came: it starts at its own 0, no jump
      st.at = x.at;
      if (!fromItsStart && Math.abs((el.currentTime || 0) - want) > .15) { try { el.currentTime = want; } catch {} }
    }
    if (x.paused || x.ended) { if (!el.paused) el.pause(); }
    else if (el.paused) el.play().catch(() => { el.muted = true; el.play().catch(() => {}); });
  };
  if (el.readyState >= 1) go(); else if (!st.wait) { st.wait = true; el.addEventListener('loadedmetadata', () => { st.wait = false; go(); }, { once: true }); }
}
/** 🔊 Is this page a real screen (its sound may be heard)? Not a preview inside Proiectez. A screen drawn inside its LED
 *  area („?inner”) counts as the window it sits in. */
export const soundFrame = () => { try { let w = window; while (w !== w.parent) { if (!new URLSearchParams(w.location.search).has('inner')) return false; w = w.parent; } return true; } catch { return false; } };
/** 🔊 One window of this computer has the film's sound. A real screen takes it; a preview only waits for it (it has it
 *  on a laptop alone, with no screen open). `onChange(true|false)` is called when this window gets or loses it. */
export function filmSound(realScreen, onChange) {
  const L = globalThis.navigator?.locks; if (!L) { onChange(true); return; }   // (a page not on this computer: as before)
  const ask = steal => L.request('reverb-film-sound', steal ? { steal: true } : {}, () => { onChange(true); return new Promise(() => {}); })
    .catch(() => { onChange(false); setTimeout(() => ask(false), 500); });
  ask(!!realScreen);
}
/** ▶ 12 Dec 2026: a YouTube film on a screen, on the hub's clock (play, pause, jump with the player in Proiecție) */
export function ytFrame(id, muted) {
  const f = Object.assign(document.createElement('iframe'), { allow: 'autoplay; encrypted-media', referrerPolicy: 'strict-origin-when-cross-origin', title: 'YouTube',
    src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?enablejsapi=1&autoplay=1&controls=0&rel=0&playsinline=1&iv_load_policy=3&disablekb=1&fs=0&modestbranding=1${muted ? '&mute=1' : ''}&origin=${encodeURIComponent(location.origin)}` });
  f.className = 'yt'; f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#000';
  f.addEventListener('load', () => { f._ready = true; f._at = null; try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*'); } catch {} f._sync?.(); });
  return f;
}
if (typeof addEventListener === 'function') addEventListener('message', e => {              // the film tells where it is (to correct a drift)
  if (!/youtube(-nocookie)?\.com$/.test(new URL(e.origin || 'http://x').hostname)) return;
  let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
  const f = [...document.querySelectorAll('iframe.yt')].find(x => x.contentWindow === e.source); if (!f || !d?.info) return;
  if (typeof d.info.currentTime === 'number') { f._now = d.info.currentTime; f._nowAt = Date.now(); }
  if (typeof d.info.duration === 'number' && d.info.duration) f._dur = d.info.duration;
});
export function ytSync(f, v, skew = 0, muted = false) {
  if (!f || !v) return;
  f._sync = () => {
    if (!f._ready) return;
    const cmd = (func, args = []) => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*'); } catch {} };
    const want = videoPos(v, skew), now = f._now != null ? f._now + (v.paused ? 0 : (Date.now() - f._nowAt) / 1000) : null;
    if (f._at !== v.at || now == null || Math.abs(now - want) > 1.5) { cmd('seekTo', [want, true]); f._at = v.at; }
    cmd(v.paused ? 'pauseVideo' : 'playVideo'); cmd(muted ? 'mute' : 'unMute');
  };
  f._sync();
}
/** 🪟 a window of this computer (Kahoot in Chrome…) live on a screen. Only in the Reverb desktop app. */
export async function winVideo(w) {
  const r = await fetch('/api/windows/resolve?w=' + encodeURIComponent(w.id + '|' + (w.name || ''))).then(x => x.json()).catch(() => ({ error: 'Hub-ul nu răspunde' }));
  if (r.error) throw new Error(r.error);
  const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: r.id, maxWidth: 1920, maxHeight: 1080, maxFrameRate: 30 } } });
  const v = Object.assign(document.createElement('video'), { autoplay: true, muted: true, playsInline: true, srcObject: stream });
  v.dataset.win = '1'; v.style.objectFit = 'contain';
  return v;
}
export const stopStream = el => { try { el?.srcObject?.getTracks().forEach(t => t.stop()); } catch {} };
export const isPreviewFrame = () => { try { return window.top !== window && !new URLSearchParams(location.search).has('inner'); } catch { return true; } };
export const isOutputWindow = () => window.top === window && /Electron/.test(navigator.userAgent);
/** 🖥 The output window says it is open, and closes itself when the operator asks (double-click on its preview in Live)
 *  (Esc on the projector window does nothing: it must never close by mistake.) */
export function outputEvents(kind, hubRef) {
  return m => {
    if (!isOutputWindow()) return;
    // with its real size: Live warns when the window covers only part of its monitor (the hall cut in half)
    const here = () => hubRef()?.send({ type: 'screenHere', kind, w: innerWidth, h: innerHeight, sw: screen.width, sh: screen.height });
    if (m.type === 'online') { setTimeout(here, 0); setTimeout(here, 2500); if (!outputEvents.rs) { outputEvents.rs = 1; let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(here, 600); }); } }
    if (m.type === 'closeScreen' && m.kind === kind) window.close();
  };
}

/** Keep the screen awake on phones / projector PCs where supported. */
export async function stayAwake() {
  try { await navigator.wakeLock?.request('screen'); } catch {}
  document.addEventListener('visibilitychange', () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); });
}

/** ⏱ The value of a named timer now: "4:59", "12:03" (counting up), "0:00" at the end. `skew` = server clock − this clock. */
export function timerText(t, run, now = Date.now()) {
  if (!t) return '';
  const clock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  if (t.kind === 'up') return clock(run?.start ? ((run.stop || now) - run.start) / 1000 : 0);
  let end = run?.end;
  if (!end) { if (t.kind === 'until' && /^\d{1,2}:\d{2}$/.test(t.at || '')) { const [h, m] = t.at.split(':').map(Number), d = new Date(now); d.setHours(h, m, 0, 0); end = +d; } else return clock((t.minutes || 5) * 60); }
  return clock(((run?.stop || now) - end) / -1000);
}
/** 💬 A message with live parts: {ceas} = the clock, {timer:Nume} = a named timer, as it is right now. */
export function fillMessage(text, S, skew = 0) {
  if (!text || !text.includes('{')) return text || '';
  const now = Date.now() + skew;
  return text.replace(/\{titlu\}/gi, () => S?.setlist?.[S?.live?.item]?.title || '').replace(/\{ceas\}/gi, new Date(now).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' }))
    .replace(/\{timer:([^}]+)\}/gi, (_, n) => { const t = (S?.timers || []).find(x => x.id === n || x.name.toLowerCase() === n.trim().toLowerCase()); return t ? timerText(t, S?.live?.timers?.[t.id], now) : ''; });
}
