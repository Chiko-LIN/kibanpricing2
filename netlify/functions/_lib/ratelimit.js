// Best-effort per-IP rate limiting for serverless functions.
// State lives in the memory of one function instance, so counts are NOT shared between instances
// or cold starts: this only stops crude hammering. For strict limits use the platform firewall
// (e.g. Vercel Firewall rate limiting) or an external store such as Redis.

const buckets = new Map(); // key -> array of request timestamps (ms)
const MAX_KEYS = 5000;

// The visitor IP must come from a header the hosting platform itself sets. Anything else can be
// sent by the client, which would let it dodge per-IP limits by rotating a fake value.
function clientIp(headers, env) {
  env = env || process.env;
  const h = {};
  Object.keys(headers || {}).forEach((k) => { h[k.toLowerCase()] = headers[k]; });
  let raw = '';
  if (env.VERCEL) raw = h['x-vercel-forwarded-for'] || h['x-real-ip'] || '';        // set by Vercel, client values overwritten
  else if (env.NETLIFY) raw = h['x-nf-client-connection-ip'] || '';                  // set by Netlify
  else raw = h['x-forwarded-for'] || h['x-real-ip'] || '';                           // local / unknown host
  return String(raw).split(',')[0].trim() || 'unknown';
}

// rules: [{ windowMs, max }, ...]; every rule must pass. Returns { ok, retryAfter }.
function check(name, ip, rules, now) {
  now = now || Date.now();
  const key = name + '|' + ip;
  const longest = Math.max.apply(null, rules.map((r) => r.windowMs));
  let hits = (buckets.get(key) || []).filter((t) => now - t < longest);
  let retryAfter = 0;
  rules.forEach((r) => {
    const inWin = hits.filter((t) => now - t < r.windowMs);
    if (inWin.length >= r.max) retryAfter = Math.max(retryAfter, Math.ceil((inWin[0] + r.windowMs - now) / 1000));
  });
  if (retryAfter > 0) { buckets.set(key, hits); return { ok: false, retryAfter }; }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > MAX_KEYS) {
    for (const [k, v] of buckets) { if (!v.length || now - v[v.length - 1] > 3600e3) buckets.delete(k); }
    if (buckets.size > MAX_KEYS) buckets.clear();   // memory guard
  }
  return { ok: true, retryAfter: 0 };
}

function reset() { buckets.clear(); }

module.exports = { clientIp, check, reset };
