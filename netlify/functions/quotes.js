const fetch = require('node-fetch');
const { baseHeaders, json, getApiBaseUrl, authHeaders, NOT_CONFIGURED } = require('./_lib/backend');

// Only simple identifiers: blocks path traversal like "../admin" or "a/b?x=1".
const { clientIp, check } = require('./_lib/ratelimit');

// One search polls about every 1.5 s, so allow generous bursts but cap sustained use.
const RULES = [{ windowMs: 60e3, max: 120 }, { windowMs: 3600e3, max: 1500 }];
const REQUEST_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

exports.handler = async (event) => {
  const headers = baseHeaders('GET, OPTIONS');

  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  if (event.httpMethod !== 'GET') return json(405, headers, { error: 'Method not allowed' });

  const rl = check('quotes', clientIp(event.headers), RULES);
  if (!rl.ok) return json(429, { ...headers, 'Retry-After': String(rl.retryAfter) }, { error: 'リクエストが多すぎます。しばらくしてからお試しください。', retry_after: rl.retryAfter });

  try {
    const requestId = event.queryStringParameters && event.queryStringParameters.request_id;
    if (!requestId) return json(400, headers, { error: 'Missing request_id parameter' });
    if (!REQUEST_ID_RE.test(requestId)) return json(400, headers, { error: 'Invalid request_id' });

    const apiBaseUrl = getApiBaseUrl();
    if (!apiBaseUrl) {
      console.error('External API not configured or placeholder URL in use');
      return json(503, headers, { error: NOT_CONFIGURED });
    }

    const response = await fetch(`${apiBaseUrl}/quotes/${encodeURIComponent(requestId)}`, {
      method: 'GET',
      headers: authHeaders(),
      timeout: 8000 // a status read should be instant; don't hold the function open for long
    });

    if (!response.ok) {
      console.error('External API error:', response.status, await response.text());
      return json(502, headers, { error: '外部APIからエラーが返されました' });
    }

    const data = await response.json();
    // A completed result never changes, so let the CDN serve repeat reads (same request_id)
    // without invoking this function or the backend. Unfinished results must not be cached.
    const done = data && data.status === 'completed';
    return json(200, done ? { ...headers, 'Cache-Control': 'public, s-maxage=21600, max-age=300' } : { ...headers, 'Cache-Control': 'no-store' }, data);
  } catch (error) {
    console.error('Error in quotes function:', error);
    return json(500, headers, { error: 'サーバーエラーが発生しました' });
  }
};
