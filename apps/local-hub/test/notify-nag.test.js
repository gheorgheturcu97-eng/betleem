// ⏰ the server reminder (supabase/functions/reverb-notify/nag.ts): who gets "Nu ai răspuns la programare", and when
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nagsFor, daysLeft, partOfDay, monthStartSlot, monthName } from '../../../supabase/functions/reverb-notify/nag.ts';

const doc = {
  departments: [{ id: 'd', positions: [{ id: 'voc', name: 'Vocal' }, { id: 'sun', name: 'Sunet' }] }],
  services: [
    { id: 's1', title: 'Duminică dimineața', date: '2026-12-06T08:00:00Z',     // Sunday 10:00 in Romania
      assignments: { 'voc#0': { volunteer: 'ana', status: 'pending' }, 'voc#1': { volunteer: 'ion', status: 'confirmed' },
        'sun#0': { volunteer: 'dan', status: 'declined' }, 'sun#1': { volunteer: '', status: 'pending' } } },
    { id: 's2', title: 'Seara de rugăciune', date: '2026-12-09T16:00:00Z',
      assignments: { 'voc#0': { volunteer: 'ana', status: 'pending' } } },
  ],
};

test('days and parts of the day are counted in Romanian time', () => {
  assert.equal(daysLeft('2026-12-06T08:00:00Z', new Date('2026-12-05T22:30:00Z')), 0);   // 00:30 on Sunday in Romania
  assert.equal(daysLeft('2026-12-06T08:00:00Z', new Date('2026-12-05T21:30:00Z')), 1);
  assert.equal(partOfDay(new Date('2026-12-05T05:00:00Z')), 0);   // 07:00
  assert.equal(partOfDay(new Date('2026-12-05T11:00:00Z')), 1);   // 13:00
  assert.equal(partOfDay(new Date('2026-12-05T17:00:00Z')), 2);   // 19:00
});

test('only unanswered places on the day before / the day itself', () => {
  assert.deepEqual(nagsFor(doc, new Date('2026-12-04T05:00:00Z')), []);                  // 2 days before: page only
  const sat = nagsFor(doc, new Date('2026-12-05T05:00:00Z'));
  assert.equal(sat.length, 1);
  assert.deepEqual([sat[0].person, sat[0].service, sat[0].place, sat[0].slot], ['ana', 's1', 'voc#0', '2026-12-05#0']);
  assert.match(sat[0].body, /^Vocal · Duminică dimineața, mâine/);
  const sun = nagsFor(doc, new Date('2026-12-06T05:00:00Z'));
  assert.equal(sun[0].slot, '2026-12-06#0'); assert.match(sun[0].body, /, azi/);
  assert.deepEqual(nagsFor(doc, new Date('2026-12-06T11:00:00Z')), []);                  // already started
  assert.deepEqual(nagsFor({}, new Date()), []);
});

test('🗓 the monthly reminder for leaders is due only on the 1st, in the morning, by Romania\'s calendar', () => {
  assert.equal(monthStartSlot(new Date('2027-01-01T05:00:00Z')), '2027-01-01#m', '07:00 in Romania on 1 January: due');
  assert.equal(monthStartSlot(new Date('2027-01-01T11:00:00Z')), '', 'the noon run of the same day: not again');
  assert.equal(monthStartSlot(new Date('2026-12-05T05:00:00Z')), '', 'any other day');
  assert.equal(monthStartSlot(new Date('2026-12-31T22:30:00Z')), '2027-01-01#m', '00:30 on the 1st in Romania is still 31 December in UTC');
  assert.equal(monthStartSlot(new Date('2027-07-01T05:00:00Z')), '2027-07-01#m', 'summer time: 08:00, still the morning');
  assert.equal(monthName(new Date('2027-01-01T05:00:00Z')), 'ianuarie');
  assert.ok(monthStartSlot(new Date('2027-01-01T05:00:00Z')).length < 20, 'fits the slot column of push_nag');
});

