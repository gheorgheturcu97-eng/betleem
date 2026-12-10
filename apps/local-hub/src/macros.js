// ⚡ Comenzi (macro-uri): one button that does several things on the screens and in the room, one after the other.
// The idea is ProPresenter's (macros, slide actions, clear groups, communications); the code and the names are ours.
// A macro is { id, name, color, actions: [{ do, ... }] }. Every action is turned into a command the hub already knows
// (so it is checked by the same rules), except „wait” and the messages sent to other machines (http / udp / osc / tcp).
import dgram from 'node:dgram';
import net from 'node:net';
import crypto from 'node:crypto';

export const CLEAR_WHAT = ['all', 'text', 'background', 'props', 'message', 'countdown', 'logo', 'blank'];
export const ACTIONS = ['clear', 'look', 'background', 'prop', 'message', 'smsg', 'timer', 'countdown', 'light', 'go', 'blank', 'logo', 'wait', 'http', 'udp', 'osc', 'tcp', 'artnet', 'audio', 'macro', 'dmxbo', 'dmxauto'];

const str = (v, n = 200) => String(v ?? '').slice(0, n);
const num = (v, lo, hi, d = 0) => { const x = Number(v); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };
const host = v => { const h = str(v, 120).trim(); return /^[a-z0-9.\-:\[\]]+$/i.test(h) ? h : ''; };

/** One action, cleaned: unknown kinds and bad values are dropped (null). */
export function cleanAction(a) {
  if (!a || !ACTIONS.includes(a.do)) return null;
  const o = { do: a.do };
  switch (a.do) {
    case 'clear': o.what = CLEAR_WHAT.includes(a.what) ? a.what : 'all'; break;
    case 'look': case 'light': case 'macro': case 'smsg': o.id = str(a.id, 60); if (!o.id) return null; break;
    case 'dmxbo': o.on = a.on === 'toggle' ? 'toggle' : a.on !== false && a.on !== 'false'; break;   // 💡 Blackout of the DMX lights
    case 'dmxauto': o.on = a.on !== false && a.on !== 'false'; break;                               // 🤖 the DMX lights follow the program or not
    case 'audio': o.cmd = ['play', 'pause', 'next', 'fade', 'stop'].includes(a.cmd) ? a.cmd : 'play'; break;
    case 'timer': o.id = str(a.id, 60); if (!o.id) return null; o.cmd = ['start', 'stop', 'reset'].includes(a.cmd) ? a.cmd : 'start'; break;
    case 'background': o.value = str(a.value, 200); break;
    case 'prop': o.id = str(a.id, 60); if (!o.id) return null; o.on = a.on === false || a.on === 'off' ? false : a.on === 'toggle' ? 'toggle' : true; break;
    case 'message': o.value = str(a.value, 200); o.to = ['both', 'main', 'stage'].includes(a.to) ? a.to : 'both'; break;
    case 'countdown': if (a.off) o.off = true; else if (/^\d{1,2}:\d{2}$/.test(a.at || '')) o.at = a.at; else o.minutes = num(a.minutes, 0.1, 600, 5); if (a.label != null) o.label = str(a.label, 60); if (a.light) { o.light = str(a.light, 60); o.lightAt = num(a.lightAt, 1, 120, 10); } break;   // 💡 10 Dec 2026
    case 'go': o.to = ['next', 'prev', 'first', 'item'].includes(a.to) ? a.to : 'next'; if (o.to === 'item') { o.item = str(a.item, 60); o.slide = num(a.slide, 0, 999, 0); } break;
    case 'blank': case 'logo': o.on = a.on !== false; break;
    case 'wait': o.sec = num(a.sec, 0.1, 120, 1); break;
    case 'http': {
      const url = str(a.url, 500).trim(); if (!/^https?:\/\/[^\s]+$/i.test(url)) return null;
      o.url = url; o.method = ['GET', 'POST', 'PUT'].includes(String(a.method).toUpperCase()) ? String(a.method).toUpperCase() : 'GET';
      if (o.method !== 'GET' && a.body) o.body = str(a.body, 4000);
      break;
    }
    case 'artnet': {                                 // 💡 DMX over the network (Art-Net): lights, dimmers, LED bars
      o.host = host(a.host); if (!o.host) return null; o.universe = Math.round(num(a.universe, 0, 32767, 0));
      o.values = str(a.values, 2000).replace(/[^\d=,\s-]/g, ''); if (!dmxValues(o.values).length) return null; break;
    }
    case 'udp': case 'tcp': case 'osc': {
      o.host = host(a.host); o.port = Math.round(num(a.port, 1, 65535, 0)); if (!o.host || !o.port) return null;
      if (a.do === 'osc') { o.address = str(a.address, 200).trim(); if (!o.address.startsWith('/')) return null; o.args = str(a.args, 300); }
      else { o.text = str(a.text, 2000); o.hex = !!a.hex; o.newline = !!a.newline; }
      break;
    }
  }
  return o;
}

