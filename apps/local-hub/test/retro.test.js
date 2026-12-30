// 🗄 „Retrospectiva anilor” (30 Dec 2026): the past years as they were written, only to read. Made-up church, no real name.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { yearsIn, retroYears, retroYear, retroFind } from '../public/retro-core.js';
import { yearRowsOf } from '../src/plan.js';
import { shared } from '../src/reverb-sync.js';

const at = (y, m, d) => new Date(y, m - 1, d, 10).toISOString(), T = '2026-12-30';
const plan = () => ({ departments: [], volunteers: [],
  year: { years: [{ id: 'a', start: '2023-09-01', end: '2024-08-31', theme: 'Tema A' }, { id: 'b', start: '2026-09-01', end: '2027-08-31', theme: 'Tema B' }] },
  pages: [{ id: 'p1', title: 'Plan 2024–2025', items: [{ type: 'note', text: 'unu' }, { type: 'note', text: ' ' }] }, { id: 'p2', title: 'Fără an 120245', items: [] }],
  yearGrid: { '2025-01-05': { seria: 'Seria X', predicator: 'Om Unu', predica: 'Șapte pași' }, '2025-01-12': { seria: 'seria  x', predicator: 'Om Doi' }, '2025-02-02': {}, '2026-12-27': { predica: 'Ultima' }, '2027-01-03': { predica: 'Viitor' } },
  meetings: [{ id: 'm', date: at(2025, 3, 1), title: 'Echipa', agenda: [{ text: 'Rând' }], decisions: [{ text: 'Hotărât' }] }],
  services: [{ id: 's1', date: at(2023, 11, 22), title: 'Seara', items: [], assignments: {} }, { id: 's2', date: at(2022, 5, 1), title: 'Arhivat', archived: true, items: [], assignments: {} }, { id: 's3', date: at(2027, 2, 7), title: 'Vine', items: [], assignments: {} }] });

test('🗄 anii: din titluri, din zile, din teme, din întâlniri și din programe; nimic din viitor', () => {
  assert.deepEqual(yearsIn('Plan 2024–2025'), [2024, 2025]); assert.deepEqual(yearsIn('Fără an 120245'), []);
  assert.deepEqual(retroYears(plan(), T), [2026, 2025, 2024, 2023]);
  assert.deepEqual(retroYears({}, T), []);
});
test('🗄 un an întreg: zilele cu tot ce e scris, seriile numărate, documentele și hotărârile', () => {
  const p = plan(), before = JSON.stringify(p), y = retroYear(p, yearRowsOf(p), 2025, T);
  assert.deepEqual(y.days.map(d => d.day), ['2025-01-05', '2025-01-12'], 'an empty day is left out');
  assert.deepEqual(y.series, [{ name: 'Seria X', n: 2 }]); assert.equal(y.preachers.length, 2);
  assert.deepEqual(y.docs, [{ id: 'p1', title: 'Plan 2024–2025', rows: 1 }]); assert.deepEqual(y.meetings[0].decisions, ['Hotărât']);
  assert.deepEqual(retroYear(p, yearRowsOf(p), 2026, T).days.map(d => d.day), ['2026-12-27'], 'only what already happened');
  assert.equal(retroYear(p, yearRowsOf(p), 2024, T).theme, 'Tema A');
  assert.deepEqual(retroFind(y.days, 'sapte').map(d => d.day), ['2025-01-05'], 'without diacritics too');
  assert.equal(JSON.stringify(p), before, 'reading changes nothing');
});
test('🗄 rămâne pe calculator: nu face programe și nu pleacă spre telefoane', () => {
  const p = plan(), out = shared(p); assert.equal(out.yearGrid, undefined); assert.equal(out.pages, undefined); assert.equal(out.services.length, 3);
  const js = readFileSync(fileURLToPath(new URL('../public/retro-core.js', import.meta.url)), 'utf8'); assert.doesNotMatch(js, /addService|restoreService|fetch\(/);
});
test('🏠 ce poartă un rând scris: fontul, mărimea și culoarea, doar din cele știute', async () => {
  const { applyPlanOp } = await import('../src/plan.js'); const p = { ...plan(), pages: [] };
  applyPlanOp(p, { op: 'savePage', page: { id: 'pag1', title: 'Probă', items: [{ id: 'rand1', type: 'note', text: 'a\tb', under: true, font: 'serif', size: 22, color: '#E5484D' }, { id: 'rand2', type: 'note', text: 'x', font: 'alt', size: 99, color: 'red' }] } });
  assert.deepEqual(p.pages[0].items[0], { id: 'rand1', type: 'note', text: 'a\tb', under: true, font: 'serif', size: 22, color: '#e5484d' });
  assert.deepEqual(p.pages[0].items[1], { id: 'rand2', type: 'note', text: 'x' });
});
