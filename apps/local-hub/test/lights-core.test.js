import { test } from 'node:test';
import assert from 'node:assert/strict';
import dgram from 'node:dgram';
import { artnetPacket, sacnPacket, sacnMulticast, createTransport, cleanOutput } from '../src/lights/transport.js';
import { GENERIC, validateProfile, channelLayout, findMode } from '../src/lights/fixtures.js';
import { validatePatch, universeMap, freeAddress, footprint, cleanFixture } from '../src/lights/patch.js';
import { createEngine } from '../src/lights/engine.js';

const P = GENERIC;
const fx = (id, profile, universe, address, extra = {}) => ({ id, name: id, profile, mode: P.find(p => p.id === profile).modes[0].name, universe, address, ...extra });
/** a clock and timers the test moves by hand */
function fakeTime() {
  let t = 1000; const q = [];
  return { now: () => t, timers: { setTimeout: (fn, ms) => { const h = { fn, at: t + ms }; q.push(h); return h; }, clearTimeout: h => { const i = q.indexOf(h); if (i >= 0) q.splice(i, 1); } },
    go(ms) { const end = t + ms; for (;;) { q.sort((a, b) => a.at - b.at); const h = q[0]; if (!h || h.at > end) break; q.shift(); t = h.at; h.fn(); } t = end; } };
}
const simOut = () => { const sent = []; return { id: 'sim', sent, send: (u, b) => sent.push([u, Uint8Array.from(b)]), status: () => ({ kind: 'sim', ok: true }) }; };

test('💡 Art-Net: ArtDMX packet byte by byte', () => {
  const data = new Uint8Array(512); data[0] = 255; data[9] = 128; data[511] = 7;
  const b = artnetPacket(0x0123, data, 5);
  assert.equal(b.length, 18 + 512);
  assert.equal(b.toString('latin1', 0, 8), 'Art-Net\0');
  assert.equal(b.readUInt16LE(8), 0x5000);
  assert.equal(b.readUInt16BE(10), 14);
  assert.equal(b[12], 5);
  assert.equal(b[14], 0x23, 'SubUni'); assert.equal(b[15], 0x01, 'Net');
  assert.equal(b.readUInt16BE(16), 512);
  assert.equal(b[18], 255); assert.equal(b[27], 128); assert.equal(b[18 + 511], 7);
  assert.equal(artnetPacket(0, new Uint8Array(3)).readUInt16BE(16), 4, 'length is even');
});

test('💡 sACN E1.31: header, universe, priority, data, multicast address', () => {
  const data = new Uint8Array(512); data[0] = 10; data[511] = 200;
  const cid = Buffer.from('00112233445566778899aabbccddeeff', 'hex');
  const b = sacnPacket(258, data, 9, { cid, priority: 120, source: 'Reverb test' });
  assert.equal(b.length, 638);
  assert.equal(b.readUInt16BE(0), 0x0010);
  assert.equal(b.toString('latin1', 4, 16), 'ASC-E1.17\0\0\0');
  assert.equal(b.readUInt16BE(16), 0x7000 | 622);
  assert.equal(b.readUInt32BE(18), 4);
  assert.deepEqual(b.subarray(22, 38), cid);
  assert.equal(b.readUInt16BE(38), 0x7000 | 600);
  assert.equal(b.readUInt32BE(40), 2);
  assert.equal(b.toString('utf8', 44, 55), 'Reverb test');
  assert.equal(b[108], 120); assert.equal(b[111], 9); assert.equal(b[112], 0);
  assert.equal(b.readUInt16BE(113), 258);
  assert.equal(b.readUInt16BE(115), 0x7000 | 523);
  assert.equal(b[117], 0x02); assert.equal(b[118], 0xa1);
  assert.equal(b.readUInt16BE(121), 1); assert.equal(b.readUInt16BE(123), 513);
  assert.equal(b[125], 0); assert.equal(b[126], 10); assert.equal(b[637], 200);
  assert.equal(sacnPacket(1, data, 0, { terminated: true })[112], 0x40);
  assert.equal(sacnMulticast(1), '239.255.0.1'); assert.equal(sacnMulticast(258), '239.255.1.2');
});

