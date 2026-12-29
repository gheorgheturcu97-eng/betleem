// 🔒 Redesign, stage 2 (data safety), the phone: one chosen church, kept on the phone; every save keeps the church it
// started for. These are the scenarios found by the audit of 29 Dec 2026, run for real on the pure logic the page uses
// (apps/web/core/church.js), plus checks that the page has no second source for „which church".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pick, recall, remember, pin, queueOf, drain, coordOf, wipe, KEY } from '../../web/core/church.js';

const page = fs.readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
const store = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i], get length() { return m.size; }, m }; };
const A = 'church-a', B = 'church-b';
const churches = [{ church_id: A, name: 'A', role: 'member' }, { church_id: B, name: 'B', role: 'coordinator' }];

test('the chosen church is kept on the phone and opened again; a church the person left falls back to the first', () => {
  const s = store();
  assert.equal(pick(churches, recall(s)), A, 'nothing kept yet: the first church');
  remember(s, B);
  assert.equal(pick(churches, recall(s)), B, 'after a reload the page opens the church chosen last time');
  remember(s, 'church-gone');
  assert.equal(pick(churches, recall(s)), A, 'no longer a member there: the first church, never an empty choice');
  assert.equal(pick([], recall(s)), '');
});

test('a save started for church A is still „for A" after the person chooses B', () => {
  let now = A; const at = pin(() => now);
  assert.equal(at.id, A); assert.equal(at.on(), true);
  now = B;
  assert.equal(at.id, A, 'the church it started for does not move');
  assert.equal(at.on(), false, 'and the page knows not to draw its answer under B');
});

test('the waiting changes of A and of B never mix', () => {
  const s = store(), qa = queueOf(s, A), qb = queueOf(s, B);
  qa.set([[{ op: 'a1' }], [{ op: 'a2' }]]); qb.set([[{ op: 'b1' }]]);
  assert.deepEqual(qa.get().map(l => l[0].op), ['a1', 'a2']);
  assert.deepEqual(qb.get().map(l => l[0].op), ['b1']);
  qa.set([]); assert.equal(s.getItem('rv.queue.' + A), null, 'an empty queue leaves nothing behind');
  assert.deepEqual(qb.get().map(l => l[0].op), ['b1']);
});

test('sending what waits for A, while the person switches to B in the middle: all of A goes to A, nothing of B is lost', async () => {
  const s = store(), qa = queueOf(s, A), qb = queueOf(s, B);
  qa.set([[{ op: 'a1' }], [{ op: 'a2' }], [{ op: 'a3' }]]); qb.set([[{ op: 'b1' }], [{ op: 'b2' }]]);
  let now = A; const sent = [];
  const lost = await drain(qa, async list => { sent.push({ to: A, op: list[0].op }); if (list[0].op === 'a1') now = B; await null; return list; });
  assert.equal(now, B, 'the switch really happened in the middle');
  assert.deepEqual(sent, [{ to: A, op: 'a1' }, { to: A, op: 'a2' }, { to: A, op: 'a3' }]);
  assert.deepEqual(qa.get(), []); assert.deepEqual(lost, []);
  assert.deepEqual(qb.get().map(l => l[0].op), ['b1', 'b2'], 'the audit found that the first change of B was dropped unsent here');
});

test('the queue stops at a network error and at „try later", drops and reports a refused change', async () => {
  const s = store(), q = queueOf(s, A);
  q.set([[{ op: 'x1' }], [{ op: 'x2' }], [{ op: 'x3' }]]);
  let n = 0;
  assert.deepEqual(await drain(q, async () => { if (++n === 2) throw new Error('net'); return true; }), []);
  assert.deepEqual(q.get().map(l => l[0].op), ['x2', 'x3'], 'what was not answered stays, in order');
  assert.deepEqual(await drain(q, async () => false), []);
  assert.equal(q.get().length, 2);
  assert.deepEqual(await drain(q, async l => (l[0].op === 'x2' ? { err: 'refuzat' } : true)), ['refuzat']);
  assert.deepEqual(q.get(), []);
});

test('signing out leaves nothing of the churches on the phone, and touches nothing else', () => {
  const s = store();
  remember(s, B); s.setItem('rv.doc.' + A, '{}'); s.setItem('rv.queue.' + B, '[]'); s.setItem('rv.gfilt', 'all'); s.setItem('reverb.mix.1', 'x');
  assert.equal(wipe(s), 3);
  assert.deepEqual([...s.m.keys()].sort(), ['reverb.mix.1', 'rv.gfilt']);
  assert.equal(s.getItem(KEY), null);
});

test('people are managed only where the person is coordinator', () => {
  assert.deepEqual(coordOf(churches).map(c => c.church_id), [B]);
});

test('the page has one source for the church: no second selector, no borrowed selection, no queue of „whatever is chosen now"', () => {
  assert.ok(!/pChurch/.test(page), 'the selector of Oameni is gone');
  assert.equal((page.match(/id="gChurch"/g) || []).length, 1);
  assert.ok(!/\$\('gChurch'\)\.value = \$\(/.test(page), 'nothing swaps the chosen church behind the person\'s back');
  assert.ok(!/const qKey = \(\) =>/.test(page), 'the queue key is no longer read from the screen at every use');
  assert.match(page, /\$\('gChurch'\)\.onchange = churchChanged/);
  assert.match(page, /\$\('gChurch'\)\.value = pickChurch\(churches, recallChurch\(localStorage\)\)/);
  assert.match(page, /rememberChurch\(localStorage, curId\(\)\)/);
});

test('every write in Oameni names the church captured when the button was pressed', () => {
  const people = page.slice(page.indexOf('async function people()'), page.indexOf("$('hubKey').onclick"));
  assert.ok(people.length > 2000);
  for (const m of people.matchAll(/\.eq\('church_id', ([^)]+)\)/g)) assert.equal(m[1], 'church', 'found .eq(church_id, ' + m[1] + ')');
  assert.match(people, /fn\(\{ action: 'create', church_id: church,/);
  assert.ok(!/church_id: cur\(\)\.church_id/.test(people), 'nothing in Oameni or in the computers list reads the church again after waiting');
});

test('saving, sending what waits, answers, the pairing code and the preacher\'s file all carry their own church', () => {
  assert.match(page, /async function changeNow\(op, quiet, church\)/);
  assert.match(page, /async function flush\(now, c = curId\(\)\)/);
  assert.match(page, /function keepForLater\(list, c = curId\(\)\)/);
  assert.match(page, /r = await changeNow\(list, false, c\)/);
  assert.match(page, /if \(curId\(\) !== c\.church_id\) return;/, 'a program that comes back late for another church is not drawn');
  assert.match(page, /sb\.rpc\('reverb_plan_offer', \{ c: at\.id,/);
  assert.match(page, /sb\.rpc\('reverb_plan_attach', \{ c: church,/);
  assert.match(page, /if \(curId\(\) !== church\) return; +\/\/ 🔒 a code made for one church/);
  assert.match(page, /wipeChurches\(localStorage\); location\.reload\(\)/);
});
