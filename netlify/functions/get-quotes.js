const fetch = require('node-fetch');
const { baseHeaders, json, getApiBaseUrl, authHeaders, NOT_CONFIGURED } = require('./_lib/backend');

const { clientIp, check } = require('./_lib/ratelimit');
const { validateQuoteParams } = require('./_lib/validate');

const MAX_BODY_BYTES = 4096;
// Each call makes the backend query every manufacturer, so this is the expensive one.
const RULES = [{ windowMs: 60e3, max: 10 }, { windowMs: 3600e3, max: 80 }];

exports.handler = async (event) => {
  const headers = baseHeaders('POST, OPTIONS');

  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  if (event.httpMethod !== 'POST') return json(405, headers, { error: 'Method not allowed' });

  const rl = check('get-quotes', clientIp(event.headers), RULES);
  if (!rl.ok) return json(429, { ...headers, 'Retry-After': String(rl.retryAfter) }, { error: 'リクエストが多すぎます。しばらくしてからお試しください。', retry_after: rl.retryAfter });

  try {
    if ((event.body || '').length > MAX_BODY_BYTES) {
      return json(413, headers, { error: 'Request body too large' });
    }

    let params;
    try {
      ({ params } = JSON.parse(event.body || '{}'));
    } catch (e) {
      return json(400, headers, { error: 'Invalid JSON' });
    }
    if (!params || typeof params !== 'object' || Array.isArray(params)) {
      return json(400, headers, { error: 'Missing params in request body' });
    }
    const v = validateQuoteParams(params);
    if (v.error) return json(422, headers, { error: v.error });
    params = v.params;

    const apiBaseUrl = getApiBaseUrl();
    if (!apiBaseUrl) {
      console.error('External API not configured or placeholder URL in use');
      return json(503, headers, { error: NOT_CONFIGURED });
    }

    const response = await fetch(`${apiBaseUrl}/get-quotes`, {
      method: 'POST',
      // The backend rate-limits per visitor, so tell it who the visitor is (it trusts this only with a valid API key).
      headers: { ...authHeaders(), 'X-Client-IP': clientIp(event.headers) },
      body: JSON.stringify(params), // backend expects the quote fields at the top level
      timeout: 15000
    });

    if (response.status === 429) {
      const wait = String(parseInt(response.headers.get('retry-after'), 10) || 60);
      return json(429, { ...headers, 'Retry-After': wait }, { error: 'リクエストが多すぎます。しばらくしてからお試しください。', retry_after: +wait });
    }
    if (response.status === 422) {
      // Unsupported option etc. - safe to show: the backend only describes the user's own input
      const detail = await response.json().catch(() => ({}));
      return json(422, headers, { error: typeof detail.detail === 'string' ? detail.detail : 'Invalid parameters' });
    }
    if (!response.ok) {
      console.error('External API error:', response.status, await response.text());
      return json(502, headers, { error: '外部APIからエラーが返されました' });
    }

    return json(200, headers, await response.json());
  } catch (error) {
    console.error('Error in get-quotes function:', error);
    return json(500, headers, { error: 'サーバーエラーが発生しました' });
  }
};
