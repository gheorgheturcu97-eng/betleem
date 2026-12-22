import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MARKS, cleanMarks, moveStage, roadBoard, churchNumbers, indicatorNow, numbersLine } from '../public/people-core.js';
import { open } from '../src/contacts.js';

// 🛤 B8 + 📊 B9 (22 Dec 2026). Made-up people only.
const STAGES = [{ id: 'C', name: 'Câștigare', color: '#5aa0ff' }, { id: 'T', name: 'Consolidare', color: '#3ec98a' }, { id: 'E', name: 'Echipare', color: '#f5b301' }];

test('🛤 a guest who came does not vanish: he waits until a leader puts him on a stage', () => {
  const people = [{ id: 'a', name: 'Ana Test' }, { id: 'b', name: 'Bogdan Test', stage: 'T', owner: 'Lider Unu' }, { id: 'c', name: 'Cristi Test' }, { id: 'd', name: 'Dana Test', stage: 'veche' }, { id: 'v:1', name: 'Vol Test', member: true }];
  const ev = { s1: { a: { att: { at: '2026-12-06T10:00:00Z' } }, c: { status: 'sent' }, d: { att: { at: '2026-12-13T10:00:00Z' } }, 'v:1': { att: { at: '2026-12-13T10:00:00Z' } } }, s2: { a: { att: { at: '2026-12-20T10:00:00Z' } } } };
  const B = roadBoard(people, STAGES, ev);
  assert.deepEqual(B.cols.map(c => c.people.map(p => p.name)), [[], ['Bogdan Test'], []]);
  assert.deepEqual(B.waiting.map(p => [p.name, p.times]), [['Ana Test', 2], ['Dana Test', 1]], 'came, no stage of today\'s road; the latest first; never the invited-only, never the team');
  assert.equal(B.first, 'C'); assert.equal(B.on, 1);
  const t = {}; assert.equal(moveStage(t, 'C', '2026-12-01T00:00:00Z'), true); assert.equal(moveStage(t, 'C'), false, 'the same stage leaves no new trace'); moveStage(t, 'T', '2026-12-20T00:00:00Z');
  assert.deepEqual(t, { stage: 'T', road: [{ s: 'C', at: '2026-12-01T00:00:00Z' }, { s: 'T', at: '2026-12-20T00:00:00Z' }] });
});

