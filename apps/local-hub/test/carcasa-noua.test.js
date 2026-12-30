// 🧭 The shell of 29 Dec 2026 (the owner's „premium Light Mode” brief): one set of colours and fonts, the original logo, the
// global header, eight places that hold every entry of before, documents by folder, the „Viziunea” document from real data.
// Static checks on the files the pages load; what the shell DOES is pressed in a browser on a trial copy (docs/SCHIMBARI.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const pub = f => fs.readFileSync(path.join(PUB, f), 'utf8');
const css = pub('rv.css'), shell = pub('rv-shell.js'), plan = pub('planning.html'), pg = pub('pagini.js'), pgHtml = pub('pagini.html');

test('design system: the approved colours, day and night, in one place', () => {
  const cut = css.indexOf('html.at:not(.light), [data-theme="dark"] {'), light = css.slice(css.indexOf(':root {'), cut);
  for (const [k, v] of Object.entries({ bg: '#F5F5F8', surface: '#FFFFFF', text: '#202034', accent: '#6955CE', 'accent-soft': '#EAE6FC', border: '#E3E3EB', success: '#27865D', danger: '#C54C54' }))
    assert.match(light, new RegExp('--rv-' + k + ':\\s*' + v + ';', 'i'), k + ' (day)');
  const dark = css.slice(cut, css.indexOf('}', cut));
  for (const [k, v] of Object.entries({ bg: '#111218', surface: '#191B23', text: '#F1F0F6', accent: '#B1A2F5', border: '#30323D' }))
    assert.match(dark, new RegExp('--rv-' + k + ':\\s*' + v + ';', 'i'), k + ' (night)');
  assert.match(css, /html\.at:not\(\.light\), \[data-theme="dark"\]/, 'night follows the look chosen in Planificare');
  // the look of Planificare takes its palette from here: no second set of colours
  const at = pub('atelier.css');
  for (const v of ['--og-bg: var(--rv-surface)', '--og-acc: var(--rv-accent)', '--og-fg: var(--rv-text)', '--og-font: var(--rv-font-ui)', '--at-serif: var(--rv-font-editorial)']) assert.ok(at.includes(v), v);
  assert.match(plan, /<link rel="stylesheet" href="\/rv\.css">\n<link rel="stylesheet" href="\/atelier\.css">/, 'rv.css is read before the look that uses it');
});

