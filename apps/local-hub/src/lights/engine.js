// 💡 The light engine: turns what is asked (layers of values) into 512 bytes per universe and sends them.
// Values are 0–1 per fixture and attr ({ intensity: 1, red: 0.5, pan: 0.25 }); the engine does the bytes (16-bit too).
// Layers, from low to high: „auto” (follows the program / the song's sections) < „scene” (pressed by hand) <
// „manual” (a fader moved by hand, until it is released). The highest layer that sets an attr wins.
// Over them: the Master fader (scales intensity) and Blackout (intensity 0 at once; positions and colours stay,
// so moving lights do not swing around). A light without a dimmer channel (RGB) is dimmed through its colours.
// The loop runs at `fps` only while something fades; otherwise it sends the same frame once a second (receivers
// stop after a few seconds without data). Nothing goes out for a patch that does not pass validatePatch.
import { channelLayout, findMode, findProfile, virtualDimmer, CONTINUOUS, COLOR_ATTRS } from './fixtures.js';
import { validatePatch } from './patch.js';
import { colorToAttrs } from './scenes.js';

export const FX = ['chase', 'pulse', 'rainbow'];
/** 0–1 hue → '#rrggbb' (full saturation) */
const hueHex = h => { const f = n => { const k = (n + h * 6) % 6; return Math.round(255 * (1 - Math.max(0, Math.min(k, 4 - k, 1)))); };
  return '#' + [f(5), f(3), f(1)].map(x => x.toString(16).padStart(2, '0')).join(''); };

export const LAYERS = ['auto', 'scene', 'manual'];
const clamp01 = v => { const x = Number(v); return Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0; };
const secs = v => { const x = Number(v); return Number.isFinite(x) ? Math.min(600, Math.max(0, x)) : 0; };

/** Values cleaned for a set of fixtures: only fixtures that exist and attrs they really have. */
function cleanValues(values, rigs) {
  const out = {};
  for (const [id, attrs] of Object.entries(values || {})) {
    const r = rigs.get(id); if (!r || !attrs || typeof attrs !== 'object') continue;
    const o = {};
    for (const [a, v] of Object.entries(attrs)) if (r.attrs.has(a)) o[a] = clamp01(v);
    if (Object.keys(o).length) out[id] = o;
  }
  return out;
}

