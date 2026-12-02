// 💡 Fixture profiles: what each channel of a light does. A profile is
//   { id, manufacturer, model, modes: [{ name, channels: [{ attr, fine?, name?, default?, ranges?: [{ from, to, label }] }] }] }
// `attr` is the job of the channel (intensity, red, pan…); `fine: true` is the second byte of a 16-bit value
// (pan fine, tilt fine, dimmer fine). Nothing is guessed: an unknown attr is refused by validateProfile.
// Imports from QLC+ (.qxf) and Open Fixture Library come later (faza F7) and must pass the same check.

/** Continuous attrs fade smoothly; the others (wheel, gobo, strobe…) jump to the new value. */
export const CONTINUOUS = ['intensity', 'red', 'green', 'blue', 'white', 'amber', 'uv', 'warm', 'cool', 'lime', 'cyan', 'magenta', 'yellow', 'pan', 'tilt', 'zoom', 'focus', 'iris', 'cto'];
export const DISCRETE = ['colorwheel', 'gobo', 'goborotation', 'prism', 'shutter', 'strobe', 'frost', 'speed', 'macro', 'control', 'generic'];
export const ATTRS = [...CONTINUOUS, ...DISCRETE];
/** Colour attrs that a light without its own dimmer channel dims with the intensity (a „virtual dimmer”). */
export const COLOR_ATTRS = ['red', 'green', 'blue', 'white', 'amber', 'uv', 'warm', 'cool', 'lime'];

const ch = (attr, extra = {}) => ({ attr, ...extra });
const mode = (name, channels) => ({ name, channels });

/** Generic profiles that work with most cheap lights (choose the one that matches the channel list in the manual). */
export const GENERIC = [
  { id: 'generic-dimmer', manufacturer: 'Generic', model: 'Dimmer', modes: [mode('1 canal', [ch('intensity')])] },
  { id: 'generic-dimmer16', manufacturer: 'Generic', model: 'Dimmer 16 bit', modes: [mode('2 canale', [ch('intensity'), ch('intensity', { fine: true })])] },
  { id: 'generic-rgb', manufacturer: 'Generic', model: 'RGB', modes: [mode('3 canale', [ch('red'), ch('green'), ch('blue')])] },
  { id: 'generic-drgb', manufacturer: 'Generic', model: 'Dimmer + RGB', modes: [mode('4 canale', [ch('intensity'), ch('red'), ch('green'), ch('blue')])] },
  { id: 'generic-rgbw', manufacturer: 'Generic', model: 'RGBW', modes: [mode('4 canale', [ch('red'), ch('green'), ch('blue'), ch('white')])] },
  { id: 'generic-drgbw', manufacturer: 'Generic', model: 'Dimmer + RGBW', modes: [mode('5 canale', [ch('intensity'), ch('red'), ch('green'), ch('blue'), ch('white')])] },
  { id: 'generic-rgba', manufacturer: 'Generic', model: 'RGBA', modes: [mode('4 canale', [ch('red'), ch('green'), ch('blue'), ch('amber')])] },
  { id: 'generic-rgbww', manufacturer: 'Generic', model: 'RGBWW (alb cald + rece)', modes: [mode('5 canale', [ch('red'), ch('green'), ch('blue'), ch('warm'), ch('cool')])] },
  { id: 'generic-cmy', manufacturer: 'Generic', model: 'CMY', modes: [mode('4 canale', [ch('intensity'), ch('cyan'), ch('magenta'), ch('yellow')])] },
  { id: 'generic-moving', manufacturer: 'Generic', model: 'Moving head simplu', modes: [mode('8 canale', [
    ch('pan'), ch('pan', { fine: true }), ch('tilt'), ch('tilt', { fine: true }), ch('intensity'),
    ch('shutter', { default: 255, ranges: [{ from: 0, to: 7, label: 'Închis' }, { from: 8, to: 249, label: 'Strobe' }, { from: 250, to: 255, label: 'Deschis' }] }),
    ch('colorwheel', { ranges: [{ from: 0, to: 9, label: 'Alb' }] }), ch('gobo', { ranges: [{ from: 0, to: 7, label: 'Deschis' }] })])] },
];

