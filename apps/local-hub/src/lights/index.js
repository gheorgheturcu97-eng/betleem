// 💡 Lumini DMX in the hub: the settings in Documents/Betleem/lights.json, the commands from the pages (all named dmx…),
// what the pages see (snapshot) and the live DMX values for the universe map (only to the pages that watch it).
// Off by default: until a leader switches „Lumini DMX” on, nothing goes out (not even to „Simulat”).
// Roles: the installation (outputs, lights, on/off) is for leaders; Blackout, Master, Identify and channel test for operators.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createTransport, cleanOutput } from './transport.js';
import { GENERIC, validateProfile } from './fixtures.js';
import { cleanFixture, validatePatch, footprint, freeAddress } from './patch.js';
import { createEngine } from './engine.js';

const RANK = { viewer: 0, preacher: 0, operator: 1, leader: 2 };
const EMPTY = () => ({ on: false, outputs: [], fixtures: [], profiles: [], master: 1, blackout: false });

export function createLights({ dataDir, log = () => {}, timers = globalThis, now = () => Date.now(), dgram } = {}) {
  const file = path.join(dataDir, 'lights.json');
  let cfg = EMPTY();
  try { cfg = { ...EMPTY(), ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch {}
  cfg.cid ||= crypto.randomBytes(16).toString('hex');                 // the name of this computer for sACN receivers
  cfg.outputs = (cfg.outputs || []).map(cleanOutput);
  cfg.fixtures = (cfg.fixtures || []).map(cleanFixture);
  cfg.profiles = (cfg.profiles || []).filter(p => !validateProfile(p).length);

  const watchers = new Set();
  let lastPush = 0, pushT = null;
  const engine = createEngine({ timers, now, onFrame: f => push(f) });
  let transports = [];
  let saveT = null;
  const save = () => { clearTimeout(saveT); saveT = timers.setTimeout(() => {
    try { fs.writeFileSync(file + '.tmp', JSON.stringify(cfg, null, 2)); fs.renameSync(file + '.tmp', file); } catch (e) { log('lumini: salvare', e); }
  }, 200); saveT?.unref?.(); };

  const profiles = () => [...GENERIC, ...cfg.profiles];
  function applyPatch() { return engine.setPatch(cfg.fixtures, profiles()); }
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
      if (k++ >= 8) { engine.release(id); flashing.delete(id); push(); return; }
      engine.setManual(id, k % 2 ? { intensity: 1, red: 1, green: 1, blue: 1, white: 1, shutter: 1 } : { intensity: 0, red: 0, green: 0, blue: 0, white: 0 });
      push(); const t = timers.setTimeout(step, 350); t?.unref?.(); flashing.set(id, t);
    };
    step();
    return '';
  }

  /** One dmx… command. Returns { error } / { ok } (or null for an unknown type); `changed` = save and tell every page. */
  function handle(m, role = 'viewer', ws = null) {
    const can = r => RANK[role] >= RANK[r];
    const done = (changed = true) => { if (changed) save(); push(); return { type: 'dmxDone', ok: true, changed }; };
    const no = error => ({ type: 'dmxDone', ok: false, error });
    switch (m.type) {
      case 'dmxWatch': if (!ws) return null; if (m.on) { watchers.add(ws); push(); } else watchers.delete(ws); return null;
      case 'dmxBlackout': if (!can('operator')) return no('Doar operatorul'); cfg.blackout = typeof m.on === 'boolean' ? m.on : !cfg.blackout; engine.setBlackout(cfg.blackout); return done();
      case 'dmxMaster': if (!can('operator')) return no('Doar operatorul'); cfg.master = Math.max(0, Math.min(1, Number(m.value) || 0)); engine.setMaster(cfg.master); return done();
      case 'dmxIdentify': { if (!can('operator')) return no('Doar operatorul'); const e = identify(String(m.id || '')); return e ? no(e) : done(false); }
      case 'dmxChannel': if (!can('operator')) return no('Doar operatorul');
        if (!engine.setRaw(m.universe, m.channel, m.value == null || m.value === '' ? null : m.value)) return no('Canal greșit'); return done(false);
      case 'dmxChannelsOff': if (!can('operator')) return no('Doar operatorul'); engine.clearRaw(); return done(false);
    }
    if (!['dmxEnable', 'dmxOutput', 'dmxOutputDelete', 'dmxFixture', 'dmxFixtureDelete'].includes(m.type)) return null;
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
      case 'dmxFixtureDelete': cfg.fixtures = cfg.fixtures.filter(x => x.id !== m.id); engine.release(m.id); applyPatch(); break;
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
      profiles: profiles().map(p => ({ id: p.id, manufacturer: p.manufacturer, model: p.model, modes: p.modes.map(x => ({ name: x.name, channels: x.channels.map(c => c.attr + (c.fine ? ' fin' : '')) })) })),
      errors: v.errors,                 // the map is drawn by the page from fixtures (address + channels): small state
      running: st.running, raw: st.raw, fading: st.fading,
    };
  }

  return {
    handle, snapshot, engine,
    forget: ws => watchers.delete(ws),
    /** on quit: sACN receivers are told we stop; the lights keep the last look (Art-Net nodes hold it) */
    close() { for (const t of transports) try { t.close(); } catch {} engine.stop(); },
  };
}
