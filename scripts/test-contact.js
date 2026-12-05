// Run: node scripts/test-contact.js   (no network; Resend is stubbed)
const assert = require('assert');
const Module = require('module');
const calls = [];
let resendOk = true;
const origLoad = Module._load;
Module._load = function (req, ...a) {
  if (req === 'node-fetch') return async (url, opts) => { calls.push({ url, opts, body: JSON.parse(opts.body) }); return { ok: resendOk, status: resendOk ? 200 : 500 }; };
  return origLoad.call(this, req, ...a);
};
const { handler } = require('../netlify/functions/contact');
const rl = require('../netlify/functions/_lib/ratelimit');
const post = (b, ip) => handler({ httpMethod: 'POST', headers: { 'x-forwarded-for': ip || '1.1.1.1' }, body: typeof b === 'string' ? b : JSON.stringify(b) });
const ok = { type: 'question', message: 'こんにちは、質問です。', lang: 'ja' };

(async () => {
  delete process.env.RESEND_API_KEY; delete process.env.CONTACT_TO;
  assert.strictEqual((await post(ok)).statusCode, 503);              // not configured yet
  process.env.RESEND_API_KEY = 're_test'; process.env.CONTACT_TO = 'owner@example.test';
  rl.reset();
  let r = await post(ok); assert.strictEqual(r.statusCode, 200);
  assert.strictEqual(calls[0].url, 'https://api.resend.com/emails');
  assert.deepStrictEqual(calls[0].body.to, ['owner@example.test']);
  assert.ok(calls[0].opts.headers.Authorization === 'Bearer re_test');
  assert.ok(!('reply_to' in calls[0].body));
  assert.ok(!r.body.includes('owner@example.test'));                  // destination never leaks to the client

  r = await post({ ...ok, reply_to: 'me@example.test' }); assert.strictEqual(r.statusCode, 200);
  assert.strictEqual(calls[1].body.reply_to, 'me@example.test');

  const n = calls.length;
  r = await post({ ...ok, website: 'http://spam' }); assert.strictEqual(r.statusCode, 200); assert.strictEqual(calls.length, n);  // honeypot: silent, no email
  for (const bad of [{ type: 'x' }, { message: 'abc' }, { message: 'a'.repeat(3001) }, { reply_to: 'not-an-email' }, { reply_to: 'a b@c.d' }])
    assert.strictEqual((await post({ ...ok, ...bad }, '2.2.2.2')).statusCode, 422, JSON.stringify(bad));
  assert.strictEqual((await post('{bad json')).statusCode, 400);
  assert.strictEqual((await post({ ...ok, message: 'x'.repeat(13000) })).statusCode, 413);
  assert.strictEqual((await handler({ httpMethod: 'GET', headers: {} })).statusCode, 405);

  rl.reset(); resendOk = false;
  assert.strictEqual((await post(ok, '3.3.3.3')).statusCode, 502);   // upstream failure reported, not swallowed
  resendOk = true; rl.reset();
  let last; for (let i = 0; i < 5; i++) last = await post(ok, '4.4.4.4');
  assert.strictEqual(last.statusCode, 429); assert.ok(last.headers['Retry-After']);
  assert.strictEqual((await post(ok, '5.5.5.5')).statusCode, 200);   // other visitors unaffected
  console.log('contact tests passed');
})().catch((e) => { console.error(e); process.exit(1); });
