// 💡 Fixture profiles from other programs: QLC+ (.qxf, XML) and Open Fixture Library (.json, open-fixture-library.org).
// We read what we understand and say clearly what we did not: a channel we cannot place becomes „altceva” (generic,
// its value stays as the profile says) and goes in `warnings`. Nothing is guessed. The result must still pass
// validateProfile before it can be used, like any other profile.
// Our own small readers (no XML library): only the few tags these files use.

const xmlText = s => String(s || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").trim();
const attr = (tag, name) => xmlText((tag.match(new RegExp('\\b' + name + '="([^"]*)"')) || [])[1]);
const inner = (s, tag) => xmlText((s.match(new RegExp('<' + tag + '\\b[^>]*>([\\s\\S]*?)</' + tag + '>')) || [])[1]);
const slug = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const int8 = v => Math.max(0, Math.min(255, Math.round(Number(v) || 0)));

const COLOR_ATTR = { red: 'red', green: 'green', blue: 'blue', white: 'white', amber: 'amber', uv: 'uv', cyan: 'cyan', magenta: 'magenta',
  yellow: 'yellow', lime: 'lime', 'warm white': 'warm', warmwhite: 'warm', 'cold white': 'cool', coldwhite: 'cool', 'cool white': 'cool' };

// --- QLC+ ---------------------------------------------------------------------------------------------------------
// QLC+ 4.12+ channel presets („Preset” attribute) and the older <Group> + <Colour> form.
const QLC_PRESET = [
  [/^IntensityMasterDimmerFine$|^IntensityDimmerFine$/, 'intensity', true], [/^IntensityMasterDimmer$|^IntensityDimmer$/, 'intensity'],
  [/^Intensity(Red|Green|Blue|White|Amber|UV|Cyan|Magenta|Yellow|Lime)(Fine)?$/, m => COLOR_ATTR[m[1].toLowerCase()], m => !!m[2]],
  [/^PositionPanFine$/, 'pan', true], [/^PositionPan$/, 'pan'], [/^PositionTiltFine$/, 'tilt', true], [/^PositionTilt$/, 'tilt'],
  [/^ColorWheel|^ColorMacro/, 'colorwheel'], [/^ColorCTO|^ColorCTB|^ColorCTC/, 'cto'], [/^GoboWheel|^GoboIndex/, 'gobo'], [/^GoboRotation/, 'goborotation'],
  [/^Shutter/, 'shutter'], [/^BeamZoom/, 'zoom'], [/^BeamFocus/, 'focus'], [/^Prism/, 'prism'], [/^Speed/, 'speed'],
];
const QLC_GROUP = { Pan: 'pan', Tilt: 'tilt', Gobo: 'gobo', Prism: 'prism', Shutter: 'shutter', Speed: 'speed', Effect: 'macro', Maintenance: 'control', Beam: 'zoom', Colour: 'colorwheel' };

function qlcChannel(tag, body) {
  const name = attr(tag, 'Name'), preset = attr(tag, 'Preset');
  const ranges = [...body.matchAll(/<Capability\b([^>]*?)(?:\/>|>([\s\S]*?)<\/Capability>)/g)]
    .map(m => ({ from: int8(attr(m[1], 'Min')), to: int8(attr(m[1], 'Max')), label: xmlText(m[2] || attr(m[1], 'Preset') || '').slice(0, 40) }))
    .sort((a, b) => a.from - b.from);
  const ch = { name };
  if (preset) {
    for (const [re, a, f] of QLC_PRESET) { const m = preset.match(re); if (m) { ch.attr = typeof a === 'function' ? a(m) : a; if (typeof f === 'function' ? f(m) : f) ch.fine = true; break; } }
  } else {
    const g = body.match(/<Group\b([^>]*)>([^<]*)<\/Group>/), group = g ? xmlText(g[2]) : '', fine = g && attr(g[1], 'Byte') === '1';
    const colour = inner(body, 'Colour').toLowerCase();
    if (group === 'Intensity') ch.attr = COLOR_ATTR[colour] || (colour && colour !== 'generic' ? undefined : 'intensity');
    else ch.attr = QLC_GROUP[group];
    if (fine && ch.attr) ch.fine = true;
  }
  if (ranges.length > 1 && ['colorwheel', 'gobo', 'shutter', 'prism', 'macro', 'control', 'speed', 'goborotation'].includes(ch.attr)) ch.ranges = ranges;
  return ch;
}

/** QLC+ .qxf (XML text) → { profile, warnings } */
export function parseQxf(text) {
  const s = String(text || '');
  if (!/<FixtureDefinition\b/.test(s)) throw new Error('Nu e un profil QLC+ (.qxf)');
  const manufacturer = inner(s, 'Manufacturer') || 'Necunoscut', model = inner(s, 'Model') || 'Model';
  const warnings = [], chans = new Map();
  for (const m of s.matchAll(/<Channel\b([^>]*?)(?:\/>|>([\s\S]*?)<\/Channel>)/g)) {
    if (!attr(m[1], 'Name') || attr(m[1], 'Number')) continue;      // <Channel Number="0"> inside a Mode is a reference, not a definition
    chans.set(attr(m[1], 'Name'), qlcChannel(m[1], m[2] || ''));
  }
  const modes = [];
  for (const m of s.matchAll(/<Mode\b([^>]*)>([\s\S]*?)<\/Mode>/g)) {
    const list = [...m[2].matchAll(/<Channel\b([^>]*)>([^<]*)<\/Channel>/g)].sort((a, b) => +attr(a[1], 'Number') - +attr(b[1], 'Number')).map(x => xmlText(x[2]));
    modes.push(toMode(attr(m[1], 'Name') || 'Mod', list, chans, warnings));
  }
  if (!modes.length) throw new Error('Profilul QLC+ nu are niciun mod');
  return { profile: { id: 'qxf-' + slug(manufacturer + '-' + model), manufacturer, model, source: 'QLC+', modes }, warnings: [...new Set(warnings)] };
}

// --- Open Fixture Library ----------------------------------------------------------------------------------------
function oflCapAttr(c, chName, wheels) {
  switch (c?.type) {
    case 'Intensity': return 'intensity';
    case 'ColorIntensity': return COLOR_ATTR[String(c.color || '').toLowerCase()];
    case 'Pan': return 'pan';
    case 'Tilt': return 'tilt';
    case 'ShutterStrobe': case 'StrobeSpeed': case 'StrobeDuration': return 'shutter';
    case 'Zoom': return 'zoom'; case 'Focus': return 'focus'; case 'Iris': return 'iris'; case 'Frost': return 'frost';
    case 'Prism': case 'PrismRotation': return 'prism';
    case 'ColorPreset': return 'colorwheel';
    case 'ColorTemperature': return 'cto';
    case 'WheelSlot': case 'WheelShake': { const w = String(c.wheel || chName); return /gobo/i.test(w) || /gobo/i.test(wheels[w]?.type || '') ? 'gobo' : 'colorwheel'; }
    case 'WheelRotation': case 'WheelSlotRotation': return /gobo/i.test(String(c.wheel || chName)) ? 'goborotation' : 'colorwheel';
    case 'Effect': case 'EffectSpeed': case 'EffectDuration': case 'EffectParameter': return 'macro';
    case 'Speed': case 'PanTiltSpeed': return 'speed';
    case 'Maintenance': return 'control';
    case 'NoFunction': case 'Generic': return 'generic';
  }
  return undefined;
}

/** OFL fixture (.json text or object) → { profile, warnings } */
export function parseOfl(text, manufacturer = '') {
  const j = typeof text === 'string' ? JSON.parse(text) : text;
  if (!j || !j.availableChannels || !Array.isArray(j.modes)) throw new Error('Nu e un profil Open Fixture Library (.json)');
  const warnings = [], chans = new Map(), wheels = j.wheels || {};
  if (j.templateChannels) warnings.push('Canalele „template” (aparate cu mai multe celule) nu sunt citite încă');
  for (const [name, c] of Object.entries(j.availableChannels)) {
    const caps = c.capability ? [c.capability] : c.capabilities || [];
    // a channel with several capabilities takes its job from the first one that we know (e.g. shutter: closed / strobe / open)
    let a; for (const cap of caps) { a = oflCapAttr(cap, name, wheels); if (a && a !== 'generic') break; }
    const ch = { name, ...(a ? { attr: a } : {}), ...(Number.isInteger(c.defaultValue) ? { default: int8(c.defaultValue) } : {}) };
    if (caps.length > 1) ch.ranges = caps.filter(x => Array.isArray(x.dmxRange)).map(x => ({ from: int8(x.dmxRange[0]), to: int8(x.dmxRange[1]),
      label: String(x.comment || x.color || x.slotNumber && 'Slot ' + x.slotNumber || x.shutterEffect || x.effectName || x.type || '').slice(0, 40) })).sort((p, q) => p.from - q.from);
    chans.set(name, ch);
    for (const fine of c.fineChannelAliases || []) chans.set(fine, { name: fine, ...(a && a !== 'generic' ? { attr: a, fine: true } : {}) });
  }
  const modes = j.modes.map(m => toMode(m.name || m.shortName || 'Mod', (m.channels || []).map(x => typeof x === 'string' ? x : null), chans, warnings));
  const model = j.name || 'Model', man = manufacturer || j.manufacturerKey || 'OFL';
  return { profile: { id: 'ofl-' + slug(man + '-' + model), manufacturer: man, model, source: 'Open Fixture Library', modes }, warnings: [...new Set(warnings)] };
}

/** a mode from the channel names; unknown channels become „generic” with a warning; a fine channel without its main one too */
function toMode(name, list, chans, warnings) {
  const channels = list.map(n => {
    const c = n == null ? null : chans.get(n);
    if (!c) { warnings.push(`Modul „${name}”: canalul „${n ?? '(gol)'}” nu e descris; rămâne „altceva”`); return { attr: 'generic', name: n || '' }; }
    if (!c.attr) { warnings.push(`Canalul „${c.name}” are o funcție pe care Reverb nu o cunoaște; rămâne „altceva” (nu se mișcă)`); return { attr: 'generic', name: c.name }; }
    return { ...c };
  });
  for (const c of channels) if (c.ranges) {         // ranges in order and not overlapping (the check refuses overlaps)
    let last = -1; c.ranges = c.ranges.filter(r => r.from > last && r.from <= r.to && (last = r.to, true));
    if (!c.ranges.length) delete c.ranges;
  }
  const seen = new Set();
  for (const c of channels) {                       // the same job twice in a mode (two shutter channels…): the second becomes generic
    if (c.attr === 'generic') continue;
    const k = c.attr + (c.fine ? ':f' : '');
    if (seen.has(k)) { warnings.push(`Modul „${name}”: „${c.name}” repetă funcția ${c.attr}; rămâne „altceva”`); c.attr = 'generic'; delete c.fine; delete c.ranges; }
    else seen.add(k);
  }
  for (const c of channels) if (c.fine && !channels.some(x => x.attr === c.attr && !x.fine)) { warnings.push(`Modul „${name}”: „${c.name}” e fin fără canalul principal; rămâne „altceva”`); c.attr = 'generic'; delete c.fine; }
  return { name: String(name).slice(0, 60), channels };
}

/** Either format, by its content. */
export function importProfile(fileName, text) {
  return /\.qxf$/i.test(fileName) || /<FixtureDefinition\b/.test(text) ? parseQxf(text) : parseOfl(text);
}
