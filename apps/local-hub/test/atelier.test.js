// 🎨 The look of Planificare chosen by the owner (22 Dec 2026): atelier.css + the rail of the prototype. Only drawing:
// these checks keep it from leaking into the look of before, into the other modules, or onto a phone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const pub = f => readFileSync(fileURLToPath(new URL('../public/' + f, import.meta.url)), 'utf8');
const css = pub('atelier.css'), plan = pub('planning.html');

test('atelier: every rule sits under html.at, so without the class the page is the one of before', () => {
  const body = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const heads = [];
  let depth = 0, cur = '';
  for (const ch of body) {
    if (ch === '{') { if (depth === 0 || /^\s*@/.test(cur) === false && depth === 1 && cur.trim()) heads.push(cur.trim()); depth++; cur = ''; }
    else if (ch === '}') { depth--; cur = ''; }
    else cur += ch;
  }
  const free = heads.filter(h => !h.startsWith('@')).flatMap(h => h.split(/,(?![^(]*\))/).map(s => s.trim())).filter(s => !s.startsWith('html.at'));
  // the only ones allowed outside: the new elements stay hidden, and the look picker stays compact in the look of before
  assert.deepEqual([...new Set(free)].sort(), ['#lookSel', '.at-crumb', '.at-find[hidden]', '.at-land', '.at-tag', '.at-title'].sort());
});

test('atelier: day and night define the same colours', () => {
  const vars = sel => { const m = css.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}')); assert.ok(m, sel); return [...m[1].matchAll(/(--[\w-]+)\s*:/g)].map(x => x[1]).sort(); };
  assert.deepEqual(vars('html.at.light'), vars('html.at:not(.light)'));
  assert.ok(vars('html.at.light').includes('--og-acc') && vars('html.at.light').includes('--at-rail'));
});

test('atelier: only Planificare loads it, last; the choice is kept per computer and a phone keeps the look of before', () => {
  const links = [...plan.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1]);
  assert.equal(links.at(-1), '/atelier.css');
  for (const f of ['control.html', 'index.html', 'stage.html']) { let t = ''; try { t = pub(f); } catch { continue; } assert.ok(!t.includes('atelier.css'), f + ' must not load the look of Planificare'); }
  assert.match(plan, /localStorage\.setItem\('rv\.plan\.look', v\)/);
  assert.match(plan, /narrow\.matches \? 'vechi' : v/);
  assert.match(plan, /<option value="zi">Zi<\/option><option value="noapte">Noapte<\/option><option value="vechi">Ca înainte<\/option>/);
  assert.match(plan, /const menuOn = \(\) => churchProfile\(P\)\.on\.includes\('meniu'\) \|\| AT\(\);/);
});

test('atelier: the rail shows the work pages only to a leader of a church that switched them on, and no names live in the code', () => {
  assert.match(plan, /const pages = Array\.isArray\(P\?\.pages\) && feats\.includes\('pagini'\) \? P\.pages : null;/);
  assert.match(pub('pagini.js'), /import \{ paths, icon, landscape \} from '\/atelier\.js';/);
  const art = pub('atelier.js');
  assert.match(art, /export const paths = /); assert.match(art, /export const icon = /); assert.match(art, /export function landscape\(\)/);
  assert.ok(!/Betleem|Medgidia/.test(css + art), 'no church name in the public look');
});
