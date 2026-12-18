// 🎛 MD&TRACK etapa 12: the Sală / In-ear buses, groups, one preset per sound card, the old routing kept as it sounded.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as AR from '../public/audio-routes.js';

test('🎛 grupurile după numele track-ului', () => {
  for (const k of ['__click', '__guide', 'Click', 'Guide RO', 'Cue', 'Count In']) assert.equal(AR.groupOf(k), 'cue', k);
  for (const k of ['Vocals', 'BV', 'Lead Vox', 'Cor', 'Voci']) assert.equal(AR.groupOf(k), 'voci', k);
  for (const k of ['__pad', 'Drums', 'Bass', 'Keys', 'EG 1', 'Corzi']) assert.equal(AR.groupOf(k), 'trupa', k);
});

test('🎛 placa cu 18 ieșiri: click-ul și ghidul doar în in-ear, trupa pe amândouă, sala pe 1-2', () => {
  const p = AR.defaultPreset(18);
  assert.equal(p.sala, 'main'); assert.equal(p.inear, 's3');
  assert.deepEqual(AR.routeOf(p, '__click'), { sala: false, inear: true, how: 'grup', group: 'cue', value: 'inear' });
  assert.deepEqual(AR.routeOf(p, 'guide'), { sala: false, inear: true, how: 'grup', group: 'cue', value: 'inear' });
  const d = AR.routeOf(p, 'drums'); assert.equal(d.sala, true); assert.equal(d.inear, true);
  assert.equal(AR.routeLabel(AR.routeOf(p, '__click')), '🎧');
});

test('🎛 laptopul (2 ieșiri): in-ear-ul se aude pe sală, o singură dată, deci click-ul nu tace', () => {
  const p = AR.defaultPreset(2);
  assert.equal(p.inear, null); assert.ok(AR.folded(p));
  const c = AR.routeOf(p, '__click'); assert.equal(c.sala, true); assert.equal(c.inear, false); assert.equal(c.foldedIn, true);
  const d = AR.routeOf(p, 'drums'); assert.equal(d.sala, true); assert.equal(d.inear, false, 'nu de două ori pe 1-2');
  // in-ear chosen on the same output as the hall: also folded
  assert.ok(AR.folded({ ...AR.defaultPreset(18), inear: 'main' }));
});

test('🎛 un track pus de mână bate grupul; ieșirea directă rămâne ca înainte', () => {
  const p = AR.cleanPreset({ sala: 'main', inear: 's3', groups: { trupa: 'sala' }, tracks: { Bass: 'inear', 'tobe': 'm7', ghid: 'none' } }, 18);
  assert.deepEqual(Object.keys(p.tracks).sort(), ['bass', 'ghid', 'tobe'], 'cheile cu litere mici');
  assert.equal(AR.routeOf(p, 'keys').inear, false, 'grupul Trupa: doar sală');
  assert.deepEqual([AR.routeOf(p, 'bass').sala, AR.routeOf(p, 'bass').inear, AR.routeOf(p, 'bass').how], [false, true, 'track']);
  assert.equal(AR.routeOf(p, 'tobe').direct, 'm7');
  assert.deepEqual([AR.routeOf(p, 'ghid').sala, AR.routeOf(p, 'ghid').inear], [false, false]);
  assert.equal(AR.routeLabel(AR.routeOf(p, 'tobe'), o => 'OUT ' + o.slice(1)), 'OUT 7');
});

test('🎛 rutarea de dinainte (o ieșire pe sursă) se aude la fel după migrare', () => {
  const p = AR.fromLegacy({ __click: 'm3', guide: 's5', drums: 'main' }, 'main');
  assert.ok(AR.folded(p), 'fără bus in-ear: nimic nu se mută');
  assert.equal(AR.routeOf(p, '__click').direct, 'm3');
  assert.equal(AR.routeOf(p, 'guide').direct, 's5');
  assert.deepEqual([AR.routeOf(p, 'drums').sala, AR.routeOf(p, '__pad').sala, AR.routeOf(p, '__guide').sala], [true, true, true], 'pe 1-2, ca înainte');
  assert.equal(AR.fromLegacy({}, 's3').sala, 's3', 'Master pe 3-4 rămâne pe 3-4');
});

test('🎛 presetul pe placă: numele fără id-ul USB; preset stricat → implicit', () => {
  assert.equal(AR.presetKey('Scarlett 18i20 USB (1235:8215)'), 'scarlett 18i20 usb');
  assert.equal(AR.presetKey(''), 'implicit');
  assert.deepEqual(AR.cleanPreset(null, 4), AR.defaultPreset(4));
  const p = AR.cleanPreset({ sala: 'x', inear: 'evil', inearVol: 9, groups: { cue: 'zzz', voci: 'sala' }, tracks: { a: 'm2', b: 'rm -rf' } });
  assert.deepEqual(p, { sala: 'main', inear: null, inearVol: 1.5, groups: { voci: 'sala' }, tracks: { a: 'm2' } });
});

