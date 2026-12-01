// 💡 DMX out over the network: Art-Net (ArtDMX) and sACN (E1.31), plus „Simulat” (nothing leaves the computer).
// Every transport has the same small face: send(universe, 512 bytes), status(), close(). It never throws: a network error
// is remembered in status() and the socket is opened again on a later send (after a short pause), so the hub goes on.
// Universes in Reverb are counted from 1 ("Universul 1"). Art-Net counts from 0, sACN from 1: the `base` of an output
// moves them (Art-Net universe = u - 1 + base, sACN universe = u + base).
import dgram from 'node:dgram';
import crypto from 'node:crypto';

export const ARTNET_PORT = 6454;
export const SACN_PORT = 5568;
export const KINDS = ['artnet', 'sacn', 'sim'];

/** One ArtDMX packet: 18 bytes of header + the channels (even length, 2–512). `universe` is Art-Net's 15-bit Port-Address. */
export function artnetPacket(universe, data, seq = 0) {
  const len = Math.max(2, Math.min(512, data.length + (data.length % 2)));
  const b = Buffer.alloc(18 + len);
  b.write('Art-Net\0', 0, 'latin1');
  b.writeUInt16LE(0x5000, 8);          // OpDmx
  b.writeUInt16BE(14, 10);             // protocol version
  b[12] = seq & 0xff;                  // sequence (0 = off)
  b[13] = 0;                           // physical port
  b.writeUInt16LE(universe & 0x7fff, 14);   // SubUni (low byte) + Net (high 7 bits)
  b.writeUInt16BE(len, 16);
  for (let i = 0; i < Math.min(len, data.length); i++) b[18 + i] = data[i];
  return b;
}

/** One E1.31 (sACN) data packet, always the full 512 channels (638 bytes). `cid` = 16 bytes that name this sender. */
export function sacnPacket(universe, data, seq = 0, { cid = Buffer.alloc(16), source = 'Reverb', priority = 100, preview = false, terminated = false } = {}) {
  const b = Buffer.alloc(638);
  // root layer
  b.writeUInt16BE(0x0010, 0); b.writeUInt16BE(0x0000, 2);
  b.write('ASC-E1.17\0\0\0', 4, 'latin1');
  b.writeUInt16BE(0x7000 | (638 - 16), 16);
  b.writeUInt32BE(0x00000004, 18);
  Buffer.from(cid).copy(b, 22, 0, 16);
  // framing layer
  b.writeUInt16BE(0x7000 | (638 - 38), 38);
  b.writeUInt32BE(0x00000002, 40);
  b.write(String(source).slice(0, 63), 44, 'utf8');
  b[108] = Math.max(0, Math.min(200, Math.round(priority)));
  b.writeUInt16BE(0, 109);             // sync address: none
  b[111] = seq & 0xff;
  b[112] = (preview ? 0x80 : 0) | (terminated ? 0x40 : 0);
  b.writeUInt16BE(universe, 113);
  // DMP layer
  b.writeUInt16BE(0x7000 | (638 - 115), 115);
  b[117] = 0x02; b[118] = 0xa1;
  b.writeUInt16BE(0x0000, 119); b.writeUInt16BE(0x0001, 121);
  b.writeUInt16BE(513, 123);
  b[125] = 0;                          // start code
  for (let i = 0; i < Math.min(512, data.length); i++) b[126 + i] = data[i];
  return b;
}

/** The multicast group of an sACN universe: 239.255.hi.lo */
export const sacnMulticast = u => `239.255.${(u >> 8) & 0xff}.${u & 0xff}`;

const hostOk = h => /^[a-z0-9.\-:\[\]]+$/i.test(String(h || ''));

