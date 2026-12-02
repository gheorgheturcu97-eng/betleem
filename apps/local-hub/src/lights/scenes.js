// 💡 Groups and scenes. A group is { id, name, fixtures: [ids] } (a light may be in several groups).
// A scene is { id, name, color, fadeIn, fadeOut, delay, items: [{ group | fixture, intensity (0–1), color ('#rrggbb' or '') }] }.
// The items are applied in order: a later item wins for the lights it touches (e.g. „Toate: alb 60%”, then „Față: 100%”).
// A colour is turned into each light's own channels: RGB, RGBW (the white part goes on W), RGBWW, CMY; a dimmer ignores it.
import crypto from 'node:crypto';
import { ATTRS } from './fixtures.js';

const str = (v, n) => String(v ?? '').slice(0, n);
const num01 = (v, d = 1) => { const x = Number(v); return Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : d; };
const secs = v => { const x = Number(v); return Number.isFinite(x) ? Math.min(60, Math.max(0, Math.round(x * 10) / 10)) : 0; };
const hexOk = v => /^#[0-9a-f]{6}$/i.test(v || '');

/** Colour presets (the „presete” in the scene editor). */
export const COLOR_PRESETS = [
  { name: 'Alb cald', color: '#ffd8a8' }, { name: 'Alb', color: '#ffffff' }, { name: 'Alb rece', color: '#dfeaff' },
  { name: 'Roșu', color: '#ff0000' }, { name: 'Chihlimbar', color: '#ff9a00' }, { name: 'Galben', color: '#ffe600' },
  { name: 'Verde', color: '#00ff40' }, { name: 'Cyan', color: '#00e5ff' }, { name: 'Albastru', color: '#0040ff' },
  { name: 'Violet', color: '#8a2be2' }, { name: 'Magenta', color: '#ff00c8' }, { name: 'Roz', color: '#ff6fa8' },
];

/** 🎯 a saved position for moving heads („Pupitru”, „Cor”, „Sală”) */
export function cleanPosition(p = {}) {
  return { id: str(p.id, 40) || crypto.randomUUID(), name: str(p.name, 40).trim() || 'Poziție', pan: num01(p.pan, 0.5), tilt: num01(p.tilt, 0.5) };
}

export function cleanGroup(g = {}) {
  return { id: str(g.id, 40) || crypto.randomUUID(), name: str(g.name, 40).trim() || 'Grup',
    fixtures: [...new Set((Array.isArray(g.fixtures) ? g.fixtures : []).map(x => str(x, 40)).filter(Boolean))].slice(0, 512) };
}

export function cleanScene(s = {}) {
  return {
    id: str(s.id, 40) || crypto.randomUUID(), name: str(s.name, 40).trim() || 'Scenă',
    color: hexOk(s.color) ? s.color : '#f5b301',
    // 🎹 a MIDI note or CC that starts it (from Ableton through the IAC bus, or a controller)
    ...(s.midi && ['note', 'cc'].includes(s.midi.type) ? { midi: { type: s.midi.type, ch: Math.max(1, Math.min(16, Math.round(+s.midi.ch) || 1)), n: Math.max(0, Math.min(127, Math.round(+s.midi.n) || 0)) } } : {}),
    fadeIn: secs(s.fadeIn ?? 2), fadeOut: secs(s.fadeOut ?? s.fadeIn ?? 2), delay: secs(s.delay),
    items: (Array.isArray(s.items) ? s.items : []).slice(0, 64).map(it => {
      const o = it?.group ? { group: str(it.group, 40) } : it?.fixture ? { fixture: str(it.fixture, 40) } : null;
      if (!o) return null;
      o.intensity = num01(it.intensity, 1);
      o.color = hexOk(it.color) ? it.color.toLowerCase() : '';
      // 〰 an effect on these lights: chase / pulse / rainbow, seconds per round, direction, „val” (1) or „împreună” (0)
      if (['chase', 'pulse', 'rainbow'].includes(it.fx?.type)) o.fx = { type: it.fx.type, period: Math.min(60, Math.max(0.1, Math.round((Number(it.fx.period) || 2) * 10) / 10)),
        dir: it.fx.dir === -1 ? -1 : 1, spread: it.fx.spread === 0 ? 0 : 1 };
      // 🎯 a position for moving heads (pan / tilt 0–1) and exact DMX values for wheels, gobo, shutter… ({ gobo: 20 })
      if (it.pos && Number.isFinite(+it.pos.pan) && Number.isFinite(+it.pos.tilt)) o.pos = { pan: num01(it.pos.pan, 0.5), tilt: num01(it.pos.tilt, 0.5) };
      const set = Object.entries(it.set || {}).filter(([k, v]) => ATTRS.includes(k) && !['intensity', 'pan', 'tilt'].includes(k) && Number.isFinite(+v))
        .map(([k, v]) => [k, Math.max(0, Math.min(255, Math.round(+v)))]);
      if (set.length) o.set = Object.fromEntries(set);
      return o;
    }).filter(Boolean),
  };
}