/** Problems with a profile, in Romanian (empty = good). */
export function validateProfile(p) {
  const err = [];
  if (!p || typeof p !== 'object') return ['Profil lipsă'];
  if (!String(p.id || '').trim()) err.push('Profilul nu are id');
  if (!String(p.model || '').trim()) err.push('Profilul nu are model');
  if (!Array.isArray(p.modes) || !p.modes.length) { err.push('Profilul nu are niciun mod'); return err; }
  const names = new Set();
  for (const m of p.modes) {
    const where = `Modul „${m?.name || '?'}”`;
    if (!String(m?.name || '').trim()) err.push('Un mod nu are nume');
    else if (names.has(m.name)) err.push(`${where} apare de două ori`); else names.add(m.name);
    if (!Array.isArray(m?.channels) || !m.channels.length) { err.push(`${where} nu are canale`); continue; }
    if (m.channels.length > 512) err.push(`${where} are peste 512 canale`);
    const coarse = new Set(), fine = new Set();
    m.channels.forEach((c, i) => {
      const at = `${where}, canalul ${i + 1}`;
      if (!ATTRS.includes(c?.attr)) { err.push(`${at}: funcție necunoscută „${c?.attr}”`); return; }
      if (c.fine) { if (fine.has(c.attr)) err.push(`${at}: „${c.attr}” fin apare de două ori`); fine.add(c.attr); }
      else if (c.attr !== 'generic') { if (coarse.has(c.attr)) err.push(`${at}: „${c.attr}” apare de două ori`); coarse.add(c.attr); }
      if (c.default != null && !(Number.isInteger(c.default) && c.default >= 0 && c.default <= 255)) err.push(`${at}: valoarea de pornire trebuie să fie 0–255`);
      let last = -1;
      for (const r of c.ranges || []) {
        if (!(Number.isInteger(r.from) && Number.isInteger(r.to) && r.from >= 0 && r.to <= 255 && r.from <= r.to)) { err.push(`${at}: interval greșit ${r.from}–${r.to}`); continue; }
        if (r.from <= last) err.push(`${at}: intervalele se suprapun la ${r.from}`);
        last = r.to;
      }
    });
    for (const a of fine) if (!coarse.has(a)) err.push(`${where}: „${a}” fin fără canalul principal`);
  }
  return err;
}

/** A profile from outside (import, editor), cleaned to the fields we use; validateProfile says if it is good. */
export function cleanProfile(p = {}) {
  const str = (v, n) => String(v ?? '').trim().slice(0, n);
  return {
    id: str(p.id, 80), manufacturer: str(p.manufacturer, 60) || 'Necunoscut', model: str(p.model, 60), ...(p.source ? { source: str(p.source, 40) } : {}),
    modes: (Array.isArray(p.modes) ? p.modes : []).slice(0, 24).map(m => ({ name: str(m?.name, 60),
      channels: (Array.isArray(m?.channels) ? m.channels : []).slice(0, 512).map(c => ({ attr: str(c?.attr, 20), ...(c?.fine ? { fine: true } : {}),
        ...(c?.name ? { name: str(c.name, 40) } : {}), ...(c?.default != null && c.default !== '' ? { default: Math.round(Number(c.default)) } : {}),
        ...(Array.isArray(c?.ranges) && c.ranges.length ? { ranges: c.ranges.slice(0, 64).map(r => ({ from: Math.round(Number(r.from)), to: Math.round(Number(r.to)), label: str(r.label, 40) })) } : {}) })) })),
  };
}

export const findProfile = (profiles, id) => profiles.find(p => p.id === id) || null;
export const findMode = (profile, name) => profile?.modes.find(m => m.name === name) || profile?.modes[0] || null;

/** How the attrs sit in a mode: { attr: { coarse: offset, fine?: offset } } (offsets from 0). */
export function channelLayout(m) {
  const out = {};
  m.channels.forEach((c, i) => {
    if (c.attr === 'generic') return;
    out[c.attr] ||= {};
    if (c.fine) out[c.attr].fine = i; else out[c.attr].coarse = i;
  });
  return out;
}

/** True when the mode has no channel of its own for intensity (the colours are dimmed instead). */
export const virtualDimmer = m => !m.channels.some(c => c.attr === 'intensity');
