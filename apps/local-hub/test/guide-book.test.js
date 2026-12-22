// 📖 Ghidul complet (22 Dec 2026): every function of the map belongs to one section of the book, the book has no empty
// section, and Reverb online has the same copies (the phone and the public page show the same guide).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MANUAL } from '../public/manual.js';
import { BOOK, bookWith, bookSections } from '../public/guide-book-data.js';

const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');

test('📖 every line of the map (manual.js) has a real chapter.section of the book', () => {
  const secs = new Set(bookSections());
  for (const m of MANUAL) assert.ok(secs.has(m.z), `„${m.t}” has z = ${m.z}: not a section of guide-book-data.js`);
});

test('📖 no empty chapter or section, on the computer and on the phone', () => {
  for (const where of ['computer', 'phone', 'web']) {
    const book = bookWith(MANUAL, where);
    assert.equal(book.length, BOOK.length);
    for (const c of book) {
      assert.ok(c.title && c.lead && c.sections.length, `chapter ${c.id} (${where})`);
      for (const s of c.sections) {
        assert.ok(s.title && s.lead, `section ${c.id}.${s.id} has a title and says what it is for`);
        assert.ok(s.items.length || (s.steps || []).length, `section ${c.id}.${s.id} (${where}) has something in it`);
        for (const it of s.items) assert.ok(it.t && it.what, `${c.id}.${s.id}: „${it.t}” says what it does`);
      }
    }
  }
});

test('📖 the phone gets its chapter second and only phone places to show; the public page shows nothing to press', () => {
  const phone = bookWith(MANUAL, 'phone'), web = bookWith(MANUAL, 'web'), pc = bookWith(MANUAL, 'computer');
  assert.deepEqual(phone.slice(0, 2).map(c => c.id), ['incepe', 'telefon']);
  const shows = b => b.flatMap(c => c.sections.flatMap(s => s.items.filter(i => i.show).map(i => i.show)));
  assert.ok(shows(phone).length > 10 && shows(phone).every(x => x.tab && x.sel), 'phone: a tab and a place');
  assert.ok(shows(pc).length > 60 && shows(pc).every(x => x.p || x.g), 'computer: a place of the app or a control');
  assert.equal(shows(web).length, 0);
  assert.ok(!web.some(c => c.tour));
});

test('📖 a church that starts from zero finds its steps: the app, the songs, the screens, the phones, what works from home, the accounts', () => {
  const nou = BOOK.find(c => c.id === 'nou');
  assert.deepEqual(nou.sections.map(s => s.id), ['primesti', 'cantari', 'ecrane', 'online', 'distanta', 'conturi']);
  const all = JSON.stringify(nou);
  for (const w of ['Reverb.dmg', 'Deschide oricum', 'Leagă calculatorul', 'Link nou', 'Wi-Fi-ul bisericii', 'Tailscale', 'Planning Center', 'Canva'])
    assert.ok(all.includes(w), w);
});

test('📖 the book has no person\'s name, key or private address in it', () => {
  const all = JSON.stringify(BOOK);
  assert.ok(!/@[a-z0-9-]+\.[a-z]{2,}|\bsk-|eyJ|ts\.net|192\.168\./i.test(all));
});

test('📖 Reverb online has the same guide (cp apps/local-hub/public/{guide-book.js,manual.js,guide-book-data.js} apps/web/…)', () => {
  assert.equal(rd('../../web/guide-book.js'), rd('../public/guide-book.js'), 'cp apps/local-hub/public/guide-book.js apps/web/guide-book.js');
  assert.equal(rd('../../web/core/manual.js'), rd('../public/manual.js'), 'cp apps/local-hub/public/manual.js apps/web/core/manual.js');
  assert.equal(rd('../../web/core/guide-book-data.js'), rd('../public/guide-book-data.js'), 'cp apps/local-hub/public/guide-book-data.js apps/web/core/guide-book-data.js');
  assert.equal(rd('../../web/tour.js'), rd('../public/tour.js'), 'cp apps/local-hub/public/tour.js apps/web/tour.js');
});

test('📖 the places a tour or the guide lights up exist in the page', () => {
  const pc = rd('../public/control.html'), ph = rd('../../web/index.html');
  const has = (html, sel) => { const id = /^#([\w-]+)/.exec(sel)?.[1]; return !id || html.includes(`id="${id}"`); };
  for (const m of MANUAL) if (m.g) assert.ok(has(pc, m.g), `„${m.t}”: ${m.g} is not in control.html`);
  for (const c of BOOK) for (const s of c.sections) for (const it of s.items || []) {
    if (it.show?.g) assert.ok(has(pc, it.show.g), `„${it.t}”: ${it.show.g} is not in control.html`);
    if (it.ph) assert.ok(has(ph, it.ph.sel), `„${it.t}”: ${it.ph.sel} is not in Reverb online`);
  }
  const tourSels = html => [...html.matchAll(/sel: '(#[\w-]+)/g)].map(x => x[1]);
  for (const sel of tourSels(pc.slice(pc.indexOf('window.rvGuide =')))) assert.ok(has(pc, sel), `tour: ${sel} is not in control.html`);
  for (const sel of [...ph.matchAll(/rvStep\('\w+', '(#[\w-]+)/g)].map(x => x[1])) assert.ok(has(ph, sel), `phone tour: ${sel} is not in Reverb online`);
});
