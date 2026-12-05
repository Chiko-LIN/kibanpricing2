// Contact form: validates input, then forwards it by email through Resend.
// The destination address lives only in the CONTACT_TO environment variable, never in the site or repo.
// Env: RESEND_API_KEY (required), CONTACT_TO (required), CONTACT_FROM (optional, default Resend sandbox sender).
const fetch = require('node-fetch');
const { baseHeaders, json } = require('./_lib/backend');
const { clientIp, check } = require('./_lib/ratelimit');

const TYPES = {
  question: 'ご質問 / Question',
  error: '掲載情報・価格の誤り / Incorrect information',
  bug: '不具合 / Bug report',
  vendor: 'メーカー様より / Manufacturer',
  privacy: '個人情報のご請求 / Personal data request',
  other: 'その他 / Other'
};
const RULES = [{ windowMs: 10 * 60e3, max: 3 }, { windowMs: 24 * 3600e3, max: 10 }];
const MAX_BODY = 12000;
const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const clean = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();

exports.handler = async (event) => {
  const headers = baseHeaders('POST, OPTIONS');
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  if (event.httpMethod !== 'POST') return json(405, headers, { error: 'Method not allowed' });
  if ((event.body || '').length > MAX_BODY) return json(413, headers, { error: 'too_large' });

  let input;
  try { input = JSON.parse(event.body || '{}'); } catch (e) { return json(400, headers, { error: 'bad_request' }); }
  if (!input || typeof input !== 'object') return json(400, headers, { error: 'bad_request' });

  // Honeypot: real users never fill this hidden field. Pretend success so bots learn nothing.
  if (input.website) return json(200, headers, { ok: true });

  const message = clean(input.message || '');
  const type = TYPES[input.type] ? input.type : null;
  const reply = clean(input.reply_to || '');
  if (!type) return json(422, headers, { error: 'invalid_type' });
  if (message.length < 5 || message.length > 3000) return json(422, headers, { error: 'invalid_message' });
  if (reply && (reply.length > 254 || !EMAIL_RE.test(reply))) return json(422, headers, { error: 'invalid_email' });

  const rl = check('contact', clientIp(event.headers), RULES);
  if (!rl.ok) return json(429, { ...headers, 'Retry-After': String(rl.retryAfter) }, { error: 'rate_limited', retry_after: rl.retryAfter });

  const key = process.env.RESEND_API_KEY, to = process.env.CONTACT_TO;
  if (!key || !to) return json(503, headers, { error: 'not_configured' });

  const lang = input.lang === 'en' ? 'en' : 'ja';
  const text = `${message}\n\n---\n種別: ${TYPES[type]}\n言語: ${lang}\n返信先: ${reply || '(未入力)'}`;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || 'KibanNavi <onboarding@resend.dev>',
        to: [to],
        subject: `[KibanNavi] ${TYPES[type]}`,
        text,
        ...(reply ? { reply_to: reply } : {})
      }),
      timeout: 10000
    });
    if (!res.ok) { console.error('Resend error status', res.status); return json(502, headers, { error: 'send_failed' }); }
    return json(200, headers, { ok: true });
  } catch (e) {
    console.error('Contact send failed:', e.message);
    return json(502, headers, { error: 'send_failed' });
  }
};
