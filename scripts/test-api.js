// Run: node scripts/test-api.js   (no network needed; the backend call is stubbed)
const assert = require('assert');
const Module = require('module');
process.env.EXTERNAL_API_BASE_URL = 'https://backend.test';
const calls = [];
let nextStatus = 200, status = 'pending';
const origLoad = Module._load;
Module._load = function (req, ...a) {
  if (req === 'node-fetch') return async (url, opts) => { calls.push({ url, body: opts && opts.body, headers: opts && opts.headers });
    if (nextStatus === 429) return { ok: false, status: 429, headers: { get: (h) => (h === 'retry-after' ? '42' : null) }, json: async () => ({}), text: async () => '' };
    return { ok: true, status: 200, json: async () => ({ request_id: 'abc', status, quotes: {} }), text: async () => '' }; };
  return origLoad.call(this, req, ...a);
};
const { validateQuoteParams } = require('../netlify/functions/_lib/validate');
const rl = require('../netlify/functions/_lib/ratelimit');

// IP lookup trusts only the platform-set header
assert.strictEqual(rl.clientIp({ 'x-nf-client-connection-ip': '6.6.6.6', 'x-vercel-forwarded-for': '1.2.3.4' }, { VERCEL: '1' }), '1.2.3.4');
assert.strictEqual(rl.clientIp({ 'x-nf-client-connection-ip': '6.6.6.6' }, { VERCEL: '1' }), 'unknown');   // spoof attempt ignored
assert.strictEqual(rl.clientIp({ 'x-nf-client-connection-ip': '5.5.5.5', 'x-forwarded-for': '9.9.9.9' }, { NETLIFY: 'true' }), '5.5.5.5');
assert.strictEqual(rl.clientIp({ 'X-Forwarded-For': '8.8.8.8, 10.0.0.1' }, {}), '8.8.8.8');
const gq = require('../netlify/functions/get-quotes').handler;
const good = { length: 100, width: 80, qty: 10, layer: 2, thickness: 1.6, outer_cu: '1', color: 'Green', surface_finish: 'HASL Lead Free', line_weight: '6/6mil' };
const post = (params, ip) => gq({ httpMethod: 'POST', headers: { 'x-forwarded-for': ip || '1.1.1.1' }, body: JSON.stringify({ params }) });

(async () => {
  assert.ok(validateQuoteParams(good).params);
  assert.ok(validateQuoteParams({ ...good, thickness: '1.0', layer: '4', qty: '20' }).params);
  for (const bad of [{ length: 0 }, { length: 5000 }, { length: 'abc' }, { qty: 0 }, { qty: 1.5 }, { qty: 1e9 }, { layer: 3 }, { thickness: 9 }, { color: 'Pink' }, { surface_finish: 'x' }, { outer_cu: '9' }, { line_weight: '1/1' }, { length: undefined }])
    assert.ok(validateQuoteParams({ ...good, ...bad }).error, JSON.stringify(bad));
  assert.deepStrictEqual(Object.keys(validateQuoteParams({ ...good, evil: 'x', __proto__x: 1 }).params).includes('evil'), false);

  rl.reset();
  let r = await post(good); assert.strictEqual(r.statusCode, 200);
  assert.deepStrictEqual(Object.keys(JSON.parse(calls[0].body)).sort(), Object.keys(good).sort());
  r = await post({ ...good, layer: 3 }); assert.strictEqual(r.statusCode, 422);
  r = await post({ ...good, evil: 'x' }); assert.strictEqual(r.statusCode, 200);
  assert.ok(!('evil' in JSON.parse(calls[calls.length - 1].body)));

  rl.reset(); let n429 = 0, retry;
  for (let i = 0; i < 14; i++) { const x = await post(good, '9.9.9.9'); if (x.statusCode === 429) { n429++; retry = x.headers['Retry-After']; } }
  assert.strictEqual(n429, 4); assert.ok(+retry > 0 && +retry <= 60);
  assert.strictEqual((await post(good, '8.8.8.8')).statusCode, 200);   // another IP is unaffected

  // client IP is forwarded to the backend, and a backend 429 is passed through with Retry-After
  rl.reset(); calls.length = 0;
  await gq({ httpMethod: 'POST', headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }, body: JSON.stringify({ params: good }) });
  assert.strictEqual(calls.length, 1);
  assert.strictEqual(calls[0].headers['X-Client-IP'], '203.0.113.9');
  nextStatus = 429;
  r = await post(good, '5.5.5.5'); assert.strictEqual(r.statusCode, 429); assert.strictEqual(r.headers['Retry-After'], '42');
  nextStatus = 200;

  const t0 = 1000000; rl.reset();
  const rules = [{ windowMs: 60e3, max: 2 }];
  assert.ok(rl.check('x', 'ip', rules, t0).ok); assert.ok(rl.check('x', 'ip', rules, t0 + 1).ok);
  assert.ok(!rl.check('x', 'ip', rules, t0 + 2).ok);
  assert.ok(rl.check('x', 'ip', rules, t0 + 61e3).ok);                 // window slides
  // quotes: only completed results may be cached by the CDN
  const qh = require('../netlify/functions/quotes').handler;
  const getQ = () => qh({ httpMethod: 'GET', headers: { 'x-forwarded-for': '2.2.2.2' }, queryStringParameters: { request_id: 'abc' } });
  status = 'processing'; r = await getQ(); assert.strictEqual(r.headers['Cache-Control'], 'no-store');
  status = 'completed'; r = await getQ(); assert.ok(/s-maxage=21600/.test(r.headers['Cache-Control']));
  console.log('all api tests passed');
})().catch((e) => { console.error(e); process.exit(1); });