export function createEngine({ outputs = [], now = () => Date.now(), timers = globalThis, fps = 40, keepAliveMs = 1000, onFrame = null } = {}) {
  let rigs = new Map();               // fixture id → { f, mode, layout, virtual, attrs:Set, defaults }
  let order = [];                     // fixture ids, in patch order
  const layers = { auto: {}, scene: {}, manual: {} };
  let master = 1, blackout = false, trans = null, timer = null, running = false, outs = outputs, lastFrame = new Map();
  const raw = new Map();             // „Test de canal”: universe:channel → 0–255, over everything except Blackout
  let effects = [], fxStart = 0;     // 〰 [{ fixtures: [ids in order], type, period (s), dir (1/-1), spread (0–1) }]

  function setPatch(fixtures, profiles) {
    const v = validatePatch(fixtures, profiles);
    if (!v.ok) return v;
    const next = new Map();
    for (const f of fixtures) {
      const mode = findMode(findProfile(profiles, f.profile), f.mode), layout = channelLayout(mode), virtual = virtualDimmer(mode);
      const defaults = {};
      for (const c of mode.channels) if (!c.fine && c.attr !== 'generic') defaults[c.attr] = (c.default || 0) / 255;
      if (virtual) defaults.intensity = 1;
      next.set(f.id, { f, mode, layout, virtual, defaults, attrs: new Set(Object.keys(defaults)) });
    }
    trans = null; rigs = next; order = fixtures.map(f => f.id);
    for (const k of LAYERS) layers[k] = cleanValues(layers[k], rigs);
    kick();
    return v;
  }

  /** What the layers ask for (no fade, no master/blackout): { id: { attr: 0–1 } } with every attr filled. */
  function target() {
    const out = {};
    for (const id of order) {
      const r = rigs.get(id), o = { ...r.defaults };
      for (const k of LAYERS) Object.assign(o, layers[k][id]);
      out[id] = o;
    }
    return out;
  }
  /** Where the lights are now, with the fade in progress. */
  function current(t = now()) {
    const to = target();
    if (!trans) return to;
    if (t >= trans.end) { trans = null; return to; }
    const out = {};
    for (const id of order) {
      const a = to[id], b = trans.from[id] || a, o = {};
      for (const k of Object.keys(a)) {
        const from = b[k] ?? a[k];
        if (!CONTINUOUS.includes(k) || from === a[k]) { o[k] = t < trans.start ? from : a[k]; continue; }   // wheel, gobo…: jump when the fade starts
        const dur = (k === 'intensity' && a[k] < from ? trans.fadeOut : trans.fadeIn) * 1000;
        const p = t < trans.start ? 0 : dur <= 0 ? 1 : Math.min(1, (t - trans.start) / dur);
        o[k] = from + (a[k] - from) * p;
      }
      out[id] = o;
    }
    return out;
  }

  /** layer: 'auto' | 'scene'; values: { fixtureId: { attr: 0–1 } } (null = empty); fade / fadeIn / fadeOut / delay in seconds. */
  function setLayer(layer, values, opts) { return LAYERS.includes(layer) ? setLayers({ [layer]: values }, opts) : false; }
  /** several layers at once, in one fade (e.g. the hand scene lets go while the automatic one comes) */
  function setLayers(map, { fade = 0, fadeIn = fade, fadeOut = fade, delay = 0 } = {}) {
    if (!Object.keys(map).every(k => LAYERS.includes(k))) return false;
    const t = now(), from = current(t);
    for (const [k, v] of Object.entries(map)) layers[k] = cleanValues(v, rigs);
    const fi = secs(fadeIn), fo = secs(fadeOut), d = secs(delay);
    trans = fi || fo || d ? { from, start: t + d * 1000, end: t + (d + Math.max(fi, fo)) * 1000, fadeIn: fi, fadeOut: fo } : null;
    kick();
    return true;
  }
  /** A fader by hand: lands at once, stays over everything until released. */
  function setManual(id, attrs) { if (!rigs.has(id)) return false; const c = cleanValues({ [id]: attrs }, rigs)[id]; if (!c) return false; layers.manual[id] = { ...layers.manual[id], ...c }; kick(); return true; }
  function release(id) { if (id) delete layers.manual[id]; else layers.manual = {}; kick(); }
  function setMaster(v) { master = clamp01(v); kick(); }
  function setBlackout(on) { blackout = !!on; kick(); }
  /** 〰 the effects now ([] = none). Each: { fixtures, type, period, dir, spread }; unknown types and lights are dropped. */
  function setEffects(list = []) {
    const was = effects.length;
    effects = (list || []).filter(x => FX.includes(x?.type)).map(x => ({ type: x.type, fixtures: (x.fixtures || []).filter(id => rigs.has(id)),
      period: Math.min(60, Math.max(0.1, Number(x.period) || 1)), dir: x.dir === -1 ? -1 : 1, spread: Math.min(1, Math.max(0, Number(x.spread ?? 1))) }))
      .filter(x => x.fixtures.length);
    if (!was && effects.length) fxStart = now();
    kick();
  }
  /** „Test de canal”: one raw DMX value (null = let it go). Universe 1…, channel 1–512, value 0–255. */
  function setRaw(u, c, v) {
    u = Math.round(Number(u)); c = Math.round(Number(c));
    if (!(u >= 1 && u <= 63999 && c >= 1 && c <= 512)) return false;
    if (v == null) raw.delete(u + ':' + c); else raw.set(u + ':' + c, Math.max(0, Math.min(255, Math.round(Number(v) || 0))));
    kick(); return true;
  }
  function clearRaw() { raw.clear(); kick(); }

  /** The bytes: Map(universe → Uint8Array(512)). */
  /** 〰 effects move the values in time: chase (one after another), pulse (breathing), rainbow (colours go round) */
  function applyEffects(cur, t) {
    for (const fx of effects) {
      const ids = fx.fixtures.filter(id => cur[id]), n = ids.length; if (!n) continue;
      const pos = ((t - fxStart) / 1000) / fx.period;
      ids.forEach((id, i) => {
        const ph = (((pos * fx.dir - (fx.spread * i) / n) % 1) + 1) % 1, a = cur[id] = { ...cur[id] };
        if (fx.type === 'pulse') a.intensity = (a.intensity ?? 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * ph));
        else if (fx.type === 'chase') a.intensity = (a.intensity ?? 0) * Math.max(0, 1 - ph * Math.max(2, n));
        else if (fx.type === 'rainbow') Object.assign(a, colorToAttrs(hueHex(ph), rigs.get(id).attrs));
      });
    }
    return cur;
  }
  function frame(t = now()) {
    const cur = applyEffects(current(t), t), out = new Map();
    for (const id of order) {
      const r = rigs.get(id), a = cur[id], u = r.f.universe;
      const buf = out.get(u) || out.set(u, new Uint8Array(512)).get(u);
      let inten = a.intensity ?? 0;
      if (r.f.limit?.intensity != null) inten = Math.min(inten, r.f.limit.intensity / 100);
      inten = blackout ? 0 : inten * master;
      r.mode.channels.forEach((c, i) => {
        if (c.fine) return;
        let v = c.attr === 'generic' ? (c.default || 0) / 255 : c.attr === 'intensity' ? inten : a[c.attr] ?? 0;
        if (r.virtual && COLOR_ATTRS.includes(c.attr)) v *= inten;
        const at = r.f.address - 1 + i, fineAt = r.layout[c.attr]?.fine;
        if (fineAt != null && c.attr !== 'generic') { const w = Math.round(clamp01(v) * 65535); buf[at] = w >> 8; buf[r.f.address - 1 + fineAt] = w & 255; }
        else buf[at] = Math.round(clamp01(v) * 255);
      });
    }
    if (!blackout) for (const [k, v] of raw) { const [u, c] = k.split(':').map(Number); (out.get(u) || out.set(u, new Uint8Array(512)).get(u))[c - 1] = v; }
    return out;
  }

  function tick() {
    timer = null;
    const f = frame(); lastFrame = f;
    for (const o of outs) for (const [u, buf] of f) o.send(u, buf);
    try { onFrame?.(f); } catch {}
    if (running) timer = timers.setTimeout(tick, trans || effects.length ? Math.round(1000 / fps) : keepAliveMs), timer?.unref?.();
  }
  function kick() { if (!running) return; if (timer) timers.clearTimeout(timer); tick(); }

  return {
    setPatch, setLayer, setLayers, setManual, setEffects, release, setMaster, setBlackout, setRaw, clearRaw, current, frame,
    setOutputs(list) { outs = list; kick(); },
    /** the attrs a patched light has (a Set), or null when it is not in the patch */
    attrsOf: id => rigs.get(id)?.attrs || null,
    start() { if (running) return; running = true; tick(); },
    /** Stops the loop; with { dark: true } it first sends one frame with every intensity at 0 (the safe state). */
    stop({ dark = false } = {}) {
      if (dark) { const was = blackout; blackout = true; const f = frame(); for (const o of outs) for (const [u, buf] of f) o.send(u, buf); blackout = was; }
      running = false; if (timer) timers.clearTimeout(timer); timer = null;
    },
    state: () => ({
      running, blackout, master, fading: !!trans && now() < trans.end, fixtures: order.length, raw: raw.size, effects: effects.length,
      layers: Object.fromEntries(LAYERS.map(k => [k, Object.keys(layers[k]).length])),
      outputs: outs.map(o => ({ id: o.id, ...o.status() })),
    }),
    lastFrame: () => lastFrame,
  };
}
