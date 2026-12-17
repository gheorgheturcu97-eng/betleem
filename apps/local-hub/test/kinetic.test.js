import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plan, PRESETS, BY_SECTION, LEVELS } from '../public/kinetic.js';

const LINES = ['Lumina luminează în întuneric,', 'și întunericul n-a biruit-o.'];

test('🎬 plan: lines, words or letters come one after another; the whole slide is readable in time', () => {
  const a = plan(LINES, 'CINEMATIC_MINIMAL');
  assert.equal(a.unit, 'line'); assert.deepEqual(a.units.map(u => u.delay), [0, 240]); assert.equal(a.span, 240 + 950);
  const w = plan(LINES, 'GOLDEN_LIGHT');
  assert.equal(w.unit, 'word'); assert.equal(w.units.length, 8); assert.deepEqual(w.units.slice(0, 3).map(u => [u.line, u.word, u.delay]), [[0, 0, 0], [0, 1, 100], [0, 2, 200]]);
  assert.deepEqual(w.units[4], { line: 1, word: 0, text: 'și', delay: 400 });
  const long = plan(Array(6).fill('unu doi trei patru cinci șase șapte opt'), 'GOLDEN_LIGHT');           // 48 words: squeezed into the limit
  assert.ok(long.span <= 2600, 'never longer than the limit'); assert.ok(long.gap < 100);
  const l = plan(LINES, 'TYPEWRITER_ELEGANT'); assert.equal(l.unit, 'letter'); assert.equal(l.units[0].text, 'L'); assert.equal(l.units.at(-1).text, '.');
  assert.equal(plan(Array(5).fill('o propoziție destul de lungă pentru un slide'), 'TYPEWRITER_ELEGANT').unit, 'word', 'a long slide is not typed letter by letter');
  assert.equal(plan(LINES, 'NU_EXISTA').preset, 'CINEMATIC_MINIMAL'); assert.deepEqual(plan([], 'GOLDEN_LIGHT').units, []);
});
test('🎬 plan with music: words on half beats, lines every two beats; with the slide\'s length, at most 60 % of it; nothing finer is invented', () => {
  const beat = 60000 / 120;                                                    // 120 BPM
  assert.equal(plan(LINES, 'GOLDEN_LIGHT', { beat }).gap, 250); assert.equal(plan(LINES, 'CINEMATIC_MINIMAL', { beat }).gap, 1000);
  assert.ok(plan(LINES, 'GOLDEN_LIGHT', { beat }).dur <= 750);
  const short = plan(LINES, 'GOLDEN_LIGHT', { beat, total: 2000 }); assert.ok(short.span <= 1200, 'the slide stays 2 s: the words are in by 1.2 s');
  assert.equal(plan(LINES, 'GOLDEN_LIGHT', { total: 20000 }).gap, 100, 'a long slide does not slow the words down');
});
test('🎬 key words of the program („Lumina”) are found without diacritics, capitals or punctuation', () => {
  const p = plan(LINES, 'WORD_EMPHASIS', { keywords: ['lumina', 'Întuneric'] });
  assert.deepEqual(p.keys.map(k => [k.text, k.line, k.word, k.at]), [['Lumina', 0, 0, 620], ['întuneric,', 0, 3, 390 + 620]], 'gold starts when the word has arrived');
  const l = plan(LINES, 'CINEMATIC_MINIMAL', { keywords: ['lumina', 'biruit-o'] });                        // whole lines come in: the same words are stressed, after their line
  assert.deepEqual(l.keys.map(k => [k.text, k.at]), [['Lumina', 665], ['biruit-o.', 240 + 665]]);
  assert.deepEqual(plan(LINES, 'TYPEWRITER_ELEGANT', { keywords: ['lumina'] }).keys.map(k => k.at), [5 * 36 + 340], 'letter by letter: after its last letter');
  assert.deepEqual(plan(LINES, 'GOLDEN_LIGHT').keys, []);
});
test('🎬 one language: every preset is made of the same few moves; every kind of section has a preset', () => {
  const moves = new Set(['fade', 'focus', 'scale', 'mask', 'weight', 'glow', 'sweep', 'pulse']);
  for (const [k, p] of Object.entries(PRESETS)) { assert.ok(p.label && ['line', 'word', 'letter'].includes(p.unit), k); assert.ok(p.fx.every(f => moves.has(f)), k); assert.ok(p.dur <= 1500 && (p.rise || 0) <= 0.2, k + ': nothing abrupt, nothing far'); }
  assert.equal(Object.keys(PRESETS).length, 8);
  for (const kind of ['verse', 'chorus', 'prechorus', 'bridge', 'outro', 'tag', '']) assert.ok(PRESETS[BY_SECTION[kind]], kind);
  assert.equal(BY_SECTION.intro, ''); assert.deepEqual(Object.keys(LEVELS), ['discret', 'normal', 'amplu', 'video']);
});
test('✨ concert styles: six looks for Tranziție, Romanian letters made right', async () => {
  const { STYLES, KIN, ro } = await import('../public/kinetic.js');
  assert.deepEqual(Object.keys(STYLES), ['clasic', 'puls', 'cinema', 'ecou', 'lumina', 'crep', 'hartie', 'editorial', 'colaj', 'catedrala', 'gratie', 'revista', 'caligrafie', 'neon', 'marker', 'vitraliu']);
  assert.deepEqual(KIN.map(k => k[0]), ['kin:clasic', 'kin:puls', 'kin:cinema', 'kin:ecou', 'kin:lumina', 'kin:crep', 'kin:hartie', 'kin:editorial', 'kin:colaj', 'kin:catedrala', 'kin:gratie', 'kin:revista', 'kin:caligrafie', 'kin:neon', 'kin:marker', 'kin:vitraliu']);
  assert.equal(KIN[6][1], '✨ Hârtie');
  assert.equal(KIN[5][1], '✨ Crep');
  assert.equal(ro('Ţara îşi înalţă ŞI'), 'Țara își înalță ȘI', 'ş ţ with a cedilla become ș ț with a comma');
});
test('✨ concert styles: *marks* close before punctuation, open after a quote', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../public/kinetic.js', import.meta.url), 'utf8');
  const open = new RegExp(src.match(/if \(\/(\^\[„"“\(\]\*\\\*)\/\.test\(w\)\)/)[1]), close = /\*[.,!?;:…"”)]*$/;
  assert.ok(open.test('„*Lumina')); assert.ok(close.test('ce*,')); assert.ok(close.test('Lumina*')); assert.ok(!close.test('Lumina'));
});

test('📖 „Din mijloc” and „Rând cu rând, lin” keep the reading order: whole lines, one after the other (10 Dec 2026)', async () => {
  const fs = await import('node:fs'), k = fs.readFileSync(new URL('../public/kinetic.js', import.meta.url), 'utf8');
  assert.match(k, /else if \(entry === 'centru' \|\| entry === 'margini'\)/);
  assert.match(k, /lines\.forEach\(\(ln, k\) => A\(ln, entry === 'centru'/);
  const m = fs.readFileSync(new URL('../public/main.html', import.meta.url), 'utf8');
  assert.match(m, /#kin\.halo \.kin/); assert.match(m, /classList\.toggle\('halo', !!d\.halo && !d\.velvet\)/);
});

test('✏️ the words of a slide: colour, size, effect and stressed, kept by the hub and the planner (10 Dec 2026)', async () => {
  const fs = await import('node:fs'), k = fs.readFileSync(new URL('../public/kinetic.js', import.meta.url), 'utf8');
  assert.match(k, /export function dress\(s, i, style, o = \{\}\)/); assert.match(k, /dress\(s, n, style, o\)/);
  const src = fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8');
  assert.match(src, /case 'slideWords':/); assert.match(src, /\['glow', 'line', 'stroke'\]\.includes\(v\.fx\)/);
  const { cleanItems } = await import('../src/plan.js');
  assert.deepEqual(cleanItems([{ id: 'w', kind: 'other', title: 'x', slideWords: { 2: { 0: { em: 1, c: '#e5484d' } }, bad: {} } }])[0].slideWords, { 2: { 0: { em: 1, c: '#e5484d' } } });
  const ctl = fs.readFileSync(new URL('../public/control.html', import.meta.url), 'utf8');
  assert.match(ctl, /id="kwPanel"/); assert.match(ctl, /type: 'slideWords', item: sel, slide: i/);
});

test('🎨 every ✨ style says what it writes with, and the operator\'s look keeps only what was set', async () => {
  const { STYLES, STYLE_INFO, lookOf, LOOK_KEYS } = await import('../public/kinetic.js');
  for (const s of Object.keys(STYLES)) { const I = STYLE_INFO[s]; assert.ok(I && I.font && I.weight && I.em && I.sm, s); }
  assert.equal(STYLE_INFO.clasic.font, 'Raleway'); assert.match(STYLE_INFO.clasic.sm, /Playfair/); assert.equal(STYLE_INFO.crep.font, 'Bebas Neue');
  assert.deepEqual(lookOf({ kFont: 'Lora', kWeight: null, kSpacing: 0, bigOff: true, font: 'Montserrat' }), { kFont: 'Lora', kSpacing: 0, bigOff: true });
  assert.ok(LOOK_KEYS.includes('smFont') && LOOK_KEYS.includes('rulesOff'));
});
