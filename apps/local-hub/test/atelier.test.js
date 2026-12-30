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
  assert.match(plan, /narrow\.matches \? 'vechi' : e/);
  // 🌗 „Automat” follows the computer, live; day ↔ night never loads the page again (place, text and scroll stay)
  assert.match(plan, /var e = v === 'auto' \? \(dark\.matches \? 'noapte' : 'zi'\) : v;/);
  assert.match(plan, /dark\.addEventListener\('change', function \(\) \{ window\.rvLook\(\); \}\)/);
  assert.match(plan, /<option value="auto">Automat<\/option>/);
  assert.match(plan, /const was = AT\(\); rvLook\(e\.target\.value\); if \(was !== AT\(\)\) location\.reload\(\);/);
  assert.match(css, /html\.at\.at-swap \* \{[^}]*\}|html\.at\.at-swap, html\.at\.at-swap \*/);
  assert.match(plan, /<option value="zi">Zi<\/option><option value="noapte">Noapte<\/option><option value="vechi">Ca înainte<\/option>/);
  assert.match(plan, /const menuOn = \(\) => churchProfile\(P\)\.on\.includes\('meniu'\) \|\| AT\(\);/);
});

test('atelier: the rail shows the work pages only to a leader of a church that switched them on, and no names live in the code', () => {
  assert.match(plan, /const pages = feats\.includes\('pagini'\) && Array\.isArray\(P\?\.log\) \? \(Array\.isArray\(P\?\.pages\) \? P\.pages : \[\]\) : null;/);   // the log reaches leaders only (server.js)
  assert.match(pub('../src/server.js'), /if \(lead\) shared\.log = /);
  assert.match(pub('pagini.js'), /import \{ paths, icon, cover \} from '\/atelier\.js';/);   // 29 Dec 2026: a document has its own cover
  const art = pub('atelier.js');
  assert.match(art, /export const paths = /); assert.match(art, /export const icon = /); assert.match(art, /export function landscape\(\)/); assert.match(art, /export function cover\(kind = 'munti'\)/);
  assert.ok(!/Betleem|Medgidia/.test(css + art), 'no church name in the public look');
});

// 📄 the program written like a work page (only in the atelier look): the same items, the same op
test('program as a page: only in the new look; the look of before and the phone keep the row they had', () => {
  assert.match(plan, /const page = AT\(\), keep = page \? pgKeep\(\) : null;/);
  assert.match(plan, /if \(page\) \{ \$\('items'\)\.innerHTML = pgRows\(s, /);
  for (const old of ['data-f="kind"', 'data-del="1"', 'data-cue="1"', 'data-att="1"', 'data-news="1"', 'id="songQ"', 'id="addKind"', 'id="bAddItem"']) assert.ok(plan.includes(old), old + ' stays for the look of before');
  assert.match(css, /html\.at\.ui2\.og #editor > \.add \{ display: none !important; \}/);
  assert.match(plan, /\$\('pgTools'\)\.hidden = !AT\(\); if \(!AT\(\)\) return;/);
});

test('program as a page: a row with nothing written is never saved, and plain text or a song from the library makes the moment', () => {
  const draft = plan.slice(plan.indexOf('function pgDraft(s)'), plan.indexOf('function pgKinds('));
  assert.ok(draft.length > 500);
  assert.match(draft, /else if \(txt\) put\(\{ kind: 'other', title: txt, minutes: 5 \}, true\);/);             // Enter
  assert.match(draft, /if \(txt && !box\.querySelector\('\.on'\)\) put\(\{ kind: 'other', title: txt, minutes: 5 \}, false\); else if \(!txt\) shut\(\);/);   // leaving the row
  assert.match(draft, /put\(\{ kind: 'song', songId: x\.id, key: x\.key \|\| '', minutes: 5 \}, true\)/);
  assert.ok(!/title: ''/.test(plan.slice(plan.indexOf('let pg = null'), plan.indexOf('function pgTools()'))), 'no moment is made with an empty title');
  // Enter on a row only opens the row being written: nothing goes to the program until something is written
  assert.match(plan, /if \(e\.key === 'Enter'\) \{ e\.preventDefault\(\); pg = \{ s: s\.id, at: i \+ 1, q: '' \}; pgFocus = '#pgQ'; renderItems\(s\); \}/);
  assert.match(plan, /if \(pg && pg\.s !== s\.id\) pg = null;/);
});

test('program as a page: the cursor is found again by the id of the moment, never by its place', () => {
  const keep = plan.slice(plan.indexOf('function pgKeep()'), plan.indexOf('const pgHas'));
  assert.match(keep, /\.it\[data-id="\$\{id\}"\] \[data-f="\$\{a\.dataset\.f\}"\]/);
  assert.ok(!/data-i="\$\{/.test(keep), 'a place in the list moves when a row is added or taken out');
  assert.match(plan, /const same = !pgFocus && !!keep/);   // a row opened on purpose starts empty
  // Backspace takes out only an empty row that holds nothing else; a song is never taken out this way
  assert.match(plan, /e\.key === 'Backspace' && !ti\.value && it\.kind !== 'song' && it\.kind !== 'bible' && !pgHas\(it\)/);
  assert.match(plan, /const pgHas = it => it\.leader \|\| it\.cues\?\.length \|\| it\.slides\?\.length \|\| it\.news \|\| it\.act \|\| it\.incoming \|\| it\.light;/);
});

test('program as a page: everything the old row could do is still within reach', () => {
  const more = plan.slice(plan.indexOf('function pgMore('), plan.indexOf('function pgTools()'));
  for (const f of ['cueDialog(s, i)', 'attachShow(s, i)', 'newsDialog(s, i)', 'pgKinds(s, i', 'IT.move(i, -1)', 'IT.move(i, 1)', 'IT.copy(i)', 'IT.cut(i)', 'IT.paste(i)', 'IT.dup(i)', 'IT.del(i)', 'pgPart(s, i)']) assert.ok(more.includes(f), f);
  const rows = plan.slice(plan.indexOf('function pgRows('), plan.indexOf('function pgKeep()'));
  for (const f of ['data-f="title"', 'data-f="leader"', 'data-f="key"', 'data-f="minutes"', 'data-cue="1"', 'data-att="1"', 'data-f="news"', 'it.incoming', 'draggable="true"', 'data-acti=']) assert.ok(rows.includes(f), f);
  assert.match(plan, /const PG_KINDS = \[\['sermon', 'Predică', 35\], \['prayer', 'Rugăciune', 5\], \['reading', 'Citire', 5\], \['announcement', 'Anunțuri', 5\], \['media', 'Prezentare', 5\], \['other', 'Altceva', 5\]\];/);
  assert.match(plan, /Caută „\$\{esc\(txt\)\}” pe internet/);   // a song that is not in the library is still one step away
});

test('🚪 „Pagini” are ușa în meniu și înainte de prima pagină (funcția pornită, nicio pagină scrisă)', () => {
  // 29 Dec 2026 (the new shell): „Documente” opens the documents' own workspace for a leader of a church that switched the pages on,
  // whether a page was written or not; the library offers „Document nou” and „Viziunea” even over an empty list (`[]` is a list).
  assert.match(plan, /const rvPagesOn = \(\) => !!P && churchProfile\(P\)\.on\.includes\('pagini'\) && Array\.isArray\(P\.log\);/);
  assert.match(plan, /if \(k === 'doc' && rvPagesOn\(\)\) \{ location\.href = '\/pagini\.html'; return; \}/);
  assert.match(plan, /const docs = place === 'doc' && pages;/);
  assert.match(plan, /data-rv="newpage" title="Document nou"/);
});