test('💡 outputs are cleaned; unknown kinds become „Simulat”', () => {
  assert.equal(cleanOutput({ kind: 'dmx-magic' }).kind, 'sim');
  const a = cleanOutput({ kind: 'artnet', host: 'rm -rf /', base: -4 });
  assert.equal(a.host, '2.255.255.255'); assert.equal(a.base, 0);
  assert.equal(cleanOutput({ kind: 'sacn', priority: 999 }).priority, 200);
});

test('💡 Art-Net and sACN really reach a receiver on this computer (universe numbering)', async () => {
  const rx = dgram.createSocket('udp4'); await new Promise(r => rx.bind(0, '127.0.0.1', r));
  const port = rx.address().port, got = [];
  rx.on('message', m => got.push(m));
  // send through a socket redirected to the test port (the real ports need no root, but may be busy on this Mac)
  const dg = { createSocket: o => { const s = dgram.createSocket(o); const send = s.send.bind(s); s.send = (buf, _p, _h, cb) => send(buf, port, '127.0.0.1', cb); return s; } };
  const art = createTransport({ kind: 'artnet', host: '127.0.0.1' }, { dgram: dg });
  const sacn = createTransport({ kind: 'sacn', host: '127.0.0.1' }, { dgram: dg });
  const data = new Uint8Array(512); data[0] = 99;
  assert.ok(art.send(1, data)); assert.ok(sacn.send(1, data));
  await new Promise(r => setTimeout(r, 150));
  const a = got.find(m => m.toString('latin1', 0, 7) === 'Art-Net'), s = got.find(m => m.length === 638);
  assert.ok(a && s, 'both packets arrived');
  assert.equal(a.readUInt16LE(14), 0, 'Reverb universe 1 = Art-Net universe 0');
  assert.equal(s.readUInt16BE(113), 1, 'Reverb universe 1 = sACN universe 1');
  assert.equal(a[18], 99); assert.equal(s[126], 99);
  assert.equal(art.status().packets, 1);
  art.close(); sacn.close(); rx.close();
});

test('💡 a transport that fails says so, keeps the hub going and comes back by itself', async () => {
  let t = 0, fails = 1;
  const dg = { createSocket: () => ({ on() {}, bind(cb) { cb?.(); }, unref() {}, setBroadcast() {}, close() {},
    send(buf, p, h, cb) { if (fails-- > 0) cb(Object.assign(new Error('x'), { code: 'ENETUNREACH' })); else cb(); } }) };
  const tr = createTransport({ kind: 'artnet', host: '10.0.0.9' }, { dgram: dg, now: () => t, retryMs: 1000 });
  assert.doesNotThrow(() => tr.send(1, new Uint8Array(512)));
  assert.equal(tr.status().ok, false); assert.equal(tr.status().error, 'ENETUNREACH');
  assert.equal(tr.send(1, new Uint8Array(512)), false, 'waits a moment before trying again');
  t = 1500;
  assert.equal(tr.send(1, new Uint8Array(512)), true);
  assert.equal(tr.status().ok, true, 'back by itself');
});

test('💡 the generic profiles pass their own check; bad profiles are refused, not guessed', () => {
  for (const p of GENERIC) assert.deepEqual(validateProfile(p), [], p.id);
  const errs = validateProfile({ id: 'x', model: 'X', modes: [{ name: 'm', channels: [{ attr: 'laser' }, { attr: 'pan', fine: true }, { attr: 'gobo', ranges: [{ from: 0, to: 20 }, { from: 10, to: 30 }] }] }] });
  assert.ok(errs.some(e => e.includes('laser')));
  assert.ok(errs.some(e => e.includes('fin fără')));
  assert.ok(errs.some(e => e.includes('se suprapun')));
  assert.deepEqual(channelLayout(findMode(GENERIC.find(p => p.id === 'generic-moving'))).pan, { coarse: 0, fine: 1 });
});

