// 📱 The phone shell of 29 Dec 2026 (the owner's „REVERB MOBILE” brief): five menus in one bottom bar, one header with the
// original logo and the church, day and night colours from one file, local fonts, every row with a real function behind it.
// Pure functions are pressed here; what the screens DO is pressed in a browser on made-up data (docs/SCHIMBARI.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as SH from '../../web/core/shell.js';
import { placesOf } from '../../web/core/plan.js';

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'web');
const web = f => fs.readFileSync(path.join(WEB, f), 'utf8');
const html = web('index.html'), css = web('rv.css');
const D = n => { const d = new Date(2026, 11, 29, 10); d.setDate(d.getDate() + n); return d.toISOString(); };
const NOW = new Date(2026, 11, 29, 12);

test('five menus, in the owner\'s order, one bar; the old three-zone bar is gone', () => {
  assert.deepEqual(SH.MOBILE_TABS.map(t => t.label), ['Planificare', 'Proiecție', 'Lumini', 'MD & Track', 'Mai mult']);
  assert.deepEqual(SH.MOBILE_TABS.map(t => t.view), ['vProg', 'vProj', 'vLum', 'vMd', 'vMore']);
  assert.equal((html.match(/class="tabs rv-bottom-nav"/g) || []).length, 1, 'one bottom bar');
  assert.equal((html.match(/class="rv-tab( on)?"/g) || []).length, 5, 'five tabs in it');
  assert.equal((html.match(/id="gChurch"/g) || []).length, 1, 'one church selector');
  assert.equal((html.match(/<header class="rv-header"/g) || []).length, 1, 'one header');
  for (const t of SH.MOBILE_TABS) assert.match(html, new RegExp(`<div id="${t.view}"`), 'the menu has its screen: ' + t.view);
});

