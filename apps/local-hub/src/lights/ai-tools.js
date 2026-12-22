// 🤖 The assistant's tools for Lumini DMX. They work only with what is in the installation (lights, groups, scenes,
// colours, positions): a name that does not exist is an error with the list of what exists, never a guess.
// Scenes are made and changed here, but nothing goes to the lights from these tools: the operator starts a scene
// (a button, a ⚡ command, run_command, or a link to the program the person asked for). Every change goes through
// the same checks as the buttons (lights.handle → src/lights/index.js).
import { pickName } from '../quick.js';
import { sceneValues } from './scenes.js';

const ATTR_RO = { intensity: 'dimmer', red: 'roșu', green: 'verde', blue: 'albastru', white: 'alb', amber: 'chihlimbar', uv: 'UV', warm: 'alb cald', cool: 'alb rece',
  cyan: 'cyan', magenta: 'magenta', yellow: 'galben', pan: 'pan', tilt: 'tilt', colorwheel: 'roata de culori', gobo: 'gobo', shutter: 'shutter', zoom: 'zoom', prism: 'prismă' };
const FX_NAMES = { chase: 'chase', 'pe rand': 'chase', puls: 'pulse', pulse: 'pulse', respira: 'pulse', curcubeu: 'rainbow', rainbow: 'rainbow' };
const fold = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

export const LIGHT_TOOLS = [
  { name: 'lights_list', description: 'Lumini DMX: ce există în instalație (aparatele cu ce pot face, grupurile, scenele, culorile și pozițiile salvate, starea: pornit, Blackout, scena de acum). Apelează-l înainte să faci sau să schimbi scene. Ca să pornești o scenă acum, folosește run_command cu kind "light".', params: {} },
  { name: 'lights_control', description: 'Lumini acum: action = "blackout" (stinge tot), "blackout_off" (aprinde la loc), "stop_effects", "start_effects", "level" (toate luminile la level 0-100), "dimmer_up" / "dimmer_down" (mai tare / mai încet), "automat_on" / "automat_off", "zone" (o zonă: zone = sala | scena | fundal | fata | bare | toate; cu on true/false, sau level 0-100, sau step +1 / -1 = mai tare / mai încet), "release" (zonele puse de mână revin la program).',
    params: { action: { type: 'string', enum: ['blackout', 'blackout_off', 'stop_effects', 'start_effects', 'level', 'dimmer_up', 'dimmer_down', 'automat_on', 'automat_off', 'zone', 'release'] }, level: { type: 'number' },
      zone: { type: 'string', enum: ['sala', 'scena', 'fundal', 'fata', 'bare', 'toate'] }, on: { type: 'boolean' }, step: { type: 'number' } }, required: ['action'] },
  { name: 'lights_save_scene', description: 'Lumini DMX: face o scenă nouă sau o schimbă pe cea cu același nume (nu o pornește). Simplu: name + color + intensity (+ target = un grup sau un aparat; fără target = toate luminile). Detaliat: rows, fiecare rând: target = numele unui grup sau aparat din lights_list; intensity 0-100; color = numele unei culori din lights_list (ex. "Alb cald", "Albastru") sau #rrggbb; opțional effect ("chase", "puls", "curcubeu"), effect_seconds (o tură), direction ("înainte"/"invers"), together (true = toate deodată), position (numele unei poziții salvate, doar pentru moving head). Rândurile de jos câștigă. Timpi în secunde.',
    params: { name: { type: 'string' }, fade_in: { type: 'number' }, fade_out: { type: 'number' }, delay: { type: 'number' },
      color: { type: 'string' }, intensity: { type: 'number' }, target: { type: 'string' },
      rows: { type: 'array', items: { type: 'object', properties: { target: { type: 'string' }, intensity: { type: 'number' }, color: { type: 'string' }, effect: { type: 'string' },
        effect_seconds: { type: 'number' }, direction: { type: 'string' }, together: { type: 'boolean' }, position: { type: 'string' } }, required: ['target'] } } }, required: ['name'] },
  { name: 'lights_duplicate_scene', description: 'Lumini DMX: copiază o scenă cu alt nume (ca s-o schimbi apoi).', params: { scene: { type: 'string' }, new_name: { type: 'string' } }, required: ['scene', 'new_name'] },
  { name: 'lights_delete_scene', description: 'Lumini DMX: șterge o scenă (cere confirmare).', params: { scene: { type: 'string' } }, required: ['scene'] },
  { name: 'lights_link', description: 'Lumini DMX: scenele pornesc singure cu programul. position = momentul din program (1 = primul); scene = scena momentului; sections = scenele pe secțiunile cântării, ex. {"Verse": "Cald", "Chorus": "Plin", "Bridge": "Albastru"} (o secțiune repetată folosește aceeași scenă); slides = scena pe un slide anume (1 = primul), ex. {"3": "Turcoaz"}, sau după un vers: {"Tu ești lumina": "Turcoaz"}. Scenă goală "" = scoate legătura.',
    params: { position: { type: 'number' }, scene: { type: 'string' }, sections: { type: 'object' }, slides: { type: 'object' } }, required: ['position'] },
  { name: 'lights_preview', description: 'Lumini DMX: cum arată o scenă pe fiecare aparat (intensitate, culoare, efect, poziție), fără să trimită nimic spre lumini.', params: { scene: { type: 'string' } }, required: ['scene'] },
  { name: 'lights_validate', description: 'Lumini DMX: verifică instalația și scenele (adrese suprapuse, rânduri cu grupuri sau aparate care nu mai există, ieșiri căzute, lumini oprite).', params: {} },
  { name: 'lights_save_position', description: 'Lumini DMX: păstrează o poziție pentru moving head (pan și tilt 0-100), cu un nume (ex. "Pupitru", "Cor").', params: { name: { type: 'string' }, pan: { type: 'number' }, tilt: { type: 'number' } }, required: ['name', 'pan', 'tilt'] },
];
export const LIGHT_DANGER = {
  // ⚡ strobe or a fast effect: asked first (a spoken command may have been heard wrong)
  run_command: (lights, a) => { const d = lights.snapshot(), sc = a.kind !== 'command' && pickName(a.name, d.scenes); const why = sc && intense(d, sc);
    return why ? `Scena „${sc.name}” are ${why}. O pornesc?` : null; },
  lights_delete_scene: (lights, a) => { const sc = pickName(a.scene, lights.snapshot().scenes); return sc ? `Sigur șterg scena de lumini „${sc.name}”?` : null; },
};

