import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// 👥 18 Dec 2026: on the phone (Reverb online) „Oameni și roluri” is easy to find for a coordinator: its own tab in the
// bottom bar, and the first card in Azi (before, it hid at the end of Azi and the owner could not find it)
const html = fs.readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
test('👥 phone: People stays in the bottom bar for coordinators and opens Azi', () => {
  assert.match(html, /pb\.hidden = !G\.coord;/, 'the tab is not hidden for leaders any more');
  assert.ok(html.indexOf('id="aziPeople"') < html.indexOf('id="aziList"'), 'the card is above the list of Azi');
  assert.match(html, /<h1 class="rv-page-title">Oameni și voluntari<\/h1>/, '29 dec. 2026: the page is opened from „Mai mult”');
});

// ⛪ 22 Dec 2026: the Reverb admin opens a new church from the page (no SQL by hand). Nothing new on the server: the rules
// already let the admin insert a church, and reverb-link makes links for him in any church.
test('⛪ phone: „Biserici în Reverb” only for the Reverb admin; a new church gets its coordinator link', () => {
  assert.match(html, /<div id="admBox" hidden>/, 'hidden until the page knows the person is the admin');
  assert.match(html, /from\('reverb_admins'\)\.select\('user_id'\)\.eq\('user_id', me\.id\)/);
  assert.match(html, /from\('churches'\)\.insert\(\{ name, city: city \|\| null, network_id: [^}]+\}\)/);
  assert.match(html, /action: 'create', church_id: c\.id, display_name: who, role: 'coordinator'/);
  assert.match(html, /<title>Reverb<\/title>/, 'the app is called Reverb, whatever church opens it');
  const fnSrc = fs.readFileSync(new URL('../../../supabase/functions/reverb-link/index.ts', import.meta.url), 'utf8');
  assert.match(fnSrc, /from\('reverb_admins'\)[\s\S]{0,120}if \(adm\) return true/, 'the function already lets the admin make links in any church');
});
