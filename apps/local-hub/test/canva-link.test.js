import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCanva } from '../src/canva.js';

test('🎨 a Canva link the preacher sends gives the design; any other site is refused', async () => {
  const c = createCanva({ dataDir: '/nonexistent', port: 1, mediaDir: '/nonexistent' });
  assert.equal(await c.designFromLink('https://www.canva.com/design/DAGxYz12abc/AbCdEf/view?utm_content=x'), 'DAGxYz12abc');
  assert.equal(await c.designFromLink('https://canva.com/design/DAGxYz12abc/edit'), 'DAGxYz12abc');
  assert.equal(await c.designFromLink('https://canva.com.evil.ro/design/DAGxYz12abc'), '');
  assert.equal(await c.designFromLink('https://evil.com/design/DAGxYz12abc'), '');
  assert.equal(await c.designFromLink('Ioan 3:16'), '');
});
