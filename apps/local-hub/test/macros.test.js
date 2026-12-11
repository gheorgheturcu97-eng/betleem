import { test } from 'node:test';
import assert from 'node:assert/strict';
import dgram from 'node:dgram';
import { cleanMacro, cleanAction, toCommands, oscPacket, runMacro } from '../src/macros.js';

test('⚡ a command is cleaned: unknown actions and bad addresses are dropped', () => {
  const m = cleanMacro({ name: 'Rugăciune', color: 'red', actions: [
    { do: 'look', id: 'caldă' }, { do: 'rm -rf' }, { do: 'udp', host: 'a b', port: 9 }, { do: 'wait', sec: 999 },
    { do: 'http', url: 'javascript:alert(1)' }, { do: 'clear', what: 'props' }, { do: 'osc', host: '10.0.0.5', port: 10023, address: '/ch/01/mix/on', args: '0' }] });
  assert.equal(m.color, '#5e5ce6');
  assert.deepEqual(m.actions.map(a => a.do), ['look', 'wait', 'clear', 'osc']);
  assert.equal(m.actions[1].sec, 120);
  assert.equal(cleanAction({ do: 'osc', host: 'x', port: 1, address: 'fără-slash' }), null);
});

test('⚡ actions become the commands the hub already knows', () => {
  const ctx = { setlist: [{ id: 'a' }, { id: 'b' }], props: [{ id: 'p1' }], live: { blank: true, logo: false } };
  assert.deepEqual(toCommands({ do: 'clear', what: 'all' }, ctx).map(c => c.type), ['clearAll', 'propsOff']);
  assert.deepEqual(toCommands({ do: 'go', to: 'item', item: 'b', slide: 2 }, ctx), [{ type: 'go', item: 1, slide: 2 }]);
  assert.deepEqual(toCommands({ do: 'blank', on: true }, ctx), [], 'already black: nothing to do');
  assert.deepEqual(toCommands({ do: 'logo', on: true }, ctx), [{ type: 'logo' }]);
  assert.deepEqual(toCommands({ do: 'prop', id: 'lipsă', on: true }, ctx), []);
});

test('⚡ OSC packet is padded to 4 bytes, with int / float / text arguments', () => {
  const b = oscPacket('/ch/01/mix/fader', '0.75 3 "Sala mare"');
  assert.equal(b.length % 4, 0);
  assert.ok(b.includes(Buffer.from(',fis')));
});

test('⚡ a command runs its steps in order, sends UDP, and stops two commands that call each other', async () => {
  const sock = dgram.createSocket('udp4'); const got = new Promise(r => sock.on('message', m => r(m.toString())));
  await new Promise(r => sock.bind(0, '127.0.0.1', r));
  const ran = [];
  const a = cleanMacro({ id: 'a', actions: [{ do: 'message', value: 'Bun venit' }, { do: 'udp', host: '127.0.0.1', port: sock.address().port, text: 'GO' }, { do: 'macro', id: 'b' }] });
  const b = cleanMacro({ id: 'b', actions: [{ do: 'clear', what: 'message' }, { do: 'macro', id: 'a' }] });
  const out = await runMacro(a, { run: c => { ran.push(c.type); return ''; }, macros: [a, b], context: () => ({}) });
  assert.equal(await got, 'GO');
  sock.close();
  assert.equal(ran[0], 'message');
  assert.ok(ran.length <= 10, 'the loop a → b → a stops');
  assert.ok(out.includes('udp: ok'));
});

test('⏰ a command with a time runs once, on its days only', async () => {
  const { dueMacros } = await import('../src/macros.js');
  const m = cleanMacro({ id: 'pre', at: '9:55', days: [0, 'x', 9] });
  assert.equal(m.at, '09:55'); assert.deepEqual(m.days, [0]);
  const sun = new Date(2026, 11, 6, 9, 55), mon = new Date(2026, 11, 7, 9, 55), ran = {};
  assert.equal(dueMacros([m], sun, ran).length, 1);
  assert.equal(dueMacros([m], sun, ran).length, 0, 'not twice the same day');
  assert.equal(dueMacros([m], mon, {}).length, 0, 'only on Sunday');
  assert.equal(cleanMacro({ at: '25:00' }).at, undefined);
});

test('▶ the moment’s command when it starts, the slide’s command when the slide comes on', async () => {
  const { liveTriggers } = await import('../src/macros.js');
  const it = { id: 'a', macro: 'rugaciune', slideMacros: { 2: 'lumini' } };
  assert.deepEqual(liveTriggers({ id: 'b', slide: 0 }, { id: 'a', slide: 0 }, it), ['rugaciune']);
  assert.deepEqual(liveTriggers({ id: 'a', slide: 1 }, { id: 'a', slide: 2 }, it), ['lumini']);
  assert.deepEqual(liveTriggers({ id: 'a', slide: 2 }, { id: 'a', slide: 2 }, it), [], 'nothing moved');
  assert.deepEqual(liveTriggers({ id: 'b', slide: 5 }, { id: 'a', slide: 2, pre: true }, it), ['rugaciune'], 'the empty slide before a song: only the moment');
});

test('💡 Art-Net: channels and values become one DMX packet; a command sends it by UDP', async () => {
  const { artDmx, dmxValues } = await import('../src/macros.js');
  assert.deepEqual(dmxValues('1=255, 3-4=10, 600=1, x'), [[1, 255], [3, 10], [4, 10]]);
  const b = artDmx(1, '1=255, 4=10');
  assert.equal(b.toString('latin1', 0, 7), 'Art-Net'); assert.equal(b.readUInt16LE(8), 0x5000); assert.equal(b.readUInt16LE(14), 1);
  assert.equal(b.readUInt16BE(16), 4); assert.equal(b[18], 255); assert.equal(b[21], 10);
  assert.equal(cleanAction({ do: 'artnet', host: '10.0.0.5', values: 'nimic' }), null);
});

test('⏱ a countdown can carry a light scene for its last seconds (10 Dec 2026)', async () => {
  const fs = await import('node:fs'), src = fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8');
  assert.match(src, /function countdownLight\(\)/); assert.match(src, /at: Math\.min\(120, Math\.max\(1/);
  const ctl = fs.readFileSync(new URL('../public/control.html', import.meta.url), 'utf8');
  assert.match(ctl, /id="cLight"/); assert.match(ctl, /data-min="30"/);
});

test('⏱ the countdown: several light steps, a greeting, a moment that starts it, the lights BLACKOUT in the top bar', async () => {
  const fs = await import('node:fs'), src = fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8');
  assert.match(src, /function startCountdown\(m\)/); assert.match(src, /startCountdown\(db\.setlist\[item\]\.countdown\)/);
  const { cleanItems } = await import('../src/plan.js');
  const [it] = cleanItems([{ id: 'c', kind: 'other', title: 'Începem', countdown: { at: '19:00', title: 'Bine ați venit', lights: [{ at: 10, id: 'stins' }, { at: 5, id: 'scena' }, { at: 3 }] } }]);
  assert.deepEqual(it.countdown, { at: '19:00', label: 'Începem în', title: 'Bine ați venit', lights: [{ at: 10, id: 'stins' }, { at: 5, id: 'scena' }] });
  const ctl = fs.readFileSync(new URL('../public/control.html', import.meta.url), 'utf8'), main = fs.readFileSync(new URL('../public/main.html', import.meta.url), 'utf8');
  assert.match(ctl, /id="lxProg"/); assert.match(ctl, /id="cLight2"/); assert.match(main, /#count\.final b/);
});