/** strobe (a shutter / strobe value in a range named „strobe”) or an effect faster than a second: what, or '' */
export function intense(d, sc) {
  for (const it of sc.items || []) {
    if (it.fx && it.fx.period < 1) return 'un efect rapid (' + it.fx.period + ' s)';
    if (it.set?.strobe) return 'strobe';
    if (it.set?.shutter != null) {
      const ids = it.fixture ? [it.fixture] : d.groups.find(g => g.id === it.group)?.fixtures || [];
      for (const id of ids) {
        const f = d.fixtures.find(x => x.id === id), m = d.profiles.find(p => p.id === f?.profile)?.modes.find(x => x.name === f?.mode); if (!m) continue;
        const i = m.channels.indexOf('shutter'), r = m.ranges?.[i]?.find(x => it.set.shutter >= x.from && it.set.shutter <= x.to);
        if (r && /strob/i.test(r.label)) return 'strobe';
      }
    }
  }
  return '';
}

const names = list => list.map(x => x.name).join(', ') || 'niciuna';
const pct = v => Math.round(Math.max(0, Math.min(100, Number(v))));

const ZONES = { sala: [/^sala/, 'Sala'], scena: [/^scen|^proiector/, 'Scena'], fundal: [/^fundal/, 'Fundalul'], fata: [/^fata/, 'Fața scenei'], bare: [/^bare|^led/, 'Barele LED'], toate: [/^toate|^tot/, 'Toate luminile'] };
/** 🗣 a zone of the hall by voice. With DMX lights (the node): the zone's group by hand, in %; it stays so until „luminile
 *  după program”. With the desk (MIDI only): the desk has no zones, so the hall and the stage open / close (the switches in
 *  the top bar) and „toate” = the scene „Scenă + Sală”; % and „mai tare” need the node. */