export function cleanMacro(m) {
  return {
    id: str(m?.id, 60) || crypto.randomUUID(),
    name: str(m?.name, 40).trim() || 'Comandă',
    color: /^#[0-9a-f]{6}$/i.test(m?.color || '') ? m.color : '#5e5ce6',
    actions: (Array.isArray(m?.actions) ? m.actions : []).slice(0, 40).map(cleanAction).filter(Boolean),
    ...(m?.startup ? { startup: true } : {}),
    // ⌨ a key and 🎹 a MIDI note / CC that run it (ProPresenter's KeyMapping)
    ...(/^((Ctrl|Alt|Shift|Meta)\+){0,3}([A-Z0-9]|F([1-9]|1[0-9]|2[0-4])|Space|Tab|Insert|Home|End|PageUp|PageDown|[\[\]\\;',./`=-])$/.test(m?.key || '') ? { key: m.key } : {}),
    ...(m?.midi && ['note', 'cc'].includes(m.midi.type) ? { midi: { type: m.midi.type, ch: num(m.midi.ch, 1, 16, 1), n: Math.round(num(m.midi.n, 0, 127, 0)) } } : {}),
    // ⏰ runs by itself at a time of day (ProPresenter's Calendar): "09:55", on these days (0 = Sunday; none = every day)
    ...(/^([01]?\d|2[0-3]):[0-5]\d$/.test(m?.at || '') ? { at: m.at.padStart(5, '0'),
      days: [...new Set((Array.isArray(m.days) ? m.days : []).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort() } : {}),
  };
}

/** The hub command(s) for an action on the screens (none for wait and the outgoing messages). */
export function toCommands(a, { setlist = [], props = [], live = {} } = {}) {
  switch (a.do) {
    case 'clear': return {
      all: [{ type: 'clearAll' }, { type: 'propsOff' }], text: [{ type: 'noText', value: true }], background: [{ type: 'background', value: '' }],
      props: [{ type: 'propsOff' }], message: [{ type: 'message', value: '' }], countdown: [{ type: 'countdown', off: true }],
      logo: live.logo ? [{ type: 'logo' }] : [], blank: live.blank ? [{ type: 'blank' }] : [],
    }[a.what] || [];
    case 'look': return [{ type: 'applyLook', id: a.id }];
    case 'smsg': return [{ type: 'showMessage', id: a.id }];
    case 'audio': return [{ type: 'audio', cmd: a.cmd }];
    case 'timer': return [{ type: 'timer', id: a.id, cmd: a.cmd }];
    case 'background': return [{ type: 'background', value: a.value }];
    case 'prop': { const p = props.find(x => x.id === a.id); if (!p) return []; return [{ type: 'toggleProp', id: a.id, ...(a.on === 'toggle' ? {} : { on: a.on }) }]; }
    case 'message': return [{ type: 'message', value: a.value, to: a.to }];
    case 'countdown': return [{ type: 'countdown', ...(a.off ? { off: true } : a.at ? { at: a.at } : { minutes: a.minutes }), ...(a.label != null ? { label: a.label } : {}), ...(a.light ? { light: a.light, lightAt: a.lightAt || 10 } : {}) }];
    case 'light': return [{ type: 'lightScene', id: a.id }];          // a MIDI scene, a DMX scene, or „@dmx-auto” (DMX back to automat)
    case 'dmxbo': return [{ type: 'dmxBlackout', ...(a.on === 'toggle' ? {} : { on: a.on }) }];
    case 'dmxauto': return [{ type: 'dmxAuto', on: a.on }];
    case 'blank': return !!live.blank !== a.on ? [{ type: 'blank' }] : [];
    case 'logo': return !!live.logo !== a.on ? [{ type: 'logo' }] : [];
    case 'go': {
      if (a.to === 'next' || a.to === 'prev') return [{ type: a.to }];
      if (a.to === 'first') return setlist.length ? [{ type: 'go', item: 0, slide: 0 }] : [];
      const i = setlist.findIndex(x => x.id === a.item); return i >= 0 ? [{ type: 'go', item: i, slide: a.slide || 0 }] : [];
    }
  }
  return [];
}

// --- messages to other machines (mixers, lights, cameras, Companion, another computer) ----------------
const pad4 = b => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4 || 0)]);
const oscStr = s => pad4(Buffer.concat([Buffer.from(String(s), 'utf8'), Buffer.from([0])]));
/** An OSC message: the address and its arguments (numbers become int or float, the rest text). */
export function oscPacket(address, args = '') {
  const list = String(args).match(/"[^"]*"|\S+/g) || [];
  let tags = ','; const data = [];
  for (const raw of list) {
    const a = raw.startsWith('"') ? raw.slice(1, -1) : raw;
    if (!raw.startsWith('"') && /^-?\d+$/.test(a)) { tags += 'i'; const b = Buffer.alloc(4); b.writeInt32BE(+a); data.push(b); }
    else if (!raw.startsWith('"') && /^-?\d*\.\d+$/.test(a)) { tags += 'f'; const b = Buffer.alloc(4); b.writeFloatBE(+a); data.push(b); }
    else if (a === 'true' || a === 'false') tags += a === 'true' ? 'T' : 'F';
    else { tags += 's'; data.push(oscStr(a)); }
  }
  return Buffer.concat([oscStr(address), oscStr(tags), ...data]);
}
const payload = a => {
  if (a.hex) { const h = a.text.replace(/[^0-9a-f]/gi, ''); return Buffer.from(h.length % 2 ? h.slice(0, -1) : h, 'hex'); }
  return Buffer.from(a.text.replace(/\\r/g, '\r').replace(/\\n/g, '\n') + (a.newline ? '\r\n' : ''), 'utf8');
};
/** "1=255, 2=128, 10-12=0" → [[channel, value]…] (channels 1–512, values 0–255). */
export function dmxValues(text) {
  const out = [];
  for (const part of String(text || '').split(/[,\s]+/)) { const m = part.match(/^(\d+)(?:-(\d+))?=(\d+)$/); if (!m) continue;
    const a = +m[1], b = +(m[2] || m[1]), v = Math.min(255, +m[3]); for (let c = Math.max(1, a); c <= Math.min(512, b); c++) out.push([c, v]); }
  return out;
}
/** One Art-Net ArtDMX packet for a universe (channels not written are 0). */
export function artDmx(universe, values) {
  const pairs = dmxValues(values), len = Math.max(2, Math.ceil(Math.max(...pairs.map(p => p[0]), 2) / 2) * 2), b = Buffer.alloc(18 + len);
  b.write('Art-Net\0', 0, 'latin1'); b.writeUInt16LE(0x5000, 8); b.writeUInt16BE(14, 10); b[12] = 0; b[13] = 0;
  b.writeUInt16LE(universe & 0x7fff, 14); b.writeUInt16BE(len, 16); for (const [c, v] of pairs) b[17 + c] = v;
  return b;
}
/** Sends one outgoing action; resolves to a short Romanian result (never throws, never waits more than 4 s). */
export function sendOut(a) {
  const done = new Promise(resolve => {
    const fin = msg => resolve(msg);
    try {
      if (a.do === 'http') {
        const ctl = AbortSignal.timeout(4000);
        fetch(a.url, { method: a.method, signal: ctl, ...(a.body ? { body: a.body, headers: { 'content-type': /^\s*[{[]/.test(a.body) ? 'application/json' : 'text/plain' } } : {}) })
          .then(r => fin(r.ok ? 'ok' : 'răspuns ' + r.status)).catch(e => fin('nu răspunde (' + (e.name === 'TimeoutError' ? 'timp depășit' : e.code || e.message) + ')'));
      } else if (a.do === 'udp' || a.do === 'osc' || a.do === 'artnet') {
        const buf = a.do === 'osc' ? oscPacket(a.address, a.args) : a.do === 'artnet' ? artDmx(a.universe, a.values) : payload(a);
        if (a.do === 'artnet') a = { ...a, port: 6454 };
        const sock = dgram.createSocket(a.host.includes(':') ? 'udp6' : 'udp4');
        sock.on('error', e => { try { sock.close(); } catch {} fin('eroare: ' + e.code); });
        sock.bind(() => { try { if (/\.255$/.test(a.host)) sock.setBroadcast(true); } catch {}
          sock.send(buf, a.port, a.host, e => { try { sock.close(); } catch {} fin(e ? 'eroare: ' + e.code : 'ok'); }); });
      } else if (a.do === 'tcp') {
        const s = net.connect({ host: a.host, port: a.port, timeout: 4000 }, () => s.end(payload(a), () => fin('ok')));
        s.on('timeout', () => { s.destroy(); fin('nu răspunde (timp depășit)'); }); s.on('error', e => fin('nu răspunde (' + e.code + ')'));
      } else fin('');
    } catch (e) { fin('eroare: ' + e.message); }
  });
  return Promise.race([done, new Promise(r => setTimeout(() => r('nu răspunde (timp depășit)'), 4500))]);
}

/** Runs a macro: screen commands through `run` (the same rules as a button), waits, outgoing messages, other macros
 *  (at most 4 deep, so two macros that call each other stop). Returns the list of what happened. */
export async function runMacro(macro, { run, macros, context, depth = 0, log = () => {} }) {
  const out = [];
  if (!macro || depth > 3) return out;
  for (const a of macro.actions || []) {
    if (a.do === 'wait') { await new Promise(r => setTimeout(r, a.sec * 1000)); continue; }
    if (['http', 'udp', 'osc', 'tcp', 'artnet'].includes(a.do)) { const r = await sendOut(a); out.push(`${a.do}: ${r}`); if (r !== 'ok') log(`⚡ ${macro.name}: ${a.do} ${a.host || a.url} → ${r}`); continue; }
    if (a.do === 'macro') { const m2 = macros.find(x => x.id === a.id); out.push(...await runMacro(m2, { run, macros, context, depth: depth + 1, log })); continue; }
    for (const c of toCommands(a, context())) { const err = run(c); out.push(`${c.type}${err ? ': ' + err : ''}`); }
  }
  return out;
}

/** ⏰ The commands due at this minute: `now` a Date; `ran` remembers what already ran today (id → "YYYY-MM-DD"). */
export function dueMacros(macros, now, ran = {}) {
  const hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  const day = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  const due = (macros || []).filter(m => m.at === hm && (!m.days?.length || m.days.includes(now.getDay())) && ran[m.id] !== day);
  for (const m of due) ran[m.id] = day;
  return due;
}

/** ▶ What goes on when the screens move on: the moment's command when a moment starts, the slide's command when a slide
 *  comes on (ProPresenter's slide and cue actions). `before` / `after` are { id, slide, pre }; returns the macro ids. */
export function liveTriggers(before, after, item) {
  if (!item || !after.id) return [];
  const out = [];
  if (before.id !== after.id && item.macro) out.push(item.macro);
  if (!after.pre && (before.id !== after.id || before.slide !== after.slide || before.pre) && item.slideMacros?.[after.slide]) out.push(item.slideMacros[after.slide]);
  return out;
}
