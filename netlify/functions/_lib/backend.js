// Shared helpers for functions that proxy the external quote API.
const PLACEHOLDER_HOSTS = ['placeholder.example.com', 'example.com', 'your-python-backend.herokuapp.com'];
const NOT_CONFIGURED = '後端APIがまだ設定されていません。管理者にお問い合わせください。';

function baseHeaders(methods) {
  return {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || process.env.URL || '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': methods,
    'Content-Type': 'application/json'
  };
}

function json(statusCode, headers, payload) {
  return { statusCode, headers, body: JSON.stringify(payload) };
}

// Returns the validated base URL (no trailing slash) or null when unusable.
function getApiBaseUrl() {
  const raw = process.env.EXTERNAL_API_BASE_URL;
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (!['https:', 'http:'].includes(url.protocol)) return null;
    if (PLACEHOLDER_HOSTS.includes(url.hostname)) return null;
    return raw.replace(/\/+$/, '');
  } catch (e) {
    return null;
  }
}

function authHeaders() {
  const h = { 'Content-Type': 'application/json' };
  if (process.env.EXTERNAL_API_KEY) h.Authorization = `Bearer ${process.env.EXTERNAL_API_KEY}`;
  return h;
}

module.exports = { baseHeaders, json, getApiBaseUrl, authHeaders, NOT_CONFIGURED };