function zoneControl(lights, d, a, { op, run, catalog }) {
  if (a.action === 'release') { if (!d.fixtures.length) return { ok: 'Luminile urmează programul.' }; const e = op({ type: 'dmxRelease' }); return e ? { error: e } : { ok: 'Luminile urmează din nou programul.' }; }
  const z = ZONES[a.zone]; if (!z) return { error: 'Zonele sunt: sala, scena, fundal, fata, bare, toate.' };
  const scene = re => (catalog().scenes || []).find(x => re.test(fold(x.name)));
  if (!d.fixtures.length) {                                    // the desk
    if (a.zone === 'toate' && a.on !== false) { const sc = scene(/^scena \+ sala/) || scene(/^orbire/); if (!sc) return { error: 'Nu găsesc scena „Scenă + Sală”.' };
      run({ type: 'lightsLock', stage: false, hall: false }); const e = run({ type: 'lightScene', id: sc.id }); return e ? { error: e } : { ok: 'Toate luminile: ' + sc.name + '.' }; }
    if (a.zone === 'toate') { const sc = scene(/^stins/); const e = sc ? run({ type: 'lightScene', id: sc.id }) : 'Nu găsesc scena „Stins”.'; return e ? { error: e } : { ok: 'Luminile sunt stinse.' }; }
    if ((a.zone === 'sala' || a.zone === 'scena') && typeof a.on === 'boolean') {
      run({ type: 'lightsLock', [a.zone === 'sala' ? 'hall' : 'stage']: !a.on });
      if (a.on) { const sc = a.zone === 'sala' ? scene(/^sala/) : scene(/^scena$|^scena \(/); if (sc) run({ type: 'lightScene', id: sc.id }); }
      return { ok: a.on ? `${z[1]} s-a deschis.` : `${z[1]} e închisă: luminile ei se sting și programul nu le mai aprinde până o deschizi.` };
    }
    return { error: `Cu pupitrul se pot doar aprinde și stinge sala, scena și toate luminile. ${z[1]} separat, procentele și „mai tare” merg când e legat nodul DMX.` };
  }
  if (a.zone === 'toate' && a.on === true) {                  // the same as with the desk: the hand-set zones let go, „Scenă + Sală” on
    const sc = d.scenes.find(x => /^scena \+ sala/.test(fold(x.name)));
    op({ type: 'dmxRelease' }); if (d.blackout) op({ type: 'dmxBlackout', on: false });
    if (sc) { const e = op({ type: 'dmxGo', id: sc.id }); return e ? { error: e } : { ok: 'Toate luminile: ' + sc.name + '.' }; }
  }
  if (a.zone === 'toate' && a.on === false) { const e = op({ type: 'dmxBlackout', on: true }); return e ? { error: e } : { ok: 'Luminile sunt stinse.' }; }
  const g = d.groups.find(x => z[0].test(fold(x.name)));
  if (!g) return { error: `Nu există grupul pentru ${z[1].toLowerCase()} în instalație. Grupurile sunt: ${d.groups.map(x => x.name).join(', ') || 'niciunul'}.` };
  // where the zone is now: set by hand, else what the scene on now gives its first light (or its group), else full
  const act = d.scenes.find(x => x.id === d.active), it0 = act?.items.find(i => i.fixture === g.fixtures[0]) || act?.items.find(i => i.group === g.id);
  const now = d.manual?.[g.id] ?? it0?.intensity ?? 1;
  const to = typeof a.on === 'boolean' ? (a.on ? 1 : 0) : Number.isFinite(+a.level) && a.level !== null ? pct(a.level) / 100 : Math.max(0, Math.min(1, Math.round((now + (+a.step < 0 ? -0.2 : 0.2)) * 10) / 10));
  if (to > 0 && d.blackout) op({ type: 'dmxBlackout', on: false });
  const e = op({ type: 'dmxGroupLevel', id: g.id, value: to }); if (e) return { error: e };
  return { ok: `${z[1]} la ${Math.round(to * 100)}%${!d.on ? ' (Atenție: Lumini DMX sunt oprite în ⚙ Instalația DMX.)' : ''}. Rămâne așa până spui „luminile după program”.` };
}
/** run one lights_ tool. `lights` = the hub's createLights(); `run` = the hub's command runner (for linkLight). */
export function runLightTool(lights, name, a = {}, { run, program = () => [], catalog = () => ({}), slidesOf = () => null } = {}) {
  if (!lights) return { error: 'Luminile DMX nu sunt pe acest calculator' };
  const d = lights.snapshot(), act = m => lights.handle(m, 'leader');
  const findScene = n => pickName(n, d.scenes);
  switch (name) {
    case 'lights_list': {
      const fx = new Map(d.fixtures.map(f => [f.id, f]));
      return {
        on: d.on, blackout: d.blackout, master: Math.round(d.master * 100), automat: d.autoOn,
        now: d.scenes.find(s => s.id === (d.active || d.autoScene))?.name || '', outputs: d.outputs.map(o => ({ kind: o.kind, host: o.host || '', ok: o.status ? o.status.ok : null })),
        fixtures: d.fixtures.map(f => { const p = d.profiles.find(x => x.id === f.profile), m = p?.modes.find(x => x.name === f.mode);
          return { name: f.name, model: p ? p.manufacturer + ' ' + p.model : f.profile, universe: f.universe, address: f.address,
            can: [...new Set((m?.channels || []).filter(c => !c.endsWith(' fin')).map(c => ATTR_RO[c] || null).filter(Boolean))] }; }),
        groups: d.groups.map(g => ({ name: g.name, fixtures: g.fixtures.map(id => fx.get(id)?.name).filter(Boolean) })),
        scenes: d.scenes.map(s => ({ name: s.name, rows: s.items.length, effects: s.items.some(i => i.fx), fade_in: s.fadeIn })),
        colors: d.presets.map(c => c.name), positions: d.positions.map(p => p.name), problems: d.errors.map(e => e.msg),
      };
    }
    case 'lights_control': {
      const op = m => { const r = lights.handle(m, 'operator'); return r && !r.ok ? r.error : ''; };
      const say = { blackout: 'Luminile sunt stinse (Blackout).', blackout_off: 'Luminile au revenit.', stop_effects: 'Efectele sunt oprite; luminile rămân aprinse.',
        start_effects: 'Efectele merg din nou.', automat_on: 'Luminile urmează din nou programul.', automat_off: 'Automatul e oprit: luminile se schimbă doar de mână.' };
      let err;
      // no DMX lights yet (the lights go through a MIDI desk): „stinge” / „aprinde” use the desk's „Stins” / „Scenă” buttons
      const midi = re => !d.fixtures.length && run && (catalog().scenes || []).find(x => re.test(fold(x.name)) && !d.scenes.some(s => s.id === x.id));
      // 🗣 22 Dec 2026: one zone by voice („aprinde sala”, „fundalul la 40”, „scena mai tare”, „stinge barele”, „aprinde toate luminile”)
      if (a.action === 'zone' || a.action === 'release') return zoneControl(lights, d, a, { op, run, catalog });
      if (a.action === 'blackout' && midi(/^stins/)) { const z = midi(/^stins/), e = run({ type: 'lightScene', id: z.id }); return e ? { error: e } : { ok: 'Luminile sunt stinse (' + z.name + ').' }; }
      if (a.action === 'blackout_off' && midi(/^scen/)) { const z = midi(/^scen/), e = run({ type: 'lightScene', id: z.id }); return e ? { error: e } : { ok: 'Luminile s-au aprins (' + z.name + ').' }; }
      switch (a.action) {
        case 'blackout': err = op({ type: 'dmxBlackout', on: true }); break;
        case 'blackout_off': err = op({ type: 'dmxBlackout', on: false }); break;
        case 'stop_effects': err = op({ type: 'dmxFxStop', on: true }); break;
        case 'start_effects': err = op({ type: 'dmxFxStop', on: false }); break;
        case 'automat_on': err = op({ type: 'dmxAuto', on: true }); break;
        case 'automat_off': err = op({ type: 'dmxAuto', on: false }); break;
        case 'level': case 'dimmer_up': case 'dimmer_down': {
          const now = d.master, to = a.action === 'level' ? pct(a.level ?? 100) / 100 : Math.max(0, Math.min(1, Math.round((now + (a.action === 'dimmer_up' ? 0.2 : -0.2)) * 10) / 10));
          err = op({ type: 'dmxMaster', value: to });
          if (!err && d.blackout && to > 0) return { ok: `Master la ${Math.round(to * 100)}%, dar Blackout e pornit: luminile rămân stinse până scoți Blackout-ul.` };
          return err ? { error: err } : { ok: `Luminile la ${Math.round(to * 100)}%.` };
        }
        default: return { error: 'Acțiune necunoscută. Sunt: blackout, blackout_off, stop_effects, start_effects, level, dimmer_up, dimmer_down, automat_on, automat_off.' };
      }
      if (!d.on && !err) return { ok: say[a.action] + ' (Atenție: Lumini DMX sunt oprite în ⚙ Instalația DMX.)' };
      return err ? { error: err } : { ok: say[a.action] };
    }
    case 'lights_save_scene': {
      const errors = [];
      // the simple form: one colour and one brightness, on a group / light or on all of them
      const rows = Array.isArray(a.rows) && a.rows.length ? a.rows
        : a.target ? [{ target: a.target, intensity: a.intensity, color: a.color }]
        : d.fixtures.map(f => ({ target: f.name, intensity: a.intensity, color: a.color }));
      if (!String(a.name || '').trim()) return { error: 'Scena are nevoie de un nume' };
      if (!rows.length) return { error: 'Scena nu are niciun rând (grup sau aparat)' };
      const items = rows.slice(0, 32).map((r, k) => {
        const g = pickName(r.target, d.groups), f = !g && pickName(r.target, d.fixtures);
        if (!g && !f) { errors.push(`Rândul ${k + 1}: nu există grupul sau aparatul „${r.target}”. Grupuri: ${names(d.groups)}. Aparate: ${names(d.fixtures)}.`); return null; }
        const it = { ...(g ? { group: g.id } : { fixture: f.id }), intensity: r.intensity == null ? 1 : pct(r.intensity) / 100, color: '' };
        if (r.color) {
          if (/^#[0-9a-f]{6}$/i.test(r.color)) it.color = r.color.toLowerCase();
          else { const c = pickName(r.color, d.presets); if (c) it.color = c.color; else errors.push(`Rândul ${k + 1}: nu știu culoarea „${r.color}”. Culori: ${names(d.presets)} (sau #rrggbb).`); }
        }
        if (r.effect) {
          const t = FX_NAMES[fold(r.effect)];
          if (!t) errors.push(`Rândul ${k + 1}: efectul „${r.effect}” nu există. Efecte: chase, puls, curcubeu.`);
          else it.fx = { type: t, period: Number(r.effect_seconds) > 0 ? Number(r.effect_seconds) : 2, dir: /inv|inapoi|stanga/.test(fold(r.direction)) ? -1 : 1, spread: r.together || t === 'pulse' && r.together !== false ? 0 : 1 };
        }
        if (r.position) {
          const p = pickName(r.position, d.positions);
          const ids = g ? g.fixtures : [f.id], moving = ids.some(id => (lights.engine.attrsOf(id) || new Set()).has('pan'));
          if (!p) errors.push(`Rândul ${k + 1}: nu există poziția „${r.position}”. Poziții: ${names(d.positions)}.`);
          else if (!moving) errors.push(`Rândul ${k + 1}: „${r.target}” nu are pan/tilt, deci nu poate primi o poziție.`);
          else it.pos = { pan: p.pan, tilt: p.tilt };
        }
        return it;
      }).filter(Boolean);
      if (errors.length) return { error: 'Nu am salvat scena. ' + errors.join(' ') };
      const old = d.scenes.find(s => fold(s.name) === fold(a.name));
      const scene = { ...(old || {}), id: old?.id || '', name: String(a.name).trim(), items,
        fadeIn: a.fade_in ?? old?.fadeIn ?? 2, fadeOut: a.fade_out ?? a.fade_in ?? old?.fadeOut ?? 2, delay: a.delay ?? old?.delay ?? 0 };
      const r = act({ type: 'dmxScene', scene }); if (!r?.ok) return { error: r?.error || 'Nu am putut salva scena' };
      return { ok: (old ? 'Am schimbat scena „' : 'Am făcut scena „') + scene.name + '” (nu e pornită; o pornești din tabul Lumini sau cere „pornește scena”).', preview: preview(lights, r.id) };
    }
    case 'lights_duplicate_scene': {
      const sc = findScene(a.scene); if (!sc) return { error: `Nu există scena „${a.scene}”. Scene: ${names(d.scenes)}.` };
      const r = act({ type: 'dmxScene', scene: { ...structuredClone(sc), id: '', name: String(a.new_name || sc.name + ' (copie)').trim(), midi: undefined } });
      return r?.ok ? { ok: 'Am copiat scena în „' + (a.new_name || sc.name + ' (copie)') + '”' } : { error: r?.error };
    }
    case 'lights_delete_scene': {
      const sc = findScene(a.scene); if (!sc) return { error: `Nu există scena „${a.scene}”. Scene: ${names(d.scenes)}.` };
      const r = act({ type: 'dmxSceneDelete', id: sc.id }); return r?.ok ? { ok: 'Am șters scena „' + sc.name + '”' } : { error: r?.error };
    }
    case 'lights_link': {
      const i = Math.round(Number(a.position)) - 1, it = program()[i];
      if (!it) return { error: 'Nu există poziția ' + a.position + ' în program' };
      if (!run) return { error: 'Legăturile cu programul se fac din Proiectez' };
      const done = [], errors = [];
      const scene = v => v === '' ? { id: '' } : findScene(v) || pickName(v, catalog().scenes || []);   // DMX first, then the desk's scenes (MIDI)
      if (a.scene != null) { const sc = scene(a.scene); if (!sc) errors.push(`Nu există scena „${a.scene}”.`); else { const e = run({ type: 'linkLight', item: i, id: sc.id }); e ? errors.push(e) : done.push(`„${it.title || it.kind}” → ${sc.name || 'fără scenă'}`); } }
      for (const [sec, v] of Object.entries(a.sections && typeof a.sections === 'object' ? a.sections : {})) {
        if (it.kind !== 'song') { errors.push('Secțiunile sunt doar la cântări'); break; }
        const sc = scene(v); if (!sc) { errors.push(`Nu există scena „${v}”.`); continue; }
        const e = run({ type: 'linkLight', item: i, section: String(sec).slice(0, 40), id: sc.id }); e ? errors.push(e) : done.push(`${sec} → ${sc.name || 'fără scenă'}`);
      }
      // 💡 22 Dec 2026: a scene on ONE slide („la slide-ul 3 de la Lumina lumii pune turcoaz”): the key is the slide as the
      // operator counts it (1 = the first) or words of its lyrics; the hub keeps it in it.slideLights (0-based)
      const words = Object.entries(a.slides && typeof a.slides === 'object' ? a.slides : {});
      if (words.length) {
        const texts = slidesOf(i), n = texts?.length ?? it.slides ?? 0, fz = x => fold(x).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
        for (const [k, v] of words) {
          let at = /^\d+$/.test(String(k).trim()) ? +k - 1 : -1;
          if (at < 0 && texts) { const w = fz(k); at = w ? texts.findIndex(t => fz(t).includes(w)) : -1; if (at < 0) { errors.push(`Nu găsesc „${k}” pe niciun slide din „${it.title || it.kind}”.`); continue; } }
          if (at < 0 || (n && at >= n)) { errors.push(`„${it.title || it.kind}” are ${n} slide-uri; nu există slide-ul ${k}.`); continue; }
          const sc = scene(v); if (!sc) { errors.push(`Nu există scena „${v}”.`); continue; }
          const e = run({ type: 'linkLight', item: i, slide: at, id: sc.id }); e ? errors.push(e) : done.push(`slide-ul ${at + 1} → ${sc.name || 'fără scenă'}`);
        }
      }
      if (errors.length && !done.length) return { error: errors.join(' ') + ` Scene: ${names(d.scenes)}.` };
      return { ok: 'Legat: ' + done.join(', ') + '. Pornesc singure când ajung pe ecran (dacă Automatul e pornit).', ...(errors.length ? { problems: errors } : {}) };
    }
    case 'lights_preview': {
      const sc = findScene(a.scene); if (!sc) return { error: `Nu există scena „${a.scene}”. Scene: ${names(d.scenes)}.` };
      return { scene: sc.name, fade_in: sc.fadeIn, fade_out: sc.fadeOut, lights: preview(lights, sc.id), note: 'Nimic nu a plecat spre lumini.' };
    }
    case 'lights_validate': {
      const problems = [...d.errors.map(e => e.msg)];
      if (!d.on) problems.push('Lumini DMX sunt oprite (⚙ Instalația DMX → „Lumini DMX pornite”).');
      if (d.on && !d.outputs.length) problems.push('Nu e nicio ieșire (Art-Net, sACN sau Simulat).');
      for (const o of d.outputs) if (o.status && !o.status.ok) problems.push(`Ieșirea ${o.kind} ${o.host || ''} nu merge: ${o.status.error}.`);
      const fx = new Set(d.fixtures.map(f => f.id));
      for (const g of d.groups) if (!g.fixtures.some(id => fx.has(id))) problems.push(`Grupul „${g.name}” nu are aparate.`);
      for (const s of d.scenes) for (const it of s.items) {
        if (it.group && !d.groups.some(g => g.id === it.group)) problems.push(`Scena „${s.name}” are un rând cu un grup șters.`);
        if (it.fixture && !fx.has(it.fixture)) problems.push(`Scena „${s.name}” are un rând cu un aparat scos din patch.`);
      }
      return problems.length ? { ok: false, problems } : { ok: true, note: 'Instalația și scenele sunt în regulă.' };
    }
    case 'lights_save_position': {
      if (!String(a.name || '').trim()) return { error: 'Poziția are nevoie de un nume' };
      const old = d.positions.find(p => fold(p.name) === fold(a.name));
      const r = lights.handle({ type: 'dmxPosition', position: { id: old?.id, name: a.name, pan: pct(a.pan) / 100, tilt: pct(a.tilt) / 100 } }, 'leader');
      return r?.ok ? { ok: 'Am păstrat poziția „' + a.name + '”' } : { error: r?.error };
    }
  }
  return { error: 'Unealtă necunoscută: ' + name };
}

/** per light, in words: what a scene does (for the assistant; nothing is sent) */
function preview(lights, id) {
  const d = lights.snapshot(), sc = d.scenes.find(s => s.id === id); if (!sc) return [];
  const v = sceneValues(sc, d.groups, lights.engine.attrsOf), out = [];
  for (const f of d.fixtures) {
    const x = v[f.id]; if (!x) continue;
    const it = [...sc.items].reverse().find(i => i.fixture === f.id || d.groups.find(g => g.id === i.group)?.fixtures.includes(f.id));
    out.push(`${f.name}: ${Math.round((x.intensity ?? 0) * 100)}%${it?.color ? ', ' + (d.presets.find(c => c.color === it.color)?.name || it.color) : ''}${it?.fx ? ', efect ' + it.fx.type + ' ' + it.fx.period + ' s' : ''}${it?.pos ? ', poziție' : ''}`);
  }
  return out;
}
