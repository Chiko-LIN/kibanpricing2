// Shared helpers for functions that proxy the external quote API.
const PLACEHOLDER_HOSTS = ['placeholder.example.com', 'example.com', 'your-python-backend.herokuapp.com'];
const NOT_CONFIGURED = '後端APIがまだ設定されていません。管理者にお問い合わせください。';

// Same-origin in production, so this only matters for explicit cross-origin use.
function allowedOrigin() {
  if (process.env.ALLOWED_ORIGIN) return process.env.ALLOWED_ORIGIN;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return process.env.URL || '*';
}

function baseHeaders(methods) {
  return {
    'Access-Control-Allow-Origin': allowedOrigin(),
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

module.exports = { allowedOrigin, baseHeaders, json, getApiBaseUrl, authHeaders, NOT_CONFIGURED };
