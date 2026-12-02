// 💡 Lumini DMX in the hub: the settings in Documents/Betleem/lights.json, the commands from the pages (all named dmx…),
// what the pages see (snapshot) and the live DMX values for the universe map (only to the pages that watch it).
// Off by default: until a leader switches „Lumini DMX” on, nothing goes out (not even to „Simulat”).
// Roles: the installation (outputs, lights, on/off) is for leaders; Blackout, Master, Identify and channel test for operators.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createTransport, cleanOutput } from './transport.js';
import { GENERIC, validateProfile, cleanProfile } from './fixtures.js';
import { importProfile } from './import.js';
import { cleanFixture, validatePatch, footprint, freeAddress } from './patch.js';
import { createEngine } from './engine.js';
import { cleanGroup, cleanScene, cleanPosition, sceneValues, sceneEffects, COLOR_PRESETS } from './scenes.js';
import { followCue } from './follow.js';

const RANK = { viewer: 0, preacher: 0, operator: 1, leader: 2 };
const EMPTY = () => ({ on: false, outputs: [], fixtures: [], profiles: [], groups: [], scenes: [], positions: [], active: '', autoOn: true, autoScene: '', fxStop: false, master: 1, blackout: false });

export function createLights({ dataDir, log = () => {}, timers = globalThis, now = () => Date.now(), dgram } = {}) {
  const file = path.join(dataDir, 'lights.json');
  let cfg = EMPTY();
  try { cfg = { ...EMPTY(), ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch {}
  cfg.cid ||= crypto.randomBytes(16).toString('hex');                 // the name of this computer for sACN receivers
  cfg.outputs = (cfg.outputs || []).map(cleanOutput);
  cfg.fixtures = (cfg.fixtures || []).map(cleanFixture);
  cfg.profiles = (cfg.profiles || []).filter(p => !validateProfile(p).length);
  cfg.groups = (cfg.groups || []).map(cleanGroup);
  cfg.positions = (cfg.positions || []).map(cleanPosition);
  cfg.scenes = (cfg.scenes || []).map(cleanScene);
  const manual = new Map();                                            // group id → intensity 0–1 („peste automat”, until released; not kept after a restart)

  const watchers = new Set();
  let lastPush = 0, pushT = null;
  const engine = createEngine({ timers, now, onFrame: f => push(f) });
  let transports = [];
  let saveT = null;
  const save = () => { timers.clearTimeout(saveT); saveT = timers.setTimeout(() => {
    try { fs.writeFileSync(file + '.tmp', JSON.stringify(cfg, null, 2)); fs.renameSync(file + '.tmp', file); } catch (e) { log('lumini: salvare', e); }
  }, 200); saveT?.unref?.(); };

  const profiles = () => [...GENERIC, ...cfg.profiles];
  function applyPatch() { const r = engine.setPatch(cfg.fixtures, profiles()); applyAuto(); applyScene(); applyManual(); applyFx(); return r; }
  /** 〰 the effects of the scene you see (the one pressed by hand, else the automatic one), unless „Stop efecte” */
  function applyFx() {
    const sc = cfg.scenes.find(x => x.id === (cfg.active || cfg.autoScene));
    engine.setEffects(cfg.fxStop || !sc ? [] : sceneEffects(sc, cfg.groups));
  }
  const fadeOf = sc => sc ? { fadeIn: sc.fadeIn, fadeOut: sc.fadeOut, delay: sc.delay } : {};
  /** 🤖 the scene the program asked for, on the „auto” layer (under a scene pressed by hand) */
  function applyAuto(fade = null) {
    const sc = cfg.scenes.find(x => x.id === cfg.autoScene);
    engine.setLayer('auto', sc ? sceneValues(sc, cfg.groups, engine.attrsOf) : null, fade || {});
  }
  const follow = { key: '', item: '' };
  /** the active scene on the „scene” layer (fade = the scene's own times; none after a patch change or a restart) */
  function applyScene(fade = null) {
    const sc = cfg.scenes.find(x => x.id === cfg.active);
    engine.setLayer('scene', sc ? sceneValues(sc, cfg.groups, engine.attrsOf) : null, fade || {});
  }
  function applyManual() {
    engine.release();
    for (const [gid, v] of manual) for (const id of cfg.groups.find(g => g.id === gid)?.fixtures || []) engine.setManual(id, { intensity: v });
  }
  function applyOutputs() {
    for (const t of transports) try { t.close(); } catch {}
    transports = cfg.on ? cfg.outputs.map(o => createTransport(o, { cid: Buffer.from(cfg.cid, 'hex'), now, ...(dgram ? { dgram } : {}) })) : [];
    engine.setOutputs(transports);
    if (cfg.on) engine.start(); else engine.stop();
  }
  engine.setMaster(cfg.master); engine.setBlackout(cfg.blackout);
  applyPatch(); applyOutputs();

  /** the live values, at most 5 times a second, only to the pages with the map open */
  function push(f) {
    if (!watchers.size) return;
    const send = () => {
      pushT = null; lastPush = now();
      const frames = {}; for (const [u, b] of f || engine.frame()) frames[u] = [...b];
      const msg = JSON.stringify({ type: 'dmxFrame', frames, engine: engine.state() });   // not „state”: client.js takes that as the whole app state
      for (const ws of watchers) { if (ws.readyState === 1) ws.send(msg); else watchers.delete(ws); }
    };
    if (now() - lastPush >= 200) send(); else if (!pushT) { pushT = timers.setTimeout(() => { f = null; send(); }, 200); pushT?.unref?.(); }
  }

  const flashing = new Map();
  function identify(id) {
    const f = cfg.fixtures.find(x => x.id === id); if (!f) return 'Nu găsesc aparatul';
    timers.clearTimeout(flashing.get(id));
    let k = 0;
    const step = () => {
      if (k++ >= 8) { flashing.delete(id); applyManual(); push(); return; }   // back to what it was (a group fader by hand stays)
      engine.setManual(id, k % 2 ? { intensity: 1, red: 1, green: 1, blue: 1, white: 1, shutter: 1 } : { intensity: 0, red: 0, green: 0, blue: 0, white: 0 });
      push(); const t = timers.setTimeout(step, 350); t?.unref?.(); flashing.set(id, t);
    };
    step();
    return '';
  }

  /** 🤖 the screens moved (another moment / slide / section): the linked scene comes, with its own fade, and a scene
   *  pressed by hand lets go (the program leads again). Returns true when something changed (the pages are told). */
  function followLive(cue) {
    // the first look after a start only remembers where the program is: after a restart the lights stay as they were
    if (!follow.started) { follow.started = true; followCue(follow, cue); return false; }
    const id = followCue(follow, cue);
    if (!id || !cfg.autoOn) return false;
    const sc = cfg.scenes.find(x => x.id === id); if (!sc) return false;      // a MIDI scene (or deleted): not ours
    if (id === cfg.autoScene && !cfg.active) return false;
    cfg.autoScene = id; cfg.active = ''; cfg.fxStop = false;
    engine.setLayers({ scene: null, auto: sceneValues(sc, cfg.groups, engine.attrsOf) }, fadeOf(sc));
    applyFx(); save(); push(); return true;
  }

  /** One dmx… command. Returns { error } / { ok } (or null for an unknown type); `changed` = save and tell every page. */
  function handle(m, role = 'viewer', ws = null) {
    const can = r => RANK[role] >= RANK[r];
    // changed = tell every page (broadcast); persist = write lights.json. While a fader moves (m.live) neither: only the values go out.
    const done = (changed = true, persist = changed) => { if (persist) save(); push(); return { type: 'dmxDone', ok: true, changed }; };
    const no = error => ({ type: 'dmxDone', ok: false, error });
    switch (m.type) {
      case 'dmxWatch': if (!ws) return null; if (m.on) { watchers.add(ws); push(); } else watchers.delete(ws); return null;
      case 'dmxBlackout': if (!can('operator')) return no('Doar operatorul'); cfg.blackout = typeof m.on === 'boolean' ? m.on : !cfg.blackout; engine.setBlackout(cfg.blackout); return done();
      case 'dmxMaster': if (!can('operator')) return no('Doar operatorul'); cfg.master = Math.max(0, Math.min(1, Number(m.value) || 0)); engine.setMaster(cfg.master); return done(!m.live);
      case 'dmxIdentify': { if (!can('operator')) return no('Doar operatorul'); const e = identify(String(m.id || '')); return e ? no(e) : done(false); }
      case 'dmxChannel': if (!can('operator')) return no('Doar operatorul');
        if (!engine.setRaw(m.universe, m.channel, m.value == null || m.value === '' ? null : m.value)) return no('Canal greșit'); return done(false);
      case 'dmxChannelsOff': if (!can('operator')) return no('Doar operatorul'); engine.clearRaw(); return done(false);
    }
    switch (m.type) {
      case 'dmxGo': {                              // a scene now ('' = back to automat), with its fade (or the one given)
        if (!can('operator')) return no('Doar operatorul');
        const id = String(m.id || ''), sc = cfg.scenes.find(x => x.id === id), was = cfg.scenes.find(x => x.id === cfg.active);
        if (id && !sc) return no('Scena nu mai există');
        const f = Number.isFinite(+m.fade) && m.fade !== '' && m.fade != null ? { fade: +m.fade } : sc ? { fadeIn: sc.fadeIn, fadeOut: sc.fadeOut, delay: sc.delay } : { fade: was?.fadeOut ?? 2 };
        cfg.active = id; cfg.fxStop = false; applyScene(f); applyFx(); return done();
      }
      case 'dmxScene': {
        if (!can('operator')) return no('Doar operatorul');
        const sc = cleanScene(m.scene || {}), i = cfg.scenes.findIndex(x => x.id === sc.id);
        if (i >= 0) cfg.scenes[i] = sc; else if (cfg.scenes.length < 200) cfg.scenes.push(sc); else return no('Prea multe scene');
        if (sc.id === cfg.active) applyScene({ fade: 0.5 });
        if (sc.id === cfg.autoScene) applyAuto({ fade: 0.5 });
        applyFx();
        return { ...done(), id: sc.id };
      }
      case 'dmxSceneDelete': if (!can('operator')) return no('Doar operatorul');
        cfg.scenes = cfg.scenes.filter(x => x.id !== m.id); if (cfg.active === m.id) { cfg.active = ''; applyScene({ fade: 2 }); }
        if (cfg.autoScene === m.id) { cfg.autoScene = ''; applyAuto({ fade: 2 }); } applyFx(); return done();
      case 'dmxSceneMove': { if (!can('operator')) return no('Doar operatorul');
        const i = cfg.scenes.findIndex(x => x.id === m.id), j = Math.max(0, Math.min(cfg.scenes.length - 1, Math.round(+m.to))); if (i < 0) return no('Nu găsesc scena');
        const [x] = cfg.scenes.splice(i, 1); cfg.scenes.splice(j, 0, x); return done(); }
      case 'dmxGroupLevel': {                      // „peste automat”: a group's fader by hand; null = let go
        if (!can('operator')) return no('Doar operatorul');
        if (!cfg.groups.some(g => g.id === m.id)) return no('Nu găsesc grupul');
        if (m.value == null || m.value === '') manual.delete(m.id); else manual.set(m.id, Math.max(0, Math.min(1, Number(m.value) || 0)));
        applyManual(); return done(!m.live, false);
      }
      case 'dmxFxStop': if (!can('operator')) return no('Doar operatorul'); cfg.fxStop = typeof m.on === 'boolean' ? m.on : !cfg.fxStop; applyFx(); return done();
      case 'dmxPosition': { if (!can('operator')) return no('Doar operatorul');
        const p = cleanPosition(m.position || {}), i = cfg.positions.findIndex(x => x.id === p.id);
        if (i >= 0) cfg.positions[i] = p; else if (cfg.positions.length < 50) cfg.positions.push(p); else return no('Prea multe poziții'); return done(); }
      case 'dmxPositionDelete': if (!can('operator')) return no('Doar operatorul'); cfg.positions = cfg.positions.filter(x => x.id !== m.id); return done();
      case 'dmxAuto': if (!can('operator')) return no('Doar operatorul'); cfg.autoOn = typeof m.on === 'boolean' ? m.on : !cfg.autoOn; return done();
      case 'dmxRelease': if (!can('operator')) return no('Doar operatorul'); manual.clear(); applyManual(); return done(true, false);
    }
    if (!['dmxEnable', 'dmxOutput', 'dmxOutputDelete', 'dmxFixture', 'dmxFixtureDelete', 'dmxGroup', 'dmxGroupDelete', 'dmxImport', 'dmxProfile', 'dmxProfileCopy', 'dmxProfileDelete'].includes(m.type)) return null;
    if (!can('leader')) return no('Instalația de lumini o schimbă doar liderul');
    switch (m.type) {
      case 'dmxEnable': cfg.on = !!m.on; applyOutputs(); break;
      case 'dmxOutput': {
        const o = cleanOutput(m.output || {}), i = cfg.outputs.findIndex(x => x.id === o.id);
        if (i >= 0) cfg.outputs[i] = o; else if (cfg.outputs.length < 8) cfg.outputs.push(o); else return no('Cel mult 8 ieșiri');
        applyOutputs(); break;
      }
      case 'dmxOutputDelete': cfg.outputs = cfg.outputs.filter(x => x.id !== m.id); applyOutputs(); break;
      case 'dmxFixture': {
        const raw = m.fixture || {}, i = cfg.fixtures.findIndex(x => x.id === raw.id);
        const f = cleanFixture({ ...(i >= 0 ? cfg.fixtures[i] : {}), ...raw });
        const p = profiles().find(x => x.id === f.profile); if (!p) return no('Alege un profil');
        if (!p.modes.some(x => x.name === f.mode)) f.mode = p.modes[0].name;
        if (!(f.universe >= 1)) f.universe = 1;
        if (!(f.address >= 1)) f.address = freeAddress(cfg.fixtures, profiles(), f.universe, footprint(f, profiles()), f.id) || 1;
        if (raw.limit === null) delete f.limit;
        if (i >= 0) cfg.fixtures[i] = f; else if (cfg.fixtures.length < 512) cfg.fixtures.push(f); else return no('Prea multe aparate');
        applyPatch(); break;
      }
      case 'dmxFixtureDelete': cfg.fixtures = cfg.fixtures.filter(x => x.id !== m.id); applyPatch(); break;
      case 'dmxGroup': {
        const g = cleanGroup(m.group || {}), i = cfg.groups.findIndex(x => x.id === g.id);
        if (i >= 0) cfg.groups[i] = g; else if (cfg.groups.length < 100) cfg.groups.push(g); else return no('Prea multe grupuri');
        applyAuto(); applyScene(); applyManual(); applyFx(); break;
      }
      case 'dmxImport': {                          // 📥 read a QLC+ / OFL file: only shown back (with what we did not understand), not saved
        const text = String(m.text || ''); if (text.length > 2_000_000) return no('Fișierul e prea mare');
        try { const { profile, warnings } = importProfile(String(m.name || ''), text); const p = cleanProfile(profile);
          return { type: 'dmxImported', ok: true, changed: false, profile: p, warnings, errors: validateProfile(p) }; }
        catch (e) { return no('Nu pot citi profilul: ' + e.message); }
      }
      case 'dmxProfile': {                         // a profile of the church (imported or edited); the generic ones stay as they are
        const p = cleanProfile(m.profile || {});
        if (!p.id) p.id = 'custom-' + crypto.randomUUID().slice(0, 8);
        if (GENERIC.some(g => g.id === p.id)) return no('Profilele generice nu se schimbă: fă o copie');
        const errors = validateProfile(p); if (errors.length) return { ...no('Profilul are greșeli: ' + errors[0]), errors };
        const i = cfg.profiles.findIndex(x => x.id === p.id);
        if (i >= 0) cfg.profiles[i] = p; else if (cfg.profiles.length < 200) cfg.profiles.push(p); else return no('Prea multe profile');
        applyPatch(); return { ...done(), id: p.id };
      }
      case 'dmxProfileCopy': {
        const src = profiles().find(x => x.id === m.id); if (!src) return no('Nu găsesc profilul');
        const p = { ...structuredClone(src), id: 'custom-' + crypto.randomUUID().slice(0, 8), model: src.model + ' (copie)' };
        delete p.source; cfg.profiles.push(p); return { ...done(), id: p.id };
      }
      case 'dmxProfileDelete': {
        if (cfg.fixtures.some(f => f.profile === m.id)) return no('Profilul e folosit de aparate din patch; schimbă-le întâi profilul');
        cfg.profiles = cfg.profiles.filter(x => x.id !== m.id); break;
      }
      case 'dmxGroupDelete': cfg.groups = cfg.groups.filter(x => x.id !== m.id); manual.delete(m.id); applyAuto(); applyScene(); applyManual(); applyFx(); break;
    }
    return done();
  }

  function snapshot() {
    const v = validatePatch(cfg.fixtures, profiles());
    const st = engine.state();
    return {
      on: cfg.on, blackout: cfg.blackout, master: cfg.master,
      outputs: cfg.outputs.map(o => ({ ...o, status: transports.find(t => t.id === o.id)?.status() || null })),
      fixtures: cfg.fixtures.map(f => ({ ...f, channels: footprint(f, profiles()) })),
      profiles: profiles().map(p => ({ id: p.id, manufacturer: p.manufacturer, model: p.model, custom: !GENERIC.includes(p), modes: p.modes.map(x => ({ name: x.name, channels: x.channels.map(c => c.attr + (c.fine ? ' fin' : '')), ranges: x.channels.map(c => c.ranges || null) })) })),
      errors: v.errors,                 // the map is drawn by the page from fixtures (address + channels): small state
      running: st.running, raw: st.raw, fading: st.fading,
      custom: cfg.profiles, positions: cfg.positions,
      groups: cfg.groups, scenes: cfg.scenes, active: cfg.active, autoOn: cfg.autoOn, autoScene: cfg.autoScene, fxStop: cfg.fxStop, effects: st.effects, manual: Object.fromEntries(manual), presets: COLOR_PRESETS,
    };
  }

  return {
    handle, snapshot, engine, follow: followLive,
    isScene: id => !!id && cfg.scenes.some(x => x.id === id),
    /** 🎹 a scene by its MIDI note / CC (Ableton, a controller): the id or '' */
    midiScene: (type, ch, n) => cfg.scenes.find(x => x.midi && x.midi.type === type && x.midi.ch === ch && x.midi.n === n)?.id || '',
    forget: ws => watchers.delete(ws),
    /** on quit: sACN receivers are told we stop; the lights keep the last look (Art-Net nodes hold it) */
    close() { for (const t of transports) try { t.close(); } catch {} engine.stop(); },
  };
}