test('fonts: Inter and Instrument Serif are local files with their licence, nothing is fetched from the internet', () => {
  const f = pub('fonts/instrument-serif.css');
  const urls = [...f.matchAll(/url\(([^)]+)\)/g)].map(m => m[1].replace(/['"]/g, ''));
  assert.equal(urls.length, 4); for (const u of urls) { assert.ok(u.startsWith('/fonts/'), u); assert.ok(fs.statSync(path.join(PUB, u)).size > 5000, u + ' is there'); }
  assert.match(f, /U\+0100-02BA/, 'the Latin Extended range (ă, ș, ț) has its own file');
  assert.match(fs.readFileSync(path.join(PUB, 'fonts/InstrumentSerif-LICENSE.txt'), 'utf8'), /SIL Open Font License/);
  for (const page of [plan, pgHtml, css]) assert.ok(!/fonts\.googleapis|fonts\.gstatic|https?:\/\/[^"')\s]+\.woff2/.test(page), 'no font from the internet');
  assert.match(css, /--rv-font-ui:\s*"Inter"/); assert.match(css, /--rv-font-editorial:\s*"Instrument Serif"/);
});

test('logo: the original REVERB wordmark, untouched; no drawn substitute next to it', () => {
  assert.match(css, /\.rv-logo \{[^}]*mask: url\(\/wordmark\.svg\)/);
  assert.ok(fs.statSync(path.join(PUB, 'wordmark.svg')).size > 500);
  assert.match(shell, /<a class="rv-logo" href="\/planning\.html" aria-label="Reverb"/);
  assert.ok(!/at-brand/.test(plan.slice(plan.indexOf('function dnavDraw'), plan.indexOf('function dnavGo'))), 'the rail no longer writes „reverb” with another font');
  assert.ok(!/icon\('brand'\)/.test(pg), 'nor do the documents');
});

test('eight places hold every entry of before: nothing lost, nothing twice', () => {
  const nav = shell.slice(shell.indexOf('export const NAV = ['), shell.indexOf('];', shell.indexOf('export const NAV = [')));
  const places = [...nav.matchAll(/\{ k: '(\w+)', n: '([^']+)', ic: '\w+', dn: \[([^\]]+)\]/g)].map(m => ({ k: m[1], n: m[2], dn: m[3].split(',').map(x => x.trim().replace(/'/g, '')) }));
  assert.deepEqual(places.map(p => p.n), ['Acasă', 'Documente', 'Calendar', 'Servicii', 'Comunitate', 'Evenimente', 'Cântări', 'Analiză']);
  const dnav = plan.slice(plan.indexOf('const DNAV = ['), plan.indexOf('const AT_IC'));
  const old = dnav.split(/\{ k: '/).slice(1).flatMap(g => { const k = g.slice(0, g.indexOf("'")), subs = g.includes('subs: [') ? [...g.slice(g.indexOf('subs: [')).matchAll(/\['(\w+)', '/g)].map(m => k + ':' + m[1]) : [k]; return subs; });
  assert.equal(old.length, 18, 'the sixteen entries of before, „Ordinea de zi” (29 Dec 2026) and the home document (30 Dec 2026), both in Acasă: ' + old.join(' '));
  assert.deepEqual(places[0].dn.slice(0, 2), ['casa', 'ord'], 'Acasă starts with the home document, then the agenda (each shown only where it is switched on)');
  const held = places.flatMap(p => p.dn);
  assert.deepEqual([...held].sort(), [...old].sort());
  assert.equal(new Set(held).size, held.length);
});

test('the header presses what existed: no command changed its way, and the church is changed with the same question', () => {
  for (const s of ["$('toLive').click()", "$('toMusicP').click()", "$('aiOpen').click()", "$('bGuide').click()", "$('bPco').click()", "$('tEdit').click()", 'search: () => atFind()'])
    assert.ok(plan.includes(s), s);
  for (const id of ['id="toLive"', 'id="toMusicP"', 'id="aiOpen"', 'id="bGuide"', 'id="bPco"', 'id="lookSel"', 'id="views"']) assert.ok(plan.includes(id), id + ' stays in the page');
  assert.match(plan, /const nav = \$\('dnav'\), H = document\.documentElement, shell = H\.classList\.contains\('on-meniu'\) && AT\(\) && !matchMedia\('\(max-width: 900px\)'\)\.matches;/, 'only in the chosen look, wide, menu on');
  assert.match(plan, /if \(e\.type === 'church'\) rvChurchAnswer\(e, hub\);/);
  assert.match(shell, /type: 'switchChurch'/); assert.match(shell, /sure: true/, 'a program on screen asks a second time');
  assert.match(shell, /FĂRĂ LEGĂTURĂ.*LIVE.*PREGĂTIRE/s, 'the state shown is the real one');
  assert.match(css, /html\.no-md \[data-mod~=md\], html\.no-lumini \[data-mod~=lumini\], html\.no-lideri \[data-mod~=lideri\], html\.no-asistent \[data-mod~=asistent\]/, 'a module the church does not use has no button');
});

test('documents: the editor of before in the new shell; the vision comes from the church, not from a sample', () => {
  assert.match(pgHtml, /<link rel="stylesheet" href="\/rv\.css">\n<link rel="stylesheet" href="\/pagini\.css">/);
  assert.match(pgHtml, /document\.documentElement\.dataset\.theme = /, 'day and night, as chosen in Planificare');
  assert.match(pg, /const pr = churchProfile\(P\), R = roadOf\(M, ST\(\)\)/);
  assert.match(pg, /const \{ tools, \.\.\.rest \} = pr;/, 'the analysis tools are never sent from here, so the server keeps its own');
  assert.match(pg, /send\(\{ op: 'saveProfile', profile: \{ \.\.\.rest, \[k\]: t \} \}\)/, 'vision and mission are saved with the op of before, the rest of the profile as it was');
  for (const sample of ['Câștigare', 'Consolidare', 'Echipare', 'Trimitere', 'Viziunea 2027', 'Plan strategic']) assert.ok(!(pg + shell + pgHtml).includes(sample), sample + ' is not in the code');
  assert.match(pg, /const COVERS = \['munti', 'zori', 'none'\];/, 'the picture belongs to the document and can be taken off');
  assert.match(pg, /let sync = null, folds = \{\}, inspOn = false;/, 'the side panel is closed until asked for');
  for (const a of ['format:bold', 'format:italic', "['head', 'Titlu']", "'task', 'event', 'goal', 'idea', 'feedback'", "btn('print'", "data-act=\"' + a", 'undoLast']) assert.ok(pg.includes(a) || a.startsWith('data-act'), a);
  const hex = pub('pagini.css').match(/#[0-9a-f]{6}\b/gi) || [];
  assert.ok(hex.length < 60, 'the documents take their colours from the tokens (' + hex.length + ' fixed colours left, the cover drawing)');
});

test('no emoji in the shell, and no personal or church name', () => {
  for (const [n, t] of [['rv-shell.js', shell], ['rv.css', css]]) {
    assert.ok(!/\p{Extended_Pictographic}/u.test(t.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '')), n + ' draws no emoji');
    assert.ok(!/Betleem|Medgidia|Râul Vieții/.test(t), n + ' names no church');
  }
});

// ✍ writing the mission in the „Viziunea” document sends the profile the way pagini.js builds it (churchProfile without `tools`).
// Run on the real save rule: only that one text changes. Sent WITH the tools as the page reads them, own criteria would be lost.
test('the vision document: writing the mission keeps every other setting of „Cum lucrăm noi”', async () => {
  const { applyPlanOp, churchProfile } = await import('../src/plan.js');
  const plan = { services: [], volunteers: [], goals: [], tasks: [] };
  const first = { vision: 'V', mission: 'M', values: ['a', 'b'], style: 'echipa', roles: { coordinator: 'Păstor', leader: 'Lider', member: 'Slujitor' }, stages: ['P1', 'P2'], modules: { sarcini: false }, on: ['meniu', 'pagini'], groupWord: 'Celulă',
    tools: Object.fromEntries(Object.entries(churchProfile({}).tools).map(([k, x]) => [k, { on: x.on, parts: x.parts.map(([id, name, sub]) => ({ id, name: name + '!', sub })) }])) };
  assert.equal(applyPlanOp(plan, { op: 'saveProfile', profile: first }), null);
  const before = JSON.stringify(plan.profile), { tools, ...rest } = churchProfile(plan);
  assert.ok(tools, 'the page does read the tools; it just does not send them');
  assert.equal(applyPlanOp(plan, { op: 'saveProfile', profile: JSON.parse(JSON.stringify({ ...rest, mission: 'M2' })) }), null);
  assert.equal(plan.profile.mission, 'M2');
  assert.equal(JSON.stringify({ ...plan.profile, mission: 'M' }), before, 'nothing else moved');
});