/** An output, cleaned: { kind, host, base, priority, name }. Bad values fall back to safe ones; unknown kinds become „sim”. */
export function cleanOutput(o = {}) {
  const kind = KINDS.includes(o.kind) ? o.kind : 'sim';
  const out = { id: String(o.id || crypto.randomUUID()).slice(0, 40), kind, name: String(o.name || '').slice(0, 40) };
  if (kind === 'artnet') { out.host = hostOk(o.host) ? String(o.host).trim() : '2.255.255.255'; out.base = clampInt(o.base, 0, 32767, 0); }
  if (kind === 'sacn') { out.host = hostOk(o.host) ? String(o.host).trim() : ''; out.base = clampInt(o.base, 0, 63998, 0); out.priority = clampInt(o.priority, 0, 200, 100); }
  if (Array.isArray(o.universes) && o.universes.length) out.universes = [...new Set(o.universes.map(u => clampInt(u, 1, 63999, 1)))].slice(0, 64);
  return out;
}
const clampInt = (v, lo, hi, d) => { const x = Math.round(Number(v)); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };

/** A transport for one output. `deps.dgram` lets the tests use a fake socket. */
export function createTransport(cfg, { dgram: dg = dgram, now = () => Date.now(), retryMs = 1000, cid } = {}) {
  const o = cleanOutput(cfg);
  const st = { kind: o.kind, host: o.host || '', ok: true, error: '', packets: 0, lastSent: 0, since: now() };
  const seq = new Map();
  const myCid = cid || crypto.randomBytes(16);
  let sock = null, downUntil = 0, closed = false;
  const sim = new Map();                                 // „Simulat”: the last frame per universe, to show on screen

  const wants = u => !o.universes || o.universes.includes(u);
  function open() {
    if (sock || closed) return sock;
    if (now() < downUntil) return null;
    try {
      const s = dg.createSocket({ type: o.host?.includes(':') ? 'udp6' : 'udp4', reuseAddr: true });
      s.on('error', e => fail(e));
      s.bind(() => { try { if (o.kind === 'artnet' && /\.255$/.test(o.host)) s.setBroadcast(true); } catch {} });
      s.unref?.();
      sock = s;
    } catch (e) { fail(e); }
    return sock;
  }
  function fail(e) {
    st.ok = false; st.error = (e && (e.code || e.message)) || 'eroare'; downUntil = now() + retryMs;
    try { sock?.close(); } catch {}
    sock = null;
  }
  function target(u) {
    if (o.kind === 'artnet') return { port: ARTNET_PORT, host: o.host, uni: u - 1 + (o.base || 0) };
    const uni = u + (o.base || 0);
    return { port: SACN_PORT, host: o.host || sacnMulticast(uni), uni };
  }

  return {
    id: o.id, config: o,
    /** universe: 1-based; data: 512 bytes. Returns true when it was handed to the network (or kept, in „Simulat”). */
    send(u, data) {
      if (closed || !wants(u)) return false;
      if (o.kind === 'sim') { sim.set(u, Uint8Array.from(data)); st.packets++; st.lastSent = now(); return true; }
      const s = open(); if (!s) return false;
      const t = target(u), n = ((seq.get(u) || 0) % 255) + 1; seq.set(u, n);
      const buf = o.kind === 'artnet' ? artnetPacket(t.uni, data, n) : sacnPacket(t.uni, data, n, { cid: myCid, priority: o.priority });
      try {
        s.send(buf, t.port, t.host, e => { if (e) fail(e); else if (!st.ok) { st.ok = true; st.error = ''; st.since = now(); } });
        st.packets++; st.lastSent = now();
        return true;
      } catch (e) { fail(e); return false; }
    },
    status: () => ({ ...st }),
    frame: u => sim.get(u) || null,
    close() {
      closed = true;
      const s = sock; sock = null; if (!s) return;
      let left = 0; const done = () => { if (--left <= 0) try { s.close(); } catch {} };
      if (o.kind === 'sacn') for (const u of seq.keys()) {   // tell receivers we stop (E1.31 „stream terminated”), 3 times
        const t = target(u), buf = sacnPacket(t.uni, new Uint8Array(512), 0, { cid: myCid, priority: o.priority, terminated: true });
        for (let i = 0; i < 3; i++) { left++; try { s.send(buf, t.port, t.host, done); } catch { done(); } }
      }
      if (!left) try { s.close(); } catch {}
    },
  };
}