test('💡 patch: overlaps, past 512, unknown profile, the universe map and the first free address', () => {
  const ok = [fx('a', 'generic-rgbw', 1, 1), fx('b', 'generic-moving', 1, 5), fx('c', 'generic-dimmer', 2, 1)];
  assert.deepEqual(validatePatch(ok, P), { ok: true, errors: [] });
  const over = validatePatch([...ok, fx('d', 'generic-rgb', 1, 10)], P);
  assert.equal(over.ok, false); assert.match(over.errors[0].msg, /se suprapune cu „b” la universul 1, canalul 10/);
  assert.match(validatePatch([fx('e', 'generic-rgbw', 1, 510)], P).errors[0].msg, /510–513, trece de 512/);
  assert.match(validatePatch([{ ...fx('f', 'generic-rgb', 1, 1), profile: 'nu-exista' }], P).errors[0].msg, /nu există/);
  assert.match(validatePatch([fx('g', 'generic-rgb', 0, 1)], P).errors[0].msg, /universul/);
  const map = universeMap(ok, P);
  assert.equal(map[1][0], 'a'); assert.equal(map[1][4], 'b'); assert.equal(map[1][11], 'b'); assert.equal(map[1][12], null);
  assert.equal(freeAddress(ok, P, 1, 3), 13);
  assert.equal(freeAddress(ok, P, 3, 3), 1);
  assert.equal(footprint(ok[1], P), 8);
  assert.equal(cleanFixture({ name: '', limit: { intensity: 400 } }).limit.intensity, 100);
});

test('💡 engine: channel mapping (dimmer, RGB without dimmer, 16-bit pan/tilt, limit, defaults)', () => {
  const e = createEngine();
  assert.ok(e.setPatch([fx('d', 'generic-drgbw', 1, 1, { limit: { intensity: 50 } }), fx('rgb', 'generic-rgb', 1, 10), fx('mh', 'generic-moving', 2, 1)], P).ok);
  e.setLayer('scene', { d: { intensity: 1, red: 1, white: 0.5 }, rgb: { red: 1, green: 0.5, intensity: 0.5 }, mh: { pan: 0.5, tilt: 1, intensity: 1 } });
  const f = e.frame();
  assert.deepEqual([...f.get(1).slice(0, 5)], [128, 255, 0, 0, 128], 'dimmer limited to 50%');
  assert.deepEqual([...f.get(1).slice(9, 12)], [128, 64, 0], 'RGB dimmed through its colours');
  const u2 = f.get(2);
  assert.deepEqual([u2[0], u2[1]], [0x80, 0x00], 'pan 0.5 = 32768 → coarse 128, fine 0');
  assert.deepEqual([u2[2], u2[3]], [255, 255], 'tilt 1 = 65535');
  assert.equal(u2[4], 255); assert.equal(u2[5], 255, 'shutter starts open (profile default)');
  assert.equal(e.setLayer('scene', { ghost: { intensity: 1 }, d: { laser: 1 } }), true);
  assert.deepEqual([...e.frame().get(1).slice(0, 5)], [0, 0, 0, 0, 0], 'unknown fixtures and channels are ignored');
});

test('💡 engine: a bad patch is not applied (the old one stays, nothing unvalidated goes out)', () => {
  const e = createEngine();
  e.setPatch([fx('a', 'generic-dimmer', 1, 1)], P);
  const r = e.setPatch([fx('a', 'generic-dimmer', 1, 1), fx('b', 'generic-dimmer', 1, 1)], P);
  assert.equal(r.ok, false);
  assert.equal(e.state().fixtures, 1);
});