test('🛤 the hub keeps the stage, its trace and the formation ticks, for guests and for people of the teams', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'road-')), db = open(path.join(dir, 'c.json')), team = [{ id: 'v1', name: 'Vol Test' }];
  db.apply('c', { op: 'save', contact: { name: 'Om Test', phone: '0700000901', consent: true } }, team);
  const id = db.list('c', team).people.find(p => !p.member).id;
  assert.equal(db.apply('c', { op: 'pref', ids: [id, 'v:v1'], stage: 'C', owner: 'Lider Unu', marks: { botez: true, ucenicie: '2026-05-01', altceva: true } }, team), '');
  assert.equal(db.apply('c', { op: 'pref', ids: [id], stage: 'T', marks: { botez: true, ucenicie: true } }, team), '');
  assert.equal(db.apply('c', { op: 'save', contact: { id, name: 'Om Test Doi', stage: 'X', marks: {} } }, team), '', 'a plain save never moves the stage or the ticks');
  const [vol, om] = db.list('c', team).people;
  assert.deepEqual([om.name, om.stage, om.road.map(r => r.s), om.owner, om.marks.ucenicie, Object.keys(om.marks)], ['Om Test Doi', 'T', ['C', 'T'], 'Lider Unu', '2026-05-01', ['ucenicie', 'botez']], 'a tick keeps its first day; unknown ticks are dropped');
  assert.deepEqual([vol.member, vol.stage, vol.road.length, Object.keys(vol.marks)], [true, 'C', 1, ['ucenicie', 'botez']]);
  assert.equal(db.apply('c', { op: 'pref', ids: [id], marks: { ucenicie: true } }, team), ''); assert.deepEqual(Object.keys(db.list('c', team).people[1].marks), ['ucenicie'], 'an unticked box takes the tick away');
  assert.deepEqual(Object.keys(MARKS), ['ucenicie', 'lideri', 'botez']); assert.deepEqual(cleanMarks({ botez: 'da', x: 1 }).botez.length, 10);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('📊 the numbers count themselves; an indicator written by the church gets its number only when we really count it', () => {
  const now = Date.parse('2026-12-22T12:00:00Z');
  const people = [{ id: 'a', name: 'A', stage: 'C', marks: { botez: '2026-06-01', ucenicie: '2026-03-01' } }, { id: 'b', name: 'B', marks: { botez: '2024-06-01', lideri: '2025-01-01' } }, { id: 'v:1', name: 'V', member: true }, { id: 'v:2', name: 'L', member: true, stage: 'E' }];
  const plan = { services: [{ id: 's1', date: '2026-12-13T10:00:00Z' }, { id: 's2', date: '2026-12-20T10:00:00Z' }, { id: 's3', date: '2026-12-27T10:00:00Z' }, { id: 's0', date: '2026-12-06T10:00:00Z', archived: true }],
    groups: [{ id: 'g1', leader: '2', helper: '', members: ['1', 'c:a'], meets: [{ date: '2026-12-15', present: ['1'] }] }, { id: 'g2', leader: '', helper: '', members: [], meets: [{ date: '2026-09-01', present: [] }] }] };
  const ev = { s1: { a: { att: { at: 'x', party: 2 } }, 'v:1': { att: { at: 'x' } }, gone: { att: { at: 'x' } } }, s2: { a: { att: { at: 'x' } }, b: { att: { at: 'x' } }, 'v:1': { att: { at: 'x' } }, 'v:2': { att: { at: 'x' } }, b2: { status: 'sent' } }, s3: {}, s0: { a: { att: { at: 'x' } } } };
  const N = churchNumbers({ people, ev, plan, step: p => p.id === 'v:2' ? 'lider' : p.member ? 'voluntar' : 'membru', stages: STAGES, now });
  assert.deepEqual(N.attendance, { avg: 4, programs: 2 }, 's1 = 4 (one came with two more; a person no longer in the list is not counted), s2 = 4; unticked and archived programs do not pull the average down');
  assert.deepEqual(N.serving, { n: 2, leaders: 1 }); assert.deepEqual(N.groups, { met: 1, all: 2, people: 3 });
  assert.deepEqual([N.discipled, N.trained, N.baptized], [1, 1, { all: 2, year: 1 }]); assert.deepEqual(N.road.map(r => r.n), [1, 0, 1]);
  assert.match(indicatorNow('Prezența medie duminica', N), /^4 în medie \(ultimele 2 programe/); assert.match(indicatorNow('Număr de botezați', N), /^1 anul acesta \(2 în total\)/);
  assert.match(indicatorNow('Membri implicați în slujire', N), /^2 slujesc în echipe \(din 4 oameni\)/); assert.match(indicatorNow('Grupuri de casă care se întâlnesc', N), /^1 din 2 grupuri/);
  assert.match(indicatorNow('Lideri formați', N), /^1 au făcut școala de lideri/); assert.match(indicatorNow('Oameni în cursul de ucenicie', N), /^1 au făcut cursul/);
  assert.equal(indicatorNow('Dărnicia lunară', N), '', 'what we do not count stays written by hand'); assert.equal(indicatorNow('Prezența', null), '');
  assert.match(numbersLine(N), /prezența medie 4 .* slujesc 2 din 4 .* pe drum: Câștigare 1, Echipare 1 .* botezați 2 \(1 anul acesta\)/);
  assert.equal(churchNumbers({ people: [], plan: {}, stages: [] }).attendance.avg, 0);
});

test('🛤📊 the page: the road, the ticks on a person and „Acum” under an indicator; nothing of it leaves the people list', () => {
  const html = fs.readFileSync(new URL('../public/planning.html', import.meta.url), 'utf8'), core = fs.readFileSync(new URL('../public/people-core.js', import.meta.url), 'utf8');
  assert.match(html, /id="bRoadPpl"/); assert.match(html, /function roadPpl\(/); assert.match(html, /id="pplNums"/); assert.match(html, /PCORE\.indicatorNow\(i\.text, N\)/);
  assert.match(html, /data-rq=[^>]+title="Doar o propunere/, 'a proposal is a button the leader presses, never a saved choice');
  assert.doesNotMatch(core, /fetch\(|console\.|localStorage/, 'pure: no network, no log, nothing kept outside the list');
  assert.doesNotMatch(fs.readFileSync(new URL('../src/plan.js', import.meta.url), 'utf8'), /people-core|moveStage/, 'the stage of a person is never written in the plan (the plan travels to every role and online)');
});
