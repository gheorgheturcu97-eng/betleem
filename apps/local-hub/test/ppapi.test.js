import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createProApi } from '../src/ppapi.js';

test('🎛 ProPresenter API: Companion’s usual calls become Reverb commands', async () => {
  const ran = [];
  const S = { live: { item: 1, slide: 2, message: '' }, setlist: [{ id: 'a', title: 'Intro' }, { id: 'b', title: 'Lumina' }, { id: 'c', title: 'Predica' }],
    macros: [{ id: 'm1', name: 'Rugăciune', color: '#ff0000' }], looks: [{ id: 'l1', name: 'Predică' }], props: [{ id: 'p1', name: 'Logo', on: false }] };
  const h = createProApi({ run: c => { ran.push(c); return ''; }, state: () => S, slides: () => [{ lines: ['[G]Slavă Ție'] }, { lines: ['a'] }, { lines: ['Pentru tot'] }, { lines: ['ce ești'] }] });
  const srv = http.createServer((q, r) => h(q, r)); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`, get = (p, o) => fetch(base + p, o);
  assert.equal((await get('/v1/trigger/next')).status, 204);
  await get('/v1/presentation/active/3/trigger');
  await get('/v1/playlist/active/next/trigger');
  await get('/v1/clear/layer/media');
  await get('/v1/macro/Rugăciune/trigger'); await get('/v1/macro/0/trigger');
  await get('/v1/look/l1/trigger');
  await get('/v1/stage/message', { method: 'PUT', body: JSON.stringify({ message: 'Vino la scenă' }) });
  assert.deepEqual(ran.map(c => c.type), ['next', 'go', 'go', 'background', 'runMacro', 'runMacro', 'applyLook', 'message']);
  assert.deepEqual(ran[1], { type: 'go', item: 1, slide: 3 });
  assert.equal(ran[2].item, 2, 'next moment of the program');
  assert.equal(ran[7].value, 'Vino la scenă');
  const slide = await get('/v1/status/slide').then(r => r.json());
  assert.equal(slide.current.text, 'Pentru tot'); assert.equal(slide.next.text, 'ce ești');
  assert.equal((await get('/v1/macros').then(r => r.json()))[0].id.name, 'Rugăciune');
  assert.equal((await get('/v1/nu-exista')).status, 404);
  srv.closeAllConnections(); srv.close();
});