test('💡 engine: layers (manual over scene over auto), master, blackout keeps positions', () => {
  const e = createEngine();
  e.setPatch([fx('a', 'generic-dimmer', 1, 1), fx('b', 'generic-dimmer', 1, 2), fx('mh', 'generic-moving', 1, 3)], P);
  e.setLayer('auto', { a: { intensity: 0.2 }, b: { intensity: 0.2 } });
  e.setLayer('scene', { a: { intensity: 1 } });
  let u = e.frame().get(1); assert.deepEqual([u[0], u[1]], [255, 51], 'scene wins where it sets, auto shows below');
  e.setManual('b', { intensity: 0.6 }); u = e.frame().get(1); assert.equal(u[1], 153, 'manual over everything');
  e.release('b'); assert.equal(e.frame().get(1)[1], 51, 'released: back to auto');
  e.setMaster(0.5); assert.equal(e.frame().get(1)[0], 128);
  e.setLayer('scene', { a: { intensity: 1 }, mh: { pan: 1, intensity: 1 } }); e.setMaster(1);
  e.setBlackout(true); u = e.frame().get(1);
  assert.deepEqual([u[0], u[1], u[6]], [0, 0, 0], 'every intensity at 0');
  assert.equal(u[2], 255, 'the moving head keeps its position (does not swing)');
  e.setBlackout(false); assert.equal(e.frame().get(1)[0], 255);
});

test('💡 engine: fades (in, out, delay), discrete channels jump, a new fade starts where the light is', () => {
  const ft = fakeTime(), e = createEngine({ now: ft.now, timers: ft.timers });
  e.setPatch([fx('a', 'generic-dimmer', 1, 1), fx('mh', 'generic-moving', 1, 2)], P);
  e.setLayer('scene', { a: { intensity: 1 } }, { fadeIn: 2 });
  assert.equal(e.frame().get(1)[0], 0);
  ft.go(1000); assert.equal(e.frame().get(1)[0], 128, 'half way');
  ft.go(1000); assert.equal(e.frame().get(1)[0], 255);
  e.setLayer('scene', { a: { intensity: 0 } }, { fadeIn: 1, fadeOut: 4 });
  ft.go(1000); assert.equal(e.frame().get(1)[0], 191, 'down with the fade-out time (4 s)');
  e.setLayer('scene', { a: { intensity: 1 } }, { fade: 1 });
  assert.equal(e.frame().get(1)[0], 191, 'starts from where it is now, no jump');
  ft.go(1000); assert.equal(e.frame().get(1)[0], 255);
  e.setLayer('scene', { a: { intensity: 1 }, mh: { gobo: 0.5, pan: 1 } }, { fade: 2, delay: 1 });
  ft.go(500); let u = e.frame().get(1); assert.equal(u[8], 0, 'gobo waits for the delay'); assert.equal(u[1], 0);
  ft.go(600); u = e.frame().get(1); assert.equal(u[8], 128, 'gobo jumps when the fade starts'); assert.ok(u[1] > 0 && u[1] < 20, 'pan fades');
  ft.go(2000); assert.equal(e.frame().get(1)[1], 255);
  assert.equal(e.state().fading, false);
});

test('💡 engine loop: fast while fading, once a second otherwise, safe stop sends a dark frame', () => {
  const ft = fakeTime(), out = simOut(), e = createEngine({ now: ft.now, timers: ft.timers, outputs: [out], fps: 40 });
  e.setPatch([fx('a', 'generic-dimmer', 1, 1)], P);
  e.start(); const n0 = out.sent.length; assert.equal(n0, 1);
  ft.go(3000); assert.equal(out.sent.length - n0, 3, 'keep-alive once a second');
  const n1 = out.sent.length; e.setLayer('scene', { a: { intensity: 1 } }, { fade: 1 });
  ft.go(1000); assert.ok(out.sent.length - n1 >= 40, 'about 40 frames during a 1 s fade');
  assert.equal(out.sent.at(-1)[1][0], 255);
  e.stop({ dark: true }); assert.equal(out.sent.at(-1)[1][0], 0);
  const n2 = out.sent.length; ft.go(5000); assert.equal(out.sent.length, n2, 'stopped: nothing more');
});

test('💡 „Simulat”: nothing goes on the network, the last frame is kept to show on screen', () => {
  const tr = createTransport({ kind: 'sim' });
  const e = createEngine({ outputs: [tr] });
  e.setPatch([fx('a', 'generic-rgb', 3, 1)], P); e.setLayer('scene', { a: { blue: 1 } }); e.start();
  assert.equal(tr.frame(3)[2], 255); assert.equal(tr.status().ok, true);
  e.stop(); tr.close();
});
