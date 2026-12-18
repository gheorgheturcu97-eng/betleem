import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// 👥 18 Dec 2026: on the phone (Reverb online) „Oameni și roluri” is easy to find for a coordinator: its own tab in the
// bottom bar, and the first card in Azi (before, it hid at the end of Azi and the owner could not find it)
const html = fs.readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
test('👥 phone: People stays in the bottom bar for coordinators and opens Azi', () => {
  assert.match(html, /pb\.hidden = !G\.coord;/, 'the tab is not hidden for leaders any more');
  assert.ok(html.indexOf('id="aziPeople"') < html.indexOf('id="aziList"'), 'the card is above the list of Azi');
  assert.match(html, /<h2>Oameni și roluri<\/h2>/);
});
