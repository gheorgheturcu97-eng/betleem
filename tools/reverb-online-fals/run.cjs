// Reverb online (apps/web) in a browser, with made-up data and no account: for checking a change on a phone-sized screen.
//   node tools/reverb-online-fals/run.cjs [folder for the pictures]
// It serves apps/web as it is, gives the page fake-supabase.mjs instead of the real library, and answers nothing else.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const WEB = path.join(__dirname, '../../apps/web'), OUT = process.argv[2] || __dirname, PORT = 4731;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(WEB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(fs.readFileSync(f)); });
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(10, 0, 0, 0); return d.toISOString(); }, day = n => D(n).slice(0, 10);
// made-up people only (no personal data in tests)
const P = [['p0', 'Lider de Probă'], ['p1', 'Ana Pop'], ['p2', 'Bogdan Ilie'], ['p3', 'Cristi Radu'], ['p4', 'Dana Marin'], ['p5', 'Emil Toma']];
const svc = (id, n, title, asg, extra = {}) => ({ id, date: D(n), title, status: 'published', items: [{ id: id + 'i', kind: 'song', title: 'Mii de laude', songId: 's1', key: 'G', minutes: 5 }], assignments: asg, ...extra });
const FIX = () => ({
  tables: {
    members: [{ church_id: 'c1', user_id: 'u-proba', role: 'coordinator', display_name: 'Lider de Probă', departments: ['Închinare'], leads: ['Închinare'], person_id: 'p0' }],
    churches: [{ id: 'c1', name: 'Biserica de probă', city: '', hub_url: null, logo_url: null, network_id: null }],
    departments: [{ church_id: 'c1', name: 'Închinare', sort: 1 }],
    songs: [['s1', 'Mii de laude', 'G'], ['s2', 'Rugăciunea mea', 'D'], ['s3', 'Psalmul 8', 'Dm'], ['s4', 'Cuvântul Tău e viu', 'A'],
      ...Array.from({ length: 230 }, (_, i) => ['x' + i, 'Cântare de probă ' + String.fromCharCode(65 + (i % 23)) + String(i).padStart(3, '0'), ['G', 'D', '', 'Em'][i % 4]])].map(([local_id, title, key], i) => ({ id: i + 1, church_id: 'c1', source_id: null, local_id, title, author: '', key })),
    plans: [{ church_id: 'c1', version: 3, doc: {
      departments: [{ id: 'd1', name: 'Închinare', color: '#f5b301', positions: [{ id: 'pv', name: 'Vocal', needed: 2 }, { id: 'pc', name: 'Chitară', needed: 1 }, { id: 'pb', name: 'Bas', needed: 1 }] }],
      volunteers: P.map(([id, name], i) => ({ id, name, phone: '', email: '', positions: [['pv'], ['pv'], ['pc'], ['pb'], ['pv'], ['pv']][i], away: id === 'p0' ? [day(22)] : id === 'p4' ? [day(8), day(40)] : [], maxPerMonth: 0, token: 't' + i })),
      services: [
        svc('a', -21, 'Serviciu duminică', { 'pv#0': { volunteer: 'p1', status: 'confirmed' }, 'pc#0': { volunteer: 'p2', status: 'confirmed' } }, { no: ['p5'] }),
        svc('b', -14, 'Serviciu duminică', { 'pv#0': { volunteer: 'p1', status: 'confirmed' }, 'pc#0': { volunteer: 'p2', status: 'declined' } }),
        svc('c', -7, 'Serviciu duminică', { 'pv#0': { volunteer: 'p4', status: 'confirmed' }, 'pb#0': { volunteer: 'p3', status: 'confirmed' } }, { no: ['p5', 'p2'] }),
        svc('d', 1, 'Serviciu duminică', { 'pv#0': { volunteer: 'p1', status: 'confirmed' }, 'pv#1': { volunteer: 'p5', status: 'declined' }, 'pc#0': { volunteer: 'p2', status: 'pending' } }),
        svc('e', 8, 'Serviciu duminică', { 'pv#0': { volunteer: 'p1', status: 'pending' }, 'pb#0': { volunteer: 'p3', status: 'confirmed' } }, { no: ['p2'] }),
        svc('f', 15, 'Concert de colinde', { 'pv#0': { volunteer: 'p1', status: 'leave' } }),
        svc('g', 22, 'Serviciu duminică', {}),
      ] } }],
  },
  rpc: { reverb_people: P.map(([person_id, name]) => ({ person_id, name, departments: ['Închinare'], role: person_id === 'p0' ? 'coordinator' : 'member' })), reverb_me: 'p0', reverb_library_new: [] },
});
(async () => {
  await new Promise(ok => srv.listen(PORT, ok));
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices['iPhone 13'] }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push('consolă: ' + m.text().slice(0, 200)); });
  await ctx.route('**/*', r => { const u = r.request().url();
    if (u.startsWith(`http://localhost:${PORT}/`)) return r.continue();
    if (/@supabase\/supabase-js/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.mjs')) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); });           // nothing leaves the test
  await p.addInitScript(f => { window.__FIX = f; Object.defineProperty(navigator, 'standalone', { get: () => true }); navigator.share = async d => { window.__shared = d.text; }; try { localStorage.setItem('rv.inst.off', '1'); localStorage.setItem('rv.tour.phone', '1'); } catch {} }, FIX());
  await p.goto(`http://localhost:${PORT}/index.html`); await p.waitForTimeout(2500);
  const shot = n => p.screenshot({ path: path.join(OUT, n + '.png') });
  const out = {};
  // 1. Planificare: „Zile în care nu pot” is at the top
  out.awayTop = await p.evaluate(() => { const a = document.getElementById('gAwayBox'), l = document.getElementById('gList'); return { visible: !a.hidden && a.getBoundingClientRect().height > 0, beforeList: !!(a.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING), top: Math.round(a.getBoundingClientRect().top), chips: a.querySelectorAll('.chip').length }; });
  await shot('1-planificare-sus');
  // 1b. the first week of the month: a leader has „Cere disponibilitatea”; a tap shares the message and the chip goes
  out.month = await p.evaluate(async () => { const b = document.querySelector('#gTodo [data-todo="month"]'); if (!b) return new Date().getDate() <= 7 ? 'LIPSEȘTE' : 'nu e prima săptămână';
    const label = b.innerText.replace(/\n/g, ' '); b.click(); await new Promise(r => setTimeout(r, 200));
    return { label, shared: window.__shared, goneAfter: !document.querySelector('#gTodo [data-todo="month"]') }; });
  // 2. the grid: every "no" is a ✕, the red count, a tap on a name
  await p.evaluate(() => document.querySelector('#gView [data-v="grid"]')?.click()); await p.waitForTimeout(500);
  out.grid = await p.evaluate(() => [...document.querySelectorAll('#gGrid tbody tr')].map(tr => tr.cells[0].querySelector('b').textContent + ': ' + [...tr.querySelectorAll('.c')].map(c => c.textContent + (c.classList.contains('no') ? 'ⁿ' : '')).join(' ') + ' | ' + tr.querySelector('td.n').textContent));
  await p.evaluate(() => document.getElementById('gGrid').scrollIntoView()); await shot('2-matrita');
  await p.evaluate(() => [...document.querySelectorAll('#gGrid td[data-gp]')].find(td => /Bogdan/.test(td.textContent)).click()); await p.waitForTimeout(600);
  out.person = await p.evaluate(() => document.getElementById('gPerson')?.innerText.replace(/\n+/g, ' / ').slice(0, 420));
  await p.evaluate(() => document.getElementById('gPerson').scrollIntoView({ block: 'center' })); await shot('3-om');
  // 3. „Cântări în program”: the microphone says what to press; a moment said among songs goes in
  await p.evaluate(() => document.querySelector('#gView [data-v="list"]').click()); await p.waitForTimeout(300);
  const opened = await p.evaluate(() => { const b = document.querySelector('[data-songs]'); if (b) { b.click(); return true; } const h = [...document.querySelectorAll('#gList [data-open], #gList .svc, #gList summary, #gList h3')]; return 'fără buton: ' + h.length; });
  await p.waitForTimeout(500); out.sheet = opened;
  if (await p.$('#spL')) {                                                   // 📜 the whole library scrolls (80 at a time), a search starts again from the top, adding a song keeps the place
    const rows = () => p.evaluate(() => ({ rows: document.querySelectorAll('#spL .sp').length, more: document.querySelector('#spL .spmore')?.textContent || '', top: Math.round(document.getElementById('spL').scrollTop) }));
    const down = async () => { await p.evaluate(() => { const L = document.getElementById('spL'); L.scrollTop = L.scrollHeight; }); await p.waitForTimeout(350); };
    out.list = [await rows()]; await down(); out.list.push(await rows()); await down(); await down(); out.list.push(await rows());
    const before = await rows(); await p.evaluate(() => [...document.querySelectorAll('#spL .sp [data-add]')].at(-1).click()); await p.waitForTimeout(600);
    out.listAfterAdd = { before, after: await rows(), ticked: await p.evaluate(() => [...document.querySelectorAll('#spL .sp [data-add]')].at(-1).textContent) };
    await shot('3b-lista-jos');
    await p.fill('#spQ', 'psalm'); await p.waitForTimeout(200); out.listSearch = await rows(); await p.fill('#spQ', ''); await p.waitForTimeout(200); out.listCleared = await rows();
  }
  if (await p.$('#spMic')) {
    await p.click('#spMic'); await p.waitForTimeout(300);
    out.hint = await p.evaluate(() => ({ text: document.querySelector('.vhint')?.innerText, placeholder: document.getElementById('spV').placeholder, focused: document.activeElement?.id }));
    await shot('4-microfon');
    await p.fill('#spV', 'Mii de laude în G, apoi îndemn Ghiță, apoi rugăciune, apoi Rugăciunea mea, apoi predica, apoi ceva necunoscut'); await p.click('#spGo'); await p.waitForTimeout(700);
    out.said = await p.evaluate(() => document.getElementById('spMsg').innerText);
    out.items = await p.evaluate(() => window.__FIX.tables.plans[0].doc.services.find(s => s.items.length > 1)?.items.map(i => i.kind + ':' + i.title + (i.key ? ' (' + i.key + ')' : '')));
    out.hintGone = await p.evaluate(() => !document.querySelector('.vhint'));
    await shot('5-pus');
  }
  // 4. the „Cântări” tab: the whole library is there (200 rows at a time)
  await p.evaluate(() => { document.getElementById('spX')?.click(); document.querySelector('#tabs [data-tab="vMd"]')?.click(); });
  await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('[data-seg="vMd"] [data-s="lib"]')?.click()); await p.waitForTimeout(900);
  const lib = () => p.evaluate(() => ({ rows: document.querySelectorAll('#sList .srow').length, more: document.querySelector('#sList .spmore')?.textContent || '' }));
  out.library = [{ ...(await lib()), visible: await p.evaluate(() => document.getElementById('sList').getBoundingClientRect().height > 0) }];
  await p.evaluate(() => { const L = document.getElementById('sList'); (document.querySelector('#sList .spmore') || L.lastElementChild)?.scrollIntoView(); L.scrollTop = L.scrollHeight; }); await p.waitForTimeout(700); out.library.push(await lib());
  await p.screenshot({ path: path.join(OUT, '6-biblioteca.png') });
  // 🧭 the guide: opened from „Ghid”, welcome + every step on screen
  await p.evaluate(() => scrollTo(0, 0)); await p.locator('#help').click(); await p.waitForTimeout(500); await shot('9-ghid-0');
  await p.locator('.rvt-wel [data-go]').click(); await p.waitForTimeout(1200); out.guideTab = await p.evaluate(() => document.body.dataset.tab + ' steps-visible:' + ['#gMineCard', '#gAwayBox', '#gFilt'].map(q => { const e = document.querySelector(q); const r = e?.getBoundingClientRect(); return q + '=' + (e ? Math.round(r.height) + '@' + Math.round(r.top) : 'none'); }).join(','));
  out.guide = 0; for (let k = 1; k <= 10 && await p.locator('.rvt-card').count(); k++) { await shot('9-ghid-' + k); out.guide++; await p.locator('.rvt-card [data-n]').click(); await p.waitForTimeout(450); }
    console.log(JSON.stringify(out, null, 1)); console.log('erori:', errs.slice(0, 8).join(' | ') || 'niciuna');
  await b.close(); srv.close(); process.exit(0);
})();