/** '#rrggbb' → the values for the colour attrs this light has (only those). */
export function colorToAttrs(hex, attrs) {
  const has = a => attrs.has(a);
  let r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const out = {};
  if (has('cyan') || has('magenta') || has('yellow')) { if (has('cyan')) out.cyan = 1 - r; if (has('magenta')) out.magenta = 1 - g; if (has('yellow')) out.yellow = 1 - b; return out; }
  const w = Math.min(r, g, b);
  if (has('white') || has('warm') || has('cool')) {
    r -= w; g -= w; b -= w;
    if (has('white')) out.white = w;
    else if (has('warm') && has('cool')) { const warmth = Math.max(0, Math.min(1, (r - b) * 2 + 0.5)); out.warm = w * warmth; out.cool = w * (1 - warmth); }
    else out[has('warm') ? 'warm' : 'cool'] = w;
  }
  if (has('amber')) { const a = Math.min(r, g * 2); out.amber = a; r -= a; g = Math.max(0, g - a / 2); }
  if (has('red')) out.red = r;
  if (has('green')) out.green = g;
  if (has('blue')) out.blue = b;
  return out;
}

/** The lights an item touches. */
export const itemFixtures = (it, groups) => it.fixture ? [it.fixture] : groups.find(g => g.id === it.group)?.fixtures || [];

/** Scene → engine values { fixtureId: { attr: 0–1 } }. `attrsOf(id)` gives the Set of attrs a patched light has (null = not patched). */
export function sceneValues(scene, groups, attrsOf) {
  const out = {};
  for (const it of scene?.items || []) for (const id of itemFixtures(it, groups)) {
    const attrs = attrsOf(id); if (!attrs) continue;
    const v = (out[id] ||= {});
    v.intensity = it.intensity;
    if (it.color) Object.assign(v, colorToAttrs(it.color, attrs));
    if (it.pos) { if (attrs.has('pan')) v.pan = it.pos.pan; if (attrs.has('tilt')) v.tilt = it.pos.tilt; }
    for (const [k, d] of Object.entries(it.set || {})) if (attrs.has(k)) v[k] = d / 255;
  }
  return out;
}

/** 〰 the effects of a scene, for the engine: [{ fixtures, type, period, dir, spread }] */
export const sceneEffects = (scene, groups) => (scene?.items || []).filter(it => it.fx).map(it => ({ ...it.fx, fixtures: itemFixtures(it, groups) }));

/** What a scene looks like, per light (for the buttons and the editor): { fixtureId: { color, intensity } }. */
export function scenePreview(scene, groups) {
  const out = {};
  for (const it of scene?.items || []) for (const id of itemFixtures(it, groups)) {
    out[id] = { intensity: it.intensity, color: it.color || out[id]?.color || '#ffffff' };
  }
  return out;
}
