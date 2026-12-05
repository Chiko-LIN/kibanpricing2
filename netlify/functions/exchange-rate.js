const fetch = require('node-fetch');
const { allowedOrigin } = require('./_lib/backend');
const { clientIp, check } = require('./_lib/ratelimit');

const RULES = [{ windowMs: 60e3, max: 30 }];

const FALLBACK_RATE = 150; // USD→JPY の最終フォールバック
const TIMEOUT_MS = 6000;

// 1) キー付き API（EXCHANGE_RATE_API_KEY があるときだけ）
async function fromKeyedApi(from, to, apiKey) {
  const res = await fetch(`https://v6.exchangerate-api.com/v6/${apiKey}/pair/${from}/${to}`, { timeout: TIMEOUT_MS });
  if (!res.ok) throw new Error(`keyed api ${res.status}`);
  const data = await res.json();
  if (data.result !== 'success' || !(data.conversion_rate > 0)) throw new Error('keyed api bad result');
  return { rate: data.conversion_rate, time_last_update: data.time_last_update_utc, source: 'exchangerate-api' };
}

// 2) キー不要の無料 API（open.er-api.com / ExchangeRate-API の公開エンドポイント）
async function fromOpenApi(from, to) {
  const res = await fetch(`https://open.er-api.com/v6/latest/${from}`, { timeout: TIMEOUT_MS });
  if (!res.ok) throw new Error(`open api ${res.status}`);
  const data = await res.json();
  const rate = data && data.rates && data.rates[to];
  if (data.result !== 'success' || !(rate > 0)) throw new Error('open api bad result');
  return { rate, time_last_update: data.time_last_update_utc, source: 'open.er-api.com' };
}

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': allowedOrigin(),
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Content-Type': 'application/json'
  };
  const reply = (statusCode, payload, cache) => ({
    statusCode,
    headers: cache ? { ...headers, 'Cache-Control': cache } : headers,
    body: JSON.stringify(payload)
  });

  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  if (event.httpMethod !== 'GET') return reply(405, { error: 'Method not allowed' });

  const rl = check('exchange-rate', clientIp(event.headers), RULES);
  if (!rl.ok) return { statusCode: 429, headers: { ...headers, 'Retry-After': String(rl.retryAfter) }, body: JSON.stringify({ error: 'Too many requests', retry_after: rl.retryAfter }) };

  const q = event.queryStringParameters || {};
  const from = String(q.from || 'USD').toUpperCase();
  const to = String(q.to || 'JPY').toUpperCase();

  // ISO 4217 形式のみ：上流 URL へのパス注入を防ぐ
  if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) return reply(400, { error: 'Invalid currency code' });

  const attempts = [];
  if (process.env.EXCHANGE_RATE_API_KEY) attempts.push(() => fromKeyedApi(from, to, process.env.EXCHANGE_RATE_API_KEY));
  attempts.push(() => fromOpenApi(from, to));

  for (const attempt of attempts) {
    try {
      const r = await attempt();
      // 実レートはブラウザ 1 時間・CDN 6 時間キャッシュ（関数呼び出しと無料 API の負荷軽減）
      return reply(200, { from, to, rate: r.rate, fallback: false, source: r.source, time_last_update: r.time_last_update }, 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400');
    } catch (e) {
      console.error('Exchange rate source failed:', e.message);
    }
  }

  // すべて失敗：固定レートを返す。フォールバックはキャッシュさせない
  return reply(200, { from, to, rate: FALLBACK_RATE, fallback: true, message: 'Using fallback exchange rate' }, 'no-store');
};