test('🎛 avertisment: aceeași ieșire pentru in-ear și pentru altceva', () => {
  const p = { ...AR.defaultPreset(18), tracks: { click: 'm4' } };
  assert.deepEqual(AR.clashes(p, ['click', 'drums']), [{ a: 'click', b: '🎧 In-ear' }]);
  assert.deepEqual(AR.clashes(AR.defaultPreset(18), ['click']), []);
});

// the engine itself, on a fake AudioContext that records every connection
class Node {
  constructor(ctx, kind) { this.ctx = ctx; this.kind = kind; this.to = []; this.gain = { value: 1, setTargetAtTime(v) { this.value = v; }, setValueAtTime() {} }; this.context = ctx; }
  connect(n, o = 0, i = 0) { this.to.push({ n, o, i }); return n; }
  disconnect() { this.to = []; }
}
class FakeCtx {
  constructor() { this.currentTime = 0; this.destination = new Node(this, 'dest'); this.destination.maxChannelCount = 8; }
  createGain() { return new Node(this, 'gain'); } createAnalyser() { return new Node(this, 'meter'); } createChannelSplitter() { return new Node(this, 'split'); }
  createChannelMerger(n) { const m = new Node(this, 'merger'); m.n = n; return m; } createStereoPanner() { return new Node(this, 'pan'); }
}
const outsOf = (node, mt, seen = new Set()) => {           // which merger inputs (0-based outputs) a node reaches
  if (seen.has(node)) return []; seen.add(node);
  if (node === mt.merger) return [];
  return node.to.flatMap(({ n, i }) => n === mt.merger ? [i] : n === mt.master ? ['sala'] : n === mt.inearBus ? ['inear'] : outsOf(n, mt, seen));
};

test('🎛 motorul: pan-ul track-ului merge în bus-urile alese, bus-urile pe ieșirile lor', async () => {
  globalThis.AudioContext = FakeCtx;
  const { Multitrack } = await import('../public/music.js');
  const mt = new Multitrack();
  mt.setPreset({ ...AR.defaultPreset(8), tracks: { tobe: 'm7' } });
  mt.init();
  const mk = name => ({ name, pan: mt.ctx.createStereoPanner(), meter: mt.ctx.createAnalyser() });
  mt.ch = [mk('Click'), mk('Drums'), mk('Tobe')]; mt.wire();
  assert.deepEqual(outsOf(mt.ch[0].pan, mt).sort(), ['inear']);
  assert.deepEqual(outsOf(mt.ch[1].pan, mt).sort(), ['inear', 'sala']);
  assert.deepEqual(outsOf(mt.ch[2].pan, mt), [6], 'direct pe Mono 7');
  assert.deepEqual(outsOf(mt.master, mt).sort(), [0, 1], 'sala pe 1-2');
  assert.deepEqual(outsOf(mt.inearBus, mt).sort(), [2, 3], 'in-ear pe 3-4');
  assert.deepEqual(outsOf(mt.bus('click'), mt), ['inear'], 'click-ul aplicației doar în căști');
  // the laptop: folded, the in-ear bus reaches no output and nothing is sent to it
  mt.setPreset(AR.defaultPreset(2));
  assert.deepEqual(outsOf(mt.ch[0].pan, mt), ['sala']); assert.deepEqual(outsOf(mt.bus('click'), mt), ['sala']);
  assert.deepEqual(outsOf(mt.inearBus, mt), []);
  mt.setInearVol(0.4); assert.equal(mt.inearBus.gain.value, 0.4);
  delete globalThis.AudioContext;
});

test('🎧 in-ear pe o ieșire mono (linia de click spre mixer): trupa și vocile doar în sală, click-ul și ghidul doar în in-ear', () => {
  const p = { ...AR.defaultPreset(2), sala: 'm2', inear: 'm1' };            // căștile: sala pe dreapta, in-ear pe stânga
  for (const k of ['__click', '__guide', 'Click', '02 Cues', 'Guide']) { const r = AR.routeOf(p, k); assert.equal(r.sala, false, k); assert.equal(r.inear, true, k); }
  for (const k of ['__pad', 'Drums', 'BBSO - Glorie Lui', 'Vocals']) { const r = AR.routeOf(p, k); assert.equal(r.sala, true, k); assert.equal(r.inear, false, k); }
  // ales de mână: grupul și track-ul câștigă
  assert.equal(AR.routeOf({ ...p, groups: { trupa: 'sala+inear' } }, 'Drums').inear, true);
  assert.equal(AR.routeOf({ ...p, tracks: { bass: 'sala+inear' } }, 'Bass').inear, true);
  // in-ear pe o pereche stereo (căștile trupei): trupa rămâne și în in-ear, ca înainte
  assert.equal(AR.routeOf({ ...AR.defaultPreset(18) }, 'Drums').inear, true);
});
