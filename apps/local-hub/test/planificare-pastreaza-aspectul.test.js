// 🎨 A change of the program made in Planificare (a moment removed, moved, renamed) must not wipe what Proiectez put on the
// moments: the style of the text, the backgrounds of the sections, the style of single slides, layers. Found on 25 Dec 2026:
// removing ONE moment left the whole program without them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPlanOp, applyLogged, undoLogged, cleanItems, keepLook, ITEM_KEYS } from '../src/plan.js';

const look = () => ({ display: { fontSize: 7, color: '#ffffff' }, slideBgs: { 'l:Chorus': 'stea.mp4', '#2': 'iesle.jpg' }, slideStyles: { 3: { fontSize: 9 } },
  layers: [{ type: 'text', text: 'sus' }], slideLayers: { 1: [] }, slideNotes: { 0: 'încet' }, look: 'cald' });
const plan = () => ({ services: [{ id: 's1', date: '2026-12-27T08:00:00.000Z', title: 'Program', status: 'draft', assignments: {}, items: [
  { id: 'a', kind: 'song', songId: 'c1', title: 'Prima', key: 'D', minutes: 5, light: 'sc-A', ...look() },
  { id: 'b', kind: 'other', title: 'Cuvânt', minutes: 3, display: { fontSize: 5 } },
  { id: 'c', kind: 'song', songId: 'c2', title: 'A doua', key: 'E', minutes: 5, slideBgs: { 'l:Verse 1': 'cer.jpg' } },
] }], departments: [], volunteers: [] });
const items = p => p.services[0].items, by = (p, id) => items(p).find(x => x.id === id);

test('un moment scos din Planificare: celelalte își păstrează stilul, fundalurile pe secțiuni și straturile', () => {
  const p = plan(), sent = structuredClone(items(p)).filter(x => x.id !== 'b');
  assert.equal(applyPlanOp(p, { op: 'setItems', id: 's1', items: sent }), null);
  assert.deepEqual(items(p).map(x => x.id), ['a', 'c']);
  for (const [k, v] of Object.entries(look())) assert.deepEqual(by(p, 'a')[k], v, k);
  assert.deepEqual(by(p, 'c').slideBgs, { 'l:Verse 1': 'cer.jpg' });
});

test('la fel când pagina nu trimite deloc aceste câmpuri, și când trimite cu „base” (telefonul)', () => {
  const bare = x => ({ id: x.id, kind: x.kind, songId: x.songId, title: x.title, key: x.key, minutes: x.minutes });
  const p = plan();
  applyPlanOp(p, { op: 'setItems', id: 's1', items: [bare(by(p, 'c')), bare(by(p, 'a')), bare(by(p, 'b'))] });
  assert.deepEqual(items(p).map(x => x.id), ['c', 'a', 'b']);
  assert.deepEqual(by(p, 'a').display, look().display); assert.deepEqual(by(p, 'b').display, { fontSize: 5 });
  const q = plan(), base = structuredClone(items(q)), want = [base[1], base[0], base[2]];
  applyPlanOp(q, { op: 'setItems', id: 's1', base, items: want });
  assert.deepEqual(items(q).map(x => x.id), ['b', 'a', 'c']);
  assert.deepEqual(by(q, 'a').slideStyles, look().slideStyles); assert.deepEqual(by(q, 'c').slideBgs, { 'l:Verse 1': 'cer.jpg' });
});

test('pagina nu poate pune sau schimba ea aceste câmpuri: se iau doar de pe momentul de aici', () => {
  const p = plan(), sent = structuredClone(items(p));
  sent[0].display = { fontSize: 99 }; sent[1].slideBgs = { '#0': 'altceva.jpg' }; sent.push({ id: 'nou', kind: 'other', title: 'Nou', display: { fontSize: 1 }, layers: [{ type: 'text' }] });
  applyPlanOp(p, { op: 'setItems', id: 's1', items: sent });
  assert.deepEqual(by(p, 'a').display, look().display);
  assert.equal(by(p, 'b').slideBgs, undefined);
  assert.equal(by(p, 'nou').display, undefined); assert.equal(by(p, 'nou').layers, undefined);
});

test('ce hotărăște Planificare rămâne al ei: o lumină scoasă nu se întoarce', () => {
  const p = plan(), sent = structuredClone(items(p)); delete sent[0].light; sent[0].key = 'E';
  applyPlanOp(p, { op: 'setItems', id: 's1', items: sent });
  assert.equal(by(p, 'a').light, undefined); assert.equal(by(p, 'a').key, 'E');
  assert.deepEqual(by(p, 'a').display, look().display);
});

test('altă cântare pe același rând: ce era pus slide cu slide nu se mai potrivește și pleacă; stilul cântării rămâne', () => {
  const p = plan(), sent = structuredClone(items(p)); sent[0].songId = 'c9';
  applyPlanOp(p, { op: 'setItems', id: 's1', items: sent });
  const a = by(p, 'a');
  assert.deepEqual(a.display, look().display); assert.deepEqual(a.layers, look().layers);
  for (const k of ['slideBgs', 'slideStyles', 'slideLayers', 'slideNotes']) assert.equal(a[k], undefined, k);
});

test('↩ „Anulează” din istoric după ce un moment a fost scos: momentul se întoarce cu tot cu aspect', () => {
  const p = plan();
  assert.equal(applyLogged(p, { op: 'setItems', id: 's1', items: structuredClone(items(p)).filter(x => x.id !== 'a') }), null);
  assert.deepEqual(items(p).map(x => x.id), ['b', 'c']);
  assert.equal(undoLogged(p, p.log.at(-1).id, { kind: 'om', name: 'Lider' }), null);
  assert.deepEqual(items(p).map(x => x.id), ['a', 'b', 'c']);
  for (const [k, v] of Object.entries(look())) assert.deepEqual(by(p, 'a')[k], v, k);
});

test('lista câmpurilor hotărâte de Planificare e completă (altfel un câmp scos de acolo s-ar întoarce singur)', () => {
  const full = [
    { id: 'x', kind: 'song', songId: 's', title: 't', key: 'D', leader: 'l', notes: 'n', minutes: 5, act: 'Act I', tl: { gap: 2 }, light: 'a', lightOut: 'b', slideWords: { 1: { 0: { em: 1 } } },
      slideText: { 1: 'x' }, countdown: { minutes: 5 }, slideLights: { 1: 'a' }, cues: [{ team: 'Sunet', text: 'x' }], arrangement: ['Verse 1'], stages: ['A'], maxLines: 2, background: 'f.jpg', autoAdvance: 5, loop: true },
    { id: 'y', kind: 'bible', ref: { book: 1, chapter: 1, from: 1, to: 2 }, versions: ['VDC'] },
    { id: 'z', kind: 'media', slides: ['/media/a.jpg'], transitions: ['fade'], advance: [0] },
    { id: 'w', kind: 'announcement', news: 'x' },
  ];
  for (const it of cleanItems(full)) for (const k of Object.keys(it)) assert.ok(ITEM_KEYS.has(k), k);
  assert.ok(ITEM_KEYS.has('incoming'));
  assert.deepEqual(keepLook([{ id: 'q', kind: 'other' }], null, undefined, [{ id: 'q', look: 'cald' }]), [{ id: 'q', kind: 'other', look: 'cald' }]);
});