test('the original logo, local fonts, nothing from the internet at start', () => {
  assert.match(css, /\.rv-original-logo\s*\{[^}]*wordmark\.svg/, 'the wordmark file, not text in another font');
  assert.ok(fs.existsSync(path.join(WEB, 'wordmark.svg')));
  assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
  for (const f of ['inter.css', 'instrument-serif.css', 'Inter-LICENSE.txt', 'InstrumentSerif-LICENSE.txt']) assert.ok(fs.existsSync(path.join(WEB, 'fonts', f)), f);
  for (const f of ['inter.css', 'instrument-serif.css']) { const c = web('fonts/' + f); assert.doesNotMatch(c, /https?:/); for (const m of c.matchAll(/url\(([^)]+)\)/g)) assert.ok(fs.existsSync(path.join(WEB, 'fonts', m[1].replace(/["']/g, ''))), 'the font file is there: ' + m[1]); }
  assert.match(web('sw.js'), /webmanifest\|woff2/, 'the fonts are kept for a hall with no signal');
});

test('day and night: the colours of the brief, one source, and the page follows the choice', () => {
  const light = css.slice(css.indexOf(':root'), css.indexOf('[data-theme="dark"] {')), dark = css.slice(css.indexOf('[data-theme="dark"] {'));
  for (const [k, v] of [['--rv-bg', '#F6F5FB'], ['--rv-surface', '#FDFCFF'], ['--rv-text', '#19172E'], ['--rv-accent', '#6441C5'], ['--rv-border', '#E3E0EB']]) assert.match(light, new RegExp(k + ':\\s*' + v, 'i'), 'day ' + k);
  for (const [k, v] of [['--rv-bg', '#111219'], ['--rv-surface', '#1C1D27'], ['--rv-text', '#F4F2FA'], ['--rv-accent', '#B39AFA']]) assert.match(dark, new RegExp(k + ':\\s*' + v, 'i'), 'night ' + k);
  assert.match(html, /--bg:var\(--rv-bg\)/, 'the old names only point to the new file');
  assert.match(html, /window\.rvTheme = function/); assert.match(html, /data-theme-v="light"/); assert.match(html, /data-theme-v="dark"/); assert.match(html, /data-theme-v="auto"/);
  assert.doesNotMatch(html.slice(html.indexOf('<style>'), html.indexOf('</style>')), /backdrop-filter:\s*blur/, 'matte surfaces');
});

test('no emoji in the interface; no „CERUL”; no big „Planificare” title above the vision', () => {
  const noCom = html.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}(,])\/\/[^\n]*/gm, '$1');
  const emoji = [...noCom.matchAll(/[\u{1F000}-\u{1FAFF}⛪⚙⚠☀]\uFE0F?/gu)].map(m => m[0]).filter(e => e !== '📣');   // 📣 only inside a pattern that reads pasted text
  assert.deepEqual(emoji, []);
  for (const f of ['rv.css', 'core/shell.js']) assert.doesNotMatch(web(f).replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ''), /[\u{1F000}-\u{1FAFF}⛪⚙⚠☀]/u, f);
  assert.doesNotMatch(noCom, /CERUL/);
  const home = html.slice(html.indexOf('class="welcome rv-church-vision"'), html.indexOf('id="rvNext"'));
  assert.doesNotMatch(home, /<h1[^>]*>\s*Planificare/); assert.match(home, /VIZIUNEA BISERICII|rv-vision-label/);
  assert.match(html, /churchProfile\(doc\)\.vision/, 'the vision comes from the church\'s own profile');
  assert.doesNotMatch(html, /id="rvWeek"/, 'the week strip lives in Calendar, not on the home screen (the owner, 29 Dec)');
});

test('a row appears only for the person who has something real behind it', () => {
  const ids = (list, who) => list.filter(x => SH.allowed(x, who)).map(x => x.id);
  const member = { lead: false, coord: false, has: {} }, lead = { lead: true, coord: false, has: { groups: true, meetings: true } }, coord = { lead: true, coord: true, has: {} };
  assert.deepEqual(ids(SH.PLANNING_SHORTCUTS, member), ['calendar', 'team', 'availability', 'services']);
  assert.deepEqual(ids(SH.PLANNING_SHORTCUTS, lead), ['calendar', 'documents', 'team', 'availability', 'objectives', 'services']);
  const more = who => SH.MORE_GROUPS.flatMap(g => ids(g.items, who));
  assert.deepEqual(more(member), ['settings', 'calendar-sync', 'profile', 'help']);
  assert.ok(more(lead).includes('groups') && more(lead).includes('meetings') && !more(lead).includes('people'));
  assert.ok(more(coord).includes('people') && more(coord).includes('devices') && !more(coord).includes('groups'), 'no groups yet: no row for them');
  for (const g of SH.MORE_GROUPS) for (const it of g.items) assert.ok(it.label && it.icon, 'every row has its words and its icon');
  const icons = web('icons.css');
  for (const it of [...SH.MOBILE_TABS, ...SH.PLANNING_SHORTCUTS, ...SH.MORE_GROUPS.flatMap(g => g.items)]) assert.ok(icons.includes(`[data-ic="${it.icon}"]`), 'the icon exists: ' + it.icon);
  assert.equal(web('icons.css'), fs.readFileSync(path.join(WEB, '..', 'local-hub', 'public', 'icons.css'), 'utf8'), 'the two icon files stay the same');
});

test('links: the new ones, the old ones, and a wrong one lands on Planificare', () => {
  assert.deepEqual(SH.routeOf('?go=planning/calendar'), { view: 'vProg', page: 'calendar' });
  assert.deepEqual(SH.routeOf('?go=more/settings'), { view: 'vMore', page: 'settings' });
  assert.equal(SH.routeOf('?tab=vMd').view, 'vMd'); assert.equal(SH.routeOf('?tab=vProj').view, 'vProj');
  assert.deepEqual(SH.routeOf('?go=altceva/nu-exista'), { view: 'vProg', page: 'home' });
  assert.deepEqual(SH.routeOf(''), { view: 'vProg', page: 'home' });
  assert.match(html, /addEventListener\('popstate'/, 'the phone\'s „back” walks the pages');
});

test('the week starts on Monday and today is the phone\'s own date', () => {
  const w = SH.getWeekDays(new Date(2026, 11, 29));
  assert.equal(w.length, 7); assert.equal(w[0].iso, '2026-12-28'); assert.equal(w[6].iso, '2027-01-03'); assert.equal(w[0].dayLabel.toLowerCase(), 'lun');
  const m = SH.getMonthDays(new Date(2026, 11, 29));
  assert.equal(m.length % 7, 0); assert.equal(m[0].iso, '2026-11-30'); assert.ok(m.some(d => d.iso === '2026-12-31' && !d.out) && m.some(d => d.out));
  assert.equal(SH.isoDay(new Date(2026, 11, 29, 23, 30)), '2026-12-29', 'the local day, not the day in London');
});

const PLAN = () => ({
  departments: [{ id: 'd1', name: 'Închinare', positions: [{ id: 'pv', name: 'Vocal', needed: 2 }, { id: 'pc', name: 'Chitară', needed: 1 }] }, { id: 'd2', name: 'Tehnic', positions: [{ id: 'ps', name: 'Sunet', needed: 1 }] }],
  volunteers: [{ id: 'p1', name: 'Ana Pop', positions: ['pv'] }, { id: 'p2', name: 'Bogdan Ilie', positions: ['pc'] }, { id: 'p3', name: 'Cristi Radu', positions: ['ps'] }],
  services: [{ id: 's1', date: D(1), title: 'Serviciu', status: 'published', items: [], assignments: { 'pv#0': { volunteer: 'p1', status: 'confirmed' }, 'pc#0': { volunteer: 'p2', status: 'pending' }, 'ps#0': { volunteer: 'p3', status: 'declined' } } }],
  tasks: [{ id: 't1', text: 'Corzi noi', who: 'p2', due: '2026-12-27', done: false }, { id: 't2', text: 'Lista de cântări', who: 'p1', due: '2026-12-31', done: false },
    { id: 't3', text: 'Cabluri', who: 'p3', due: '', done: true, doneAt: D(-2) }, { id: 't4', text: 'Veche', who: 'p1', due: '', done: true, doneAt: D(-40) }, { id: 't5', text: 'A nimănui', who: '', done: false }],
});

test('the team\'s numbers: a free place is not an invitation still waiting', () => {
  const p = PLAN(), s = p.services[0], st = SH.teamStatus(placesOf(p, s), s);
  assert.equal(st.total, 4); assert.equal(st.confirmed, 1); assert.equal(st.pending, 1);
  assert.equal(st.vacant, 2, 'the second Vocal (nobody) and Sunet (he said no): both must be filled');
  assert.equal(st.confirmed + st.pending + st.vacant, st.total); assert.equal(st.completion, 25);
  assert.deepEqual(SH.teamStatus([], null), { total: 0, confirmed: 0, vacant: 0, pending: 0, completion: 0 }, 'no service: zeros, no made-up numbers');
});

test('tasks given to people: each sees their own; the leader sees who ticked and when', () => {
  const p = PLAN();
  assert.deepEqual(SH.myTasks(p, 'p2', NOW), [{ id: 't1', text: 'Corzi noi', due: '2026-12-27', late: true }]);
  assert.deepEqual(SH.myTasks(p, 'p1', NOW).map(t => [t.id, t.late]), [['t2', false]], 'a ticked one leaves the list');
  assert.deepEqual(SH.myTasks(p, '', NOW), []);
  const all = SH.teamTasks(p, null, NOW);
  assert.deepEqual(all.open.map(t => t.id), ['t1', 't2'], 'the earliest term first; a task with no person is not a team task');
  assert.deepEqual(all.done.map(t => t.id), ['t3'], 'ticked in the last two weeks'); assert.ok(all.done[0].doneAt);
  const mine = SH.teamTasks(p, ['d1'], NOW);
  assert.deepEqual([...mine.open, ...mine.done].map(t => t.id), ['t1', 't2'], 'a department leader sees only the tasks of their own people');
  assert.match(html, /change\(\{ op: 'saveTask', task: \{ \.\.\.\(t \|\| \{\}\), text, who, due,/, 'the page saves through the plan\'s own rule');
  assert.match(html, /change\(\{ op: 'saveTask', task: \{ \.\.\.t, done: b\.checked \} \}\)/, 'a tick changes only „done”: allowed to the person the task belongs to');
});

test('the hall doors are honest: real links to the church computer, no drawn preview', () => {
  for (const id of ['goLive', 'goSee', 'goChords', 'goLum', 'goMd']) assert.match(html, new RegExp(`<a id="${id}" class="rv-menu-row"`), id);
  assert.match(html, /\['goLum', 'tLumi'\]/);
  assert.match(fs.readFileSync(path.join(WEB, '..', 'local-hub', 'public', 'm.html'), 'utf8'), /\^t\(Plan\|Live\|Md\|Lumi\)\$/, 'the remote opens on Lumini when asked');
  // found on 29 Dec before publishing: the link was accepted, then the start-up list threw „tLumi” away and opened Proiectez
  assert.match(fs.readFileSync(path.join(WEB, '..', 'local-hub', 'public', 'm.html'), 'utf8'), /\['tPlan', 'tLive', 'tMd', 'tLumi', 'tAi'\]\.includes\(tab\)/, 'and the start-up keeps Lumini');
  assert.doesNotMatch(html, /Lorem|placeholder-preview|demo-waveform/i);
});

test('the phone calendar link is a key: asked from the service that already makes it, never drawn on screen', () => {
  assert.match(html, /reverb-cal/); assert.match(html, /op: 'setCalHash'/); assert.match(html, /op: 'dropCalKey'/);
  const draw = html.slice(html.indexOf('function rvCalSyncDraw'), html.indexOf('function rvCalSyncDraw') + 2600);
  assert.doesNotMatch(draw, /\$\{[^}]*(calKey|\bkey\b)[^}]*\}<\/|textContent = [^;]*(calKey|\bkey\b)/, 'the key is copied or opened, not shown');
});

test('📅 the calendar key stays on the phone: the page sends only its SHA-256, and counts it right without the browser\'s help', async () => {
  const { createHash } = await import('node:crypto');
  assert.match(html, /change\(\{ op: 'setCalHash', volunteer: G\.me, hash \}\)/);
  assert.doesNotMatch(html, /change\(\{ op: 'newCalKey'/, 'the phone no longer puts the key itself in the plan');
  assert.match(html, /u\.replace\(\/\^https:\/, 'webcals:'\)/, 'Apple: subscribed over https');
  const a = html.indexOf('async function sha256Hex(text) {'), b = html.indexOf('const calNewKey', a); assert.ok(a > 0 && b > a);
  const mk = subtle => new Function('globalThis', 'crypto', html.slice(a, b) + '; return sha256Hex;')({ crypto: subtle ? globalThis.crypto : {} }, subtle ? globalThis.crypto : {});
  for (const t of ['', 'abc', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'ăîșț cheie de probă '.repeat(11)]) {
    const want = createHash('sha256').update(t).digest('hex');
    assert.equal(await mk(false)(t), want, 'by hand, ' + t.length + ' letters'); assert.equal(await mk(true)(t), want);
  }
});
