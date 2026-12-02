import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../dist/_worker.js/index.js';

const base = 'https://novixa.lat/api/whatsapp-click';
const captured = [];
globalThis.caches ??= {};
const env = {
  ASSETS: { fetch: async () => new Response(null, { status: 404 }) },
  NOVIXA_CLICKS: { writeDataPoint: point => captured.push(point) },
};
const cfg = { waitUntil() {} };
const send = (method, body, custom = {}, bindings = env) => worker.fetch(
  new Request(base, {
    method,
    headers: { Origin: 'https://novixa.lat', 'Content-Type': 'application/json', ...custom },
    body: body === undefined ? undefined : JSON.stringify(body),
  }), bindings, cfg,
);

test('Cloudflare analytics path records anonymous product and intent', async () => {
  const response = await send('POST', { product: 'audifonos-enc-hifi', intent: 'buy', ignored: 'not saved' });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(captured, [{ indexes: ['audifonos-enc-hifi'], blobs: ['audifonos-enc-hifi', 'buy'], doubles: [1] }]);
});

test('health is side effect free; validation, browser privacy and missing binding work', async () => {
  const initial = captured.length;
  const payload = { product: 'general', intent: 'general' };
  assert.equal((await send('HEAD')).status, 204);
  assert.equal((await send('HEAD', undefined, {}, { ASSETS: env.ASSETS })).status, 503);
  assert.equal((await send('POST', { product: 'inexistente', intent: 'buy' })).status, 400);
  assert.equal((await send('POST', payload, { Origin: 'https://other.example' })).status, 403);
  assert.equal((await send('POST', { ...payload, a: 'x'.repeat(200) })).status, 413);
  assert.equal((await send('POST', payload, { 'Sec-GPC': '1' })).status, 204);
  assert.equal((await send('POST', payload, {}, { ASSETS: env.ASSETS })).status, 503);
  assert.equal(captured.length, initial);
});
